"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuthReady, useAuthToken, persistAuthSession } from "@/lib/auth-store";
import { acceptRegistrationInvitation, fetchRegistrationInvitationByToken } from "@/lib/api";
import { Button, Input, Label } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import { CheckCircle, Loader2, XCircle, Mail } from "lucide-react";

type PageStatus = "loading" | "form" | "accepting" | "success" | "error";

function getErrorMessage(err: unknown, fallback: string) {
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg) return msg;
  }
  return fallback;
}

export default function AcceptRegistrationInvitationPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const authReady = useAuthReady();
  const authToken = useAuthToken();
  const [status, setStatus] = useState<PageStatus>("loading");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!authReady || !token) return;
    if (authToken) {
      router.replace("/dashboard");
      return;
    }
    let cancelled = false;
    fetchRegistrationInvitationByToken(token)
      .then((res) => {
        if (cancelled) return;
        setEmail(res.data?.email || "");
        setStatus("form");
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus("error");
        setMessage(getErrorMessage(err, isEN ? "Invitation is invalid or expired" : "Undangan tidak valid atau sudah kedaluwarsa"));
      });
    return () => { cancelled = true; };
  }, [authReady, authToken, token, router, t]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (password !== confirmPassword) {
      setMessage(t("dashboard.team.passwordMismatch"));
      return;
    }
    setStatus("accepting");
    setMessage("");
    try {
      const res = await acceptRegistrationInvitation(token, name, password);
      const accessToken = res.data?.access_token;
      if (accessToken) persistAuthSession(email, accessToken);
      setStatus("success");
      setMessage(isEN ? "Account created successfully." : "Akun berhasil dibuat.");
      setTimeout(() => router.push("/dashboard"), 1500);
    } catch (err) {
      setStatus("form");
      setMessage(getErrorMessage(err, isEN ? "Failed to create account" : "Gagal membuat akun"));
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center space-y-6">
        {status === "loading" && (
          <>
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <p className="text-muted-foreground">{t("dashboard.team.loadingInvitation")}</p>
          </>
        )}
        {status === "form" && (
          <form onSubmit={handleSubmit} className="space-y-5 text-left">
            <div className="text-center space-y-2">
              <Mail className="h-12 w-12 mx-auto text-primary" />
              <h1 className="text-2xl font-bold">{isEN ? "Webjoz Registration Invitation" : "Undangan Daftar Webjoz"}</h1>
              <p className="text-muted-foreground text-sm">{isEN ? "Create an account for" : "Buat akun untuk"} <span className="font-medium text-foreground">{email}</span></p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("dashboard.team.yourName")}</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">{t("dashboard.team.passwordLabel")}</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">{t("dashboard.team.confirmPasswordLabel")}</Label>
              <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
            </div>
            {message && <p className="text-sm text-destructive text-center">{message}</p>}
            <Button type="submit" className="w-full">{isEN ? "Create Account" : "Buat Akun"}</Button>
          </form>
        )}
        {status === "accepting" && (
          <>
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <p className="text-muted-foreground">{t("dashboard.team.creatingAccount")}</p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle className="h-12 w-12 mx-auto text-green-500" />
            <h1 className="text-2xl font-bold">{isEN ? "Success" : "Berhasil"}</h1>
            <p className="text-muted-foreground">{message}</p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="h-12 w-12 mx-auto text-destructive" />
            <h1 className="text-2xl font-bold">{t("dashboard.team.inviteFailed")}</h1>
            <p className="text-muted-foreground">{message}</p>
            <Button onClick={() => router.push("/login")} variant="outline">{t("dashboard.team.goToLogin")}</Button>
          </>
        )}
      </div>
    </div>
  );
}
