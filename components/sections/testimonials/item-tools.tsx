"use client";
import React from "react";
import { InlineDeleteButton } from "../inline-add";
import { listActions, withActions } from "../item-toolbar";

/** Toolbar item testimoni (geser, duplikat, hapus). */
export default function TestimonialTools<T>({
  items,
  index,
  onUpdateField,
  language,
}: {
  items: T[];
  index: number;
  onUpdateField: (section: string, key: string, value: unknown) => void;
  language?: string;
}) {
  const commit = (next: T[]) => onUpdateField("testimonials", "items", next);
  return (
    <InlineDeleteButton
      className="absolute top-2.5 right-2.5"
      title={language === "en" ? "Delete testimonial" : "Hapus testimoni"}
      onDelete={withActions(() => commit(items.filter((_, i) => i !== index)), listActions(items, index, commit))}
    />
  );
}
