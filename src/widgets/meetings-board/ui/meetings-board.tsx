"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMeetings, meetingsQueryKey, MeetingCard } from "@/entities/meeting";
import { RefreshMeetingsButton } from "@/features/refresh-meetings";
import { Panel } from "@/shared/ui/panel";

export function MeetingsBoard() {
  const { data, isPending, isError, error } = useQuery({
    queryKey: meetingsQueryKey,
    queryFn: fetchMeetings,
  });

  return (
    <Panel title="Upcoming meetings" actions={<RefreshMeetingsButton />}>
      {isPending ? (
        <p className="px-4 py-6 text-sm text-zinc-500 dark:text-zinc-400">Loading meetings…</p>
      ) : isError ? (
        <p role="alert" className="px-4 py-6 text-sm text-red-600 dark:text-red-400">
          Couldn&apos;t load meetings: {error.message}
        </p>
      ) : data.length === 0 ? (
        <p className="px-4 py-6 text-sm text-zinc-500 dark:text-zinc-400">No meetings scheduled.</p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {data.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
