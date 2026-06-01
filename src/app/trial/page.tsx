"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TRIAL_MODES } from "@/lib/labels";

type Case = { id: string; title: string; caseType: string };

const MODE_HINTS: Record<string, string> = {
  outline: "生成本人出庭使用的发言提纲:开庭陈述、事实、举证质证、辩论、最后陈述。",
  questions: "预判法官最可能发问的问题,给出答题方向与注意事项。",
  focus: "梳理本案争议焦点,逐条给出主张、对方主张、法律依据与所需证据。",
};

export default function TrialPage() {
  const [cases, setCases] = useState<Case[] | null>(null);
  const [caseId, setCaseId] = useState("");
  const [mode, setMode] = useState("outline");
  const [facts, setFacts] = useState("");
  const [output, setOutput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/cases")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Case[]) => {
        setCases(data);
        if (data.length > 0) setCaseId(data[0].id);
      })
      .catch(() => setCases([]));
  }, []);

  async function generate() {
    if (!facts.trim() || generating) return;
    setGenerating(true);
    setOutput("");
    setCopied(false);
    try {
      const caseType = cases?.find((c) => c.id === caseId)?.caseType;
      const res = await fetch("/api/trial/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, facts, caseType }),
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

  async function copyOut() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  }

  if (cases === null) {
    return <div className="p-8 text-sm text-gray-400">加载中…</div>;
  }

  if (cases.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-1 text-2xl font-bold">庭审助手</h1>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
          庭审准备需结合具体案件。请先到{" "}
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
      <h1 className="mb-1 text-2xl font-bold">庭审助手</h1>
      <p className="mb-6 text-sm text-gray-500">
        生成庭审提纲、预判法官提问、梳理争议焦点。内容由 AI 结合已校验法条生成,仅供参考,不构成正式法律意见。
      </p>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* 左:输入 */}
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              所属案件
            </span>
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
          </label>

          <div>
            <span className="mb-1 block text-sm font-medium text-gray-700">
              模式
            </span>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(TRIAL_MODES).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMode(k)}
                  className={`rounded-lg border px-2 py-2 text-xs transition ${
                    mode === k
                      ? "border-blue-500 bg-blue-50 font-medium text-blue-700"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-400">{MODE_HINTS[mode]}</p>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              案情 / 争议描述
            </span>
            <textarea
              value={facts}
              onChange={(e) => setFacts(e.target.value)}
              rows={10}
              placeholder="写清当事人、时间、经过、双方争点、已有证据。关键个人信息可用占位符,AI 不会臆造。"
              className="sel"
            />
          </label>

          <button
            onClick={generate}
            disabled={generating}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {generating ? "生成中…" : `生成${TRIAL_MODES[mode]}`}
          </button>
        </div>

        {/* 右:输出 */}
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-medium text-gray-700">
              {TRIAL_MODES[mode]}
            </div>
            <button
              onClick={copyOut}
              disabled={!output.trim()}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              {copied ? "已复制" : "复制"}
            </button>
          </div>
          <div className="h-[62vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-gray-100 bg-gray-50 p-4 text-sm leading-relaxed text-gray-800">
            {output || (
              <span className="text-gray-400">
                填写左侧信息并点击生成,结果将显示在这里。
              </span>
            )}
          </div>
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
