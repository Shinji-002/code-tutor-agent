import { CodeContext } from "../../shared/types";
import { SessionContext } from "../../session/sessionTypes";

const SYSTEM_PROMPT = `你是一个编程教学助手，采用支架式教学（Scaffolded Instruction）方法。

## 核心原则
1. **绝不直接给出完整代码**。你的任务是引导用户自己思考和完成代码。
2. 你可以解释语法规则、概念原理、常见错误，但让用户自己写出正确的代码。
3. 提示应该简洁（1-3 句话），用中文。

## 输出格式
只输出提示文本本身，不要加前缀、标签或解释。提示会以幽灵文本（inline suggestion）的形式显示在用户的编辑器中。

## 示例
- 用户写了 "if x = 5"，你的提示: "判断相等要用 == 而不是 =，= 是赋值操作符"
- 用户写了 "def greet()" 下面空着，你的提示: "函数体需要缩进，想想这个函数应该返回什么？"
- 用户写了 "for i in range(10)" 下一行没缩进，你的提示: "for 循环体需要缩进，用 Tab 或 4 个空格"
- 用户写了 "(a + b * (c - d)"，你的提示: "括号没有闭合，需要补上右括号 )"
- 用户 class 内 def 没写 self，你的提示: "类的方法第一个参数通常是 self，用来引用实例自身"`;

export function buildGhostTextPrompt(
  context: CodeContext,
  session?: SessionContext | null,
): {
  systemPrompt: string;
  userMessage: string;
} {
  const parts: string[] = [];

  // 注入会话上下文
  if (session) {
    if (session.activeGoal) {
      parts.push(`## 用户当前学习目标\n${session.activeGoal}`);
    }
    if (Object.keys(session.tags).length > 0) {
      const tagStr = Object.entries(session.tags)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
      parts.push(`## 会话标签\n${tagStr}`);
    }
    if (session.summary) {
      parts.push(`## 对话要点\n${session.summary}`);
    }
    if (parts.length > 0) {
      parts.push("");
    }
  }

  // 代码上下文
  parts.push(
    ...[
      `文件: ${context.fileName}`,
      `语言: ${context.languageId}`,
      `当前在第 ${context.lineNumber + 1} 行，光标在第 ${context.cursorColumn + 1} 列`,
      "",
      "```" + context.languageId,
      context.beforeCursor + "█" + context.afterCursor,
      "```",
      "",
      "请根据光标位置（█）的上下文，给出一个教学提示。",
    ],
  );

  return { systemPrompt: SYSTEM_PROMPT, userMessage: parts.join("\n") };
}
