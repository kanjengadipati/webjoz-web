"use client";
import React from "react";

/**
 * Pass-through wrapper kept for caller compatibility; sample warning badges
 * are disabled across all editor and preview surfaces.
 */
export function ExampleBadgeWrap({
  children,
}: {
  show: boolean;
  language?: string;
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
