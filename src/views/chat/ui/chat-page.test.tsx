import { render, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/shared/api";
import { ChatPage } from "./chat-page";

describe("ChatPage", () => {
  it("renders the server-prefetched meetings list without a client fetch", async () => {
    // The RSC prefetch calls getMeetings() directly (see chat-page.tsx), not
    // fetch("/api/meetings"), so this proves the list came from the server
    // prefetch rather than a client-side request.
    global.fetch = jest.fn();

    // HydrationBoundary reads the ambient QueryClient via context, same as
    // it would under the real app/providers.tsx in the root layout. Using
    // getQueryClient() (not a bare `new QueryClient()`) matters here: it
    // carries the same staleTime as production, so hydrated data isn't
    // immediately treated as stale and silently refetched on mount.
    const queryClient = getQueryClient();
    render(<QueryClientProvider client={queryClient}>{await ChatPage()}</QueryClientProvider>);

    expect(await screen.findByText("Design review: chat widget")).toBeInTheDocument();
    expect(screen.getByText("Sprint planning")).toBeInTheDocument();
    expect(screen.getByText("Live chat support")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});
