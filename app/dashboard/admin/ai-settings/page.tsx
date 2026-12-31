"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useAuthToken } from "@/lib/auth-store";
import { request } from "@/lib/api/client";
import { usePermissions } from "@/hooks/use-permissions";
import {
  Cpu, Loader2, CheckCircle2, XCircle, Clock, RefreshCw,
  KeyRound, Server, Zap, Gauge, Settings2, Plus, Trash2,
  Eye, EyeOff, Save, AlertTriangle,
} from "lucide-react";
import { Card, CardContent, Button, Switch, Dialog, CustomSelect, Input, Label, type CustomSelectOption, Progress } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AiProviderStatus {
  tier: string;
  purpose?: string;
  kind: string;
  provider: string;
  base_url: string;
  model: string;
  api_key_configured: boolean;
  requires_key: boolean;
  status: "ok" | "error" | "not_configured" | "skipped";
  http_status?: number;
  latency_ms?: number;
  error?: string;
  account_email?: string;
  daily_requests_limit?: number;
  daily_tokens_limit?: number;
  tier_policy?: string;
}

interface AiStatusReport {
  enabled: boolean;
  primary_provider: string;
  primary_model: string;
  primary_base_url: string;
  tpm_quota: number;
  providers: AiProviderStatus[];
  generated_at: string;
}

interface TokenModelSum {
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  requests: number;
  generate_count: number;
}

interface RateLimitInfo {
  source?: string;
  window?: string;
  limit_requests?: number;
  remaining_requests?: number;
  reset_requests?: string;
  limit_tokens?: number;
  remaining_tokens?: number;
  reset_tokens?: string;
  quota_metric?: string;
  quota_id?: string;
  quota_value?: string;
  retry_after_seconds?: number;
  captured_at?: string;
}

interface TokenSlotSum {
  slot: string;
  provider: string;
  base_url: string;
  model: string;
  key_hint: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  requests: number;
  generate_count: number;
  rate_limit?: RateLimitInfo | null;
}

interface TokenTotals {
  tokens_total: number;
  ai_requests_total: number;
  generate_count: number;
}

interface TokenCapacity {
  tpm_quota: number;
  avg_tokens_per_web: number;
  webs_per_minute: number;
  webs_per_hour: number;
  webs_per_day_approx: number;
  note: string;
}

interface TokenUsageResponse {
  totals: TokenTotals;
  by_model: TokenModelSum[] | null;
  by_slot: TokenSlotSum[] | null;
  capacity?: TokenCapacity;
}

interface AIRuntimeConfig {
  id: number;
  tier: string;
  provider: string;
  model: string;
  base_url: string;
  api_key_hint: string;
  account_email: string;
  is_enabled: boolean;
  daily_requests_limit: number;
  created_at: string;
  updated_at: string;
}

// ─── Utilities ─────────────────────────────────────────────────────────────────

function formatNumber(value?: number, locale?: string) {
  return (value ?? 0).toLocaleString(locale === "en" ? "en-US" : "id-ID");
}

function slotKeyOf(provider: string, baseUrl: string, model: string) {
  return `${(provider || "").toLowerCase()}|${(baseUrl || "").replace(/\/+$/, "")}|${model || ""}`;
}

type RateTone = "green" | "yellow" | "red" | "default";

function rateLimitTone(rl: RateLimitInfo | null): RateTone {
  if (!rl) return "default";
  let limit = rl.limit_tokens;
  let remaining = rl.remaining_tokens;
  if (limit == null || remaining == null) {
    limit = rl.limit_requests;
    remaining = rl.remaining_requests;
  }
  if (limit == null || remaining == null || limit <= 0) return "default";
  if (remaining <= 0) return "red";
  return remaining / limit > 0.5 ? "green" : "yellow";
}

const rateToneClass: Record<RateTone, string> = {
  green: "text-green-500",
  yellow: "text-amber-500",
  red: "text-red-500",
  default: "text-muted-foreground",
};

const rateBarClass: Record<RateTone, string> = {
  green: "bg-green-500",
  yellow: "bg-amber-500",
  red: "bg-red-500",
  default: "bg-primary/70",
};

function rateLimitUsedPct(rl: RateLimitInfo | null): number | null {
  if (!rl) return null;
  let limit = rl.limit_tokens;
  let remaining = rl.remaining_tokens;
  if (limit == null || remaining == null) {
    limit = rl.limit_requests;
    remaining = rl.remaining_requests;
  }
  if (limit == null || remaining == null || limit <= 0) return null;
  return Math.min(100, Math.max(0, Math.round(((limit - remaining) / limit) * 100)));
}

function todayUsagePath() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return `/ai/admin/metrics/ai-generation/token-usage?date_from=${encodeURIComponent(start.toISOString())}&date_to=${encodeURIComponent(end.toISOString())}`;
}

