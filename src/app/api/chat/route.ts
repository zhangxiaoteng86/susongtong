import { NextRequest } from "next/server";
import { chatStream, isConfigured, type ChatMessage } from "@/lib/llm";
import { ADVISOR_SYSTEM, withCitations } from "@/lib/prompts";
import { retrieveHybrid, formatCitationBlock } from "@/lib/retrieval";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { messages, system, caseType } = (await req.json()) as {
    messages: ChatMessage[];
    system?: string;
    caseType?: string;
  };

  if (!isConfigured()) {
    return new Response(
      "AI 服务尚未配置。请在 .env 中填入 DEEPSEEK_API_KEY 或 QWEN_API_KEY 后重试。",
      { status: 503 }
    );
  }

  // RAG:用最近一条用户消息检索可引用法条,注入系统提示(反幻觉)。
  // 优先语义检索,无向量/报错时自动回退关键词。
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const hits = lastUser
    ? (await retrieveHybrid(lastUser.content, { caseType, topK: 4 })).hits
    : [];
  const baseSystem = system || ADVISOR_SYSTEM;
  const systemWithLaw = withCitations(baseSystem, formatCitationBlock(hits));

  const all: ChatMessage[] = [
    { role: "system", content: systemWithLaw },
    ...messages,
  ];

  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const stream = await chatStream(all);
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
