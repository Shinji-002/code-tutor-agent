import { LLMConfig } from "../shared/types";
import { logger } from "../shared/logger";

interface ChatMessage {
  role: "system" | "user";
  content: string;
}

export type LLMCallType = "ghost-text" | "chat" | "intent";

interface CallOptions {
  maxTokens: number;
  temperature: number;
}

const CALL_DEFAULTS: Record<LLMCallType, CallOptions> = {
  "ghost-text": { maxTokens: 200, temperature: 0.3 },
  chat: { maxTokens: 1024, temperature: 0.7 },
  intent: { maxTokens: 100, temperature: 0.1 },
};

export async function llmCall(
  type: LLMCallType,
  config: LLMConfig,
  systemPrompt: string,
  userMessage: string,
  signal: AbortSignal,
): Promise<string> {
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ];

  const options = CALL_DEFAULTS[type];
  const url = `${config.apiEndpoint}/chat/completions`;
  const body = JSON.stringify({
    model: config.model,
    messages,
    max_tokens: options.maxTokens,
    temperature: options.temperature,
  });

  logger.info(`[${type}] 发送请求到: ${url}`);
  logger.info(`[${type}] 模型: ${config.model}`);
  logger.info(`[${type}] 上下文:\n${userMessage}`);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body,
    signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    logger.error(`API 错误 ${response.status}: ${text.slice(0, 500)}`);
    throw new Error(`API 错误 ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = (await response.json()) as {
    choices: Array<{ message: { content: string } }>;
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    logger.warn("API 返回了空响应");
    throw new Error("API 返回了空响应");
  }

  return content.trim();
}
