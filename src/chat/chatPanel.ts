import * as vscode from "vscode";
import { SessionState } from "../session/sessionState";
import { SessionContext, Message } from "../session/sessionTypes";
import { LLMConfig } from "../shared/types";
import { logger } from "../shared/logger";
import { llmCall } from "../llm/llmClient";
import { buildChatPrompt } from "../llm/prompts/chat";
import { buildIntentPrompt } from "../llm/prompts/intentRouter";

type WebViewMessage =
  | { type: "sendMessage"; content: string }
  | { type: "setGoal"; goal: string }
  | { type: "setTag"; key: string; value: string }
  | { type: "removeTag"; key: string }
  | { type: "ready" }
  | { type: "clearHistory" };

export class ChatPanel {
  public static currentPanel: ChatPanel | undefined;

  private readonly panel: vscode.WebviewPanel;
  private readonly extensionUri: vscode.Uri;
  private readonly sessionState: SessionState;
  private readonly getConfig: () => LLMConfig;
  private disposables: vscode.Disposable[] = [];

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    sessionState: SessionState,
    getConfig: () => LLMConfig,
  ) {
    this.panel = panel;
    this.extensionUri = extensionUri;
    this.sessionState = sessionState;
    this.getConfig = getConfig;

    this.panel.webview.html = this.buildHtml();
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);

    this.panel.webview.onDidReceiveMessage(
      (msg: WebViewMessage) => this.handleMessage(msg),
      null,
      this.disposables,
    );
  }

  static createOrShow(
    extensionUri: vscode.Uri,
    sessionState: SessionState,
    getConfig: () => LLMConfig,
  ): ChatPanel {
    if (ChatPanel.currentPanel) {
      ChatPanel.currentPanel.panel.reveal(vscode.ViewColumn.Two);
      return ChatPanel.currentPanel;
    }

    const iconUri = vscode.Uri.joinPath(extensionUri, "assets", "icon.svg");

    const panel = vscode.window.createWebviewPanel(
      "codeTutorChat",
      "Code Tutor Chat",
      vscode.ViewColumn.Two,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(extensionUri, "dist", "webview"),
        ],
      },
    );

    panel.iconPath = { light: iconUri, dark: iconUri };

    ChatPanel.currentPanel = new ChatPanel(
      panel,
      extensionUri,
      sessionState,
      getConfig,
    );
    return ChatPanel.currentPanel;
  }

  private async handleMessage(msg: WebViewMessage): Promise<void> {
    switch (msg.type) {
      case "ready":
        this.pushSession(this.sessionState.context);
        break;
      case "sendMessage":
        await this.onUserMessage(msg.content);
        break;
      case "setGoal":
        this.sessionState.setGoal(msg.goal);
        this.pushSession(this.sessionState.context);
        break;
      case "setTag":
        this.sessionState.setTag(msg.key, msg.value);
        this.pushSession(this.sessionState.context);
        break;
      case "removeTag":
        this.sessionState.removeTag(msg.key);
        this.pushSession(this.sessionState.context);
        break;
      case "clearHistory":
        this.sessionState.clearMessages();
        this.pushSession(this.sessionState.context);
        break;
    }
  }

  private async onUserMessage(content: string): Promise<void> {
    const config = this.getConfig();
    if (!config.apiKey) {
      this.postMessage({ type: "setLoading", loading: false });
      this.sessionState.addMessage(
        "assistant",
        "请先在设置中配置 codeTutor.apiKey。",
      );
      this.pushMessages(this.sessionState.context);
      return;
    }

    // 意图识别（不入主对话历史）
    await this.routeIntent(content, config);

    // 主对话流程
    this.sessionState.addMessage("user", content);
    this.pushMessages(this.sessionState.context);
    this.postMessage({ type: "setLoading", loading: true });

    const systemPrompt = buildChatPrompt();
    const history = this.buildHistoryString();

    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 30000);

    try {
      const response = await llmCall(
        "chat",
        config,
        systemPrompt,
        history,
        abortController.signal,
      );

      this.sessionState.addMessage("assistant", response);
      this.pushMessages(this.sessionState.context);
    } catch (err) {
      logger.error(`聊天 LLM 调用失败: ${String(err)}`);
      this.sessionState.addMessage(
        "assistant",
        "抱歉，请求失败了，请稍后重试。",
      );
      this.pushMessages(this.sessionState.context);
    } finally {
      clearTimeout(timeoutId);
      this.postMessage({ type: "setLoading", loading: false });
    }
  }

  private async routeIntent(
    content: string,
    config: LLMConfig,
  ): Promise<void> {
    const { systemPrompt, userMessage } = buildIntentPrompt(content);

    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 5000);

    try {
      const raw = await llmCall(
        "intent",
        config,
        systemPrompt,
        userMessage,
        abortController.signal,
      );

      const parsed = JSON.parse(raw) as {
        intent: string;
        goal?: string;
      };

      if (parsed.intent === "set_problem" && parsed.goal) {
        this.sessionState.setGoal(parsed.goal);
        logger.info(`意图识别: 设置学习目标 → "${parsed.goal}"`);
        // 不入历史，但推送到 UI 更新 SessionBar
        this.postMessage({
          type: "updateSession",
          tags: this.sessionState.context.tags,
          summary: this.sessionState.context.summary,
          activeGoal: this.sessionState.context.activeGoal,
        });
      }
    } catch (err) {
      // 意图识别失败时静默降级，不影响主对话
      logger.warn(`意图识别失败，降级为 general: ${String(err)}`);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private buildHistoryString(): string {
    const messages = this.sessionState.context.messages;
    if (messages.length === 0) {
      return "请开始对话。";
    }
    return messages
      .map((m) => `[${m.role === "user" ? "用户" : "助手"}]: ${m.content}`)
      .join("\n\n");
  }

  private pushSession(session: Readonly<SessionContext>): void {
    this.postMessage({
      type: "updateSession",
      tags: session.tags,
      summary: session.summary,
      activeGoal: session.activeGoal,
    });
    this.pushMessages(session);
  }

  private pushMessages(session: Readonly<SessionContext>): void {
    this.postMessage({
      type: "updateMessages",
      messages: session.messages,
    });
  }

  private postMessage(msg: Record<string, unknown>): void {
    this.panel.webview.postMessage(msg);
  }

  private dispose(): void {
    ChatPanel.currentPanel = undefined;
    this.panel.dispose();
    while (this.disposables.length) {
      this.disposables.pop()!.dispose();
    }
  }

  private buildHtml(): string {
    const scriptUri = this.panel.webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, "dist", "webview", "chat.js"),
    );

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Tutor Chat</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); background: var(--vscode-sideBar-background); height: 100vh; }
    #root { height: 100%; }
  </style>
</head>
<body>
  <div id="root">Loading...</div>
  <script src="${scriptUri}"></script>
</body>
</html>`;
  }
}
