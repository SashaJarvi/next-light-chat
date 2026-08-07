"use client";

import { useEffect, useState } from "react";
import { chatWireMessageSchema, useChatStore } from "@/entities/message";
import { WS_URL } from "@/shared/config";
import {
  createReconnectingSocket,
  type ConnectionStatus,
  type CreateWebSocket,
} from "@/shared/lib/ws";

const DELIVERY_TIMEOUT_MS = 5000;

export interface UseChatConnectionResult {
  status: ConnectionStatus;
}

/**
 * Owns the single WebSocket connection for the chat panel in one effect:
 * opens the socket on mount, drains queued messages whenever the connection
 * opens or the store's message list changes (new sends, retries), times out
 * messages that never echo back, and triggers the store's rehydration
 * (skipped on the server, since `localStorage` doesn't exist there).
 *
 * `createWebSocket` is an injectable seam for tests; production call sites
 * omit it and get the real `WebSocket`.
 */
export function useChatConnection(createWebSocket?: CreateWebSocket): UseChatConnectionResult {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    void useChatStore.persist.rehydrate();

    const deliveryTimers = new Map<string, ReturnType<typeof setTimeout>>();

    function clearDeliveryTimer(id: string) {
      const timer = deliveryTimers.get(id);
      if (timer !== undefined) {
        clearTimeout(timer);
        deliveryTimers.delete(id);
      }
    }

    function drain() {
      if (socket.getStatus() !== "open") return;

      const { messages, markSending, markFailed } = useChatStore.getState();
      for (const message of messages) {
        if (message.status !== "queued") continue;

        markSending(message.id);
        const sent = socket.send(
          JSON.stringify({ id: message.id, text: message.text, sentAt: message.sentAt }),
        );
        if (!sent) {
          markFailed(message.id);
          continue;
        }
        deliveryTimers.set(
          message.id,
          setTimeout(() => {
            deliveryTimers.delete(message.id);
            markFailed(message.id);
          }, DELIVERY_TIMEOUT_MS),
        );
      }
    }

    const socket = createReconnectingSocket({
      url: WS_URL,
      createWebSocket,
      onStatusChange: (nextStatus) => {
        setStatus(nextStatus);
        if (nextStatus === "open") drain();
      },
      onMessage: (data) => {
        let payload: unknown;
        try {
          payload = JSON.parse(data);
        } catch {
          return;
        }
        const parsed = chatWireMessageSchema.safeParse(payload);
        if (!parsed.success) return;

        clearDeliveryTimer(parsed.data.id);
        useChatStore.getState().receiveEcho(parsed.data.id, parsed.data.text, parsed.data.sentAt);
      },
    });

    const unsubscribe = useChatStore.subscribe((state, previous) => {
      if (state.messages !== previous.messages) drain();
    });

    socket.connect();

    return () => {
      unsubscribe();
      socket.close();
      deliveryTimers.forEach((timer) => clearTimeout(timer));
      deliveryTimers.clear();
    };
  }, [createWebSocket]);

  return { status };
}
