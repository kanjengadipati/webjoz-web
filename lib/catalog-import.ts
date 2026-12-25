import { ensureCatId, ensureItemId } from "@/lib/catalog-reorder";
import { variantStockKey } from "@/lib/stock";

export type ImportSourceFormat = "shopee" | "tokopedia" | "webjoz" | "unknown";

export type ImportMode = "merge" | "append";

export interface ImportedVariantOption {
  name: string;
  price_amount: number | null;
  stock: number | null;
}

export interface ImportedProduct {
  key: string;
  name: string;
  description: string;
  category: string;
  price_amount: number | null;
  weight_grams: number | null;
  stock: number | null;
  images: string[];
  variants: Array<{
    groupName: string;
    options: ImportedVariantOption[];
  }>;
  rowNumbers: number[];
}

export interface ImportParseResult {
  format: ImportSourceFormat;
  sheetName: string;
  headerRowIndex: number;
  totalRows: number;
  products: ImportedProduct[];
  warnings: string[];
  matchedColumns: string[];
}

export interface StockSyncEntry {
  itemId: string;
  qty: number;
}

export interface MergeImportResult {
  categories: any[];
  addedCount: number;
  updatedCount: number;
  stockEntries: StockSyncEntry[];
}

type ColumnKey =
  | "name"
  | "description"
  | "category"
  | "price"
  | "stock"
  | "weight"
  | "skuParent"
  | "var1Name"
  | "var1Opt"
  | "var2Name"
  | "var2Opt"
  | "images";

const HEADER_ALIASES: Record<Exclude<ColumnKey, "images">, string[]> = {
  name: ["nama produk", "product name", "nama barang", "nama item", "title", "nama", "name"],
  description: ["deskripsi produk", "deskripsi", "product description", "description", "keterangan"],
  category: ["kategori", "category", "etalase", "kode kategori"],
  price: ["harga", "harga jual", "harga normal", "price", "price_amount", "harga (rp)", "harga rp"],
  stock: ["stok", "stock", "jumlah stok", "persediaan", "qty", "quantity"],
  weight: [
    "berat (gram)",
    "berat(gram)",
    "berat (g)",
    "berat(g)",
    "berat",
    "weight_grams",
    "weight (g)",
    "weight (gram)",
    "weight",
    "berat (kg)",
    "weight (kg)",
  ],
  skuParent: ["sku induk", "parent sku", "kode produk", "product id", "id produk", "sku"],
  var1Name: ["nama variasi 1", "tipe varian 1", "nama varian 1", "variasi 1", "variant 1 name", "variant_1_name"],
  var1Opt: ["varian 1", "pilihan varian 1", "opsi varian 1", "nilai varian 1", "variant 1 value", "variant 1", "variant_1_value"],
  var2Name: ["nama variasi 2", "tipe varian 2", "nama varian 2", "variasi 2", "variant 2 name", "variant_2_name"],
  var2Opt: ["varian 2", "pilihan varian 2", "opsi varian 2", "nilai varian 2", "variant 2 value", "variant 2", "variant_2_value"],
};

function normalizeHeader(raw: unknown): string {
  return String(raw ?? "")
    .replace(/\uFEFF/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s*\*\s*/g, " ")
    .replace(/\(\s*wajib\s*\)/gi, "")
    .replace(/\(\s*opsional\s*\)/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isImageHeader(norm: string): boolean {
  return (
    norm === "foto sampul" ||
    norm === "foto produk" ||
    norm === "image_url" ||
    norm === "image url" ||
    norm === "gambar" ||
    norm === "link foto" ||
    norm === "url foto" ||
    /^foto(\s+produk)?\s*\d+$/.test(norm) ||
    /^gambar(\s+produk)?\s*\d+$/.test(norm) ||
    /^image(\s+url)?\s*\d+$/.test(norm)
  );
}

function isPureNumericCategory(val: string): boolean {
  return /^\d+$/.test(val.trim());
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function parseNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : null;
  }
  const str = String(raw).trim();
  if (!str) return null;
  const cleaned = str.replace(/rp\.?/gi, "").replace(/\s+/g, "").trim();
  if (!cleaned) return null;

  // Handle Indonesian thousands "25.000" or "25.000,50"
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    const num = Number(cleaned.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(num) ? num : null;
  }
  // Handle US thousands "25,000" or "25,000.50"
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    const num = Number(cleaned.replace(/,/g, ""));
    return Number.isFinite(num) ? num : null;
  }
  // Simple decimal with comma
  if (/^\d+,\d+$/.test(cleaned)) {
    const num = Number(cleaned.replace(",", "."));
    return Number.isFinite(num) ? num : null;
  }
  const num = Number(cleaned.replace(/[^\d.-]/g, ""));
  return Number.isFinite(num) ? num : null;
}

