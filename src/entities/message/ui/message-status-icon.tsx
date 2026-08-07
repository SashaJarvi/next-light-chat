import type { MessageStatus } from "../model/types";

const STATUS_LABEL: Record<MessageStatus, string> = {
  queued: "Queued",
  sending: "Sending…",
  delivered: "Delivered",
  failed: "Not sent",
};

const STATUS_ICON: Record<MessageStatus, string> = {
  queued: "…",
  sending: "…",
  delivered: "✓✓",
  failed: "!",
};

/** Status is exposed as text (not just an icon) so it's readable by screen readers. */
export function MessageStatusIcon({ status }: { status: MessageStatus }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-zinc-400 dark:text-zinc-500">
      <span aria-hidden="true">{STATUS_ICON[status]}</span>
      <span>{STATUS_LABEL[status]}</span>
    </span>
  );
}
