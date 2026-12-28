import { Marked } from "marked";

/** Isi artikel bisa HTML (hasil AI) atau Markdown (ditulis manual). Server sudah
 *  menyaring HTML-nya, tetapi tautan Markdown baru jadi tautan di sini. */

const HTML_POST = /^\s*<(p|h[1-6]|ul|ol|div|blockquote|figure|article|section)[\s>]/i;
const SAFE_URL = /^(https?:\/\/|mailto:|tel:|\/|#)/i;

const markdown = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  walkTokens(token) {
    if ((token.type === "link" || token.type === "image") && !SAFE_URL.test(token.href)) token.href = "#";
  },
});

export function renderBlogHtml(stored: string): string {
  if (!stored || HTML_POST.test(stored)) return stored || "";
  // Penyaring HTML di server mengubah ">" penanda kutipan menjadi "&gt;".
  return markdown.parse(stored.replace(/^([ \t]*)&gt;/gm, "$1>")) as string;
}

/** Kembalikan teks Markdown ke bentuk yang diketik penulis (untuk textarea editor). */
export function toEditableMarkdown(stored: string): string {
  if (!stored || HTML_POST.test(stored)) return stored || "";
  return stored
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, "&");
}
