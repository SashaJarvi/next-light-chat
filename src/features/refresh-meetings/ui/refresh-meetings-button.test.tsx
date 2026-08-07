import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { meetingsQueryKey } from "@/entities/meeting";
import { RefreshMeetingsButton } from "./refresh-meetings-button";

function renderWithClient(queryClient: QueryClient) {
  return render(
    <QueryClientProvider client={queryClient}>
      <RefreshMeetingsButton />
    </QueryClientProvider>,
  );
}

describe("RefreshMeetingsButton", () => {
  it("renders an Update button", () => {
    renderWithClient(new QueryClient());
    expect(screen.getByRole("button", { name: "Update" })).toBeInTheDocument();
  });

  it("refetches the meetings query key when clicked", async () => {
    const queryClient = new QueryClient();
    const refetchSpy = jest.spyOn(queryClient, "refetchQueries");
    renderWithClient(queryClient);

    await userEvent.click(screen.getByRole("button", { name: "Update" }));

    expect(refetchSpy).toHaveBeenCalledWith({ queryKey: meetingsQueryKey });
  });

  it("shows a busy, disabled state while the meetings query is fetching", async () => {
    const queryClient = new QueryClient();
    // Never resolves within the test, keeping the query in a fetching state.
    queryClient.prefetchQuery({
      queryKey: meetingsQueryKey,
      queryFn: () => new Promise(() => {}),
    });

    renderWithClient(queryClient);

    const button = await screen.findByRole("button", { name: "Update" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });
});
