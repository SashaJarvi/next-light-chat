import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useChatStore } from "@/entities/message";
import { RetryMessageButton } from "./retry-message-button";

beforeEach(() => {
  useChatStore.setState({ messages: [], hasHydrated: false });
  localStorage.clear();
});

describe("RetryMessageButton", () => {
  it("re-queues the failed message it points at", async () => {
    const message = useChatStore.getState().addMessage("Hello");
    useChatStore.getState().markFailed(message.id);

    render(<RetryMessageButton messageId={message.id} />);
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(useChatStore.getState().messages[0].status).toBe("queued");
  });
});
