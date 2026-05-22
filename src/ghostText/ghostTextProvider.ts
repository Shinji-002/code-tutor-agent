import * as vscode from "vscode";
import { LLMConfig } from "../shared/types";
import { SessionContext } from "../session/sessionTypes";
import { extractContext } from "./contextExtractor";
import { buildGhostTextPrompt } from "../llm/prompts/ghostText";
import { llmCall } from "../llm/llmClient";
import { logger } from "../shared/logger";

const DEBOUNCE_MS = 2000;
const CACHE_TTL_MS = 5000;

interface CacheEntry {
  hint: string;
  contextHash: string;
  timestamp: number;
}

export class GhostTextProvider implements vscode.InlineCompletionItemProvider {
  private debounceTimers = new Map<string, NodeJS.Timeout>();
  private cache = new Map<string, CacheEntry>();
  private getSession: () => SessionContext | null;

  constructor(getSession: () => SessionContext | null) {
    this.getSession = getSession;
  }

  async provideInlineCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    _context: vscode.InlineCompletionContext,
    token: vscode.CancellationToken,
  ): Promise<vscode.InlineCompletionItem[]> {
    const config = getConfig();
    if (!config.apiKey) {
      return [];
    }

    const docKey = document.uri.toString();
    clearTimeout(this.debounceTimers.get(docKey));

    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, DEBOUNCE_MS);
      this.debounceTimers.set(docKey, timer);
      token.onCancellationRequested(() => {
        clearTimeout(timer);
        this.debounceTimers.delete(docKey);
        resolve();
      });
    });

    if (token.isCancellationRequested) {
      return [];
    }

    const codeContext = extractContext(document, position);
    const contextHash = hashContext(codeContext);
    const cacheKey = `${docKey}:${position.line}:${position.character}`;
    const cached = this.cache.get(cacheKey);

    if (
      cached &&
      cached.contextHash === contextHash &&
      Date.now() - cached.timestamp < CACHE_TTL_MS
    ) {
      logger.info(`缓存命中，跳过 LLM 调用`);
      return [new vscode.InlineCompletionItem(cached.hint)];
    }

    const session = this.getSession();
    logger.info(
      `触发位置: ${document.fileName}:${position.line + 1}:${position.character + 1}` +
        (session?.activeGoal ? ` (目标: ${session.activeGoal})` : ""),
    );

    const { systemPrompt, userMessage } = buildGhostTextPrompt(
      codeContext,
      session,
    );

    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 10000);

    const disposable = token.onCancellationRequested(() => {
      logger.info("请求被 VS Code 取消");
      abortController.abort();
    });

    const startTime = Date.now();

    try {
      const hint = await llmCall(
        "ghost-text",
        config,
        systemPrompt,
        userMessage,
        abortController.signal,
      );

      const elapsed = Date.now() - startTime;
      logger.info(`LLM 响应 (${elapsed}ms): ${hint}`);

      if (!hint) {
        return [];
      }

      this.cache.set(cacheKey, { hint, contextHash, timestamp: Date.now() });

      return [new vscode.InlineCompletionItem(hint)];
    } catch (err) {
      const elapsed = Date.now() - startTime;
      if (abortController.signal.aborted) {
        logger.warn(`LLM 调用超时或被取消 (${elapsed}ms)`);
      } else {
        logger.error(`LLM 调用失败 (${elapsed}ms): ${String(err)}`);
      }
      return [];
    } finally {
      clearTimeout(timeoutId);
      disposable.dispose();
    }
  }
}

function hashContext(ctx: ReturnType<typeof extractContext>): string {
  return `${ctx.beforeCursor}|${ctx.afterCursor}`;
}

function getConfig(): LLMConfig {
  const cfg = vscode.workspace.getConfiguration("codeTutor");
  return {
    apiKey: cfg.get<string>("apiKey", ""),
    apiEndpoint: cfg.get<string>("apiEndpoint", "https://api.openai.com/v1"),
    model: cfg.get<string>("model", "gpt-4o"),
  };
}
