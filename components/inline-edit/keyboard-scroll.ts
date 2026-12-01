/**
 * Helper scroll untuk InlineText di perangkat dengan keyboard virtual.
 *
 * Masalah: di Android/iOS keyboard hanya mengecilkan `visualViewport`, bukan
 * layout viewport. `scrollIntoView({ block: "center" })` memusatkan elemen di
 * container penuh, padahal bagian bawahnya tertutup keyboard — teks yang diedit
 * bisa tetap tertutup. Di sini elemen dipusatkan di area yang BENAR-BENAR
 * terlihat (di atas keyboard).
 */

/** Keyboard dianggap terbuka bila visual viewport menyusut sedikitnya segini (px). */
const KEYBOARD_MIN_INSET = 80;
/** Jarak aman antara teks dan tepi area terlihat (px). */
const VISIBLE_MARGIN = 24;

function getVisualViewport(el: HTMLElement): VisualViewport | null {
  // Teks di dalam iframe (preview wizard) memakai dokumen lain → koordinatnya
  // tidak sebanding dengan visualViewport jendela utama.
  if (typeof window === "undefined" || el.ownerDocument !== document) return null;
  return window.visualViewport ?? null;
}

/** Tinggi (px) area layar yang tertutup keyboard virtual; 0 bila tidak terbuka. */
export function getKeyboardInset(): number {
  if (typeof window === "undefined" || !window.visualViewport) return 0;
  const vv = window.visualViewport;
  const inset = window.innerHeight - vv.height - vv.offsetTop;
  return inset >= KEYBOARD_MIN_INSET ? Math.round(inset) : 0;
}

function getScrollParent(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node && node !== el.ownerDocument.body) {
    const oy = getComputedStyle(node).overflowY;
    if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Gulir supaya `el` terlihat penuh di atas keyboard.
 * - Tanpa keyboard (desktop / tidak ada visualViewport) → perilaku lama (scrollIntoView center).
 * - Dengan keyboard → pusatkan di area terlihat; teks yang lebih tinggi dari area
 *   terlihat disejajarkan ke tepi bawah agar kursor (di akhir teks) tetap terlihat.
 */
export function scrollEditableIntoVisibleViewport(el: HTMLElement): void {
  if (!el.isConnected) return;
  const vv = getVisualViewport(el);
  if (!vv || getKeyboardInset() === 0) {
    el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    return;
  }

  const rect = el.getBoundingClientRect();
  const visTop = vv.offsetTop;
  const visBottom = vv.offsetTop + vv.height;
  const usable = visBottom - visTop - VISIBLE_MARGIN * 2;

  const delta =
    rect.height > usable
      ? rect.bottom - (visBottom - VISIBLE_MARGIN)
      : rect.top + rect.height / 2 - (visTop + (visBottom - visTop) / 2);

  if (Math.abs(delta) < 4) return;

  const scroller = getScrollParent(el);
  if (scroller) scroller.scrollBy({ top: delta, behavior: "smooth" });
  else window.scrollBy({ top: delta, behavior: "smooth" });
}

/**
 * Pantau perubahan visual viewport (keyboard naik/turun/berubah tinggi) selama
 * `el` sedang diedit: perbarui CSS var `--inline-keyboard-inset` (dipakai untuk
 * padding bawah canvas) dan gulir ulang. Mengembalikan fungsi cleanup.
 */
export function watchKeyboardWhileEditing(el: HTMLElement): () => void {
  const vv = getVisualViewport(el);
  if (!vv) return () => {};

  const root = document.documentElement;
  let raf = 0;

  const sync = () => {
    root.style.setProperty("--inline-keyboard-inset", `${getKeyboardInset()}px`);
  };
  const onChange = () => {
    sync();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => scrollEditableIntoVisibleViewport(el));
  };

  sync();
  vv.addEventListener("resize", onChange);
  // iOS menggeser visual viewport (offsetTop) saat keyboard naik.
  vv.addEventListener("scroll", sync);

  return () => {
    cancelAnimationFrame(raf);
    vv.removeEventListener("resize", onChange);
    vv.removeEventListener("scroll", sync);
    root.style.removeProperty("--inline-keyboard-inset");
  };
}
