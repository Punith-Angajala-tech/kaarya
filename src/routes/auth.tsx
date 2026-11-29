import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ensureSupervisor } from "@/lib/access.functions";
import { z } from "zod";
import { Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { KaryaWordmark } from "@/components/karya/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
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
  const [busy, setBusy] = useState(false);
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
    supabase.auth.getSession().then(({ data }) => { if (data.session) void finishSignIn(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError("Enter a valid email address.");
    setBusy(true);
    setError(null);
    setAppStatus("sending-otp");
    const { error: err } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/auth` },
    });
    setBusy(false);
    if (err) {
      setAppStatus("error");
      return setError(err.status === 429 ? "Too many codes requested. Wait a minute and try again." : err.message);
    }
    setAppStatus("success", "Code sent");
    setEmail(parsed.data);
    setStep("code");
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const token = code.replace(/\s/g, "");
    if (!/^\d{6}$/.test(token)) return setError("Enter the 6-digit code from your email.");
    setBusy(true);
    setError(null);
    setAppStatus("verifying-otp");
    const { error: err } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    setBusy(false);
    if (err) {
      setAppStatus("error");
      return setError(err.status === 429 ? "Too many attempts. Wait a minute and request a new code." : "That code is wrong, used or expired. Request a new one.");
    }
    try { await finishSignIn(); } catch { setAppStatus("error"); setError("Could not finish signing in. Please try again."); } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-16">
      <DynamicIsland />
      <div className="w-full max-w-sm">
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
              <Button type="submit" className="min-h-11 w-full" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : <Mail />} Send code
              </Button>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-5 space-y-4" noValidate>
              <p className="text-sm text-muted-foreground">
                Enter the code sent to <span className="font-medium text-foreground">{email}</span>.
              </p>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <InputOTP id="code" maxLength={6} value={code} onChange={setCode} autoComplete="one-time-code" inputMode="numeric" containerClassName="w-full justify-center">
                  <InputOTPGroup className="w-full">
                    {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="h-12 min-w-0 flex-1 text-lg" />)}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="min-h-11 w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Verify and continue
              </Button>
              <div className="flex justify-between text-sm">
                <button type="button" className="min-h-11 text-muted-foreground underline" onClick={() => { setStep("email"); setCode(""); setError(null); }}>
                  Change email
                </button>
                <button type="button" className="min-h-11 text-primary underline disabled:opacity-50" disabled={busy} onClick={() => sendCode()}>
                  Resend code
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
