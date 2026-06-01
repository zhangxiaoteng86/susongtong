import { NextRequest } from "next/server";
import { retrieve, retrieveHybrid, type RetrievalHit } from "@/lib/retrieval";

export const runtime = "nodejs";

// 法条检索接口
// GET /api/laws/search?q=未签劳动合同二倍工资&caseType=labor&topK=4&mode=keyword|semantic
// 默认 keyword:离线可测、不消耗 token;mode=semantic:语义检索(需向量文件,调一次 embedding)。
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const caseType = sp.get("caseType") ?? undefined;
  const topKRaw = sp.get("topK");
  const topK = topKRaw ? Math.max(1, Math.min(10, Number(topKRaw) || 4)) : 4;
  const mode = sp.get("mode") === "semantic" ? "semantic" : "keyword";

  if (!q) {
    return Response.json(
      { error: "查询参数 q 必填" },
      { status: 400 }
    );
  }

  let hits: RetrievalHit[];
  let usedMode: string = mode;
  if (mode === "semantic") {
    const r = await retrieveHybrid(q, { caseType, topK });
    hits = r.hits;
    usedMode = r.mode; // 可能回退为 keyword
  } else {
    hits = retrieve(q, { caseType, topK });
  }

  return Response.json({
    query: q,
    caseType: caseType ?? null,
    mode: usedMode,
    count: hits.length,
    results: hits.map((h) => ({
      score: h.score,
      id: h.article.id,
      law: h.article.law,
      articleNo: h.article.articleNo,
      topic: h.article.topic,
      content: h.article.content,
    })),
  });
}
