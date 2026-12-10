"use client";

import React from "react";
import { formatText } from "../helpers";
import { typingStore } from "../typing-store";

/**
 * Teks bubble AI yang sedang diketik. Satu-satunya komponen yang re-render tiap tick.
 * Kosong → titik-titik "AI sedang menyiapkan"; ada teks → teks + kursor.
 * `onGrow` dipanggil setelah teks bertambah supaya chat bisa ikut scroll ke bawah.
 */
export function TypingText({
  id,
  isUser,
  onGrow,
}: {
  id: string;
  isUser: boolean;
  onGrow?: () => void;
}) {
  const text = React.useSyncExternalStore(
    (cb: () => void) => typingStore.subscribe(id, cb),
    () => typingStore.get(id),
    () => "",
  );

  React.useLayoutEffect(() => {
    onGrow?.();
  }, [text, onGrow]);

  if (!text) {
    return (
      <span className="inline-flex items-center gap-1.5 py-1" aria-label="AI sedang mengetik">
        <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none [animation-delay:-0.3s]" />
        <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none [animation-delay:-0.15s]" />
        <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none" />
      </span>
    );
  }

  return (
    <>
      {formatText(text, isUser)}
      <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse motion-reduce:animate-none rounded-full bg-slate-300" />
    </>
  );
}
