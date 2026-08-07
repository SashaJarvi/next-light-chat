import { z } from "zod";

export const MESSAGE_STATUSES = ["queued", "sending", "delivered", "failed"] as const;
export const messageStatusSchema = z.enum(MESSAGE_STATUSES);
export type MessageStatus = z.infer<typeof messageStatusSchema>;

export const MESSAGE_AUTHORS = ["me", "support"] as const;
export type MessageAuthor = (typeof MESSAGE_AUTHORS)[number];

export interface ChatMessage {
  id: string;
  author: MessageAuthor;
  text: string;
  sentAt: string;
  status: MessageStatus;
}

/** Wire format written to the socket; the echo server returns it unchanged. */
export const chatWireMessageSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  sentAt: z.string().min(1),
});
export type ChatWireMessage = z.infer<typeof chatWireMessageSchema>;
