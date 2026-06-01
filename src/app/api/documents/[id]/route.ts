import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ error: "未找到" }, { status: 404 });
  return NextResponse.json(doc);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();

  const data: { content?: string; title?: string; status?: string } = {};
  if (typeof body.content === "string") data.content = body.content;
  if (typeof body.title === "string") data.title = body.title;
  if (typeof body.status === "string") data.status = body.status;

  const updated = await prisma.document
    .update({ where: { id }, data })
    .catch(() => null);

  if (!updated) return NextResponse.json({ error: "未找到" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  await prisma.document.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
