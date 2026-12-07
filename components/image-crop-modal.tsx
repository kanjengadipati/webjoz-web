"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Dialog, Button } from "webjoz-ui";
import { ZoomIn, ZoomOut, Move, Check, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { useAuthToken } from "@/lib/auth-store";

export interface ImageCropModalProps {
  file: File | null;
  defaultAspect?: number;
  onConfirm: (croppedFile: File) => void;
  onCancel: () => void;
}

const ASPECT_OPTIONS = [
  { label: "16:9", value: 16 / 9 },
  { label: "4:3", value: 4 / 3 },
  { label: "1:1", value: 1 },
  { label: "3:4", value: 3 / 4 },
];

const CROP_MODAL_EVENT = "webjoz:crop-modal-open";

export function ImageCropModal({
  file,
  defaultAspect = 1,
  onConfirm,
  onCancel,
}: ImageCropModalProps) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const isLoggedIn = Boolean(useAuthToken());
  const instanceIdRef = useRef<string>(Math.random().toString(36).slice(2));

  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [aspect, setAspect] = useState<number>(defaultAspect);
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number }>({ x: 0, y: 0, ox: 0, oy: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setAspect(defaultAspect);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [defaultAspect, file]);

  useEffect(() => {
    if (!file) {
      setImgSrc(null);
      return;
    }
    const id = instanceIdRef.current;
    window.dispatchEvent(new CustomEvent(CROP_MODAL_EVENT, { detail: id }));
    const onOtherOpen = (e: Event) => {
      const otherId = (e as CustomEvent<string>).detail;
      if (otherId !== id) onCancel();
    };
    window.addEventListener(CROP_MODAL_EVENT, onOtherOpen);
    const url = URL.createObjectURL(file);
    setImgSrc(url);
    return () => {
      window.removeEventListener(CROP_MODAL_EVENT, onOtherOpen);
      URL.revokeObjectURL(url);
    };
  }, [file, onCancel]);

  // Frame dimensions inside modal (mobile-first: fits 320px+ screens cleanly)
  const frameW = aspect >= 1 ? 260 : Math.round(220 * aspect);
  const frameH = aspect >= 1 ? Math.round(260 / aspect) : 220;

  // Base scale so the image covers the frame at zoom = 1
  const baseScale =
    naturalSize.w > 0 && naturalSize.h > 0
      ? Math.max(frameW / naturalSize.w, frameH / naturalSize.h)
      : 1;
  const totalScale = baseScale * zoom;
  const dispW = naturalSize.w * totalScale;
  const dispH = naturalSize.h * totalScale;

  const clampOffset = useCallback(
    (nx: number, ny: number, dw = dispW, dh = dispH) => {
      const maxX = Math.max(0, (dw - frameW) / 2);
      const maxY = Math.max(0, (dh - frameH) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, nx)),
        y: Math.min(maxY, Math.max(-maxY, ny)),
      };
    },
    [dispW, dispH, frameW, frameH],
  );

  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y));
  }, [zoom, aspect, naturalSize.w, naturalSize.h, clampOffset]);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy));
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleCropConfirm = () => {
    const img = imgRef.current;
    if (!img || !file || naturalSize.w === 0) return;

    // Source rect in natural image coordinates
    const imgLeft = (frameW - dispW) / 2 + offset.x;
    const imgTop = (frameH - dispH) / 2 + offset.y;
    const sx = Math.max(0, -imgLeft / totalScale);
    const sy = Math.max(0, -imgTop / totalScale);
    const sw = Math.min(naturalSize.w - sx, frameW / totalScale);
    const sh = Math.min(naturalSize.h - sy, frameH / totalScale);

    // Output resolution (cap at 1600px)
    const maxOut = 1600;
    const outScale = Math.min(1, maxOut / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * outScale));
    const outH = Math.max(1, Math.round(sh * outScale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

    const mime = isLoggedIn
      ? "image/webp"
      : file.type === "image/png" || file.type === "image/webp"
        ? file.type
        : "image/jpeg";
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
        const baseName = file.name.replace(/\.[^.]+$/, "");
        const cropped = new File([blob], `${baseName}-cropped.${ext}`, { type: mime });
        onConfirm(cropped);
      },
      mime,
      0.92,
    );
  };

  if (!file || typeof document === "undefined") return null;

  return createPortal(
    <Dialog
      open={!!file}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title={isEN ? "Adjust & Crop Image" : "Geser & Potong Gambar"}
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Move className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isEN
              ? "Drag the image to reposition and use the slider to zoom."
              : "Geser gambar untuk mengatur posisi dan gunakan slider untuk zoom."}
          </span>
        </p>

        {/* Crop Viewport */}
        <div className="flex justify-center bg-muted/40 rounded-xl p-3 border border-border overflow-hidden">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: frameW, height: frameH }}
            className="relative overflow-hidden rounded-lg border-2 border-primary/70 bg-black/80 cursor-grab active:cursor-grabbing select-none touch-none"
          >
            {imgSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imgRef}
                src={imgSrc}
                alt={isEN ? "Crop preview" : "Pratinjau potong gambar"}
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget;
                  setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                }}
                style={{
                  width: dispW || "auto",
                  height: dispH || "auto",
                  maxWidth: "none",
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
              />
            )}
          </div>
        </div>

        {/* Aspect Ratio & Zoom Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            {ASPECT_OPTIONS.map((opt) => {
              const active = Math.abs(aspect - opt.value) < 0.02;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setAspect(opt.value)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[160px] max-w-[220px]">
            <ZoomOut className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
              aria-label={isEN ? "Zoom" : "Perbesar"}
            />
            <ZoomIn className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onCancel} className="gap-1.5">
            <X className="w-3.5 h-3.5" />
            {isEN ? "Cancel" : "Batal"}
          </Button>
          <Button type="button" onClick={handleCropConfirm} className="gap-1.5">
            <Check className="w-3.5 h-3.5" />
            {isEN ? "Use Image" : "Gunakan Gambar"}
          </Button>
        </div>
      </div>
    </Dialog>,
    document.body,
  );
}
