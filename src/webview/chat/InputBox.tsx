import { useState, useRef } from "react";
import { sendMessage } from "./useExtensionApi";

export function InputBox() {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendMessage(trimmed);
    setText("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      style={{
        borderTop: "1px solid var(--vscode-panel-border)",
        padding: "8px",
        display: "flex",
        gap: "8px",
      }}
    >
      <textarea
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="输入消息... (Enter 发送, Shift+Enter 换行)"
        rows={2}
        style={{
          flex: 1,
          resize: "none",
          fontFamily: "var(--vscode-font-family)",
          fontSize: "var(--vscode-font-size)",
          color: "var(--vscode-input-foreground)",
          backgroundColor: "var(--vscode-input-background)",
          border: "1px solid var(--vscode-input-border)",
          borderRadius: "4px",
          padding: "6px 8px",
        }}
      />
      <button
        onClick={handleSend}
        disabled={!text.trim()}
        style={{
          padding: "4px 12px",
          border: "none",
          borderRadius: "4px",
          backgroundColor: "var(--vscode-button-background)",
          color: "var(--vscode-button-foreground)",
          cursor: "pointer",
          alignSelf: "flex-end",
        }}
      >
        发送
      </button>
    </div>
  );
}
