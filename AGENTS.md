<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## KARYA project rules
- Backend is Lovable Cloud (Supabase) with TanStack Start, not the Express/Prisma/Docker stack in the original spec: the platform runs this stack only.
- Supervisor sign-in is email one-time code (signInWithOtp + verifyOtp); no passwords, per the spec.
- Supervisor data is owner-scoped by `supervisor_id = auth.uid()` RLS; reads/writes go through the browser client so RLS enforces isolation.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate).
- Shared query options and zod schemas live in `src/lib/karya.ts`.
- Status pill (`DynamicIsland`) reads `src/lib/app-status.ts` plus in-flight mutations; call `setAppStatus` only after real backend results, never to simulate.
- Nav items are added only when their page exists (no dead buttons, per spec).
- Dark theme is the default (`<html class="dark">`); user choice stored in localStorage `karya-theme`.
- OTP uses Supabase Auth email OTP (it hashes, expires, rate-limits and single-uses codes) instead of a hand-rolled OTP table; sessions are Supabase sessions, not custom cookies.
- Roles live in `user_roles` (supervisor/worker), assigned only by server functions in `src/lib/access.functions.ts`; worker↔account link (`workers.user_id`) is server-only (trigger-enforced).
- Invitations store only a SHA-256 of a 32-byte token; validation is server-side (`checkInvite`) and reveals nothing for invalid/expired/revoked links.
- Worker pages live under `src/routes/_worker/` (/worker…), supervisor pages under `_authenticated/`; each layout redirects the other role away.

- Supervisor workspace summaries use security-invoker database views and an RLS-scoped aggregate RPC; large lists are server-paginated so home never loads whole histories.
- Financial and work records are append-only; shared receipts are written only by trusted two-party confirmation logic, never by a supervisor browser, to prevent fabricated confirmations.
- Theme selection uses a shared event-synchronized hook so sidebar and settings stay consistent without reloads.
- Assignment INSERT checks use a narrow security-definer project-ownership helper to avoid recursive project/assignment SELECT policies while preserving owner isolation.
- Complete project creation uses a security-invoker transactional RPC with shared client/server schemas, owner-scoped idempotency and hash-only invitations; assignment wages/roles are snapshots to avoid rewriting prior projects.
- Worker project/history reads use explicit authenticated security-definer DTO RPCs scoped by workers.user_id; raw project SELECT stays supervisor-only so budgets cannot leak. Worker reporting RPC validates ownership and exact hours with immutable idempotent saves; local drafts are account-scoped.
- Browser speech is isolated behind the SpeechProvider interface and shared reviewed-input control; only explicitly confirmed text reaches roster matching or report fields, allowing provider replacement without changing record workflows. Wispr Flow remains optional system dictation, not a fabricated runtime API.
- Reconciliation uses authenticated database RPCs with row/advisory locks and revision-bound idempotency; originals stay in work_reports, corrections and all material transitions are append-only audit events, and only two distinct parties confirming one unchanged proposal can issue a receipt.
- Reconciliation DTOs and review screens are shared across the role-specific routes; wage amounts and calculation explanations are explicit agreement inputs, never inferred from free-text overtime policies, so unknown rates cannot become fabricated earnings.
- Supervisor financial displays use finance_project_metrics and supervisor_finance as the single numeric calculation service; assignment forecasts require explicit expected working days, and all queries share workspace invalidation so receipts, payments and edits refresh the same metrics.
- Notification centres read recipient-scoped trigger-generated events; authenticated event actors alone may dispatch fixed Gmail alerts, and recipients may check/retry only their own notices. Gmail Sent stores acceptance evidence, never recipient-delivery proof; deterministic Message-IDs reduce sequential duplicates but cannot promise atomic exactly-once sends. No email queue or email SQL infrastructure is created.
- Invitation emails validate the saved hash, active expiry and owner roster server-side, and require KARYA_PUBLIC_URL to be a published HTTPS origin; OTP remains managed Auth, never Gmail, application logs or a local Mailpit replacement.
- Payment receipt validation uses a narrow security-definer trigger with explicit authenticated supervisor ownership and a receipt row lock, because immutable receipts have no UPDATE policy and invoker FOR UPDATE cannot see them.
- Financial form saves use append_financial_record with a stable per-form UUID, owner-scoped lock and exact replay comparison, because lost responses must not duplicate immutable expenses or payments.
- Parse pending worker claims as untrusted validated storage and discard malformed values, because a corrupted draft must not block invitation recovery.
- Keep project finance details outside the lazy chart module and contain chart tooltip overflow, because charts should not block basic figures or widen mobile screens.
- Audit browser harnesses use isolated fixtures and external session files; never commit tokens or browser sessions, because evidence must not expose credentials.
- Worker record policies and DTOs use caller-scoped current assignment checks; worker mutations lock the assignment row so removal cannot race a later save or confirmation.
- Keep the former invitation-email endpoint authenticated but inert for old callers; invitation creation retains copyable links without importing outbound email code.
- Keep guest screens under /explore with literal sample data and a local unauthenticated context; never import real queries or mutations, so demo navigation cannot access production records.

- Root auth listener and /auth skip backend calls when VITE backend values are absent, because Docker evaluation must start the guest demo without a .env.
