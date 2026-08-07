import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createId } from "@/shared/lib/id";
import type { ChatMessage } from "./types";

export interface ChatStoreState {
  messages: ChatMessage[];
  /**
   * False until the persisted store has finished reading `localStorage`.
   * The feed renders empty until this flips, on both server and client, so
   * there is nothing for the client's first paint to mismatch against.
   */
  hasHydrated: boolean;
  addMessage: (text: string) => ChatMessage;
  markSending: (id: string) => void;
  markFailed: (id: string) => void;
  receiveEcho: (id: string, text: string, sentAt: string) => void;
  retryMessage: (id: string) => void;
  retryAllFailed: () => void;
  demoteInFlightMessages: () => void;
  setHasHydrated: (value: boolean) => void;
}

export const useChatStore = create<ChatStoreState>()(
  persist(
    (set, get) => ({
      messages: [],
      hasHydrated: false,

      addMessage: (text) => {
        const message: ChatMessage = {
          id: createId(),
          author: "me",
          text,
          sentAt: new Date().toISOString(),
          status: "queued",
        };
        set({ messages: [...get().messages, message] });
        return message;
      },

      markSending: (id) => {
        set({
          messages: get().messages.map((message) =>
            message.id === id ? { ...message, status: "sending" } : message,
          ),
        });
      },

      markFailed: (id) => {
        set({
          messages: get().messages.map((message) =>
            message.id === id && message.status !== "delivered"
              ? { ...message, status: "failed" }
              : message,
          ),
        });
      },

      receiveEcho: (id, text, sentAt) => {
        const original = get().messages.find((message) => message.id === id);
        if (!original) return;

        set({
          messages: [
            ...get().messages.map((message) =>
              message.id === id ? { ...message, status: "delivered" as const } : message,
            ),
            { id: `${id}:echo`, author: "support", text, sentAt, status: "delivered" },
          ],
        });
      },

      retryMessage: (id) => {
        set({
          messages: get().messages.map((message) =>
            message.id === id && message.status === "failed"
              ? { ...message, status: "queued" }
              : message,
          ),
        });
      },

      retryAllFailed: () => {
        set({
          messages: get().messages.map((message) =>
            message.status === "failed" ? { ...message, status: "queued" } : message,
          ),
        });
      },

      demoteInFlightMessages: () => {
        set({
          messages: get().messages.map((message) =>
            message.status === "sending" ? { ...message, status: "queued" } : message,
          ),
        });
      },

      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: "chat-messages",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ messages: state.messages }),
      // `localStorage` doesn't exist during SSR. Auto-hydration is skipped
      // here, and triggered manually from a client-only effect instead
      // (see `useChatConnection`), so the module never touches it on the
      // server.
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        state?.demoteInFlightMessages();
        state?.setHasHydrated(true);
      },
    },
  ),
);
