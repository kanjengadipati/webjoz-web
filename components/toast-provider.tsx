"use client";

import { AlertIcon, CheckIcon, CloseIcon, InfoIcon, Button, NotificationCard } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
} from "react";

import { cn } from "@/lib/utils";
import Link from "next/link";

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

type Toast = {
  id: number;
  title: string;
  message?: string;
  tone: ToastTone;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  autoClose: boolean;
  durationMs?: number;
  position: ToastPosition;
  aiDetails?: string;
  suggestions?: import("@/lib/types").Suggestion[];
};

type ToastContextValue = {
  pushToast: (title: string, tone?: ToastTone, options?: ToastOptions) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_STYLES: Record<ToastTone, string> = {
  success: "border-emerald-200 bg-emerald-50/95 text-emerald-950 shadow-emerald-900/10 dark:border-emerald-300/15 dark:bg-emerald-500/8 dark:text-white dark:shadow-black/10",
  error: "border-red-200 bg-red-50/95 text-red-950 shadow-red-900/10 dark:border-red-200/45 dark:bg-red-950/95 dark:text-white dark:shadow-red-950/35",
  info: "border-slate-200 bg-white/95 text-slate-950 shadow-slate-900/10 dark:border-white/8 dark:bg-slate-900/60 dark:text-white dark:shadow-black/10",
};

let toastCounter = 0;

function generateToastId() {
  toastCounter = toastCounter > 1_000_000 ? 1 : toastCounter + 1;
  return Date.now() * 1000 + toastCounter;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const toastLabels = locale === "id"
    ? { close: "Tutup", tones: { default: "INFO" as const, success: "SUKSES" as const, error: "GAGAL" as const, warning: "PERINGATAN" as const, info: "INFO" as const } }
    : { close: "Close", tones: { default: "DEFAULT" as const, success: "SUCCESS" as const, error: "ERROR" as const, warning: "WARNING" as const, info: "INFO" as const } };
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<number, number>>(new Map());
  const recentRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((title: string, tone: ToastTone = "info", options: ToastOptions = {}) => {
    const now = Date.now();
    const key = `${tone}:${title}:${options.message ?? ""}`;
    const lastShownAt = recentRef.current.get(key);

    // Toast dengan aksi (Undo) selalu tampil; aksi beruntun butuh umpan balik baru.
    if (!options.onAction && lastShownAt && now - lastShownAt < 1800) {
      return;
    }

    if (!options.onAction) recentRef.current.set(key, now);
    const id = generateToastId();
    const autoClose = options.autoClose ?? true;
    const durationMs = options.durationMs ?? 2800;
    setToasts((current) => {
      const nextToast = {
        id,
        title,
        message: options.message,
        tone,
        actionLabel: options.actionLabel,
        actionHref: options.actionHref,
        onAction: options.onAction,
        autoClose,
        durationMs,
        position: options.position ?? "top-right",
        aiDetails: options.aiDetails,
        suggestions: options.suggestions,
      };

      if (!options.onAction && current.some((toast) => toast.tone === nextToast.tone && toast.title === nextToast.title && toast.message === nextToast.message)) {
        return current;
      }

      return [...current.slice(-2), nextToast];
    });

    if (autoClose) {
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
        timersRef.current.delete(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    }
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed left-1/2 top-4 z-50 flex w-[min(calc(100%_-_2rem),30rem)] -translate-x-1/2 flex-col gap-2 sm:top-6 [&>*]:pointer-events-auto">
        {toasts.filter((toast) => toast.position === "top-center").map((toast) => (
          <ToastNotice key={toast.id} toast={toast} dismissToast={dismissToast} labels={toastLabels} />
        ))}
      </div>
      <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(calc(100%_-_2rem),24rem)] flex-col gap-2 sm:right-6 sm:top-6 [&>*]:pointer-events-auto">
        {toasts.filter((toast) => toast.position === "top-right").map((toast) => (
          <ToastNotice key={toast.id} toast={toast} dismissToast={dismissToast} labels={toastLabels} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastNotice({ toast, dismissToast, labels }: { toast: Toast; dismissToast: (id: number) => void; labels: { close: string; tones: Record<"default"|"success"|"error"|"warning"|"info", string> } }) {
  const tone: "success" | "error" | "info" = toast.tone === "success" ? "success" : toast.tone === "error" ? "error" : "info";

  const action = toast.actionLabel
    ? {
        label: toast.actionLabel,
        onClick: () => {
          toast.onAction?.();
          if (toast.actionHref) window.location.href = toast.actionHref;
          dismissToast(toast.id);
        },
      }
    : undefined;

  return (
    <NotificationCard
      title={toast.title}
      description={toast.message}
      tone={tone}
      duration={toast.autoClose ? (toast.durationMs ?? 2800) : undefined}
      onClose={() => dismissToast(toast.id)}
      action={action}
      labels={labels}
    >
      {toast.aiDetails ? (
        <div className="rounded-lg bg-current/[0.06] px-2 py-1 text-[11px] leading-4 text-current opacity-80">
          {toast.aiDetails}
        </div>
      ) : null}
      {toast.suggestions && toast.suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {toast.suggestions.map((suggestion, idx) => {
            const isPrimary = suggestion.priority === "primary";
            const btnClass = cn(
              "h-8 border px-3 text-current transition-colors text-xs font-medium rounded-md flex items-center",
              isPrimary
                ? "border-current/30 bg-current/10 hover:bg-current/15"
                : "border-transparent bg-transparent hover:bg-current/5",
            );
            if (suggestion.url) {
              return (
                <Link key={idx} href={suggestion.url} className={btnClass} onClick={() => dismissToast(toast.id)}>
                  {suggestion.title}
                </Link>
              );
            }
            return (
              <button key={idx} type="button" className={btnClass} onClick={() => dismissToast(toast.id)}>
                {suggestion.title}
              </button>
            );
          })}
        </div>
      ) : null}
    </NotificationCard>
  );
}

function toastIcon(tone: ToastTone) {
  if (tone === "success") {
    return (
      <div className="flex size-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-300/10 dark:text-emerald-200/80">
        <CheckIcon className="size-3.5" />
      </div>
    );
  }

  if (tone === "error") {
    return (
      <div className="flex size-7 items-center justify-center rounded-full bg-red-100 text-red-800 dark:bg-red-100/95 dark:text-red-800">
        <AlertIcon className="size-4" />
      </div>
    );
  }

  return (
    <div className="flex size-6 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-white/8 dark:text-white/65">
      <InfoIcon className="size-3.5" />
    </div>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return value;
}
