import { useEffect, useRef, useState } from "react";

export const OTP_RESEND_SECONDS = 60;
export const isCompleteOtp = (value: string) => /^\d{6}$/.test(value);

/** One lock spans the provider request and the subsequent role/claim operation. */
export function useOtpControls() {
  const locked = useRef(false);
  const deadline = useRef(0);
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    const tick = setInterval(() => setRemaining(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))), 250);
    return () => clearInterval(tick);
  }, []);
  function startCooldown() {
    deadline.current = Date.now() + OTP_RESEND_SECONDS * 1000;
    setRemaining(OTP_RESEND_SECONDS);
  }
  function canResend() { return Date.now() >= deadline.current; }
  async function run(task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try { await task(); } finally { locked.current = false; setBusy(false); }
  }
  return { busy, remaining, startCooldown, canResend, run };
}
