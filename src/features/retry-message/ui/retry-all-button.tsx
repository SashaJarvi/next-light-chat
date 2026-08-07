"use client";

import { useChatStore } from "@/entities/message";
import { Button } from "@/shared/ui/button";

export function RetryAllButton() {
  const hasFailedMessages = useChatStore((state) =>
    state.messages.some((message) => message.status === "failed"),
  );

  if (!hasFailedMessages) return null;

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => useChatStore.getState().retryAllFailed()}
    >
      Retry all
    </Button>
  );
}
