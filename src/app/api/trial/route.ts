import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { TRIAL_MODES } from "@/lib/labels";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";

// 庭审准备记录列表(可按案件过滤),按创建时间倒序,附带案件信息。
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const caseId = req.nextUrl.searchParams.get("caseId");
  const preps = await prisma.trialPrep.findMany({
    where: caseId ? { caseId, case: { userId } } : { case: { userId } },
    orderBy: { createdAt: "desc" },
    include: { case: { select: { id: true, title: true } } },
  });
  return NextResponse.json(preps);
}

// 保存庭审准备:caseId、mode、facts、content 必填;mode 必须在 TRIAL_MODES 内。
export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (!body?.caseId || !body?.mode || !body?.facts || !body?.content) {
    return NextResponse.json(
      { error: "caseId、mode、facts、content 必填" },
      { status: 400 }
    );
  }
  if (!TRIAL_MODES[body.mode as keyof typeof TRIAL_MODES]) {
    return NextResponse.json({ error: "mode 不合法" }, { status: 400 });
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

  const created = await prisma.trialPrep.create({
    data: {
      caseId: String(body.caseId),
      mode: String(body.mode),
      facts: String(body.facts),
      content: String(body.content),
    },
  });
  return NextResponse.json(created, { status: 201 });
}
