#!/usr/bin/env node
/**
 * Audit varian section yang me-render daftar item (repeater) dan cek apakah
 * item tersebut sudah dibungkus `InlineSortableItem` (drag handle + move +
 * duplicate + delete) atau masih dirender manual.
 *
 * Kenapa script ini ada:
 *   `InlineSortableItem` hanya berguna kalau mengelilingi elemen yang di-return
 *   langsung oleh callback `.map()` milik koleksi item. Jadi pengecekan tidak
 *   cukup grep "InlineSortableItem" di file — kita harus tahu:
 *     1. `.map()` mana yang mengiterasi koleksi milik konten section.
 *     2. Apakah callback `.map()` itu me-return `<InlineSortableItem>`.
 *     3. Kalau varian hanya meneruskan render ke komponen delegate
 *        (mis. menu/classic.tsx -> product/classic.tsx), ikut periksa delegate.
 *
 * Pemakaian:
 *   node scripts/check-section-sortable-items.mjs
 *   node scripts/check-section-sortable-items.mjs --section=menu
 *   node scripts/check-section-sortable-items.mjs --json
 *   node scripts/check-section-sortable-items.mjs --strict   # exit 1 jika ada yang belum
 *
 * Exit code default 0 (laporan saja). Pakai --strict untuk CI gate.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const WEB_ROOT = fileURLToPath(new URL("..", import.meta.url));
const SECTIONS_DIR = join(WEB_ROOT, "components/sections");

/**
 * Koleksi konten yang dianggap "repeater" per section.
 * Pola dicocokkan terhadap ekspresi receiver `.map()` SETELAH alias variable
 * di-resolve (mis. `rest` -> `items`, `filteredCategories` -> `categories.filter(...)`).
 *
 * Catatan: `features`, `tags`, `delivery_platforms`, dll. sengaja TIDAK
 * dimasukkan karena itu sub-field dari satu item, bukan repeater section.
 *
 * Hero (`images`, `stats`), footer/contact (`social_links`), dan blog memakai
 * editor khusus (InlineImage slides / InlineSocialEditor) alih-alih
 * `InlineItemList`, jadi tidak ikut audit ini.
 */
const SECTION_CONFIG = {
  about: {
    label: "About",
    collections: ["milestones", "team_members", "members"],
  },
  benefits: {
    label: "Benefits",
    collections: ["items", "rows"],
  },
  testimonials: {
    label: "Testimonials",
    collections: ["items"],
  },
  faq: {
    label: "FAQ",
    collections: ["items"],
    // `categories` di faq/sidebar-category hanya hasil grouping items untuk tab filter.
    ignoreReceivers: ["categories"],
  },
  gallery: {
    label: "Gallery",
    collections: ["items", "pairs"],
  },
  works: {
    label: "Works",
    collections: ["items", "rest"],
  },
  stats: {
    label: "Stats",
    collections: ["items", "rest"],
  },
  skills: {
    label: "Skills",
    collections: ["groups", "items"],
  },
  partners: {
    label: "Partners",
    collections: ["items"],
  },
  pricing: {
    label: "Pricing",
    collections: ["plans"],
    // features adalah isi satu plan, bukan repeater section.
    ignoreReceivers: ["features"],
  },
  menu: {
    label: "Menu",
    collections: ["categories", "items"],
  },
  catalog: {
    label: "Catalog",
    collections: ["categories", "items"],
  },
};

const SECTION_ORDER = Object.keys(SECTION_CONFIG);

/** File yang bukan implementasi varian (helper / metadata / shared). */
const SKIP_FILES = new Set([
  "index.tsx",
  "types.ts",
  "variants.ts",
  "meta.ts",
  "shared.tsx",
  "primitives.tsx",
]);

const isVariantFile = (name) =>
  name.endsWith(".tsx") &&
  !SKIP_FILES.has(name) &&
  !name.endsWith("-strings.ts") &&
  !name.endsWith("-strings.tsx");

