import { useChatStore } from "./chat-store";

function resetStore() {
  useChatStore.setState({ messages: [], hasHydrated: false });
}

beforeEach(() => {
  resetStore();
  localStorage.clear();
});

describe("useChatStore", () => {
  it("addMessage appends a queued message from 'me' immediately", () => {
    const message = useChatStore.getState().addMessage("Hello");

    expect(message.status).toBe("queued");
    expect(message.author).toBe("me");
    expect(useChatStore.getState().messages).toEqual([message]);
  });

  it("markSending transitions a message to sending", () => {
    const message = useChatStore.getState().addMessage("Hello");
    useChatStore.getState().markSending(message.id);

    expect(useChatStore.getState().messages[0].status).toBe("sending");
  });

  it("markFailed transitions a non-delivered message to failed", () => {
    const message = useChatStore.getState().addMessage("Hello");
    useChatStore.getState().markSending(message.id);
    useChatStore.getState().markFailed(message.id);

    expect(useChatStore.getState().messages[0].status).toBe("failed");
  });

  it("markFailed does not override an already-delivered message", () => {
    const message = useChatStore.getState().addMessage("Hello");
    useChatStore.getState().receiveEcho(message.id, "Hello", "2026-08-08T00:00:00.000Z");

    useChatStore.getState().markFailed(message.id);

    expect(useChatStore.getState().messages[0].status).toBe("delivered");
  });

  it("receiveEcho marks the original delivered and appends a support reply", () => {
    const message = useChatStore.getState().addMessage("Hello");

    useChatStore.getState().receiveEcho(message.id, "Hello", "2026-08-08T00:00:00.000Z");

    const messages = useChatStore.getState().messages;
    expect(messages).toHaveLength(2);
    expect(messages[0].status).toBe("delivered");
    expect(messages[1]).toMatchObject({
      id: `${message.id}:echo`,
      author: "support",
      text: "Hello",
      status: "delivered",
    });
  });

  it("receiveEcho ignores an unknown id", () => {
    useChatStore.getState().receiveEcho("unknown-id", "Hello", "2026-08-08T00:00:00.000Z");

    expect(useChatStore.getState().messages).toHaveLength(0);
  });

  it("retryMessage re-queues a failed message", () => {
    const message = useChatStore.getState().addMessage("Hello");
    useChatStore.getState().markFailed(message.id);

    useChatStore.getState().retryMessage(message.id);

    expect(useChatStore.getState().messages[0].status).toBe("queued");
  });

  it("retryMessage is a no-op for a message that isn't failed", () => {
    const message = useChatStore.getState().addMessage("Hello");

    useChatStore.getState().retryMessage(message.id);

    expect(useChatStore.getState().messages[0].status).toBe("queued");
  });

  it("retryAllFailed re-queues every failed message, leaving others untouched", () => {
    const a = useChatStore.getState().addMessage("A");
    const b = useChatStore.getState().addMessage("B");
    useChatStore.getState().markSending(a.id);
    useChatStore.getState().markFailed(a.id);
    useChatStore.getState().markSending(b.id);

    useChatStore.getState().retryAllFailed();

    expect(useChatStore.getState().messages[0].status).toBe("queued");
    expect(useChatStore.getState().messages[1].status).toBe("sending");
  });

  it("demoteInFlightMessages moves 'sending' back to 'queued'", () => {
    const message = useChatStore.getState().addMessage("Hello");
    useChatStore.getState().markSending(message.id);

    useChatStore.getState().demoteInFlightMessages();

    expect(useChatStore.getState().messages[0].status).toBe("queued");
  });

  it("setHasHydrated updates the hydration flag", () => {
    expect(useChatStore.getState().hasHydrated).toBe(false);

    useChatStore.getState().setHasHydrated(true);

    expect(useChatStore.getState().hasHydrated).toBe(true);
  });

  it("persists only messages to localStorage, and demotes in-flight messages on rehydrate", async () => {
    localStorage.setItem(
      "chat-messages",
      JSON.stringify({
        state: {
          messages: [
            {
              id: "1",
              author: "me",
              text: "Hi",
              sentAt: "2026-08-08T00:00:00.000Z",
              status: "sending",
            },
          ],
        },
        version: 0,
      }),
    );

    await useChatStore.persist.rehydrate();

    expect(useChatStore.getState().messages[0].status).toBe("queued");
    expect(useChatStore.getState().hasHydrated).toBe(true);
  });
});
