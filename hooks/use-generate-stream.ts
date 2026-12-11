// FILE: hooks/use-generate-stream.ts
// Hook ini menangani koneksi SSE ke /ai/public/generate-preview-stream
// dan memanggil callback setiap kali section baru datang.
//
// CARA PAKAI di site-wizard.tsx:
//   import { useGenerateStream } from "@/hooks/use-generate-stream";
//   const { startStream, cancelStream } = useGenerateStream({ onSection, onDesignToken, onDone, onError });

import { useRef, useCallback } from "react";
import { API_BASE_URL, GENERATE_STREAM_WATCHDOG_MS } from "@/lib/config";

const MAX_STREAM_RETRIES = 2;
const STREAM_RETRY_DELAYS_MS = [700, 1600];

// ─── Types ────────────────────────────────────────────────────────────────────

export type StreamSection =
  | "hero" | "about" | "benefits" | "testimonials"
  | "faq" | "cta" | "contact" | "header" | "footer"
  | "seo" | "menu" | "catalog";

export interface FieldIssue {
  path: string;
  reason: "empty" | "placeholder" | "too_short" | "cliche";
}

/** Alternatif layout (opsi 2..N) atas konten yang sama — hanya selisih terhadap layout hasil generate. */
export interface LayoutAlternative {
  rank: number;
  hero_style?: string;
  section_variants: Record<string, string>;
}

export interface StreamEvent {
  type: "started" | "design_token" | "section" | "done" | "error";
  section?: StreamSection;
  section_source?: number;
  data?: Record<string, any>;
  template_id?: string;
  generation_source?: number;
  quality_score?: number;
  quality_issues?: FieldIssue[];
  layout_alternatives?: LayoutAlternative[];
  error?: string;
}

export interface QualityResult {
  score: number;
  issues: FieldIssue[];
}

export interface GenerateStreamRequest {
  business_name: string;
  business_type: string;
  business_sub_type?: string;
  description?: string;
  template_id?: string;
  whatsapp?: string;
  service_area?: string;
  email?: string;
  mood?: string;
  language?: string;
  selling_points?: string[];
  story?: string;
  tagline?: string;
  proof?: string;
  /** Design token pilihan dari galeri — dipakai backend sebagai starting point (skip AI generate token). */
  design_token?: Record<string, any>;
  logo_url?: string;
  // v2 taxonomy fields (Tahap 4) — sent alongside v1 fields via adaptor
  archetype?: string;
  industry_id?: string;
  industry_custom?: string;
  industry_custom_ai?: string;
  entity?: "individual" | "organization";
  /** Pilihan "website untuk apa" di wizard. */
  purpose?: string;
}

export interface UseGenerateStreamOptions {
  /** Override watchdog timeout (ms) untuk stream generate. Default: GENERATE_STREAM_WATCHDOG_MS (env NEXT_PUBLIC_GENERATE_STREAM_WATCHDOG_MS, default 150000). */
  watchdogMs?: number;
  /** Dipanggil saat design token diterima (bisa dipanggil lebih dari sekali) */
  onDesignToken: (token: Record<string, any>) => void;
  /** Dipanggil setiap kali satu section konten diterima */
  onSection: (section: StreamSection, data: Record<string, any>, sectionSource?: number) => void;
  /** Dipanggil saat semua section sudah dikirim */
  onDone: (templateId: string, qualityScore: number, generationSource: number, qualityIssues?: FieldIssue[], layoutAlternatives?: LayoutAlternative[]) => void;
  /** Dipanggil jika terjadi error */
  onError: (message: string) => void;
}

async function waitBeforeRetry(ms: number, signal: AbortSignal) {
  if (signal.aborted) return;

  await new Promise<void>((resolve) => {
    const timeoutId = window.setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timeoutId);
        resolve();
      },
      { once: true },
    );
  });
}

