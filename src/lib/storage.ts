import { writeFile, mkdir, readFile } from "fs/promises";
import path from "path";

// 本地文件存储(MVP)。生产环境应换成对象存储(OSS/COS)。
const ROOT = path.join(process.cwd(), "storage", "evidence");

// 保存上传文件,返回相对项目根的路径(存库用)
export async function saveEvidenceFile(
  caseId: string,
  file: File
): Promise<{ relPath: string; size: number }> {
  const dir = path.join(ROOT, caseId);
  await mkdir(dir, { recursive: true });

  const cleanName = file.name.replace(/[\\/:*?"<>|]/g, "_");
  const filename = `${Date.now()}_${cleanName}`;
  const full = path.join(dir, filename);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(full, buffer);

  return { relPath: path.relative(process.cwd(), full), size: buffer.length };
}

// 读取已存文件(下载用)
export async function readEvidenceFile(relPath: string): Promise<Buffer> {
  const full = path.join(process.cwd(), relPath);
  // 防目录穿越:确保仍在 storage 目录内
  if (!path.resolve(full).startsWith(path.resolve(ROOT))) {
    throw new Error("非法路径");
  }
  return readFile(full);
}

// 简易扩展名 → MIME 映射
export function mimeFromPath(p: string): string {
  const ext = path.extname(p).toLowerCase();
  const map: Record<string, string> = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".doc": "application/msword",
    ".docx":
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel",
    ".xlsx":
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
  };
  return map[ext] ?? "application/octet-stream";
}

export function basename(relPath: string): string {
  return path.basename(relPath);
}
