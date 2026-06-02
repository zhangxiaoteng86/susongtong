import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

// 更新证据元数据(证明事项、来源、是否原件、是否已质证等)
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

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

  // 仅当证据所属案件归当前用户时才更新
  const result = await prisma.evidence.updateMany({
    where: { id, case: { userId } },
    data,
  });
  if (result.count === 0)
    return NextResponse.json({ error: "未找到" }, { status: 404 });

  const updated = await prisma.evidence.findUnique({ where: { id } });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await params;
  await prisma.evidence.deleteMany({ where: { id, case: { userId } } });
  return NextResponse.json({ ok: true });
}
