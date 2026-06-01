"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EVIDENCE_CATEGORIES } from "@/lib/labels";

type Case = { id: string; title: string };
type Evidence = {
  id: string;
  index: number;
  name: string;
  category: string;
  purpose: string | null;
  source: string | null;
  isOriginal: boolean;
  crossExamined: boolean;
  filePath: string | null;
};

export default function EvidencePage() {
  const [cases, setCases] = useState<Case[] | null>(null);
  const [caseId, setCaseId] = useState("");
  const [list, setList] = useState<Evidence[]>([]);
  const [uploading, setUploading] = useState(false);
  const [formKey, setFormKey] = useState(0); // 用于重置表单

  useEffect(() => {
    fetch("/api/cases")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Case[]) => {
        setCases(data);
        if (data.length > 0) setCaseId(data[0].id);
      })
      .catch(() => setCases([]));
  }, []);

  useEffect(() => {
    if (caseId) refresh();
    else setList([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId]);

  function refresh() {
    fetch(`/api/evidence?caseId=${caseId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setList)
      .catch(() => setList([]));
  }

  async function onUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploading) return;
    setUploading(true);
    const fd = new FormData(e.currentTarget);
    fd.set("caseId", caseId);
    try {
      const res = await fetch("/api/evidence", { method: "POST", body: fd });
      if (res.ok) {
        setFormKey((k) => k + 1); // 重置表单
        refresh();
      }
    } finally {
      setUploading(false);
    }
  }

  async function toggleCross(ev: Evidence) {
    await fetch(`/api/evidence/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ crossExamined: !ev.crossExamined }),
    });
    refresh();
  }

  async function remove(ev: Evidence) {
    await fetch(`/api/evidence/${ev.id}`, { method: "DELETE" });
    refresh();
  }

  if (cases === null) {
    return <div className="p-8 text-sm text-gray-400">加载中…</div>;
  }

  if (cases.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-1 text-2xl font-bold">证据管理库</h1>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
          证据归属到具体案件。请先到{" "}
          <Link href="/cases/new" className="font-medium underline">
            案件中心创建案件
          </Link>
          。
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">证据管理库</h1>
          <p className="mt-1 text-sm text-gray-500">
            上传、分类、标注证据,一键导出符合《民事诉讼法》规范的证据目录表。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <a
            href={`/api/evidence/export?caseId=${caseId}`}
            className="rounded-lg border border-blue-300 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50"
          >
            导出证据目录
          </a>
        </div>
      </div>

      {/* 上传录入 */}
      <form
        key={formKey}
        onSubmit={onUpload}
        className="mb-6 grid grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-white p-5 md:grid-cols-3"
      >
        <Labeled label="证据名称" required>
          <input name="name" required placeholder="如:劳动合同" className="ipt" />
        </Labeled>
        <Labeled label="证据种类">
          <select name="category" className="ipt" defaultValue="documentary">
            {Object.entries(EVIDENCE_CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Labeled>
        <Labeled label="原件/复印件">
          <select name="isOriginal" className="ipt" defaultValue="true">
            <option value="true">原件</option>
            <option value="false">复印件</option>
          </select>
        </Labeled>
        <Labeled label="证明事项">
          <input name="purpose" placeholder="证明什么事实" className="ipt" />
        </Labeled>
        <Labeled label="证据来源">
          <input name="source" placeholder="如:本人持有" className="ipt" />
        </Labeled>
        <Labeled label="取得时间">
          <input name="obtainedAt" type="date" className="ipt" />
        </Labeled>
        <Labeled label="上传文件">
          <input name="file" type="file" className="ipt py-1.5" />
        </Labeled>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={uploading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? "上传中…" : "添加证据"}
          </button>
        </div>
      </form>

      {/* 证据列表 */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="px-3 py-2 font-medium">编号</th>
              <th className="px-3 py-2 font-medium">名称</th>
              <th className="px-3 py-2 font-medium">种类</th>
              <th className="px-3 py-2 font-medium">证明事项</th>
              <th className="px-3 py-2 font-medium">来源</th>
              <th className="px-3 py-2 font-medium">原件</th>
              <th className="px-3 py-2 font-medium">已质证</th>
              <th className="px-3 py-2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {list.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-gray-400">
                  暂无证据,使用上方表单添加。
                </td>
              </tr>
            ) : (
              list.map((e) => (
                <tr key={e.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2">证据{e.index}</td>
                  <td className="px-3 py-2 font-medium">{e.name}</td>
                  <td className="px-3 py-2 text-gray-600">
                    {EVIDENCE_CATEGORIES[e.category] ?? e.category}
                  </td>
                  <td className="px-3 py-2 text-gray-600">{e.purpose ?? "—"}</td>
                  <td className="px-3 py-2 text-gray-600">{e.source ?? "—"}</td>
                  <td className="px-3 py-2 text-gray-600">
                    {e.isOriginal ? "原件" : "复印件"}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={e.crossExamined}
                      onChange={() => toggleCross(e)}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-3 text-xs">
                      {e.filePath ? (
                        <a
                          href={`/api/evidence/${e.id}/file`}
                          target="_blank"
                          className="text-blue-600 hover:underline"
                        >
                          查看
                        </a>
                      ) : (
                        <span className="text-gray-300">无文件</span>
                      )}
                      <button
                        onClick={() => remove(e)}
                        className="text-red-500 hover:underline"
                      >
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .ipt {
          width: 100%;
          border: 1px solid #d1d5db;
          border-radius: 0.5rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          background: #fff;
        }
        .ipt:focus { outline: none; border-color: #2563eb; }
      `}</style>
    </div>
  );
}

function Labeled({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  );
}
