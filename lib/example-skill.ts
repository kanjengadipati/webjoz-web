/** Skill contoh yang labelnya belum diubah; API membuangnya saat publish. */
export function isExampleSkill(item: { label?: string; _example_label?: string } | null | undefined): boolean {
  const example = item?._example_label?.trim().toLowerCase();
  return !!example && item?.label?.trim().toLowerCase() === example;
}
