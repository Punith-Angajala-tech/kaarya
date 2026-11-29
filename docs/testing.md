# Testing

```bash
bun run test   # Vitest
```
Latest run: 12 files, 131 tests passed.

| Suite | Covers |
| --- | --- |
| finance.test.ts | Pending wages, projected and actual results, unknown inputs |
| reconciliation.test.ts | Work value and agreement schemas, exact numbers |
| worker-report.test.ts | Worker report validation, drafts |
| otp-controls.test.tsx | 6-digit codes, 60 s resend cooldown, duplicate request lock |
| invitation-policy.test.ts | Invitation link rules |
| name-match.test.ts | Roster name verification |
| speech.test.tsx | Speech provider errors, script mismatch, review flow |
| guest-isolation.test.tsx | Guest screens never use real data |
| project-creation.test.ts | Project creation schema and idempotency |
| notification-email.test.ts | Alert copy and dispatch rules |
| audit-reliability.test.ts | Retry-safe financial records |
| app-routing.test.tsx | Route guards |

Browser audits (`src/test/audit/*.py`, Python Playwright) were run during development against isolated test accounts: worker removal, security probes, responsive layouts, chart resizing, performance. They need session files kept outside the repository.

Not automatically testable here: real microphone recognition quality, Gmail delivery to inboxes, Docker startup.
