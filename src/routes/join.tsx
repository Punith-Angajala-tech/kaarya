import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { checkWorkerEmail, claimWorker, openInvitation } from "@/lib/access.functions";
import { setAppStatus } from "@/lib/app-status";
import { notifySavedSource } from "@/lib/notifications";
import { parsePendingClaim } from "@/lib/join-state";
import { LANGUAGES, type LanguageCode } from "@/lib/karya";
import { matchRoster, type RosterEntry } from "@/lib/name-match";
import { KaryaWordmark } from "@/components/karya/logo";
import { DynamicIsland } from "@/components/karya/dynamic-island";
import { VoiceName } from "@/components/karya/voice-name";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmailCode } from "@/components/karya/email-code";
import { isCompleteOtp, useOtpControls } from "@/lib/otp-controls";

export const Route = createFileRoute("/join")({
  validateSearch: (s: Record<string, unknown>): { invite?: string } =>
    typeof s["invite"] === "string" ? { invite: s["invite"] } : {},
  head: () => ({
    meta: [
      { title: "Join your project — KARYA" },
      { name: "description", content: "Workers join their KARYA project with the invitation from their supervisor." },
      { property: "og:title", content: "Join your project — KARYA" },
      { property: "og:description", content: "Workers join their KARYA project with the invitation from their supervisor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: JoinPage,
});

const PENDING = "karya-pending-claim";
const REASONS: Record<string, string> = {
  invalid: "This invitation isn't valid. Ask your supervisor for a new link.",
  expired: "This invitation has expired. Ask your supervisor for a new link.",
  revoked: "This invitation was cancelled by your supervisor.",
  inactive: "This project isn't active right now.",
  "email-mismatch": "That email doesn't match the one your supervisor registered for you.",
  "already-claimed": "This worker record is already linked to another account. Speak to your supervisor.",
  "supervisor-account": "This email is a supervisor account. Use a different email, or ask your supervisor.",
};

type Step = "link" | "name" | "pick" | "email" | "code" | "linking";

function extractToken(v: string) {
  const t = v.trim();
  try { return new URL(t).searchParams.get("invite") ?? t; } catch { return t; }
}

function JoinPage() {
  const { invite } = Route.useSearch();
  const navigate = useNavigate();
  const open = useServerFn(openInvitation);
  const checkEmail = useServerFn(checkWorkerEmail);
  const claim = useServerFn(claimWorker);

  const [step, setStep] = useState<Step>("link");
  const [linkInput, setLinkInput] = useState("");
  const [token, setToken] = useState("");
  const [project, setProject] = useState("");
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [lang, setLang] = useState<LanguageCode>("te");
  const [typed, setTyped] = useState("");
  const [matches, setMatches] = useState<RosterEntry[]>([]);
  const [worker, setWorker] = useState<RosterEntry | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const otp = useOtpControls();

  async function doClaim(t: string, workerId: string) {
    setStep("linking");
    setAppStatus("processing", "Linking your account");
    try {
      const res = await claim({ data: { token: t, workerId } });
      sessionStorage.removeItem(PENDING);
      if (!res.ok) {
        await supabase.auth.signOut();
        setAppStatus("error");
        setError(REASONS[res.reason] ?? "Could not join.");
        setStep("link");
        return;
      }
      setAppStatus("success", "Welcome");
      void notifySavedSource("worker",workerId);
      navigate({ to: "/worker", replace: true });
    } catch {
      setAppStatus("error");
      setError("Could not link your account. Please try again.");
      setStep("code");
    }
  }

  async function validate(raw: string) {
    const t = extractToken(raw);
    if (t.length < 20) return setError("Paste the full invitation link from your supervisor.");
    setBusy(true); setError(null); setAppStatus("validating-invitation");
    try {
      const res = await open({ data: { token: t } });
      if (!res.ok) { setAppStatus("error"); return setError(REASONS[res.reason] ?? "Invalid invitation."); }
      setToken(t); setProject(res.projectName); setRoster(res.roster);
      setAppStatus("success", "Invitation valid");
      setStep("name");
    } catch { setAppStatus("error"); setError("Could not check the invitation. Check your connection."); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    (async () => {
      const raw = sessionStorage.getItem(PENDING);
      const pending = parsePendingClaim(raw);
      if(raw && !pending)sessionStorage.removeItem(PENDING);
      const { data } = await supabase.auth.getSession();
      if (data.session && pending) {
        return doClaim(pending.token, pending.workerId);
      }
      if (invite) { setLinkInput(invite); void validate(invite); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function findName(alternatives: string[]) {
    const seen = new Map<string, RosterEntry>();
    for (const a of alternatives) for (const m of matchRoster(a, roster)) seen.set(m.id, m);
    const list = [...seen.values()];
    setAppStatus("idle");
    if (list.length === 0) { setError(`We couldn't find "${alternatives[0] ?? ""}" on this project's list. Try again or type your name as your supervisor registered it.`); return; }
    setError(null);
    const onlyMatch = list[0];
    if (list.length === 1 && onlyMatch) { setWorker(onlyMatch); setStep("email"); }
    else { setMatches(list); setStep("pick"); }
  }

  async function submitEmail(e?: FormEvent) {
    e?.preventDefault();
    if (busy || !worker || !otp.canResend()) return;
    const clean = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return setError("Enter a valid email address.");
    await otp.run(async () => {
      setBusy(true); setError(null); setAppStatus("processing", "Checking email");
      try {
      const res = await checkEmail({ data: { token, workerId: worker.id, email: clean } });
      if (!res.ok) { setAppStatus("error"); return setError(REASONS[res.reason] ?? "Could not verify."); }
      setAppStatus("sending-otp");
      sessionStorage.setItem(PENDING, JSON.stringify({ token, workerId: worker.id }));
      const { error: err } = await supabase.auth.signInWithOtp({ email: clean, options: { shouldCreateUser: true } });
      if (err) { setAppStatus("error"); if (err.status === 429) otp.startCooldown(); return setError(err.status === 429 ? "Too many codes requested. Wait a minute and try again." : err.message); }
      otp.startCooldown();
      setCode("");
      setEmail(clean);
      setAppStatus("success", "Code sent");
      setStep("code");
    } catch { setAppStatus("error"); setError("Something went wrong. Please try again."); }
      finally { setBusy(false); }
    });
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    if (busy || !worker) return;
    if (!isCompleteOtp(code)) return setError("Enter the 6-digit code from your email.");
    await otp.run(async () => {
      setBusy(true); setError(null); setAppStatus("verifying-otp");
      try {
        const { error: err } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
        if (err) { setAppStatus("error"); return setError(err.status === 429 ? "Too many attempts. Wait a minute and request a new code." : "That code is wrong, used or expired. Request a new one."); }
        await doClaim(token, worker.id);
      } catch { setAppStatus("error"); setError("Could not verify your code. Check your connection and try again."); }
      finally { setBusy(false); }
    });
  }

  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-16">
      <DynamicIsland />
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><KaryaWordmark /></div>
        <div className="glass space-y-5 rounded-3xl p-5 sm:p-6">
          <div>
            <h1 className="text-2xl font-bold">{project ? `Join ${project}` : "Join your project"}</h1>
            {step === "link" && <p className="mt-1 text-sm text-muted-foreground">Open the invitation link from your supervisor, or paste it here.</p>}
          </div>

          {step === "link" && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!busy) void validate(linkInput); }} noValidate>
              <div className="space-y-2">
                <Label htmlFor="invite">Invitation link</Label>
                <Input id="invite" className="min-h-11" value={linkInput} onChange={(e) => setLinkInput(e.target.value)} placeholder="https://…/join?invite=…" />
              </div>
              <Button type="submit" className="min-h-11 w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Check invitation</Button>
            </form>
          )}

          {step === "name" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Your language</Label>
                <div className="grid grid-cols-2 gap-2">
                  {LANGUAGES.map((l) => (
                    <Button key={l.code} type="button" variant={lang === l.code ? "default" : "secondary"} className="min-h-11" aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>{l.label}</Button>
                  ))}
                </div>
              </div>
              <VoiceName language={lang} onHeard={findName} />
              <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) findName([typed]); }}>
                <Label htmlFor="typed">Or type your name</Label>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <Input id="typed" className="min-h-11" value={typed} onChange={(e) => setTyped(e.target.value)} />
                  <Button type="submit" variant="secondary" className="min-h-11">Find</Button>
                </div>
              </form>
            </div>
          )}

          {step === "pick" && (
            <div className="space-y-3">
              <p className="text-sm">More than one person matches. Which one are you?</p>
              {matches.map((m) => (
                <Button key={m.id} variant="secondary" className="min-h-12 w-full justify-start" onClick={() => { setWorker(m); setStep("email"); }}>{m.full_name}</Button>
              ))}
              <Button variant="ghost" className="min-h-11 w-full" onClick={() => setStep("name")}>None of these</Button>
            </div>
          )}

          {step === "email" && worker && (
            <form className="space-y-4" onSubmit={submitEmail} noValidate>
              <p className="text-sm">Hi <span className="font-semibold">{worker.full_name}</span>. Enter the email your supervisor registered for you. We'll send a code to it.</p>
              <div className="space-y-2">
                <Label htmlFor="w-email">Registered email</Label>
                <Input id="w-email" type="email" inputMode="email" autoComplete="email" className="min-h-11" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <Button type="submit" className="min-h-11 w-full" disabled={busy || otp.remaining > 0}>{busy && <Loader2 className="animate-spin" />} {otp.remaining > 0 ? `Send code in ${otp.remaining}s` : "Send code"}</Button>
              <p className="text-xs text-muted-foreground">No email registered? You can't join this way yet. Ask your supervisor to add your email first.</p>
              <Button type="button" variant="ghost" className="min-h-11 w-full" onClick={() => { setWorker(null); setStep("name"); }}>Not me</Button>
            </form>
          )}

          {step === "code" && (
            <form className="space-y-4" onSubmit={submitCode} noValidate>
              <p className="text-sm text-muted-foreground">Enter the code sent to <span className="font-medium text-foreground">{email}</span>.</p>
              <EmailCode value={code} onChange={setCode} disabled={busy} />
              <Button type="submit" className="min-h-11 w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Verify and join</Button>
              <div className="flex flex-wrap justify-between gap-1">
                <Button type="button" variant="ghost" className="min-h-11" disabled={busy} onClick={() => { sessionStorage.removeItem(PENDING); setStep("email"); setCode(""); setError(null); }}>Change email</Button>
                <Button type="button" variant="ghost" className="min-h-11 text-primary" disabled={busy || otp.remaining > 0} onClick={() => submitEmail()}>{otp.remaining > 0 ? `Resend in ${otp.remaining}s` : "Resend code"}</Button>
              </div>
            </form>
          )}

          {step === "linking" && <p className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Linking your account…</p>}

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">Supervisor? <Link to="/auth" className="text-primary underline">Sign in here</Link></p>
      </div>
    </div>
  );
}
