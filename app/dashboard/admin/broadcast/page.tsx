"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Textarea } from "webjoz-ui";
import { useAuthToken } from "@/lib/auth-store";
import { request } from "@/lib/api/client";
import { usePermissions } from "@/hooks/use-permissions";
import { useToast } from "@/components/toast-provider";

interface Template { id: number; key: string; name: string; subject: string; body_text: string; language: string }
interface Recipient { id: number; name: string; email: string }
interface Broadcast { id: number; subject: string; total: number; sent: number; failed: number; pending: number; created_at: string }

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

  const fail = useCallback((err: any) => pushToast(err?.message || "Terjadi kesalahan", "error"), [pushToast]);

  const loadHistory = useCallback(() => {
    request<Broadcast[]>("/admin/broadcasts", {}, token).then((r) => setHistory(r.data || [])).catch(fail);
  }, [token, fail]);

  useEffect(() => {
    if (!token || !isAdmin) return;
    request<Template[]>("/admin/email-templates?search=broadcast_&limit=50", {}, token)
      .then((r) => setTemplates((r.data || []).filter((t) => t.key.startsWith("broadcast_"))))
      .catch(fail);
    loadHistory();
  }, [token, isAdmin, fail, loadHistory]);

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

  if (!isAdmin) return <p className="p-6 text-sm">Halaman khusus admin.</p>;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-xl font-bold">Broadcast Email</h1>

      <Card>
        <CardHeader><CardTitle>Tulis pesan</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {templates.map((t) => (
              <Button key={t.id} variant={selected?.id === t.id ? "default" : "outline"} onClick={() => {
                setSelected(t); setSubject(t.subject); setMessage(t.body_text); setConfirming(false);
              }}>{t.name}</Button>
            ))}
          </div>
          <Input aria-label="Subjek" placeholder="Subjek" value={subject} onChange={(e) => { setSubject(e.target.value); setConfirming(false); }} />
          <Textarea aria-label="Pesan" placeholder="Pesan. {{name}} diganti nama penerima." rows={12} value={message} onChange={(e) => { setMessage(e.target.value); setConfirming(false); }} />
          {unfilled && <p className="text-sm text-amber-500">Lengkapi dulu: {unfilled.join(", ")}</p>}
          {selected && (
            <Button variant="outline" disabled={!ready} onClick={() => run(async () => {
              await post(`/admin/email-templates/${selected.id}`, { subject, body_text: message }, "PUT");
              setTemplates((list) => list.map((t) => (t.id === selected.id ? { ...t, subject, body_text: message } : t)));
            }, "Template disimpan")}>Simpan ke template</Button>
          )}

          <div className="flex gap-2">
            <Input type="email" aria-label="Email tes" placeholder="Email untuk tes" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} />
            <Button variant="outline" disabled={!ready || !testEmail} onClick={() => run(() => post("/admin/broadcasts/test", { subject, message, test_email: testEmail }), "Email tes dikirim")}>Kirim tes</Button>
          </div>

          <label className="block text-sm">
            Penerima{" "}
            <select className="ml-2 rounded-md border bg-background p-2" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="">Semua user terverifikasi</option>
              <option value="id">Bahasa Indonesia</option>
              <option value="en">Bahasa Inggris</option>
            </select>
            <span className="ml-2 text-muted-foreground">{recipients === null ? "memuat..." : `${total} dari ${recipients.length} dipilih`}</span>
          </label>

          <div className="rounded-md border p-3 space-y-2">
            <div className="flex flex-wrap gap-2">
              <Input className="flex-1" aria-label="Cari penerima" placeholder="Cari nama atau email" value={search} onChange={(e) => setSearch(e.target.value)} />
              <Button variant="outline" disabled={busy} onClick={() => setChecked(shown.map((u) => u.id), true)}>Centang {q ? "hasil" : "semua"}</Button>
              <Button variant="outline" disabled={busy} onClick={() => setChecked(shown.map((u) => u.id), false)}>Kosongkan {q ? "hasil" : "semua"}</Button>
            </div>
            <div className="max-h-64 overflow-y-auto text-sm">
              {shown.map((u) => (
                <label key={u.id} className="flex items-center gap-2 py-1 cursor-pointer">
                  <input type="checkbox" disabled={busy} checked={!skipped.has(u.id)} onChange={(e) => setChecked([u.id], e.target.checked)} />
                  <span>{u.name || "(tanpa nama)"}</span>
                  <span className="text-muted-foreground">{u.email}</span>
                </label>
              ))}
              {recipients !== null && shown.length === 0 && <p className="text-muted-foreground">Tidak ada yang cocok.</p>}
            </div>
          </div>

          <Button disabled={!ready || !total || Boolean(unfilled)} onClick={() => {
            if (!confirming) return setConfirming(true);
            run(() => post("/admin/broadcasts", { subject, message, language, user_ids: userIds }), "Broadcast dimulai");
          }}>
            {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {confirming ? `Klik lagi untuk mengirim ke ${total} orang` : "Kirim broadcast"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Riwayat</CardTitle>
          <Button variant="outline" onClick={loadHistory}>Muat ulang</Button>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {history.length === 0 && <p className="text-muted-foreground">Belum ada broadcast.</p>}
          {history.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-3 border-b pb-2">
              <div>
                <p className="font-medium">{b.subject}</p>
                <p className="text-muted-foreground">{new Date(b.created_at).toLocaleString("id-ID")} · {b.sent}/{b.total} terkirim · {b.failed} gagal · {b.pending} antre</p>
              </div>
              {b.pending > 0 && (
                <Button variant="outline" disabled={busy} onClick={() => run(() => post(`/admin/broadcasts/${b.id}/resume`, {}), "Antrean dilanjutkan")}>Lanjutkan</Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
