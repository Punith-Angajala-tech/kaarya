import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronRight, FolderKanban, MapPin, Trash2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatINR, friendlyError, LANGUAGES, projectsQuery, workersQuery } from "@/lib/karya";
import { NewProjectDialog } from "@/components/karya/project-form";
import { NewWorkerDialog } from "@/components/karya/worker-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — KARYA" },
      { name: "description", content: "Your projects and registered workers." },
      { property: "og:title", content: "Dashboard — KARYA" },
      { property: "og:description", content: "Your projects and registered workers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(projectsQuery()), context.queryClient.ensureQueryData(workersQuery())]),
  pendingComponent: () => <p className="py-12 text-center text-muted-foreground">Loading your records…</p>,
  errorComponent: DashError,
  notFoundComponent: () => <p className="py-12 text-center">Not found.</p>,
  component: Dashboard,
});

function DashError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="py-12 text-center">
      <p className="text-destructive">{error instanceof Error ? error.message : "Could not load."}</p>
      <Button className="mt-4" onClick={() => { router.invalidate(); reset(); }}>Try again</Button>
    </div>
  );
}

const langLabel = (c: string) => LANGUAGES.find((l) => l.code === c)?.label ?? c;

function Dashboard() {
  const { data: projects } = useSuspenseQuery(projectsQuery());
  const { data: workers } = useSuspenseQuery(workersQuery());
  const active = projects.filter((p) => p.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold">Supervisor dashboard</h1>
          <p className="text-muted-foreground">Manage your sites and the people who work on them.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <NewWorkerDialog />
          <NewProjectDialog />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Active projects" value={active} />
        <Stat label="All projects" value={projects.length} />
        <Stat label="Registered workers" value={workers.length} />
      </div>

      <Tabs defaultValue="projects">
        <TabsList>
          <TabsTrigger value="projects"><FolderKanban /> Projects</TabsTrigger>
          <TabsTrigger value="workers"><Users /> Workers</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="mt-4">
          {projects.length === 0 ? (
            <Empty title="No projects yet" body="Create your first project to start assigning workers." />
          ) : (
            <ul className="grid gap-3">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link to="/projects/$projectId" params={{ projectId: p.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 transition-colors hover:border-primary">
                    <div className="min-w-0">
                      <p className="truncate font-display text-lg font-bold">{p.name}</p>
                      <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                        {p.location && <><MapPin className="h-3.5 w-3.5 shrink-0" /> {p.location} · </>}
                        {p.project_workers[0]?.count ?? 0} workers
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={p.status === "active" ? "default" : "secondary"} className="capitalize">{p.status}</Badge>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="workers" className="mt-4">
          {workers.length === 0 ? (
            <Empty title="No workers registered" body="Register workers with their email so they can verify their own records later." />
          ) : (
            <ul className="grid gap-3">
              {workers.map((w) => (
                <li key={w.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{w.full_name}{w.trade && <span className="font-normal text-muted-foreground"> · {w.trade}</span>}</p>
                    <p className="truncate text-sm text-muted-foreground">{w.email} · {langLabel(w.preferred_language)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{formatINR(Number(w.daily_rate))}/day</span>
                    <DeleteWorker id={w.id} name={w.full_name} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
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
      toast.success(`${name} removed`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Remove ${name}`} disabled={del.isPending}><Trash2 /></Button>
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

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-ink p-4 text-ink-foreground">
      <p className="text-xs uppercase tracking-wider opacity-70">{label}</p>
      <p className="font-display text-3xl font-extrabold">{value}</p>
    </div>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed p-10 text-center">
      <p className="font-display text-lg font-bold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
