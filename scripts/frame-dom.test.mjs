import test from "node:test";
import assert from "node:assert/strict";

const parentDoc = { name: "parent", defaultView: { name: "parentWin" } };
globalThis.document = parentDoc;
globalThis.window = parentDoc.defaultView;
const { ownerDoc, ownerWin, outsideDocs } = await import("../lib/frame-dom.ts");

const frameDoc = { name: "frame", defaultView: { name: "frameWin" } };
const inFrame = { ownerDocument: frameDoc };
const inParent = { ownerDocument: parentDoc };

test("ownerDoc/ownerWin mengikuti dokumen milik elemen (iframe)", () => {
  assert.equal(ownerDoc(inFrame), frameDoc);
  assert.equal(ownerWin(inFrame).name, "frameWin");
  assert.equal(ownerDoc(inParent), parentDoc);
});

test("fallback ke dokumen global bila elemen belum ada", () => {
  assert.equal(ownerDoc(null), parentDoc);
  assert.equal(ownerWin(undefined).name, "parentWin");
});

test("outsideDocs: iframe memantau dokumen iframe + induk, halaman biasa hanya satu", () => {
  assert.deepEqual(outsideDocs(inFrame), [frameDoc, parentDoc]);
  assert.deepEqual(outsideDocs(inParent), [parentDoc]);
});
