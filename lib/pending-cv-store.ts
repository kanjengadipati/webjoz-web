import { uploadCvFile } from "@/components/file-upload";
import { PENDING_CV_PREFIX, getPendingCvFilename, isPendingCvUrl } from "@/lib/pending-cv-url";

export { PENDING_CV_PREFIX, getPendingCvFilename, isPendingCvUrl };

const PENDING_CV_STORAGE_KEY = "webjoz_pending_cv_v1";
const LOCAL_STORAGE_MAX_PDF_BYTES = 3.5 * 1024 * 1024; // ~4.7 MB base64, safe within 5 MB localStorage quota

export interface PendingCvRecord {
  name: string;
  mimeType: string;
  dataUrl: string;
  savedAt: number;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Gagal membaca file PDF."));
    };
    reader.onerror = () => reject(new Error("Gagal membaca file PDF."));
    reader.readAsDataURL(file);
  });
}

export function validatePdfFile(file: File): void {
  const isPdfMime = file.type === "application/pdf";
  const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
  if (!isPdfMime && !isPdfExt) {
    throw new Error("Untuk sementara hanya file PDF (.pdf) yang didukung.");
  }
}

export async function savePendingCvToLocalStorage(
  file: File
): Promise<{ markerUrl: string; dataUrl: string }> {
  validatePdfFile(file);
  if (file.size > LOCAL_STORAGE_MAX_PDF_BYTES) {
    throw new Error("Ukuran PDF maksimal 3.5 MB sebelum login.");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const record: PendingCvRecord = {
    name: file.name,
    mimeType: "application/pdf",
    dataUrl,
    savedAt: Date.now(),
  };

  try {
    localStorage.setItem(PENDING_CV_STORAGE_KEY, JSON.stringify(record));
  } catch {
    throw new Error("Penyimpanan browser penuh. Silakan login atau gunakan link URL PDF.");
  }

  return {
    markerUrl: `${PENDING_CV_PREFIX}${file.name}`,
    dataUrl,
  };
}

export function getPendingCvFromLocalStorage(): PendingCvRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PENDING_CV_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingCvRecord;
    if (!parsed?.dataUrl || !parsed?.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingCvFromLocalStorage(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PENDING_CV_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Jika cvUrl masih berupa penanda lokal (`local-cv://...`) dan user sudah login,
 * upload file PDF dari localStorage ke Cloudinary lalu kembalikan URL permanen.
 */
export async function materializePendingCvIfNeeded(cvUrl: string): Promise<string> {
  if (!isPendingCvUrl(cvUrl)) return cvUrl;
  const pending = getPendingCvFromLocalStorage();
  if (!pending) return "";

  const res = await fetch(pending.dataUrl);
  const blob = await res.blob();
  const file = new File([blob], pending.name, { type: pending.mimeType || "application/pdf" });
  const secureUrl = await uploadCvFile(file);
  clearPendingCvFromLocalStorage();
  return secureUrl;
}

/**
 * Unggah penanda `local-cv://` di field CV (header/about/contact) dalam object content.
 */
export async function materializePendingCvInContent(content: Record<string, unknown>): Promise<Record<string, unknown>> {
  const next: Record<string, unknown> = { ...content };
  for (const section of ["header", "about", "contact"] as const) {
    const sec = next[section];
    if (sec && typeof sec === "object" && !Array.isArray(sec)) {
      const rec = sec as Record<string, unknown>;
      const rawUrl = typeof rec.cv_url === "string" ? rec.cv_url : "";
      if (isPendingCvUrl(rawUrl)) {
        try {
          const realUrl = await materializePendingCvIfNeeded(rawUrl);
          next[section] = { ...rec, cv_url: realUrl };
        } catch (err) {
          console.warn(`[materializePendingCvInContent] failed to upload ${section}.cv_url`, err);
        }
      }
    }
  }
  return next;
}
