import type { ReactNode } from "react";
import { formatDateTime } from "@/shared/lib/format";
import type { ChatMessage } from "../model/types";
import { MessageStatusIcon } from "./message-status-icon";

export interface MessageBubbleProps {
  message: ChatMessage;
  /** Optional interactive slot (e.g. a Retry button), composed in by the caller. */
  action?: ReactNode;
}

export function MessageBubble({ message, action }: MessageBubbleProps) {
  const isMine = message.author === "me";

  return (
    <li className={`flex flex-col gap-1 ${isMine ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm break-words ${
          isMine
            ? "bg-blue-600 text-white"
            : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
        }`}
      >
        {message.text}
      </div>
      <div className="flex items-center gap-2 px-1">
        <time dateTime={message.sentAt} className="text-xs text-zinc-400 dark:text-zinc-500">
          {formatDateTime(message.sentAt)}
        </time>
        {isMine ? <MessageStatusIcon status={message.status} /> : null}
        {action}
      </div>
    </li>
  );
}
