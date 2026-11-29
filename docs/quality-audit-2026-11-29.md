# KARYA quality audit — 29 November 2026

## Verdict
**Not release-complete.** The tested signed-in supervisor and worker work/receipt/payment flows pass, but full email-code sign-in, physical-device voice behavior, production performance, and unresolved security policies prevent an overall completion claim.

The supplied `src/pages/Index.tsx` diagnostic references a file that does not exist in this TanStack application. Current preview checks report **build OK**.

## Executed checks

| Check | Result and evidence |
|---|---|
| Unit/component suite | **121 passed, 0 failed**, nine test files, final run 08:27 UTC. Includes four new reliability regressions. |
| Supervisor project creation | Real four-step form, two workers, double-click submission, one persisted project, invitation generated and clipboard content verified. |
| Worker invitation | Real token validation, language selection, reviewed name matching, roster disambiguation, email match, authenticated claim, own project readback. Recognition was mocked; a pre-issued temporary session replaced email OTP. |
| Worker reporting | Offline save disabled; 8.5-hour draft survives reload; reviewed double-click save persists. |
| Independent supervisor reporting | Actual report form saves 7 hours against the worker's 8.5-hour report. Difference moves to clarification without deciding who is right. |
| Clarification and agreement | Worker clarification persists; supervisor proposes explicit 8.5 hours and INR 500; first confirmation creates no receipt; second distinct party issues a shared receipt. |
| Immutable originals | Original worker 8.5 hours and supervisor 7 hours remain unchanged, including original task text. |
| Receipt download | Actual download contains 8.5 confirmed hours and INR 500 confirmed wages. |
| Payment and finance readback | Actual payment form saves INR 200; supervisor and worker show earned INR 500, paid INR 200 and pending INR 300. Unknown revenue stays unknown. |
| Cross-account isolation | Worker role insertion and supervisor endpoint escalation denied; other worker, other supervisor project, unrelated receipt, and cross-owner financial write inaccessible; worker DTO contains no budget. |
| Invitation validity | Valid, random invalid, expired and revoked tokens tested against persisted state. Invalid tokens reveal no project/roster. |
| Hostile input | Injection string rejected as invalid UUID; persisted HTML-like task content rendered inert, with no script execution. |
| Cross-site requests | Genuine form submitted from another origin to a server function returns HTTP 403. Overriding browser headers initially produced an invalid test result; replaced by real cross-origin test. |
| Concurrent financial requests | Same request ID in two simultaneous calls returns one record. Reusing it with changed amount is rejected. |
| Signed-out pages | Dashboard redirects to sign-in; worker page redirects to invitation join. This is not an expired-token lifecycle test. |
| Responsive screens | **120 screen/width combinations passed**: nine supervisor and six worker screens at 320, 360, 375, 390, 414, 430, 768 and 1280px. No horizontal overflow, detected text clipping, or runtime errors on final pass. |
| Basic security/dependencies | Basic database scan: no issues. Dependency scan: no known vulnerabilities in 54 production dependencies. Neither overrides deeper findings. |

Signed-in tests used fresh, separate temporary accounts and persisted isolated audit records. Existing application records were not deleted. Email side effects were deliberately aborted in browser automation so test addresses did not receive invitations or alerts. The earlier Gmail test is not counted as this audit's email verification.

## Defects fixed and rerun

1. **Interrupted financial save duplicated expenses.** Reproduction saved two rows after a successful insert whose response was lost, followed by retry. Financial form now uses an owner-scoped, locked, idempotent append operation with a stable submission ID. Exact reproduction now saves one row; concurrent retries and changed-payload reuse tested.
2. **Corrupted pending invitation state threw a JSON exception.** Pending claim data now parses and validates safely; malformed state is cleared. Original reproduction now has no runtime exception and invitation matching continues.
3. **Analytics overflow after desktop-to-320px resize.** Hidden chart tooltip containers expanded the document to 403px. Chart frames now contain tooltip overflow; original resize reproduction and all 120 screen-size cases pass.
4. **Code boxes exceeded the narrow content area.** Six code cells now share available width in supervisor and worker forms. Supervisor 320px screenshots reviewed; OTP response was mocked strictly for layout.
5. **Financial input silently permitted unsupported precision and impossible dates.** Shared validation rejects fractional cents and nonexistent dates; tests retained. Database append operation validates the same inputs.
6. **Noncritical chart code was statically tied to project comparisons.** Project comparison content is separated from the chart module; chart library loads lazily behind a loading state. No production bundle reduction claim is made without a production artifact.

## Measured performance

Environment: localhost Vite **development** preview, headless Chromium, small two-worker audit project and one shared receipt. Not a production build, real mobile device, broad dataset or sustained-load test.

### Backend reads
75 authenticated reads, batches of three concurrent operations, warmed browser, no artificial network/CPU throttling.

| Operation | Samples | Median | p95 | Maximum |
|---|---:|---:|---:|---:|
| All reads | 75 | 204.3ms | **251.7ms** | 503.0ms |
| Work review detail | 25 | 195.0ms | 234.0ms | 236.3ms |
| Supervisor finance | 25 | 207.2ms | 251.7ms | 388.0ms |
| Supervisor totals | 25 | 205.9ms | 262.8ms | 503.0ms |

