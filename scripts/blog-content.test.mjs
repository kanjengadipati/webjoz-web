import test from "node:test";
import assert from "node:assert/strict";
import { renderBlogHtml, toEditableMarkdown } from "../lib/blog-content.ts";

test("markdown dirender", () => {
  const html = renderBlogHtml("## Judul\n\n**tebal**\n\n&gt; kutipan");
  assert.match(html, /<h2>Judul<\/h2>/);
  assert.match(html, /<strong>tebal<\/strong>/);
  assert.match(html, /<blockquote>/);
});

test("HTML dari AI tidak diubah", () => {
  assert.equal(renderBlogHtml("<p>**a**</p>"), "<p>**a**</p>");
});

test("tautan berbahaya dinetralkan", () => {
  for (const url of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "javascript&#58;alert(1)"]) {
    assert.doesNotMatch(renderBlogHtml(`[x](${url})`), /href="(javascript|data)/i);
  }
  assert.match(renderBlogHtml("[x](https://a.id)"), /href="https:\/\/a\.id"/);
});

test("entitas dikembalikan di editor", () => {
  assert.equal(toEditableMarkdown("Tom&#39;s &gt; &amp;lt;"), "Tom's > &lt;");
});