// ─────────────────────────────────────────────────────────────────────────────
// CLI
// ─────────────────────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const opts = { json: false, strict: false, section: null, help: false };
  for (const arg of argv) {
    if (arg === "--json") opts.json = true;
    else if (arg === "--strict") opts.strict = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg.startsWith("--section=")) opts.section = arg.slice("--section=".length);
    else {
      console.error(`Argumen tidak dikenal: ${arg}`);
      process.exit(2);
    }
  }
  return opts;
}

function printHelp() {
  console.log(`Cek implementasi InlineSortableItem pada semua varian section ber-item.

Pemakaian:
  node scripts/check-section-sortable-items.mjs [opsi]

Opsi:
  --json              Cetak laporan JSON (tanpa tabel).
  --strict            Exit 1 jika masih ada koleksi yang belum sortable.
  --section=<nama>    Batasi ke satu section (about, benefits, faq, menu, ...).
  --help, -h          Tampilkan bantuan ini.

Contoh:
  npm run check:sortable-items
  npm run check:sortable-items -- --section=catalog
  npm run check:sortable-items -- --strict`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Util
// ─────────────────────────────────────────────────────────────────────────────

function readSource(file) {
  const text = readFileSync(file, "utf8");
  return ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

function normalize(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}

function relPath(file) {
  return relative(WEB_ROOT, file).split("\\").join("/");
}

function uniq(values) {
  return [...new Set(values)];
}

function unwrapExpression(expr) {
  let node = expr;
  while (
    node &&
    (ts.isParenthesizedExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isTypeAssertionExpression(node) ||
      ts.isNonNullExpression(node) ||
      ts.isSatisfiesExpression?.(node))
  ) {
    node = node.expression;
  }
  return node;
}

function tagNameOf(node) {
  const name = node.getText();
  return name.split(".").pop() ?? name;
}

/** Ambil tag JSX dari ekspresi return (termasuk kondisional / logical). */
function collectJsxTags(expr) {
  const node = unwrapExpression(expr);
  if (!node) return [];

  if (ts.isJsxElement(node)) return [tagNameOf(node.openingElement.tagName)];
  if (ts.isJsxSelfClosingElement(node)) return [tagNameOf(node.tagName)];

  if (ts.isJsxFragment(node)) {
    // Fragment dianggap wrapper transparan: ambil tag anak level teratas.
    return [];
  }

  if (ts.isConditionalExpression(node)) {
    return [...collectJsxTags(node.whenTrue), ...collectJsxTags(node.whenFalse)];
  }

  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (
      op === ts.SyntaxKind.AmpersandAmpersandToken ||
      op === ts.SyntaxKind.BarBarToken ||
      op === ts.SyntaxKind.QuestionQuestionToken
    ) {
      return [...collectJsxTags(node.left), ...collectJsxTags(node.right)];
    }
    return [];
  }

  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.flatMap((el) => collectJsxTags(el));
  }

  return [];
}

/** Nama parameter pertama callback bila berupa identifier sederhana. */
function firstParamName(callback) {
  const param = callback.parameters?.[0];
  if (!param || !ts.isIdentifier(param.name)) return null;
  return param.name.text;
}

/** Return statement milik callback itu sendiri (bukan nested function di JSX props). */
function collectCallbackReturns(callback) {
  if (!ts.isBlock(callback.body)) return [callback.body];

  const returns = [];
  const visit = (node) => {
    if (ts.isFunctionLike(node) && node !== callback) return;
    if (ts.isReturnStatement(node)) {
      if (node.expression) returns.push(node.expression);
      return;
    }
    node.forEachChild(visit);
  };
  visit(callback.body);
  return returns;
}

/**
 * Kumpulkan deklarasi variable sederhana untuk alias resolution.
 * Handles:
 *   const x = items
 *   const x = categories.filter(...)
 *   const [head, ...rest] = items
 *   const { categories } = catalog
 */
function collectVariableAliases(sourceFile) {
  const aliases = new Map();

  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.initializer) {
      const init = node.initializer.getText(sourceFile);

      if (ts.isIdentifier(node.name)) {
        aliases.set(node.name.text, init);
      } else if (ts.isArrayBindingPattern(node.name)) {
        for (const element of node.name.elements) {
          if (ts.isBindingElement(element) && element.dotDotDotToken && ts.isIdentifier(element.name)) {
            aliases.set(element.name.text, init);
          }
        }
      } else if (ts.isObjectBindingPattern(node.name)) {
        for (const element of node.name.elements) {
          if (ts.isBindingElement(element) && ts.isIdentifier(element.name)) {
            aliases.set(element.name.text, init);
          }
        }
      }
    }
    node.forEachChild(visit);
  };

  visit(sourceFile);
  return aliases;
}

