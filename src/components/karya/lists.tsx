import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { ChevronRight, MapPin, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatINR, friendlyError, LANGUAGES } from "@/lib/karya";
import { setAppStatus } from "@/lib/app-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type ProjectRow = { id: string; name: string; location: string; status: string; project_workers: { count: number }[] };
type WorkerRow = { id: string; full_name: string; email: string; trade: string; preferred_language: string; daily_rate: number };

const STATUS_LABEL: Record<string, string> = { active: "Active", paused: "Paused", completed: "Completed" };
const langLabel = (c: string) => LANGUAGES.find((l) => l.code === c)?.label ?? c;

export function ProjectCard({ p, index }: { p: ProjectRow; index: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.li initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 6) * 0.04 }}>
      <Link to="/projects/$projectId" params={{ projectId: p.id }} className="glass grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl p-4 transition-transform active:scale-[0.98]">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold">{p.name}</p>
          <p className="flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
            {p.location && <><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{p.location}</span><span aria-hidden="true">·</span></>}
            <span className="shrink-0">{p.project_workers[0]?.count ?? 0} workers</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={p.status === "active" ? "default" : "secondary"}>{STATUS_LABEL[p.status] ?? p.status}</Badge>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
      </Link>
    </motion.li>
  );
}

export function WorkerProfileCard({ w }: { w: WorkerRow }) {
  return (
    <li className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl p-4">
      <div className="min-w-0">
        <p className="truncate font-semibold">{w.full_name}{w.trade && <span className="font-normal text-muted-foreground"> · {w.trade}</span>}</p>
        <p className="truncate text-sm text-muted-foreground">{w.email}</p>
        <p className="text-sm text-muted-foreground">{langLabel(w.preferred_language)} · <span className="font-semibold text-foreground">{formatINR(Number(w.daily_rate))}/day</span></p>
      </div>
      <DeleteWorker id={w.id} name={w.full_name} />
    </li>
  );
}

function DeleteWorker({ id, name }: { id: string; name: string }) {
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("workers").delete().eq("id", id);
      if (error) throw new Error(friendlyError(error));
    },
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["workers"] }), qc.invalidateQueries({ queryKey: ["projects"] })]);
      setAppStatus("success", `${name} removed`);
    },
    onError: (e: Error) => { setAppStatus("error"); toast.error(e.message); },
  });
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={`Remove ${name}`} disabled={del.isPending}><Trash2 /></Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
          <AlertDialogDescription>They will be taken off all your projects. This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => del.mutate()}>Remove</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
