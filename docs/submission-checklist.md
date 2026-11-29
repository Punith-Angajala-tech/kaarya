# Hackathon submission checklist

Checked only where verified in this repository.

## GitHub
- [x] README, `.env.example`, Docker files, install and test instructions
- [x] Implemented vs roadmap separated
- [x] No private keys in tracked files (only publishable backend keys)
- [ ] Repository public and named `karya` — set in GitHub settings by the owner
- [ ] Licence chosen by the owner

## Docker
- [ ] `docker compose up --build` run on a machine with Docker
- Database, migrations and email are managed by Lovable Cloud, not containers

## Product (verified during development with test accounts)
- [x] Supervisor workflow, invitations, code sign-in, worker access restriction
- [x] Independent reports, matched and mismatched reconciliation, confirmation, shared receipt
- [x] Financial calculations (unit tests), guest demo isolation
- [ ] Real-microphone voice accuracy

## Video (≤ 3 min) suggested order
1. Problem in one sentence. 2. Supervisor creates project and invites worker. 3. Worker joins with code. 4. Both report by voice with a difference. 5. Clarify, both confirm, receipt. 6. Analytics.

## Pitch deck outline (≤ 30 pages, ≤ 10 MB)
Problem and users · Solution · Two-sided reconciliation · Architecture and stack · Dependencies and availability risks (managed backend, browser speech support, Gmail connector) · Costs (hosting, backend usage, email) · Go-to-market (contractors and site supervisors first) · Roadmap.
