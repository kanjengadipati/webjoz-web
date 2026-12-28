"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { SIDEBAR_FIELD_CLASS } from "../forms/shared";

export function CredentialList({
  title,
  addLabel,
  deleteLabel,
  items,
  fields,
  onChange,
}: {
  title: string;
  addLabel: string;
  deleteLabel: string;
  items: any[];
  fields: [string, string][];
  onChange: (items: any[]) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-sidebar-muted-foreground">{title}</p>
      {items.map((item, idx) => (
        <div key={idx} className="space-y-2 rounded-xl border border-border/50 bg-muted/30 p-3">
          {fields.map(([key, label]) => (
            <input
              key={key}
              aria-label={label}
              placeholder={label}
              value={item[key] || ""}
              onChange={(e) => onChange(items.map((it, i) => (i === idx ? { ...it, [key]: e.target.value } : it)))}
              className={SIDEBAR_FIELD_CLASS}
            />
          ))}
          <div className="flex justify-end">
            <button type="button" onClick={() => onChange(items.filter((_, i) => i !== idx))} className="cursor-pointer text-[11px] font-semibold text-red-500">
              {deleteLabel}
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, Object.fromEntries(fields.map(([key]) => [key, ""]))])}
        className="w-full cursor-pointer rounded-xl border border-dashed border-border py-2 text-[12px]"
      >
        {addLabel}
      </button>
    </div>
  );
}
