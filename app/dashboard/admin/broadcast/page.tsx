"use client";

import React, { useCallback, useEffect, useState, useRef } from "react";
import { CheckSquare, Mail, RefreshCw, Send, Square, Users } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CustomSelect,
  EmptyState,
  FormField,
  Input,
  Label,
  Separator,
  Spinner,
  Textarea,
} from "webjoz-ui";
import { useAuthToken } from "@/lib/auth-store";
import { request } from "@/lib/api/client";
import { usePermissions } from "@/hooks/use-permissions";
import { useToast } from "@/components/toast-provider";

interface Template { id: number; key: string; name: string; subject: string; body_text: string; language: string }
interface Quota { enabled: boolean; daily_limit: number; sent_last_24h: number }
interface Recipient { id: number; name: string; email: string }
interface Broadcast { id: number; subject: string; total: number; sent: number; failed: number; pending: number; sending: number; skipped: number; paused: boolean; note: string; created_at: string }

const newRequestId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function AdminBroadcastPage() {
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { role } = usePermissions();
  const isAdmin = role === "superadmin" || role === "admin";

  const [templates, setTemplates] = useState<Template[]>([]);
  const [selected, setSelected] = useState<Template | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [recipients, setRecipients] = useState<Recipient[] | null>(null);
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [history, setHistory] = useState<Broadcast[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [quota, setQuota] = useState<Quota | null>(null);
  // Isi yang sama memakai request_id yang sama, jadi kirim ulang setelah timeout tidak dobel.
  const pendingSend = useRef<{ body: string; id: string } | null>(null);

  const fail = useCallback((err: unknown) => pushToast((err as Error)?.message || "Terjadi kesalahan", "error"), [pushToast]);

  const loadHistory = useCallback(() => {
    request<Broadcast[]>("/admin/broadcasts", {}, token).then((r) => setHistory(r.data || [])).catch(fail);
    request<Quota>("/admin/broadcasts/quota", {}, token).then((r) => setQuota(r.data || null)).catch(fail);
  }, [token, fail]);

  useEffect(() => {
    if (!token || !isAdmin) return;
    request<Template[]>("/admin/email-templates?search=broadcast_&limit=50", {}, token)
      .then((r) => setTemplates((r.data || []).filter((t) => t.key.startsWith("broadcast_"))))
      .catch(fail);
    loadHistory();
  }, [token, isAdmin, fail, loadHistory]);

  // Pengiriman jalan di server, jadi segarkan status selama masih ada antrean.
  const active = history.some((b) => !b.paused && b.pending + b.sending > 0);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(loadHistory, 10000);
    return () => clearInterval(timer);
  }, [active, loadHistory]);

  useEffect(() => {
    if (!token || !isAdmin) return;
    let stale = false;
    setRecipients(null);
    setSkipped(new Set());
    setConfirming(false);
    request<Recipient[]>(`/admin/broadcasts/recipients?language=${language}`, {}, token)
      .then((r) => { if (!stale) setRecipients(r.data || []); })
      .catch(fail);
    return () => { stale = true; };
  }, [token, isAdmin, language, fail]);

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      await action();
      pushToast(success, "success");
      loadHistory();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  const post = (path: string, body: object, method = "POST") =>
    request(path, { method, body: JSON.stringify(body) }, token);
  const ready = Boolean(subject.trim() && message.trim()) && !busy;
  const disabled = quota?.enabled === false;
  const remaining = quota && quota.daily_limit > 0 ? Math.max(0, quota.daily_limit - quota.sent_last_24h) : null;
  // Sisa placeholder seperti [diskon] tidak boleh ikut terkirim.
  const unfilled = `${subject}\n${message}`.match(/\[[^\]\n]+\]/g);

  const userIds = (recipients || []).filter((u) => !skipped.has(u.id)).map((u) => u.id);
  const total = userIds.length;
  const q = search.trim().toLowerCase();
  const shown = (recipients || []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q));
  // Centang/hapus centang hanya yang sedang tampil (mengikuti pencarian).
  function setChecked(ids: number[], checked: boolean) {
    setConfirming(false);
    setSkipped((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (checked ? next.delete(id) : next.add(id)));
      return next;
    });
  }

  function createBroadcast() {
    const payload = { subject, message, language, user_ids: userIds };
    const body = JSON.stringify(payload);
    if (pendingSend.current?.body !== body) pendingSend.current = { body, id: newRequestId() };
    const request_id = pendingSend.current.id;
    run(async () => {
      await post("/admin/broadcasts", { ...payload, request_id });
      // Berhasil: kirim lagi setelah ini dianggap broadcast baru yang disengaja.
      pendingSend.current = null;
    }, "Broadcast masuk antrean");
  }

  const act = (id: number, action: string, success: string) =>
    run(() => post(`/admin/broadcasts/${id}/${action}`, {}), success);

  if (!isAdmin) return <p className="p-6 text-sm text-muted-foreground">Halaman khusus admin.</p>;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Broadcast Email</h1>
        <p className="text-sm text-muted-foreground">
          Kirim pengumuman, promo, atau pembaruan ke pengguna terverifikasi.
        </p>
      </div>

      {disabled && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-500">
          Provider email belum aktif. Atur EMAIL_PROVIDER di server sebelum mengirim.
        </div>
      )}

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="w-4 h-4 text-muted-foreground" />
            <span>Tulis Pesan</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {templates.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Template cepat</Label>
              <div className="flex flex-wrap gap-2">
                {templates.map((t) => (
                  <Button
                    key={t.id}
                    size="sm"
                    variant={selected?.id === t.id ? "default" : "outline"}
                    onClick={() => {
                      setSelected(t);
                      setSubject(t.subject);
                      setMessage(t.body_text);
                      setConfirming(false);
                    }}
                  >
                    {t.name}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {selected?.language === "en" && language !== "en" && (
            <p className="text-xs text-muted-foreground">
              Template ini berbahasa Inggris. Pilih penerima &quot;Bahasa Inggris&quot; di bawah.
            </p>
          )}

          <FormField label="Subjek">
            <Input
              aria-label="Subjek"
              placeholder="Contoh: Fitur baru di Webjoz"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setConfirming(false);
              }}
            />
          </FormField>

          <FormField
            label="Isi Pesan"
            helperText="Gunakan {{name}} untuk menyapa nama penerima secara otomatis."
          >
            <Textarea
              aria-label="Pesan"
              placeholder="Tulis pesan Anda di sini..."
              rows={10}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setConfirming(false);
              }}
            />
          </FormField>

          {unfilled && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-400">
              Lengkapi placeholder berikut sebelum mengirim: <span className="font-semibold">{unfilled.join(", ")}</span>
            </div>
          )}

          {selected && (
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="outline"
                disabled={!ready}
                onClick={() =>
                  run(async () => {
                    await post(`/admin/email-templates/${selected.id}`, { subject, body_text: message }, "PUT");
                    setTemplates((list) =>
                      list.map((t) => (t.id === selected.id ? { ...t, subject, body_text: message } : t))
                    );
                  }, "Template disimpan")
                }
              >
                Simpan perubahan ke template
              </Button>
            </div>
          )}

          <Separator />

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Uji Coba Pengiriman</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                type="email"
                aria-label="Email tes"
                placeholder="Masukkan email untuk tes..."
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                disabled={!ready || !testEmail || disabled}
                onClick={() =>
                  run(() => post("/admin/broadcasts/test", { subject, message, test_email: testEmail, language: language || selected?.language || "" }), "Email tes dikirim")
                }
              >
                Kirim Tes
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Penerima</span>
                <Badge variant="secondary">
                  {recipients === null ? "Memuat..." : `${total} / ${recipients.length} dipilih`}
                </Badge>
              </div>
              <div className="w-full sm:w-56">
                <CustomSelect
                  value={language}
                  onChange={(val) => setLanguage(val)}
                  size="sm"
                  options={[
                    { value: "", label: "Semua user terverifikasi" },
                    { value: "id", label: "Bahasa Indonesia" },
                    { value: "en", label: "Bahasa Inggris" },
                  ]}
                />
              </div>
            </div>

            <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <Input
                  className="flex-1 min-w-[180px]"
                  aria-label="Cari penerima"
                  placeholder="Cari nama atau email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setChecked(shown.map((u) => u.id), true)}
                >
                  <CheckSquare className="w-3.5 h-3.5 mr-1.5" />
                  Centang {q ? "hasil" : "semua"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setChecked(shown.map((u) => u.id), false)}
                >
                  <Square className="w-3.5 h-3.5 mr-1.5" />
                  Kosongkan {q ? "hasil" : "semua"}
                </Button>
              </div>

              <div className="max-h-60 overflow-y-auto divide-y divide-border/40 text-sm">
                {shown.map((u) => (
                  <label
                    key={u.id}
                    className="flex items-center gap-2.5 py-2 px-1.5 rounded-lg hover:bg-muted/40 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      className="rounded border-border"
                      disabled={busy}
                      checked={!skipped.has(u.id)}
                      onChange={(e) => setChecked([u.id], e.target.checked)}
                    />
                    <span className="font-medium truncate">{u.name || "(tanpa nama)"}</span>
                    <span className="text-muted-foreground text-xs truncate">{u.email}</span>
                  </label>
                ))}
                {recipients !== null && shown.length === 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">Tidak ada penerima yang cocok.</p>
                )}
              </div>
            </div>
          </div>

          {remaining !== null && (
            <p className="text-xs text-muted-foreground text-right">
              Sisa kuota 24 jam: {remaining} dari {quota?.daily_limit} email.
              {total > remaining && " Sisanya tetap antre dan terkirim otomatis setelah kuota pulih."}
            </p>
          )}

          <div className="pt-2 flex justify-end">
            <Button
              disabled={!ready || !total || Boolean(unfilled) || disabled}
              variant={confirming ? "destructive" : "default"}
              onClick={() => {
                if (!confirming) return setConfirming(true);
                createBroadcast();
              }}
              className="gap-2"
            >
              {busy ? <Spinner size="sm" /> : <Send className="w-4 h-4" />}
              {confirming ? `Klik lagi untuk kirim ke ${total} orang` : `Kirim Broadcast (${total})`}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-base">Riwayat Broadcast</CardTitle>
          <Button size="sm" variant="outline" onClick={loadHistory} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Muat ulang
          </Button>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          {history.length === 0 && (
            <EmptyState
              title="Belum ada broadcast"
              text="Riwayat pengiriman broadcast email akan muncul di sini."
            />
          )}
          {history.map((b) => (
            <div
              key={b.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/60 p-3.5"
            >
              <div className="space-y-1 min-w-0">
                <p className="font-medium truncate">{b.subject}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{new Date(b.created_at).toLocaleString("id-ID")}</span>
                  <Badge variant="secondary">{b.sent}/{b.total} terkirim</Badge>
                  {b.failed > 0 && <Badge variant="destructive">{b.failed} gagal</Badge>}
                  {b.pending > 0 && <Badge variant="outline">{b.pending} antre</Badge>}
                  {b.sending > 0 && <Badge variant="outline">{b.sending} dikirim</Badge>}
                  {b.skipped > 0 && <Badge variant="outline">{b.skipped} dilewati</Badge>}
                </div>
                {b.paused && <p className="text-xs text-amber-500">{b.note}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {b.paused && b.pending > 0 && (
                  <Button size="sm" variant="outline" disabled={busy || disabled} onClick={() => act(b.id, "resume", "Antrean dilanjutkan")}>
                    Lanjutkan
                  </Button>
                )}
                {b.failed > 0 && (
                  <Button size="sm" variant="outline" disabled={busy || disabled} onClick={() => act(b.id, "retry", "Yang gagal masuk antrean lagi")}>
                    Kirim ulang gagal
                  </Button>
                )}
                {b.pending > 0 && (
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => act(b.id, "cancel", "Antrean dibatalkan")}>
                    Batalkan
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