/** Resolve identifier alias secara rekursif: rest -> items, filteredCategories -> categories.filter... */
function resolveAlias(expressionText, aliases) {
  let text = expressionText;
  const seen = new Set();

  for (let depth = 0; depth < 6; depth++) {
    let changed = false;
    text = text.replace(/(?<![\w$.])[A-Za-z_$][\w$]*/g, (name) => {
      if (seen.has(name) || !aliases.has(name)) return name;
      seen.add(name);
      changed = true;
      return `(${aliases.get(name)})`;
    });

    if (!changed || text.length > 4000) break;
  }

  return normalize(text);
}

/**
 * Pecah teks ekspresi jadi token identifier: camelCase & snake_case dipecah,
 * lalu dibandingkan lower-case. Dengan begitu `cat.filteredItems` menghasilkan
 * token `items`, `filteredCategories` menghasilkan `categories`, tetapi
 * `features` / `tags` / `delivery_platforms` tidak ikut dianggap repeater.
 */
function tokensOf(text) {
  return String(text ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((token) => token.toLowerCase());
}

function isRepeaterCollection(section, receiverText, resolvedText) {
  const config = SECTION_CONFIG[section];
  if (!config) return false;

  const receiverTokens = tokensOf(receiverText);
  if (config.ignoreReceivers?.some((token) => receiverTokens.includes(token))) return false;

  // Koleksi yang langsung terlihat dari receiver (mis. `items`, `cat.items`,
  // `filteredCategories`) selalu dianggap repeater.
  if (config.collections.some((token) => receiverTokens.includes(token))) return true;

  // Alias resolution hanya untuk identifier sederhana atau operasi array
  // langsung pada identifier (mis. `featuredWithIdx.slice(0, 2)`). Untuk
  // `heroItem.features` (sub-field satu item) alias root TIDAK ditelusuri,
  // supaya `tags` / `features` tidak salah dianggap repeater section.
  const isSimpleIdentifier = /^[A-Za-z_$][\w$]*$/.test(receiverText);
  const isArrayOperationOnIdentifier = /^[A-Za-z_$][\w$]*\.(slice|filter|concat|sort|reverse|flatMap)\s*\(/.test(
    receiverText,
  );
  if (!isSimpleIdentifier && !isArrayOperationOnIdentifier) return false;

  const resolvedTokens = tokensOf(resolvedText);
  return config.collections.some((token) => resolvedTokens.includes(token));
}

// ─────────────────────────────────────────────────────────────────────────────
// Analisa AST
// ─────────────────────────────────────────────────────────────────────────────

/** Cari semua `.map()` yang me-render JSX dan mengiterasi koleksi konten. */
function analyzeRepeaterMaps(node, sourceFile, section, aliases) {
  const rows = [];

  const visit = (current) => {
    if (
      ts.isCallExpression(current) &&
      ts.isPropertyAccessExpression(current.expression) &&
      current.expression.name.text === "map"
    ) {
      const receiver = current.expression.expression;
      const callback = current.arguments[0];

      if (callback && (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))) {
        // `(_, idx) => ...` biasanya hanya navigasi (dots/indikator), bukan render item.
        const isNavigationOnly = firstParamName(callback) === "_";

        if (!isNavigationOnly) {
          const returns = collectCallbackReturns(callback);
          const tags = uniq(returns.flatMap((expr) => collectJsxTags(expr)));

          // `.map()` yang return object/string adalah transformasi, bukan render repeater.
          if (tags.length > 0) {
            const receiverText = normalize(receiver.getText(sourceFile));
            const resolvedText = resolveAlias(receiverText, aliases);

            if (isRepeaterCollection(section, receiverText, resolvedText)) {
              const pos = sourceFile.getLineAndCharacterOfPosition(current.getStart(sourceFile));
              const hasInlineSortable = tags.includes("InlineSortableItem");
              const allInlineSortable = tags.every((tag) => tag === "InlineSortableItem");

              rows.push({
                section,
                collection: receiverText,
                resolved: resolvedText,
                tags,
                status: allInlineSortable ? "ok" : hasInlineSortable ? "partial" : "missing",
                file: sourceFile.fileName,
                line: pos.line + 1,
              });
            }
          }
        }
      }
    }

    current.forEachChild(visit);
  };

  visit(node);
  return rows;
}

/** Return-return top-level milik sebuah komponen (bukan nested function). */
function collectComponentReturns(componentNode) {
  if (!componentNode) return [];

  if (ts.isArrowFunction(componentNode) && !ts.isBlock(componentNode.body)) {
    return [componentNode.body];
  }

  const body = componentNode.body;
  if (!body) return [];

  const returns = [];
  const visit = (node) => {
    if (ts.isFunctionLike(node) && node !== componentNode) return;
    if (ts.isReturnStatement(node)) {
      if (node.expression) returns.push(node.expression);
      return;
    }
    node.forEachChild(visit);
  };
  visit(body);
  return returns;
}

/** Ambil nama komponen root JSX yang di-return (untuk deteksi delegate). */
function rootJsxTags(componentNode) {
  const tags = [];
  for (const expr of collectComponentReturns(componentNode)) {
    tags.push(...collectJsxTags(expr));
  }
  return uniq(tags);
}

function collectImports(sourceFile) {
  const imports = new Map(); // localName -> { specifier, importedName }

  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
    const specifier = statement.moduleSpecifier.text;
    const clause = statement.importClause;

    if (clause.name) {
      imports.set(clause.name.text, { specifier, importedName: "default" });
    }

    if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      for (const element of clause.namedBindings.elements) {
        imports.set(element.name.text, {
          specifier,
          importedName: element.propertyName?.text ?? element.name.text,
        });
      }
    }
  }

  return imports;
}

