import type { ChatMessage, ConversationDocument, TrimOptions, TrimResult } from "./types.ts";

export const DEFAULT_MAX_TOKENS = 3000;
const MESSAGE_OVERHEAD = 4;

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function messageText(message: ChatMessage): string {
  return `${message.role}: ${message.content}`;
}

export function countTokens(
  messages: ChatMessage[],
  estimator: (text: string) => number = estimateTokens,
): number {
  return messages.reduce((total, message) => {
    return total + estimator(messageText(message)) + MESSAGE_OVERHEAD;
  }, 0);
}

function toMessage(value: unknown, index: number): ChatMessage {
  if (!isRecord(value)) {
    throw new Error(`message ${index} must be an object`);
  }
  if (typeof value.content !== "string") {
    throw new Error(`message ${index} content must be a string`);
  }
  return {
    ...value,
    role: typeof value.role === "string" ? value.role : "user",
    content: value.content,
  };
}

export function normalizeConversation(input: unknown): ConversationDocument {
  if (Array.isArray(input)) {
    return { messages: input.map((message, index) => toMessage(message, index)) };
  }
  if (!isRecord(input)) {
    throw new Error("conversation must be an object or array");
  }
  if (!Array.isArray(input.messages)) {
    throw new Error("conversation.messages must be an array");
  }
  return {
    ...input,
    messages: input.messages.map((message, index) => toMessage(message, index)),
  };
}

function findDropIndex(messages: ChatMessage[], keepSystem: boolean): number {
  for (let index = 0; index < messages.length; index += 1) {
    if (!keepSystem || messages[index].role !== "system") {
      return index;
    }
  }
  return -1;
}

export function trimConversation(input: unknown, options: TrimOptions): TrimResult {
  if (!Number.isFinite(options.maxTokens) || options.maxTokens <= 0) {
    throw new Error("maxTokens must be a positive number");
  }
  const document = normalizeConversation(input);
  const estimator = options.estimator ?? estimateTokens;
  const keepSystem = options.keepSystem ?? true;
  const originalTokens = countTokens(document.messages, estimator);
  const messages = document.messages.slice();
  let dropped = 0;

  while (countTokens(messages, estimator) > options.maxTokens) {
    const index = findDropIndex(messages, keepSystem);
    if (index === -1) {
      break;
    }
    messages.splice(index, 1);
    dropped += 1;
  }

  const finalTokens = countTokens(messages, estimator);
  if (finalTokens > options.maxTokens) {
    throw new Error("unable to trim conversation below maxTokens");
  }

  return {
    document: { ...document, messages },
    originalTokens,
    finalTokens,
    dropped,
  };
}
