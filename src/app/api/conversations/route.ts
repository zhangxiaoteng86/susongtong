import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// 会话列表(可按案件过滤)。附带消息数与最近时间,供侧栏展示。
export async function GET(req: NextRequest) {
  const caseId = req.nextUrl.searchParams.get("caseId");
  const conversations = await prisma.conversation.findMany({
    where: caseId ? { caseId } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      case: { select: { id: true, title: true, caseType: true } },
      _count: { select: { messages: true } },
    },
  });
  return NextResponse.json(conversations);
}

// 创建会话。caseId 可空(通用咨询);title 可空(由首条消息生成)。
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const created = await prisma.conversation.create({
    data: {
      caseId: body?.caseId ? String(body.caseId) : null,
      kind: body?.kind ? String(body.kind) : "advisor",
      title: body?.title ? String(body.title).slice(0, 40) : null,
    },
  });
  return NextResponse.json(created, { status: 201 });
}
