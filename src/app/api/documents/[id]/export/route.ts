import { NextRequest } from "next/server";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
} from "docx";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

const FONT = "SimSun"; // 宋体,中国法院文书常用

export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return new Response("未登录", { status: 401 });

  const { id } = await params;
  const doc = await prisma.document.findFirst({
    where: { id, case: { userId } },
  });
  if (!doc) return new Response("未找到该文书", { status: 404 });

  const lines = (doc.content || doc.title).split("\n");

  // 第一行非空内容作为标题(居中、加粗、二号字)
  let titleUsed = false;
  const children = lines.map((line) => {
    const text = line.trim();
    if (!titleUsed && text) {
      titleUsed = true;
      return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({ text, bold: true, size: 32, font: FONT }),
        ],
      });
    }
    return new Paragraph({
      spacing: { line: 360, after: 120 },
      children: [new TextRun({ text: line, size: 24, font: FONT })],
    });
  });

  const file = new Document({
    sections: [{ properties: {}, children }],
  });

  const buffer = await Packer.toBuffer(file);
  const filename = encodeURIComponent(`${doc.title}.docx`);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="document.docx"; filename*=UTF-8''${filename}`,
    },
  });
}