function resolveModuleFile(fromFile, specifier) {
  let base;

  if (specifier.startsWith(".")) {
    base = resolve(dirname(fromFile), specifier);
  } else if (specifier.startsWith("@/")) {
    base = resolve(WEB_ROOT, specifier.slice(2));
  } else {
    return null;
  }

  const candidates = [base, `${base}.tsx`, `${base}.ts`, join(base, "index.tsx"), join(base, "index.ts")];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null;
}

function unwrapComponentExpression(expr) {
  const node = unwrapExpression(expr);
  if (!node) return null;

  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return node;

  // React.memo(fn), memo(fn), forwardRef(fn), dsb.
  if (ts.isCallExpression(node) && node.arguments.length > 0) {
    const first = unwrapExpression(node.arguments[0]);
    if (first && (ts.isArrowFunction(first) || ts.isFunctionExpression(first))) return first;
  }

  return null;
}

function findNamedComponent(sourceFile, name) {
  for (const statement of sourceFile.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === name) return statement;

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && declaration.name.text === name && declaration.initializer) {
          return unwrapComponentExpression(declaration.initializer);
        }
      }
    }
  }
  return null;
}

function findDefaultComponent(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
      return statement;
    }

    if (ts.isExportAssignment(statement)) {
      const expr = unwrapExpression(statement.expression);
      if (ts.isIdentifier(expr)) {
        const named = findNamedComponent(sourceFile, expr.text);
        if (named) return named;
      }
      const unwrapped = unwrapComponentExpression(expr);
      if (unwrapped) return unwrapped;
    }
  }

  // Fallback: `const X = ...; export default X` sudah ditangani ExportAssignment.
  return null;
}

function findComponentByName(sourceFile, name, importedName) {
  if (importedName === "default") {
    return findDefaultComponent(sourceFile);
  }
  return findNamedComponent(sourceFile, importedName);
}