function extractValidUrl(raw: unknown): string | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  if (/^https?:\/\/\S+$/i.test(s)) return s;
  return null;
}

function detectFormat(normHeaders: string[]): ImportSourceFormat {
  const joined = normHeaders.join(" | ");
  if (joined.includes("kode integrasi variasi") || joined.includes("sku induk") || joined.includes("foto sampul")) {
    return "shopee";
  }
  if (joined.includes("tipe varian 1") || joined.includes("etalase") || joined.includes("berat (g)")) {
    return "tokopedia";
  }
  if (joined.includes("price_amount") || joined.includes("weight_grams") || joined.includes("image_url")) {
    return "webjoz";
  }
  return "unknown";
}

function findColumnMap(headerRow: unknown[]): {
  map: Partial<Record<Exclude<ColumnKey, "images">, number>>;
  imageCols: number[];
  weightIsKg: boolean;
  normHeaders: string[];
  matchedLabels: string[];
} {
  const normHeaders = headerRow.map(normalizeHeader);
  const map: Partial<Record<Exclude<ColumnKey, "images">, number>> = {};
  const imageCols: number[] = [];
  const matchedLabels: string[] = [];
  let weightIsKg = false;

  (Object.keys(HEADER_ALIASES) as Array<Exclude<ColumnKey, "images">>).forEach((key) => {
    const aliases = HEADER_ALIASES[key];
    for (const alias of aliases) {
      const idx = normHeaders.findIndex((h) => h === alias);
      if (idx !== -1) {
        map[key] = idx;
        matchedLabels.push(String(headerRow[idx] ?? alias).trim());
        if (key === "weight" && normHeaders[idx].includes("kg")) {
          weightIsKg = true;
        }
        break;
      }
    }
  });

  normHeaders.forEach((h, idx) => {
    if (isImageHeader(h)) {
      imageCols.push(idx);
    }
  });
  if (imageCols.length > 0) {
    matchedLabels.push(`Foto (${imageCols.length} kolom)`);
  }

  return { map, imageCols, weightIsKg, normHeaders, matchedLabels };
}

/**
 * Finds the best header row across the first 15 rows of a sheet.
 * Shopee and Tokopedia Excel templates place instructional rows above the real header.
 */
