# KARYA

**Every effort deserves recognition.**

KARYA is a voice-first work and wage transparency platform for construction workers and supervisors. Each side reports the day's work independently, in Telugu, Hindi, Tamil or English; KARYA compares the two reports, flags differences for clarification, and issues a shared work receipt only after both people confirm the same record.

Built for the **Scaler × Wispr Flow Hackathon**.

**Live app:** https://kaarya.lovable.app · **Guest demo (no account):** https://kaarya.lovable.app/explore

## Contents

- [Problem](#problem)
- [Solution](#solution)
- [Application workflow](#application-workflow)
- [Two-Sided Voice Reconciliation Engine](#two-sided-voice-reconciliation-engine)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Business rules and calculations](#business-rules-and-calculations)
- [Languages and Wispr Flow](#languages-and-wispr-flow)
- [Repository structure](#repository-structure)
- [Local development](#local-development)
- [Environment variables](#environment-variables)
- [Docker](#docker)
- [Testing](#testing)
- [Continuous integration](#continuous-integration)
- [Security and privacy](#security-and-privacy)
- [Implemented vs roadmap](#implemented-vs-roadmap)
- [Hackathon context](#hackathon-context)
- [Credits and licence](#credits-and-licence)

## Problem

- Workers and supervisors on Indian construction sites often speak different languages.
- Attendance, hours, overtime and tasks are kept in paper registers, chats or verbal agreements.
- Only one party usually writes the record, so the other has nothing to compare against.
- When wages are disputed there is no shared, timestamped account of what both sides said.

## Solution

| Supervisor | Worker |
| --- | --- |
| Create projects with budget, expected revenue, dates and work conditions | Join a project through a one-time invitation link |
| Build a worker roster with wage rate and role per assignment | Verify the registered email with a 6-digit code |
| Generate, copy and revoke invitation links | Choose a preferred language (te / hi / ta / en) |
| Submit an independent daily report per worker | Submit their own daily report by voice or typing |
| Review discrepancies and confirm agreed values | Review, clarify, confirm or dispute |
| Record expenses, revenue and wage payments | See attendance, earnings, payments and receipts |
| Analytics: earned wages, paid, pending, projected vs actual | Shared receipts downloadable as text |

A guest mode at `/explore` shows both dashboards with clearly labelled sample data and never touches real records.

## Application workflow

```mermaid
flowchart TD
    A["Open KARYA"] --> B{"Choose access"}
    B --> C["Sign in with email + 6-digit code"]
    B --> D["Explore demo (sample data only)"]
    C --> E["Supervisor dashboard"]
    E --> F["Create project + work conditions"]
    F --> H["Add workers to roster (wage, role)"]
    H --> I["Generate invitation link (copy & share)"]
    I --> J["Worker opens /join link"]
    J --> K["Server validates token hash, expiry, revocation"]
    K --> L["Worker verifies registered email with code"]
    L --> M["Worker dashboard"]
    M --> N["Worker submits daily report"]
    E --> O["Supervisor submits independent report"]
    N --> P["Reconciliation engine"]
    O --> P
    P --> Q{"Values identical?"}
    Q -->|Yes| R["Matched: awaiting both confirmations"]
    Q -->|No| S["Discrepancy detected"]
    S --> T["Clarification + proposed agreement"]
    T --> U{"Both parties confirm same proposal?"}
    U -->|No| T2["Disputed / revised"]
    T2 --> T
    U -->|Yes| V["Shared work receipt issued"]
    R --> U
    V --> W["Earned wages + payments update"]
    W --> X["History, notifications, analytics"]
```

## Two-Sided Voice Reconciliation Engine

1. **Worker report** – the worker records attendance (`present` / `half_day` / `absent`), exact hours, overtime hours and tasks, by voice or text. Voice text is shown for review and only explicitly confirmed text is saved (`src/components/karya/worker-report-form.tsx`).
2. **Supervisor report** – the supervisor files their own report for the same worker and date (`src/components/karya/independent-report.tsx`).
3. **Association** – reports are keyed by project, assignment (worker) and work date. Saves are idempotent and originals in `work_reports` are never updated.
4. **Comparison** – database RPCs (migrations `0011`–`0013`) compare attendance, hours, overtime and tasks. Any difference yields `discrepancy_detected`; KARYA never decides who is right.
5. **Clarification** – either party adds clarification notes and proposes agreed values, including explicit agreed wages and a written wage calculation (`agreementSchema` in `src/lib/reconciliation.ts`).
6. **Confirmation** – a receipt is issued only when two distinct parties confirm one unchanged proposal revision. A changed proposal resets confirmations. Disputes stay distinguishable.
7. **Receipt** – written by trusted database logic, never by a browser; both sides can view and download it.

States: `awaiting_worker_report → awaiting_supervisor_report → comparing → matched | discrepancy_detected → awaiting_clarification → awaiting_confirmation → confirmed | disputed → resolved` (plus `cancelled`).

```mermaid
sequenceDiagram
    participant W as Worker
    participant S as Supervisor
    participant K as Reconciliation RPCs
    participant D as Database
    W->>K: Submit independent report
    K->>D: Insert original worker report (immutable)
    S->>K: Submit independent report
    K->>D: Insert original supervisor report (immutable)
    K->>K: Lock rows, compare fields
    alt Values identical
        K->>D: Status matched + audit event
    else Difference found
        K->>D: Status discrepancy_detected + audit event
        W->>K: Clarify / propose agreement
        S->>K: Review / revise proposal
        K->>D: Append correction + audit events
    end
    W->>K: Confirm proposal revision N
    S->>K: Confirm proposal revision N
    K->>D: Issue shared receipt (two distinct confirmers)
    K-->>W: Receipt + notification
    K-->>S: Receipt + notification
```

**Limitations:** comparison is exact-value, not fuzzy; free-text overtime policies are never turned into money; there is no automated translation between the two parties' notes.

## Architecture

```mermaid
flowchart TB
    subgraph UI["Browser (React)"]
        W["Worker dashboard /worker"]
        S["Supervisor dashboard"]
        G["Guest demo /explore (local sample data)"]
    end
    subgraph VOICE["Voice input"]
        WF["Wispr Flow system dictation (any text field)"]
        BS["Browser Web Speech API (SpeechProvider)"]
    end
    subgraph SERVER["TanStack Start server functions"]
        ACC["Access + invitations"]
        PC["Project creation"]
        NOTE["Notification email dispatch"]
    end
    subgraph CLOUD["Lovable Cloud"]
        AUTH["Auth: email one-time codes"]
        DB[("Postgres + RLS")]
        RPC["RPCs: reports, reconciliation, receipts, finance"]
    end
    GMAIL["Connected Gmail (alerts only)"]
    W --> VOICE
    S --> VOICE
    W --> AUTH
    S --> AUTH
    W --> RPC
    S --> RPC
    S --> DB
    W --> SERVER
    S --> SERVER
    SERVER --> DB
    RPC --> DB
    NOTE --> GMAIL
```

## Technology stack

| Layer | Technology | Why |
| --- | --- | --- |
| Framework | TanStack Start (React 19, file routes, server functions), Vite | Typed routing and server functions in one app |
| UI | Tailwind CSS v4, Radix/shadcn primitives, Lucide icons, `motion` | Accessible components, mobile-first glass theme |
| Data fetching | TanStack Query | Caching, shared invalidation across finance views |
| Validation | Zod (shared client/server schemas) | Same rules in browser and database calls |
| Backend | Lovable Cloud (Postgres, Auth, RLS, SQL RPCs) | Managed database with row-level isolation |
| Voice | Web Speech API behind `SpeechProvider`; Wispr Flow dictation | Swappable provider, works in any input |
| Email | Connected Gmail via connector gateway (alerts) | Uses the owner's existing account |
| Charts | Recharts (lazy loaded) | Charts never block basic figures |
| Tests | Vitest + Testing Library; Python Playwright audit scripts | Unit rules + real browser checks |

## Business rules and calculations

From `src/lib/finance.ts` and the `finance_project_metrics` / `supervisor_finance` database views:

- **Pending wages** = confirmed earned wages − recorded payments (unknown if earned is unknown).
- **Projected result** = expected revenue − projected wages − other projected costs; unknown if any input is unknown.
- **Actual result** = recorded revenue − confirmed earned wages − recorded expenses; unknown without revenue.
- Budget is never treated as revenue. Forecasts need explicit expected working days.
- Earned wages come only from confirmed receipts; payments are cash movements recorded separately.
- All figures are deterministic arithmetic — no machine learning.

## Languages and Wispr Flow

- **Dictation:** Wispr Flow runs as system-level dictation, typing into whichever KARYA field has focus. There is no Wispr SDK call inside the app.
- **In-app speech:** the browser Web Speech API with `en-IN`, `te-IN`, `hi-IN`, `ta-IN` locales (`src/lib/speech.ts`), with script-mismatch warnings.
- **Review:** recognised text is always shown for correction; nothing is saved until confirmed. Spoken readback is available.
- **Translation:** not implemented (roadmap). Interface text is localised in four languages.

## Repository structure

```text
.
├── src/
│   ├── routes/               # Pages (file-based routing)
│   │   ├── index.tsx         # Landing + welcome popup
│   │   ├── auth.tsx          # Email + 6-digit code sign-in
│   │   ├── join.tsx          # Worker invitation acceptance
│   │   ├── _authenticated/   # Supervisor pages (dashboard, projects, workers, history, analytics, reconciliation, notifications, settings)
│   │   ├── _worker/          # Worker pages under /worker
│   │   └── explore/          # Guest demo with sample data
│   ├── components/karya/     # Product components (forms, voice, reconciliation, finance, guest)
│   ├── components/ui/        # Shared UI primitives
│   ├── lib/                  # Queries, schemas, server functions (*.functions.ts), server helpers (*.server.ts)
│   ├── integrations/supabase # Generated backend client and types
│   └── test/                 # Vitest suites + Playwright audit scripts (test/audit)
├── drizzle/migrations/       # 21 ordered SQL migrations (schema, RLS, RPCs, views)
├── drizzle/schema.ts         # Schema reference
├── docs/                     # Architecture, security, testing, deployment, audits
├── Dockerfile, docker-compose.yml, .dockerignore, .env.example
└── AGENTS.md, roadmap.md
```

## Environment variables

The variable names below match [`.env.example`](.env.example). Copy that file to `.env` only when you need to configure a local connection to the managed backend:

```bash
cp .env.example .env
```

| Variable | Required? | Purpose and handling |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | For browser-side backend features | Managed Supabase-compatible backend URL exposed to the browser. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | For browser-side backend features | Publishable client key. It is designed for browser use; database access must still be protected by backend authorization and RLS. |
| `VITE_SUPABASE_PROJECT_ID` | For browser-side backend features | Managed backend project identifier. |
| `SUPABASE_URL` | For server-side backend features | Same managed backend URL for server-side code. |
| `SUPABASE_PUBLISHABLE_KEY` | For server-side backend features | Publishable client key used by server-side code; this is not a service-role key. |
| `SUPABASE_PROJECT_ID` | For server-side backend features | Same managed backend project identifier for server-side code. |
| `KARYA_EMAIL_PROVIDER` | Optional | Selects the notification email provider; the example uses `gmail`. |
| `GOOGLE_MAIL_API_KEY` | Optional; only for configured Gmail alerts | Server-side credential for the optional Gmail notification integration. Keep it private and never put it in browser code or Git. |
| `LOVABLE_API_KEY` | Optional; only where the Lovable integration is configured | Server-side integration credential. Keep it private and never put it in browser code or Git. |
| `KARYA_PUBLIC_URL` | Optional | Public HTTPS origin used when constructing links in notification emails. |

**Fresh-clone / Docker evaluation:** no `.env`, backend credentials or real API keys are needed to start the container, load the landing page, or use the sample-data guest demo at `/explore`. Authentication and persisted application operations require valid managed-backend configuration. Optional Gmail alerts require their separately configured integration credentials.

Use real values only in your private local `.env` or the deployment platform's environment-variable settings. Never commit `.env`, private API keys, service-role keys, database passwords, access tokens, OTPs or worker data. The committed `.env.example` contains placeholders and documents the expected variable names.

## Local development

Prerequisites: [Bun](https://bun.sh) 1.2+ (or Node 22). Managed backend configuration is optional for the landing page and guest demo; authentication and persisted operations require it.

```bash
git clone <https://github.com/Punith-Angajala-tech/kaarya.git> karya && cd karya
# optional: cp .env.example .env, then fill in managed backend values
bun install
bun run dev                   # http://localhost:8080
```

Database: the schema is applied on the managed backend from `drizzle/migrations/` in numeric order. To stand up your own backend, run those SQL files in order against an empty Supabase-compatible Postgres project.

Without backend values, the landing page and `/explore` guest demo still work; sign-in shows a configuration notice. Sign-in codes are delivered by the backend's auth email service.

## Docker

Prerequisites: **Docker Desktop installed and running**, with **Docker Compose v2.24.0 or newer**. On Linux, Docker Engine with a running daemon and the Compose plugin v2.24.0+ is also supported. Check `docker compose version`; v2.24.0 is the minimum because `env_file.required: false` makes `.env` optional.

```bash
docker compose up --build
```

Open **http://localhost:8080** for the landing page or **http://localhost:8080/explore** for the guest demo. Neither requires backend credentials or real API keys. Optionally copy `.env.example` to `.env` and fill in managed backend configuration for authentication and persisted operations. Stop with `docker compose down`.

**Local evaluation only, not production-ready.** Docker startup is **not verified** until `docker compose up --build` actually builds and starts the app successfully. Configuration parsing alone is not a Docker build or startup test; see the verification status in [`docs/deployment.md`](docs/deployment.md).

The image (multi-stage, non-root `bun` user, health check on `/`) runs the web app only. KARYA's database, authentication and sign-in emails are provided by managed Lovable Cloud, so there is deliberately **no local Postgres or Mailpit container** — faking one would not reproduce RLS, RPCs or managed OTP. Data persistence and migrations are therefore handled by the backend, not Docker volumes. See [`docs/deployment.md`](docs/deployment.md).

## Testing

```bash
bun run test     # 131 Vitest tests across 12 files
bun run build    # production build
```

Suites cover finance formulas, reconciliation schemas, OTP controls, invitation policy, name matching, speech handling, worker reporting, guest isolation and routing. Browser audit scripts in `src/test/audit/` exercise worker removal, security probes, responsiveness and performance using isolated fixtures. Details: [`docs/testing.md`](docs/testing.md).

## Continuous integration

GitHub Actions runs on pushes and pull requests to `main`:

- Unit tests and production build using locked Bun dependencies.
- Docker Compose configuration validation with no `.env`.
- Docker image build and container startup, followed by HTTP checks for the landing page and `/explore`.
- The Docker job removes the repository's tracked root `.env` in its isolated runner before building. No real backend credentials are required for this smoke test.

See [`.github/workflows/karya-verification.yml`](.github/workflows/karya-verification.yml) and the [deployment verification notes](docs/deployment.md). A green workflow run is the evidence for CI checks; local Compose parsing alone is not evidence of a successful image build.

## Security and privacy

- Sign-in uses managed email one-time codes (hashed, expiring, rate-limited, single-use).
- Invitations store only a SHA-256 hash of a 32-byte token; invalid, expired and revoked links reveal nothing.
- Joining requires the verified email and name to match the supervisor's roster entry.
- Roles live in `user_roles`, assigned only by server functions; the worker↔account link is trigger-protected.
- Row-level security scopes supervisor data to `supervisor_id = auth.uid()`; workers read through scoped RPCs that hide budgets.
- Removed workers immediately lose access to that project's records; history is kept for the supervisor.
- Financial and work records are append-only; receipts are written only by two-party confirmation logic.
- Guest mode imports no real queries.
- Only publishable keys appear in client code; never commit `.env` files with private keys, worker data or codes.

Known limitation: supervisor registration is open by owner choice. See [`docs/security.md`](docs/security.md).

## Implemented vs roadmap

**Implemented and tested** (unit tests and/or browser checks): email-code sign-in, project creation, roster, invitations with revocation, worker join, worker daily reports with offline drafts, supervisor independent reports, reconciliation with discrepancies and two-party confirmation, shared receipts, expenses/revenue/payments, finance analytics, notification centres, four-language UI and reviewed speech input, guest demo, worker access revocation.

**Implemented, partly verified:** Gmail notification alerts (depend on the connected account); physical-microphone speech accuracy (browser tests used mocked speech).

**Planned:** translation assistance, more languages, Google Maps location and geofencing, transactional email automation, approval-based agentic mode, deeper financial intelligence, approval-only supervisor registration.

## Hackathon context

KARYA targets the Scaler × Wispr Flow Hackathon. Its differentiator is **two-sided reporting**: neither party's word is the record until both confirm the same values. Judges can evaluate it at `/explore` without an account, or sign up with an email address to try the real supervisor and worker flows.