function formatTime(date: Date) {
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const statusTone: Record<string, { text: string; bg: string; border: string; dot: string }> = {
  ok: { text: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/25", dot: "bg-green-500" },
  error: { text: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/25", dot: "bg-red-500" },
  not_configured: { text: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/25", dot: "bg-amber-500" },
  skipped: { text: "text-muted-foreground", bg: "bg-muted/30", border: "border-border/40", dot: "bg-muted-foreground/40" },
};

const statusLabelKey: Record<string, string> = {
  ok: "dashboard.adminAiStatus.statusOk",
  error: "dashboard.adminAiStatus.statusError",
  not_configured: "dashboard.adminAiStatus.statusNotConfigured",
  skipped: "dashboard.adminAiStatus.statusSkipped",
};

// ─── Tier options ─────────────────────────────────────────────────────────────

const CUSTOM_TIER_VALUE = "__custom__";

const PROVIDER_OPTIONS: CustomSelectOption[] = [
  { value: "gemini", label: "gemini" },
  { value: "openai", label: "openai (Groq/OpenRouter)" },
  { value: "anthropic", label: "anthropic" },
  { value: "ollama", label: "ollama" },
  { value: "mock", label: "mock" },
];

// Provider "openai" berarti OpenAI-compatible: Groq, OpenRouter, atau OpenAI
// asli. Tanpa base_url backend default ke api.openai.com — key Groq (gsk_...)
// ditolak 401 di sana. Preset ini mengisi base_url + model default yang benar;
// yang pertama (Groq) dipakai otomatis saat provider openai dipilih.
const OPENAI_ENDPOINT_PRESETS = [
  { label: "Groq", baseURL: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b" },
  { label: "OpenRouter", baseURL: "https://openrouter.ai/api/v1", model: "openrouter/free" },
  { label: "OpenAI", baseURL: "https://api.openai.com/v1", model: "gpt-4o-mini" },
] as const;

const OPENAI_PRESET_URLS: string[] = OPENAI_ENDPOINT_PRESETS.map((p) => p.baseURL);
const OPENAI_PRESET_MODELS: string[] = OPENAI_ENDPOINT_PRESETS.map((p) => p.model);

// tierRank groups tier names so the dropdown lists primary first, then the
// fallback chain, then each router level in numeric order.
function tierRank(tier: string): [number, number, string] {
  if (tier === "primary") return [0, 0, tier];
  const match = /^(fallback|router-low|router-medium|router-high)\.(\d+)$/.exec(tier);
  if (match) {
    const order: Record<string, number> = { fallback: 1, "router-low": 2, "router-medium": 3, "router-high": 4 };
    return [order[match[1]] ?? 9, parseInt(match[2], 10), tier];
  }
  return [9, 0, tier];
}

function compareTier(a: string, b: string): number {
  const [ga, na, ta] = tierRank(a);
  const [gb, nb, tb] = tierRank(b);
  if (ga !== gb) return ga - gb;
  if (na !== nb) return na - nb;
  return ta.localeCompare(tb);
}

// ─── Empty form state ──────────────────────────────────────────────────────────

function emptyForm() {
  return {
    tier: "",
    provider: "",
    model: "",
    base_url: "",
    api_key: "",
    account_email: "",
    is_enabled: true,
    daily_requests_limit: 0,
  };
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function AdminAiSettingsPage() {
  const token = useAuthToken();
  const { role } = usePermissions();
  const { t, locale } = useI18n();

  // Tab state
  const [activeTab, setActiveTab] = useState<"status" | "config">("status");

  // Status tab state
  const [report, setReport] = useState<AiStatusReport | null>(null);
  const [usage, setUsage] = useState<TokenUsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  // Config tab state
  const [configs, setConfigs] = useState<AIRuntimeConfig[]>([]);
  const [configLoading, setConfigLoading] = useState(false);
  const [configError, setConfigError] = useState("");
  const [editingTier, setEditingTier] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm());
  const [showKey, setShowKey] = useState(false);
  const [apiKeyHint, setApiKeyHint] = useState("");
  const [revealedKey, setRevealedKey] = useState("");
  const [revealing, setRevealing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ status: string; latency_ms?: number; error?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteConfirmTier, setDeleteConfirmTier] = useState<string | null>(null);
  const [saveError, setSaveError] = useState("");
  const [showOnlyIssues, setShowOnlyIssues] = useState(false);
  const [customTier, setCustomTier] = useState(false);

  const isSuperAdmin = role === "superadmin";

  // ── Status fetch ─────────────────────────────────────────────────────────────

  const fetchStatus = useCallback(async (silent = false) => {
    if (!token || !isSuperAdmin) return;
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setStatusError("");
      const [statusRes, usageRes] = await Promise.all([
        request<AiStatusReport>("/admin/ai/status", {}, token),
        request<TokenUsageResponse>(todayUsagePath(), {}, token).catch(() => null),
      ]);
      setReport(statusRes.data);
      setUsage(usageRes?.data ?? null);
      setLastChecked(new Date());
    } catch (err: unknown) {
      setStatusError((err as { message?: string })?.message || t("dashboard.adminAiStatus.loadFailed"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, isSuperAdmin, t]);

  useEffect(() => {
    if (activeTab === "status") {
      fetchStatus();
      const interval = setInterval(() => {
        if (document.visibilityState === "visible") fetchStatus(true);
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [fetchStatus, activeTab]);

  // ── Config fetch ─────────────────────────────────────────────────────────────

  const fetchConfigs = useCallback(async () => {
    if (!token || !isSuperAdmin) return;
    setConfigLoading(true);
    setConfigError("");
    try {
      const res = await request<AIRuntimeConfig[]>("/admin/ai/settings", {}, token);
      const list = Array.isArray(res.data) ? res.data : ((res.data as unknown as { data?: AIRuntimeConfig[] })?.data ?? []);
      setConfigs(list);
    } catch (err: unknown) {
      setConfigError((err as { message?: string })?.message || "Failed to load configs");
    } finally {
      setConfigLoading(false);
    }
  }, [token, isSuperAdmin]);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  // ── Memoized usage maps ───────────────────────────────────────────────────────

  const usageByModel = useMemo(() => {
    const map = new Map<string, TokenModelSum>();
    for (const u of usage?.by_model ?? []) map.set(u.model, u);
    return map;
  }, [usage]);

  const usageBySlot = useMemo(() => {
    const map = new Map<string, TokenSlotSum>();
    for (const s of usage?.by_slot ?? []) {
      const key = slotKeyOf(s.provider, s.base_url, s.model);
      const existing = map.get(key);
      if (existing) {
        map.set(key, {
          ...existing,
          prompt_tokens: existing.prompt_tokens + s.prompt_tokens,
          completion_tokens: existing.completion_tokens + s.completion_tokens,
          total_tokens: existing.total_tokens + s.total_tokens,
          requests: existing.requests + s.requests,
          generate_count: existing.generate_count + s.generate_count,
          rate_limit: existing.rate_limit ?? s.rate_limit,
        });
      } else {
        map.set(key, { ...s });
      }
    }
    return map;
  }, [usage]);

  // Tier choices for the add-override dialog. Derived from the effective
  // runtime config (status report), existing DB overrides, plus a baseline set
  // of slots so a fresh install can still pick common tiers.
  const tierOptions = useMemo(() => {
    const set = new Set<string>(["primary"]);
    for (const p of report?.providers ?? []) {
      if (p.tier) set.add(p.tier);
    }
    for (const c of configs) set.add(c.tier);
    for (let i = 1; i <= 3; i++) set.add(`fallback.${i}`);
    for (let i = 1; i <= 8; i++) {
      set.add(`router-low.${i}`);
      set.add(`router-medium.${i}`);
    }
    for (let i = 1; i <= 12; i++) set.add(`router-high.${i}`);
    return Array.from(set).sort(compareTier);
  }, [report, configs]);

  const tierSelectOptions = useMemo<CustomSelectOption[]>(() => {
    const withOverride = new Set(configs.map((c) => c.tier));
    return [
      ...tierOptions.map((tier) => ({
        value: tier,
        label: tier,
        badge: withOverride.has(tier) ? t("dashboard.adminAiStatus.formTierHasOverride") : undefined,
      })),
      { value: CUSTOM_TIER_VALUE, label: t("dashboard.adminAiStatus.formTierCustom") },
    ];
  }, [tierOptions, configs, t]);

  // ── Config handlers ───────────────────────────────────────────────────────────

  function startEdit(cfg?: AIRuntimeConfig) {
    if (cfg) {
      setFormData({
        tier: cfg.tier,
        provider: cfg.provider,
        model: cfg.model,
        base_url: cfg.base_url,
        api_key: "",
        account_email: cfg.account_email || "",
        is_enabled: cfg.is_enabled,
        daily_requests_limit: cfg.daily_requests_limit,
      });
      setEditingTier(cfg.tier);
      setApiKeyHint(cfg.api_key_hint || "");
      setCustomTier(false);
    } else {
      setFormData(emptyForm());
      setEditingTier("__new__");
      setApiKeyHint("");
      setCustomTier(false);
    }
    setShowKey(false);
    setSaveError("");
  }

  function editProviderFromStatus(p: AiProviderStatus) {
    const existing = configs.find((c) => c.tier === p.tier);
    if (existing) {
      startEdit(existing);
    } else {
      setFormData({
        tier: p.tier,
        provider: p.provider,
        model: p.model,
        base_url: p.base_url || "",
        api_key: "",
        account_email: "",
        is_enabled: true,
        daily_requests_limit: p.daily_requests_limit || 0,
      });
      setEditingTier(p.tier);
      setShowKey(false);
      setSaveError("");
      setCustomTier(false);
    }
  }

  // Saat provider diganti ke "openai", isi otomatis endpoint Groq + model
  // default (kasus prod: base_url kosong → backend default api.openai.com →
  // key gsk_ ditolak 401). Nilai yang sudah diketik manual tidak ditimpa,
  // kecuali masih berupa URL/model preset lain. Sebaliknya, pindah KELUAR dari
  // openai membersihkan URL preset supaya tidak nyangkut di provider lain.
  function handleProviderChange(value: string) {
    setFormData((f) => {
      const next = { ...f, provider: value };
      if (value === "openai") {
        const groq = OPENAI_ENDPOINT_PRESETS[0];
        if (!f.base_url || OPENAI_PRESET_URLS.includes(f.base_url)) next.base_url = groq.baseURL;
        if (!f.model || OPENAI_PRESET_MODELS.includes(f.model)) next.model = groq.model;
      } else if (OPENAI_PRESET_URLS.includes(f.base_url)) {
        next.base_url = "";
        if (OPENAI_PRESET_MODELS.includes(f.model)) next.model = "";
      }
      return next;
    });
  }

  function applyEndpointPreset(preset: (typeof OPENAI_ENDPOINT_PRESETS)[number]) {
    setFormData((f) => ({
      ...f,
      base_url: preset.baseURL,
      model: !f.model || OPENAI_PRESET_MODELS.includes(f.model) ? preset.model : f.model,
    }));
  }

  function cancelEdit() {
    setEditingTier(null);
    setFormData(emptyForm());
    setCustomTier(false);
    setApiKeyHint("");
    setRevealedKey("");
    setTestResult(null);
    setSaveError("");
  }

  async function testConnection() {
    if (!token) return;
    setTesting(true);
    setTestResult(null);
    try {
      let apiKey = formData.api_key;
      // If editing existing config and no new key typed, reveal the existing key
      if (!apiKey && editingTier && editingTier !== "__new__") {
        try {
          const revealRes = await request<{ tier: string; api_key: string }>(
            `/admin/ai/settings/${encodeURIComponent(editingTier)}/reveal-key`,
            { method: "POST" },
            token,
          );
          apiKey = revealRes.data.api_key;
        } catch {
          // fall through, test with empty key
        }
      }
      const res = await request<{ status: string; latency_ms?: number; http_status?: number; error?: string }>(
        "/admin/ai/settings/test-connection",
        {
          method: "POST",
          body: JSON.stringify({
            provider: formData.provider,
            model: formData.model,
            base_url: formData.base_url,
            api_key: apiKey,
          }),
          headers: { "Content-Type": "application/json" },
        },
        token,
      );
      setTestResult(res.data);
    } catch (err: unknown) {
      setTestResult({ status: "error", error: (err as { message?: string })?.message || "Test failed" });
    } finally {
      setTesting(false);
    }
  }

  async function revealKey() {
    if (!token || !editingTier || editingTier === "__new__") return;
    setRevealing(true);
    try {
      const res = await request<{ tier: string; api_key: string }>(
        `/admin/ai/settings/${encodeURIComponent(editingTier)}/reveal-key`,
        { method: "POST" },
        token,
      );
      setRevealedKey(res.data.api_key);
      // Auto-hide after 10 seconds
      setTimeout(() => setRevealedKey(""), 10000);
    } catch (err: unknown) {
      setSaveError((err as { message?: string })?.message || "Failed to reveal key");
    } finally {
      setRevealing(false);
    }
  }

  async function saveConfig() {
    if (!token) return;
    const tier = formData.tier.trim();
    if (!tier) {
      setSaveError(t("dashboard.adminAiStatus.formTierRequired"));
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      await request("/admin/ai/settings", {
        method: "PUT",
        body: JSON.stringify({
          ...formData,
          tier,
          account_email: formData.account_email || "",
        }),
        headers: { "Content-Type": "application/json" },
      }, token);
      await fetchConfigs();
      cancelEdit();
    } catch (err: unknown) {
      setSaveError((err as { message?: string })?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function deleteConfig(tier: string) {
    if (!token) return;
    setDeleting(tier);
    try {
      await request(`/admin/ai/settings/${encodeURIComponent(tier)}`, { method: "DELETE" }, token);
      await fetchConfigs();
    } catch {
      // silent — re-fetch anyway
    } finally {
      setDeleting(null);
    }
  }

  // ── Access guard ──────────────────────────────────────────────────────────────

  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-80 text-muted-foreground gap-4">
        <Cpu className="size-12 opacity-40" />
        <p className="text-sm">{t("dashboard.adminAiStatus.noAccess")}</p>
      </div>
    );
  }

  const allOk = report ? report.providers.length > 0 && report.providers.every((p) => p.status === "ok") : false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-3">
            <Cpu className="size-5 text-primary" />
            {t("dashboard.adminAiStatus.pageTitle")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("dashboard.adminAiStatus.pageSubtitle")}
          </p>
        </div>
        {activeTab === "status" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchStatus(true)}
            disabled={refreshing}
            className="gap-2 shrink-0"
          >
            <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {t("dashboard.adminAiStatus.refresh")}
          </Button>
        )}
        {isSuperAdmin && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => startEdit()}
            className="gap-2 shrink-0"
          >
            <Plus className="size-3.5" />
            {t("dashboard.adminAiStatus.addOverride")}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg bg-muted/40 border border-border/40 w-fit">
        {(["status", "config"] as const).map((tab) => (
          <Button
            key={tab}
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab(tab)}
            className={`px-4 text-sm font-medium ${
              activeTab === tab
                ? "bg-background shadow-sm text-foreground border border-border/40"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === "status" ? (
              <span className="flex items-center gap-1.5"><Server className="size-3.5" />{t("dashboard.adminAiStatus.tabStatus")}</span>
            ) : (
              <span className="flex items-center gap-1.5"><Settings2 className="size-3.5" />{t("dashboard.adminAiStatus.tabConfig")}</span>
            )}
          </Button>
        ))}
      </div>

      {/* ── STATUS TAB ──────────────────────────────────────────────────────────── */}
      {activeTab === "status" && (
        <>
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="border-border/40 shadow-sm overflow-hidden">
                  <CardContent className="p-6 pt-6">
                    <div className="flex items-center justify-between animate-pulse">
                      <div className="space-y-2.5 flex-1">
                        <div className="h-3 w-20 rounded bg-muted" />
                        <div className="h-5 w-16 rounded bg-muted" />
                        <div className="h-2.5 w-28 rounded bg-muted/60" />
                      </div>
                      <div className="size-8 rounded-lg bg-muted" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : statusError ? (
            <Card className="border-destructive/30 shadow-sm">
              <CardContent className="p-6 pt-6 flex items-center gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-500/10">
                  <Loader2 className="size-4 text-red-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-destructive">{t("dashboard.adminAiStatus.loadFailedTitle")}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{statusError}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fetchStatus()}>
                  {t("dashboard.adminAiStatus.retry")}
                </Button>
              </CardContent>
            </Card>
          ) : report ? (
            <>
              {/* Summary metric cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="border-border/40 shadow-sm">
                  <CardContent className="p-6 pt-6 space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.labelHealth")}</p>
                    <p className={`text-lg font-bold tracking-tight ${allOk ? "text-green-500" : "text-amber-500"}`}>
                      {report.providers.filter((p) => p.status === "ok").length}/{report.providers.length} {t("dashboard.adminAiStatus.healthy")}
                    </p>
                    {!report.enabled && <p className="text-[11px] text-muted-foreground">{t("dashboard.adminAiStatus.aiDisabled")}</p>}
                  </CardContent>
                </Card>
                <Card className="border-border/40 shadow-sm">
                  <CardContent className="p-6 pt-6 space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.labelProvider")}</p>
                    <p className="text-lg font-bold tracking-tight truncate">{report.primary_provider || "—"}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{report.primary_base_url || "—"}</p>
                  </CardContent>
                </Card>
                <Card className="border-border/40 shadow-sm">
                  <CardContent className="p-6 pt-6 space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.labelModel")}</p>
                    <p className="text-lg font-bold tracking-tight truncate">{report.primary_model || "—"}</p>
                  </CardContent>
                </Card>
                <Card className="border-border/40 shadow-sm">
                  <CardContent className="p-6 pt-6 space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.labelTpmQuota")}</p>
                    <p className="text-lg font-bold tracking-tight">{report.tpm_quota ? report.tpm_quota.toLocaleString("id-ID") : "—"}</p>
                    <p className="text-[11px] text-muted-foreground">{t("dashboard.adminAiStatus.tpmPerMinute")}</p>
                  </CardContent>
                </Card>
              </div>

              {/* Provider list */}
              <div>
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2 mb-3">
                  <Server className="size-4 text-muted-foreground" />
                  {t("dashboard.adminAiStatus.labelProviders")}
                  <span className="text-xs font-medium text-muted-foreground">({report.providers.length})</span>
                </h2>
                <div className="flex items-center gap-2 mb-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowOnlyIssues((v) => !v)}
                    className={"h-7 px-3 text-xs font-medium " + (showOnlyIssues ? "bg-destructive/10 border-destructive/30 text-destructive" : "bg-muted/40 text-muted-foreground")}
                  >
                    {showOnlyIssues ? t("dashboard.adminAiStatus.filterOnlyIssues") : t("dashboard.adminAiStatus.filterAllProviders")}
                  </Button>
                </div>
                {report.providers.length === 0 ? (
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-6 pt-6 text-sm text-muted-foreground">{t("dashboard.adminAiStatus.noProviders")}</CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-3 lg:grid-cols-2">
                    {report.providers.filter((p) => !showOnlyIssues || p.status !== "ok").map((p, i) => {
                      const tone = statusTone[p.status] ?? statusTone.skipped;
                      const slot = usageBySlot.get(slotKeyOf(p.provider, p.base_url, p.model));
                      const used = slot ?? (p.model ? usageByModel.get(p.model) : undefined);
                      const rl = slot?.rate_limit ?? null;
                      const hasDirectRateLimit = rl != null && (rl.limit_requests != null || rl.limit_tokens != null);
                      const backendDailyLimit = !hasDirectRateLimit && p.daily_requests_limit && p.daily_requests_limit > 0 ? p.daily_requests_limit : null;

                      let effectiveLimit: string | null = null;
                      let effectiveRemaining: string | null = null;
                      let effectiveWindow = "";
                      let quotaPct: number | null = null;
                      let rlTone: RateTone = "default";
                      let isFreeTier = false;

                      if (hasDirectRateLimit) {
                        rlTone = rateLimitTone(rl);
                        quotaPct = rateLimitUsedPct(rl);
                        effectiveWindow = rl.window === "day" ? t("dashboard.adminAiStatus.ratePerDay") : rl.window === "minute" ? t("dashboard.adminAiStatus.ratePerMinute") : "";
                        effectiveLimit = rl.limit_tokens != null ? `${formatNumber(rl.limit_tokens, locale)} ${t("dashboard.adminAiStatus.colTokens")}` : rl.limit_requests != null ? `${formatNumber(rl.limit_requests, locale)} ${t("dashboard.adminAiStatus.colRequests")}` : rl.quota_value || null;
                        effectiveRemaining = rl.remaining_tokens != null ? `${formatNumber(rl.remaining_tokens, locale)} ${t("dashboard.adminAiStatus.colTokens")}` : rl.remaining_requests != null ? `${formatNumber(rl.remaining_requests, locale)} ${t("dashboard.adminAiStatus.colRequests")}` : null;
                      } else if (backendDailyLimit) {
                        isFreeTier = p.tier_policy === "free_tier" || !p.tier_policy;
                        const requestsUsed = used?.requests ?? 0;
                        const limitReq = backendDailyLimit;
                        const remReq = Math.max(0, limitReq - requestsUsed);
                        quotaPct = Math.min(100, Math.max(0, Math.round((requestsUsed / limitReq) * 100)));
                        rlTone = remReq <= 0 ? "red" : remReq / limitReq > 0.5 ? "green" : "yellow";
                        effectiveWindow = t("dashboard.adminAiStatus.ratePerDay");
                        effectiveLimit = `${formatNumber(limitReq, locale)} ${t("dashboard.adminAiStatus.colRequests")}`;
                        effectiveRemaining = `${formatNumber(remReq, locale)} ${t("dashboard.adminAiStatus.colRequests")}`;
                      }

                      const rlColor = rateToneClass[rlTone];
                      const hasQuotaBar = quotaPct != null;
                      const barPct = hasQuotaBar ? ((used?.requests ?? 0) > 0 && quotaPct === 0 ? 1.5 : quotaPct) : 0;
                      const barColor = rateBarClass[rlTone];

                      const hasDbOverride = configs.some((c) => c.tier === p.tier);

                      return (
                        <Card key={`${p.tier}-${i}`} className={`border shadow-sm ${tone.border}`}>
                          <CardContent className="p-5 pt-5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`relative flex h-2 w-2 ${tone.dot}`} />
                                  <p className="text-sm font-bold text-foreground truncate">{p.provider || "—"}</p>
                                  <span className="px-1.5 py-0.5 rounded-md bg-background border border-border/50 text-[9.5px] font-semibold tracking-wider text-foreground/70">{p.tier}</span>
                                  {p.kind && p.kind.toLowerCase() !== (p.provider || "").toLowerCase() && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-muted/60 border border-border/40 text-[9.5px] font-semibold uppercase tracking-wider text-muted-foreground">{p.kind}</span>
                                  )}
                                  <span className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold uppercase tracking-wider ${tone.text} ${tone.bg}`}>
                                    {t(statusLabelKey[p.status] ?? "dashboard.adminAiStatus.statusSkipped")}
                                  </span>
                                  {hasDbOverride ? (
                                    <span className="px-1.5 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-[9.5px] font-semibold text-primary">
                                      {t("dashboard.adminAiStatus.dbOverride")}
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 rounded-md bg-muted/60 border border-border/40 text-[9.5px] font-semibold text-muted-foreground">
                                      {t("dashboard.adminAiStatus.envFallback")}
                                    </span>
                                  )}
                                </div>
                                {p.model && <p className="text-[11px] font-mono text-muted-foreground truncate">{p.model}</p>}
                                <p className="text-[10.5px] text-muted-foreground/70 font-mono truncate">{p.base_url || t("dashboard.adminAiStatus.defaultEndpoint")}</p>
                              </div>
                              <div className="shrink-0 flex items-center gap-2.5">
                                <div className="text-[11px] font-medium flex flex-col items-end gap-0.5">
                                  {p.requires_key ? (
                                    <span className={`inline-flex items-center gap-1 ${p.api_key_configured ? "text-green-500" : "text-amber-500"}`}>
                                      <KeyRound className="size-3.5" />
                                      {p.api_key_configured ? t("dashboard.adminAiStatus.keyConfigured") : t("dashboard.adminAiStatus.keyMissing")}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                                      <Zap className="size-3.5" />
                                      {t("dashboard.adminAiStatus.noKeyRequired")}
                                    </span>
                                  )}
                                  {p.account_email && (
                                    <span className="text-[10px] text-muted-foreground/70 font-mono truncate max-w-[140px]">{p.account_email}</span>
                                  )}
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => editProviderFromStatus(p)}
                                  className="h-7 px-2.5 text-xs gap-1.5"
                                  title={`Edit / override konfigurasi ${p.tier}`}
                                >
                                  <Settings2 className="size-3" />
                                  <span>Edit</span>
                                </Button>
                              </div>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-border/40 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                              <div className="flex items-center gap-3">
                                {p.status === "ok" ? (
                                  <span className="inline-flex items-center gap-1 text-green-500">
                                    <CheckCircle2 className="size-3.5" />
                                    {p.latency_ms != null ? `${p.latency_ms} ms` : "ok"}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-red-500">
                                    <XCircle className="size-3.5" />
                                    {p.error || "—"}
                                  </span>
                                )}
                              </div>
                              {p.http_status ? <span className="font-mono text-muted-foreground/70">HTTP {p.http_status}</span> : null}
                            </div>

                            {usage && (
                              <div className="mt-2.5 pt-2.5 border-t border-border/40">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    {t("dashboard.adminAiStatus.usageProviderLabel")}
                                  </span>
                                  {used ? (
                                    <span className="text-[11px] text-muted-foreground tabular-nums">
                                      <b className="text-foreground">{formatNumber(used.total_tokens, locale)}</b> {t("dashboard.adminAiStatus.colTokens")} ·{" "}
                                      <b className="text-foreground">{formatNumber(used.requests, locale)}</b> {t("dashboard.adminAiStatus.colRequests")}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-muted-foreground">{t("dashboard.adminAiStatus.notUsedToday")}</span>
                                  )}
                                </div>
                                {hasQuotaBar && (
                                  <div className="mt-1.5 flex items-center gap-2">
                                    <Progress
                                      aria-label={t("dashboard.adminAiStatus.colRequests")}
                                      value={barPct ?? 0}
                                      className="h-1.5! flex-1"
                                      indicatorClassName={barColor}
                                    />
                                    <span className={`shrink-0 text-[10px] font-semibold tabular-nums ${rlColor}`}>
                                      {quotaPct != null && quotaPct > 0 ? `${quotaPct}%` : (used?.requests ?? 0) > 0 ? "<1%" : "0%"}
                                    </span>
                                  </div>
                                )}
                                {(hasDirectRateLimit || isFreeTier) && (
                                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
                                    <Gauge className={`size-3 shrink-0 ${rlColor}`} />
                                    {effectiveLimit ? (
                                      <span>
                                        {t("dashboard.adminAiStatus.rateLimitLabel")}:{" "}
                                        <b className="text-foreground/80">{effectiveLimit}</b>
                                        {effectiveWindow ? <span className="text-muted-foreground/70"> {effectiveWindow}</span> : null}
                                        {isFreeTier && (
                                          <span className="ml-1 px-1.5 py-0.5 rounded bg-muted/70 text-[9px] font-semibold text-muted-foreground">
                                            {t("dashboard.adminAiStatus.freeTierLabel")}
                                          </span>
                                        )}
                                      </span>
                                    ) : (
                                      <span>{t("dashboard.adminAiStatus.rateLimitLabel")}: {t("dashboard.adminAiStatus.rateLimitUnknown")}</span>
                                    )}
                                    {effectiveRemaining && (
                                      <span>
                                        · {t("dashboard.adminAiStatus.rateLimitRemaining")}:{" "}
                                        <b className={rlTone === "default" ? "text-foreground/80" : rlColor}>{effectiveRemaining}</b>
                                      </span>
                                    )}
                                    {rl?.source === "error_429" && (
                                      <span className="rounded bg-amber-500/15 px-1 py-0.5 font-semibold text-amber-600 dark:text-amber-400" title={rl?.captured_at ? "Rate-limited at " + new Date(rl.captured_at).toLocaleTimeString() : "Rate limited"}>
                                        429
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>

              {usage && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mt-4">
                    <Card className="border-border/40 shadow-sm">
                      <CardContent className="p-4 pt-4 space-y-0.5">
                        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.usageTotalTokens")}</p>
                        <p className="text-base font-bold tabular-nums">{formatNumber(usage.totals.tokens_total, locale)}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border/40 shadow-sm">
                      <CardContent className="p-4 pt-4 space-y-0.5">
                        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.usageTotalRequests")}</p>
                        <p className="text-base font-bold tabular-nums">{formatNumber(usage.totals.ai_requests_total, locale)}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border/40 shadow-sm">
                      <CardContent className="p-4 pt-4 space-y-0.5">
                        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.usageTotalGenerates")}</p>
                        <p className="text-base font-bold tabular-nums">{formatNumber(usage.totals.generate_count, locale)}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border/40 shadow-sm">
                      <CardContent className="p-4 pt-4 space-y-0.5">
                        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.usageAvgPerGenerate")}</p>
                        <p className="text-base font-bold tabular-nums">
                          {usage.totals.generate_count > 0 ? formatNumber(Math.round(usage.totals.tokens_total / usage.totals.generate_count), locale) : "—"}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                  {usage.capacity && (
                    <Card className="border-border/40 shadow-sm mt-3">
                      <CardContent className="p-5 pt-5">
                        <p className="text-xs font-semibold text-foreground mb-2">{t("dashboard.adminAiStatus.capacityTitle")}</p>
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
                          <span>{t("dashboard.adminAiStatus.capacityTpm")}: <b className="text-foreground">{formatNumber(usage.capacity.tpm_quota, locale)}</b></span>
                          <span>{t("dashboard.adminAiStatus.capacityAvgTokens")}: <b className="text-foreground">{formatNumber(Math.round(usage.capacity.avg_tokens_per_web), locale)}</b></span>
                          <span>{t("dashboard.adminAiStatus.capacityWebsMin")}: <b className="text-foreground">{usage.capacity.webs_per_minute.toFixed(2)}</b></span>
                          <span>{t("dashboard.adminAiStatus.capacityWebsHour")}: <b className="text-foreground">{usage.capacity.webs_per_hour.toFixed(1)}</b></span>
                          <span>{t("dashboard.adminAiStatus.capacityWebsDay")}: <b className="text-foreground">{usage.capacity.webs_per_day_approx.toFixed(0)}</b></span>
                        </div>
                        {usage.capacity.note && <p className="text-[11px] text-muted-foreground/80 mt-2">{usage.capacity.note}</p>}
                      </CardContent>
                    </Card>
                  )}
                </>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between border-t border-border/30 pt-4">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock className="size-3" />
                  {lastChecked ? (
                    <>{t("dashboard.adminAiStatus.lastCheckedAt")} <span className="font-semibold text-foreground/70">{formatTime(lastChecked)}</span></>
                  ) : (
                    t("dashboard.adminAiStatus.neverChecked")
                  )}
                </div>
                {report.providers.length > 0 && (
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <span className={`inline-block size-1.5 rounded-full ${allOk ? "bg-green-500" : "bg-yellow-500"}`} />
                    {allOk ? t("dashboard.adminAiStatus.allProvidersOk") : t("dashboard.adminAiStatus.someIssues")}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </>
      )}

      {/* ── CONFIG TAB ──────────────────────────────────────────────────────────── */}
      {activeTab === "config" && (
        <div className="space-y-4">
          {/* Info banner */}
          <Card className="border-amber-500/20 bg-amber-500/5 shadow-sm">
            <CardContent className="p-4 pt-4 flex gap-3 items-start">
              <AlertTriangle className="size-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs text-muted-foreground leading-relaxed">
                <b className="text-foreground">{t("dashboard.adminAiStatus.pola1NoticeTitle")}:</b> {t("dashboard.adminAiStatus.pola1NoticeDesc")}
              </div>
            </CardContent>
          </Card>

          {/* Delete confirmation */}
          {deleteConfirmTier && (
            <Card className="border-destructive/30 bg-destructive/5 shadow-sm">
              <CardContent className="p-4 pt-4 flex items-center justify-between gap-3">
                <p className="text-sm text-destructive">{t("dashboard.adminAiStatus.deleteConfirm")}</p>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      deleteConfig(deleteConfirmTier);
                      setDeleteConfirmTier(null);
                    }}
                    disabled={deleting === deleteConfirmTier}
                    className="h-7 px-2.5 text-xs gap-1.5"
                  >
                    {deleting === deleteConfirmTier ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                    {t("dashboard.adminAiStatus.delete")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleteConfirmTier(null)}
                    disabled={deleting === deleteConfirmTier}
                    className="h-7 px-2.5 text-xs"
                  >
                    {t("dashboard.adminAiStatus.cancel")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Config list */}
          {configLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-muted/30 animate-pulse" />
              ))}
            </div>
          ) : configError ? (
            <Card className="border-destructive/30">
              <CardContent className="p-4 pt-4 text-sm text-destructive flex items-center gap-2">
                <XCircle className="size-4" /> {configError}
              </CardContent>
            </Card>
          ) : configs.length === 0 ? (
            <Card className="border-border/40 border-dashed">
              <CardContent className="p-8 pt-8 flex flex-col items-center gap-3 text-muted-foreground text-center">
                <Settings2 className="size-8 opacity-30" />
                <p className="text-sm font-medium text-foreground">{t("dashboard.adminAiStatus.noConfigsTitle")}</p>
                <p className="text-xs max-w-md">{t("dashboard.adminAiStatus.noConfigsDesc")}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {configs.map((cfg) => (
                <Card key={cfg.tier} className={`border shadow-sm ${cfg.is_enabled ? "border-border/40" : "border-border/20 opacity-60"}`}>
                  <CardContent className="p-4 pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-[auto_1fr_1fr_1fr] gap-x-6 gap-y-1 items-center">
                        <div className="flex items-center gap-2">
                          <span className={`inline-block size-2 rounded-full ${cfg.is_enabled ? "bg-green-500" : "bg-muted-foreground/40"}`} />
                          <code className="text-xs font-mono font-semibold text-foreground">{cfg.tier}</code>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.tableProvider")} / {t("dashboard.adminAiStatus.tableModel")}</p>
                          <p className="text-xs font-medium text-foreground">{cfg.provider} · <span className="font-mono">{cfg.model}</span></p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.tableApiKey")}</p>
                          <p className="text-xs font-mono text-muted-foreground">{cfg.api_key_hint || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.tableAccountEmail")}</p>
                          <p className="text-xs text-muted-foreground">{cfg.account_email || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t("dashboard.adminAiStatus.tableDailyLimit")}</p>
                          <p className="text-xs tabular-nums text-foreground">{cfg.daily_requests_limit > 0 ? `${formatNumber(cfg.daily_requests_limit, locale)} ${t("dashboard.adminAiStatus.perDay")}` : t("dashboard.adminAiStatus.rateLimitUnknown")}</p>
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => startEdit(cfg)} className="h-7 px-2.5 text-xs">
                          {t("dashboard.adminAiStatus.edit")}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteConfirmTier(cfg.tier)}
                          disabled={deleting === cfg.tier}
                          className="h-7 px-2 text-destructive hover:text-destructive"
                        >
                          {deleting === cfg.tier ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                        </Button>
                      </div>
                    </div>
                    {cfg.base_url && (
                      <p className="mt-1 text-[10.5px] text-muted-foreground/70 font-mono truncate pl-4">{cfg.base_url}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Edit / New override dialog */}
      <Dialog
        open={editingTier !== null}
        onOpenChange={(open) => {
          if (!open && !saving) cancelEdit();
        }}
        title={
          editingTier === "__new__"
            ? t("dashboard.adminAiStatus.addOverride")
            : `${t("dashboard.adminAiStatus.editOverride")}: ${editingTier ?? ""}`
        }
        footer={
          <div className="flex w-full flex-wrap items-center gap-2">
            <Button size="sm" onClick={saveConfig} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              {saving ? t("dashboard.adminAiStatus.saving") : t("dashboard.adminAiStatus.saveConfig")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={testConnection}
              disabled={testing || !formData.provider || !formData.model}
              className="gap-1.5"
            >
              {testing ? <Loader2 className="size-3.5 animate-spin" /> : <Zap className="size-3.5" />}
              {testing ? t("dashboard.adminAiStatus.testing") : t("dashboard.adminAiStatus.testConnection")}
            </Button>
            <Button size="sm" variant="ghost" onClick={cancelEdit} disabled={saving}>
              {t("dashboard.adminAiStatus.cancel")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-3">
            <div>
              <Label className="uppercase tracking-wider text-muted-foreground">{t("dashboard.adminAiStatus.formTier")}</Label>
              {editingTier === "__new__" ? (
                <>
                  <CustomSelect
                    value={customTier ? CUSTOM_TIER_VALUE : formData.tier}
                    onChange={(value) => {
                      if (value === CUSTOM_TIER_VALUE) {
                        setCustomTier(true);
                        return;
                      }
                      setCustomTier(false);
                      setFormData((f) => ({ ...f, tier: value }));
                    }}
                    options={tierSelectOptions}
                    placeholder={t("dashboard.adminAiStatus.formTierSelect")}
                  />
                  {(customTier || (formData.tier !== "" && !tierOptions.includes(formData.tier))) && (
                    <Input
                      className="font-mono mt-2"
                      placeholder={t("dashboard.adminAiStatus.formTierPlaceholder")}
                      value={formData.tier}
                      onChange={(e) => setFormData((f) => ({ ...f, tier: e.target.value }))}
                    />
                  )}
                  <p className="text-[10px] text-muted-foreground mt-1">{t("dashboard.adminAiStatus.formTierHint")}</p>
                </>
              ) : (
                <Input className="font-mono opacity-70" value={formData.tier} disabled />
              )}
            </div>
            <div>
              <Label className="uppercase tracking-wider text-muted-foreground">{t("dashboard.adminAiStatus.formProvider")}</Label>
              <CustomSelect
                value={formData.provider}
                onChange={handleProviderChange}
                options={PROVIDER_OPTIONS}
                placeholder={t("dashboard.adminAiStatus.formProviderPlaceholder")}
              />
            </div>
            <div>
              <Label className="uppercase tracking-wider text-muted-foreground">{t("dashboard.adminAiStatus.formModel")}</Label>
              <Input
                className="font-mono"
                placeholder="e.g. gemini-2.5-flash"
                value={formData.model}
                onChange={(e) => setFormData((f) => ({ ...f, model: e.target.value }))}
              />
            </div>
            <div>
              <Label className="uppercase tracking-wider text-muted-foreground">{t("dashboard.adminAiStatus.formBaseUrl")}</Label>
              <Input
                className="font-mono"
                placeholder="https://..."
                value={formData.base_url}
                onChange={(e) => setFormData((f) => ({ ...f, base_url: e.target.value }))}
              />
              {formData.provider === "openai" && (
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  {OPENAI_ENDPOINT_PRESETS.map((preset) => (
                    <Button
                      key={preset.label}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => applyEndpointPreset(preset)}
                      className={
                        "h-6 px-2 text-[10.5px] font-medium " +
                        (formData.base_url === preset.baseURL
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "text-muted-foreground")
                      }
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              )}
              {formData.provider === "openai" && !formData.base_url && (
                <p className="text-[10px] text-amber-500 mt-0.5">{t("dashboard.adminAiStatus.baseUrlOpenaiEmptyHint")}</p>
              )}
              {formData.base_url && !formData.base_url.startsWith("https://") && !formData.base_url.startsWith("http://") && (
                <p className="text-[10px] text-amber-500 mt-0.5">{t("dashboard.adminAiStatus.baseUrlInvalid")}</p>
              )}
            </div>
            <div>
              <Label className="uppercase tracking-wider text-muted-foreground">
                {t("dashboard.adminAiStatus.formApiKey")} {editingTier !== "__new__" && <span className="normal-case font-normal text-muted-foreground">({t("dashboard.adminAiStatus.formApiKeyPlaceholder")})</span>}
              </Label>
              <div className="relative">
                <Input
                  className="pr-10 font-mono"
                  type={showKey ? "text" : "password"}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder={
                    editingTier !== "__new__"
                      ? apiKeyHint || t("dashboard.adminAiStatus.apiKeyUnchanged")
                      : t("dashboard.adminAiStatus.formApiKeyPlaceholder")
                  }
                  value={formData.api_key}
                  onChange={(e) => setFormData((f) => ({ ...f, api_key: e.target.value }))}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="absolute right-0.5 top-1/2 size-9 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowKey((v) => !v)}
                  tabIndex={0}
                  aria-label={showKey ? t("dashboard.adminAiStatus.hideApiKey") : t("dashboard.adminAiStatus.showApiKey")}
                >
                  {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
              </div>
              {editingTier !== "__new__" && (
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <Button type="button" size="sm" variant="outline" onClick={revealKey} disabled={revealing} className="h-7 px-2.5 text-xs gap-1.5">
                    {revealing ? <Loader2 className="size-3.5 animate-spin" /> : <Eye className="size-3.5" />}
                    {revealing ? t("dashboard.adminAiStatus.revealing") : t("dashboard.adminAiStatus.revealFullKey")}
                  </Button>
                  {revealedKey && (
                    <code className="text-xs font-mono text-foreground bg-muted/50 px-2 py-1 rounded border border-border/40 break-all max-w-full">
                      {revealedKey}
                    </code>
                  )}
                </div>
              )}
            </div>
            <div>
              <Label className="uppercase tracking-wider text-muted-foreground">{t("dashboard.adminAiStatus.formDailyLimit")}</Label>
              <Input
                className="tabular-nums"
                type="number"
                min={0}
                placeholder={t("dashboard.adminAiStatus.formDailyLimitHint")}
                value={formData.daily_requests_limit}
                onChange={(e) => setFormData((f) => ({ ...f, daily_requests_limit: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div>
              <Label className="uppercase tracking-wider text-muted-foreground">{t("dashboard.adminAiStatus.formAccountEmail")}</Label>
              <Input
                type="email"
                placeholder={t("dashboard.adminAiStatus.formAccountEmailHint")}
                value={formData.account_email}
                onChange={(e) => setFormData((f) => ({ ...f, account_email: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={formData.is_enabled}
              onCheckedChange={(checked) => setFormData((f) => ({ ...f, is_enabled: checked }))}
              size="sm"
            />
            <span className="text-sm text-foreground">{t("dashboard.adminAiStatus.formEnabled")}</span>
          </div>
          {saveError && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <XCircle className="size-3.5" /> {saveError}
            </p>
          )}
          {testResult && (
            <div className={"text-xs flex items-center gap-1.5 " + (testResult.status === "ok" ? "text-green-500" : "text-red-500")}>
              {testResult.status === "ok" ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
              {testResult.status === "ok"
                ? t("dashboard.adminAiStatus.connectionOk") + (testResult.latency_ms ? ` (${testResult.latency_ms} ms)` : "")
                : testResult.error || t("dashboard.adminAiStatus.connectionFailed")}
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
