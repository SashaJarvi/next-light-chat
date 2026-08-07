import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MeetingsBoard } from "./meetings-board";

const MEETINGS = [
  { id: "1", title: "Design review", date: "2026-08-07T14:00:00.000Z", status: "scheduled" },
  { id: "2", title: "Sprint planning", date: "2026-08-08T09:30:00.000Z", status: "completed" },
];

function renderBoard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MeetingsBoard />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("MeetingsBoard", () => {
  it("shows a loading state before the query resolves", () => {
    global.fetch = jest.fn().mockReturnValue(new Promise(() => {})) as unknown as typeof fetch;

    renderBoard();

    expect(screen.getByText("Loading meetings…")).toBeInTheDocument();
  });

  it("renders the meeting list once fetched", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => MEETINGS,
    }) as unknown as typeof fetch;

    renderBoard();

    expect(await screen.findByText("Design review")).toBeInTheDocument();
    expect(screen.getByText("Sprint planning")).toBeInTheDocument();
  });

  it("shows an empty state when there are no meetings", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    }) as unknown as typeof fetch;

    renderBoard();

    expect(await screen.findByText("No meetings scheduled.")).toBeInTheDocument();
  });

  it("shows an error message when the fetch fails", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      json: async () => ({}),
    }) as unknown as typeof fetch;

    renderBoard();

    expect(await screen.findByRole("alert")).toHaveTextContent(/500/);
  });

  it("refetches when the Update button is clicked", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => MEETINGS,
    }) as unknown as typeof fetch;

    renderBoard();
    await screen.findByText("Design review");
    expect(fetch).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Update" }));

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });
});
