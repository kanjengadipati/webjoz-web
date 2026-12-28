"use client";

import { Button } from "webjoz-ui";

import React, { useRef, useState } from "react";
import { Upload, Loader2, Link2, Check, AlertCircle, X, ImageIcon } from "lucide-react";

import { SIDEBAR_FIELD_CLASS_ICON } from "@/lib/editor-field-class";
import { ImageCropModal } from "@/components/image-crop-modal";

interface FileUploadProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  accept?: string;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  previewSize?: "icon" | "sm" | "md" | "lg" | "xl";
  objectFit?: "cover" | "contain";
}

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** Validasi ringan sebelum kompres/upload. Return pesan error atau null. */
export function validateImageFile(file: File): string | null {
  const isHeic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (!file.type.startsWith("image/") && !isHeic) return "File harus berupa gambar.";
  if (file.size > MAX_IMAGE_BYTES) return "Ukuran gambar maksimal 10 MB.";
  return null;
}

// Client-side image compression helper using Canvas
// Preserves original format: PNG → PNG (transparency intact), JPEG → JPEG, others → WebP
export function compressImage(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality: number = 0.8
): Promise<File | Blob> {
  return new Promise((resolve) => {
    // Skip: non-images, ICO (browser can't re-encode), SVG (vector, no resize needed)
    if (!file.type.startsWith("image/") || file.type === "image/x-icon" || file.type === "image/svg+xml") {
      resolve(file);
      return;
    }

    // Convert all raster images (including transparent PNG) to WebP; SVG/ICO skipped above
    const outputMime = "image/webp";
    const outputQuality = quality;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Only resize if image exceeds target constraints (preserve aspect ratio)
        if (width > maxWidth || height > maxHeight) {
          const bestRatio = Math.min(maxWidth / width, maxHeight / height);
          width  = Math.round(width  * bestRatio);
          height = Math.round(height * bestRatio);
        }

        const canvas = document.createElement("canvas");
        canvas.width  = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }

        // For PNG: clear canvas first to ensure transparent pixels stay transparent
        ctx.clearRect(0, 0, width, height);

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              // Keep original filename extension for PNG, rename for others
              const ext = ".webp";
              const baseName = file.name.replace(/\.[^.]+$/, "");
              resolve(new File([blob], `${baseName}${ext}`, { type: outputMime, lastModified: Date.now() }));
            } else {
              resolve(file);
            }
          },
          outputMime,
          outputQuality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
}

export async function uploadImageFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error("Konfigurasi Cloudinary belum lengkap di env.");
  }

  const { maxWidth = 1600, maxHeight = 1600, quality = 0.8 } = options;
  const processedFile = await compressImage(file, maxWidth, maxHeight, quality);

  const formData = new FormData();
  formData.append("file", processedFile);
  formData.append("upload_preset", uploadPreset);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || "Gagal mengupload gambar ke Cloudinary.");
  }

  const body = await res.json();
  if (!body.secure_url) {
    throw new Error("Format respon Cloudinary tidak valid.");
  }

  return body.secure_url;
}

/** Ekstensi dan batas ukuran font kustom. Dipakai UI dan validasi agar angkanya selalu sama. */
export const FONT_UPLOAD_EXTS = [".woff2", ".woff", ".ttf", ".otf"];
export const FONT_UPLOAD_MAX_BYTES = 3 * 1024 * 1024;

/** Ekstensi dan batas ukuran file CV/Resume (PDF/Word). */
export const CV_UPLOAD_EXTS = [".pdf", ".doc", ".docx"];
export const CV_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

async function uploadRawFileToCloudinary(file: File, label: string): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error("Konfigurasi Cloudinary belum lengkap di env.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Gagal mengupload ${label} ke Cloudinary.`);
  }

  const body = await res.json();
  if (!body.secure_url) {
    throw new Error("Format respon Cloudinary tidak valid.");
  }

  return body.secure_url;
}

/**
 * Upload file font ke Cloudinary (resource_type "raw") dan kembalikan secure_url.
 * Dipakai sebagai pengganti data URL base64 supaya design token hanya menyimpan URL.
 * Catatan: upload preset unsigned harus mengizinkan resource type raw.
 */
export async function uploadFontFile(file: File): Promise<string> {
  return uploadRawFileToCloudinary(file, "font");
}

/**
 * Upload file CV/Resume (.pdf, .doc, .docx) ke Cloudinary (resource_type "raw")
 * dan kembalikan secure_url.
 */
export async function uploadCvFile(file: File): Promise<string> {
  const lowerName = file.name.toLowerCase();
  if (!CV_UPLOAD_EXTS.some((ext) => lowerName.endsWith(ext))) {
    throw new Error("Format CV harus PDF, DOC, atau DOCX.");
  }
  if (file.size > CV_UPLOAD_MAX_BYTES) {
    throw new Error("Ukuran file CV maksimal 10 MB.");
  }
  return uploadRawFileToCloudinary(file, "CV");
}

/**
 * True bila file sudah tersimpan tetapi Cloudinary menolak mengirimnya (401),
 * biasanya karena pengiriman PDF/ZIP belum diizinkan di Settings → Security.
 * Gagal memeriksa (jaringan/CORS) tidak dianggap diblokir.
 */
export async function isCvDeliveryBlocked(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD", cache: "no-store" });
    return res.status === 401;
  } catch {
    return false;
  }
}

