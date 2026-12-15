#!/usr/bin/env node
// Membuat "Review Pack" (ZIP) dari hasil generate Webjoz. Panduan: USAGE.md
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { buildFullContent } from "../../lib/build-full-content.ts";
import { toMarkdown, toCsv } from "./report.mjs";
import { zipDir } from "./zip.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean)
  .map((s) => { const [k, ...v] = s.trim().split(/[ =]+/); return [k, v.join(" ") || true]; }));

const API = (process.env.API_URL || "http://localhost:8080").replace(/\/$/, "");
const WEB = (process.env.WEB_URL || "http://localhost:3000").replace(/\/$/, "");
const API_DIR = path.resolve(HERE, "../../../api");
const useMock = Boolean(args.mock);
const FAKE_SITE_ID = 999999; // tidak pernah disimpan; respons API-nya dipalsukan di browser
const VIEWPORTS = [
  { name: "desktop", width: 1366, height: 768, slice: 1800 },
  { name: "mobile", width: 390, height: 844, slice: 1600 },
];
const SOURCE = { 1: "ai", 2: "mock", 3: "partial" };

if (!useMock && /api\.webjoz\.com/.test(API) && !args["allow-prod"]) {
  console.error("API_URL mengarah ke produksi. Pakai lokal/staging, atau tambahkan --allow-prod.");
  process.exit(1);
}

let cases = JSON.parse(fs.readFileSync(path.join(HERE, "cases.json"), "utf8"));
if (args.only) cases = cases.filter((c) => String(args.only).split(",").includes(c.id));
else if (args.batch !== "all") cases = cases.filter((c) => c.batch === Number(args.batch || 1));
if (!cases.length) { console.error("Tidak ada kasus yang cocok."); process.exit(1); }

const tag = args.only ? "custom" : `batch${args.batch || 1}`;
const stamp = new Date().toLocaleDateString("sv-SE"); // tanggal lokal YYYY-MM-DD
const run = String(args.run || `${stamp}-${useMock ? "mock" : tag}`);
const outRoot = path.resolve(HERE, "../../review-packs");
const work = path.join(outRoot, run);
const cacheDir = path.join(outRoot, ".cache", run);
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(cacheDir, { recursive: true });
if (args.fresh) for (const f of fs.readdirSync(cacheDir)) fs.rmSync(path.join(cacheDir, f));

const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");

// --mock: API sementara dengan AI_PROVIDER=mock, supaya mockengine bisa direview
// tanpa token AI dan tanpa mengubah API yang sedang jalan di :8080. Satu instance
// per kasus: rate limit preview (10/jam/IP) disimpan in-memory, jadi instance baru
// selalu bersih dan batch besar tidak pernah kena 429.
const mockLog = path.join(cacheDir, "mock-api.log");
const cleanups = new Set();
let cleanedUp = false;
function cleanUp() {
  if (cleanedUp) return;
  cleanedUp = true;
  for (const fn of cleanups) { try { fn(); } catch {} }
  cleanups.clear();
}
process.on("exit", cleanUp);
process.on("SIGINT", () => { cleanUp(); process.exit(130); });
process.on("SIGTERM", () => { cleanUp(); process.exit(143); });

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function startMockApi() {
  if (!fs.existsSync(path.join(API_DIR, "go.mod"))) {
    throw new Error(`--mock butuh source API lokal; tidak ditemukan di ${API_DIR}.`);
  }
  const port = await freePort();
  const url = `http://localhost:${port}`;
  const logFd = fs.openSync(mockLog, "a");
  const child = spawn("go", ["run", "./cmd/api"], {
    cwd: API_DIR,
    env: { ...process.env, PORT: String(port), AI_PROVIDER: "mock" },
    stdio: ["ignore", logFd, logFd],
    detached: true, // grup proses sendiri, supaya kill ikut mematikan binary hasil `go run`
  });
  fs.closeSync(logFd);
  const kill = () => {
    if (process.platform === "win32") {
      // Windows tidak punya process group negatif; matikan pohon proses lewat taskkill.
      try { spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" }); } catch {}
      return;
    }
    try { process.kill(-child.pid, "SIGTERM"); } catch {}
  };
  const stop = () => { kill(); cleanups.delete(stop); };
  cleanups.add(stop);

  await new Promise((resolve, reject) => {
    child.once("spawn", resolve);
    child.once("error", (e) => reject(new Error(`Gagal menjalankan "go run ./cmd/api": ${e.message}`)));
  });

  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      stop();
      throw new Error(`API mock berhenti (exit ${child.exitCode}); lihat ${mockLog}`);
    }
    try {
      const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1500) });
      if (res.ok) return { url, stop };
    } catch { /* belum siap */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  stop();
  throw new Error(`API mock tidak siap setelah 180 detik; lihat ${mockLog}`);
}

