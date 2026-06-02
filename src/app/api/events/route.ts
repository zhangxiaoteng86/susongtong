import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";

// 节点事件列表(可按案件过滤),按到期日升序,附带案件信息供跨案件视图展示。
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const caseId = req.nextUrl.searchParams.get("caseId");
  const events = await prisma.caseEvent.findMany({
    where: caseId ? { caseId, case: { userId } } : { case: { userId } },
    orderBy: { dueDate: "asc" },
    include: { case: { select: { id: true, title: true } } },
  });
  return NextResponse.json(events);
}

// 创建节点:caseId、title、dueDate 必填;kind 可空。
export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (!body?.caseId || !body?.title || !body?.dueDate) {
    return NextResponse.json(
      { error: "caseId、title、dueDate 必填" },
      { status: 400 }
    );
  }
  const due = new Date(body.dueDate);
  if (isNaN(due.getTime())) {
    return NextResponse.json({ error: "dueDate 格式不正确" }, { status: 400 });
  }

  // 校验案件归属
  const owned = await prisma.case.findFirst({
    where: { id: String(body.caseId), userId },
    select: { id: true },
  });
  if (!owned) {
    return NextResponse.json(
      { error: "案件不存在或无权访问" },
      { status: 404 }
    );
  }

  const created = await prisma.caseEvent.create({
    data: {
      caseId: String(body.caseId),
      title: String(body.title),
      kind: body.kind ? String(body.kind) : null,
      dueDate: due,
    },
  });
  return NextResponse.json(created, { status: 201 });
}
