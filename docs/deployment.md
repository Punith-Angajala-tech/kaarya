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

- The root `.env` file is not tracked on the current `main` branch. The placeholder-only `.env.example` is tracked.
- `.gitignore` excludes `.env` and `.env.*`, while explicitly allowing `.env.example`.
- The Docker build context excludes local environment files. The GitHub Actions Docker job also verifies startup without a root `.env`.
- Removing a file in a new commit does not erase earlier Git history. The previously inspected `.env` contained only the Supabase URL, project ID and publishable-key value; no service-role key was found in that file. Do not commit any private credentials in future changes.
- For local backend-enabled development, copy `.env.example` to `.env` and provide the appropriate values privately. The landing page and guest demo do not require these values.

## Verification status

GitHub Actions runs the repository verification workflow on pushes and pull requests to `main`. It runs the Vitest suite and production build, validates Compose configuration without `.env`, builds the Docker image, starts the container, and checks HTTP responses for the landing page and `/explore`.

The workflow at [`.github/workflows/karya-verification.yml`](../.github/workflows/karya-verification.yml) is the source of truth for automated checks. Check the [Actions tab](https://github.com/Punith-Angajala-tech/kaarya/actions) for the status of the run corresponding to the commit being evaluated. A successful earlier run does not certify a later commit; each new push triggers a new run.

