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

- `.gitignore` now ignores `.env` and `.env.*` while explicitly retaining `.env.example`. This prevents new local environment files from being added accidentally.
- The root `.env` is still tracked on the current branch. Git ignore rules do **not** untrack files already committed.
- The current tracked file was inspected: it contains Supabase URL, project ID and publishable-key values; no service-role key was present in that file. Publishable keys are designed for browser use, but the file should still be moved to deployment configuration when the hosted build is confirmed to work without it.
- The Docker image build context excludes `.env` and `.env.*`; the GitHub Actions Docker job also removes the tracked root `.env` in its isolated checkout before running Compose.
- Do not put service-role keys, passwords, OTPs, private tokens or worker data in tracked files. Removing a file in a new commit does not erase it from earlier Git history.

## Verification status

The repository now includes [GitHub Actions verification](../.github/workflows/karya-verification.yml), triggered by pushes and pull requests to `main`. It runs the Vitest suite, production build, Compose parsing without `.env`, Docker image build, container startup, and HTTP checks for the home page and `/explore`.

Previously completed checks: Docker Compose **v2.24.0** parsed the Compose configuration with `config --quiet` in an isolated directory without `.env`; **131 tests across 12 files** passed; and `git diff --check` passed. These prior results are separate from the new CI workflow.

**Docker build/startup status:** pending the first successful GitHub Actions run. Do not mark it verified based solely on configuration parsing. Check the Actions tab for the `KARYA verification` workflow and confirm both jobs pass.