export default function FileUpload({
  label,
  value,
  onChange,
  placeholder = "https://example.com/image.png",
  accept = "image/*",
  maxWidth = 1600,
  maxHeight = 1600,
  quality = 0.8,
  previewSize = "md",
  objectFit = "cover",
}: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [imgError, setImgError] = useState(false);

  const processUploadFile = async (file: File) => {
    setError(null);
    setStatus("idle");
    setImgError(false);
    setUploading(true);
    try {
      const url = await uploadImageFile(file, { maxWidth, maxHeight, quality });
      onChange(url);
      setStatus("success");
    } catch (err: any) {
      setError(err?.message || "Gagal mengupload gambar.");
      setStatus("error");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file) return;

    if (file.type.startsWith("image/") && file.type !== "image/svg+xml" && file.type !== "image/x-icon") {
      setPendingCropFile(file);
      return;
    }
    void processUploadFile(file);
  };

  const triggerSelectFile = () => {
    fileInputRef.current?.click();
  };

  const previewHeightClass =
    previewSize === "icon" ? "h-20" :
    previewSize === "sm" ? "h-24" :
    previewSize === "lg" ? "h-48" :
    previewSize === "xl" ? "h-60" : "h-32";
  const hasPreview = value && value.startsWith("http") && !imgError;

  const checkerboardStyle: React.CSSProperties | undefined = objectFit === "contain" ? {
    backgroundImage: "linear-gradient(45deg, rgba(128,128,128,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.12) 75%)",
    backgroundSize: "12px 12px",
    backgroundPosition: "0 0, 0 6px, 6px -6px, -6px 0px",
  } : undefined;

  return (
    <div className="space-y-1.5 w-full">
      <div className="flex justify-between items-center">
        <label className="text-xs font-semibold text-slate-500">{label}</label>
        {uploading && (
          <span className="text-[10px] text-cyan-600 font-medium flex items-center gap-1 animate-pulse">
            <Loader2 className="w-3 h-3 animate-spin" />
            Mengompres & Mengunggah...
          </span>
        )}
        {status === "success" && (
          <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5">
            <Check className="w-3.5 h-3.5" />
            Berhasil diunggah!
          </span>
        )}
        {status === "error" && (
          <span className="text-[10px] text-red-600 font-semibold flex items-center gap-0.5" title={error || ""}>
            <AlertCircle className="w-3.5 h-3.5" />
            Gagal upload
          </span>
        )}
      </div>

      {/* Image Preview Thumbnail */}
      {hasPreview ? (
        <div
          style={checkerboardStyle}
          className={`relative group w-full ${previewHeightClass} rounded-xl overflow-hidden border border-border/80 bg-muted/30 dark:bg-zinc-900/40 flex items-center justify-center`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {previewSize === "icon" ? (
            <div className="w-full h-full flex items-center justify-center p-2">
              <img
                src={value}
                alt="Preview"
                onError={() => setImgError(true)}
                className="max-h-12 max-w-12 object-contain transition-all duration-300 group-hover:brightness-75 drop-shadow-sm"
              />
            </div>
          ) : (
            <img
              src={value}
              alt="Preview"
              onError={() => setImgError(true)}
              className={`w-full h-full ${objectFit === "contain" ? "object-contain p-3" : "object-cover"} transition-all duration-300 group-hover:brightness-75`}
            />
          )}
          {/* Overlay buttons on hover */}
          <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/40 backdrop-blur-[2px]">
            <button
              type="button"
              onClick={triggerSelectFile}
              disabled={uploading}
              className="flex items-center gap-1.5 bg-white/95 hover:bg-white text-slate-800 text-[11px] font-semibold px-3 py-1.5 rounded-lg shadow-md transition-all cursor-pointer"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Ganti Foto
            </button>
            <button
              type="button"
              onClick={() => { onChange(""); setImgError(false); }}
              className="flex items-center gap-1 bg-red-500/90 hover:bg-red-500 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg shadow-md transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Hapus
            </button>
          </div>
        </div>
      ) : (
        /* Empty state placeholder */
        <div
          onClick={triggerSelectFile}
          className={`relative w-full ${previewHeightClass} rounded-xl border-2 border-dashed border-border/80 bg-muted/20 hover:bg-muted/40 flex ${previewSize === "icon" ? "flex-row gap-2" : "flex-col gap-1.5"} items-center justify-center cursor-pointer hover:border-primary/50 transition-all group`}
        >
          <ImageIcon className={`${previewSize === "icon" ? "w-4 h-4" : "w-6 h-6"} text-muted-foreground/60 group-hover:text-primary/70 transition-colors`} />
          <span className="text-[11px] text-muted-foreground group-hover:text-foreground font-medium transition-colors">
            {previewSize === "icon" ? "Klik untuk pilih favicon" : "Klik untuk pilih foto"}
          </span>
        </div>
      )}

      <div className="flex gap-2 items-center">
        <div className="relative flex-1 flex items-center">
          <Link2 className="absolute left-3 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={value}
            onChange={(e) => { onChange(e.target.value); setImgError(false); }}
            placeholder={placeholder}
            className={`${SIDEBAR_FIELD_CLASS_ICON} pl-9 pr-2.5`}
          />
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept={accept}
          className="hidden"
        />
        <ImageCropModal
          file={pendingCropFile}
          defaultAspect={1}
          onConfirm={(cropped) => {
            setPendingCropFile(null);
            void processUploadFile(cropped);
          }}
          onCancel={() => setPendingCropFile(null)}
        />

        <Button
          type="button"
          variant="outline"
          onClick={triggerSelectFile}
          disabled={uploading}
          className="h-8.5 rounded-md text-xs gap-1.5 px-3 hover:bg-muted border-border transition-colors font-semibold flex items-center shrink-0 cursor-pointer"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
          ) : (
            <Upload className="w-3.5 h-3.5 text-slate-500" />
          )}
          Pilih File
        </Button>
      </div>

      {error && (
        <p className="text-[10px] text-red-500 font-medium pl-1 leading-normal">
          {error}
        </p>
      )}
    </div>
  );
}