function detectHeaderRow(rows: unknown[][]): number {
  let bestIdx = 0;
  let bestScore = -1;
  const limit = Math.min(rows.length, 15);

  for (let i = 0; i < limit; i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length === 0) continue;
    const { map, imageCols } = findColumnMap(row);
    const score =
      (map.name !== undefined ? 4 : 0) +
      (map.price !== undefined ? 3 : 0) +
      (map.stock !== undefined ? 2 : 0) +
      (map.description !== undefined ? 2 : 0) +
      (map.weight !== undefined ? 2 : 0) +
      (map.category !== undefined ? 1 : 0) +
      (map.skuParent !== undefined ? 1 : 0) +
      (imageCols.length > 0 ? 1 : 0);

    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function parseSheetRows(
  rows: unknown[][],
  sheetName = "Sheet1",
  defaultCategory = "Produk",
): ImportParseResult {
  const warnings: string[] = [];
  if (!rows || rows.length === 0) {
    return {
      format: "unknown",
      sheetName,
      headerRowIndex: 0,
      totalRows: 0,
      products: [],
      warnings: ["File kosong atau tidak memiliki baris data."],
      matchedColumns: [],
    };
  }

  const headerRowIndex = detectHeaderRow(rows);
  const headerRow = rows[headerRowIndex] ?? [];
  const { map, imageCols, weightIsKg, normHeaders, matchedLabels } = findColumnMap(headerRow);
  const format = detectFormat(normHeaders);

  if (map.name === undefined) {
    return {
      format,
      sheetName,
      headerRowIndex,
      totalRows: Math.max(0, rows.length - headerRowIndex - 1),
      products: [],
      warnings: [
        "Kolom 'Nama Produk' tidak ditemukan. Pastikan menggunakan file ekspor Shopee/Tokopedia atau template Webjoz.",
      ],
      matchedColumns: matchedLabels,
    };
  }

  const grouped = new Map<string, ImportedProduct>();
  let totalRows = 0;

  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const rawName = String(row[map.name] ?? "").trim();
    const rawDesc = map.description !== undefined ? String(row[map.description] ?? "").trim() : "";
    const rawCat = map.category !== undefined ? String(row[map.category] ?? "").trim() : "";
    const rawSku = map.skuParent !== undefined ? String(row[map.skuParent] ?? "").trim() : "";

    // Skip empty / template hint rows
    const isRowEmpty = row.every((c) => String(c ?? "").trim() === "");
    if (isRowEmpty || !rawName) continue;

    totalRows++;

    const priceVal = map.price !== undefined ? parseNumber(row[map.price]) : null;
    const stockVal = map.stock !== undefined ? parseNumber(row[map.stock]) : null;
    let weightVal = map.weight !== undefined ? parseNumber(row[map.weight]) : null;
    if (weightVal !== null) {
      weightVal = Math.round(weightIsKg ? weightVal * 1000 : weightVal);
      if (weightVal <= 0) weightVal = null;
    }

    if (map.price !== undefined && priceVal === null && rawName) {
      warnings.push(`Baris ${r + 1} (${rawName}): harga kosong atau tidak valid.`);
    }

    const rowImages: string[] = [];
    for (const ci of imageCols) {
      const url = extractValidUrl(row[ci]);
      if (url && !rowImages.includes(url)) {
        rowImages.push(url);
      }
    }

    const category = rawCat && !isPureNumericCategory(rawCat) ? rawCat : defaultCategory;
    const var1Name = map.var1Name !== undefined ? String(row[map.var1Name] ?? "").trim() : "";
    const var1Opt = map.var1Opt !== undefined ? String(row[map.var1Opt] ?? "").trim() : "";
    const var2Name = map.var2Name !== undefined ? String(row[map.var2Name] ?? "").trim() : "";
    const var2Opt = map.var2Opt !== undefined ? String(row[map.var2Opt] ?? "").trim() : "";

    const key = rawSku ? `sku:${rawSku.toLowerCase()}` : `name:${rawName.toLowerCase()}`;
    let product = grouped.get(key);

    if (!product) {
      product = {
        key,
        name: rawName,
        description: rawDesc,
        category,
        price_amount: priceVal !== null && priceVal >= 0 ? Math.round(priceVal) : null,
        weight_grams: weightVal,
        stock: stockVal !== null && stockVal >= 0 ? Math.round(stockVal) : null,
        images: [...rowImages],
        variants: [],
        rowNumbers: [r + 1],
      };
      grouped.set(key, product);
    } else {
      product.rowNumbers.push(r + 1);
      if (!product.description && rawDesc) product.description = rawDesc;
      if (product.weight_grams === null && weightVal !== null) product.weight_grams = weightVal;
      if (product.category === defaultCategory && category !== defaultCategory) product.category = category;
      for (const u of rowImages) {
        if (!product.images.includes(u)) product.images.push(u);
      }
      if (priceVal !== null && priceVal >= 0) {
        const rounded = Math.round(priceVal);
        if (product.price_amount === null || rounded < product.price_amount) {
          product.price_amount = rounded;
        }
      }
    }

    // Attach variant option if present on this row
    if (var1Opt) {
      const groupName = var1Name || "Varian";
      const optionLabel = var2Opt ? `${var1Opt} - ${var2Opt}` : var1Opt;
      let group = product.variants.find((g) => g.groupName.toLowerCase() === groupName.toLowerCase());
      if (!group) {
        const combinedName = var2Opt && var2Name ? `${groupName} / ${var2Name}` : groupName;
        group = { groupName: combinedName, options: [] };
        product.variants.push(group);
      }
      if (!group.options.some((o) => o.name.toLowerCase() === optionLabel.toLowerCase())) {
        group.options.push({
          name: optionLabel,
          price_amount: priceVal !== null && priceVal >= 0 ? Math.round(priceVal) : null,
          stock: stockVal !== null && stockVal >= 0 ? Math.round(stockVal) : null,
        });
      }
    }
  }

  // If product has variant stocks, clear top-level stock so stock lives per variant
  const products = Array.from(grouped.values()).map((p) => {
    const hasVariantStock = p.variants.some((g) => g.options.some((o) => o.stock !== null));
    if (hasVariantStock) {
      return { ...p, stock: null };
    }
    return p;
  });

  return {
    format,
    sheetName,
    headerRowIndex,
    totalRows,
    products,
    warnings,
    matchedColumns: matchedLabels,
  };
}

