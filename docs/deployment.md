# Deployment and Docker

## Hosted
The published app is https://kaarya.lovable.app, built and served by Lovable with the managed Lovable Cloud backend (one backend serves preview and published app).

## Docker (local evaluation)
Prerequisites: Docker Desktop installed and running, with **Docker Compose v2.24.0+**. Linux users may instead use Docker Engine with a running daemon and the Compose plugin v2.24.0+. Check `docker compose version`. The minimum version is required for `env_file.required: false`, which allows startup without `.env`.

Run from the repository root:

```bash
docker compose up --build
```

This builds `Dockerfile` and starts one service, `web`, on port 8080. Open **http://localhost:8080** for the landing page and **http://localhost:8080/explore** for the guest demo. Neither requires backend credentials or real API keys. Authentication and persisted operations require managed backend configuration; optionally copy `.env.example` to `.env` and fill in the public connection values. Never replace publishable values with private credentials.

| Item | Behaviour |
| --- | --- |
| Stages | `deps` installs from `bun.lock`; `runtime` copies sources and runs as the non-root `bun` user |
| Health check | `wget` on `http://127.0.0.1:8080/` every 15 s after a 40 s start period |
| Privileges | `no-new-privileges`, no privileged mode |
| Config | Optional `.env` (see `.env.example`). Without it the home page and guest demo (`/explore`) work; sign-in, projects, reports, receipts and alerts need the managed backend and show a notice instead |
| Database | Managed Lovable Cloud; no local volume |
| Migrations | Applied on the backend from `drizzle/migrations/` in order; the container does not run them |
| Email | Sign-in codes come from the managed auth service; Mailpit is not used because there is no app SMTP path |
| Shutdown | `docker compose down` (add `--rmi local` to remove the image) |

Why no local database: KARYA's rules live in Postgres RLS policies, triggers and RPCs plus managed Auth. A hand-built local stand-in would behave differently and could be mistaken for the real system.

The container runs the Vite dev server for reliability; the production build targets an edge runtime that Lovable hosts. This is a **local evaluation setup, not a production-ready deployment**.

## Environment-file hygiene

`.dockerignore` excludes `.env` and `.env.*` from the image build context while retaining `.env.example`. Lovable blocks changes to `.gitignore` and untracking the root `.env`, because published builds require committed configuration. Both remain unchanged, and `.env.example` remains tracked. Full Git environment-file hygiene is therefore blocked by the platform; the local `.env` copy is preserved and no credentials have been replaced. Never put private credentials in tracked files. Ignoring a file does not remove existing Git history.

## Verification status

For this compliance update, Docker Compose **v2.24.0** successfully parsed the configuration with `config --quiet` in an isolated directory containing no `.env`. The existing Vitest suite passed **131 tests across 12 files**, and `git diff --check` passed. These checks do not build or start a container.

The earlier app-only check without backend values loaded the home page, guest demo and sign-in notice without page errors; it was not a Docker test. Docker startup must not be described as verified until `docker compose up --build` completes successfully and the app responds at http://localhost:8080. No Docker Engine/daemon is available in this environment, so a real image build and startup remain unverified.
