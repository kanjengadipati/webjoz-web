"use client";

import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useMemo, useState, useEffect } from "react";
import { getTemplate, TEMPLATE_REGISTRY } from "@/lib/template-registry";
import { TEMPLATE_DEFAULT_DESIGN_TOKENS } from "@/lib/template-defaults";
import { MOCK_CONTENT } from "@/lib/mock-content";
import { request, ApiError } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import type { DesignToken } from "@/components/templates/types";

import { scoreDesignToken, scoreColorClass } from "@/lib/design-token-score";
import { useConfirm } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast-provider";

export default function TemplatePreviewPage() {
  const confirm = useConfirm();
  const { pushToast } = useToast();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = params?.id as string;
  const seedId = searchParams?.get("seed_id");
  const tpl = getTemplate(id);
  const authToken = useAuthToken();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!seedId || !authToken) return;
    if (!(await confirm({ title: "Hapus design token seed ini?" }))) return;
    setDeleting(true);
    try {
      await request(`/ai/templates/${seedId}`, { method: "DELETE" }, authToken);
      localStorage.removeItem("preview_seed_dt");
      router.push("/dashboard/admin/templates");
    } catch (e) {
      if (e instanceof ApiError && e.statusCode === 403) {
        pushToast("Hanya superadmin yang bisa menghapus design token.", "error");
      } else {
        pushToast("Gagal menghapus", "error");
      }
      setDeleting(false);
    }
  };

  const dtParam = searchParams?.get("dt");
  const [ready, setReady] = useState(false);
  const [seedDt, setSeedDt] = useState<DesignToken | null>(null);

  useEffect(() => {
    if (dtParam) {
      try { setSeedDt(JSON.parse(atob(dtParam))); setReady(true); return; } catch {}
    }
    const raw = localStorage.getItem("preview_seed_dt");
    if (raw) {
      try { setSeedDt(JSON.parse(raw)); } catch {}
    }
    setReady(true);
  }, [dtParam]);

  const dt = useMemo(() => {
    if (seedDt) return seedDt;
    return (TEMPLATE_DEFAULT_DESIGN_TOKENS[id as keyof typeof TEMPLATE_DEFAULT_DESIGN_TOKENS] ?? null) as DesignToken | null;
  }, [id, seedDt]);

  if (!tpl) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white p-8">
        <h1 className="text-2xl font-bold">Template tidak ditemukan</h1>
        <p className="text-zinc-500 mt-2">ID: {id}</p>
        <a href="/dashboard/admin/templates" className="text-blue-400 underline text-sm mt-4 inline-block">Kembali ke gallery</a>
        <div className="mt-4 space-y-1">
          <p className="text-sm text-zinc-500">Template yang tersedia:</p>
          {TEMPLATE_REGISTRY.map((t) => (
            <a key={t.id} href={`/template-gallery/preview/${t.id}`} className="block text-sm text-zinc-400 hover:text-white">{t.id} — {t.name}</a>
          ))}
        </div>
      </main>
    );
  }

  const Comp = tpl.component;
  const dtInfo = seedDt ?? TEMPLATE_DEFAULT_DESIGN_TOKENS[id as keyof typeof TEMPLATE_DEFAULT_DESIGN_TOKENS];

  if (!ready) {
    return <main className="min-h-screen bg-zinc-950" />;
  }

  return (
    <main className="min-h-screen bg-zinc-950">
      <div className="sticky top-0 z-50 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-2 flex items-center gap-4 overflow-x-auto">
        <a href="/dashboard/admin/templates" className="text-xs text-zinc-500 hover:text-white shrink-0">&larr; Gallery</a>
        <span className="text-xs font-mono text-zinc-600 shrink-0">|</span>
        <span className="text-sm font-bold shrink-0">{tpl.name}</span>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 shrink-0">{tpl.id}</span>
        <span className="text-xs text-zinc-500 shrink-0">{tpl.category}</span>
        {(() => {
          const s = scoreDesignToken(dt);
          const c = s.total >= 80 ? "text-green-400" : s.total >= 60 ? "text-yellow-400" : s.total >= 40 ? "text-orange-400" : "text-red-400";
          return <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${c}`} style={{background:"rgba(255,255,255,0.05)"}}>{s.total}</span>;
        })()}
        {seedId && <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 shrink-0">seed #{seedId}</span>}
        {seedId && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="shrink-0 px-3 py-1 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors disabled:opacity-40"
          >
            {deleting ? "..." : "Hapus"}
          </button>
        )}
        <div className="flex-1" />
      </div>

      <Comp
        content={MOCK_CONTENT as any}
        design_token={dt}
        isEditorMode={false}
        onSubmitLead={async () => {}}
        leadSubmitting={false}
        leadSuccess={false}
        leadError={null}
        activeSection={undefined}
        onSelectSection={() => {}}
        onRegenSection={() => {}}
        arrivedSections={undefined}
      />

      {dtInfo && (
        <div className="max-w-5xl mx-auto p-6 border-t border-zinc-800 mt-8 space-y-4">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Design Token</h2>
          {(() => {
            const s = scoreDesignToken(dt);
            return (
              <div className="flex items-center gap-3 mb-2">
                <span className={`text-lg font-bold font-mono ${s.total >= 80 ? "text-green-400" : s.total >= 60 ? "text-yellow-400" : s.total >= 40 ? "text-orange-400" : "text-red-400"}`}>{s.total}</span>
                <div className="flex gap-3 text-[11px] text-zinc-500">
                  {s.parts.map((p) => {
                    const pc = p.score >= p.max * 0.8 ? "text-green-400" : p.score >= p.max * 0.5 ? "text-yellow-400" : "text-red-400";
                    return <span key={p.label} title={p.label}>{p.label}: <span className={`font-mono ${pc}`}>{p.score}/{p.max}</span></span>;
                  })}
                </div>
              </div>
            );
          })()}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-zinc-500">Palette</h3>
              <div className="space-y-1.5">
                {(dtInfo as any).palette && Object.entries((dtInfo as any).palette).map(([key, val]) => (
                  <div key={key} className="flex items-center gap-2 text-xs">
                    <span className="w-5 h-5 rounded border border-white/10 shrink-0" style={{ background: val as string }} />
                    <span className="text-zinc-500 w-20">{key}</span>
                    <span className="text-zinc-300 font-mono">{val as string}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-zinc-500">Typography</h3>
              <div className="space-y-1 text-xs">
                <p className="text-zinc-500">Heading: <span className="text-zinc-300" style={{ fontFamily: (dtInfo as any).typography?.heading_font }}>{(dtInfo as any).typography?.heading_font}</span></p>
                <p className="text-zinc-500">Body: <span className="text-zinc-300" style={{ fontFamily: (dtInfo as any).typography?.body_font }}>{(dtInfo as any).typography?.body_font}</span></p>
                <p className="text-zinc-500">Weight: <span className="text-zinc-300">{(dtInfo as any).typography?.heading_weight}</span></p>
                <p className="text-zinc-500">Hero size: <span className="text-zinc-300">{(dtInfo as any).typography?.heading_size_hero}</span></p>
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-zinc-500">Layout</h3>
              <div className="space-y-1 text-xs">
                {(dtInfo as any).layout && Object.entries((dtInfo as any).layout).map(([key, val]) => (
                  <p key={key} className="text-zinc-500">{key}: <span className="text-zinc-300">{Array.isArray(val) ? (val as any[]).join(", ") : String(val)}</span></p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
