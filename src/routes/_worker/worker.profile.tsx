import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { myWorkerQuery } from "@/lib/worker-queries";
import { formatINR, LANGUAGES } from "@/lib/karya";
import { ErrorState, GlassCard, LoadingSkeleton } from "@/components/karya/glass";

export const Route = createFileRoute("/_worker/worker/profile")({
  head: () => ({
    meta: [
      { title: "Profile — KARYA" },
      { name: "description", content: "Your registered details." },
      { property: "og:title", content: "Profile — KARYA" },
      { property: "og:description", content: "Your registered details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myWorkerQuery()),
  pendingComponent: () => <LoadingSkeleton />,
  errorComponent: PErr,
  component: Profile,
});

function PErr({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState message={error instanceof Error ? error.message : "Could not load."} onRetry={() => { router.invalidate(); reset(); }} />;
}

function Profile() {
  const { data } = useSuspenseQuery(myWorkerQuery());
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">Profile</h1>
      {data.map((w) => (
        <GlassCard key={w.id} className="space-y-2 p-5">
          <p className="font-display text-xl font-bold">{w.full_name}</p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Email</dt><dd className="truncate">{w.email}</dd>
            {w.phone && <><dt className="text-muted-foreground">Phone</dt><dd>{w.phone}</dd></>}
            {w.trade && <><dt className="text-muted-foreground">Trade</dt><dd>{w.trade}</dd></>}
            <dt className="text-muted-foreground">Language</dt><dd>{LANGUAGES.find((l) => l.code === w.preferred_language)?.label}</dd>
            <dt className="text-muted-foreground">Daily wage</dt><dd>{formatINR(Number(w.daily_rate))}</dd>
          </dl>
        </GlassCard>
      ))}
      <p className="text-xs text-muted-foreground">To change these details, ask your supervisor.</p>
    </div>
  );
}
