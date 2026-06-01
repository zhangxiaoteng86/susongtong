import OpenAI from "openai";

// 商业大模型客户端:DeepSeek / Qwen 都兼容 OpenAI 协议,通过 LLM_PROVIDER 切换
type Provider = "deepseek" | "qwen";

function resolve(): { client: OpenAI; model: string } {
  const provider = (process.env.LLM_PROVIDER as Provider) || "deepseek";

  if (provider === "qwen") {
    return {
      client: new OpenAI({
        apiKey: process.env.QWEN_API_KEY,
        baseURL:
          process.env.QWEN_BASE_URL ||
          "https://dashscope.aliyuncs.com/compatible-mode/v1",
      }),
      model: process.env.QWEN_MODEL || "qwen-plus",
    };
  }

  return {
    client: new OpenAI({
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseURL: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
    }),
    model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
  };
}

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function chatStream(messages: ChatMessage[]) {
  const { client, model } = resolve();
  return client.chat.completions.create({
    model,
    messages,
    stream: true,
    temperature: 0.3,
  });
}

export function isConfigured(): boolean {
  const provider = process.env.LLM_PROVIDER || "deepseek";
  return provider === "qwen"
    ? !!process.env.QWEN_API_KEY
    : !!process.env.DEEPSEEK_API_KEY;
}
