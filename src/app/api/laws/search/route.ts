import { NextRequest } from "next/server";
import { retrieve } from "@/lib/retrieval";

export const runtime = "nodejs";

// 法条检索接口(离线可测,不消耗大模型 token)
// GET /api/laws/search?q=未签劳动合同二倍工资&caseType=labor&topK=4
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const caseType = sp.get("caseType") ?? undefined;
  const topKRaw = sp.get("topK");
  const topK = topKRaw ? Math.max(1, Math.min(10, Number(topKRaw) || 4)) : 4;

  if (!q) {
    return Response.json(
      { error: "查询参数 q 必填" },
      { status: 400 }
    );
  }

  const hits = retrieve(q, { caseType, topK });

  return Response.json({
    query: q,
    caseType: caseType ?? null,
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
