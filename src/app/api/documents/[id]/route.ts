import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await params;
  const doc = await prisma.document.findFirst({
    where: { id, case: { userId } },
  });
  if (!doc) return NextResponse.json({ error: "未找到" }, { status: 404 });
  return NextResponse.json(doc);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const data: { content?: string; title?: string; status?: string } = {};
  if (typeof body.content === "string") data.content = body.content;
  if (typeof body.title === "string") data.title = body.title;
  if (typeof body.status === "string") data.status = body.status;

  const result = await prisma.document.updateMany({
    where: { id, case: { userId } },
    data,
  });
  if (result.count === 0)
    return NextResponse.json({ error: "未找到" }, { status: 404 });

  const updated = await prisma.document.findUnique({ where: { id } });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await params;
  await prisma.document.deleteMany({ where: { id, case: { userId } } });
  return NextResponse.json({ ok: true });
}
