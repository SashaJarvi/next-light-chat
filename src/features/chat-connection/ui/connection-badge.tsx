import { StatusDot, type StatusTone } from "@/shared/ui/status-dot";
import type { ConnectionStatus } from "@/shared/lib/ws";

const STATUS_CONFIG: Record<ConnectionStatus, { tone: StatusTone; label: string; pulse?: boolean }> = {
  connecting: { tone: "warning", label: "Connecting…", pulse: true },
  open: { tone: "success", label: "Online" },
  closed: { tone: "danger", label: "No network" },
};

export function ConnectionBadge({ status }: { status: ConnectionStatus }) {
  const { tone, label, pulse } = STATUS_CONFIG[status];
  return <StatusDot tone={tone} label={label} pulse={pulse} />;
}
