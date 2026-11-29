import { Link } from "@tanstack/react-router";
import { ArrowRight, Compass, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { KaryaWordmark } from "@/components/karya/logo";

export function WelcomePopup({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="glass welcome-popup w-[calc(100%-2rem)] rounded-3xl p-6 sm:p-8" onPointerDownOutside={e => e.preventDefault()}>
      <KaryaWordmark />
      <div className="mt-3 space-y-3">
        <DialogTitle className="text-2xl font-bold sm:text-3xl">Welcome to KARYA</DialogTitle>
        <p className="font-medium text-primary">Every effort deserves recognition.</p>
        <DialogDescription className="leading-relaxed">Explore how KARYA connects workers and supervisors through voice-first work reporting, transparent wage records, and independent work verification.</DialogDescription>
      </div>
      <div className="mt-3 grid gap-3">
        <Button asChild className="min-h-12"><Link to="/auth" onClick={() => onOpenChange(false)}>Sign in / Get Started <ArrowRight /></Link></Button>
        <Button asChild variant="outline" className="min-h-12"><Link to="/explore" onClick={() => onOpenChange(false)}><Compass /> Explore Without Login</Link></Button>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0" /> Your real work records stay private.</p>
    </DialogContent>
  </Dialog>;
}