/**
 * Dynamically loads SheetJS (`xlsx`) so it stays out of the initial page bundle.
 */
export async function parseCatalogFile(file: File, defaultCategory = "Produk"): Promise<ImportParseResult> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  // Tokopedia templates put editable rows in a sheet starting with "[ISI]"
  const targetSheetName =
    workbook.SheetNames.find((n) => n.toLowerCase().includes("[isi]")) ??
    workbook.SheetNames.find((n) => !n.toLowerCase().includes("petunjuk") && !n.toLowerCase().includes("panduan")) ??
    workbook.SheetNames[0];

  if (!targetSheetName) {
    return {
      format: "unknown",
      sheetName: "",
      headerRowIndex: 0,
      totalRows: 0,
      products: [],
      warnings: ["Sheet tidak ditemukan di dalam file."],
      matchedColumns: [],
    };
  }

  const sheet = workbook.Sheets[targetSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
  return parseSheetRows(rows, targetSheetName, defaultCategory);
}

function buildVariantGroups(
  variants: ImportedProduct["variants"],
  basePrice: number,
): any[] | null {
  if (!variants.length) return null;
  const groups = variants
    .filter((g) => g.options.length > 0)
    .map((g) => ({
      name: g.groupName,
      options: g.options.map((o) => {
        const delta = o.price_amount !== null ? Math.round(o.price_amount - basePrice) : 0;
        return {
          name: o.name,
          ...(delta !== 0 ? { price_delta: delta } : {}),
        };
      }),
    }));
  return groups.length > 0 ? groups : null;
}

