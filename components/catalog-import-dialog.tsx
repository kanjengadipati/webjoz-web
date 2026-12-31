"use client";

import React, { useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { Badge, Button, Dialog, Spinner } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import {
  buildWebjozTemplateCsv,
  formatRupiah,
  mergeImportedProducts,
  parseCatalogFile,
  type ImportMode,
  type ImportParseResult,
  type StockSyncEntry,
} from "@/lib/catalog-import";

interface CatalogImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingCategories: any[];
  defaultCategory: string;
  onApply: (result: {
    categories: any[];
    addedCount: number;
    updatedCount: number;
    stockEntries: StockSyncEntry[];
  }) => Promise<void>;
}

export function CatalogImportDialog({
  open,
  onOpenChange,
  existingCategories,
  defaultCategory,
  onApply,
}: CatalogImportDialogProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  const [parsing, setParsing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [fileName, setFileName] = useState<string>("");
  const [parsed, setParsed] = useState<ImportParseResult | null>(null);
  const [mode, setMode] = useState<ImportMode>("merge");
  const [dragActive, setDragActive] = useState(false);

  const formatLabel = (fmt: ImportParseResult["format"]) => {
    switch (fmt) {
      case "shopee":
        return "Shopee";
      case "tokopedia":
        return "Tokopedia";
      case "webjoz":
        return t("dashboard.sitesKatalog.importFormatWebjoz", "Template Webjoz");
      default:
        return t("dashboard.sitesKatalog.importFormatUnknown", "CSV / Excel");
    }
  };

  const reset = () => {
    setFileName("");
    setParsed(null);
    setParsing(false);
    setApplying(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  const existingNames = useMemo(() => {
    const set = new Set<string>();
    for (const cat of existingCategories ?? []) {
      for (const it of cat.items ?? []) {
        const name = String(it?.name ?? "").trim().toLowerCase();
        if (name) set.add(name);
      }
    }
    return set;
  }, [existingCategories]);

  const previewStats = useMemo(() => {
    if (!parsed) return null;
    let added = 0;
    let updated = 0;
    let variants = 0;
    for (const p of parsed.products) {
      if (mode === "merge" && existingNames.has(p.name.trim().toLowerCase())) {
        updated++;
      } else {
        added++;
      }
      variants += p.variants.reduce((acc, g) => acc + g.options.length, 0);
    }
    return { added, updated, variants };
  }, [parsed, mode, existingNames]);

  const handleFile = async (file: File) => {
    setParsing(true);
    setFileName(file.name);
    try {
      const result = await parseCatalogFile(file, defaultCategory);
      setParsed(result);
    } catch (err) {
      setParsed({
        format: "unknown",
        sheetName: "",
        headerRowIndex: 0,
        totalRows: 0,
        products: [],
        warnings: [
          err instanceof Error
            ? err.message
            : t("dashboard.sitesKatalog.importReadError", "Gagal membaca file. Pastikan formatnya .csv atau .xlsx yang valid."),
        ],
        matchedColumns: [],
      });
    } finally {
      setParsing(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = buildWebjozTemplateCsv();
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-produk-webjoz.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = async () => {
    if (!parsed || parsed.products.length === 0) return;
    setApplying(true);
    try {
      const merged = mergeImportedProducts(existingCategories, parsed.products, mode);
      await onApply(merged);
      handleClose(false);
    } finally {
      setApplying(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleClose}
      title={t("dashboard.sitesKatalog.importTitle", "Impor Produk (CSV / Excel)")}
      className="sm:!max-w-3xl"
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground -mt-1">
          {t("dashboard.sitesKatalog.importDescription", "Unggah file ekspor Shopee, Tokopedia, atau template CSV Webjoz.")}
        </p>

        {/* Top helper bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {t(
              "dashboard.sitesKatalog.importTip",
              "Tips: Untuk file ekspor Shopee yang terpisah (Info Penjualan, Info Dasar, Pengiriman), unggah satu per satu dengan mode Gabungkan.",
            )}
          </p>
          <Button variant="outline" size="sm" onClick={handleDownloadTemplate} className="shrink-0">
            <Download className="w-3.5 h-3.5 mr-1.5" />
            {t("dashboard.sitesKatalog.importDownloadTemplate", "Unduh Template CSV")}
          </Button>
        </div>

        {/* Upload dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-7 text-center transition-colors cursor-pointer ${
            dragActive
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/20 hover:bg-muted/40"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          {parsing ? (
            <>
              <Spinner size="sm" />
              <span className="text-xs text-muted-foreground">
                {t("dashboard.sitesKatalog.importReading", "Membaca file...")}
              </span>
            </>
          ) : (
            <>
              <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                {parsed ? <FileSpreadsheet className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
              </div>
              <div className="text-xs font-semibold text-foreground">
                {fileName || t("dashboard.sitesKatalog.importDropHint", "Klik atau seret file .csv / .xlsx ke sini")}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {t("dashboard.sitesKatalog.importDropSub", "Mendukung Shopee, Tokopedia, dan template Webjoz")}
              </div>
            </>
          )}
        </div>

        {/* Parsed preview */}
        {parsed && !parsing && (
          <div className="space-y-3">
            {/* Summary badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {t("dashboard.sitesKatalog.importFormatLabel", "Format")}: {formatLabel(parsed.format)}
              </Badge>
              {previewStats && (
                <>
                  <Badge variant="secondary">
                    +{previewStats.added} {t("dashboard.sitesKatalog.importCountNew", "baru")}
                  </Badge>
                  {previewStats.updated > 0 && (
                    <Badge variant="secondary">
                      {previewStats.updated} {t("dashboard.sitesKatalog.importCountUpdated", "diperbarui")}
                    </Badge>
                  )}
                  {previewStats.variants > 0 && (
                    <Badge variant="outline">
                      {previewStats.variants} {t("dashboard.sitesKatalog.importCountVariants", "varian")}
                    </Badge>
                  )}
                </>
              )}
              {parsed.sheetName && (
                <span className="text-[11px] text-muted-foreground ml-auto">
                  Sheet: {parsed.sheetName}
                </span>
              )}
            </div>

            {/* Mode selector */}
            {parsed.products.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setMode("merge")}
                  className={`px-3 py-1.5 rounded-xl border font-semibold transition-colors cursor-pointer ${
                    mode === "merge"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t("dashboard.sitesKatalog.importModeMerge", "Gabungkan (update jika nama sama)")}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("append")}
                  className={`px-3 py-1.5 rounded-xl border font-semibold transition-colors cursor-pointer ${
                    mode === "append"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t("dashboard.sitesKatalog.importModeAppend", "Tambahkan semua sebagai baru")}
                </button>
              </div>
            )}

            {/* Warnings */}
            {parsed.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {parsed.warnings.length} {t("dashboard.sitesKatalog.importNotes", "catatan")}
                  </span>
                </div>
                <ul className="text-[11px] text-amber-700 dark:text-amber-300 space-y-0.5 max-h-24 overflow-y-auto pl-5 list-disc">
                  {parsed.warnings.slice(0, 10).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                  {parsed.warnings.length > 10 && (
                    <li>
                      {t("dashboard.sitesKatalog.importMoreNotes", "...dan {count} lainnya", {
                        count: String(parsed.warnings.length - 10),
                      })}
                    </li>
                  )}
                </ul>
              </div>
            )}

            {/* Preview table */}
            {parsed.products.length > 0 && (
              <div className="rounded-xl border border-border overflow-hidden">
                <div className="max-h-60 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted/90 backdrop-blur-xs text-[11px] text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-semibold">{t("dashboard.sitesKatalog.importColProduct", "Produk")}</th>
                        <th className="px-3 py-2 font-semibold">{t("dashboard.sitesKatalog.importColCategory", "Kategori")}</th>
                        <th className="px-3 py-2 font-semibold">{t("dashboard.sitesKatalog.importColPrice", "Harga")}</th>
                        <th className="px-3 py-2 font-semibold">{t("dashboard.sitesKatalog.importColWeight", "Berat")}</th>
                        <th className="px-3 py-2 font-semibold">{t("dashboard.sitesKatalog.importColStock", "Stok")}</th>
                        <th className="px-3 py-2 font-semibold">{t("dashboard.sitesKatalog.importColStatus", "Status")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {parsed.products.slice(0, 30).map((p) => {
                        const isUpdate = mode === "merge" && existingNames.has(p.name.trim().toLowerCase());
                        const totalVariants = p.variants.reduce((a, g) => a + g.options.length, 0);
                        return (
                          <tr key={p.key} className="hover:bg-muted/20">
                            <td className="px-3 py-2">
                              <div className="font-semibold text-foreground line-clamp-1">{p.name}</div>
                              {totalVariants > 0 && (
                                <div className="text-[10.5px] text-muted-foreground">
                                  {totalVariants} {t("dashboard.sitesKatalog.importCountVariants", "varian")}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">{p.category}</td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {p.price_amount !== null ? formatRupiah(p.price_amount) : "-"}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                              {p.weight_grams !== null ? `${p.weight_grams}g` : "-"}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                              {p.stock !== null
                                ? p.stock
                                : totalVariants > 0
                                  ? t("dashboard.sitesKatalog.importStockPerVariant", "per varian")
                                  : "-"}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {isUpdate ? (
                                <span className="text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
                                  {t("dashboard.sitesKatalog.importStatusUpdate", "Update")}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="w-3 h-3" />
                                  {t("dashboard.sitesKatalog.importStatusNew", "Baru")}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {parsed.products.length > 30 && (
                  <div className="px-3 py-1.5 text-[11px] text-muted-foreground bg-muted/30 border-t border-border/60">
                    {t("dashboard.sitesKatalog.importPreviewLimit", "Menampilkan 30 dari {total} produk.", {
                      total: String(parsed.products.length),
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
          <Button variant="outline" size="sm" onClick={() => handleClose(false)} disabled={applying}>
            {t("dashboard.sitesKatalog.importCancel", "Batal")}
          </Button>
          <Button
            size="sm"
            onClick={() => void handleConfirm()}
            disabled={!parsed || parsed.products.length === 0 || applying}
          >
            {applying && <Spinner size="xs" variant="current" className="mr-1.5" />}
            {t("dashboard.sitesKatalog.importConfirm", "Impor Produk")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
