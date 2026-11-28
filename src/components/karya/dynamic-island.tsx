import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useIsMutating } from "@tanstack/react-query";
import { Check, CircleAlert, Loader2, Mic } from "lucide-react";
import { useAppStatus, type AppStatus } from "@/lib/app-status";

const LABELS: Record<AppStatus, string> = {
  idle: "Ready", listening: "Listening", processing: "Processing", recognising: "Recognising",
  "validating-invitation": "Validating invitation", "sending-otp": "Sending code", "verifying-otp": "Verifying code",
  saving: "Saving", "saving-attendance": "Saving attendance", reconciling: "Reconciling",
  "generating-receipt": "Generating receipt", success: "Done", error: "Something went wrong",
};

/** Pill status driven only by real app activity: explicit status reports plus any in-flight save. */
export function DynamicIsland() {
  const { status: reported, message } = useAppStatus();
  const saving = useIsMutating() > 0;
  const status: AppStatus = reported === "idle" && saving ? "saving" : reported;
  const reduce = useReducedMotion();
  const active = status !== "idle";
  const label = message ?? LABELS[status];

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center pt-safe md:inset-x-auto md:right-4 md:top-3">
      <motion.div
        role="status"
        aria-live="polite"
        layout={!reduce}
        transition={{ type: "spring", stiffness: 400, damping: 32 }}
        className={`mt-2 flex items-center gap-2 overflow-hidden rounded-full bg-island text-island-foreground shadow-lg ${
          active ? "px-4 py-2" : "h-2 w-16 opacity-60 md:h-7 md:w-auto md:px-3 md:opacity-100"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {active ? (
            <motion.span key={status} initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex max-w-[70vw] items-center gap-2 text-sm font-medium">
              <StatusIcon status={status} />
              <span className="truncate">{label}</span>
            </motion.span>
          ) : (
            <motion.span key="idle" initial={false} className="hidden items-center gap-2 text-xs md:flex">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" /> Ready
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function StatusIcon({ status }: { status: AppStatus }) {
  if (status === "success") return <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
  if (status === "error") return <CircleAlert className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />;
  if (status === "listening") return <Mic className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
  return <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />;
}
