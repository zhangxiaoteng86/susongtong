import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

// 更新证据元数据(证明事项、来源、是否原件、是否已质证等)
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (typeof body.name === "string") data.name = body.name;
  if (typeof body.category === "string") data.category = body.category;
  if (typeof body.purpose === "string") data.purpose = body.purpose;
  if (typeof body.source === "string") data.source = body.source;
  if (typeof body.isOriginal === "boolean") data.isOriginal = body.isOriginal;
  if (typeof body.crossExamined === "boolean")
    data.crossExamined = body.crossExamined;

  const updated = await prisma.evidence
    .update({ where: { id }, data })
    .catch(() => null);

  if (!updated) return NextResponse.json({ error: "未找到" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  await prisma.evidence.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
