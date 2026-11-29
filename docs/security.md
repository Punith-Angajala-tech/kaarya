# Security

| Control | Implementation |
| --- | --- |
| Sign-in | Managed email one-time codes (`signInWithOtp` / `verifyOtp`), no passwords |
| Invitations | SHA-256 hash of 32-byte token stored; server-side `checkInvite`; expiry and revocation; uniform invalid response |
| Identity match | Verified email + roster name must match before a worker is linked |
| Roles | `user_roles` table, assigned only by server functions in `src/lib/access.functions.ts` |
| Data isolation | RLS `supervisor_id = auth.uid()`; worker reads via security-definer RPCs scoped by `workers.user_id` and current assignment |
| Removal | Removing an assignment revokes the worker's access to that project's records (migration 0020) |
| Integrity | Append-only reports, payments, expenses; receipts only from two-party confirmation; idempotent saves with locks |
| Guest | `/explore` uses literal sample data and no backend calls |
| Secrets | Only publishable keys in client code; Gmail connector keys are server-only |

Open item: supervisor self-registration is intentionally open (owner decision).
