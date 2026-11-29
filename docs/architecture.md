# Architecture

Single TanStack Start application (no separate frontend/backend repos).

- **Pages:** `src/routes` — public (`/`, `/auth`, `/join`, `/explore`), supervisor (`_authenticated`), worker (`_worker`, `/worker…`). Each signed-in layout redirects the other role away.
- **Client data:** TanStack Query options and Zod schemas in `src/lib` (`karya.ts`, `reconciliation.ts`, `worker-queries.ts`, `finance.ts`).
- **Server functions:** `access.functions.ts` (roles, invitations, join), `project-creation.functions.ts`, `notifications.functions.ts`, with helpers in `*.server.ts`.
- **Database:** 21 migrations in `drizzle/migrations` defining tables (projects, workers, assignments, invitations, work_reports, reconciliations, receipts, payments, expenses, revenue, notifications, user_roles), RLS, triggers, views and RPCs.
- **Voice:** `SpeechProvider` interface (`src/lib/speech.ts`) with a browser implementation; reviewed-input controls in `voice-input.tsx`.
- **Status pill:** `dynamic-island.tsx` reflects real request state only.

See the README for diagrams.
