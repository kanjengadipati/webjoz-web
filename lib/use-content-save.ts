"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { request } from "@/lib/api/client";
import { createContentSaveQueue, type SaveStatus } from "@/lib/content-save-queue";

type ContentData = { content?: Record<string, unknown>; content_version?: number; tracking_codes?: Record<string, string> };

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
  // Lewat ref: ganti bahasa atau refresh token tidak boleh memuat ulang halaman.
  const latest = useRef({ token, onLoaded, onError });
  useEffect(() => {
    latest.current = { token, onLoaded, onError };
  });
  const lastData = useRef<ContentData>({});

  const queue = useMemo(() => {
    const path = `/sites/${siteId}/content`;
    const headers = { "X-Tenant-ID": String(tenantId ?? "") };
    const snapshot = (data: ContentData) => {
      lastData.current = { ...lastData.current, ...data };
      return { content: data.content ?? {}, version: data.content_version ?? 0 };
    };
    return createContentSaveQueue({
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

  return { queue, status, loadState, reload };
}
