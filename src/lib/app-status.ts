import { useSyncExternalStore } from "react";

export type AppStatus =
  | "idle" | "listening" | "processing" | "recognising" | "validating-invitation"
  | "sending-otp" | "verifying-otp" | "saving" | "saving-attendance" | "reconciling"
  | "generating-receipt" | "success" | "error";

type State = { status: AppStatus; message?: string };

let state: State = { status: "idle" };
const listeners = new Set<() => void>();
let resetTimer: ReturnType<typeof setTimeout> | undefined;

function emit() { for (const l of listeners) l(); }

/** Report real app activity to the status island. success/error fall back to idle on their own. */
export function setAppStatus(status: AppStatus, message?: string) {
  if (resetTimer) clearTimeout(resetTimer);
  state = message === undefined ? { status } : { status, message };
  emit();
  if (status === "success" || status === "error") {
    resetTimer = setTimeout(() => { state = { status: "idle" }; emit(); }, status === "error" ? 4000 : 2200);
  }
}

const idle: State = { status: "idle" };
export function useAppStatus() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => state,
    () => idle,
  );
}
