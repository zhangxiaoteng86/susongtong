import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { saveEvidenceFile } from "@/lib/storage";

export const runtime = "nodejs";

// GET /api/evidence?caseId=xxx —— 列出某案件证据(按编号)
export async function GET(req: NextRequest) {
  const caseId = req.nextUrl.searchParams.get("caseId");
  if (!caseId) {
    return NextResponse.json({ error: "caseId 必填" }, { status: 400 });
  }
  const list = await prisma.evidence.findMany({
    where: { caseId },
    orderBy: { index: "asc" },
  });
  return NextResponse.json(list);
}

// POST /api/evidence —— multipart 表单:file(可选)+ 元数据,自动编号
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const caseId = String(form.get("caseId") || "");
  const name = String(form.get("name") || "").trim();

  if (!caseId || !name) {
    return NextResponse.json(
      { error: "caseId 和 name 必填" },
      { status: 400 }
    );
  }

  // 自动编号:取当前案件最大 index + 1
  const last = await prisma.evidence.findFirst({
    where: { caseId },
    orderBy: { index: "desc" },
    select: { index: true },
  });
  const index = (last?.index ?? 0) + 1;

  // 保存文件(如有)
  let filePath: string | null = null;
  const file = form.get("file");
  if (file && file instanceof File && file.size > 0) {
    const saved = await saveEvidenceFile(caseId, file);
    filePath = saved.relPath;
  }

  const obtainedAtRaw = form.get("obtainedAt");
  const created = await prisma.evidence.create({
    data: {
      caseId,
      index,
      name,
      category: String(form.get("category") || "documentary"),
      purpose: form.get("purpose") ? String(form.get("purpose")) : null,
      source: form.get("source") ? String(form.get("source")) : null,
      obtainedAt: obtainedAtRaw ? new Date(String(obtainedAtRaw)) : null,
      isOriginal: String(form.get("isOriginal")) === "true",
      filePath,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
