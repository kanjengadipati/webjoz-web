"use client";
import React from "react";

/**
 * Marks whether full editor chrome should be shown on the canvas.
 *
 * The dashboard editor keeps every affordance (add/delete tiles, reorder,
 * section labels, ...). The creation wizard only enables inline *text* and
 * *image* editing, so it provides `false` here and the structural chrome
 * components opt out of rendering.
 *
 * Default is `true` so any existing usage outside the wizard is unaffected.
 */
const EditorChromeContext = React.createContext(true);

export const EditorChromeProvider = EditorChromeContext.Provider;

export function useEditorChromeEnabled(): boolean {
  return React.useContext(EditorChromeContext);
}

/**
 * Fine-grained edit capabilities. Single place to decide what the current
 * surface allows, so components don't each guess from `isEditorMode`.
 *
 * - text / image : inline text + image replacement (wizard AND dashboard)
 * - structure    : add / delete / duplicate / reorder items (dashboard only)
 * - icon         : icon picker popover (dashboard only)
 * - map          : map pin picker (dashboard only)
 * - photoCredit  : editing the stock-photo attribution (dashboard only)
 *
 * Default context is `true`, so surfaces without a provider keep full editing.
 */
export interface EditCapabilities {
  text: boolean;
  image: boolean;
  structure: boolean;
  icon: boolean;
  map: boolean;
  photoCredit: boolean;
}

export function useEditCapabilities(): EditCapabilities {
  const chrome = useEditorChromeEnabled();
  return React.useMemo(
    () => ({ text: true, image: true, structure: chrome, icon: chrome, map: chrome, photoCredit: chrome }),
    [chrome],
  );
}

/**
 * True only on surfaces that show full editor chrome (dashboard editor).
 * Use for "show example/empty placeholders only while editing": the wizard
 * passes isEditorMode=true but must behave like the public view here, so
 * system-written example sections stay hidden and match filterEmptySections.
 */
export function useShowEditorOnly(isEditorMode?: boolean): boolean {
  const chrome = useEditorChromeEnabled();
  return !!isEditorMode && chrome;
}

/**
 * Edit langsung di preview wizard. Section tetap dirender seperti tampilan publik
 * (tanpa placeholder atau tombol tambah); hanya InlineText dan InlineImage yang
 * sudah ada isinya yang jadi bisa diedit. `null` = hanya lihat.
 */
export interface PreviewEdit {
  onUpdateField: (section: string, key: string, value: unknown) => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

const PreviewEditContext = React.createContext<PreviewEdit | null>(null);

export const PreviewEditProvider = PreviewEditContext.Provider;

export function usePreviewEdit(): PreviewEdit | null {
  return React.useContext(PreviewEditContext);
}

/** Field teks yang isinya masih contoh (lihat sampleTextMarks); InlineText memberi chip. */
const SampleMarksContext = React.createContext<ReadonlySet<string> | null>(null);

export const SampleMarksProvider = SampleMarksContext.Provider;

export function useIsSampleText(section: string, fieldKey: string): boolean {
  return !!React.useContext(SampleMarksContext)?.has(`${section}:${fieldKey}`);
}

/** Preview wizard: buka form "tambah testimoni asli" (formnya di luar kanvas). */
const AddTestimonialContext = React.createContext<(() => void) | null>(null);

export const AddTestimonialProvider = AddTestimonialContext.Provider;

export function useAddRealTestimonial(): (() => void) | null {
  return React.useContext(AddTestimonialContext);
}
