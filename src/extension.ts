import * as vscode from "vscode";
import { GhostTextProvider } from "./ghostText/ghostTextProvider";
import { SessionState } from "./session/sessionState";
import { ChatPanel } from "./chat/chatPanel";
import { logger } from "./shared/logger";

export function activate(context: vscode.ExtensionContext) {
  logger.info("Code Tutor Agent 正在激活...");

  // 会话状态（持久化到 globalState）
  const sessionState = new SessionState(context.globalState);

  // 状态栏
  const statusBar = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100,
  );
  statusBar.text = "$(hubot) Code Tutor";
  statusBar.tooltip = "点击打开 Code Tutor 对话";
  statusBar.command = "code-tutor-agent.openChat";
  statusBar.show();
  context.subscriptions.push(statusBar);

  // 幽灵文本（注入 session 上下文）
  const provider = new GhostTextProvider(() => sessionState.context);

  context.subscriptions.push(
    vscode.languages.registerInlineCompletionItemProvider(
      { language: "python" },
      provider,
    ),
  );

  // 手动触发命令
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "code-tutor-agent.triggerHint",
      async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
          logger.warn("手动触发失败：没有活动的编辑器");
          return;
        }
        logger.info("手动触发提示");
        await vscode.commands.executeCommand(
          "editor.action.inlineSuggest.trigger",
        );
      },
    ),
  );

  // 打开聊天面板
  context.subscriptions.push(
    vscode.commands.registerCommand("code-tutor-agent.openChat", () => {
      ChatPanel.createOrShow(context.extensionUri, sessionState, () => {
        const cfg = vscode.workspace.getConfiguration("codeTutor");
        return {
          apiKey: cfg.get<string>("apiKey", ""),
          apiEndpoint: cfg.get<string>("apiEndpoint", "https://api.openai.com/v1"),
          model: cfg.get<string>("model", "gpt-4o"),
        };
      });
    }),
  );

  logger.info("Code Tutor Agent 已激活");
  logger.show();
}

export function deactivate() {}
