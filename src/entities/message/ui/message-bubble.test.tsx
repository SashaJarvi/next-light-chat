import { render, screen } from "@testing-library/react";
import { MessageBubble } from "./message-bubble";
import type { ChatMessage } from "../model/types";

const MY_MESSAGE: ChatMessage = {
  id: "1",
  author: "me",
  text: "Hello there",
  sentAt: "2026-08-08T14:00:00.000Z",
  status: "delivered",
};

const SUPPORT_MESSAGE: ChatMessage = {
  ...MY_MESSAGE,
  id: "1:echo",
  author: "support",
  text: "Hello there",
};

describe("MessageBubble", () => {
  it("shows the message text and a status for the user's own messages", () => {
    render(<MessageBubble message={MY_MESSAGE} />);

    expect(screen.getByText("Hello there")).toBeInTheDocument();
    expect(screen.getByText("Delivered")).toBeInTheDocument();
  });

  it("does not show a delivery status for support messages", () => {
    render(<MessageBubble message={SUPPORT_MESSAGE} />);

    expect(screen.getByText("Hello there")).toBeInTheDocument();
    expect(screen.queryByText("Delivered")).not.toBeInTheDocument();
  });

  it("renders the optional action slot", () => {
    render(<MessageBubble message={MY_MESSAGE} action={<button>Retry</button>} />);

    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
