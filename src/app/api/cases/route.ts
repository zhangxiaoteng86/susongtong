import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const cases = await prisma.case.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(cases);
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json();
  if (!body?.title || !body?.caseType) {
    return NextResponse.json(
      { error: "title 和 caseType 必填" },
      { status: 400 }
    );
  }

  const created = await prisma.case.create({
    data: {
      userId,
      title: String(body.title),
      caseType: String(body.caseType),
      role: body.role ? String(body.role) : null,
      court: body.court ? String(body.court) : null,
      amount: typeof body.amount === "number" ? body.amount : null,
      description: body.description ? String(body.description) : null,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
