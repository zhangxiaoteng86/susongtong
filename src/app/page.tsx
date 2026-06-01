import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CASE_STATUS, CASE_TYPES } from "@/lib/labels";

export const dynamic = "force-dynamic";

async function loadDashboard() {
  try {
    const [total, recent] = await Promise.all([
      prisma.case.count(),
      prisma.case.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
    ]);
    return { ok: true as const, total, recent };
  } catch {
    return { ok: false as const, total: 0, recent: [] };
  }
}

export default async function Home() {
  const { ok, total, recent } = await loadDashboard();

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
        <Stat label="我的案件" value={total} />
        <Stat label="近 7 天提醒" value={0} />
        <Stat label="待办事项" value={0} />
      </div>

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
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="text-3xl font-bold text-blue-700">{value}</div>
      <div className="mt-1 text-sm text-gray-500">{label}</div>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">
      {children}
    </span>
  );
}
