import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function sha256Hex(value: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function newInviteToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export type InviteCheck =
  | { ok: true; projectId: string; projectName: string }
  | { ok: false; reason: "invalid" | "expired" | "revoked" | "inactive" };

/** Validate an invitation token server-side. Reveals nothing about the project unless valid. */
export async function checkInvite(token: string): Promise<InviteCheck> {
  const hash = await sha256Hex(token);
  const { data: inv } = await supabaseAdmin
    .from("invitations")
    .select("project_id, expires_at, revoked_at, projects(name, status)")
    .eq("token_hash", hash)
    .maybeSingle();
  if (!inv || !inv.projects) return { ok: false, reason: "invalid" };
  if (inv.revoked_at) return { ok: false, reason: "revoked" };
  if (new Date(inv.expires_at).getTime() <= Date.now()) return { ok: false, reason: "expired" };
  if (inv.projects.status !== "active") return { ok: false, reason: "inactive" };
  return { ok: true, projectId: inv.project_id, projectName: inv.projects.name };
}

export async function workerOnProject(workerId: string, projectId: string) {
  const { data } = await supabaseAdmin
    .from("project_workers")
    .select("worker_id, workers(id, email, user_id, full_name)")
    .eq("project_id", projectId)
    .eq("worker_id", workerId)
    .maybeSingle();
  return data?.workers ?? null;
}

export async function rolesOf(userId: string) {
  const { data } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId);
  return (data ?? []).map((r) => r.role);
}
