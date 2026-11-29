import { hasBackendConfig, BACKEND_MISSING_MESSAGE } from "@/lib/backend-config";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ensureSupervisor } from "@/lib/access.functions";
import { z } from "zod";
import { Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { KaryaWordmark } from "@/components/karya/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmailCode } from "@/components/karya/email-code";
import { isCompleteOtp, useOtpControls } from "@/lib/otp-controls";
import { DynamicIsland } from "@/components/karya/dynamic-island";
import { setAppStatus } from "@/lib/app-status";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Supervisor sign in — KARYA" },
      { name: "description", content: "Sign in to KARYA with a one-time code sent to your email." },
      { property: "og:title", content: "Supervisor sign in — KARYA" },
      { property: "og:description", content: "Sign in to KARYA with a one-time code sent to your email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().toLowerCase().email();

function AuthPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const { busy, remaining, canResend, startCooldown, run } = useOtpControls();
  const [error, setError] = useState<string | null>(null);
  const ensure = useServerFn(ensureSupervisor);

  async function finishSignIn() {
    const res = await ensure();
    if (!res.ok) {
      await supabase.auth.signOut();
      setAppStatus("error");
      setStep("email");
      setError("This email belongs to a worker account. Workers sign in through their project invitation.");
      return;
    }
    setAppStatus("success", "Signed in");
    navigate({ to: "/dashboard", replace: true });
  }

  useEffect(() => {
    void run(async () => {
      if (!hasBackendConfig()) return;
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) await finishSignIn();
      } catch { setError("Could not check your session. Please try again."); }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    if (busy || !canResend()) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError("Enter a valid email address.");
    await run(async () => {
      setError(null);
      setAppStatus("sending-otp");
      try {
        const { error: err } = await supabase.auth.signInWithOtp({ email: parsed.data, options: { shouldCreateUser: true } });
        if (err) {
          setAppStatus("error");
          if (err.status === 429) startCooldown();
          return setError(err.status === 429 ? "Too many codes requested. Wait a minute and try again." : err.message);
        }
        startCooldown();
        setCode("");
        setAppStatus("success", "Code sent");
        setEmail(parsed.data);
        setStep("code");
      } catch { setAppStatus("error"); setError("Could not send your code. Check your connection and try again."); }
    });
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!isCompleteOtp(code)) return setError("Enter the 6-digit code from your email.");
    await run(async () => {
      setError(null);
      setAppStatus("verifying-otp");
      try {
        const { error: err } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
        if (err) {
          setAppStatus("error");
          return setError(err.status === 429 ? "Too many attempts. Wait a minute and request a new code." : "That code is wrong, used or expired. Request a new one.");
        }
        await finishSignIn();
      } catch { setAppStatus("error"); setError("Could not finish signing in. Please try again."); }
    });
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-16">
      <DynamicIsland />
      <div className="w-full max-w-sm">
        {!hasBackendConfig() && (
          <p role="alert" className="mb-6 rounded-xl border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            {BACKEND_MISSING_MESSAGE}{" "}
            <Link to="/explore" className="font-medium text-primary underline-offset-4 hover:underline">Open the demo</Link>
          </p>
        )}
        <div className="mb-8 flex justify-center">
          <KaryaWordmark />
        </div>
        <div className="glass rounded-3xl p-5 sm:p-6">
          <h1 className="text-2xl font-bold">Supervisor sign in</h1>
          {step === "email" ? (
            <form onSubmit={sendCode} className="mt-5 space-y-4" noValidate>
              <p className="text-sm text-muted-foreground">We'll email you a one-time code. No password needed.</p>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" className="min-h-11" inputMode="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="min-h-11 w-full" disabled={busy || remaining > 0}>
                {busy ? <Loader2 className="animate-spin" /> : <Mail />} {remaining > 0 ? `Send code in ${remaining}s` : "Send code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-5 space-y-4" noValidate>
              <p className="text-sm text-muted-foreground">
                Enter the code sent to <span className="font-medium text-foreground">{email}</span>.
              </p>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <EmailCode value={code} onChange={setCode} disabled={busy} />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="min-h-11 w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Verify and continue
              </Button>
              <div className="flex justify-between text-sm">
                <Button variant="ghost" type="button" className="min-h-11" disabled={busy} onClick={() => { setStep("email"); setCode(""); setError(null); }}>
                  Change email
                </Button>
                <Button variant="ghost" type="button" className="min-h-11 text-primary" disabled={busy || remaining > 0} onClick={() => sendCode()}>
                  {remaining > 0 ? `Resend in ${remaining}s` : "Resend code"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
