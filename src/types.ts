export interface ChatMessage {
  role: string;
  content: string;
  [key: string]: unknown;
}

export interface ConversationDocument {
  messages: ChatMessage[];
  [key: string]: unknown;
}

export interface TrimOptions {
  maxTokens: number;
  keepSystem?: boolean;
  estimator?: (text: string) => number;
}

export interface TrimResult {
  document: ConversationDocument;
  originalTokens: number;
  finalTokens: number;
  dropped: number;
}
