import { NextRequest } from "next/server";
import { chatStream, isConfigured } from "@/lib/llm";
import { trialSystem, withCitations } from "@/lib/prompts";
import { TRIAL_MODES } from "@/lib/labels";
import { retrieveHybrid, formatCitationBlock } from "@/lib/retrieval";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { mode, facts, caseType } = (await req.json()) as {
    mode: string;
    facts: string;
    caseType?: string;
  };

  const label = TRIAL_MODES[mode];
  if (!label) {
    return new Response("不支持的庭审助手模式", { status: 400 });
  }
  if (!facts?.trim()) {
    return new Response("请填写案情/争议描述", { status: 400 });
  }
  if (!isConfigured()) {
    return new Response(
      "AI 服务尚未配置。请在 .env 中填入 DEEPSEEK_API_KEY 或 QWEN_API_KEY 后重试。",
      { status: 503 }
    );
  }

  // RAG:用案情检索可引用法条注入(反幻觉);优先语义,回退关键词。
  const { hits } = await retrieveHybrid(facts, { caseType, topK: 4 });
  const systemWithLaw = withCitations(
    trialSystem(mode),
    formatCitationBlock(hits)
  );

  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const stream = await chatStream([
          { role: "system", content: systemWithLaw },
          {
            role: "user",
            content: `案情/争议描述如下,请据此生成「${label}」:\n\n${facts}`,
          },
        ]);
        for await (const chunk of stream) {
          const delta = chunk.choices?.[0]?.delta?.content;
          if (delta) controller.enqueue(encoder.encode(delta));
        }
      } catch (e) {
        controller.enqueue(
          encoder.encode("\n\n[生成出错] " + (e as Error).message)
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
