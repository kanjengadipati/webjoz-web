import type { ItemActions } from "../item-toolbar";
import { duplicateHeroSlide, moveHeroSlide, writeHeroPatch, type HeroImagesInput, type HeroSlide } from "./images";

/** Geser dan duplikat slide untuk ItemToolbar. `pos` = urutan slide yang tampil. */
export function heroSlideActions(
  h: HeroImagesInput,
  slides: HeroSlide[],
  pos: number,
  update: ((section: string, key: string, value: unknown) => void) | undefined,
  select?: (pos: number) => void,
): Partial<ItemActions> | undefined {
  if (!update || !slides[pos]) return undefined;
  return {
    index: pos,
    total: slides.length,
    onMove: slides.length > 1
      ? (from, to) => {
          if (!slides[from] || !slides[to]) return;
          writeHeroPatch(update, moveHeroSlide(h, slides[from].index, slides[to].index));
          select?.(to);
        }
      : undefined,
    // Batas 8 slide, sama seperti tombol "Tambah slide".
    onDuplicate: slides.length < 8
      ? () => {
          writeHeroPatch(update, duplicateHeroSlide(h, slides[pos].index));
          select?.(pos + 1);
        }
      : undefined,
  };
}
