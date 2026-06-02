import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CASE_STATUS, CASE_TYPES } from "@/lib/labels";
import { getUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function loadCases() {
  try {
    const userId = await getUserId();
    if (!userId) return [];
    return await prisma.case.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });
  } catch {
    return null;
  }
}

export default async function CasesPage() {
  const cases = await loadCases();

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">案件中心</h1>
          <p className="mt-1 text-sm text-gray-500">
            每个案件独立管理证据、文书与时间节点。
          </p>
        </div>
        <Link
          href="/cases/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          + 新建案件
        </Link>
      </div>

      {cases === null ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          数据库尚未初始化,请先运行 <code>npm run db:push</code>。
        </div>
      ) : cases.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white py-16 text-center text-sm text-gray-400">
          还没有案件。
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">案件名称</th>
                <th className="px-4 py-3 font-medium">类型</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">更新时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {cases.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/cases/${c.id}`}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {c.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {CASE_TYPES[c.caseType] ?? c.caseType}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {CASE_STATUS[c.status] ?? c.status}
                  </td>
                  <td className="px-4 py-3 text-gray-400">
                    {c.updatedAt.toLocaleDateString("zh-CN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
