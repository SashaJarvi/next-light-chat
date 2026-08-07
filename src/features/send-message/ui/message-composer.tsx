"use client";

import { useState, type SubmitEvent } from "react";
import { useChatStore } from "@/entities/message";
import { Button } from "@/shared/ui/button";

export function MessageComposer() {
  const [text, setText] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    useChatStore.getState().addMessage(trimmed);
    setText("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800"
    >
      <label htmlFor="chat-message-input" className="sr-only">
        Message
      </label>
      <input
        id="chat-message-input"
        type="text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Type a message…"
        autoComplete="off"
        className="flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
      />
      <Button type="submit" disabled={text.trim().length === 0}>
        Send
      </Button>
    </form>
  );
}
