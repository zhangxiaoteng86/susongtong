import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

// 会话详情(含消息,按时间正序)。用于侧栏点开回看。
export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await params;
  const conversation = await prisma.conversation.findFirst({
    where: { id, userId },
    include: {
      case: { select: { id: true, title: true, caseType: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!conversation)
    return NextResponse.json({ error: "未找到会话" }, { status: 404 });
  return NextResponse.json(conversation);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await params;
  await prisma.conversation.deleteMany({ where: { id, userId } });
  return NextResponse.json({ ok: true });
}
