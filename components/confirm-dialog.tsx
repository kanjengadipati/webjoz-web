"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Dialog } from "webjoz-ui";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

export interface ConfirmOptions {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  /** Default true: tombol merah untuk aksi yang menghapus atau memutus sesuatu. */
  danger?: boolean;
}

interface ConfirmDialogProps extends ConfirmOptions {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  children?: ReactNode;
}

export function ConfirmDialog({ open, title, description, confirmLabel, danger = true, loading = false, onConfirm, onCancel, children }: ConfirmDialogProps) {
  const { locale } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const isEN = locale === "en";
  // Ref supaya listener tidak dipasang ulang setiap render.
  const latest = useRef({ onCancel, loading });
  useEffect(() => { latest.current = { onCancel, loading }; });

  useEffect(() => {
    if (!open) return;
    const buttons = () => [...(rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="dialog"] button:not(:disabled)') ?? [])];
    // Fokus awal di "Batal", jadi Enter tidak langsung menghapus.
    rootRef.current?.querySelector<HTMLButtonElement>("[data-confirm-cancel]")?.focus();

    // Fase capture: dialog ini bisa muncul di atas Dialog lain, yang tidak boleh ikut bereaksi.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Tab") return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        if (!latest.current.loading) latest.current.onCancel();
        return;
      }
      const items = buttons();
      if (!items.length) return;
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = i === -1 ? 0 : (i + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open]);

  return (
    // z-index tinggi: konfirmasi bisa dipanggil dari popup yang memakai z-[9999].
    <div ref={rootRef} className="relative z-[100000]">
      <Dialog
        open={open}
        onOpenChange={(next) => { if (!next && !loading) onCancel(); }}
        title={title}
        footer={
          <>
            <Button data-confirm-cancel type="button" variant="outline" onClick={onCancel} disabled={loading}>
              {isEN ? "Cancel" : "Batal"}
            </Button>
            <Button type="button" variant={danger ? "destructive" : "default"} onClick={onConfirm} disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {confirmLabel ?? (danger ? (isEN ? "Delete" : "Hapus") : (isEN ? "Continue" : "Lanjutkan"))}
            </Button>
          </>
        }
      >
        {description ? <div className="text-sm leading-relaxed text-muted-foreground">{description}</div> : null}
        {children}
      </Dialog>
    </div>
  );
}

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

/** Pengganti window.confirm: `if (!(await confirm({ title }))) return;` */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ options: ConfirmOptions; open: boolean }>({ options: { title: "" }, open: false });
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const settle = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setState((s) => ({ ...s, open: false }));
  }, []);

  const confirm = useCallback<Confirm>((options) => new Promise((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setState({ options, open: true });
  }), []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog {...state.options} open={state.open} onConfirm={() => settle(true)} onCancel={() => settle(false)} />
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm harus dipakai di dalam ConfirmProvider");
  return confirm;
}
