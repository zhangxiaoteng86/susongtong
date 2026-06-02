import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CASE_STATUS, CASE_TYPES, EVENT_KINDS } from "@/lib/labels";
import { getUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function loadDashboard() {
  try {
    const userId = await getUserId();
    if (!userId)
      return { ok: true as const, total: 0, recent: [], pendingEvents: [] };

    const [total, recent, pendingEvents] = await Promise.all([
      prisma.case.count({ where: { userId } }),
      prisma.case.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
      prisma.caseEvent.findMany({
        where: { done: false, case: { userId } },
        orderBy: { dueDate: "asc" },
        include: { case: { select: { id: true, title: true } } },
      }),
    ]);
    return { ok: true as const, total, recent, pendingEvents };
  } catch {
    return { ok: false as const, total: 0, recent: [], pendingEvents: [] };
  }
}

function daysUntil(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

function fmtDate(date: Date): string {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export default async function Home() {
  const { ok, total, recent, pendingEvents } = await loadDashboard();

  const overdue = pendingEvents.filter((e) => daysUntil(e.dueDate) < 0);
  const soon = pendingEvents.filter((e) => {
    const d = daysUntil(e.dueDate);
    return d >= 0 && d <= 7;
  });
  // 提醒列表:优先展示逾期与临期,最多 6 条
  const alerts = [...overdue, ...soon].slice(0, 6);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-2xl font-bold">仪表盘</h1>
      <p className="mb-6 text-sm text-gray-500">
        从立案前准备到判后执行,全流程数字化辅助你独立打官司。
      </p>

      {!ok && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          数据库尚未初始化。请在项目根目录运行{" "}
          <code className="rounded bg-amber-100 px-1">npm run db:push</code>{" "}
          创建本地数据库。
        </div>
      )}

      <div className="mb-8 grid grid-cols-3 gap-4">
        <Stat label="我的案件" value={total} href="/cases" />
        <Stat
          label="临期节点(7 日内)"
          value={soon.length}
          href="/calendar"
          tone={soon.length > 0 ? "amber" : "default"}
        />
        <Stat
          label="已逾期节点"
          value={overdue.length}
          href="/calendar"
          tone={overdue.length > 0 ? "red" : "default"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 最近案件 */}
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">最近案件</h2>
            <Link
              href="/cases/new"
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
            >
              + 新建案件
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">
              还没有案件。点击「新建案件」开始你的第一个案件。
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/cases/${c.id}`}
                    className="flex items-center justify-between py-3 hover:opacity-80"
                  >
                    <span className="font-medium">{c.title}</span>
                    <span className="flex gap-2 text-xs text-gray-500">
                      <Tag>{CASE_TYPES[c.caseType] ?? c.caseType}</Tag>
                      <Tag>{CASE_STATUS[c.status] ?? c.status}</Tag>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 节点提醒 */}
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">节点提醒</h2>
            <Link
              href="/calendar"
              className="text-sm text-blue-600 hover:underline"
            >
              查看全部
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">
              {pendingEvents.length === 0
                ? "暂无待办节点。可到节点日历添加举证期、开庭等关键日期。"
                : "近 7 天内无临期或逾期节点,一切尽在掌握。"}
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {alerts.map((e) => {
                const days = daysUntil(e.dueDate);
                const lbl =
                  days < 0
                    ? { text: `逾期 ${-days} 天`, cls: "text-red-600" }
                    : days === 0
                      ? { text: "今天到期", cls: "text-red-600 font-medium" }
                      : { text: `还有 ${days} 天`, cls: "text-amber-600" };
                return (
                  <li
                    key={e.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-gray-800">
                        {e.kind && EVENT_KINDS[e.kind] ? (
                          <span className="mr-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                            {EVENT_KINDS[e.kind]}
                          </span>
                        ) : null}
                        {e.title}
                      </div>
                      <div className="truncate text-xs text-gray-400">
                        {e.case?.title ?? "—"} · {fmtDate(e.dueDate)}
                      </div>
                    </div>
                    <span className={`shrink-0 text-xs ${lbl.cls}`}>
                      {lbl.text}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  href,
  tone = "default",
}: {
  label: string;
  value: number;
  href?: string;
  tone?: "default" | "amber" | "red";
}) {
  const valueCls = {
    default: "text-blue-700",
    amber: "text-amber-600",
    red: "text-red-600",
  }[tone];

  const inner = (
    <div className="rounded-xl border border-gray-200 bg-white p-5 transition hover:border-blue-300">
      <div className={`text-3xl font-bold ${valueCls}`}>{value}</div>
      <div className="mt-1 text-sm text-gray-500">{label}</div>
    </div>
  );

  return href ? <Link href={href}>{inner}</Link> : inner;
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">
      {children}
    </span>
  );
}
