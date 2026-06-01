import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

// 更新节点:可改完成状态、标题、类型、到期日。
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const data: Record<string, unknown> = {};
  if (typeof body.done === "boolean") data.done = body.done;
  if (typeof body.title === "string") data.title = body.title;
  if (typeof body.kind === "string") data.kind = body.kind;
  if (typeof body.dueDate === "string") {
    const due = new Date(body.dueDate);
    if (!isNaN(due.getTime())) data.dueDate = due;
  }

  const updated = await prisma.caseEvent
    .update({ where: { id }, data })
    .catch(() => null);

  if (!updated) return NextResponse.json({ error: "未找到" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  await prisma.caseEvent.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
