"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Card, CardContent, CardHeader, EmptyState, Input, SectionTitle, SkeletonBlock, StatusBadge, CustomSelect } from "webjoz-ui";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { usePermissions } from "@/hooks/use-permissions";
import {
  createRegistrationInvitation,
  deleteUser,
  fetchRegistrationInvitations,
  fetchUsers,
  revokeRegistrationInvitation,
  updateUser,
} from "@/lib/api";
import type { RegistrationInvitation } from "@/lib/api/registration-invitations";
import { useAuthToken } from "@/lib/auth-store";
import { SectionState } from "@/lib/types";
import type { User } from "@/lib/types";
import { useConfirm } from "@/components/confirm-dialog";

export default function UsersPage() {
  const confirm = useConfirm();
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [state, setState] = useState<SectionState>(SectionState.IDLE);
  const [invites, setInvites] = useState<RegistrationInvitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("user");
  const [inviteLoading, setInviteLoading] = useState(false);
  const { role: currentRole, profile } = usePermissions();

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "20" });
    if (search) params.set("search", search);
    if (role) params.set("role", role);
    return params;
  }, [role, search]);

  const loadUsers = useCallback(async () => {
    if (!token) return;
    setState(SectionState.LOADING);
    try {
      const response = await fetchUsers(token, query);
      setUsers(response.data);
      setState(SectionState.SUCCESS);
    } catch (error) {
      setState(SectionState.ERROR);
      pushToast(error instanceof Error ? error.message : t("dashboard.users.loadFailed"), "error");
    }
  }, [pushToast, query, token, t]);

  const loadInvites = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetchRegistrationInvitations(token);
      setInvites(res.data || []);
    } catch {
      // ignore - permission may be limited
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const timeout = window.setTimeout(() => {
      void loadUsers();
      void loadInvites();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadUsers, loadInvites, token]);

  async function handleInvite() {
    if (!token || !inviteEmail.trim()) return;
    setInviteLoading(true);
    try {
      await createRegistrationInvitation(token, inviteEmail.trim(), inviteRole);
      pushToast(isEN ? "Registration invitation sent" : "Undangan pendaftaran terkirim", "success");
      setInviteEmail("");
      void loadInvites();
    } catch (error) {
      pushToast(error instanceof Error ? error.message : (isEN ? "Failed to send invitation" : "Gagal mengirim undangan"), "error");
    } finally {
      setInviteLoading(false);
    }
  }

  async function handleRevokeInvite(id: number) {
    if (!token) return;
    try {
      await revokeRegistrationInvitation(token, id);
      pushToast(isEN ? "Invitation revoked" : "Undangan dibatalkan", "success");
      void loadInvites();
    } catch (error) {
      pushToast(error instanceof Error ? error.message : (isEN ? "Failed to revoke invitation" : "Gagal membatalkan undangan"), "error");
    }
  }

  async function handleChangeRole(user: User, newRole: string) {
    if (!token || user.role === newRole) return;
    try {
      await updateUser(token, user.id, {
        name: user.name,
        email: user.email,
        role: newRole,
        is_verified: user.is_verified
      });
      pushToast(t("dashboard.users.roleUpdated", undefined, { name: user.name, role: newRole }), "success");
      void loadUsers();
    } catch {
      pushToast(t("dashboard.users.roleUpdateFailed"), "error");
    }
  }

  async function handleDeleteUser(user: User) {
    if (!token) return;
    if (!(await confirm({ title: t("dashboard.users.deleteConfirm", undefined, { name: user.name }) }))) return;
    try {
      await deleteUser(token, user.id);
      pushToast(t("dashboard.users.deleted", undefined, { name: user.name }), "success");
      void loadUsers();
    } catch (error) {
      pushToast(error instanceof Error ? error.message : t("dashboard.users.deleteFailed"), "error");
    }
  }

  const canDelete = (user: User) => {
    if (user.id === profile?.id) return false;
    if (currentRole === "superadmin") return user.role !== "superadmin";
    if (currentRole === "admin") return user.role === "user";
    return false;
  };

  const filteredUsers = users.filter((u) => u.id !== profile?.id);
  const pendingInvites = invites.filter((i) => i.status === "pending");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-border/60">
          <SectionTitle eyebrow={isEN ? "New user" : "User baru"} title={isEN ? "Invite user to register" : "Undang user untuk daftar"} />
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
          <div className="grid gap-3 md:grid-cols-[1fr_180px_auto]">
            <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder={isEN ? "Email address" : "Alamat email"} type="email" />
            <CustomSelect
              value={inviteRole}
              onChange={setInviteRole}
              options={[
                { value: "user", label: t("dashboard.settings.roleUser") },
                { value: "sales", label: t("dashboard.settings.roleSales") },
                { value: "admin", label: t("dashboard.settings.roleAdmin") },
                ...(currentRole === "superadmin" ? [{ value: "superadmin", label: t("dashboard.settings.roleSuperadmin") }] : []),
              ]}
              size="sm"
              className="w-full"
            />
            <Button onClick={() => void handleInvite()} disabled={inviteLoading || !inviteEmail.trim()}>
              {inviteLoading ? (isEN ? "Sending..." : "Mengirim...") : (isEN ? "Send invite" : "Kirim undangan")}
            </Button>
          </div>
          {pendingInvites.length > 0 && (
            <div className="grid gap-2">
              {pendingInvites.map((inv) => (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <div>
                    <div className="text-sm font-medium">{inv.email}</div>
                    <div className="text-xs text-muted-foreground">{inv.role} · {isEN ? "expires" : "kedaluwarsa"} {new Date(inv.expires_at).toLocaleDateString(locale === "id" ? "id-ID" : "en-US")}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={inv.status} />
                    <Button variant="outline" size="sm" className="rounded-xl h-8" onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/register-invitations/${inv.token}`);
                      pushToast(isEN ? "Invite link copied" : "Link undangan disalin", "success");
                    }}>
                      {isEN ? "Copy link" : "Salin link"}
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-xl h-8" onClick={() => void handleRevokeInvite(inv.id)}>
                      {isEN ? "Revoke" : "Batalkan"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border/60">
          <SectionTitle eyebrow={state} title={t("dashboard.users.title")} action={<Button onClick={() => void loadUsers()}>{t("dashboard.users.refresh")}</Button>} />
        </CardHeader>
        <CardContent className="grid gap-4 pt-6 md:grid-cols-2">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("dashboard.users.searchPlaceholder")} />
          <Input value={role} onChange={(event) => setRole(event.target.value)} placeholder={t("dashboard.users.rolePlaceholder")} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border/60">
          <SectionTitle eyebrow={String(filteredUsers.length)} title={t("dashboard.users.adminVisibleTitle")} />
        </CardHeader>
        <CardContent className="pt-6">
        {state === SectionState.LOADING ? (
          <div className="grid gap-3">
            <SkeletonBlock className="h-20" />
            <SkeletonBlock className="h-20" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState text={t("dashboard.users.emptyDesc")} />
        ) : (
          <div className="grid gap-3">
            {filteredUsers.map((user) => (
              <div key={user.id} className="rounded-3xl border border-border/70 bg-muted/35 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-lg font-semibold">{user.name}</div>
                    <div className="mt-1 text-sm text-muted-foreground">{user.email}</div>
                    {user.created_at && (
                      <div className="mt-1 text-xs text-muted-foreground/70">
                        {new Date(user.created_at).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex gap-2 mr-2">
                      <StatusBadge status={user.role} />
                      <StatusBadge status={user.is_verified ? "verified" : "unverified"} />
                    </div>
                    <CustomSelect
                      value={user.role || "user"}
                      onChange={(val) => void handleChangeRole(user, val)}
                      options={[
                        { value: "user", label: t("dashboard.settings.roleUser") },
                        { value: "sales", label: t("dashboard.settings.roleSales") },
                        { value: "admin", label: t("dashboard.settings.roleAdmin") },
                        ...(currentRole === "superadmin" ? [{ value: "superadmin", label: t("dashboard.settings.roleSuperadmin") }] : []),
                        ...(!["user", "sales", "admin", "superadmin"].includes(user.role)
                          ? [{ value: user.role, label: user.role }]
                          : []),
                      ]}
                      size="sm"
                      className="w-32"
                    />
                    {canDelete(user) && (
                      <Button
                        variant="destructive"
                        size="sm"
                        className="rounded-xl h-9"
                        onClick={() => void handleDeleteUser(user)}
                      >
                        {t("dashboard.users.delete")}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </CardContent>
      </Card>
    </div>
  );
}
