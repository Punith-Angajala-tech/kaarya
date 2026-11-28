import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { setAppStatus } from "@/lib/app-status";
import { ArrowLeft, Loader2, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatINR, friendlyError, projectQuery, workersQuery } from "@/lib/karya";
import { Button } from "@/components/ui/button";
import { InvitePanel } from "@/components/karya/invite-panel";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/projects/$projectId")({
  head: () => ({
    meta: [
      { title: "Project — KARYA" },
      { name: "description", content: "Project details and assigned workers." },
      { property: "og:title", content: "Project — KARYA" },
      { property: "og:description", content: "Project details and assigned workers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context, params }) => {
    const [project] = await Promise.all([
      context.queryClient.ensureQueryData(projectQuery(params.projectId)),
      context.queryClient.ensureQueryData(workersQuery()),
    ]);
    if (!project) throw notFound();
  },
  pendingComponent: () => <p className="py-12 text-center text-muted-foreground">Loading project…</p>,
  errorComponent: ProjectError,
  notFoundComponent: () => (
    <div className="py-12 text-center">
      <p className="font-display text-xl font-bold">Project not found</p>
      <Link to="/dashboard" className="mt-3 inline-block text-primary underline">Back to dashboard</Link>
    </div>
  ),
  component: ProjectPage,
});

function ProjectError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="py-12 text-center">
      <p className="text-destructive">{error instanceof Error ? error.message : "Could not load."}</p>
      <Button className="mt-4" onClick={() => { router.invalidate(); reset(); }}>Try again</Button>
    </div>
  );
}

function ProjectPage() {
  const { projectId } = Route.useParams();
  const { data: project } = useSuspenseQuery(projectQuery(projectId));
  const { data: workers } = useSuspenseQuery(workersQuery());
  const qc = useQueryClient();

  const refresh = () =>
    Promise.all([qc.invalidateQueries({ queryKey: ["projects"] })]);

  const toggle = useMutation({
    mutationFn: async ({ workerId, assign }: { workerId: string; assign: boolean }) => {
      const res = assign
        ? await supabase.from("project_workers").insert({ project_id: projectId, worker_id: workerId })
        : await supabase.from("project_workers").delete().eq("project_id", projectId).eq("worker_id", workerId);
      if (res.error) throw new Error(friendlyError(res.error));
    },
    onSuccess: refresh,
    onError: (e: Error) => { setAppStatus("error"); toast.error(e.message); },
  });

  const setStatus = useMutation({
    mutationFn: async (status: "active" | "paused" | "completed") => {
      const { error } = await supabase.from("projects").update({ status }).eq("id", projectId);
      if (error) throw new Error(friendlyError(error));
    },
    onSuccess: async () => { await refresh(); setAppStatus("success", "Status updated"); },
    onError: (e: Error) => { setAppStatus("error"); toast.error(e.message); },
  });

  if (!project) return null;
  const assigned = new Set(project.project_workers.map((pw) => pw.worker_id));

  return (
    <div className="space-y-6">
      <Link to="/projects" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Projects
      </Link>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-extrabold">{project.name}</h1>
          <p className="flex items-center gap-1 text-muted-foreground">
            {project.location && <><MapPin className="h-4 w-4" /> {project.location}</>}
            {project.start_date && <span> · Started {new Date(project.start_date).toLocaleDateString("en-IN")}</span>}
          </p>
        </div>
        <Select value={project.status} onValueChange={(v) => setStatus.mutate(v as "active" | "paused" | "completed")} disabled={setStatus.isPending}>
          <SelectTrigger className="min-h-11 w-full sm:w-40" aria-label="Project status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <section className="glass rounded-3xl p-5">
        <h2 className="text-xl font-bold">Workers on this project</h2>
        <p className="text-sm text-muted-foreground">{assigned.size} of {workers.length} registered workers assigned.</p>
        {workers.length === 0 ? (
          <p className="mt-4 text-sm">
            You haven't registered any workers yet. <Link to="/workers" className="text-primary underline">Register one on the Workers page.</Link>
          </p>
        ) : (
          <ul className="mt-4 divide-y">
            {workers.map((w) => {
              const on = assigned.has(w.id);
              const busy = toggle.isPending && toggle.variables?.workerId === w.id;
              return (
                <li key={w.id} className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <Checkbox id={`w-${w.id}`} checked={on} disabled={toggle.isPending} onCheckedChange={(c) => toggle.mutate({ workerId: w.id, assign: c === true })} />
                  <label htmlFor={`w-${w.id}`} className="min-w-0 cursor-pointer">
                    <span className="block truncate font-medium">{w.full_name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{w.trade || "—"}</span>
                  </label>
                  <span className="flex items-center gap-2 text-sm">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {formatINR(Number(w.daily_rate))}/day
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <InvitePanel projectId={project.id} active={project.status === "active"} />
    </div>
  );
}
