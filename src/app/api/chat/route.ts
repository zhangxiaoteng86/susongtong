import { NextRequest } from "next/server";
import { chatStream, isConfigured, type ChatMessage } from "@/lib/llm";
import { ADVISOR_SYSTEM } from "@/lib/prompts";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { messages, system } = (await req.json()) as {
    messages: ChatMessage[];
    system?: string;
  };

  if (!isConfigured()) {
    return new Response(
      "AI 服务尚未配置。请在 .env 中填入 DEEPSEEK_API_KEY 或 QWEN_API_KEY 后重试。",
      { status: 503 }
    );
  }

  const all: ChatMessage[] = [
    { role: "system", content: system || ADVISOR_SYSTEM },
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
