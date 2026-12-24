"use client";

import { useId } from "react";

export function SculptedPurposeIcon({ id, className = "w-8 h-8" }: { id: string; className?: string }) {
  const uid = useId();

  if (id === "store") {
    const gId = `sc-cart-${uid}`;
    return (
      <svg viewBox="0 0 36 36" className={`${className} drop-shadow-sm`} fill="none" aria-hidden>
        <defs>
          <linearGradient id={gId} x1="4" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#a1a1aa" />
            <stop offset="100%" stopColor="#3f3f46" />
          </linearGradient>
        </defs>
        <path d="M5 8h4.2l2.8 13.2a2 2 0 0 0 2 1.6h12.2a2 2 0 0 0 1.9-1.5L30.5 12H10.5" fill={`url(#${gId})`} opacity="0.92" />
        <circle cx="14.5" cy="27.5" r="2.3" fill={`url(#${gId})`} />
        <circle cx="25.5" cy="27.5" r="2.3" fill={`url(#${gId})`} />
      </svg>
    );
  }
  if (id === "portfolio") {
    const gId = `sc-user-${uid}`;
    return (
      <svg viewBox="0 0 36 36" className={`${className} drop-shadow-sm`} fill="none" aria-hidden>
        <defs>
          <linearGradient id={gId} x1="8" y1="4" x2="28" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#a1a1aa" />
            <stop offset="100%" stopColor="#27272a" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="12" r="5.5" fill={`url(#${gId})`} />
        <path d="M7 30c0-5.5 4.9-9.5 11-9.5S29 24.5 29 30H7Z" fill={`url(#${gId})`} opacity="0.92" />
      </svg>
    );
  }
  if (id === "institution") {
    const gId = `sc-inst-${uid}`;
    return (
      <svg viewBox="0 0 36 36" className={`${className} drop-shadow-sm`} fill="none" aria-hidden>
        <defs>
          <linearGradient id={gId} x1="6" y1="5" x2="30" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#a1a1aa" />
            <stop offset="100%" stopColor="#27272a" />
          </linearGradient>
        </defs>
        <path d="M18 5 5 12h26L18 5Z" fill={`url(#${gId})`} />
        <rect x="8" y="14" width="3.5" height="12" rx="1" fill={`url(#${gId})`} opacity="0.92" />
        <rect x="16.25" y="14" width="3.5" height="12" rx="1" fill={`url(#${gId})`} opacity="0.92" />
        <rect x="24.5" y="14" width="3.5" height="12" rx="1" fill={`url(#${gId})`} opacity="0.92" />
        <rect x="5" y="28" width="26" height="3.5" rx="1.2" fill={`url(#${gId})`} />
      </svg>
    );
  }
  const gMain = `sc-bldg-main-${uid}`;
  const gSide = `sc-bldg-side-${uid}`;
  return (
    <svg viewBox="0 0 36 36" className={`${className} drop-shadow-sm`} fill="none" aria-hidden>
      <defs>
        <linearGradient id={gMain} x1="12" y1="4" x2="24" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#a1a1aa" />
          <stop offset="100%" stopColor="#27272a" />
        </linearGradient>
        <linearGradient id={gSide} x1="6" y1="14" x2="14" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d4d4d8" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
      </defs>
      <path d="M5 32V16l7-2.5V32H5Z" fill={`url(#${gSide})`} opacity="0.88" />
      <path d="M12 32V8l8-4v28h-8Z" fill={`url(#${gMain})`} />
      <path d="M20 32V13l9 3v16h-9Z" fill={`url(#${gSide})`} opacity="0.78" />
    </svg>
  );
}
