import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DOC_TYPES } from "@/lib/labels";
import { getUserId } from "@/lib/auth";

// GET /api/documents?caseId=xxx —— 列出某案件下的文书(不传 caseId 则全部)
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const caseId = req.nextUrl.searchParams.get("caseId") ?? undefined;
  const documents = await prisma.document.findMany({
    where: caseId
      ? { caseId, case: { userId } }
      : { case: { userId } },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(documents);
}

// POST /api/documents —— 创建文书
export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json();
  const { caseId, docType, content } = body ?? {};

  if (!caseId || !docType) {
    return NextResponse.json(
      { error: "caseId 和 docType 必填" },
      { status: 400 }
    );
  }

  // 校验案件归属
  const owned = await prisma.case.findFirst({
    where: { id: String(caseId), userId },
    select: { id: true },
  });
  if (!owned) {
    return NextResponse.json(
      { error: "案件不存在或无权访问" },
      { status: 404 }
    );
  }

  const title = body.title
    ? String(body.title)
    : DOC_TYPES[docType as string] ?? String(docType);

  const created = await prisma.document.create({
    data: {
      caseId: String(caseId),
      docType: String(docType),
      title,
      content: content ? String(content) : "",
    },
  });

  return NextResponse.json(created, { status: 201 });
}
