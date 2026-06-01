import { promises as fs } from "fs";
import path from "path";
import { LAW_CORPUS } from "./lawCorpus";
import { embedBatch, EMBED_MODEL } from "./embeddings";

// 法条向量存储:离线预生成,存成单个 JSON 文件(不进 Prisma)。
// 文件很小(14 条 × ~1024 维 × 4 字节 ≈ 几十 KB),随仓库走。

export type VectorStore = {
  model: string;
  dim: number;
  builtAt: string;
  vectors: Record<string, number[]>; // articleId -> embedding
};

const STORE_PATH = path.join(process.cwd(), "data", "lawEmbeddings.json");

let cache: VectorStore | null = null;
let loaded = false;

// 读取向量存储(带内存缓存)。文件不存在则返回 null,调用方回退关键词检索。
export async function loadVectorStore(): Promise<VectorStore | null> {
  if (loaded) return cache;
  loaded = true;
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    cache = JSON.parse(raw) as VectorStore;
  } catch {
    cache = null;
  }
  return cache;
}

// 把一条法条拼成用于 embedding 的文本(主题 + 关键词 + 正文,信息更全)。
function articleText(a: (typeof LAW_CORPUS)[number]): string {
  return `${a.law}${a.articleNo} ${a.topic}。${a.keywords.join("、")}。${a.content}`;
}

// 重建全部法条向量并写入磁盘。返回统计信息。
export async function buildVectorStore(): Promise<{
  count: number;
  model: string;
  dim: number;
}> {
  const texts = LAW_CORPUS.map(articleText);
  const vectors = await embedBatch(texts);
  const dim = vectors[0]?.length ?? 0;

  const store: VectorStore = {
    model: EMBED_MODEL,
    dim,
    builtAt: new Date().toISOString(),
    vectors: Object.fromEntries(
      LAW_CORPUS.map((a, i) => [a.id, vectors[i]])
    ),
  };

  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store), "utf-8");

  // 重建后刷新缓存
  cache = store;
  loaded = true;

  return { count: LAW_CORPUS.length, model: store.model, dim };
}