export function mergeImportedProducts(
  existingCategories: any[],
  imported: ImportedProduct[],
  mode: ImportMode,
): MergeImportResult {
  const categories: Array<Record<string, any> & { items: any[] }> = (existingCategories ?? []).map((c, ci) => {
    const withCatId = ensureCatId({ ...c }, ci);
    return {
      ...withCatId,
      items: (withCatId.items ?? []).map((it: any, ii: number) => ensureItemId({ ...it }, ii)),
    };
  });

  // Index existing items by lowercased name for "merge" mode
  const existingIndex = new Map<string, { catIdx: number; itemIdx: number }>();
  if (mode === "merge") {
    categories.forEach((cat, catIdx) => {
      (cat.items ?? []).forEach((it: any, itemIdx: number) => {
        const key = String(it?.name ?? "").trim().toLowerCase();
        if (key && !existingIndex.has(key)) {
          existingIndex.set(key, { catIdx, itemIdx });
        }
      });
    });
  }

  const stockEntries: StockSyncEntry[] = [];
  let addedCount = 0;
  let updatedCount = 0;

  const ensureCategoryIndex = (catName: string): number => {
    const norm = catName.trim().toLowerCase();
    const found = categories.findIndex((c) => String(c.name ?? "").trim().toLowerCase() === norm);
    if (found !== -1) return found;
    const newCat = ensureCatId({ name: catName.trim() || "Produk", items: [] }, categories.length);
    categories.push({ ...newCat, items: newCat.items ?? [] });
    return categories.length - 1;
  };

  for (const p of imported) {
    const normName = p.name.trim().toLowerCase();
    const existing = mode === "merge" ? existingIndex.get(normName) : undefined;

    if (existing) {
      const target = { ...categories[existing.catIdx].items[existing.itemIdx] };
      if (p.description) target.description = p.description;
      if (p.weight_grams !== null) target.weight_grams = p.weight_grams;
      if (p.price_amount !== null) {
        target.price_amount = p.price_amount;
        target.price = formatRupiah(p.price_amount);
        target.price_display = formatRupiah(p.price_amount);
      }
      if (p.images.length > 0) {
        target.image_url = p.images[0];
        if (p.images.length > 1) target.image_urls = p.images.slice(1);
      }
      const basePrice = typeof target.price_amount === "number" ? target.price_amount : 0;
      const newVariantGroups = buildVariantGroups(p.variants, basePrice);
      if (newVariantGroups) {
        target.variant_groups = newVariantGroups;
      }
      categories[existing.catIdx].items[existing.itemIdx] = target;
      updatedCount++;

      // Queue stock sync for updated item
      if (p.stock !== null) {
        stockEntries.push({ itemId: target.id, qty: p.stock });
      }
      p.variants.forEach((g) => {
        g.options.forEach((o) => {
          if (o.stock !== null) {
            stockEntries.push({ itemId: variantStockKey(target.id, g.groupName, o.name), qty: o.stock });
          }
        });
      });
    } else {
      const catIdx = ensureCategoryIndex(p.category || "Produk");
      const basePrice = p.price_amount ?? 0;
      const variantGroups = buildVariantGroups(p.variants, basePrice);
      const nextIdx = categories[catIdx].items.length;
      const newItem = ensureItemId(
        {
          name: p.name.trim(),
          description: p.description || "",
          price_amount: p.price_amount,
          price: p.price_amount !== null ? formatRupiah(p.price_amount) : "",
          price_display: p.price_amount !== null ? formatRupiah(p.price_amount) : "",
          weight_grams: p.weight_grams,
          image_url: p.images[0] ?? null,
          image_urls: p.images.length > 1 ? p.images.slice(1) : null,
          is_available: true,
          ...(variantGroups ? { variant_groups: variantGroups } : {}),
        },
        nextIdx,
      );
      categories[catIdx].items.push(newItem);
      if (mode === "merge") {
        existingIndex.set(normName, { catIdx, itemIdx: nextIdx });
      }
      addedCount++;

      if (p.stock !== null) {
        stockEntries.push({ itemId: newItem.id, qty: p.stock });
      }
      p.variants.forEach((g) => {
        g.options.forEach((o) => {
          if (o.stock !== null) {
            stockEntries.push({ itemId: variantStockKey(newItem.id, g.groupName, o.name), qty: o.stock });
          }
        });
      });
    }
  }

  return { categories, addedCount, updatedCount, stockEntries };
}

export function buildWebjozTemplateCsv(): string {
  const headers = [
    "Nama Produk",
    "Kategori",
    "Deskripsi",
    "Harga",
    "Stok",
    "Berat (gram)",
    "Foto Produk 1",
    "Nama Variasi 1",
    "Varian 1",
  ];
  const sampleRows = [
    [
      "Kemeja Linen Pria",
      "Fashion",
      "Bahan linen adem, cocok untuk sehari-hari.",
      "125000",
      "20",
      "300",
      "https://example.com/kemeja.jpg",
      "Ukuran",
      "M",
    ],
    [
      "Kemeja Linen Pria",
      "Fashion",
      "",
      "135000",
      "15",
      "300",
      "",
      "Ukuran",
      "L",
    ],
    [
      "Kopi Arabika 250g",
      "Minuman",
      "Roast medium dengan aroma cokelat.",
      "65000",
      "50",
      "250",
      "https://example.com/kopi.jpg",
      "",
      "",
    ],
  ];
  const escapeCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [headers, ...sampleRows].map((row) => row.map(escapeCell).join(",")).join("\n");
}
