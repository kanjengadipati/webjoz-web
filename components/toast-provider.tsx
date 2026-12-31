"use client";

import { createContext, ReactNode, useCallback, useContext, useMemo, useRef } from "react";
import Link from "next/link";
import { useNotification } from "webjoz-ui";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";
type ToastPosition = "top-right" | "top-center";

type ToastOptions = {
  message?: string;
  actionLabel?: string;
  actionHref?: string;
  /** Aksi kustom untuk tombol aksi (mis. Undo). Menutup toast setelah dipanggil. */
  onAction?: () => void;
  autoClose?: boolean;
  /** Durasi tampil (ms). Default 2800. */
  durationMs?: number;
  position?: ToastPosition;
  aiDetails?: string;
  suggestions?: import("@/lib/types").Suggestion[];
};

type ToastContextValue = {
  pushToast: (title: string, tone?: ToastTone, options?: ToastOptions) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

// Error tampil paling lama: pengguna perlu sempat membacanya.
const DURATION_MS: Record<ToastTone, number> = { success: 3000, info: 4000, error: 8000 };

/** Pembungkus tipis di atas notifikasi webjoz-ui; tampilan dan timer diurus di sana. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { open, dismiss } = useNotification();
  const counterRef = useRef(0);

  const pushToast = useCallback((title: string, tone: ToastTone = "info", options: ToastOptions = {}) => {
    const { message, actionLabel, actionHref, onAction, aiDetails, suggestions } = options;
    // Toast dengan aksi (Undo) selalu tampil baru. Selain itu, pesan yang sama menggantikan yang lama.
    const id = onAction ? `toast-action-${++counterRef.current}` : `toast:${tone}:${title}:${message ?? ""}`;
    const hasExtra = !!aiDetails || !!suggestions?.length;

    open({
      id,
      title,
      tone,
      description: message,
      placement: options.position ?? "top-right",
      duration: options.autoClose === false ? 0 : (options.durationMs ?? DURATION_MS[tone]),
      dedupe: !onAction,
      action: !actionLabel
        ? undefined
        : actionHref && !onAction
          ? { label: actionLabel, href: actionHref }
          : {
              label: actionLabel,
              onClick: () => {
                onAction?.();
                if (actionHref) window.location.href = actionHref;
              },
            },
      content: hasExtra ? (
        <ToastExtra aiDetails={aiDetails} suggestions={suggestions} onDone={() => dismiss(id)} />
      ) : undefined,
    });
  }, [open, dismiss]);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

function ToastExtra({ aiDetails, suggestions, onDone }: Pick<ToastOptions, "aiDetails" | "suggestions"> & { onDone: () => void }) {
  return (
    <>
      {aiDetails ? (
        <div className="rounded-lg bg-foreground/[0.06] px-2 py-1 text-[11px] leading-4 text-foreground opacity-80">
          {aiDetails}
        </div>
      ) : null}
      {suggestions && suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion, idx) => {
            const isPrimary = suggestion.priority === "primary";
            const btnClass = cn(
              "h-8 border px-3 text-foreground transition-colors text-xs font-medium rounded-md flex items-center",
              isPrimary
                ? "border-foreground/30 bg-foreground/10 hover:bg-foreground/15"
                : "border-transparent bg-transparent hover:bg-foreground/5",
            );
            if (suggestion.url) {
              return (
                <Link key={idx} href={suggestion.url} className={btnClass} onClick={() => onDone()}>
                  {suggestion.title}
                </Link>
              );
            }
            return (
              <button key={idx} type="button" className={btnClass} onClick={() => onDone()}>
                {suggestion.title}
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return value;
}
