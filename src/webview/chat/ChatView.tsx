import { useRef, useEffect } from "react";
import { useChatStore } from "./store";

export function ChatView() {
  const messages = useChatStore((s) => s.messages);
  const loading = useChatStore((s) => s.loading);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0 && !loading) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--vscode-descriptionForeground)",
          padding: "16px",
          textAlign: "center",
        }}
      >
        开始和 Code Tutor 对话吧！
        <br />
        你可以告诉我正在做哪道题，我会在编辑器中给出更有针对性的提示。
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        overflow: "auto",
        padding: "8px 0",
      }}
    >
      {messages.map((msg) => (
        <div
          key={msg.id}
          style={{
            padding: "6px 12px",
            marginBottom: "4px",
          }}
        >
          <span style={{ opacity: 0.6, fontSize: "0.85em", marginRight: "8px" }}>
            {msg.role === "user" ? "🧑" : "🤖"}
          </span>
          <span style={{ whiteSpace: "pre-wrap" }}>{msg.content}</span>
        </div>
      ))}
      {loading && (
        <div style={{ padding: "6px 12px", opacity: 0.6 }}>
          <span style={{ marginRight: "8px" }}>🤖</span>思考中...
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
