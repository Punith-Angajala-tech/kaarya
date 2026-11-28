import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const token = z.string().trim().min(20).max(200);

/** After a supervisor verifies their code: give them the supervisor role unless they are a worker. */
export const ensureSupervisor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { rolesOf } = await import("./access.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await rolesOf(context.userId);
    if (roles.includes("worker")) return { ok: false as const, reason: "worker-account" as const };
    if (!roles.includes("supervisor")) {
      const { error } = await supabaseAdmin.from("user_roles").insert({ user_id: context.userId, role: "supervisor" });
      if (error && error.code !== "23505") throw new Error("Could not set up your supervisor account.");
    }
    return { ok: true as const };
  });

export const createInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ projectId: z.string().uuid(), days: z.number().int().min(1).max(30) }).parse(d))
  .handler(async ({ data, context }) => {
    const { newInviteToken, sha256Hex, rolesOf } = await import("./access.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!(await rolesOf(context.userId)).includes("supervisor")) throw new Error("Only supervisors can invite.");
    const { data: project } = await context.supabase.from("projects").select("id, supervisor_id, status").eq("id", data.projectId).maybeSingle();
    if (!project || project.supervisor_id !== context.userId) throw new Error("Project not found.");
    if (project.status !== "active") throw new Error("Only active projects can send invitations.");
    const raw = newInviteToken();
    const expires = new Date(Date.now() + data.days * 86400000).toISOString();
    const { error } = await supabaseAdmin.from("invitations").insert({
      project_id: project.id, supervisor_id: context.userId, token_hash: await sha256Hex(raw), expires_at: expires,
    });
    if (error) throw new Error("Could not create the invitation.");
    return { token: raw, expiresAt: expires };
  });

/** Public: validate an invitation and return the project name plus roster names for matching. */
export const openInvitation = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const { checkInvite } = await import("./access.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const inv = await checkInvite(data.token);
    if (!inv.ok) return inv;
    const { data: rows } = await supabaseAdmin
      .from("project_workers")
      .select("workers(id, full_name, preferred_language)")
      .eq("project_id", inv.projectId);
    const roster = (rows ?? []).flatMap((r) => (r.workers ? [r.workers] : []));
    return { ok: true as const, projectName: inv.projectName, roster };
  });

/** Public: confirm the email typed matches the chosen roster entry. Returns only yes/no. */
export const checkWorkerEmail = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, workerId: z.string().uuid(), email: z.string().trim().toLowerCase().email() }).parse(d))
  .handler(async ({ data }) => {
    const { checkInvite, workerOnProject } = await import("./access.server");
    const inv = await checkInvite(data.token);
    if (!inv.ok) return { ok: false as const, reason: inv.reason };
    const w = await workerOnProject(data.workerId, inv.projectId);
    if (!w || w.email.toLowerCase() !== data.email) return { ok: false as const, reason: "email-mismatch" as const };
    return { ok: true as const };
  });

/** After the worker verifies their email code: link their sign-in to the roster entry. */
export const claimWorker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ token, workerId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { checkInvite, workerOnProject, rolesOf } = await import("./access.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const inv = await checkInvite(data.token);
    if (!inv.ok) return { ok: false as const, reason: inv.reason };
    const w = await workerOnProject(data.workerId, inv.projectId);
    const email = typeof context.claims.email === "string" ? context.claims.email.toLowerCase() : "";
    if (!w || w.email.toLowerCase() !== email) return { ok: false as const, reason: "email-mismatch" as const };
    if (w.user_id && w.user_id !== context.userId) return { ok: false as const, reason: "already-claimed" as const };
    if ((await rolesOf(context.userId)).includes("supervisor")) return { ok: false as const, reason: "supervisor-account" as const };
    const { error } = await supabaseAdmin.from("workers").update({ user_id: context.userId }).eq("id", w.id);
    if (error) throw new Error("Could not link your account.");
    const r = await supabaseAdmin.from("user_roles").insert({ user_id: context.userId, role: "worker" });
    if (r.error && r.error.code !== "23505") throw new Error("Could not link your account.");
    return { ok: true as const };
  });
