import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  CASE_STATUS,
  CASE_TYPES,
  EVIDENCE_CATEGORIES,
  DOC_TYPES,
} from "@/lib/labels";
import { getUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await getUserId();
  if (!userId) notFound();

  const c = await prisma.case
    .findFirst({
      where: { id, userId },
      include: {
        evidences: { orderBy: { index: "asc" } },
        documents: { orderBy: { updatedAt: "desc" } },
        events: { orderBy: { dueDate: "asc" } },
      },
    })
    .catch(() => null);

  if (!c) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/cases" className="text-sm text-gray-400 hover:text-gray-600">
        ← 返回案件中心
      </Link>

      <div className="mb-6 mt-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{c.title}</h1>
          <div className="mt-2 flex gap-2 text-xs text-gray-500">
            <Tag>{CASE_TYPES[c.caseType] ?? c.caseType}</Tag>
            <Tag>{CASE_STATUS[c.status] ?? c.status}</Tag>
            {c.court && <Tag>{c.court}</Tag>}
          </div>
        </div>
        <Link
          href="/advisor"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          咨询 AI 顾问
        </Link>
      </div>

      {c.description && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 text-sm leading-relaxed text-gray-700">
          {c.description}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title={`证据材料（${c.evidences.length}）`} href="/evidence">
          {c.evidences.length === 0 ? (
            <Empty>暂无证据,前往证据管理库上传。</Empty>
          ) : (
            <ul className="space-y-2 text-sm">
              {c.evidences.map((e) => (
                <li key={e.id} className="flex justify-between">
                  <span>
                    证据{e.index}：{e.name}
                  </span>
                  <span className="text-gray-400">
                    {EVIDENCE_CATEGORIES[e.category] ?? e.category}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`文书（${c.documents.length}）`} href="/documents">
          {c.documents.length === 0 ? (
            <Empty>暂无文书,前往文书工坊起草。</Empty>
          ) : (
            <ul className="space-y-2 text-sm">
              {c.documents.map((d) => (
                <li key={d.id} className="flex justify-between">
                  <span>{d.title}</span>
                  <span className="text-gray-400">
                    {DOC_TYPES[d.docType] ?? d.docType}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`时间节点（${c.events.length}）`}>
          {c.events.length === 0 ? (
            <Empty>暂无节点提醒。</Empty>
          ) : (
            <ul className="space-y-2 text-sm">
              {c.events.map((ev) => (
                <li key={ev.id} className="flex justify-between">
                  <span>{ev.title}</span>
                  <span className="text-gray-400">
                    {ev.dueDate.toLocaleDateString("zh-CN")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Panel({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {href && (
          <Link href={href} className="text-xs text-blue-600 hover:underline">
            管理 →
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-4 text-center text-sm text-gray-400">{children}</p>;
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">
      {children}
    </span>
  );
}
