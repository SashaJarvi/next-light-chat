import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient } from "@/shared/api";
import { meetingsQueryKey } from "@/entities/meeting";
import { getMeetings } from "@/entities/meeting/server";
import { MeetingsBoard } from "@/widgets/meetings-board";
import { ChatBox } from "@/widgets/chat-box";

export async function ChatPage() {
  const queryClient = getQueryClient();

  // Awaited (not fire-and-forget) so the meetings list is present in the
  // initial HTML and readable with JavaScript disabled.
  await queryClient.prefetchQuery({
    queryKey: meetingsQueryKey,
    queryFn: getMeetings,
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4 lg:grid lg:grid-cols-[360px_1fr] lg:items-start">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <MeetingsBoard />
      </HydrationBoundary>
      <ChatBox />
    </main>
  );
}
