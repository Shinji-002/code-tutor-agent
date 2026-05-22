export interface CodeContext {
  beforeCursor: string;
  afterCursor: string;
  currentLine: string;
  cursorColumn: number;
  lineNumber: number;
  languageId: string;
  fileName: string;
}

export interface LLMConfig {
  apiKey: string;
  apiEndpoint: string;
  model: string;
}
