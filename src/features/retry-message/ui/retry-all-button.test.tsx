import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useChatStore } from "@/entities/message";
import { RetryAllButton } from "./retry-all-button";

beforeEach(() => {
  useChatStore.setState({ messages: [], hasHydrated: false });
  localStorage.clear();
});

describe("RetryAllButton", () => {
  it("renders nothing when there are no failed messages", () => {
    render(<RetryAllButton />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("re-queues every failed message, leaving others untouched", async () => {
    const a = useChatStore.getState().addMessage("A");
    const b = useChatStore.getState().addMessage("B");
    useChatStore.getState().markFailed(a.id);
    useChatStore.getState().markSending(b.id);

    render(<RetryAllButton />);
    await userEvent.click(screen.getByRole("button", { name: "Retry all" }));

    expect(useChatStore.getState().messages[0].status).toBe("queued");
    expect(useChatStore.getState().messages[1].status).toBe("sending");
  });
});
