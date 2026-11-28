import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { KaryaWordmark } from "@/components/karya/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError("Enter a valid email address.");
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    setBusy(false);
    if (err) return setError(err.message);
    setEmail(parsed.data);
    setStep("code");
    toast.success("Code sent. Check your inbox (and spam).");
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const token = code.replace(/\s/g, "");
    if (!/^\d{6,8}$/.test(token)) return setError("Enter the code from your email.");
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    setBusy(false);
    if (err) return setError("That code is wrong or has expired. Request a new one.");
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <KaryaWordmark />
        </div>
        <div className="rounded-3xl border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-bold">Supervisor sign in</h1>
          {step === "email" ? (
            <form onSubmit={sendCode} className="mt-5 space-y-4" noValidate>
              <p className="text-sm text-muted-foreground">We'll email you a one-time code. No password needed.</p>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : <Mail />} Send code
              </Button>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-5 space-y-4" noValidate>
              <p className="text-sm text-muted-foreground">
                Enter the code sent to <span className="font-medium text-foreground">{email}</span>, or open the link in that email.
              </p>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <Input id="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={8} className="text-center text-xl tracking-[0.4em]" />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Verify and continue
              </Button>
              <div className="flex justify-between text-sm">
                <button type="button" className="text-muted-foreground underline" onClick={() => { setStep("email"); setCode(""); setError(null); }}>
                  Change email
                </button>
                <button type="button" className="text-primary underline disabled:opacity-50" disabled={busy} onClick={() => sendCode()}>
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
