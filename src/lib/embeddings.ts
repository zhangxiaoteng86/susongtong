import OpenAI from "openai";

// 向量 embedding 工具(走 Qwen text-embedding;DeepSeek 无 embedding 接口)
// 用途:法条语料离线预生成向量 + 运行时对用户提问算向量,做语义检索。
// 设计原则:对本地零负担——向量在云端算,本地只存几十 KB 浮点数 + 做余弦相似度。

const EMBED_MODEL = process.env.EMBED_MODEL || "text-embedding-v3";

function client(): OpenAI {
  return new OpenAI({
    apiKey: process.env.QWEN_API_KEY,
    baseURL:
      process.env.QWEN_BASE_URL ||
      "https://dashscope.aliyuncs.com/compatible-mode/v1",
  });
}

// 是否具备做语义检索的条件(需 Qwen key)
export function embeddingConfigured(): boolean {
  return !!process.env.QWEN_API_KEY;
}

// 批量生成向量;DashScope 单次 input 数量有限,分块发送并按 index 还原顺序。
export async function embedBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const c = client();
  const out: number[][] = [];
  const BATCH = 10;
  for (let i = 0; i < texts.length; i += BATCH) {
    const chunk = texts.slice(i, i + BATCH);
    const res = await c.embeddings.create({ model: EMBED_MODEL, input: chunk });
    const sorted = [...res.data].sort((a, b) => a.index - b.index);
    for (const d of sorted) out.push(d.embedding as number[]);
  }
  return out;
}

export async function embed(text: string): Promise<number[]> {
  const [v] = await embedBatch([text]);
  return v;
}

// 余弦相似度
export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export { EMBED_MODEL };