function shouldRetryResponse(response: Response) {
  if (response.status === 429) return false;
  if (response.status >= 400 && response.status < 500) return false;
  return response.status >= 500 || !response.body;
}

function retryDelay(attempt: number) {
  return STREAM_RETRY_DELAYS_MS[attempt] ?? STREAM_RETRY_DELAYS_MS[STREAM_RETRY_DELAYS_MS.length - 1];
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useGenerateStream(options: UseGenerateStreamOptions) {
  const { onDesignToken, onSection, onDone, onError, watchdogMs } = options;

  // Watchdog timeout bisa di-override per instance; fallback ke konfigurasi env.
  const watchdogMsRef = useRef<number>(watchdogMs ?? GENERATE_STREAM_WATCHDOG_MS);
  watchdogMsRef.current = watchdogMs ?? GENERATE_STREAM_WATCHDOG_MS;

  // Use refs for callbacks to avoid stale closures and unnecessary re-creation
  const onDesignTokenRef = useRef(onDesignToken);
  const onSectionRef = useRef(onSection);
  const onDoneRef = useRef(onDone);
  const onErrorRef = useRef(onError);

  // Keep refs up to date every render without triggering re-creation of startStream
  onDesignTokenRef.current = onDesignToken;
  onSectionRef.current = onSection;
  onDoneRef.current = onDone;
  onErrorRef.current = onError;

  // Simpan referensi ke reader aktif agar bisa di-cancel
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cancelStream = useCallback(() => {
    try {
      readerRef.current?.cancel();
      abortRef.current?.abort();
    } catch {
      // ignore
    }
    readerRef.current = null;
    abortRef.current = null;
  }, []);

  const startStream = useCallback(
    async (req: GenerateStreamRequest) => {
      // Cancel stream sebelumnya jika masih berjalan
      cancelStream();

      const controller = new AbortController();
      abortRef.current = controller;

      let response: Response | null = null;
      let requestId = "unknown";
      const clientStart = performance.now();
      let lastMark = clientStart;

      function markStage(stage: string) {
        const now = performance.now();
        const elapsed = now - lastMark;
        lastMark = now;
        console.info(`[generate_stage] req=${requestId} stage=${stage} elapsed=${(elapsed / 1000).toFixed(2)}s`);
      }

      for (let attempt = 0; attempt <= MAX_STREAM_RETRIES; attempt += 1) {
        try {
          response = await fetch(`${API_BASE_URL}/ai/public/generate-preview-stream`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req),
            signal: controller.signal,
            // Tidak pakai credentials: "include" karena ini public endpoint
          });

          if (!shouldRetryResponse(response) || attempt === MAX_STREAM_RETRIES) {
            break;
          }
        } catch (err: any) {
          if (err?.name === "AbortError") return;
          if (attempt === MAX_STREAM_RETRIES) {
            onErrorRef.current(err?.message || "Gagal menghubungi server.");
            return;
          }
        }

        await waitBeforeRetry(retryDelay(attempt), controller.signal);
        if (controller.signal.aborted) return;
      }

      if (!response?.ok || !response.body) {
        try {
          const json = await response?.json();
          onErrorRef.current(json?.message || `HTTP ${response?.status || 0}`);
        } catch {
          onErrorRef.current(`HTTP ${response?.status || 0}`);
        }
        return;
      }

      requestId = response.headers.get("X-Request-ID") ?? "unknown";
      markStage("response_headers_received");

      // Baca stream per-line
      const reader = response.body.getReader();
      readerRef.current = reader;
      const decoder = new TextDecoder();
      let buffer = "";
      let isDoneReceived = false;
      let hasReceivedData = false;
      let lastTemplateId = req.template_id || "";

      // Watchdog timeout (configurable): cegah UI stuck jika stream backend terhenti tanpa event "done".
      // Default 150s; override via env NEXT_PUBLIC_GENERATE_STREAM_WATCHDOG_MS atau prop watchdogMs.
      // Harus lebih panjang dari AI_TIMEOUT_SECONDS (120s) di API agar semua retry provider
      // (Gemini 503, rate limit, dsb.) sempat selesai sebelum frontend cancel request.
      const watchdogMs = watchdogMsRef.current;
      const watchdogTimer = setTimeout(() => {
        if (isDoneReceived || controller.signal.aborted) return;
        console.warn(`[generate_stream] req=${requestId} watchdog timeout triggered after ${watchdogMs}ms`);
        isDoneReceived = true;
        try {
          reader.cancel();
        } catch {
          // ignore
        }
        if (hasReceivedData) {
          console.info(`[generate_stream] req=${requestId} completing gracefully with received sections`);
          onDoneRef.current(lastTemplateId || "TEMPLATE_DYNAMIC", 75, 1);
        } else {
          onErrorRef.current("Generasi website memakan waktu terlalu lama. Silakan coba lagi.");
        }
      }, watchdogMs);

      try {
        while (!isDoneReceived) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // SSE: event dipisahkan oleh "\n\n"
          const parts = buffer.split("\n\n");
          // Bagian terakhir mungkin belum lengkap — simpan di buffer
          buffer = parts.pop() ?? "";

          for (const part of parts) {
            const rawLines = part.split("\n").map((l) => l.trim()).filter(Boolean);
            if (rawLines.length === 0) continue;

            let eventType = "";
            let dataStr = "";
            for (const line of rawLines) {
              if (line.startsWith("event:")) {
                eventType = line.slice("event:".length).trim();
              } else if (line.startsWith("data:")) {
                const val = line.slice("data:".length).trim();
                dataStr = dataStr ? `${dataStr}\n${val}` : val;
              }
            }

            if (!dataStr) continue;

            let event: StreamEvent;
            try {
              event = JSON.parse(dataStr);
            } catch {
              continue;
            }

            if (!event.type && eventType) {
              (event as any).type = eventType;
            }
            if ((event as any).error && event.type !== "error") {
              event.type = "error";
            }

            switch (event.type) {
              case "design_token":
                if (event.data) {
                  hasReceivedData = true;
                  if (event.data.template_id) {
                    lastTemplateId = event.data.template_id;
                  }
                  markStage("design_token_received");
                  onDesignTokenRef.current(event.data);
                }
                break;

              case "section":
                markStage(`section_received:${event.section}`);
                if (event.section && event.data) {
                  hasReceivedData = true;
                  onSectionRef.current(event.section, event.data, event.section_source);
                }
                break;

              case "done":
                markStage("done");
                console.info(`[generate_stage] req=${requestId} stage=TOTAL elapsed=${((performance.now() - clientStart) / 1000).toFixed(2)}s`);
                isDoneReceived = true;
                clearTimeout(watchdogTimer);
                onDoneRef.current(
                  event.template_id ?? "",
                  event.quality_score ?? 0,
                  event.generation_source ?? 1,
                  event.quality_issues,
                  event.layout_alternatives,
                );
                break;

              case "error":
                markStage("error");
                isDoneReceived = true;
                clearTimeout(watchdogTimer);
                onErrorRef.current(event.error ?? "Terjadi kesalahan saat generate.");
                break;
            }
          }
        }

        if (!isDoneReceived) {
          markStage("error");
          isDoneReceived = true;
          clearTimeout(watchdogTimer);
          onErrorRef.current("Koneksi terputus sebelum generasi website selesai.");
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        if (!isDoneReceived) {
          clearTimeout(watchdogTimer);
          onErrorRef.current(err?.message || "Koneksi terputus.");
        } else {
          console.warn("Ignored stream read error after generation completed successfully:", err);
        }
      } finally {
        clearTimeout(watchdogTimer);
        readerRef.current = null;
      }
    },
    [cancelStream] // stable — callbacks accessed via refs
  );

  return { startStream, cancelStream };
}
