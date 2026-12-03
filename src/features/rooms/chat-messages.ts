import type { ChatMessage } from '../../shared/domain/types';

// Preserve U+200D (ZWJ) so compound emoji like 👩‍💻 render intact.
const disallowed = /[\u200B-\u200C\uFEFF\u202A-\u202E\u2066-\u2069\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

// Keep the outgoing text identical to the server echo used to confirm delivery.
export const normalizeChatText = (text: string) => text.replace(disallowed, '').replace(/\s+/g, ' ').trim();

export function mergeChatMessages(previous: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-50);
}
