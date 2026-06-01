import { EVIDENCE_CATEGORIES } from "@/lib/labels";

export default function EvidencePage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-bold">证据管理库</h1>
      <p className="mb-6 text-sm text-gray-500">
        上传、分类、标注证据,自动生成符合《民事诉讼法》规范的证据目录表。
      </p>

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">证据分组(民诉法八类)</h2>
        <div className="flex flex-wrap gap-2">
          {Object.values(EVIDENCE_CATEGORIES).map((v) => (
            <span
              key={v}
              className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-600"
            >
              {v}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <p className="text-sm text-gray-500">
          文件上传、OCR 识别、证据目录导出功能开发中。
        </p>
        <p className="mt-2 text-xs text-gray-400">
          证据将归属到具体案件下管理。先到「案件中心」创建案件。
        </p>
      </div>
    </div>
  );
}