// ─────────────────────────────────────────────────────────────────────────────
// Delegation
// ─────────────────────────────────────────────────────────────────────────────

const MAX_DELEGATE_DEPTH = 4;

/**
 * Kalau varian hanya me-return satu komponen delegate di root
 * (mis. `<ProductClassic ... />` atau `<SharedTestimonialsSection ... />`),
 * telusuri komponen itu agar pengecekan tetap akurat.
 */
function analyzeDelegatedComponent({ sourceFile, section, componentNode, depth, visited }) {
  if (depth >= MAX_DELEGATE_DEPTH) return [];

  const imports = collectImports(sourceFile);
  const tags = rootJsxTags(componentNode).filter((tag) => imports.has(tag));

  if (tags.length !== 1) return [];

  const tag = tags[0];
  const { specifier, importedName } = imports.get(tag);
  const targetFile = resolveModuleFile(sourceFile.fileName, specifier);

  if (!targetFile || visited.has(targetFile)) return [];

  const targetSource = readSource(targetFile);
  const targetComponent = findComponentByName(targetSource, tag, importedName);

  if (!targetComponent) return [];

  const aliases = collectVariableAliases(targetSource);
  const maps = analyzeRepeaterMaps(targetComponent, targetSource, section, aliases);

  if (maps.length > 0) {
    return maps.map((row) => ({
      ...row,
      delegatedFrom: sourceFile.fileName,
      delegatedFromLine: getNodeLine(sourceFile, componentNode),
    }));
  }

  return analyzeDelegatedComponent({
    sourceFile: targetSource,
    section,
    componentNode: targetComponent,
    depth: depth + 1,
    visited: new Set([...visited, targetFile]),
  });
}

function getNodeLine(sourceFile, node) {
  if (!node) return 1;
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────────────────

function listVariantFiles(sectionFilter) {
  const files = [];

  for (const section of SECTION_ORDER) {
    if (sectionFilter && section !== sectionFilter) continue;

    const dir = join(SECTIONS_DIR, section);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;

    for (const entry of readdirSync(dir).sort()) {
      if (!isVariantFile(entry)) continue;
      files.push({ section, file: join(dir, entry), name: entry });
    }
  }

  return files;
}

function analyzeVariant({ section, file }) {
  const sourceFile = readSource(file);
  const aliases = collectVariableAliases(sourceFile);
  const componentNode = findDefaultComponent(sourceFile);

  // Kalau default export tidak terdeteksi, analisa seluruh file sebagai fallback.
  const analysisRoot = componentNode ?? sourceFile;

  let rows = analyzeRepeaterMaps(analysisRoot, sourceFile, section, aliases);

  if (rows.length === 0 && componentNode) {
    rows = analyzeDelegatedComponent({
      sourceFile,
      section,
      componentNode,
      depth: 0,
      visited: new Set([file]),
    });
  }

  return rows;
}

function mergeRows(rows) {
  const merged = new Map();

  for (const row of rows) {
    const key = [
      row.section,
      row.file,
      row.collection,
      row.status,
      row.tags.join(","),
      row.delegatedFrom ?? "",
    ].join("|");

    if (!merged.has(key)) {
      merged.set(key, { ...row, lines: [row.line] });
    } else {
      merged.get(key).lines.push(row.line);
    }
  }

  return [...merged.values()].sort((a, b) => {
    const sectionDelta = SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section);
    if (sectionDelta !== 0) return sectionDelta;
    if (a.file !== b.file) return a.file.localeCompare(b.file);
    return a.collection.localeCompare(b.collection);
  });
}

function statusIcon(status) {
  if (status === "ok") return "✓";
  if (status === "partial") return "◐";
  return "✗";
}

