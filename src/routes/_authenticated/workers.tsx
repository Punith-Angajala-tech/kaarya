import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { workersQuery } from "@/lib/karya";
import { NewWorkerDialog } from "@/components/karya/worker-form";
import { WorkerProfileCard } from "@/components/karya/lists";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/karya/glass";

export const Route = createFileRoute("/_authenticated/workers")({
  head: () => ({
    meta: [
      { title: "Workers — KARYA" },
      { name: "description", content: "Workers you have registered." },
      { property: "og:title", content: "Workers — KARYA" },
      { property: "og:description", content: "Workers you have registered." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(workersQuery()),
  pendingComponent: () => <LoadingSkeleton />,
  errorComponent: WorkersError,
  component: WorkersPage,
});

function WorkersError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState message={error instanceof Error ? error.message : "Could not load."} onRetry={() => { router.invalidate(); reset(); }} />;
}

function WorkersPage() {
  const { data: workers } = useSuspenseQuery(workersQuery());
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <h1 className="text-3xl font-extrabold">Workers</h1>
        <NewWorkerDialog />
      </div>
      {workers.length === 0 ? (
        <EmptyState title="No workers registered" body="Register workers with their email so they can verify their own records later." />
      ) : (
        <ul className="grid gap-3">{workers.map((w) => <WorkerProfileCard key={w.id} w={w} />)}</ul>
      )}
    </div>
  );
}
