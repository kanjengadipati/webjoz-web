"use client";
import { useEffect, useRef, useState } from "react";

/**
 * true setelah halaman (atau container preview yang membungkus header) di-scroll.
 *
 * Ambang nyala dan mati sengaja berbeda: header yang mengecil ikut mengubah
 * tinggi halaman, sehingga satu ambang saja bisa membuatnya berkedip bolak-balik.
 */
export function useScrolled<T extends HTMLElement>(on = 64, off = 16) {
  const ref = useRef<T>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = (top: number) => setScrolled((prev) => (prev ? top > off : top > on));
    const onScroll = (e: Event) => {
      const target = e.target;
      if (target === document) update(window.scrollY);
      else if (target instanceof HTMLElement && ref.current && target.contains(ref.current)) update(target.scrollTop);
    };
    update(window.scrollY);
    // capture: event scroll dari container tidak bubble
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true });
  }, [on, off]);

  return { ref, scrolled };
}
