import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      inputValidator: () => builder,
      handler: (handler: unknown) => handler,
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { emailProjectInvitations } from "@/lib/invitation-email.functions";

// Invoke the real handler through the test builder; never a real email provider.
const handler = emailProjectInvitations as unknown as (args: {
  context: { userId: string; supabase: { rpc: ReturnType<typeof vi.fn> } };
}) => Promise<{ status: string; results: unknown[]; hasMore: boolean }>;

describe("link-only invitations", () => {
  it("cannot send Gmail invitations even for an authorised supervisor", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    try {
      const result = await handler({ context: {
        userId: "00000000-0000-4000-8000-000000000001",
        supabase: { rpc: vi.fn().mockResolvedValue({ data: true, error: null }) },
      } });
      expect(result.status).toBe("disabled");
      expect(result.results).toEqual([]);
      expect(result.hasMore).toBe(false);
      expect(fetcher).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
  it("retains the supervisor gate for old endpoint callers", async () => {
    await expect(handler({ context: {
      userId: "00000000-0000-4000-8000-000000000002",
      supabase: { rpc: vi.fn().mockResolvedValue({ data: false, error: null }) },
    } })).rejects.toThrow("Supervisor access required");
  });
});