async function post(route, body, base = API) {
  const res = await fetch(base + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(240_000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.data) {
    const err = new Error(`${route} → HTTP ${res.status}: ${json?.message || "respons bukan JSON"}`);
    err.status = res.status;
    throw err;
  }
  return json.data;
}

// Generate dicache per run supaya menjalankan ulang tidak membakar token lagi.
async function generate(c) {
  const cache = path.join(cacheDir, `${c.id}.json`);
  if (fs.existsSync(cache)) {
    const saved = JSON.parse(fs.readFileSync(cache, "utf8"));
    if (JSON.stringify(saved.input) === JSON.stringify(c)) return saved;
  }
  // Cache miss: dengan --mock, jalankan API mock khusus kasus ini.
  const api = useMock ? await startMockApi() : { url: API, stop: () => {} };
  try {
    const base = {
      business_name: c.business_name, description: c.description, language: c.language,
      purpose: c.purpose, entity: c.entity,
    };
    // Klasifikasi dicatat untuk menilai deteksi kategori, seperti yang dialami user di wizard.
    let detected = null;
    try {
      const { description, ...rest } = base;
      detected = await post("/ai/public/process-business-description", { ...rest, raw_text: description }, api.url);
    } catch (e) {
      detected = { error: e.message };
    }
    const request = {
      ...base,
      industry_id: c.industry_id || (c.industry_custom ? "" : detected?.industry_id || ""),
      industry_custom: c.industry_custom || (c.industry_id ? "" : detected?.industry_custom || ""),
      archetype: c.industry_id || c.industry_custom ? "" : detected?.archetype || "",
      whatsapp: "6281200000000",
      ...(typeof c.online_only === "boolean" ? { online_only: c.online_only } : {}),
    };
    const started = Date.now();
    const response = await post("/ai/public/generate-preview", request, api.url);
    const saved = { input: c, detected, request, response, duration_ms: Date.now() - started };
    writeJson(cache, saved);
    return saved;
  } finally {
    api.stop();
  }
}

async function capture(browser, payload, dir, language) {
  const findings = {};
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.name === "mobile", hasTouch: vp.name === "mobile",
      reducedMotion: "reduce", locale: language === "en" ? "en-US" : "id-ID",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));

    // Semua panggilan /public/* dipalsukan: tidak ada tulisan ke database.
    await page.route((url) => url.pathname.includes("/public/") && !url.pathname.includes("/ai/public/") && url.origin !== new URL(WEB).origin, (route) => {
      const { pathname } = new URL(route.request().url());
      const data = pathname.endsWith("/public/sites") ? payload : pathname.endsWith("/stock") ? {} : [];
      return route.fulfill({
        status: route.request().method() === "OPTIONS" ? 204 : 200,
        contentType: "application/json",
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
          "access-control-allow-methods": "GET,POST,OPTIONS",
        },
        body: JSON.stringify({ status: "success", data }),
      });
    });

    await page.goto(`${WEB}/preview/${FAKE_SITE_ID}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await page.locator("[data-site-theme]").first().waitFor({ timeout: 60_000 });
    // Tanpa smooth-scroll: kalau tidak, halaman masih bergerak saat difoto dan header sticky salah posisi.
    await page.addStyleTag({ content: "html, body { scroll-behavior: auto !important; } nextjs-portal { display: none !important; }" });
    // Scroll sampai bawah agar gambar lazy dan animasi reveal ikut muncul.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await page.waitForFunction(() => window.scrollY === 0);
    await page.waitForTimeout(800); // tunggu animasi masuk selesai

    const info = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight,
      overflow_x_px: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      broken_images: [...document.images].filter((i) => i.complete && i.naturalWidth === 0)
        .map((i) => (i.currentSrc || i.src).slice(0, 200)),
      suspicious_text: (document.body.innerText.match(/\bundefined\b|\bnull\b|\bNaN\b|lorem ipsum|\{\{.*?\}\}|\[object Object\]/gi) || []),
    }));

    // Potong per bagian: satu gambar sangat tinggi akan diperkecil dan sulit dinilai.
    const total = Math.min(info.height, vp.slice * 8);
    for (let y = 0, i = 1; y < total; y += vp.slice, i++) {
      await page.screenshot({
        path: path.join(dir, `${vp.name}-${i}.jpg`), type: "jpeg", quality: 70, fullPage: true,
        clip: { x: 0, y, width: vp.width, height: Math.min(vp.slice, total - y) },
      });
    }
    findings[vp.name] = { ...info, truncated: info.height > total, page_errors: errors };
    await context.close();
  }
  return findings;
}

const browser = await chromium.launch();
if (useMock) console.log(`--mock: API sementara (AI_PROVIDER=mock) dijalankan per kasus; ${API} tidak dipakai. Log: ${mockLog}`);
const rows = [];
let stopped = "";
for (const [n, c] of cases.entries()) {
  const dir = path.join(work, "cases", `${String(n + 1).padStart(2, "0")}-${c.id}`);
  const row = { id: c.id, business_name: c.business_name, expected_industry: c.industry_id, detected_industry: "",
    needs_choice: "", source: "", template: "", quality_score: "", quality_issues: "", broken_images: "",
    mobile_overflow_px: "", status: "ok" };
  process.stdout.write(`[${n + 1}/${cases.length}] ${c.id} ... `);
  try {
    fs.mkdirSync(dir, { recursive: true });
    writeJson(path.join(dir, "input.json"), c);
    const { detected, request, response, duration_ms } = await generate(c);
    const design = response.design_token || {};
    Object.assign(row, {
      detected_industry: detected?.industry_id || detected?.industry_custom || "",
      needs_choice: detected?.error ? "error" : Boolean(detected?.needs_choice),
      source: SOURCE[response.generation_source] || response.generation_source,
      template: response.template_id, quality_score: response.quality_score,
      quality_issues: response.quality_issues?.length || 0,
    });
    // Sama dengan yang dilihat user di preview wizard.
    const content = buildFullContent({ content: response.content, design_token: design },
      c.business_name, request.industry_id || request.industry_custom, c.description, request.whatsapp);

    writeJson(path.join(dir, "meta.json"), {
      request, detected, duration_ms, generation_source: row.source, template_id: response.template_id,
      content_prompt_version: response.content_prompt_version,
      design_token_prompt_version: response.design_token_prompt_version, design_token: design,
    });
    writeJson(path.join(dir, "content.json"), content);
    fs.writeFileSync(path.join(dir, "hasil.md"), toMarkdown(c.business_name, content, design.layout?.section_order));

    const render = await capture(browser, {
      site: { id: FAKE_SITE_ID, name: c.business_name, subdomain: `review-${c.id}`, language: c.language, status: "draft" },
      content, design_token: design, template_id: response.template_id,
      is_premium: false, json_ld: null, tracking_codes: {},
    }, dir, c.language);
    writeJson(path.join(dir, "checks.json"), {
      quality_score: response.quality_score, quality_issues: response.quality_issues || [],
      design_token_score: response.design_token_score, render,
    });
    row.broken_images = Math.max(render.desktop.broken_images.length, render.mobile.broken_images.length);
    row.mobile_overflow_px = render.mobile.overflow_x_px;
    console.log(`ok (${row.source}, skor ${row.quality_score})`);
  } catch (e) {
    row.status = `gagal: ${e.message.split("\n")[0]}`;
    console.log(row.status);
    if (e.status === 429) stopped = "Kena rate limit (10 generate/jam/IP).";
  }
  rows.push(row);
  if (stopped) break;
}
await browser.close();

fs.writeFileSync(path.join(work, "ringkasan.csv"), toCsv(rows));
fs.copyFileSync(path.join(HERE, "REVIEW_GUIDE.md"), path.join(work, "README.md"));
const zip = path.join(outRoot, `review-pack-${run}.zip`);
zipDir(work, zip);
const failed = rows.filter((r) => r.status !== "ok").length;
console.log(`\n${rows.length - failed} berhasil, ${failed} gagal.\nZIP: ${zip}`);
if (stopped) console.log(`${stopped} Restart API lokal (atau tunggu), lalu jalankan lagi:\n  npm run review:pack -- ${args.only ? `--only ${args.only}` : `--batch ${args.batch || 1}`} --run ${run}\nYang sudah jadi tidak di-generate ulang.`);
process.exitCode = failed ? 1 : 0;
