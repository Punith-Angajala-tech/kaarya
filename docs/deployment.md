# Deployment and Docker

## Hosted
The published app is https://kaarya.lovable.app, built and served by Lovable with the managed Lovable Cloud backend (one backend serves preview and published app).

## Docker (local evaluation)
`docker compose up --build` builds `Dockerfile` and starts one service, `web`, on port 8080.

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

The container runs the Vite dev server for reliability; the production build targets an edge runtime that Lovable hosts.

Status: the app was started without any backend values and the home page, guest demo and sign-in notice loaded with no page errors. `docker compose up --build` itself has not been run here (no Docker daemon available). Verify with `docker compose up --build` then open http://localhost:8080.
