"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuthToken } from "@/lib/auth-store";
import { usePermissions } from "@/hooks/use-permissions";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { useTaxonomyV2 } from "@/hooks/use-taxonomy";
import {
  fetchIndustryCustom,
  reviewIndustryCustom,
  type IndustryCustomGroup,
  type IndustryCustomStatus,
} from "@/lib/api/industry-custom";
import { Badge, Button, Card, CardContent, CustomSelect, Dialog, EmptyState, Spinner } from "webjoz-ui";

const PAGE_SIZE = 50;

type StatusFilter = IndustryCustomStatus | "all";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function csvCell(v: string | number): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function AdminIndustryCustomPage() {
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { isIndonesian } = useI18n();
  const { role } = usePermissions();
  const isSuperAdmin = role === "superadmin";
  const tr = useCallback((id: string, en: string) => (isIndonesian ? id : en), [isIndonesian]);

  const { data: taxonomy } = useTaxonomyV2(isIndonesian ? "id" : "en");

  const [status, setStatus] = useState<StatusFilter>("new");
  const [hidePreview, setHidePreview] = useState(false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<IndustryCustomGroup[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [aliasTarget, setAliasTarget] = useState<IndustryCustomGroup | null>(null);
  const [aliasIndustryId, setAliasIndustryId] = useState("");

  const industryOptions = useMemo(
    () =>
      (taxonomy?.groups ?? []).flatMap((g) =>
        g.industries.map((i) => ({
          value: i.id,
          label: `${i.emoji ? `${i.emoji} ` : ""}${i.label} · ${i.id}`,
        })),
      ),
    [taxonomy],
  );

  const industryLabel = useCallback(
    (id: string) => industryOptions.find((o) => o.value === id)?.label ?? id,
    [industryOptions],
  );

  const load = useCallback(async () => {
    if (!token || !isSuperAdmin) return;
    try {
      setLoading(true);
      const res = await fetchIndustryCustom(token, { status, page, limit: PAGE_SIZE, hidePreview });
      setItems(res.data?.items ?? []);
      setTotal(res.data?.total ?? 0);
    } catch (err) {
      pushToast(errorMessage(err, tr("Gagal memuat data", "Failed to load data")), "error");
    } finally {
      setLoading(false);
    }
  }, [token, isSuperAdmin, status, page, hidePreview, pushToast, tr]);

  useEffect(() => {
    load();
  }, [load]);

  const review = useCallback(
    async (row: IndustryCustomGroup, next: IndustryCustomStatus, mappedId = "") => {
      if (!token) return;
      try {
        setBusyLabel(row.label_normalized);
        await reviewIndustryCustom(token, {
          label_normalized: row.label_normalized,
          status: next,
          mapped_industry_id: mappedId || undefined,
        });
        pushToast(tr("Status diperbarui", "Status updated"), "success");
        setAliasTarget(null);
        setAliasIndustryId("");
        await load();
      } catch (err) {
        pushToast(errorMessage(err, tr("Gagal memperbarui status", "Failed to update status")), "error");
      } finally {
        setBusyLabel(null);
      }
    },
    [token, load, pushToast, tr],
  );

  const exportCsv = useCallback(() => {
    const header = [
      "label",
      "label_normalized",
      "total",
      "edited_count",
      "first_seen",
      "last_seen",
      "status",
      "mapped_industry_id",
      "sample_text",
    ];
    const rows = items.map((r) =>
      [
        r.sample_label,
        r.label_normalized,
        r.total,
        r.edited_count,
        r.first_seen,
        r.last_seen,
        r.status,
        r.mapped_industry_id,
        r.sample_text,
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `industry-custom-${status}-p${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [items, status, page]);

  const statusLabel = useCallback(
    (s: IndustryCustomStatus) => {
      switch (s) {
        case "new":
          return tr("Baru", "New");
        case "alias_added":
          return tr("Alias ditambahkan", "Alias added");
        case "industry_added":
          return tr("Industri ditambahkan", "Industry added");
        case "ignored":
          return tr("Diabaikan", "Ignored");
      }
    },
    [tr],
  );

  const statusOptions = [
    { value: "new", label: tr("Baru", "New") },
    { value: "alias_added", label: tr("Alias ditambahkan", "Alias added") },
    { value: "industry_added", label: tr("Industri ditambahkan", "Industry added") },
    { value: "ignored", label: tr("Diabaikan", "Ignored") },
    { value: "all", label: tr("Semua", "All") },
  ];

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const fmtDate = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString(isIndonesian ? "id-ID" : "en-US");
  };

  if (!isSuperAdmin) {
    return (
      <EmptyState
        title={tr("Tidak ada akses", "No access")}
        text={tr("Halaman ini hanya untuk superadmin.", "This page is for superadmins only.")}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          {tr(
            "Spesialisasi teks bebas yang dipakai pengguna saat generate karena tidak ada di katalog. Tinjau yang paling sering muncul, lalu jadikan alias atau industri baru di catalog.json.",
            "Free-text specializations users relied on at generation because the catalog had no match. Review the most frequent ones, then turn them into aliases or new industries in catalog.json.",
          )}
        </p>
        <Button variant="outline" onClick={exportCsv} disabled={items.length === 0}>
          {tr("Ekspor CSV", "Export CSV")}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="w-56">
          <CustomSelect
            size="sm"
            value={status}
            onChange={(v) => {
              setPage(1);
              setStatus(v as StatusFilter);
            }}
            options={statusOptions}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={hidePreview}
            onChange={(e) => {
              setPage(1);
              setHidePreview(e.target.checked);
            }}
          />
          {tr("Sembunyikan preview (hanya situs yang disimpan)", "Hide previews (saved sites only)")}
        </label>
        <Badge variant="secondary">{total}</Badge>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center p-10">
              <Spinner />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title={tr("Tidak ada data", "No data")}
              text={tr("Belum ada spesialisasi teks bebas dengan filter ini.", "No free-text specializations for this filter yet.")}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="px-4 py-3 font-medium">{tr("Label", "Label")}</th>
                    <th className="px-4 py-3 font-medium">{tr("Jumlah", "Count")}</th>
                    <th className="px-4 py-3 font-medium">{tr("Diedit", "Edited")}</th>
                    <th className="px-4 py-3 font-medium">{tr("Terakhir", "Last seen")}</th>
                    <th className="px-4 py-3 font-medium">{tr("Contoh deskripsi", "Sample description")}</th>
                    <th className="px-4 py-3 font-medium">{tr("Status", "Status")}</th>
                    <th className="px-4 py-3 font-medium">{tr("Aksi", "Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr
                      key={`${row.label_normalized}|${row.status}|${row.mapped_industry_id}`}
                      className="border-b align-top last:border-0"
                    >
                      <td className="px-4 py-3 font-medium">{row.sample_label}</td>
                      <td className="px-4 py-3 tabular-nums">{row.total}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {row.edited_count}/{row.total}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{fmtDate(row.last_seen)}</td>
                      <td className="max-w-xs px-4 py-3 text-muted-foreground">
                        <span className="line-clamp-2">{row.sample_text || "-"}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">{statusLabel(row.status)}</Badge>
                        {row.mapped_industry_id ? (
                          <div className="mt-1 text-xs text-muted-foreground">{industryLabel(row.mapped_industry_id)}</div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          {row.status === "new" ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyLabel === row.label_normalized}
                                onClick={() => {
                                  setAliasTarget(row);
                                  setAliasIndustryId("");
                                }}
                              >
                                {tr("Jadikan alias", "Make alias")}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyLabel === row.label_normalized}
                                onClick={() => review(row, "industry_added")}
                              >
                                {tr("Industri baru", "New industry")}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busyLabel === row.label_normalized}
                                onClick={() => review(row, "ignored")}
                              >
                                {tr("Abaikan", "Ignore")}
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busyLabel === row.label_normalized}
                              onClick={() => review(row, "new")}
                            >
                              {tr("Kembalikan ke Baru", "Move back to New")}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {pageCount > 1 ? (
        <div className="flex items-center justify-end gap-3">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            {tr("Sebelumnya", "Previous")}
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {pageCount}
          </span>
          <Button size="sm" variant="outline" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>
            {tr("Berikutnya", "Next")}
          </Button>
        </div>
      ) : null}

      {aliasTarget ? (
        <Dialog
          open
          size="medium"
          onOpenChange={(open) => {
            if (!open) {
              setAliasTarget(null);
              setAliasIndustryId("");
            }
          }}
          title={tr("Jadikan alias industri", "Make an industry alias")}
          footer={
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setAliasTarget(null);
                  setAliasIndustryId("");
                }}
              >
                {tr("Batal", "Cancel")}
              </Button>
              <Button
                disabled={!aliasIndustryId}
                loading={busyLabel === aliasTarget.label_normalized}
                onClick={() => review(aliasTarget, "alias_added", aliasIndustryId)}
              >
                {tr("Simpan", "Save")}
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-sm">
              {tr("Label", "Label")}: <strong>{aliasTarget.sample_label}</strong>
            </p>
            <CustomSelect
              value={aliasIndustryId}
              onChange={(v) => setAliasIndustryId(v)}
              placeholder={tr("Pilih industri di katalog", "Pick a catalog industry")}
              options={industryOptions}
            />
            <p className="text-xs text-muted-foreground">
              {tr(
                "Ini hanya menandai hasil tinjauan. Tambahkan alias ke industri tersebut di catalog.json lewat commit.",
                "This only records the review outcome. Add the alias to that industry in catalog.json via a commit.",
              )}
            </p>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
