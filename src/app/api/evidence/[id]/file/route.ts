import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { readEvidenceFile, mimeFromPath, basename } from "@/lib/storage";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

// 下载证据原件
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const ev = await prisma.evidence.findUnique({ where: { id } });
  if (!ev || !ev.filePath) {
    return new Response("该证据无文件", { status: 404 });
  }

  try {
    const buf = await readEvidenceFile(ev.filePath);
    const filename = encodeURIComponent(basename(ev.filePath));
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": mimeFromPath(ev.filePath),
        "Content-Disposition": `inline; filename*=UTF-8''${filename}`,
      },
    });
  } catch {
    return new Response("文件读取失败", { status: 500 });
  }
}
