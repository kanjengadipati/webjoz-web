"use client";

import React, { useState, useEffect } from "react";
import { useAuthToken } from "@/lib/auth-store";
import { request } from "@/lib/api/client";
import { usePermissions } from "@/hooks/use-permissions";
import { Building2, Loader2, Users, Globe, ArrowLeft, Mail, Calendar, Zap, CreditCard } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, CustomSelect } from "webjoz-ui";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { formatIdNumber } from "@/lib/utils";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface Member {
  user_id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

interface PlanItem {
  id: number;
  name: string;
  slug: string;
}

interface AIUsage {
  tenant_id: number;
  year_month: string;
  generate_count: number;
  section_regen_count: number;
  design_regen_count: number;
  token_input: number;
  token_output: number;
}

interface TenantDetail {
  id: number;
  name: string;
  slug: string;
  plan: string;
  owner_id: number;
  members?: Member[];
}

export default function AdminTenantDetailPage() {
  const params = useParams();
  const id = (params?.id as string) || "";
  const token = useAuthToken();
  const router = useRouter();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const { role } = usePermissions();
  const [tenant, setTenant] = useState<TenantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [usage, setUsage] = useState<AIUsage | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [durationMonths, setDurationMonths] = useState<string>("1");
  const [assigning, setAssigning] = useState(false);

  const isAdmin = role === "superadmin" || role === "admin";

  useEffect(() => {
    if (!token || !id || !isAdmin) return;
    (async () => {
      try {
        setLoading(true);
        const tenantRes = await request<TenantDetail>(`/tenants/${id}`, {}, token);
        setTenant(tenantRes.data || null);
      } catch (err: any) {
        pushToast(err.message || t("dashboard.tenantDetail.loadFailed"), "error");
      } finally {
        setLoading(false);
      }
    })();

    (async () => {
      try {
        const plansRes = await request<PlanItem[]>("/admin/plans", {}, token);
        setPlans(plansRes.data || []);
      } catch (err: any) {
        pushToast(err.message || t("dashboard.tenantDetail.loadFailed"), "error");
      }
    })();

    (async () => {
      try {
        const usageRes = await request<AIUsage>(`/admin/tenants/${id}/usage`, {}, token);
        setUsage(usageRes.data);
      } catch {
        /* usage is optional */
      }
    })();
  }, [token, id, isAdmin]);

  async function handleAssignPlan() {
    if (!token || !selectedPlanId) return;
    setAssigning(true);
    try {
      const monthsNum = parseInt(durationMonths, 10) || 1;
      await request(`/admin/tenants/${id}/plan`, {
        method: "POST",
        body: JSON.stringify({
          plan_id: parseInt(selectedPlanId),
          billing_cycle: monthsNum >= 12 ? "yearly" : "monthly",
          months: monthsNum,
        }),
      }, token);
      pushToast(t("dashboard.tenantDetail.planUpdated"), "success");
      const tenantRes = await request<TenantDetail>(`/tenants/${id}`, {}, token);
      setTenant(tenantRes.data || null);
    } catch (err: any) {
      pushToast(err.message || t("dashboard.tenantDetail.assignFailed"), "error");
    } finally {
      setAssigning(false);
    }
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-80 text-muted-foreground gap-4">
        <Building2 className="size-12 opacity-40" />
        <p className="text-sm">{t("dashboard.tenantDetail.accessDenied")}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="flex flex-col items-center justify-center h-80 text-muted-foreground gap-4">
        <Building2 className="size-12 opacity-40" />
        <p className="text-sm">{t("dashboard.tenantDetail.notFoundTitle")}</p>
        <Link href="/dashboard/tenants">
          <Button variant="outline" size="sm">{t("dashboard.tenantDetail.backToTenants")}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/tenants"
          className="inline-flex items-center justify-center p-1.5 rounded-xl hover:bg-primary/10 transition text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight">{tenant.name}</h1>
        <span className="inline-flex items-center rounded-full border border-border/40 px-2.5 py-0.5 text-xs font-medium capitalize">
          {tenant.plan}
        </span>
      </div>

      <Card className="border-border/40 shadow-sm">
        <CardHeader className="border-b border-border/20 pb-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Building2 className="size-4 text-primary" />
            {t("dashboard.tenantDetail.tenantInfoTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.slugLabel")}</span>
              <p className="font-mono text-sm">{tenant.slug}</p>
            </div>
            <div>
              <span className="text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.ownerIdLabel")}</span>
              <p>{tenant.owner_id}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/40 shadow-sm">
        <CardHeader className="border-b border-border/20 pb-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <CreditCard className="size-4 text-primary" />
            {t("dashboard.tenantDetail.planAssignmentTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="mb-2 block text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.currentPlanLabel")}</label>
              <p className="text-lg font-bold capitalize">{tenant.plan}</p>
            </div>
            <div className="flex-1">
              <label className="mb-2 block text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.changePlanLabel")}</label>
              <div className="flex flex-wrap gap-2">
                <div className="flex-1 min-w-[140px]">
                  <CustomSelect
                    value={selectedPlanId}
                    onChange={setSelectedPlanId}
                    options={[
                      { value: "", label: t("dashboard.tenantDetail.selectPlan") },
                      ...plans.map((p) => ({ value: p.id.toString(), label: p.name })),
                    ]}
                    size="sm"
                  />
                </div>
                <div className="w-36">
                  <CustomSelect
                    value={durationMonths}
                    onChange={(val) => setDurationMonths(val)}
                    options={[
                      { value: "1", label: locale === "en" ? "1 Month" : "1 Bulan" },
                      { value: "2", label: locale === "en" ? "2 Months" : "2 Bulan" },
                      { value: "3", label: locale === "en" ? "3 Months" : "3 Bulan" },
                      { value: "6", label: locale === "en" ? "6 Months" : "6 Bulan" },
                      { value: "12", label: locale === "en" ? "12 Months (1 Yr)" : "12 Bulan (1 Thn)" },
                    ]}
                    size="sm"
                  />
                </div>
                <Button size="sm" onClick={handleAssignPlan} disabled={!selectedPlanId || assigning}>
                  {assigning ? "..." : t("dashboard.tenantDetail.assign")}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/40 shadow-sm">
        <CardHeader className="border-b border-border/20 pb-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Zap className="size-4 text-primary" />
            {t("dashboard.tenantDetail.usageTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {usage ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.usageGenerates")}</p>
                <p className="text-2xl font-bold">{usage.generate_count}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.usageSectionRegens")}</p>
                <p className="text-2xl font-bold">{usage.section_regen_count}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.usageDesignRegens")}</p>
                <p className="text-2xl font-bold">{usage.design_regen_count}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.usageTokenInput")}</p>
                <p className="text-2xl font-bold">{formatIdNumber(usage.token_input)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t("dashboard.tenantDetail.usageTokenOutput")}</p>
                <p className="text-2xl font-bold">{formatIdNumber(usage.token_output)}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("dashboard.tenantDetail.usageEmpty")}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/40 shadow-sm">
        <CardHeader className="border-b border-border/20 pb-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Users className="size-4 text-primary" />
            {t("dashboard.tenantDetail.membersTitle", undefined, { count: String(tenant.members?.length || 0) })}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!tenant.members || tenant.members.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
              <Users className="size-8 opacity-30" />
              <p className="text-sm">{t("dashboard.tenantDetail.noMembers")}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
                    <th className="px-6 py-4">{t("dashboard.tenantDetail.thName")}</th>
                    <th className="px-6 py-4">{t("dashboard.tenantDetail.thEmail")}</th>
                    <th className="px-6 py-4">{t("dashboard.tenantDetail.thRole")}</th>
                    <th className="px-6 py-4">{t("dashboard.tenantDetail.thJoined")}</th>
                  </tr>
                </thead>
                <tbody>
                  {tenant.members.map((m) => (
                    <tr key={m.user_id} className="border-b border-border/10 hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-medium">{m.name}</td>
                      <td className="px-6 py-4 text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="size-3" />
                          {m.email}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center rounded-full border border-border/40 px-2.5 py-0.5 text-xs font-medium capitalize">
                          {m.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3" />
                          {new Date(m.created_at).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
                            year: "numeric", month: "short", day: "numeric"
                          })}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Link href={`/dashboard/sites?tenant_id=${tenant.id}`}>
          <Button variant="outline" size="sm" className="gap-2">
            <Globe className="size-4" />
            {t("dashboard.tenantDetail.viewSites")}
          </Button>
        </Link>
        <Link href={`/dashboard/domains?tenant_id=${tenant.id}`}>
          <Button variant="outline" size="sm" className="gap-2">
            <Globe className="size-4" />
            {t("dashboard.tenantDetail.viewDomains")}
          </Button>
        </Link>
        <Link href={`/dashboard/leads?tenant_id=${tenant.id}`}>
          <Button variant="outline" size="sm" className="gap-2">
            <Mail className="size-4" />
            {t("dashboard.tenantDetail.viewLeads")}
          </Button>
        </Link>
      </div>
    </div>
  );
}
