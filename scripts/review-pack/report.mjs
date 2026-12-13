// Mengubah konten JSON menjadi markdown yang enak dibaca, plus ringkasan CSV.
const SKIP_KEY = /^_|(_url|_urls|url|image|images|photo|photos|icon|logo|favicon|_id|^id)$/i;

function label(node, parent, key) {
  // Penanda isi contoh: item["_sample"] atau parent["_sample_fields"][field].
  return node?._sample || parent?._sample_fields?.[key] ? " **[CONTOH]**" : "";
}

function walk(value, key, parent, depth, out) {
  if (value === null || value === undefined || value === "" || SKIP_KEY.test(key)) return;
  const pad = "  ".repeat(depth);
  if (Array.isArray(value)) {
    if (!value.length) return;
    out.push(`${pad}- ${key}:`);
    value.forEach((item, i) => walk(item, `#${i + 1}`, value, depth + 1, out));
  } else if (typeof value === "object") {
    out.push(`${pad}- ${key}:${label(value, parent, key)}`);
    for (const [k, v] of Object.entries(value)) walk(v, k, value, depth + 1, out);
  } else {
    const text = String(value);
    if (/^(data:|https?:\/\/)/.test(text)) return;
    out.push(`${pad}- ${key}: ${text.replace(/\s*\n\s*/g, " ")}${label(null, parent, key)}`);
  }
}

export function toMarkdown(title, content, order = []) {
  const keys = [...new Set(["header", "hero", ...order, ...Object.keys(content)])]
    .filter((k) => content[k] && typeof content[k] === "object" && !k.startsWith("_"));
  const out = [`# ${title}`, "", "Teks bertanda [CONTOH] adalah isi contoh yang dibuang saat publish."];
  for (const key of keys) {
    out.push("", `## ${key}${content[key]._sample ? " [CONTOH]" : content[key]._is_example ? " [CONTOH: tersembunyi di publik]" : ""}`, "");
    for (const [k, v] of Object.entries(content[key])) walk(v, k, content[key], 0, out);
  }
  return out.join("\n") + "\n";
}

export function toCsv(rows) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n") + "\n";
}
