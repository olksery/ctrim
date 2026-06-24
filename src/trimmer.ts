import type { ChatMessage } from "./types.ts";

export const DEFAULT_MAX_TOKENS = 3000;
const MESSAGE_OVERHEAD = 4;

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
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
