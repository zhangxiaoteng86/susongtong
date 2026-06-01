"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "仪表盘", icon: "🏠" },
  { href: "/cases", label: "案件中心", icon: "📁" },
  { href: "/advisor", label: "AI 法律顾问", icon: "💬" },
  { href: "/evidence", label: "证据管理库", icon: "📎" },
  { href: "/documents", label: "文书工坊", icon: "📝" },
  { href: "/trial", label: "庭审助手", icon: "⚖️" },
  { href: "/calendar", label: "节点日历", icon: "📅" },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-gray-200 bg-white p-4">
      <div className="mb-8 px-2">
        <div className="text-xl font-bold text-blue-700">⚖ 诉讼通</div>
        <div className="text-xs text-gray-400">SuSongTong</div>
      </div>
      <nav className="space-y-1">
        {nav.map((i) => {
          const active =
            i.href === "/" ? path === "/" : path.startsWith(i.href);
          return (
            <Link
              key={i.href}
              href={i.href}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                active
                  ? "bg-blue-50 font-medium text-blue-700"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <span>{i.icon}</span>
              {i.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto px-2 pt-6 text-[11px] leading-relaxed text-gray-400">
        本平台为 AI 辅助工具,不提供法律服务,生成内容不构成正式法律意见。
      </div>
    </aside>
  );
}
