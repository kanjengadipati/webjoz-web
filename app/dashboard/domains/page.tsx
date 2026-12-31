"use client";

import { Dialog, CustomSelect } from "webjoz-ui";

import React, { useState, useEffect, useCallback } from "react";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { isPaidPlan } from "@/lib/plan";
import { isTenantSuspended } from "@/lib/plan-status";
import { request } from "@/lib/api/client";
import { useRouter } from "next/navigation";
import {
  Loader2, Trash2, Globe, Clock, RefreshCw,
  Server, Copy, Info, Check, Link2, ExternalLink,
  AlertCircle, Search, ShoppingCart, MapPin, ChevronDown,
  CheckCircle2,
} from "lucide-react";
import { SparkleIcon } from "@/components/sparkle-icon";
import { useToast } from "@/components/toast-provider";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/context";
import { lookupIndonesianPostalCode } from "@/lib/indonesia-regions";
import { MIDTRANS_CLIENT_KEY, MIDTRANS_SNAP_BASE_URL, PAYPAL_ENABLED, PAYPAL_CLIENT_ID } from "@/lib/config";
import type { Profile } from "@/lib/types";
import { encodeSiteId } from "@/lib/sqids";
import { useConfirm } from "@/components/confirm-dialog";

function loadSnapScript(isEN = false): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && (window as any).snap) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = `${MIDTRANS_SNAP_BASE_URL}/snap/snap.js`;
    if (MIDTRANS_CLIENT_KEY) {
      script.setAttribute("data-client-key", MIDTRANS_CLIENT_KEY);
    }
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(isEN ? "Failed to load Midtrans Snap" : "Gagal memuat Midtrans Snap"));
    document.body.appendChild(script);
  });
}

