# Guest exploration and sign-in interface verification

## Delivered
- Startup welcome opens once per browser-tab session. Close dismisses without signing in; Explore reopens it. Outside clicks do not enter guest mode.
- `/explore` provides role selection. Both guest roles have dashboard, history and reconciliation views; supervisors also have projects, workers and analytics; workers have attendance, earnings and profile.
- Guest identity has `guestMode: true`, a local demo role, and `isAuthenticated: false`. Sample views import literal illustrative records, not real queries, mutations or auth clients. They do not change existing protected routes or database permissions.
- Real actions open a sign-in requirement, never a fake success. Attendance editing is transient sample input, not a saved record. Financial examples explicitly distinguish budget, revenue, obligations and cash payments.
- Both sign-in journeys share numeric six-slot entry, 60-second resend cooldown and a request lock spanning verification and role assignment/worker claim. Worker resends recheck the invitation and registered email. Existing open supervisor registration remains unchanged.
- The status island is centered on the viewport, uses semantic glass/highlight/shadow tokens and existing Motion transitions, and provides keyboard-accessible expansion and minimization. Reserved space prevents header obstruction. Status remains sourced from real app activity; no demo actions trigger successful backend status.

## Authentication limitation
The existing code already requested `signInWithOtp` and verified `verifyOtp` with `type: email`. Those API calls alone do not choose code versus link content: the authentication email template must include the actual numeric token. Changing the interface cannot fix a link-only email.

Email setup inspection reported no configured sender domain. The managed custom-auth-template setup requires an owner-controlled sender domain, so no email templates were scaffolded or provider email settings changed. Built-in authentication sending remains unchanged. The setup dialog was offered; completing it is required before custom code-only templates can be configured. The hosted **More → Users → Auth settings → Email → Email OTP length** must be six; tools cannot change that setting. The current value was not independently verified.

## Verification performed
- Full Vitest suite: **131 tests in 12 files passed**. Added concrete rules for both unauthenticated guest identities, permitted demo roles, six-digit validation, 60-second cooldown and duplicate-request locks.
- Live browser: welcome display/dismissal/session persistence/reopen; both roles; all navigation sections; blocked project creation, receipt issuance and attendance submission; role switch; sign-in link; manual real-dashboard navigation redirected to sign-in.
- Guest navigation generated **zero private-data/server-function requests**, with no browser errors in the tested signed-out session.
- Responsive browser checks at 320, 390, 768 and 1440px: centered island, expand/collapse and no document overflow. Screenshots inspected; expanded island/header non-overlap checked after reserving space.
- Controlled provider responses (not real email): numeric autofocus, six-digit clipboard paste, backspace, incomplete-code rejection before verification, invalid/expired provider rejection and resend/change-email cooldown. These checks do not prove email delivery or successful real-session establishment.
- Latest automatic app check: **build OK**. The reported `src/main.tsx` does not exist in this TanStack Start project.

## Still unverified
Actual code-only email delivery and successful OTP verification need sender setup and a real recipient. Authenticated supervisor/worker end-to-end OTP journeys were not exercised in this turn. Physical microphone and published startup measurements remain prior release acceptance items; no changes were made to those workflows.