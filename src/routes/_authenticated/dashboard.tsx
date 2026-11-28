import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { projectsQuery, workersQuery } from "@/lib/karya";
import { NewProjectDialog } from "@/components/karya/project-form";
import { NewWorkerDialog } from "@/components/karya/worker-form";
import { ProjectCard } from "@/components/karya/lists";
import { EmptyState, ErrorState, GlassCard, LoadingSkeleton } from "@/components/karya/glass";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Home — KARYA" },
      { name: "description", content: "Your projects and registered workers at a glance." },
      { property: "og:title", content: "Home — KARYA" },
      { property: "og:description", content: "Your projects and registered workers at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(projectsQuery()), context.queryClient.ensureQueryData(workersQuery())]),
  pendingComponent: () => <LoadingSkeleton />,
  errorComponent: DashError,
  component: Dashboard,
});

function DashError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState message={error instanceof Error ? error.message : "Could not load."} onRetry={() => { router.invalidate(); reset(); }} />;
}

function Dashboard() {
  const { data: projects } = useSuspenseQuery(projectsQuery());
  const { data: workers } = useSuspenseQuery(workersQuery());
  const active = projects.filter((p) => p.status === "active").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Home</h1>
        <p className="text-muted-foreground">Every effort deserves recognition.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Active projects" value={active} />
        <Stat label="All projects" value={projects.length} />
        <Stat label="Workers" value={workers.length} className="col-span-2 sm:col-span-1" />
      </div>

      <div className="grid gap-2 sm:flex">
        <NewProjectDialog />
        <NewWorkerDialog />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Recent projects</h2>
          {projects.length > 0 && (
            <Link to="/projects" className="inline-flex min-h-11 items-center gap-1 text-sm text-primary">All <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          )}
        </div>
        {projects.length === 0 ? (
          <EmptyState title="No projects yet" body="Create your first project to start assigning workers." />
        ) : (
          <ul className="grid gap-3">{projects.slice(0, 3).map((p, i) => <ProjectCard key={p.id} p={p} index={i} />)}</ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <GlassCard className={`p-4 ${className ?? ""}`}>
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="font-display text-3xl font-extrabold">{value}</p>
    </GlassCard>
  );
}
