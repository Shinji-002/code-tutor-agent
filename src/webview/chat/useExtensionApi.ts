import { useEffect } from "react";
import { useChatStore } from "./store";
import { Message } from "./types";

// acquireVsCodeApi 是 VS Code WebView 沙箱注入的全局函数，运行时自动可用
declare function acquireVsCodeApi(): {
  postMessage(msg: Record<string, unknown>): void;
  getState(): unknown;
  setState(state: unknown): void;
};

const vscodeApi = acquireVsCodeApi();

export function sendMessage(content: string) {
  vscodeApi.postMessage({ type: "sendMessage", content });
}

export function setGoal(goal: string) {
  vscodeApi.postMessage({ type: "setGoal", goal });
}

export function setTag(key: string, value: string) {
  vscodeApi.postMessage({ type: "setTag", key, value });
}

export function removeTag(key: string) {
  vscodeApi.postMessage({ type: "removeTag", key });
}

export function clearHistory() {
  vscodeApi.postMessage({ type: "clearHistory" });
}

interface UpdateMessagesMsg {
  type: "updateMessages";
  messages: Message[];
}

interface UpdateSessionMsg {
  type: "updateSession";
  tags: Record<string, string>;
  summary: string;
  activeGoal: string | null;
}

interface SetLoadingMsg {
  type: "setLoading";
  loading: boolean;
}

type ExtensionMessage = UpdateMessagesMsg | UpdateSessionMsg | SetLoadingMsg;

export function useExtensionListener() {
  const setMessages = useChatStore((s) => s.setMessages);
  const setSession = useChatStore((s) => s.setSession);
  const setLoading = useChatStore((s) => s.setLoading);

  useEffect(() => {
    const handler = (event: MessageEvent<ExtensionMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case "updateMessages":
          setMessages(msg.messages);
          break;
        case "updateSession":
          setSession(msg.tags, msg.summary, msg.activeGoal);
          break;
        case "setLoading":
          setLoading(msg.loading);
          break;
      }
    };
    window.addEventListener("message", handler);
    // 通知 extension WebView 已就绪，请求初始状态
    vscodeApi.postMessage({ type: "ready" });
    return () => window.removeEventListener("message", handler);
  }, [setMessages, setSession, setLoading]);
}
