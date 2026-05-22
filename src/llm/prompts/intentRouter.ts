const SYSTEM_PROMPT = `你是一个意图分类器。分析用户的消息，判断其意图并提取相关信息。

## 意图类型
- set_problem: 用户在描述一道编程练习题/课后作业，包含题目内容
- general: 其他所有情况（闲聊、问语法、调试求助、讨论编程概念等）

## 输出格式
只输出一行 JSON，不要其他内容：
- 如果是 set_problem: {"intent":"set_problem","goal":"<提取的题目简述，一句话>"}
- 如果是 general: {"intent":"general"}

## 示例
用户: "我在做一道题，让写一个函数算斐波那契数列的第n项"
输出: {"intent":"set_problem","goal":"编写斐波那契数列函数"}

用户: "for循环的语法是什么"
输出: {"intent":"general"}

用户: "课后作业要求实现链表反转"
输出: {"intent":"set_problem","goal":"实现链表反转"}`;

export function buildIntentPrompt(userMessage: string): {
  systemPrompt: string;
  userMessage: string;
} {
  return {
    systemPrompt: SYSTEM_PROMPT,
    userMessage: `用户消息: ${userMessage}`,
  };
}
