"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { request } from "@/lib/api/client";
import { createContentSaveQueue, type SaveStatus } from "@/lib/content-save-queue";

type ContentData = { content?: Record<string, unknown>; content_version?: number; tracking_codes?: Record<string, string>; has_unpublished_changes?: boolean; design_token?: Record<string, any> | null };

/** Muat dan autosave konten satu situs. `onLoaded` dipanggil setiap kali data server dipakai ulang. */
export function useContentSave(
  siteId: number,
  token: string | null | undefined,
  tenantId: number | string | null | undefined,
  onLoaded: (content: Record<string, any>, data: ContentData) => void,
  onError: (error: unknown) => void,
) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [loadState, setLoadState] = useState<"loading" | "ready" | "failed">("loading");
  // null: belum diketahui (mis. API lama).
  const [unpublished, setUnpublished] = useState<boolean | null>(null);
  // Lewat ref: ganti bahasa atau refresh token tidak boleh memuat ulang halaman.
  const latest = useRef({ token, onLoaded, onError });
  useEffect(() => {
    latest.current = { token, onLoaded, onError };
  });
  const lastData = useRef<ContentData>({});

  const { queue, setSectionVariant } = useMemo(() => {
    const path = `/sites/${siteId}/content`;
    const headers = { "X-Tenant-ID": String(tenantId ?? "") };
    const snapshot = (data: ContentData) => {
      lastData.current = { ...lastData.current, ...data };
      setUnpublished(data.has_unpublished_changes ?? null);
      return { content: data.content ?? {}, version: data.content_version ?? 0 };
    };
    const queue = createContentSaveQueue({
      load: async () => {
        const res = await request<ContentData>(path, { headers }, latest.current.token ?? undefined);
        return snapshot(res.data ?? {});
      },
      put: async (content, base_version) => {
        const res = await request<ContentData>(
          path,
          { method: "PUT", headers, body: JSON.stringify({ content, base_version }) },
          latest.current.token ?? undefined,
        );
        return snapshot(res.data ?? {});
      },
      onStatus: (next, error) => {
        setStatus(next);
        if (next === "error") latest.current.onError(error);
      },
    });
    /** Ganti varian tampilan satu section di draf; mengembalikan design token baru. */
    const setSectionVariant = async (section: "catalog" | "menu" | "cart" | "item_detail", variant: string) => {
      await queue.external(async (base_version) => {
        const res = await request<ContentData>(
          `/sites/${siteId}/section-variant`,
          { method: "PATCH", headers, body: JSON.stringify({ section, variant, base_version }) },
          latest.current.token ?? undefined,
        );
        return snapshot(res.data ?? {});
      });
      return lastData.current.design_token ?? null;
    };
    return { queue, setSectionVariant };
  }, [siteId, tenantId]);

  const reload = useCallback(async () => {
    setLoadState("loading");
    try {
      const { content } = await queue.reload();
      latest.current.onLoaded(content, lastData.current);
      setLoadState("ready");
    } catch (error) {
      latest.current.onError(error);
      setLoadState("failed");
    }
  }, [queue]);

  const ready = Boolean(token && tenantId);
  useEffect(() => {
    if (ready) void reload();
  }, [ready, reload]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!queue.hasUnsaved()) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void queue.flush(); // pindah halaman: kirim sisa perubahan sekarang
    };
  }, [queue]);

  /** Simpan sekarang; versi draf, atau null bila masih ada yang belum tersimpan. */
  const saveNow = useCallback(async () => {
    const ok = await queue.flush();
    return ok && !queue.hasUnsaved() ? queue.version() : null;
  }, [queue]);
  const markPublished = useCallback(() => setUnpublished(false), []);

  // Isian yang belum tersimpan juga belum terbit.
  const hasUnpublished = unpublished !== null && (unpublished || (status !== "idle" && status !== "saved"));

  return { queue, status, loadState, reload, saveNow, setSectionVariant, hasUnpublished, markPublished };
}
