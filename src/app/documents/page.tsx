"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DOC_TYPES } from "@/lib/labels";

type Case = { id: string; title: string; caseType: string };
type Doc = {
  id: string;
  docType: string;
  title: string;
  content: string;
  updatedAt: string;
};

export default function DocumentsPage() {
  const [cases, setCases] = useState<Case[] | null>(null);
  const [caseId, setCaseId] = useState("");
  const [docType, setDocType] = useState("complaint");
  const [facts, setFacts] = useState("");

  const [output, setOutput] = useState("");
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [savedDocs, setSavedDocs] = useState<Doc[]>([]);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  // 加载案件列表
  useEffect(() => {
    fetch("/api/cases")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Case[]) => {
        setCases(data);
        if (data.length > 0) setCaseId(data[0].id);
      })
      .catch(() => setCases([]));
  }, []);

  // 切换案件时加载已保存文书
  useEffect(() => {
    if (!caseId) {
      setSavedDocs([]);
      return;
    }
    fetch(`/api/documents?caseId=${caseId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setSavedDocs)
      .catch(() => setSavedDocs([]));
  }, [caseId]);

  function refreshSaved() {
    if (!caseId) return;
    fetch(`/api/documents?caseId=${caseId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setSavedDocs)
      .catch(() => {});
  }

  async function generate() {
    if (!facts.trim() || generating) return;
    setGenerating(true);
    setOutput("");
    setCurrentDocId(null); // 新生成的内容尚未保存
    setStatus("");
    try {
      const caseType = cases?.find((c) => c.id === caseId)?.caseType;
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docType, facts, caseType }),
      });
      if (!res.ok || !res.body) {
        setOutput(await res.text());
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setOutput(acc);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!output.trim() || !caseId || saving) return;
    setSaving(true);
    setStatus("");
    try {
      if (currentDocId) {
        const res = await fetch(`/api/documents/${currentDocId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: output }),
        });
        if (res.ok) setStatus("已更新");
      } else {
        const res = await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ caseId, docType, content: output }),
        });
        if (res.ok) {
          const doc = await res.json();
          setCurrentDocId(doc.id);
          setStatus("已保存到案件");
        }
      }
      refreshSaved();
    } finally {
      setSaving(false);
    }
  }

  function loadDoc(d: Doc) {
    setCurrentDocId(d.id);
    setDocType(d.docType);
    setOutput(d.content);
    setStatus(`已载入「${d.title}」`);
  }

  function newDraft() {
    setCurrentDocId(null);
    setOutput("");
    setFacts("");
    setStatus("");
  }

  if (cases === null) {
    return <div className="p-8 text-sm text-gray-400">加载中…</div>;
  }

  if (cases.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-1 text-2xl font-bold">文书工坊</h1>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
          文书需要归属到具体案件。请先到{" "}
          <Link href="/cases/new" className="font-medium underline">
            案件中心创建案件
          </Link>
          ,再回来起草文书。
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-1 text-2xl font-bold">文书工坊</h1>
      <p className="mb-6 text-sm text-gray-500">
        选择案件与文书类型,AI 生成草稿后可在线编辑、保存到案件、一键导出 .docx。
      </p>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* 左:生成表单 + 已保存列表 */}
        <div className="space-y-6">
          <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <Labeled label="所属案件">
              <select
                value={caseId}
                onChange={(e) => setCaseId(e.target.value)}
                className="sel"
              >
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </Labeled>

            <Labeled label="文书类型">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="sel"
              >
                {Object.entries(DOC_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Labeled>

            <Labeled label="案情描述">
              <textarea
                value={facts}
                onChange={(e) => setFacts(e.target.value)}
                rows={8}
                placeholder="写清当事人、时间、经过、诉讼请求、已有证据。关键个人信息可用占位符,AI 不会臆造。"
                className="sel"
              />
            </Labeled>

            <button
              onClick={generate}
              disabled={generating}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {generating ? "生成中…" : "生成文书草稿"}
            </button>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="mb-3 text-sm font-medium text-gray-700">
              该案件已保存文书（{savedDocs.length}）
            </div>
            {savedDocs.length === 0 ? (
              <p className="py-4 text-center text-xs text-gray-400">暂无</p>
            ) : (
              <ul className="space-y-1.5">
                {savedDocs.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => loadDoc(d)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-50 ${
                        d.id === currentDocId ? "bg-blue-50 text-blue-700" : ""
                      }`}
                    >
                      <span className="truncate">{d.title}</span>
                      <span className="ml-2 shrink-0 text-xs text-gray-400">
                        {DOC_TYPES[d.docType] ?? d.docType}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* 右:编辑区 */}
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-medium text-gray-700">
              文书内容{currentDocId ? "(已保存,可编辑)" : "(草稿,未保存)"}
            </div>
            <div className="flex items-center gap-2">
              {status && (
                <span className="text-xs text-green-600">{status}</span>
              )}
              <button
                onClick={newDraft}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
              >
                新建
              </button>
              <button
                onClick={save}
                disabled={saving || !output.trim()}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "保存中…" : currentDocId ? "更新" : "保存到案件"}
              </button>
              {currentDocId ? (
                <a
                  href={`/api/documents/${currentDocId}/export`}
                  className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-50"
                >
                  导出 .docx
                </a>
              ) : (
                <span
                  title="请先保存"
                  className="cursor-not-allowed rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-300"
                >
                  导出 .docx
                </span>
              )}
            </div>
          </div>

          <textarea
            value={output}
            onChange={(e) => {
              setOutput(e.target.value);
              if (status) setStatus("");
            }}
            placeholder="生成或载入的文书将显示在这里,可直接编辑。"
            className="h-[60vh] w-full resize-none rounded-lg border border-gray-200 p-4 font-sans text-sm leading-relaxed focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <style>{`
        .sel {
          width: 100%;
          border: 1px solid #d1d5db;
          border-radius: 0.5rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          background: #fff;
        }
        .sel:focus { outline: none; border-color: #2563eb; }
      `}</style>
    </div>
  );
}

function Labeled({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </span>
      {children}
    </label>
  );
}
