import { z } from "zod";

const pendingClaimSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  workerId: z.string().uuid(),
});

/** Browser storage is untrusted and may contain stale or corrupted values. */
export function parsePendingClaim(value: string | null) {
  if (!value) return null;
  try {
    const result = pendingClaimSchema.safeParse(JSON.parse(value));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}