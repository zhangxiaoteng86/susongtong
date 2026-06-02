import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";

// 会话列表(可按案件过滤)。附带消息数与最近时间,供侧栏展示。
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const caseId = req.nextUrl.searchParams.get("caseId");
  const conversations = await prisma.conversation.findMany({
    where: caseId ? { userId, caseId } : { userId },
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
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => ({}));

  // 若关联案件,校验归属
  const caseId = body?.caseId ? String(body.caseId) : null;
  if (caseId) {
    const owned = await prisma.case.findFirst({
      where: { id: caseId, userId },
      select: { id: true },
    });
    if (!owned) {
      return NextResponse.json(
        { error: "案件不存在或无权访问" },
        { status: 404 }
      );
    }
  }

  const created = await prisma.conversation.create({
    data: {
      userId,
      caseId,
      kind: body?.kind ? String(body.kind) : "advisor",
      title: body?.title ? String(body.title).slice(0, 40) : null,
    },
  });
  return NextResponse.json(created, { status: 201 });
}
