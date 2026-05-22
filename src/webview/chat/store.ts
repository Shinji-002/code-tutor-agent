import { create } from "zustand";
import { Message } from "./types";

interface ChatStore {
  messages: Message[];
  tags: Record<string, string>;
  summary: string;
  activeGoal: string | null;
  loading: boolean;

  setMessages: (messages: Message[]) => void;
  setSession: (
    tags: Record<string, string>,
    summary: string,
    activeGoal: string | null,
  ) => void;
  setLoading: (loading: boolean) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  tags: {},
  summary: "",
  activeGoal: null,
  loading: false,

  setMessages: (messages) => set({ messages }),
  setSession: (tags, summary, activeGoal) =>
    set({ tags, summary, activeGoal }),
  setLoading: (loading) => set({ loading }),
}));