// Common country list for WHOIS registration
const COUNTRY_LIST = [
  { code: "ID", name: "Indonesia",         dial: "+62",   flag: "🇮🇩" },
  { code: "SG", name: "Singapura",         dial: "+65",   flag: "🇸🇬" },
  { code: "MY", name: "Malaysia",          dial: "+60",   flag: "🇲🇾" },
  { code: "AU", name: "Australia",         dial: "+61",   flag: "🇦🇺" },
  { code: "US", name: "United States",     dial: "+1",    flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom",    dial: "+44",   flag: "🇬🇧" },
  { code: "DE", name: "Germany",           dial: "+49",   flag: "🇩🇪" },
  { code: "NL", name: "Netherlands",       dial: "+31",   flag: "🇳🇱" },
  { code: "JP", name: "Japan",             dial: "+81",   flag: "🇯🇵" },
  { code: "CN", name: "China",             dial: "+86",   flag: "🇨🇳" },
  { code: "IN", name: "India",             dial: "+91",   flag: "🇮🇳" },
  { code: "PH", name: "Philippines",       dial: "+63",   flag: "🇵🇭" },
  { code: "TH", name: "Thailand",          dial: "+66",   flag: "🇹🇭" },
  { code: "VN", name: "Vietnam",           dial: "+84",   flag: "🇻🇳" },
];

interface Domain {
  id: number;
  created_at: string;
  tenant_id: number;
  site_id: number;
  domain: string;
  type: string;
  status: "pending" | "verified" | "failed";
  verified_at?: string;
}

interface Site {
  id: number;
  name: string;
  subdomain: string;
  status: "draft" | "published";
  template_id?: string;
}

interface AvailabilityResult {
  domain: string;
  status: string;
  currency: string;
  sell_price_usd: number;
  sell_price_idr: number;
}

interface PurchasedDomain {
  id: number;
  domain_name: string;
  sell_price_idr: number;
  expires_at: string;
  status: string;
  years: number;
  registrar: string;
  verification_status?: string;
}

const CNAME_TARGET = "sites.webjoz.com";
const customDomainRegex = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
const POPULAR_TLDS = ["com", "net", "org", "id", "co.id", "web.id", "xyz", "store"];

// Indonesian second-level TLDs that require identity verification per PANDI-
// backed registrar practice (.id variants need NIK/NPWP/NIB before activation).
const VERIFY_TLDS = ["id", "co.id", "web.id", "or.id", "biz.id", "my.id"];

function tldFromDomain(domain: string): string {
  const d = domain.toLowerCase().trim();
  for (const tld of VERIFY_TLDS) {
    if (d.endsWith(`.${tld}`)) return tld;
  }
  if (d.includes(".")) return d.slice(d.lastIndexOf(".") + 1);
  return "";
}

function requiresVerification(domain: string): boolean {
  return VERIFY_TLDS.includes(tldFromDomain(domain));
}

function identityDocLabel(tld: string, isEN = false): string {
  if (tld === "co.id" || tld === "or.id") return "NPWP / NIB";
  return isEN ? "ID Card Number (16 digits)" : "NIK KTP (16 digit)";
}

function identityDocType(tld: string): string {
  if (tld === "co.id" || tld === "or.id") return "npwp";
  return "nik";
}

export default function DomainsPage() {
  const confirm = useConfirm();
  const token         = useAuthToken();
  const router        = useRouter();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const { activeTenantId, activeTenant } = useActiveTenant();
  const isPremium = isPaidPlan(activeTenant?.tenant?.plan);
  // A lapsed tenant (cron marker OR passed deadline) parks every host. The
  // clock is read after mount to avoid a hydration mismatch, and the shared
  // helper mirrors the backend rule so it matches the public gate.
  const [nowTs, setNowTs] = useState<number | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setNowTs(Date.now()), 0);
    return () => window.clearTimeout(id);
  }, []);
  const isSuspended = isTenantSuspended(activeTenant?.tenant, nowTs);

  const [domains, setDomains] = useState<Domain[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [currentPlan, setCurrentPlan] = useState<any>(null);
  const [highlightDomain, setHighlightDomain] = useState<number | null>(null);

  // Form states
  const [siteId,         setSiteId]         = useState("");
  const [domainInput,    setDomainInput]    = useState("");
  const [submitting,     setSubmitting]     = useState(false);
  const [copied,         setCopied]         = useState(false);
  const [showUpsellModal, setShowUpsellModal] = useState(false);

  // Tab + buy-domain states
  const [tab,               setTab]               = useState<"buy" | "own">("buy");
  const [purchased,         setPurchased]         = useState<PurchasedDomain[]>([]);
  const [buyName,           setBuyName]           = useState("");
  const [selectedTlds,      setSelectedTlds]      = useState<string[]>(["com"]);
  const [searching,         setSearching]         = useState(false);
  const [results,           setResults]           = useState<AvailabilityResult[]>([]);
  const [searched,          setSearched]          = useState(false);
  const [buyingDomain,      setBuyingDomain]      = useState<string | null>(null);
  const [selectedDomainResult, setSelectedDomainResult] = useState<AvailabilityResult | null>(null);
  const [purchaseAvailable, setPurchaseAvailable] = useState(true);

  // Purchaser data modal
  const [showPurchaserModal, setShowPurchaserModal] = useState(false);
  const [purchaserDomain,    setPurchaserDomain]    = useState("");
  const [phoneCC,            setPhoneCC]            = useState("+62");
  const [phoneLocal,         setPhoneLocal]         = useState("");
  const [zipLoading,         setZipLoading]         = useState(false);
  const [isConfirming,       setIsConfirming]       = useState(false);
  const [isRegistering,      setIsRegistering]      = useState(false);
  const [registeringDomain,  setRegisteringDomain]  = useState("");
  const [showSuccessModal,   setShowSuccessModal]   = useState(false);
  const [purchasedSuccessData, setPurchasedSuccessData] = useState<{
    domain: string;
    siteName: string;
    subdomain: string;
    expiresAt?: string;
    verificationStatus?: string;
  } | null>(null);
  const [paymentGateway,      setPaymentGateway]      = useState<"midtrans" | "paypal">("midtrans");
  const [snapReady,           setSnapReady]           = useState(false);
  const [paypalModal,         setPaypalModal]         = useState(false);
  const [paypalPendingOrderID,setPaypalPendingOrderID] = useState<string | null>(null);
  const [userProfile,         setUserProfile]         = useState<Profile | null>(null);
  const [purchaser, setPurchaser] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    country: "ID",
    zip: "",
    id_number: "",
    id_type: "nik",
  });

  useEffect(() => {
    if (!MIDTRANS_CLIENT_KEY) return;
    loadSnapScript(locale === "en")
      .then(() => setSnapReady(true))
      .catch(() => {});
  }, []);

  const populatePurchaserData = useCallback((profile?: Profile | null, tenantName?: string) => {
    let saved: any = {};
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("webjoz_saved_domain_purchaser");
        if (raw) saved = JSON.parse(raw);
      } catch {}
    }

    const name = profile?.name || saved.name || "";
    const email = profile?.email || saved.email || "";
    const company = tenantName || saved.company || "";
    const rawPhone = profile?.phone_number || saved.phone || "";
    const address = saved.address || "";
    const city = saved.city || "";
    const state = saved.state || "";
    const country = saved.country || "ID";
    const zip = saved.zip || "";

    // Parse phone CC and local number
    let cc = "+62";
    let local = "";
    if (rawPhone) {
      if (rawPhone.startsWith("+62")) {
        cc = "+62";
        local = rawPhone.slice(3);
      } else if (rawPhone.startsWith("62")) {
        cc = "+62";
        local = rawPhone.slice(2);
      } else if (rawPhone.startsWith("0")) {
        cc = "+62";
        local = rawPhone.slice(1);
      } else if (rawPhone.startsWith("+")) {
        const matched = COUNTRY_LIST.find(c => rawPhone.startsWith(c.dial));
        if (matched) {
          cc = matched.dial;
          local = rawPhone.slice(matched.dial.length);
        } else {
          local = rawPhone;
        }
      } else {
        local = rawPhone;
      }
    }

    setPhoneCC(cc);
    setPhoneLocal(local);

    setPurchaser({
      name,
      company,
      email,
      phone: rawPhone ? (rawPhone.startsWith("+") ? rawPhone : `${cc}${local}`) : "",
      address,
      city,
      state,
      country,
      zip,
      id_number: saved.id_number || "",
      id_type: saved.id_type || "nik",
    });
  }, []);

  // When phoneCC or phoneLocal changes, sync purchaser.phone
  useEffect(() => {
    const local = phoneLocal.replace(/^0/, ""); // strip leading 0
    setPurchaser(p => ({ ...p, phone: `${phoneCC}${local}` }));
  }, [phoneCC, phoneLocal]);

  // When country changes, update phone CC to match
  const handleCountryChange = (code: string) => {
    const found = COUNTRY_LIST.find(c => c.code === code);
    if (found) setPhoneCC(found.dial);
    setPurchaser(p => ({ ...p, country: code }));
  };

  // Auto-lookup city + province from Indonesian zip code (offline-first & instant)
  const lookupZip = useCallback((zip: string) => {
    if (!zip || purchaser.country !== "ID") return;
    const match = lookupIndonesianPostalCode(zip);
    if (match) {
      setPurchaser(p => ({
        ...p,
        city: match.city || p.city,
        state: match.state || p.state,
      }));
    }
  }, [purchaser.country]);

  // ────────────────────────────────────────────────────────
  const fetchPurchased = async () => {
    if (!token || !activeTenantId) return;
    try {
      const pr = await request<PurchasedDomain[]>("/domain-purchases", { headers: { "X-Tenant-ID": activeTenantId.toString() } }, token);
      setPurchased(pr.data || []);
    } catch {
      setPurchaseAvailable(false);
    }
  };

  const fetchData = async () => {
    if (!token || !activeTenantId) return;
    try {
      setLoading(true);
      const [dr, sr, pr, profileRes] = await Promise.all([
        request<Domain[]>("/domains", { headers: { "X-Tenant-ID": activeTenantId.toString() } }, token),
        request<Site[]>  ("/sites",   { headers: { "X-Tenant-ID": activeTenantId.toString() } }, token),
        request<any>("/plans/active", { headers: { "X-Tenant-ID": activeTenantId.toString() } }, token),
        request<Profile>("/auth/profile", {}, token).catch(() => ({ data: null })),
      ]);
      setDomains(dr.data || []);
      const list = sr.data || [];
      setSites(list);
      setCurrentPlan(pr.data || null);

      if (profileRes?.data) {
        setUserProfile(profileRes.data);
        populatePurchaserData(profileRes.data, activeTenant?.tenant?.name);
      } else {
        populatePurchaserData(null, activeTenant?.tenant?.name);
      }

      const params  = new URLSearchParams(window.location.search);
      const qSiteId = params.get("site_id");
      const qDomainId = params.get("domain_id");
      if (qSiteId && list.some(s => s.id.toString() === qSiteId)) {
        setSiteId(qSiteId);
      } else if (list.length > 0) {
        setSiteId(list[0].id.toString());
      }
      if (qDomainId) {
        setHighlightDomain(Number(qDomainId));
      }
      // Scroll to highlighted domain after render
      if (qDomainId && typeof window !== "undefined") {
        setTimeout(() => {
          const el = document.querySelector(`[data-domain-id="${qDomainId}"]`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 500);
      }
    } catch (err: any) {
      pushToast(err.message || t("dashboard.domains.loadFailed"), "error");
    } finally {
      setLoading(false);
    }
    fetchPurchased();
  };

  useEffect(() => { if (activeTenantId) fetchData(); }, [activeTenantId]);

  // ── Buy-domain helpers ──────────────────────────────────
  const formatIDR = (n: number) => {
    if (!n) return "-";
    return "Rp" + Math.round(n).toLocaleString("id-ID");
  };

  const toggleTld = (tld: string) => {
    setSelectedTlds(prev =>
      prev.includes(tld) ? prev.filter(t => t !== tld) : [...prev, tld],
    );
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    let sld = buyName.toLowerCase().trim();
    let tldsToSearch = [...selectedTlds];

    // Auto-detect full domain (e.g. "syalalapro.net" or "kopirempah.co.id")
    let matchedCompound = false;
    for (const tld of POPULAR_TLDS) {
      if (sld.endsWith(`.${tld}`)) {
        sld = sld.slice(0, -(tld.length + 1));
        if (!tldsToSearch.includes(tld)) {
          tldsToSearch = [tld];
          setSelectedTlds(tldsToSearch);
        }
        setBuyName(sld);
        matchedCompound = true;
        break;
      }
    }

    if (!matchedCompound) {
      const dotIdx = sld.lastIndexOf(".");
      if (dotIdx > 0 && dotIdx < sld.length - 1) {
        const detectedTld = sld.slice(dotIdx + 1);
        sld = sld.slice(0, dotIdx);
        if (!tldsToSearch.includes(detectedTld)) {
          tldsToSearch = [detectedTld];
          setSelectedTlds(tldsToSearch);
        }
        setBuyName(sld);
      }
    }

    if (!token || !activeTenantId || !sld || tldsToSearch.length === 0) return;
    try {
      setSearching(true);
      setSearched(false);
      const sr = await request<AvailabilityResult[]>("/domain-purchases/search", {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({ name: sld, tlds: tldsToSearch.join(",") }),
      }, token);
      setResults(sr.data || []);
      setSearched(true);
    } catch (err: unknown) {
      pushToast((err as Error).message || t("dashboard.domains.buyFailed"), "error");
    } finally {
      setSearching(false);
    }
  };

  const handleBuy = async (result: AvailabilityResult) => {
    setPurchaserDomain(result.domain);
    setSelectedDomainResult(result);
    if (!purchaser.name || !purchaser.email) {
      populatePurchaserData(userProfile, activeTenant?.tenant?.name);
    }
    setShowPurchaserModal(true);
  };

  const confirmBuy = async () => {
    if (!token || !activeTenantId || !siteId || !purchaserDomain) return;
    try {
      setIsConfirming(true);
      setBuyingDomain(purchaserDomain);

      // Client-side validation for Indonesian .id identity documents
      if (requiresVerification(purchaserDomain)) {
        const idVal = purchaser.id_number.trim();
        if (!/^\d+$/.test(idVal)) {
          pushToast(t("dashboard.toast.identityDocNumeric"), "error");
          setIsConfirming(false);
          setBuyingDomain(null);
          return;
        }
        const tld = tldFromDomain(purchaserDomain);
        const minLen = (tld === "co.id" || tld === "or.id") ? 15 : 16;
        if (idVal.length < minLen) {
          pushToast(t("dashboard.toast.identityDocMinLength", undefined, { label: identityDocLabel(tld, locale === "en"), min: String(minLen) }), "error");
          setIsConfirming(false);
          setBuyingDomain(null);
          return;
        }
      }

      // Build purchaser payload
      const purchaserPayload = {
        name: purchaser.name,
        company: purchaser.company,
        email: purchaser.email,
        phone: purchaser.phone,
        address: purchaser.address,
        city: purchaser.city,
        state: purchaser.state,
        country: purchaser.country,
        zip: purchaser.zip,
        id_number: purchaser.id_number || "",
        id_type: purchaser.id_type || (requiresVerification(purchaserDomain) ? identityDocType(purchaserDomain) : ""),
      };

      // Persist purchaser details for future domain purchases
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("webjoz_saved_domain_purchaser", JSON.stringify(purchaserPayload));
        } catch {}
      }

      if (paymentGateway === "paypal") {
        // PayPal flow
        const callbackUrl = `${window.location.origin}/dashboard/domains?payment=paypal&domain=${encodeURIComponent(purchaserDomain)}`;
        const res = await request<any>("/payments", {
          method: "POST",
          headers: { "X-Tenant-ID": activeTenantId.toString() },
          body: JSON.stringify({
            plan_id: null,
            reference_type: "domain",
            reference_id: purchaserDomain,
            callback_url: callbackUrl,
            amount: selectedDomainResult?.sell_price_usd || 0,
            gateway: "paypal",
            currency: "USD",
            purchaser_details: JSON.stringify(purchaserPayload),
          }),
        }, token);

        if (!res.data?.approval_url) {
          pushToast(t("dashboard.toast.paypalOrderFailed"), "error");
          return;
        }

        // Open PayPal popup
        const popup = window.open(res.data.approval_url, "paypal_checkout", "width=600,height=750,scrollbars=no");
        setPaypalPendingOrderID(res.data.order_id);
        setShowPurchaserModal(false);

        // Poll for payment completion
        const checkInterval = setInterval(async () => {
          try {
            const checkRes = await request<any>(`/payments/${res.data.order_id}`, {
              headers: { "X-Tenant-ID": activeTenantId.toString() },
            }, token);
            if (checkRes.data?.status === "success" || checkRes.data?.status === "settlement") {
              clearInterval(checkInterval);
              popup?.close();
              await completePurchase(purchaserPayload, purchaserDomain, siteId);
            }
          } catch {}
        }, 3000);

        // Stop polling after 5 minutes
        setTimeout(() => clearInterval(checkInterval), 300000);

      } else {
        // Midtrans flow
        if (!snapReady) {
          try {
            await loadSnapScript(locale === "en");
            setSnapReady(true);
          } catch {}
        }

        const callbackUrl = `${window.location.origin}/dashboard/domains?payment=midtrans&domain=${encodeURIComponent(purchaserDomain)}`;
        const res = await request<any>("/payments", {
          method: "POST",
          headers: { "X-Tenant-ID": activeTenantId.toString() },
          body: JSON.stringify({
            plan_id: null,
            reference_type: "domain",
            reference_id: purchaserDomain,
            callback_url: callbackUrl,
            amount: selectedDomainResult?.sell_price_idr || 0,
            gateway: "midtrans",
            currency: "IDR",
            purchaser_details: JSON.stringify(purchaserPayload),
          }),
        }, token);

        const payment = res.data;
        if (!payment?.snap_token && !payment?.snap_redirect_url) {
          pushToast(t("dashboard.toast.midtransOrderFailed"), "error");
          return;
        }

        setShowPurchaserModal(false);

        if (typeof window !== "undefined" && (window as any).snap && payment.snap_token) {
          (window as any).snap.pay(payment.snap_token, {
            onSuccess: async () => {
              // Seamless single flow: direct transition into domain registration progress & success modal
              await completePurchase(purchaserPayload, purchaserDomain, siteId);
            },
            onPending: () => {
              pushToast(t("dashboard.domains.paymentPending"), "info");
              setIsConfirming(false);
              setBuyingDomain(null);
            },
            onError: () => {
              pushToast(t("dashboard.domains.paymentFailed"), "error");
              setIsConfirming(false);
              setBuyingDomain(null);
            },
            onClose: () => {
              pushToast(t("dashboard.domains.paymentCancelled"), "info");
              setIsConfirming(false);
              setBuyingDomain(null);
            },
          });
        } else if (payment.snap_redirect_url) {
          pushToast(t("dashboard.toast.redirectingPayment"), "info");
          window.location.href = payment.snap_redirect_url;
        } else {
          pushToast(t("dashboard.toast.openPaymentFailed"), "error");
        }
      }
    } catch (err: unknown) {
      pushToast((err as Error).message || t("dashboard.domains.buyFailed"), "error");
      setIsConfirming(false);
      setBuyingDomain(null);
    }
  };

  const completePurchase = async (purchaserPayload: any, domainToUse?: string, siteIdToUse?: string) => {
    const finalDomain = domainToUse || purchaserDomain;
    const finalSiteId = siteIdToUse || siteId;
    if (!token || !activeTenantId || !finalSiteId || !finalDomain) return;

    try {
      setIsRegistering(true);
      setRegisteringDomain(finalDomain);
      setShowPurchaserModal(false);

      const res = await request<PurchasedDomain>("/domain-purchases", {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({
          site_id: Number(finalSiteId),
          domain_name: finalDomain,
          years: 1,
          purchaser: purchaserPayload,
        }),
      }, token);

      const matchedSite = sites.find(s => s.id.toString() === finalSiteId.toString());
      setPurchasedSuccessData({
        domain: finalDomain,
        siteName: matchedSite?.name || "Website Anda",
        subdomain: matchedSite?.subdomain || "",
        expiresAt: res.data?.expires_at,
        verificationStatus: res.data?.verification_status,
      });
      setShowSuccessModal(true);
      setResults([]);
      setSearched(false);
      setBuyName("");
      setTab("buy");
      await fetchPurchased();
      await fetchData();
    } catch (err: unknown) {
      pushToast((err as Error).message || t("dashboard.domains.buyFailed"), "error");
    } finally {
      setIsRegistering(false);
      setIsConfirming(false);
      setBuyingDomain(null);
    }
  };

  // ── Submit helpers ────────────────────────────────────────
  const proceedAddDomain = async (finalDomain: string) => {
    if (!token || !activeTenantId || !siteId) return;
    try {
      setSubmitting(true);
      await request<Domain>("/domains", {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({ site_id: Number(siteId), domain: finalDomain }),
      }, token);

      pushToast(t("dashboard.domains.added"), "success");
      setDomainInput("");
      fetchData();
    } catch (err: any) {
      pushToast(err.message || t("dashboard.domains.addFailed"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeTenantId || !domainInput || !siteId) return;
    const trimmed = domainInput.toLowerCase().trim();
    if (!customDomainRegex.test(trimmed)) {
      pushToast(t("dashboard.domains.invalidFormat"), "error");
      return;
    }
    if (isPremium) {
      await proceedAddDomain(trimmed);
    } else {
      setShowUpsellModal(true);
    }
  };

  const handleVerify = async (id: number) => {
    if (!token || !activeTenantId) return;
    try {
      setActionLoading(id);
      await request<any>("/domains/verify", {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({ domain_id: id }),
      }, token);
      pushToast(t("dashboard.domains.verified"), "success");
      fetchData();
    } catch (err: any) {
      pushToast(err.message || t("dashboard.domains.verifyFailed"), "error");
      fetchData();
    } finally { setActionLoading(null); }
  };

  const handleDelete = async (id: number) => {
    if (!(await confirm({ title: t("dashboard.domains.confirmDelete") })) || !token || !activeTenantId) return;
    try {
      setActionLoading(id);
      await request(`/domains/${id}`, {
        method: "DELETE",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
      }, token);
      pushToast(t("dashboard.domains.deleted"), "success");
      fetchData();
    } catch (err: any) {
      pushToast(err.message || t("dashboard.domains.deleteFailed"), "error");
    } finally { setActionLoading(null); }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(CNAME_TARGET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Derived ───────────────────────────────────────────────
  const inputValid = customDomainRegex.test(domainInput.trim());

  // Published sites (have a real subdomain)
  const publishedSites = sites.filter(s => s.status === "published" && s.subdomain && !s.subdomain.startsWith("draft-"));
  const siteOptions = publishedSites.map(s => ({
    value: s.id.toString(),
    label: s.name,
    sublabel: `${s.subdomain}.webjoz.com`,
    icon: <Globe className="size-4" />,
  }));


  // ── Upselling Modal Footer ───────────────────────────────
  const upsellFooter = (
    <div className="flex w-full gap-3">
      <button
        type="button"
        onClick={() => {
          setShowUpsellModal(false);
          proceedAddDomain(domainInput.toLowerCase().trim());
        }}
        className="flex-1 py-2.5 rounded-xl text-[14px] font-semibold bg-transparent text-muted-foreground border border-border hover:bg-muted/50 transition-colors cursor-pointer"
      >
        {t("dashboard.domains.continueConnect")}
      </button>
        <button
          type="button"
          onClick={() => {
            setShowUpsellModal(false);
            router.push("/dashboard/upgrade");
          }}
          className="flex-1 py-2.5 rounded-xl text-[14px] font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all hover:shadow-[0_0_12px_color-mix(in_srgb,var(--primary)_40%,transparent)] cursor-pointer"
        >
          {t("dashboard.domains.upgradeToPro")}
        </button>
    </div>
  );

  // ────────────────────────────────────────────────────────
  if (loading && domains.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-80 gap-3">
        <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
        <p className="text-[13px] text-muted-foreground">{t("dashboard.domains.loading")}</p>      </div>
    );
  }

  return (
    <div className="max-w-3xl text-foreground font-sans space-y-8">

      {isSuspended && (
        <section className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">{t("dashboard.planExpiredBanner")}</p>
            <p className="text-xs text-muted-foreground">{t("dashboard.planExpiredDesc")}</p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/dashboard/upgrade")}
            className="shrink-0 py-2.5 px-5 rounded-xl text-sm font-bold bg-amber-500 text-amber-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            {t("dashboard.renewPlan")}
          </button>
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          TAB SWITCHER — Buy New Domain / Already Own
      ══════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 gap-1 bg-card border border-border rounded-2xl p-1.5 w-full sm:w-fit sm:flex sm:items-center">
        {purchaseAvailable && (
          <button
            type="button"
            onClick={() => setTab("buy")}
            className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              tab === "buy" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
            }`}
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span className="truncate">{t("dashboard.domains.buyTab")}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab("own")}
          className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            tab === "own" || !purchaseAvailable ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          }`}
        >
          <Globe className="w-4 h-4 shrink-0" />
          <span className="truncate">{t("dashboard.domains.ownTab")}</span>
        </button>
      </div>

      {/* ═══════════════════════════════════════════════
          TAB — BUY NEW DOMAIN
      ══════════════════════════════════════════════ */}
      {tab === "buy" && purchaseAvailable && (
        <section className="space-y-6">

          {/* Purchased domains list */}
          {purchased.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-[14px] font-bold text-muted-foreground uppercase tracking-wider">
                {t("dashboard.domains.purchasedTitle")} ({purchased.length})
              </h2>
              <div className="flex flex-col gap-2">
                {purchased.map(d => (
                  <div key={d.id} className="bg-card border border-border rounded-2xl px-5 py-3.5 flex items-center gap-3 transition-all duration-200 hover:border-primary/30 hover:shadow-sm">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/15 dark:bg-[#3ddc84]/12 text-emerald-600 dark:text-[#5fe3a0] flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[14px] m-0 text-foreground truncate">{d.domain_name}</p>
                      <p className="text-[12px] text-muted-foreground m-0 mt-0.5">
                        {t("dashboard.domains.expiresAt")} {new Date(d.expires_at).toLocaleDateString("id-ID")}
                      </p>
                    </div>
                    <span className={`text-[11px] px-2.5 py-1 rounded-full font-semibold shrink-0 ${d.verification_status === "pending_verification" ? "bg-amber-500/15 dark:bg-[#f0b429]/12 text-amber-600 dark:text-[#f3c451]" : "bg-emerald-500/15 dark:bg-[#3ddc84]/12 text-emerald-600 dark:text-[#5fe3a0]"}`}>
                      {d.verification_status === "pending_verification" ? t("dashboard.domains.verificationPending") : t("dashboard.domains.active")}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-muted text-muted-foreground">
                      {d.registrar === "dna" ? "DNA" : "RC"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search form */}
          <div className="bg-card border border-border rounded-2xl p-4 sm:p-6 space-y-6">
            <div>
              <h2 className="text-[16px] font-bold text-foreground flex items-center gap-2 m-0">
                <Search className="w-4 h-4 text-primary" /> {t("dashboard.domains.buyTitle")}
              </h2>
              <p className="text-[13px] text-muted-foreground m-0 mt-1">
                {t("dashboard.domains.buyDesc")}
              </p>
            </div>

            {publishedSites.length === 0 ? (
              <div className="flex items-start gap-3 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3.5">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-[13px] text-amber-300 font-medium m-0">
                    {t("dashboard.domains.noPublished")}
                  </p>
                  <p className="text-[12px] text-muted-foreground m-0 leading-relaxed">
                    {t("dashboard.domains.noPublishedDesc")}{" "}
                    <Link href="/dashboard/sites" className="text-primary underline underline-offset-2 hover:text-white transition-colors">
                      {t("dashboard.domains.myWebsites")}
                    </Link>
                    .
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSearch} className="space-y-5">
                {/* Website Selection */}
                <div>
                  <label className="block text-[12px] font-semibold text-primary mb-1.5">
                    {t("dashboard.domains.linkToSite")}
                  </label>
                  <CustomSelect
                    value={siteId}
                    onChange={setSiteId}
                    options={siteOptions}
                    placeholder={t("dashboard.domains.linkToSite")}
                  />
                </div>

                {/* Domain name */}
                <div>
                  <label className="block text-[12px] font-semibold text-primary mb-1.5">
                    {t("dashboard.domains.searchLabel")}
                  </label>
                  <input
                    type="text"
                    value={buyName}
                    onChange={e => setBuyName(e.target.value)}
                    placeholder={t("dashboard.domains.searchPlaceholder")}
                    className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-[14px] text-foreground outline-none focus:border-primary placeholder:text-muted-foreground"
                  />
                </div>

                {/* TLD checkboxes */}
                <div className="space-y-2">
                  <label className="block text-[12px] font-semibold text-primary">
                    {t("dashboard.domains.chooseTlds")}
                  </label>
                  <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-2">
                    {POPULAR_TLDS.map(tld => {
                      const selected = selectedTlds.includes(tld);
                      return (
                        <button
                          key={tld}
                          type="button"
                          onClick={() => toggleTld(tld)}
                          className={`py-2 px-3 rounded-xl text-[12px] font-mono font-semibold border text-center transition-all cursor-pointer ${
                            selected
                              ? "bg-primary/20 text-primary border-primary/40 shadow-sm"
                              : "bg-background text-muted-foreground border-border hover:text-foreground hover:border-border/80"
                          }`}
                        >
                          .{tld}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={searching || !buyName.trim() || selectedTlds.length === 0}
                  className={`w-full py-3 rounded-xl text-[14px] font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm ${
                    searching || !buyName.trim() || selectedTlds.length === 0
                      ? "bg-muted text-muted-foreground cursor-not-allowed"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  }`}
                >
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  {searching ? t("dashboard.domains.searching") : t("dashboard.domains.searchBtn")}
                </button>
              </form>
            )}

            {/* Results */}
            {searched && results.length > 0 && (
              <div className="space-y-3">
                {results.map(r => {
                  const ok = r.status === "available";
                  const busy = buyingDomain === r.domain;
                  return (
                    <div key={r.domain} className="bg-card border border-border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${ok ? "bg-emerald-500/15 dark:bg-[#3ddc84]/12 text-emerald-600 dark:text-[#5fe3a0]" : "bg-amber-400/15 dark:bg-[#f0b429]/12 text-amber-600 dark:text-[#f3c451]"}`}>
                          {ok ? <Globe className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[15px] m-0 text-foreground font-mono truncate">{r.domain}</p>
                          <p className={`text-[12px] font-medium m-0 mt-0.5 ${ok ? "text-emerald-600 dark:text-[#5fe3a0]" : "text-muted-foreground"}`}>
                            {ok ? t("dashboard.domains.available") : t("dashboard.domains.unavailable")}
                          </p>
                        </div>
                      </div>

                      {ok && (
                        <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-border/40 shrink-0">
                          <div className="text-left sm:text-right">
                            <span className="text-[15px] font-bold text-foreground block leading-tight">
                              {formatIDR(r.sell_price_idr)}
                              <span className="text-[11px] font-normal text-muted-foreground ml-1">{t("dashboard.domains.perYear")}</span>
                            </span>
                            {r.sell_price_usd > 0 && (
                              <span className="text-[11px] text-muted-foreground block mt-0.5">
                                {"$" + r.sell_price_usd.toFixed(2)} USD (PayPal)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                                onClick={() => handleBuy(r)}
                            disabled={busy || !siteId}
                            className="px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer shadow-sm shrink-0"
                          >
                            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                            {busy ? t("dashboard.domains.buying") : t("dashboard.domains.buyBtn")}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {searched && results.length === 0 && (
              <p className="text-[13px] text-muted-foreground m-0">{t("dashboard.domains.noResults")}</p>
            )}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          TAB — ALREADY OWN A DOMAIN (BYOD)
      ══════════════════════════════════════════════ */}
      {(tab === "own" || !purchaseAvailable) && (
      <>
      {/* ═══════════════════════════════════════════════
          SECTION 1 — Connected Custom Domains List
      ══════════════════════════════════════════════ */}      {domains.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[14px] font-bold text-muted-foreground uppercase tracking-wider">
            {t("dashboard.domains.connectedTitle", undefined, { count: String(domains.length) })}
          </h2>

          <div className="flex flex-col gap-2">
            {domains.map(dom => {
              const site = sites.find(s => s.id === dom.site_id);
              const ok   = dom.status === "verified";
              const busy = actionLoading === dom.id;
              return (
                <div key={dom.id} data-domain-id={dom.id} className={`bg-card border border-border rounded-2xl px-5 py-3.5 flex items-center gap-3 transition-all ${highlightDomain === dom.id ? "ring-2 ring-primary shadow-lg" : ""}`}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${ok ? "bg-emerald-500/15 dark:bg-[#3ddc84]/12 text-emerald-600 dark:text-[#5fe3a0]" : "bg-amber-400/15 dark:bg-[#f0b429]/12 text-amber-600 dark:text-[#f3c451]"}`}>
                    {ok ? <Globe className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-[14px] m-0 text-foreground truncate">{dom.domain}</p>
                      <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-primary/20 text-primary">
                        {t("dashboard.domains.customDomainBadge")}
                      </span>
                    </div>
                    <p className="text-[12px] text-muted-foreground m-0 mt-0.5 truncate">
                      → {site ? (
                        <Link href={`/dashboard/sites/${encodeSiteId(site.id)}`} className="hover:text-primary transition-colors">
                          {site.name}
                        </Link>
                      ) : t("dashboard.domains.siteId", undefined, { id: String(dom.site_id) })}
                      {!ok && t("dashboard.domains.waitingPropagation")}
                    </p>
                  </div>
                  <span className={`text-[11px] px-2.5 py-1 rounded-full font-semibold shrink-0 ${ok ? "bg-emerald-500/15 dark:bg-[#3ddc84]/12 text-emerald-600 dark:text-[#5fe3a0]" : "bg-amber-400/15 dark:bg-[#f0b429]/12 text-amber-600 dark:text-[#f3c451]"}`}>
                    {ok ? t("dashboard.domains.active") : t("dashboard.domains.pending")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {!ok && (
                      <button onClick={() => handleVerify(dom.id)} disabled={busy}
                        className="w-8 h-8 rounded-lg border border-border bg-muted/50 text-muted-foreground flex items-center justify-center hover:text-white hover:border-border transition-colors disabled:opacity-40 cursor-pointer" title={t("dashboard.domains.checkDns")}>
                        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    <button onClick={() => handleDelete(dom.id)} disabled={busy}
                      className="w-8 h-8 rounded-lg border border-border bg-muted/50 text-muted-foreground flex items-center justify-center hover:text-red-400 hover:border-red-400/40 transition-colors disabled:opacity-40 cursor-pointer" title={t("dashboard.domains.delete")}>
                      {busy && ok ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          SECTION 2 — Custom Domain Form
      ══════════════════════════════════════════════ */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-[16px] font-bold text-foreground flex items-center gap-2 m-0">
            <Link2 className="w-4 h-4 text-primary" /> {t("dashboard.domains.connectTitle")}
          </h2>
          <p className="text-[13px] text-muted-foreground m-0 mt-1">
            {t("dashboard.domains.connectDesc")}
          </p>
        </div>

        {/* Warning if no published sites */}
        {publishedSites.length === 0 ? (
          <div className="flex items-start gap-3 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-[13px] text-amber-300 font-medium m-0">
                {t("dashboard.domains.noPublished")}
              </p>
              <p className="text-[12px] text-muted-foreground m-0 leading-relaxed">
                {t("dashboard.domains.noPublishedDesc")}{" "}
                <Link href="/dashboard/sites" className="text-primary underline underline-offset-2 hover:text-white transition-colors">
                  {t("dashboard.domains.myWebsites")}
                </Link>
                .
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAddDomain} className="space-y-5">
            {/* Website Selection */}
            <div>
              <label className="block text-[12px] font-semibold text-primary mb-1.5">
                {t("dashboard.domains.linkToSite")}
              </label>
              <CustomSelect
                value={siteId}
                onChange={setSiteId}
                options={siteOptions}
                placeholder={t("dashboard.domains.linkToSite")}
              />
            </div>

            {/* Custom Domain Input */}
            <div>
              <label className="block text-[12px] font-semibold text-primary mb-1.5">
                {t("dashboard.domains.domainAddress")}
              </label>
              <input
                type="text"
                value={domainInput}
                onChange={e => setDomainInput(e.target.value)}
                placeholder={t("dashboard.domains.domainPlaceholder")}
                className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-[14px] text-foreground outline-none focus:border-primary placeholder:text-muted-foreground"
              />
              {domainInput.trim() !== "" && (
                <p className={`text-[11px] mt-1.5 mx-0.5 font-mono ${inputValid ? "text-emerald-600 dark:text-[#5fe3a0]" : "text-[#ff8a8a]"}`}>
                  {inputValid ? t("dashboard.domains.validFormat") : t("dashboard.domains.invalidFormatHint")}
                </p>
              )}
            </div>

            {/* DNS instructions card */}
            <div className="bg-muted/30 border border-border rounded-xl px-5 py-5 space-y-4">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-primary" />
                <span className="text-[13px] font-semibold text-foreground/80">{t("dashboard.domains.dnsInstructions")}</span>
              </div>

              <div className="space-y-3.5 text-[12px] text-muted-foreground leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/5 border border-border text-[10px] text-white shrink-0 font-mono font-bold">1</span>
                  <p className="m-0">
                    {t("dashboard.domains.step1")}
                  </p>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/5 border border-border text-[10px] text-white shrink-0 font-mono font-bold">2</span>
                  <p className="m-0">
                    {t("dashboard.domains.step2")}
                  </p>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/5 border border-border text-[10px] text-white shrink-0 font-mono font-bold">3</span>
                  <div className="space-y-2 flex-1">
                    <p className="m-0">
                      {t("dashboard.domains.step3")}
                    </p>
                    <div className="bg-background border border-border/50 rounded-xl p-3.5 space-y-2">
                      <div className="grid grid-cols-3 gap-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold pb-1 border-b border-white/[0.04]">
                        <span>{t("dashboard.domains.dnsType")}</span>
                        <span>{t("dashboard.domains.dnsHost")}</span>
                        <span>{t("dashboard.domains.dnsTarget")}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 items-center font-mono text-[12px] text-foreground/80">
                        <span className="text-primary font-semibold">CNAME</span>
                        <span>www</span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate" title={CNAME_TARGET}>{CNAME_TARGET}</span>
                          <button
                            type="button"
                            onClick={handleCopy}
                            className="w-6 h-6 rounded-md border border-border bg-muted/50 text-muted-foreground flex items-center justify-center hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
                          >
                            {copied ? <Check className="w-3 h-3 text-emerald-600 dark:text-[#5fe3a0]" /> : <Copy className="w-3 h-3" />}
                          </button>
    </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground m-0 italic">
                      {t("dashboard.domains.note")}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/5 border border-border text-[10px] text-white shrink-0 font-mono font-bold">4</span>
                  <p className="m-0">
                    {t("dashboard.domains.step4")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 bg-primary/5 border border-primary/20 rounded-xl px-3.5 py-3 text-[11px] text-primary leading-relaxed">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{t("dashboard.domains.verifyHint")}</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!inputValid || submitting || !siteId}
              className={`w-full py-2.5 rounded-xl text-[14px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                !inputValid || submitting || !siteId
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              }`}
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  {t("dashboard.domains.connectBtn")}
                </>
              )}
            </button>
          </form>
        )}
      </section>

      {/* Upselling Dialog */}
      <Dialog
        open={showUpsellModal}
        onOpenChange={setShowUpsellModal}
        title={t("dashboard.domains.upsellTitle")}
        footer={upsellFooter}
      >
        <div className="space-y-4">
          <p className="text-[14px] leading-relaxed text-muted-foreground m-0">
            {t("dashboard.domains.upsellDesc")}
          </p>
          <div className="bg-muted/50 border border-border rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <span className="text-emerald-400 font-bold leading-none mt-0.5">✓</span>
              <p className="text-[13px] text-foreground m-0 leading-relaxed">
                <strong>{t("dashboard.domains.upsellBranding")}:</strong> {t("dashboard.domains.upsellBrandingDesc")}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-emerald-400 font-bold leading-none mt-0.5">✓</span>
              <p className="text-[13px] text-foreground m-0 leading-relaxed">
                <strong>{t("dashboard.domains.upsellSeo")}:</strong> {t("dashboard.domains.upsellSeoDesc")}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-emerald-400 font-bold leading-none mt-0.5">✓</span>
              <p className="text-[13px] text-foreground m-0 leading-relaxed">
                <strong>{t("dashboard.domains.upsellSsl")}:</strong> {t("dashboard.domains.upsellSslDesc")}
              </p>
            </div>
          </div>
        </div>
      </Dialog>
      </>
      )}

      {/* ── Purchaser Data Modal ─────────────────────────── */}
      {showPurchaserModal && (
        <Dialog open onOpenChange={open => { if (!open) { setShowPurchaserModal(false); setBuyingDomain(null); } }} title={t("dashboard.domains.purchaserTitle")} footer={<></>}>
          <p className="text-[12px] text-muted-foreground mb-4">{t("dashboard.domains.purchaserDesc")}</p>

          <div className="space-y-3">
            {/* Nama + Perusahaan */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">{t("dashboard.domains.purchaserName")} *</label>
                <input
                  value={purchaser.name}
                  onChange={e => setPurchaser(p => ({ ...p, name: e.target.value }))}
                  placeholder={locale === "en" ? "Full name" : "Nama lengkap"}
                  className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">{t("dashboard.domains.purchaserCompany")}</label>
                <input
                  value={purchaser.company}
                  onChange={e => setPurchaser(p => ({ ...p, company: e.target.value }))}
                  placeholder={locale === "en" ? "Business name (optional)" : "Nama usaha (opsional)"}
                  className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">{t("dashboard.domains.purchaserEmail")} *</label>
              <input
                type="email"
                value={purchaser.email}
                onChange={e => setPurchaser(p => ({ ...p, email: e.target.value }))}
                placeholder="email@domain.com"
                className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors"
              />
            </div>

            {/* Identity document (required for .id TLD variants) */}
            {requiresVerification(purchaserDomain) && (
              <div className="p-3 border border-amber-500/20 bg-amber-500/5 rounded-xl space-y-2">
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    {t("dashboard.domains.purchaserIdDoc")} *
                    <span className="text-[10px] text-primary ml-1">({identityDocLabel(tldFromDomain(purchaserDomain), locale === "en")})</span>
                  </label>
                  <input
                    value={purchaser.id_number}
                    onChange={e => setPurchaser(p => ({ ...p, id_number: e.target.value }))}
                    placeholder={t("dashboard.domains.purchaserIdPlaceholder")}
                    className="w-full bg-background border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary transition-colors"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    {t("dashboard.domains.purchaserIdSub")}
                  </p>
                </div>
                <div className="flex items-start gap-2 text-[11px] text-amber-300 leading-relaxed">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{t("dashboard.domains.verificationNotice")}</span>
                </div>
              </div>
            )}

            {/* Telepon dengan country code */}
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">{t("dashboard.domains.purchaserPhone")} *</label>
              <div className="flex gap-2">
                <div className="relative shrink-0">
                  <select
                    value={phoneCC}
                    onChange={e => setPhoneCC(e.target.value)}
                    className="appearance-none bg-muted/30 border border-border rounded-xl pl-2 pr-7 py-2 text-[13px] text-foreground outline-none focus:border-primary cursor-pointer h-full min-w-[80px]"
                  >
                    {COUNTRY_LIST.map(c => (
                      <option key={c.code} value={c.dial}>{c.flag} {c.dial}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 size-3 text-muted-foreground pointer-events-none" />
                </div>
                <input
                  value={phoneLocal}
                  onChange={e => setPhoneLocal(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder="8123456789"
                  className="flex-1 bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors min-w-0"
                />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">Format: {phoneCC}{phoneLocal || "81234567890"}</p>
            </div>

            {/* Negara */}
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Negara *</label>
              <CustomSelect
                value={purchaser.country}
                onChange={handleCountryChange}
                options={COUNTRY_LIST.map(c => ({
                  value: c.code,
                  label: `${c.flag}  ${c.name}`,
                  sublabel: c.dial,
                }))}
                size="sm"
                triggerClassName="bg-muted/30 border-border"
              />
            </div>

            {/* Alamat */}
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">{t("dashboard.domains.purchaserAddress")} *</label>
              <input
                value={purchaser.address}
                onChange={e => setPurchaser(p => ({ ...p, address: e.target.value }))}
                placeholder={locale === "en" ? "123 Main Street" : "Jl. Nama Jalan No. 1"}
                className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors"
              />
            </div>

            {/* Kode Pos → auto city + state */}
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                {t("dashboard.domains.purchaserZip")} *
                {purchaser.country === "ID" && <span className="text-[10px] text-primary ml-1">(otomatis isi kota & provinsi)</span>}
              </label>
              <div className="relative">
                <input
                  value={purchaser.zip}
                  onChange={e => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setPurchaser(p => ({ ...p, zip: val }));
                    if (val.length >= 3) {
                      lookupZip(val);
                    }
                  }}
                  onBlur={e => lookupZip(e.target.value)}
                  placeholder="55xxx"
                  maxLength={6}
                  className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors pr-8"
                />
                {zipLoading && <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-primary animate-spin" />}
                {!zipLoading && purchaser.city && <MapPin className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-emerald-500" />}
              </div>
            </div>

            {/* Kota + Provinsi */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">{t("dashboard.domains.purchaserCity")} *</label>
                <input
                  value={purchaser.city}
                  onChange={e => setPurchaser(p => ({ ...p, city: e.target.value }))}
                  placeholder={locale === "en" ? "City / Regency" : "Kota / Kabupaten"}
                  className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">{t("dashboard.domains.purchaserState")} *</label>
                <input
                  value={purchaser.state}
                  onChange={e => setPurchaser(p => ({ ...p, state: e.target.value }))}
                  placeholder={locale === "en" ? "Province" : "Provinsi"}
                  className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:bg-background transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Payment Gateway Selection */}
          {(PAYPAL_ENABLED || MIDTRANS_CLIENT_KEY) && (
            <div className="mt-4 p-3 border border-border rounded-xl bg-muted/20">
              <label className="block text-[11px] font-semibold text-muted-foreground mb-2">Gateway Pembayaran</label>
              <div className="flex gap-2">
                {MIDTRANS_CLIENT_KEY && (
                  <button
                    type="button"
                    onClick={() => setPaymentGateway("midtrans")}
                    className={`flex-1 py-2 rounded-xl text-[12px] font-semibold border transition-all ${
                      paymentGateway === "midtrans"
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/30 text-muted-foreground border-border hover:bg-muted"
                    }`}
                  >
                    Midtrans (IDR)
                  </button>
                )}
                {PAYPAL_ENABLED && (
                  <button
                    type="button"
                    onClick={() => setPaymentGateway("paypal")}
                    className={`flex-1 py-2 rounded-xl text-[12px] font-semibold border transition-all ${
                      paymentGateway === "paypal"
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/30 text-muted-foreground border-border hover:bg-muted"
                    }`}
                  >
                    PayPal (USD)
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-5">
            <button
              onClick={() => { setShowPurchaserModal(false); setBuyingDomain(null); }}
              className="flex-1 py-2 rounded-xl text-[13px] font-semibold border border-border text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={confirmBuy}
              disabled={isConfirming || !purchaser.name || !purchaser.email || !purchaser.phone || !purchaser.address || !purchaser.city || !purchaser.state || !purchaser.zip || (requiresVerification(purchaserDomain) && !purchaser.id_number.trim())}
              className="flex-1 py-2 rounded-xl text-[13px] font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isConfirming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShoppingCart className="w-3.5 h-3.5" />}
              {isConfirming ? t("dashboard.domains.buying") : t("dashboard.domains.buyBtn")}
            </button>
          </div>
        </Dialog>
      )}

      {/* ═══════════════════════════════════════════════
          REGISTRATION PROGRESS MODAL
      ══════════════════════════════════════════════ */}
      {isRegistering && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="relative mx-auto w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <div className="absolute inset-0 rounded-2xl bg-primary/20 animate-ping opacity-30" />
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-foreground">Mendaftarkan Domain...</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Sedang menghubungkan DNS dan mengaktifkan sertifikat SSL untuk{" "}
                <span className="font-semibold text-foreground underline underline-offset-2">{registeringDomain}</span>.
              </p>
            </div>
            <div className="p-3 bg-muted/30 border border-border rounded-2xl text-xs text-muted-foreground flex items-center justify-center gap-2">
              <SparkleIcon className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{locale === "en" ? "Please do not close or refresh this page." : "Mohon jangan menutup atau merefresh halaman ini."}</span>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════
          PURCHASE SUCCESS CELEBRATION MODAL
      ══════════════════════════════════════════════ */}
      {showSuccessModal && purchasedSuccessData && (
        <Dialog
          open={showSuccessModal}
          onOpenChange={(isOpen) => {
            setShowSuccessModal(isOpen);
            if (!isOpen) setPurchasedSuccessData(null);
          }}
          title={
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <SparkleIcon className="w-4 h-4" />
              <span>Registrasi Berhasil</span>
            </div>
          }
        >
          <div className="relative p-6 sm:p-8 text-center space-y-6">
            {/* Icon */}
            <div className="relative mx-auto w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mb-1">
                <SparkleIcon className="w-3.5 h-3.5" /> {locale === "en" ? "Purchase & Registration Successful" : "Pembelian & Registrasi Berhasil"}
              </div>
              <h2 className="text-xl font-bold text-foreground tracking-tight">
                {purchasedSuccessData.verificationStatus === "pending_verification"
                  ? (locale === "en" ? "Waiting for Identity Verification" : "Menunggu Verifikasi Identitas")
                  : (locale === "en" ? "Congratulations! Your Domain Is Ready to Use" : "Selamat! Domain Anda Siap Digunakan")}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {purchasedSuccessData.verificationStatus === "pending_verification"
                  ? (locale === "en" ? "The domain has been ordered and is being verified by the registrar. It will be active once identity verification is complete (1-3 business days)." : "Domain berhasil dipesan dan sedang diverifikasi oleh registrar. Domain akan aktif setelah verifikasi identitas selesai (1-3 hari kerja).")
                  : (locale === "en" ? "The domain has been successfully registered and automatically pointed to your website." : "Domain telah berhasil didaftarkan dan diarahkan ke website Anda secara otomatis.")}
              </p>
            </div>

            {/* Domain Details Card */}
            <div className="bg-muted/30 border border-border rounded-2xl p-4 text-left space-y-3.5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs text-muted-foreground font-medium">
                  {purchasedSuccessData.verificationStatus === "pending_verification" ? "Status" : "Domain Aktif"}
                </span>
                <span className={`text-sm font-bold flex items-center gap-1.5 font-mono ${purchasedSuccessData.verificationStatus === "pending_verification" ? "text-amber-500" : "text-primary"}`}>
                  <Globe className="w-4 h-4" />
                  {purchasedSuccessData.verificationStatus === "pending_verification"
                    ? "Menunggu Verifikasi"
                    : purchasedSuccessData.domain}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs text-muted-foreground font-medium">Website Terhubung</span>
                <span className="text-xs font-semibold text-foreground truncate max-w-[200px]">
                  {purchasedSuccessData.siteName}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs text-muted-foreground font-medium">Status Koneksi</span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> DNS & SSL Otomatis
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">Masa Berlaku</span>
                <span className="text-xs font-semibold text-foreground">
                  1 Tahun (Auto-Renew Aktif)
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <a
                href={`https://${purchasedSuccessData.domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <ExternalLink className="w-4 h-4" /> Buka Website
              </a>
              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  setPurchasedSuccessData(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-muted/40 border border-border text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
