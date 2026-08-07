export type ConnectionStatus = "connecting" | "open" | "closed";

/**
 * Minimal WebSocket surface this module depends on. Decoupled from the DOM
 * `WebSocket` type so a hand-rolled mock can implement it directly in tests.
 */
export interface WebSocketLike {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onopen: (() => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
}

export type CreateWebSocket = (url: string) => WebSocketLike;

export interface ReconnectingSocketOptions {
  url: string;
  /** Injectable so tests can drive every branch without a real socket. */
  createWebSocket?: CreateWebSocket;
  baseDelayMs?: number;
  maxDelayMs?: number;
  onOpen?: () => void;
  onMessage?: (data: string) => void;
  onStatusChange?: (status: ConnectionStatus) => void;
}

export interface ReconnectingSocket {
  connect: () => void;
  close: () => void;
  send: (data: string) => boolean;
  getStatus: () => ConnectionStatus;
}

const READY_STATE_OPEN = 1;
const DEFAULT_BASE_DELAY_MS = 300;
const DEFAULT_MAX_DELAY_MS = 5000;
const BACKOFF_MULTIPLIER = 2;
const JITTER_RATIO = 0.25;

function defaultCreateWebSocket(url: string): WebSocketLike {
  return new WebSocket(url) as unknown as WebSocketLike;
}

function computeBackoffDelay(attempt: number, baseDelayMs: number, maxDelayMs: number): number {
  const delay = Math.min(baseDelayMs * BACKOFF_MULTIPLIER ** attempt, maxDelayMs);
  const jitter = delay * JITTER_RATIO * (Math.random() * 2 - 1);
  return Math.max(0, Math.round(delay + jitter));
}

/**
 * A WebSocket client that reconnects on unexpected close with exponential
 * backoff (300ms base, doubling, capped at 5s, ±25% jitter reset on a
 * successful open), and reconnects immediately with backoff reset when the
 * browser regains network connectivity. `close()` is intentional teardown —
 * it suppresses further reconnect attempts.
 */
export function createReconnectingSocket(options: ReconnectingSocketOptions): ReconnectingSocket {
  const {
    url,
    createWebSocket = defaultCreateWebSocket,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    maxDelayMs = DEFAULT_MAX_DELAY_MS,
    onOpen,
    onMessage,
    onStatusChange,
  } = options;

  let socket: WebSocketLike | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectAttempt = 0;
  let isClosedByUser = true;
  let status: ConnectionStatus = "closed";
  let isOnlineListenerAttached = false;

  function setStatus(next: ConnectionStatus) {
    if (status === next) return;
    status = next;
    onStatusChange?.(status);
  }

  function clearReconnectTimer() {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function teardownCurrentSocket() {
    if (!socket) return;
    const stale = socket;
    socket = null;
    stale.onopen = null;
    stale.onmessage = null;
    stale.onclose = null;
    stale.onerror = null;
    stale.close();
  }

  function scheduleReconnect() {
    if (isClosedByUser) return;
    clearReconnectTimer();
    const delay = computeBackoffDelay(reconnectAttempt, baseDelayMs, maxDelayMs);
    reconnectAttempt += 1;
    reconnectTimer = setTimeout(openSocket, delay);
  }

  function openSocket() {
    clearReconnectTimer();
    teardownCurrentSocket();
    setStatus("connecting");

    const nextSocket = createWebSocket(url);
    socket = nextSocket;

    nextSocket.onopen = () => {
      reconnectAttempt = 0;
      setStatus("open");
      onOpen?.();
    };
    nextSocket.onmessage = (event) => {
      onMessage?.(event.data);
    };
    nextSocket.onclose = () => {
      setStatus("closed");
      if (!isClosedByUser) {
        scheduleReconnect();
      }
    };
    nextSocket.onerror = () => {
      // The `close` event that follows carries the actual reconnect logic.
    };
  }

  function handleOnline() {
    if (isClosedByUser || status === "open") return;
    reconnectAttempt = 0;
    openSocket();
  }

  function attachOnlineListener() {
    if (isOnlineListenerAttached || typeof window === "undefined") return;
    window.addEventListener("online", handleOnline);
    isOnlineListenerAttached = true;
  }

  function detachOnlineListener() {
    if (!isOnlineListenerAttached || typeof window === "undefined") return;
    window.removeEventListener("online", handleOnline);
    isOnlineListenerAttached = false;
  }

  return {
    connect() {
      isClosedByUser = false;
      reconnectAttempt = 0;
      attachOnlineListener();
      openSocket();
    },
    close() {
      isClosedByUser = true;
      clearReconnectTimer();
      detachOnlineListener();
      teardownCurrentSocket();
      setStatus("closed");
    },
    send(data: string) {
      if (socket && socket.readyState === READY_STATE_OPEN) {
        socket.send(data);
        return true;
      }
      return false;
    },
    getStatus() {
      return status;
    },
  };
}