The under-500ms p95 target passes **only this defined read workload**. Writes, Gmail calls, high-cardinality accounts, connection pool sizing and sustained concurrency are not certified. Database slow-query samples showed millisecond-scale execution, not evidence of compute saturation; no instance upgrade recommended.

### Frontend
Cold profile: 390×844, cache disabled, 80ms network latency, 9Mbps download, 1.5Mbps upload, 4× CPU slowdown. Three fresh browser contexts.

- Usable dashboard: **21,171.5 / 20,763.5 / 20,542.0ms**; median 20,763.5ms. **2.5-second target not met in the development preview.**
- 224 development resources; approximately 19.97MB transferred per sample. This includes unbundled development dependencies and cannot represent production bundle size.
- Four long tasks per sample; longest **418 / 402 / 421ms**. Long-task target not met in this preview profile.
- Notification filter click-to-two-render-frames, warmed unthrottled browser, 10 samples: median **40.3ms**, p95 **69.7ms**. Under-100ms feedback passes only this ordinary control test; data completion and all interactions are not certified.

Production startup must be measured after publishing with optimized artifacts before claiming the mobile target.

## Selected security remediation — 29 November 2026

- Owner confirmed **full worker project-access revocation** and **shareable invitation links only**, while retaining **open supervisor self-registration**.
- Current assignment checks now gate raw reports, receipts, payments and agreements, plus review detail/list/inbox, worker history and financial totals. Related project notices are hidden after removal. Worker writes lock assignment rows to serialize against removal.
- Verified with two fresh signed-in accounts and saved independent reports, an INR 500 two-party receipt and INR 200 payment. Removing the worker through the supervisor roster denied all record reads and all six agreement actions. Reloaded worker home excluded the project and earnings; direct review showed access denial. Supervisor report originals, events, receipt and payment totals remained unchanged. Restoring the isolated test assignment restored the same saved records.
- Invitation email endpoint is authenticated but inert for old callers; creation and replacement no longer invoke it. Actual replacement invitation and clipboard link verified. Other Gmail alerts remain unchanged. No invitation emails were sent during verification.
- **123 unit/component tests passed** at the time of this audit (later work raised the suite to 131); current preview reports **build OK**. Basic security re-check found no issues; it does not certify deeper source analysis.
- Ten selected findings are addressed. The selected critical self-registration finding remains active because the owner explicitly retained that behavior; it is not falsely marked fixed or ignored. No other findings were modified.
- Fresh test accounts were needed because the earlier audit sessions referred to expired temporary users. New immutable audit work/payment records remain in an isolated test workspace. The retained browser regression is `src/test/audit/worker_removal.py`; it expects external fixture/session files and restores only the test assignment.
- Checks establish denial for new reads and actions after removal, not erasure of data already viewed, copied or downloaded. Assignment locking was inspected; a simultaneous removal-versus-confirmation stress test was not executed.

## Original deeper security scan

The completed deep scan examined the code saved before this audit's fixes and returned **one critical finding and ten warnings**. No finding was ignored or falsely marked fixed.

- **Critical scan finding: any authenticated non-worker account may self-register as supervisor.** On 29 November 2026 the owner explicitly chose open self-registration, so this existing behavior is retained rather than restricted to approved supervisors. Worker accounts cannot use that endpoint to upgrade themselves, as verified. The finding has not been dismissed: open registration also allows multiple supervisor accounts to share the connected Gmail sending authority, which remains an outbound-email risk.
- **Nine warnings: worker access after unassignment.** Addressed by current-assignment checks and verified post-removal read/action denial; original immutable records remain with the supervisor.
- **Warning: supervisors can address invitations to roster emails they choose.** Addressed by disabling invitation emailing and retaining copyable links only.

## Not verified / remaining blockers

- Actual supervisor and worker OTP email receipt, successful code verification, code expiration/single use, hosted code length/expiry settings, and brute-force/rate-limit behavior. No brute-force traffic or sign-in emails were generated. Full workflows A and B are therefore **partial**, not completely passed.
- Physical Safari/Android microphones, real recognition latency, permission denial on real devices, mobile software keyboard, safe-area hardware insets and audio readback availability. Browser recognition was explicitly mocked.
- Full expired-session handling, long API timeouts, all database/server-error variants, simultaneous reconciliation confirmations, refresh mid-confirmation, and complete back-navigation coverage. Existing unit tests cover some rules but do not substitute for these live cases.
- Invitations are now shared by link only. Other Gmail alerts still require a published HTTPS KARYA address for website links; Gmail acceptance does not guarantee recipient delivery or atomic exactly-once sends.
- Stable financial retry identity lasts while the form is mounted; a full reload after a lost response is not guaranteed to recover the same submission. Review saved history before starting another entry.
- Audit-created immutable reports, receipts and financial entries remain in isolated test workspaces, including deliberate pre-fix duplicate expenses and an unresolved earlier work date. They were not silently deleted or rewritten.

## Retained evidence

- `src/test/audit-reliability.test.ts`: focused permanent regression tests.
- `src/test/notification-live.py`: existing authenticated privacy/payment harness.
- `src/test/audit/`: browser audit harnesses; they expect isolated fixture and session files under `/tmp/browser/audit/`. Never commit session files or invitation tokens.
- This report retains measurements and outcomes; screenshots, session state, invitation tokens and raw browser evidence remain temporary, outside the repository.