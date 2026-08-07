import { StatusDot, type StatusTone } from "@/shared/ui/status-dot";
import type { MeetingStatus } from "../model/types";

const STATUS_CONFIG: Record<MeetingStatus, { tone: StatusTone; label: string }> = {
  scheduled: { tone: "info", label: "Scheduled" },
  "in-progress": { tone: "success", label: "In progress" },
  completed: { tone: "neutral", label: "Completed" },
  cancelled: { tone: "danger", label: "Cancelled" },
};

export function MeetingStatusBadge({ status }: { status: MeetingStatus }) {
  const { tone, label } = STATUS_CONFIG[status];
  return <StatusDot tone={tone} label={label} />;
}
