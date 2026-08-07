"use client";

import { useEffect, useRef } from "react";
import { MessageBubble, useChatStore } from "@/entities/message";
import { ConnectionBadge, useChatConnection } from "@/features/chat-connection";
import { RetryAllButton, RetryMessageButton } from "@/features/retry-message";
import { MessageComposer } from "@/features/send-message";
import { Panel } from "@/shared/ui/panel";

export function ChatBox() {
  const { status } = useChatConnection();
  const hasHydrated = useChatStore((state) => state.hasHydrated);
  const messages = useChatStore((state) => state.messages);
  const feedRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    feedRef.current?.lastElementChild?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <Panel
      title="Live chat support"
      actions={<ConnectionBadge status={status} />}
      className="lg:h-[32rem]"
    >
      <ul
        ref={feedRef}
        role="log"
        aria-live="polite"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3"
      >
        {!hasHydrated || messages.length === 0 ? (
          <p className="px-1 py-6 text-sm text-zinc-500 dark:text-zinc-400">
            Send a message to start the conversation.
          </p>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              action={
                message.status === "failed" ? (
                  <RetryMessageButton messageId={message.id} />
                ) : undefined
              }
            />
          ))
        )}
      </ul>
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-zinc-200 px-4 py-2 dark:border-zinc-800">
        <RetryAllButton />
      </div>
      <MessageComposer />
    </Panel>
  );
}
