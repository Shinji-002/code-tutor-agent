import * as vscode from "vscode";
import { EventEmitter } from "events";
import {
  SessionContext,
  Message,
  createEmptySession,
} from "./sessionTypes";

const STORAGE_KEY = "codeTutor.session";

export class SessionState extends EventEmitter {
  private session: SessionContext;

  constructor(private storage: vscode.Memento) {
    super();
    this.session = storage.get<SessionContext>(STORAGE_KEY) ?? createEmptySession();
  }

  get context(): Readonly<SessionContext> {
    return this.session;
  }

  addMessage(role: "user" | "assistant", content: string): Message {
    const msg: Message = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role,
      content,
      timestamp: Date.now(),
    };
    this.session.messages.push(msg);
    this.save();
    this.emit("changed", this.session);
    return msg;
  }

  setTag(key: string, value: string): void {
    this.session.tags[key] = value;
    this.save();
    this.emit("changed", this.session);
  }

  removeTag(key: string): void {
    delete this.session.tags[key];
    this.save();
    this.emit("changed", this.session);
  }

  setGoal(goal: string | null): void {
    this.session.activeGoal = goal;
    this.save();
    this.emit("changed", this.session);
  }

  clearMessages(): void {
    this.session.messages = [];
    this.save();
    this.emit("changed", this.session);
  }

  setSummary(summary: string): void {
    this.session.summary = summary;
    this.save();
    this.emit("changed", this.session);
  }

  private save(): void {
    this.storage.update(STORAGE_KEY, this.session);
  }
}
