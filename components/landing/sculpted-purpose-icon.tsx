"use client";

import { useId } from "react";

const ACCENTS: Record<string, { primary: string; secondary: string }> = {
  store: { primary: "#475569", secondary: "#334155" },
  service: { primary: "#d97706", secondary: "#92400e" },
  portfolio: { primary: "#7c3aed", secondary: "#5b21b6" },
  company: { primary: "#2563eb", secondary: "#1e40af" },
  institution: { primary: "#0d9488", secondary: "#115e59" },
};

export function SculptedPurposeIcon({ id, className = "w-8 h-8" }: { id: string; className?: string }) {
  const uid = useId();
  const accent = ACCENTS[id] ?? ACCENTS.company;
  const clipId = `sp-clip-${uid}`;
  const bgId = `sp-bg-${uid}`;

  return (
    <svg viewBox="0 0 44 44" className={`${className} shrink-0 drop-shadow-sm`} fill="none" aria-hidden>
      <defs>
        <clipPath id={clipId}>
          <rect x="1" y="1" width="42" height="42" rx="10" />
        </clipPath>
        <linearGradient id={bgId} x1="4" y1="2" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e2026" />
          <stop offset="100%" stopColor="#0f1013" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="1" y="1" width="42" height="42" rx="10" fill={`url(#${bgId})`} />
        {/* Subtle organic colored accent at bottom-right */}
        <path
          d="M12 43c3-10 12-16 22-15 4 .4 7 2 9 4v11H12Z"
          fill={accent.secondary}
          opacity="0.55"
        />
        <path
          d="M20 43c2-8 9-13 18-12 2.2.2 4 .8 5 1.8V43H20Z"
          fill={accent.primary}
          opacity="0.7"
        />

        {id === "store" && (
          <g transform="translate(8, 9)">
            <path
              d="M2 3h3.6l2.4 11.4a1.6 1.6 0 0 0 1.6 1.3h10.8a1.6 1.6 0 0 0 1.5-1.2l2-7.8H7.2"
              fill="#f4f2ed"
            />
            <circle cx="10.5" cy="20.5" r="2" fill="#f4f2ed" />
            <circle cx="19.5" cy="20.5" r="2" fill="#f4f2ed" />
          </g>
        )}

        {id === "service" && (
          <g transform="translate(10, 10)">
            <path
              d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"
              fill="#f4f2ed"
            />
          </g>
        )}

        {id === "portfolio" && (
          <g transform="translate(8, 7)">
            <circle cx="14" cy="9" r="4.8" fill="#f4f2ed" />
            <path d="M4.5 25.5c0-4.8 4.2-8.2 9.5-8.2s9.5 3.4 9.5 8.2H4.5Z" fill="#f4f2ed" />
          </g>
        )}

        {id === "institution" && (
          <g transform="translate(8, 7)">
            <path d="M14 2.5 3 8.5h22L14 2.5Z" fill="#f4f2ed" />
            <rect x="5.5" y="10.5" width="3" height="10" rx="0.8" fill="#f4f2ed" />
            <rect x="12.5" y="10.5" width="3" height="10" rx="0.8" fill="#f4f2ed" />
            <rect x="19.5" y="10.5" width="3" height="10" rx="0.8" fill="#f4f2ed" />
            <rect x="3" y="22.2" width="22" height="3" rx="1" fill="#f4f2ed" />
          </g>
        )}

        {id !== "store" && id !== "service" && id !== "portfolio" && id !== "institution" && (
          <g transform="translate(9, 6)">
            <path d="M3 29V14.5l5-2V29H3Z" fill="#e7e5e4" />
            <path d="M8 29V6l7-3.5V29H8Z" fill="#f4f2ed" />
            <path d="M15 29V8.5l7 2.8V29h-7Z" fill="#9ca3af" opacity="0.85" />
          </g>
        )}
      </g>

      <rect
        x="1.5"
        y="1.5"
        width="41"
        height="41"
        rx="9.5"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1"
      />
    </svg>
  );
}
