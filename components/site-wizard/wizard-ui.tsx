"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  Briefcase,
  Building2,
  Handshake,
  Landmark,
  MoreHorizontal,
  User,
} from "lucide-react";

export function AnimatedCheck({ animate = true }: { animate?: boolean }) {
  return (
    <svg
      className="w-2.5 h-2.5 text-white/90 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M4.5 12.5l5 5L19.5 7"
        style={
          animate
            ? {
                strokeDasharray: 24,
                strokeDashoffset: 24,
                animation:
                  "draw-check 0.48s cubic-bezier(0.25, 1, 0.5, 1) forwards 0.08s",
              }
            : undefined
        }
      />
    </svg>
  );
}

export function AnimatedEllipsis() {
  const [dots, setDots] = useState(1);
  useEffect(() => {
    const id = window.setInterval(() => {
      setDots((prev) => (prev % 3) + 1);
    }, 450);
    return () => window.clearInterval(id);
  }, []);
  return <span className="inline-block w-4 text-left">{".".repeat(dots)}</span>;
}

export const PURPOSE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Briefcase,
  Building2,
  Landmark,
  User,
  Handshake,
  Award,
  MoreHorizontal,
};
