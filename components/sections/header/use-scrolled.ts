"use client";
import { useEffect, useRef, useState } from "react";

/**
 * true setelah halaman (atau container preview yang membungkus header) di-scroll.
 *
 * Ambang nyala dan mati sengaja berbeda: header yang mengecil ikut mengubah
 * tinggi halaman, sehingga satu ambang saja bisa membuatnya berkedip bolak-balik.
 * Preview wizard me-render header lewat portal ke dalam iframe, jadi
 * dokumennya bukan `document` milik halaman induk.
 */
export function useScrolled<T extends HTMLElement>(on = 64, off = 16) {
  const ref = useRef<T>(null);
  const [scrolled, setScrolled] = useState(false);
  // true selama elemen menempel di tepi atas
  const [stuck, setStuck] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Preview wizard me-render header lewat portal ke dalam iframe, jadi
    // dokumennya bukan `document` milik halaman induk.
    const doc = el.ownerDocument;
    const pageTop = () => doc.defaultView?.scrollY ?? 0;
    const update = (top: number) => {
      setScrolled((prev) => (prev ? top > off : top > on));
      setStuck(el.getBoundingClientRect().top <= 2);
    };
    const onScroll = (e: Event) => {
      // nodeType, bukan instanceof: node dari iframe berasal dari realm lain
      const target = e.target as Node;
      if (target === doc) update(pageTop());
      else if (target.nodeType === 1 && target.contains(el)) update((target as Element).scrollTop);
    };
    update(pageTop());
    // capture: event scroll dari container tidak bubble
    doc.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => doc.removeEventListener("scroll", onScroll, { capture: true });
  }, [on, off]);

  return { ref, scrolled, stuck };
}
