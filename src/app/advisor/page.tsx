"use client";

import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
type Case = { id: string; title: string; caseType: string };
type ConvSummary = {
  id: string;
  title: string | null;
  caseId: string | null;
  createdAt: string;
  case?: { id: string; title: string; caseType: string } | null;
  _count?: { messages: number };
};

const SUGGESTIONS = [
  "公司没签劳动合同就辞退我,能要求赔偿吗?",
  "对方欠货款不还,我起诉前要准备哪些证据?",
  "民事案件的诉讼时效一般是多久?",
];

export default function AdvisorPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [cases, setCases] = useState<Case[]>([]);
  const [caseId, setCaseId] = useState(""); // "" = 不关联案件
  const [convs, setConvs] = useState<ConvSummary[]>([]);
  const [convId, setConvId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  // 初始化:案件列表 + 会话列表
  useEffect(() => {
    fetch("/api/cases")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Case[]) => setCases(data))
      .catch(() => setCases([]));
    refreshConvs();
  }, []);

  function refreshConvs() {
    fetch("/api/conversations")
      .then((r) => (r.ok ? r.json() : []))
      .then(setConvs)
      .catch(() => setConvs([]));
  }

  // 载入历史会话
  async function openConv(id: string) {
    if (loading) return;
    const res = await fetch(`/api/conversations/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setConvId(data.id);
    setCaseId(data.caseId ?? "");
    setMessages(
      (data.messages ?? [])
        .filter((m: Msg) => m.role === "user" || m.role === "assistant")
        .map((m: Msg) => ({ role: m.role, content: m.content }))
    );
  }

  function newConv() {
    setConvId(null);
    setMessages([]);
    setInput("");
  }

  async function deleteConv(id: string) {
    await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    if (id === convId) newConv();
    refreshConvs();
  }

  async function send(text: string) {
    if (!text.trim() || loading) return;
    setLoading(true);

    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");

    try {
      // 确保有会话:首次发送时创建(标题取首问前 40 字)。
      let cid = convId;
      if (!cid) {
        const cr = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            caseId: caseId || undefined,
            title: text.slice(0, 40),
          }),
        });
        if (cr.ok) {
          const conv = await cr.json();
          cid = conv.id;
          setConvId(conv.id);
        }
      }

      const caseType = cases.find((c) => c.id === caseId)?.caseType;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next,
          caseType,
          conversationId: cid ?? undefined,
        }),
      });

      if (!res.ok || !res.body) {
        const errText = await res.text();
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: errText };
          return copy;
        });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: acc };
          return copy;
        });
        scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
      }
      refreshConvs(); // 刷新侧栏(新会话/消息数)
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl gap-4">
      {/* 左:历史会话 */}
      <aside className="hidden w-64 shrink-0 flex-col rounded-xl border border-gray-200 bg-white p-3 md:flex">
        <button
          onClick={newConv}
          className="mb-3 rounded-lg bg-blue-600 py-2 text-sm text-white hover:bg-blue-700"
        >
          + 新建咨询
        </button>
        <div className="mb-1 px-1 text-xs font-medium text-gray-400">
          历史会话
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {convs.length === 0 ? (
            <p className="px-1 py-4 text-center text-xs text-gray-400">
              暂无会话
            </p>
          ) : (
            convs.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-gray-50 ${
                  c.id === convId ? "bg-blue-50" : ""
                }`}
              >
                <button
                  onClick={() => openConv(c.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="truncate text-gray-700">
                    {c.title || "未命名咨询"}
                  </div>
                  <div className="truncate text-xs text-gray-400">
                    {c.case ? c.case.title : "未关联案件"} ·{" "}
                    {c._count?.messages ?? 0} 条
                  </div>
                </button>
                <button
                  onClick={() => deleteConv(c.id)}
                  className="ml-1 hidden shrink-0 text-xs text-red-400 hover:text-red-600 group-hover:block"
                  title="删除"
                >
                  ✕
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* 右:对话区 */}
      <div className="flex flex-1 flex-col">
        <div className="mb-2 flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold">AI 法律顾问</h1>
            <p className="mt-1 text-sm text-gray-500">
              问诊、有利/不利因素分析、策略建议。AI 输出仅供参考,不构成正式法律意见。
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            关联案件
            <select
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
              disabled={!!convId}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm disabled:bg-gray-50 disabled:text-gray-400"
              title={convId ? "新建咨询后才能切换关联案件" : ""}
            >
              <option value="">不关联</option>
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 space-y-4 overflow-y-auto rounded-xl border border-gray-200 bg-white p-5"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-gray-400">试试这样问:</p>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:border-blue-300 hover:bg-blue-50"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            messages.map((m, i) => (
              <div
                key={i}
                className={m.role === "user" ? "text-right" : "text-left"}
              >
                <div
                  className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {m.content || (loading ? "思考中…" : "")}
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="mt-3 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="描述你的纠纷或提出法律问题…"
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            发送
          </button>
        </form>
      </div>
    </div>
  );
}
