import * as vscode from "vscode";

const channel = vscode.window.createOutputChannel("Code Tutor Agent", { log: true });

export const logger = {
  info(msg: string) {
    channel.info(msg);
  },
  warn(msg: string) {
    channel.warn(msg);
  },
  error(msg: string) {
    channel.error(msg);
  },
  show() {
    channel.show();
  },
};
