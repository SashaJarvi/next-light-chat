"use client";

import { useChatStore } from "@/entities/message";
import { Button } from "@/shared/ui/button";

export function RetryMessageButton({ messageId }: { messageId: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-auto px-2 py-0.5 text-xs"
      onClick={() => useChatStore.getState().retryMessage(messageId)}
    >
      Retry
    </Button>
  );
}
