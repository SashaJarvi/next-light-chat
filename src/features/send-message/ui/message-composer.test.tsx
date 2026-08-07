import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useChatStore } from "@/entities/message";
import { MessageComposer } from "./message-composer";

beforeEach(() => {
  useChatStore.setState({ messages: [], hasHydrated: false });
  localStorage.clear();
});

describe("MessageComposer", () => {
  it("queues a message and clears the input on submit", async () => {
    render(<MessageComposer />);
    const input = screen.getByLabelText("Message");

    await userEvent.type(input, "Hello there");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(useChatStore.getState().messages).toMatchObject([
      { text: "Hello there", status: "queued", author: "me" },
    ]);
    expect(input).toHaveValue("");
  });

  it("submits on Enter (native form semantics)", async () => {
    render(<MessageComposer />);
    const input = screen.getByLabelText("Message");

    await userEvent.type(input, "Hi{enter}");

    expect(useChatStore.getState().messages).toHaveLength(1);
  });

  it("disables Send and does not queue a message for blank input", async () => {
    render(<MessageComposer />);

    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();

    const input = screen.getByLabelText("Message");
    await userEvent.type(input, "   ");

    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    expect(useChatStore.getState().messages).toHaveLength(0);
  });
});
