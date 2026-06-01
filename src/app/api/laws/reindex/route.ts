import { embeddingConfigured } from "@/lib/embeddings";
import { buildVectorStore } from "@/lib/lawVectors";

export const runtime = "nodejs";
export const maxDuration = 60;

// 法条向量重建:对全部语料算 embedding 并写入 data/lawEmbeddings.json。
// 本地一次性运行(改了语料后再跑一次)。POST 触发,避免被搜索引擎/预取误调。
export async function POST() {
  if (!embeddingConfigured()) {
    return Response.json(
      { error: "未配置 QWEN_API_KEY,无法生成向量" },
      { status: 503 }
    );
  }
  try {
    const result = await buildVectorStore();
    return Response.json({ ok: true, ...result });
  } catch (e) {
    return Response.json(
      { ok: false, error: (e as Error).message },
      { status: 500 }
    );
  }
}
