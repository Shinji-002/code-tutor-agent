export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface SessionContext {
  tags: Record<string, string>;
  messages: Message[];
  summary: string;
  activeGoal: string | null;
}

export function createEmptySession(): SessionContext {
  return {
    tags: {},
    messages: [],
    summary: "",
    activeGoal: null,
  };
}
