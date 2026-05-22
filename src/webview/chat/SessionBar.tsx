import { useState } from "react";
import { useChatStore } from "./store";
import { setGoal, setTag, removeTag, clearHistory } from "./useExtensionApi";

const clearBtnStyle: React.CSSProperties = {
  cursor: "pointer",
  fontSize: "0.85em",
  color: "var(--vscode-errorForeground)",
  opacity: 0.7,
  flexShrink: 0,
};

function ClearButton() {
  const [confirm, setConfirm] = useState(false);
  if (!confirm) {
    return (
      <span onClick={() => setConfirm(true)} style={clearBtnStyle}>
        清空对话
      </span>
    );
  }
  return (
    <span style={{ ...clearBtnStyle, opacity: 1 }}>
      确定？
      <span onClick={() => { clearHistory(); setConfirm(false); }} style={{ marginLeft: "4px", fontWeight: "bold" }}>
        是
      </span>
      <span onClick={() => setConfirm(false)} style={{ marginLeft: "4px", opacity: 0.6 }}>
        否
      </span>
    </span>
  );
}

export function SessionBar() {
  const tags = useChatStore((s) => s.tags);
  const activeGoal = useChatStore((s) => s.activeGoal);
  const messages = useChatStore((s) => s.messages);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(activeGoal ?? "");
  const [editingTag, setEditingTag] = useState(false);
  const [tagKey, setTagKey] = useState("");
  const [tagValue, setTagValue] = useState("");

  const hasContent = activeGoal || Object.keys(tags).length > 0;

  if (!hasContent && !editingGoal && !editingTag) {
    return (
      <div
        style={{
          padding: "6px 12px",
          borderBottom: "1px solid var(--vscode-panel-border)",
          fontSize: "0.85em",
          color: "var(--vscode-descriptionForeground)",
          display: "flex",
          gap: "12px",
          alignItems: "center",
        }}
      >
        <span
          onClick={() => setEditingGoal(true)}
          style={{ cursor: "pointer", textDecoration: "underline" }}
        >
          设置学习目标
        </span>
        <span
          onClick={() => setEditingTag(true)}
          style={{ cursor: "pointer", textDecoration: "underline" }}
        >
          添加标签
        </span>
        {messages.length > 0 && <ClearButton />}
      </div>
    );
  }

  return (
    <div
      style={{
        padding: "6px 12px",
        borderBottom: "1px solid var(--vscode-panel-border)",
        fontSize: "0.85em",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* 目标 */}
          {editingGoal ? (
            <div style={{ display: "flex", gap: "4px", marginBottom: "4px" }}>
              <input
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="学习目标（如：斐波那契数列）"
                style={{
                  flex: 1,
                  fontFamily: "var(--vscode-font-family)",
                  fontSize: "var(--vscode-font-size)",
                  color: "var(--vscode-input-foreground)",
                  backgroundColor: "var(--vscode-input-background)",
                  border: "1px solid var(--vscode-input-border)",
                  borderRadius: "3px",
                  padding: "2px 4px",
                }}
              />
              <button
                onClick={() => {
                  setGoal(goalInput);
                  setEditingGoal(false);
                }}
                style={{
                  padding: "2px 6px",
                  border: "none",
                  borderRadius: "3px",
                  backgroundColor: "var(--vscode-button-background)",
                  color: "var(--vscode-button-foreground)",
                  cursor: "pointer",
                }}
              >
                确定
              </button>
            </div>
          ) : activeGoal ? (
            <div style={{ marginBottom: "4px", display: "flex", gap: "4px", alignItems: "center" }}>
              <span>目标: {activeGoal}</span>
              <span
                onClick={() => {
                  setGoalInput(activeGoal);
                  setEditingGoal(true);
                }}
                style={{ cursor: "pointer", opacity: 0.6 }}
              >
                ✏️
              </span>
            </div>
          ) : null}

          {/* 标签 */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", alignItems: "center" }}>
            {Object.entries(tags).map(([k, v]) => (
              <span
                key={k}
                style={{
                  backgroundColor: "var(--vscode-badge-background)",
                  color: "var(--vscode-badge-foreground)",
                  padding: "1px 6px",
                  borderRadius: "8px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                {k}: {v}
                <span
                  onClick={() => removeTag(k)}
                  style={{ cursor: "pointer", opacity: 0.7 }}
                >
                  ×
                </span>
              </span>
            ))}
            {editingTag ? (
              <div style={{ display: "flex", gap: "2px", alignItems: "center" }}>
                <input
                  value={tagKey}
                  onChange={(e) => setTagKey(e.target.value)}
                  placeholder="键"
                  style={{
                    width: "60px",
                    fontSize: "0.85em",
                    color: "var(--vscode-input-foreground)",
                    backgroundColor: "var(--vscode-input-background)",
                    border: "1px solid var(--vscode-input-border)",
                    borderRadius: "3px",
                    padding: "1px 4px",
                  }}
                />
                <input
                  value={tagValue}
                  onChange={(e) => setTagValue(e.target.value)}
                  placeholder="值"
                  style={{
                    width: "80px",
                    fontSize: "0.85em",
                    color: "var(--vscode-input-foreground)",
                    backgroundColor: "var(--vscode-input-background)",
                    border: "1px solid var(--vscode-input-border)",
                    borderRadius: "3px",
                    padding: "1px 4px",
                  }}
                />
                <button
                  onClick={() => {
                    if (tagKey.trim()) setTag(tagKey.trim(), tagValue.trim());
                    setTagKey("");
                    setTagValue("");
                    setEditingTag(false);
                  }}
                  style={{
                    padding: "1px 6px",
                    border: "none",
                    borderRadius: "3px",
                    backgroundColor: "var(--vscode-button-background)",
                    color: "var(--vscode-button-foreground)",
                    cursor: "pointer",
                    fontSize: "0.85em",
                  }}
                >
                  加
                </button>
              </div>
            ) : (
              <span
                onClick={() => setEditingTag(true)}
                style={{ cursor: "pointer", opacity: 0.5 }}
              >
                + 标签
              </span>
            )}
          </div>
        </div>
        {messages.length > 0 && <ClearButton />}
      </div>
    </div>
  );
}
