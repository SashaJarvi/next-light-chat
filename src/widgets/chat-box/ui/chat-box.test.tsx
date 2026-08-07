import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useChatStore } from "@/entities/message";
import { ChatBox } from "./chat-box";

// The connection hook owns a real WebSocket and is exercised on its own in
// features/chat-connection; here it's stubbed so this widget test only
// verifies composition and rendering.
jest.mock("@/features/chat-connection", () => ({
  ...jest.requireActual("@/features/chat-connection"),
  useChatConnection: () => ({ status: "open" }),
}));

beforeEach(() => {
  useChatStore.setState({ messages: [], hasHydrated: true });
  localStorage.clear();
});

describe("ChatBox", () => {
  it("shows the connection status", () => {
    render(<ChatBox />);

    expect(screen.getByText("Online")).toBeInTheDocument();
  });

  it("shows an empty state when there are no messages yet", () => {
    render(<ChatBox />);

    expect(screen.getByText("Send a message to start the conversation.")).toBeInTheDocument();
  });

  it("renders existing messages and a Retry action only for failed ones", () => {
    const ok = useChatStore.getState().addMessage("Hi");
    useChatStore.getState().receiveEcho(ok.id, "Hi", ok.sentAt);
    const failing = useChatStore.getState().addMessage("Oops");
    useChatStore.getState().markFailed(failing.id);

    render(<ChatBox />);

    expect(screen.getAllByText("Hi")).not.toHaveLength(0);
    expect(screen.getByText("Oops")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("shows Retry all only once a message has failed", () => {
    const { rerender } = render(<ChatBox />);
    expect(screen.queryByRole("button", { name: "Retry all" })).not.toBeInTheDocument();

    act(() => {
      const message = useChatStore.getState().addMessage("Oops");
      useChatStore.getState().markFailed(message.id);
    });
    rerender(<ChatBox />);

    expect(screen.getByRole("button", { name: "Retry all" })).toBeInTheDocument();
  });

  it("queues a new message from the composer", async () => {
    render(<ChatBox />);

    await userEvent.type(screen.getByLabelText("Message"), "New message{enter}");

    expect(useChatStore.getState().messages).toMatchObject([{ text: "New message" }]);
  });
});
