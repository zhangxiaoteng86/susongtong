"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EVENT_KINDS } from "@/lib/labels";

type Case = { id: string; title: string };
type CaseEvent = {
  id: string;
  caseId: string;
  title: string;
  kind: string | null;
  dueDate: string;
  done: boolean;
  case?: { id: string; title: string } | null;
};

// 计算到期天数(以当天 0 点为基准)
function daysUntil(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

function fmtDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function dueLabel(days: number): { text: string; cls: string } {
  if (days < 0) return { text: `已逾期 ${-days} 天`, cls: "text-red-600" };
  if (days === 0) return { text: "今天到期", cls: "text-red-600 font-medium" };
  if (days <= 7) return { text: `还有 ${days} 天`, cls: "text-amber-600" };
  return { text: `还有 ${days} 天`, cls: "text-gray-500" };
}

export default function CalendarPage() {
  const [cases, setCases] = useState<Case[] | null>(null);
  const [filterCaseId, setFilterCaseId] = useState(""); // "" = 全部案件
  const [events, setEvents] = useState<CaseEvent[]>([]);
  const [saving, setSaving] = useState(false);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    fetch("/api/cases")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Case[]) => setCases(data))
      .catch(() => setCases([]));
  }, []);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCaseId]);

  function refresh() {
    const q = filterCaseId ? `?caseId=${filterCaseId}` : "";
    fetch(`/api/events${q}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setEvents)
      .catch(() => setEvents([]));
  }

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const fd = new FormData(e.currentTarget);
    const payload = {
      caseId: fd.get("caseId"),
      kind: fd.get("kind"),
      title: fd.get("title"),
      dueDate: fd.get("dueDate"),
    };
    if (!payload.caseId || !payload.title || !payload.dueDate) return;
    setSaving(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setFormKey((k) => k + 1);
        refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleDone(ev: CaseEvent) {
    await fetch(`/api/events/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !ev.done }),
    });
    refresh();
  }

  async function remove(ev: CaseEvent) {
    await fetch(`/api/events/${ev.id}`, { method: "DELETE" });
    refresh();
  }

  if (cases === null) {
    return <div className="p-8 text-sm text-gray-400">加载中…</div>;
  }

  if (cases.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-1 text-2xl font-bold">节点日历</h1>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
          节点归属到具体案件。请先到{" "}
          <Link href="/cases/new" className="font-medium underline">
            案件中心创建案件
          </Link>
          。
        </div>
      </div>
    );
  }

  // 分组:逾期未完成 / 临期(0-7天)未完成 / 未来未完成 / 已完成
  const pending = events.filter((e) => !e.done);
  const overdue = pending.filter((e) => daysUntil(e.dueDate) < 0);
  const soon = pending.filter((e) => {
    const d = daysUntil(e.dueDate);
    return d >= 0 && d <= 7;
  });
  const future = pending.filter((e) => daysUntil(e.dueDate) > 7);
  const done = events.filter((e) => e.done);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">节点日历</h1>
          <p className="mt-1 text-sm text-gray-500">
            管理举证期限、开庭、上诉期等关键节点,逾期与临期自动高亮提醒。
          </p>
        </div>
        <select
          value={filterCaseId}
          onChange={(e) => setFilterCaseId(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">全部案件</option>
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {/* 添加节点 */}
      <form
        key={formKey}
        onSubmit={onAdd}
        className="mb-6 grid grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-white p-5 md:grid-cols-4"
      >
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            所属案件 <span className="text-red-500">*</span>
          </span>
          <select name="caseId" required className="ipt" defaultValue={filterCaseId || cases[0].id}>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            节点类型
          </span>
          <select name="kind" className="ipt" defaultValue="evidence_deadline">
            {Object.entries(EVENT_KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            说明 <span className="text-red-500">*</span>
          </span>
          <input
            name="title"
            required
            placeholder="如:提交全部证据"
            className="ipt"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            到期日 <span className="text-red-500">*</span>
          </span>
          <input name="dueDate" type="date" required className="ipt" />
        </label>
        <div className="md:col-span-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "添加中…" : "添加节点"}
          </button>
        </div>
      </form>

      {/* 分组列表 */}
      {events.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white py-12 text-center text-sm text-gray-400">
          暂无节点,使用上方表单添加。
        </div>
      ) : (
        <div className="space-y-6">
          <Group title="已逾期" events={overdue} color="red" onToggle={toggleDone} onRemove={remove} showCase={!filterCaseId} />
          <Group title="临期(7 日内)" events={soon} color="amber" onToggle={toggleDone} onRemove={remove} showCase={!filterCaseId} />
          <Group title="未来" events={future} color="gray" onToggle={toggleDone} onRemove={remove} showCase={!filterCaseId} />
          <Group title="已完成" events={done} color="green" onToggle={toggleDone} onRemove={remove} showCase={!filterCaseId} muted />
        </div>
      )}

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

function Group({
  title,
  events,
  color,
  muted,
  showCase,
  onToggle,
  onRemove,
}: {
  title: string;
  events: CaseEvent[];
  color: "red" | "amber" | "gray" | "green";
  muted?: boolean;
  showCase?: boolean;
  onToggle: (e: CaseEvent) => void;
  onRemove: (e: CaseEvent) => void;
}) {
  if (events.length === 0) return null;
  const dot = {
    red: "bg-red-500",
    amber: "bg-amber-500",
    gray: "bg-gray-400",
    green: "bg-green-500",
  }[color];

  return (
    <section>
      <div className="mb-2 flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        <h2 className="text-sm font-medium text-gray-700">
          {title}
          <span className="ml-1 text-gray-400">({events.length})</span>
        </h2>
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <ul className="divide-y divide-gray-100">
          {events.map((e) => {
            const days = daysUntil(e.dueDate);
            const lbl = dueLabel(days);
            return (
              <li
                key={e.id}
                className={`flex items-center gap-3 px-4 py-3 text-sm ${
                  muted ? "opacity-60" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={e.done}
                  onChange={() => onToggle(e)}
                  className="h-4 w-4 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate ${
                      e.done ? "text-gray-400 line-through" : "text-gray-800"
                    }`}
                  >
                    {e.kind && EVENT_KINDS[e.kind] ? (
                      <span className="mr-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                        {EVENT_KINDS[e.kind]}
                      </span>
                    ) : null}
                    {e.title}
                  </div>
                  {showCase && e.case ? (
                    <div className="truncate text-xs text-gray-400">
                      {e.case.title}
                    </div>
                  ) : null}
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-gray-600">{fmtDate(e.dueDate)}</div>
                  {!e.done && (
                    <div className={`text-xs ${lbl.cls}`}>{lbl.text}</div>
                  )}
                </div>
                <button
                  onClick={() => onRemove(e)}
                  className="shrink-0 text-xs text-red-400 hover:text-red-600"
                >
                  删除
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
