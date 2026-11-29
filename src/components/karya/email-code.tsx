import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useEffect, useRef } from "react";

export function EmailCode({ value, onChange, disabled = false }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!disabled) input.current?.focus(); }, [disabled]);
  return <InputOTP ref={input} id="code" aria-label="Six-digit email code" maxLength={6} pattern="^[0-9]*$" value={value} onChange={onChange} disabled={disabled} autoFocus autoComplete="one-time-code" inputMode="numeric" containerClassName="w-full justify-center">
    <InputOTPGroup className="w-full">{[0, 1, 2, 3, 4, 5].map(index => <InputOTPSlot key={index} index={index} className="h-12 min-w-0 flex-1 text-lg" />)}</InputOTPGroup>
  </InputOTP>;
}
