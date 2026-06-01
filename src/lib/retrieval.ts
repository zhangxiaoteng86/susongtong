// 法条检索(v0:离线关键词打分,不依赖大模型 / embedding)
// 反幻觉策略:AI 只能引用本检索返回的、已校验的条文。检索结果以结构化引用块注入 prompt。
// 后续 v1 升级为向量检索(Qwen text-embedding + DB 存储)。

import { LAW_CORPUS, type LawArticle } from "./lawCorpus";
import { embed, cosine, embeddingConfigured } from "./embeddings";
import { loadVectorStore } from "./lawVectors";

export type RetrievalHit = {
  article: LawArticle;
  score: number;
};

export type RetrieveOptions = {
  caseType?: string; // labor | contract | common —用于加权,不做硬过滤
  topK?: number;
};

// 按 id 快速取条文
const BY_ID = new Map(LAW_CORPUS.map((a) => [a.id, a]));

// 简单中文分词:按非中文/非字母数字切分,并保留 2-4 字的滑窗,提升关键词命中率。
function tokenize(text: string): string[] {
  const cleaned = text.toLowerCase();
  const tokens = new Set<string>();

  // 1) 以分隔符切出的词块
  const chunks = cleaned
    .split(/[^一-龥a-z0-9]+/i)
    .filter((s) => s.length > 0);
  for (const c of chunks) tokens.add(c);

  // 2) 对中文连续串做 2/3/4 字滑窗(覆盖"二倍工资""诉讼时效"等)
  for (const c of chunks) {
    if (/^[一-龥]+$/.test(c)) {
      for (let w = 2; w <= 4; w++) {
        for (let i = 0; i + w <= c.length; i++) {
          tokens.add(c.slice(i, i + w));
        }
      }
    }
  }

  return Array.from(tokens);
}

function scoreArticle(
  article: LawArticle,
  queryTokens: string[],
  caseType?: string
): number {
  let score = 0;

  for (const token of queryTokens) {
    if (token.length < 2) continue;

    // 关键词命中:权重最高
    for (const kw of article.keywords) {
      const k = kw.toLowerCase();
      if (k === token) score += 6;
      else if (k.includes(token) || token.includes(k)) score += 3;
    }

    // 主题命中
    if (article.topic.toLowerCase().includes(token)) score += 3;

    // 正文命中
    if (article.content.toLowerCase().includes(token)) score += 1;

    // 法律名称命中(如"民法典""劳动合同法")
    if (article.law.toLowerCase().includes(token)) score += 1;
  }

  // 案件类型加权(软加权,不过滤)
  if (caseType && article.caseTypes.includes(caseType)) {
    score *= 1.5;
  }

  return score;
}

export function retrieve(
  query: string,
  opts: RetrieveOptions = {}
): RetrievalHit[] {
  const { caseType, topK = 4 } = opts;
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const hits = LAW_CORPUS.map((article) => ({
    article,
    score: scoreArticle(article, queryTokens, caseType),
  }))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return hits;
}

// ── 语义检索(v1:向量余弦)──
// 对用户问题算向量,与离线预生成的法条向量做余弦相似度。
// 优势:能命中没有原词的口语化问法(如"被公司开除能拿多少钱"→违法解除赔偿金)。
export async function retrieveSemantic(
  query: string,
  opts: RetrieveOptions = {}
): Promise<RetrievalHit[] | null> {
  const { caseType, topK = 4 } = opts;
  if (!query.trim() || !embeddingConfigured()) return null;

  const store = await loadVectorStore();
  if (!store || Object.keys(store.vectors).length === 0) return null;

  let qvec: number[];
  try {
    qvec = await embed(query);
  } catch {
    return null; // embedding 失败 → 让调用方回退关键词
  }
  if (!qvec || qvec.length !== store.dim) return null;

  const hits: RetrievalHit[] = [];
  for (const [id, vec] of Object.entries(store.vectors)) {
    const article = BY_ID.get(id);
    if (!article) continue;
    let score = cosine(qvec, vec);
    if (caseType && article.caseTypes.includes(caseType)) score *= 1.1;
    hits.push({ article, score });
  }

  return hits
    .filter((h) => h.score > 0.2) // 过滤明显不相关
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

// ── 混合检索(对外主入口)──
// 优先语义检索;无向量文件 / 未配置 / 报错 / 无结果时,回退关键词检索。
export async function retrieveHybrid(
  query: string,
  opts: RetrieveOptions = {}
): Promise<{ hits: RetrievalHit[]; mode: "semantic" | "keyword" }> {
  const semantic = await retrieveSemantic(query, opts);
  if (semantic && semantic.length > 0) {
    return { hits: semantic, mode: "semantic" };
  }
  return { hits: retrieve(query, opts), mode: "keyword" };
}

// 把检索结果格式化为可注入 prompt 的引用块。
// AI 被要求"只能引用以下条文",从而保证可溯源、防幻觉。
export function formatCitationBlock(hits: RetrievalHit[]): string {
  if (hits.length === 0) return "";
  const lines = hits.map((h, i) => {
    const a = h.article;
    return `【${i + 1}】《${a.law}》${a.articleNo}(${a.topic})\n${a.content}`;
  });
  return lines.join("\n\n");
}
