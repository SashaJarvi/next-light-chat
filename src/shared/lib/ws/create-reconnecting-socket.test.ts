import {
  createReconnectingSocket,
  type ReconnectingSocket,
  type ReconnectingSocketOptions,
  type WebSocketLike,
} from "./create-reconnecting-socket";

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

  triggerServerClose() {
    this.readyState = READY_STATE_CLOSED;
    this.onclose?.();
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

let activeSockets: ReconnectingSocket[] = [];

// `close()` detaches the 'online' listener it attaches to the shared jsdom
// `window`; without closing every socket created in a test, that listener
// leaks into later tests and makes them create extra sockets.
function makeSocket(options: ReconnectingSocketOptions): ReconnectingSocket {
  const socket = createReconnectingSocket(options);
  activeSockets.push(socket);
  return socket;
}

beforeEach(() => {
  MockWebSocket.instances = [];
  activeSockets = [];
  jest.useFakeTimers();
});

afterEach(() => {
  activeSockets.forEach((socket) => socket.close());
  jest.useRealTimers();
});

describe("createReconnectingSocket", () => {
  it("connects and reports status transitions through open", () => {
    const statuses: string[] = [];
    const socket = makeSocket({
      url: "ws://localhost:8081",
      createWebSocket,
      onStatusChange: (status) => statuses.push(status),
    });

    socket.connect();
    expect(socket.getStatus()).toBe("connecting");

    latestSocket().triggerOpen();
    expect(socket.getStatus()).toBe("open");
    expect(statuses).toEqual(["connecting", "open"]);
  });

  it("send() writes to the socket only while open, and reports success", () => {
    const socket = makeSocket({ url: "ws://x", createWebSocket });
    socket.connect();

    expect(socket.send("hi")).toBe(false);

    latestSocket().triggerOpen();
    expect(socket.send("hi")).toBe(true);
    expect(latestSocket().sent).toEqual(["hi"]);
  });

  it("delivers incoming messages via onMessage", () => {
    const onMessage = jest.fn();
    const socket = makeSocket({ url: "ws://x", createWebSocket, onMessage });
    socket.connect();
    latestSocket().triggerOpen();

    latestSocket().triggerMessage('{"id":"1"}');

    expect(onMessage).toHaveBeenCalledWith('{"id":"1"}');
  });

  it("reconnects with doubling backoff after an unexpected close", () => {
    const socket = makeSocket({
      url: "ws://x",
      createWebSocket,
      baseDelayMs: 300,
      maxDelayMs: 5000,
    });
    socket.connect();
    latestSocket().triggerOpen();
    expect(MockWebSocket.instances).toHaveLength(1);

    // First failure: backoff attempt 0 -> 300ms +/- 25% (max 375ms).
    latestSocket().triggerServerClose();
    expect(socket.getStatus()).toBe("closed");
    jest.advanceTimersByTime(400);
    expect(MockWebSocket.instances).toHaveLength(2);

    // Second failure without reopening: attempt 1 -> 600ms +/- 25% (min 450ms).
    latestSocket().triggerServerClose();
    jest.advanceTimersByTime(400);
    expect(MockWebSocket.instances).toHaveLength(2);
    jest.advanceTimersByTime(400); // cumulative 800ms, above the 750ms max
    expect(MockWebSocket.instances).toHaveLength(3);
  });

  it("resets backoff to the base delay after a successful open", () => {
    const socket = makeSocket({
      url: "ws://x",
      createWebSocket,
      baseDelayMs: 300,
      maxDelayMs: 5000,
    });
    socket.connect();
    latestSocket().triggerOpen();
    latestSocket().triggerServerClose();
    jest.advanceTimersByTime(400);
    expect(MockWebSocket.instances).toHaveLength(2);

    latestSocket().triggerOpen(); // recovers, resets the attempt counter
    latestSocket().triggerServerClose();
    jest.advanceTimersByTime(400); // back to ~300ms base delay, not ~600ms
    expect(MockWebSocket.instances).toHaveLength(3);
  });

  it("caps the backoff delay at maxDelayMs after repeated failures", () => {
    const socket = makeSocket({
      url: "ws://x",
      createWebSocket,
      baseDelayMs: 300,
      maxDelayMs: 1000,
    });
    socket.connect();
    latestSocket().triggerOpen();

    for (let i = 0; i < 5; i += 1) {
      latestSocket().triggerServerClose();
      jest.advanceTimersByTime(1250); // above maxDelayMs (1000) + jitter (250)
    }

    expect(MockWebSocket.instances).toHaveLength(6);
  });

  it("close() suppresses reconnect", () => {
    const socket = makeSocket({ url: "ws://x", createWebSocket });
    socket.connect();
    latestSocket().triggerOpen();

    socket.close();
    expect(socket.getStatus()).toBe("closed");

    jest.advanceTimersByTime(10_000);
    expect(MockWebSocket.instances).toHaveLength(1);
  });

  it("send() returns false once closed", () => {
    const socket = makeSocket({ url: "ws://x", createWebSocket });
    socket.connect();
    latestSocket().triggerOpen();
    socket.close();

    expect(socket.send("too late")).toBe(false);
  });

  it("reconnects immediately, with backoff reset, on the browser 'online' event", () => {
    const socket = makeSocket({
      url: "ws://x",
      createWebSocket,
      baseDelayMs: 300,
      maxDelayMs: 5000,
    });
    socket.connect();
    latestSocket().triggerOpen();
    latestSocket().triggerServerClose();

    window.dispatchEvent(new Event("online"));
    expect(MockWebSocket.instances).toHaveLength(2);
  });

  it("ignores the 'online' event once already open", () => {
    const socket = makeSocket({ url: "ws://x", createWebSocket });
    socket.connect();
    latestSocket().triggerOpen();

    window.dispatchEvent(new Event("online"));

    expect(MockWebSocket.instances).toHaveLength(1);
  });

  it("ignores the 'online' event after close()", () => {
    const socket = makeSocket({ url: "ws://x", createWebSocket });
    socket.connect();
    latestSocket().triggerOpen();
    socket.close();

    window.dispatchEvent(new Event("online"));

    expect(MockWebSocket.instances).toHaveLength(1);
  });

  it("connect() is safe to call again, tearing down any previous socket", () => {
    const socket = makeSocket({ url: "ws://x", createWebSocket });
    socket.connect();
    const first = latestSocket();

    socket.connect();

    expect(first.onclose).toBeNull();
    expect(MockWebSocket.instances).toHaveLength(2);
  });
});
