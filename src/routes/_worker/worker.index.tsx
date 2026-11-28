import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { myWorkerQuery } from "@/lib/worker-queries";
import { EmptyState, ErrorState, GlassCard, LoadingSkeleton } from "@/components/karya/glass";

export const Route = createFileRoute("/_worker/worker/")({
  head: () => ({
    meta: [
      { title: "My work — KARYA" },
      { name: "description", content: "Your projects on KARYA." },
      { property: "og:title", content: "My work — KARYA" },
      { property: "og:description", content: "Your projects on KARYA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myWorkerQuery()),
  pendingComponent: () => <LoadingSkeleton />,
  errorComponent: WErr,
  component: WorkerHome,
});

function WErr({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState message={error instanceof Error ? error.message : "Could not load."} onRetry={() => { router.invalidate(); reset(); }} />;
}

function WorkerHome() {
  const { data } = useSuspenseQuery(myWorkerQuery());
  const name = data[0]?.full_name ?? "";
  const projects = data.flatMap((w) => w.project_workers.flatMap((pw) => (pw.projects ? [pw.projects] : [])));
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">Hello{name ? `, ${name}` : ""}</h1>
        <p className="text-muted-foreground">Every effort deserves recognition.</p>
      </div>
      <h2 className="text-xl font-bold">My projects</h2>
      {projects.length === 0 ? (
        <EmptyState title="No projects yet" body="Your supervisor hasn't assigned you to a project." />
      ) : (
        <ul className="grid gap-3">
          {projects.map((p) => (
            <GlassCard key={p.id} className="p-4">
              <p className="font-display text-lg font-bold">{p.name}</p>
              {p.location && <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {p.location}</p>}
            </GlassCard>
          ))}
        </ul>
      )}
    </div>
  );
}
