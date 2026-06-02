import { NextRequest } from "next/server";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
} from "docx";
import { prisma } from "@/lib/prisma";
import { EVIDENCE_CATEGORIES } from "@/lib/labels";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";

const FONT = "SimSun";

function cell(text: string, opts: { bold?: boolean; width: number }) {
  return new TableCell({
    width: { size: opts.width, type: WidthType.PERCENTAGE },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text, bold: opts.bold, size: 22, font: FONT }),
        ],
      }),
    ],
  });
}

export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return new Response("未登录", { status: 401 });

  const caseId = req.nextUrl.searchParams.get("caseId");
  if (!caseId) return new Response("caseId 必填", { status: 400 });

  const theCase = await prisma.case.findFirst({
    where: { id: caseId, userId },
  });
  if (!theCase) return new Response("未找到案件", { status: 404 });

  const list = await prisma.evidence.findMany({
    where: { caseId },
    orderBy: { index: "asc" },
  });

  const widths = [8, 24, 14, 28, 18, 8]; // 合计 100
  const header = new TableRow({
    tableHeader: true,
    children: [
      cell("序号", { bold: true, width: widths[0] }),
      cell("证据名称", { bold: true, width: widths[1] }),
      cell("证据种类", { bold: true, width: widths[2] }),
      cell("证明事项", { bold: true, width: widths[3] }),
      cell("来源", { bold: true, width: widths[4] }),
      cell("原件", { bold: true, width: widths[5] }),
    ],
  });

  const rows = list.map(
    (e) =>
      new TableRow({
        children: [
          cell(String(e.index), { width: widths[0] }),
          cell(e.name, { width: widths[1] }),
          cell(EVIDENCE_CATEGORIES[e.category] ?? e.category, {
            width: widths[2],
          }),
          cell(e.purpose ?? "", { width: widths[3] }),
          cell(e.source ?? "", { width: widths[4] }),
          cell(e.isOriginal ? "原件" : "复印件", { width: widths[5] }),
        ],
      })
  );

  const file = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 120 },
            children: [
              new TextRun({ text: "证据目录", bold: true, size: 32, font: FONT }),
            ],
          }),
          new Paragraph({
            spacing: { after: 240 },
            children: [
              new TextRun({
                text: `案件:${theCase.title}`,
                size: 22,
                font: FONT,
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [header, ...rows],
          }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(file);
  const filename = encodeURIComponent(`${theCase.title}-证据目录.docx`);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="evidence-list.docx"; filename*=UTF-8''${filename}`,
    },
  });
}
