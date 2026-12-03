import { request } from "./client";

export interface RegistrationInvitation {
  id: number;
  email: string;
  role: string;
  token: string;
  status: string;
  expires_at: string;
  created_at: string;
}

export async function createRegistrationInvitation(token: string | null, email: string, role: string) {
  return request<RegistrationInvitation>("/admin/registration-invitations", {
    method: "POST",
    body: JSON.stringify({ email, role }),
  }, token ?? undefined);
}

export async function fetchRegistrationInvitations(token: string | null) {
  return request<RegistrationInvitation[]>("/admin/registration-invitations", {}, token ?? undefined);
}

export async function revokeRegistrationInvitation(token: string | null, id: number) {
  return request<null>(`/admin/registration-invitations/${id}`, { method: "DELETE" }, token ?? undefined);
}

export async function fetchRegistrationInvitationByToken(token: string) {
  return request<{ email: string; role: string; expires_at: string }>(`/registration-invitations/${encodeURIComponent(token)}`, { method: "GET" });
}

export async function acceptRegistrationInvitation(token: string, name: string, password: string) {
  return request<{ access_token: string }>(`/registration-invitations/${encodeURIComponent(token)}/accept`, {
    method: "POST",
    body: JSON.stringify({ name, password }),
  });
}
