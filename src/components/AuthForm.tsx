"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isLogin = mode === "login";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${isLogin ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isLogin ? { email, password } : { email, password, nickname }
        ),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error ?? "操作失败,请重试");
        return;
      }
      // 登录态已写入 cookie,跳首页(用 replace 避免回退到登录页)
      router.replace("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="text-2xl font-bold text-blue-700">⚖ 诉讼通</div>
          <div className="mt-1 text-xs text-gray-400">SuSongTong</div>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-6"
        >
          <h1 className="text-lg font-semibold">
            {isLogin ? "登录" : "注册账号"}
          </h1>

          {!isLogin && (
            <label className="block">
              <span className="mb-1 block text-sm text-gray-700">昵称(可选)</span>
              <input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="auth-input"
                placeholder="怎么称呼你"
              />
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-sm text-gray-700">邮箱</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="auth-input"
              placeholder="you@example.com"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm text-gray-700">密码</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="auth-input"
              placeholder="至少 6 位"
            />
          </label>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "处理中…" : isLogin ? "登录" : "注册并登录"}
          </button>

          <p className="text-center text-sm text-gray-500">
            {isLogin ? (
              <>
                还没有账号?{" "}
                <Link href="/register" className="text-blue-600 hover:underline">
                  去注册
                </Link>
              </>
            ) : (
              <>
                已有账号?{" "}
                <Link href="/login" className="text-blue-600 hover:underline">
                  去登录
                </Link>
              </>
            )}
          </p>
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-gray-400">
          本平台为 AI 辅助工具,不提供法律服务,生成内容不构成正式法律意见。
        </p>
      </div>

      <style>{`
        .auth-input {
          width: 100%;
          border: 1px solid #d1d5db;
          border-radius: 0.5rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
        }
        .auth-input:focus { outline: none; border-color: #2563eb; }
      `}</style>
    </div>
  );
}
