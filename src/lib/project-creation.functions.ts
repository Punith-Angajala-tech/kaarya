import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { completeProjectRequestSchema } from "@/lib/karya";

export const prepareProjectInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "supervisor" });
    if (error || !allowed) throw new Error("Only supervisors can create projects.");
    const { newInviteToken } = await import("./access.server");
    return { token: newInviteToken() };
  });

export const createCompleteProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => completeProjectRequestSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { sha256Hex } = await import("./access.server");
    const { data: saved, error } = await context.supabase.rpc("create_project_with_roster", {
      _request_id: data.requestId,
      _project: data.project,
      _token_hash: await sha256Hex(data.invitationToken),
    });
    if (error) {
      if (error.code === "22023") throw new Error(error.message);
      if (error.code === "23505") throw new Error("A worker with this email is already registered. Check their registered name and try again.");
      throw new Error("The project could not be saved. Your details are still here; please try again.");
    }
    const result = z.object({ project_id: z.string().uuid(), invitation_id: z.string().uuid(), expires_at: z.string(), replayed: z.boolean() }).parse(saved);
    // App email sending is intentionally blocked until an owned sender domain is configured.
    // Never mark the confirmation as sent based on the project save alone.
    return { projectId: result.project_id, invitationId: result.invitation_id, expiresAt: result.expires_at, emailStatus: "not_configured" as const };
  });