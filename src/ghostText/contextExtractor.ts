import * as vscode from "vscode";
import { CodeContext } from "../shared/types";

/**
 * 从文档和光标位置提取代码上下文，供 LLM 分析。
 * 取光标前 30 行作为上下文窗口，足够覆盖大多数初学者的函数/类定义范围。
 */
export function extractContext(
  document: vscode.TextDocument,
  position: vscode.Position,
): CodeContext {
  const beforeLines: string[] = [];
  for (let i = Math.max(0, position.line - 30); i < position.line; i++) {
    beforeLines.push(document.lineAt(i).text);
  }

  const line = document.lineAt(position.line);
  const beforeCursor = beforeLines.join("\n");
  const currentLine = line.text;
  const afterCursor = line.text.slice(position.character);
  const textBeforeOnCurrentLine = line.text.slice(0, position.character);

  return {
    beforeCursor: beforeCursor
      ? beforeCursor + "\n" + textBeforeOnCurrentLine
      : textBeforeOnCurrentLine,
    afterCursor,
    currentLine,
    cursorColumn: position.character,
    lineNumber: position.line,
    languageId: document.languageId,
    fileName: document.fileName,
  };
}
