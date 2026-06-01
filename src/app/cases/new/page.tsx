"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CASE_TYPES } from "@/lib/labels";

export default function NewCasePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const payload = {
      title: form.get("title"),
      caseType: form.get("caseType"),
      role: form.get("role"),
      court: form.get("court"),
      amount: form.get("amount") ? Number(form.get("amount")) : null,
      description: form.get("description"),
    };
    const res = await fetch("/api/cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      router.push(`/cases/${data.id}`);
    } else {
      setError("创建失败,请检查数据库是否已初始化(npm run db:push)。");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-2xl font-bold">新建案件</h1>
      <p className="mb-6 text-sm text-gray-500">
        填写基础信息即可创建,后续可随时补充。
      </p>

      <form
        onSubmit={onSubmit}
        className="space-y-5 rounded-xl border border-gray-200 bg-white p-6"
      >
        <Field label="案件名称" required>
          <input
            name="title"
            required
            placeholder="如:与XX公司劳动争议案"
            className="input"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="案件类型" required>
            <select name="caseType" required className="input" defaultValue="labor">
              {Object.entries(CASE_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="我的身份">
            <select name="role" className="input" defaultValue="plaintiff">
              <option value="plaintiff">原告 / 申请人</option>
              <option value="defendant">被告 / 被申请人</option>
              <option value="appellant">上诉人</option>
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="管辖法院">
            <input name="court" placeholder="如:北京市朝阳区人民法院" className="input" />
          </Field>
          <Field label="涉案金额(元)">
            <input name="amount" type="number" min="0" step="0.01" className="input" />
          </Field>
        </div>

        <Field label="纠纷简述">
          <textarea
            name="description"
            rows={4}
            placeholder="简单描述纠纷经过、时间、对方当事人等"
            className="input"
          />
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "创建中…" : "创建案件"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            取消
          </button>
        </div>
      </form>

      <style>{`
        .input {
          width: 100%;
          border: 1px solid #d1d5db;
          border-radius: 0.5rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          background: #fff;
        }
        .input:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15);
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  );
}
