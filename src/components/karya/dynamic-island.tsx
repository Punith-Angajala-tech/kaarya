import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useIsMutating } from "@tanstack/react-query";
import { Check, ChevronDown, ChevronUp, CircleAlert, Loader2, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppStatus, type AppStatus } from "@/lib/app-status";

const LABELS: Record<AppStatus, string> = {
  idle: "KARYA · Ready", listening: "Listening", processing: "Processing", recognising: "Recognising",
  "validating-invitation": "Validating invitation", "sending-otp": "Sending code", "verifying-otp": "Verifying code",
  saving: "Saving", "saving-attendance": "Saving attendance", reconciling: "Reconciling",
  "generating-receipt": "Generating receipt", success: "Done", error: "Something went wrong",
};
const DETAILS: Record<AppStatus, string> = {
  idle: "Every effort deserves recognition.", listening: "Microphone is listening to your report.", processing: "Your request is being processed.", recognising: "Review the recognised words before confirming.",
  "validating-invitation": "Checking your project invitation securely.", "sending-otp": "Requesting an email verification code.", "verifying-otp": "Checking your code before granting access.",
  saving: "Saving your changes securely.", "saving-attendance": "Saving your work report.", reconciling: "Checking the independently recorded work.",
  "generating-receipt": "Preparing a shared confirmed work receipt.", success: "The operation has been confirmed.", error: "Check the message on your page and try again.",
};

/** This component observes real events; it never simulates progress or demo success. */
export function DynamicIsland() {
  const { status: reported, message } = useAppStatus();
  const saving = useIsMutating() > 0;
  const status: AppStatus = reported === "idle" && saving ? "saving" : reported;
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => { setExpanded(status !== "idle"); }, [status]);
  const label = message ?? LABELS[status];
  return <><motion.div aria-hidden="true" className="shrink-0" initial={false} animate={{ height: expanded ? 144 : 64 }} transition={{ duration: reduce ? 0 : 0.22 }} />
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-50 flex justify-center px-4">
    <motion.div layout={!reduce} data-expanded={expanded} initial={false}
      animate={{ width: expanded ? 340 : status === "idle" ? 168 : 220, borderRadius: expanded ? 24 : 28 }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 340, damping: 34, mass: 0.85 }}
      className="island-glass pointer-events-auto max-w-full overflow-hidden">
      <span role="status" aria-live="polite" className="sr-only">{label}</span>
      <Button variant="ghost" aria-label={expanded ? "Minimize KARYA status" : "Expand KARYA status"} aria-expanded={expanded} aria-controls="karya-status-details"
        onClick={() => setExpanded(v => !v)} className="min-h-11 w-full justify-between gap-2 rounded-full px-4 text-island-foreground hover:bg-island hover:text-island-foreground">
        <span className="flex min-w-0 items-center gap-2"><StatusIcon status={status} /><span className="truncate text-xs font-semibold">{label}</span></span>
        {expanded ? <ChevronUp className="h-3 w-3 shrink-0" /> : <ChevronDown className="h-3 w-3 shrink-0" />}
      </Button>
      <AnimatePresence initial={false}>
        {expanded && <motion.div id="karya-status-details" key="details" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.22 }}>
          <motion.div initial={reduce ? false : { y: -5 }} animate={{ y: 0 }} exit={{ y: -5 }} className="px-5 pb-5 pt-1">
            <p className="text-sm leading-relaxed text-island-foreground/80">{DETAILS[status]}</p>
            {status === "listening" && <div aria-hidden="true" className="mt-3 flex h-5 items-center justify-center gap-1">{[0, 1, 2, 3, 4].map(index => <motion.span key={index} className="h-4 w-1 rounded-full bg-primary" animate={reduce ? {} : { scaleY: [0.4, 1, 0.4] }} transition={{ duration: 0.7, repeat: Infinity, delay: index * 0.1 }} />)}</div>}
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </motion.div>
  </div></>;
}
function StatusIcon({ status }: { status: AppStatus }) {
  if (status === "idle") return <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />;
  if (status === "success") return <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
  if (status === "error") return <CircleAlert className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />;
  if (status === "listening") return <Mic className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
  return <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />;
}