function printTable(rows) {
  const header = ["SECTION", "VARIANT", "COLLECTION", "SORTABLE", "RENDERED AS", "SOURCE"];
  const body = rows.map((row) => {
    const variantName = relPath(row.file).replace(/^components\/sections\//, "");
    const source = row.delegatedFrom
      ? `via ${relPath(row.delegatedFrom)}:${row.line}`
      : `own:${row.lines.join(",")}`;

    return [
      row.section,
      variantName,
      row.collection,
      `${statusIcon(row.status)} ${row.status}`,
      row.tags.join(" | ") || "?",
      source,
    ];
  });

  const widths = header.map((_, col) =>
    Math.max(header[col].length, ...body.map((line) => line[col]?.length ?? 0)),
  );

  const render = (line) =>
    line
      .map((cell, col) => String(cell).padEnd(widths[col]))
      .join("  ")
      .replace(/\s+$/, "");

  console.log(render(header));
  console.log(render(widths.map((width) => "─".repeat(width))));
  for (const line of body) console.log(render(line));
}

function buildSummary(rows) {
  const variants = new Map();

  for (const row of rows) {
    const key = row.file;
    if (!variants.has(key)) {
      variants.set(key, { section: row.section, file: row.file, statuses: new Set() });
    }
    variants.get(key).statuses.add(row.status);
  }

  let okVariants = 0;
  let partialVariants = 0;
  let missingVariants = 0;

  for (const variant of variants.values()) {
    if (variant.statuses.size === 1 && variant.statuses.has("ok")) okVariants++;
    else if (variant.statuses.size === 1 && variant.statuses.has("missing")) missingVariants++;
    else partialVariants++;
  }

  return {
    variantsWithRepeaters: variants.size,
    variantsOk: okVariants,
    variantsPartial: partialVariants,
    variantsMissing: missingVariants,
    collections: rows.length,
    collectionsOk: rows.filter((row) => row.status === "ok").length,
    collectionsPartial: rows.filter((row) => row.status === "partial").length,
    collectionsMissing: rows.filter((row) => row.status === "missing").length,
  };
}

function printSummary(rows) {
  const summary = buildSummary(rows);

  console.log("");
  console.log(
    `Ringkasan: ${summary.variantsWithRepeaters} varian ber-repeater — ` +
      `${summary.variantsOk} OK, ${summary.variantsPartial} sebagian, ${summary.variantsMissing} belum.`,
  );
  console.log(
    `Koleksi  : ${summary.collections} koleksi — ` +
      `${summary.collectionsOk} sortable, ${summary.collectionsPartial} sebagian, ${summary.collectionsMissing} belum.`,
  );

  const missing = rows.filter((row) => row.status !== "ok");
  if (missing.length > 0) {
    console.log("");
    console.log("Belum sepenuhnya InlineSortableItem:");
    for (const row of missing) {
      const via = row.delegatedFrom ? ` (via ${relPath(row.delegatedFrom)}:${row.line})` : "";
      console.log(`  - ${relPath(row.file)} → ${row.collection} [${row.status}]${via}`);
    }
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help) {
    printHelp();
    return;
  }

  if (opts.section && !SECTION_CONFIG[opts.section]) {
    console.error(`Section tidak dikenal: ${opts.section}`);
    console.error(`Pilihan: ${SECTION_ORDER.join(", ")}`);
    process.exit(2);
  }

  const files = listVariantFiles(opts.section);
  const allRows = files.flatMap((variant) => analyzeVariant(variant));
  const rows = mergeRows(allRows);

  if (opts.json) {
    const summary = buildSummary(rows);
    console.log(
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          scope: opts.section ?? "all",
          summary,
          collections: rows.map((row) => ({
            section: row.section,
            variant: relPath(row.file),
            collection: row.collection,
            resolved: row.resolved,
            status: row.status,
            renderedAs: row.tags,
            sortable: row.status === "ok",
            lines: row.lines,
            delegatedFrom: row.delegatedFrom ? relPath(row.delegatedFrom) : null,
          })),
        },
        null,
        2,
      ),
    );
  } else if (rows.length === 0) {
    console.log(`Tidak ada repeater terdeteksi${opts.section ? ` di section "${opts.section}"` : ""}.`);
  } else {
    printTable(rows);
    printSummary(rows);
  }

  const missing = rows.filter((row) => row.status !== "ok");
  if (opts.strict && missing.length > 0) {
    process.exit(1);
  }
}

main();
