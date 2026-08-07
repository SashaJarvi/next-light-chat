import { act, renderHook, waitFor } from "@testing-library/react";
import { useChatStore } from "@/entities/message";
import type { WebSocketLike } from "@/shared/lib/ws";
import { useChatConnection } from "./use-chat-connection";

const READY_STATE_CONNECTING = 0;
const READY_STATE_OPEN = 1;
const READY_STATE_CLOSED = 3;

class MockWebSocket implements WebSocketLike {
  static instances: MockWebSocket[] = [];

  readyState = READY_STATE_CONNECTING;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  sent: string[] = [];

  constructor(public url: string) {
    MockWebSocket.instances.push(this);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = READY_STATE_CLOSED;
    this.onclose?.();
  }

  triggerOpen() {
    this.readyState = READY_STATE_OPEN;
    this.onopen?.();
  }

  triggerMessage(data: string) {
    this.onmessage?.({ data });
  }
}

function createWebSocket(url: string): WebSocketLike {
  return new MockWebSocket(url);
}

function latestSocket(): MockWebSocket {
  const instance = MockWebSocket.instances.at(-1);
  if (!instance) throw new Error("no socket created yet");
  return instance;
}

beforeEach(() => {
  MockWebSocket.instances = [];
  useChatStore.setState({ messages: [], hasHydrated: false });
  localStorage.clear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("useChatConnection", () => {
  it("starts 'connecting' and flips to 'open' once the socket connects", () => {
    const { result, unmount } = renderHook(() => useChatConnection(createWebSocket));

    expect(result.current.status).toBe("connecting");

    act(() => {
      latestSocket().triggerOpen();
    });

    expect(result.current.status).toBe("open");
    unmount();
  });

  it("drains a persisted queued message once the socket opens", async () => {
    useChatStore.getState().addMessage("Hello");

    const { unmount } = renderHook(() => useChatConnection(createWebSocket));

    act(() => {
      latestSocket().triggerOpen();
    });

    await waitFor(() => {
      expect(useChatStore.getState().messages[0].status).toBe("sending");
    });
    expect(latestSocket().sent).toHaveLength(1);
    unmount();
  });

  it("drains a message queued after the socket is already open", async () => {
    const { unmount } = renderHook(() => useChatConnection(createWebSocket));

    act(() => {
      latestSocket().triggerOpen();
    });
    act(() => {
      useChatStore.getState().addMessage("Hi there");
    });

    await waitFor(() => {
      expect(useChatStore.getState().messages[0].status).toBe("sending");
    });
    unmount();
  });

  it("marks a message delivered and appends a support reply when its echo arrives", async () => {
    const message = useChatStore.getState().addMessage("Hello");
    const { unmount } = renderHook(() => useChatConnection(createWebSocket));

    act(() => {
      latestSocket().triggerOpen();
    });
    await waitFor(() => expect(useChatStore.getState().messages[0].status).toBe("sending"));

    act(() => {
      latestSocket().triggerMessage(
        JSON.stringify({ id: message.id, text: "Hello", sentAt: message.sentAt }),
      );
    });

    const messages = useChatStore.getState().messages;
    expect(messages[0].status).toBe("delivered");
    expect(messages[1]).toMatchObject({ author: "support", text: "Hello" });
    unmount();
  });

  it("ignores malformed or schema-invalid incoming payloads", () => {
    const { unmount } = renderHook(() => useChatConnection(createWebSocket));

    act(() => {
      latestSocket().triggerOpen();
    });
    act(() => {
      latestSocket().triggerMessage("not json");
      latestSocket().triggerMessage(JSON.stringify({ foo: "bar" }));
    });

    expect(useChatStore.getState().messages).toHaveLength(0);
    unmount();
  });

  it("marks a message failed if no echo arrives within the delivery timeout", () => {
    jest.useFakeTimers();
    useChatStore.getState().addMessage("Hello");
    const { unmount } = renderHook(() => useChatConnection(createWebSocket));

    act(() => {
      latestSocket().triggerOpen();
    });
    expect(useChatStore.getState().messages[0].status).toBe("sending");

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(useChatStore.getState().messages[0].status).toBe("failed");
    unmount();
  });

  it("marks a message failed immediately if the underlying send reports failure", () => {
    const { unmount } = renderHook(() => useChatConnection(createWebSocket));

    act(() => {
      latestSocket().triggerOpen();
    });
    act(() => {
      // Socket silently dropped: the wrapper still reports "open", but the
      // underlying connection can no longer write.
      latestSocket().readyState = READY_STATE_CLOSED;
      useChatStore.getState().addMessage("Hello");
    });

    expect(useChatStore.getState().messages[0].status).toBe("failed");
    unmount();
  });

  it("closes the socket on unmount", () => {
    const { unmount } = renderHook(() => useChatConnection(createWebSocket));

    act(() => {
      latestSocket().triggerOpen();
    });
    unmount();

    expect(latestSocket().readyState).toBe(READY_STATE_CLOSED);
  });
});
