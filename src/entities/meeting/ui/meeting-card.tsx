import { formatDateTime } from "@/shared/lib/format";
import type { Meeting } from "../model/types";
import { MeetingStatusBadge } from "./meeting-status-badge";

export function MeetingCard({ meeting }: { meeting: Meeting }) {
  return (
    <li className="flex flex-col gap-1 border-b border-zinc-100 px-4 py-3 last:border-b-0 dark:border-zinc-900">
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{meeting.title}</p>
      <div className="flex items-center justify-between gap-2">
        <time dateTime={meeting.date} className="text-xs text-zinc-500 dark:text-zinc-400">
          {formatDateTime(meeting.date)}
        </time>
        <MeetingStatusBadge status={meeting.status} />
      </div>
    </li>
  );
}
