import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { projectsQuery } from "@/lib/karya";
import { NewProjectDialog } from "@/components/karya/project-form";
import { ProjectCard } from "@/components/karya/lists";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/karya/glass";

export const Route = createFileRoute("/_authenticated/projects/")({
  head: () => ({
    meta: [
      { title: "Projects — KARYA" },
      { name: "description", content: "All your construction projects." },
      { property: "og:title", content: "Projects — KARYA" },
      { property: "og:description", content: "All your construction projects." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  pendingComponent: () => <LoadingSkeleton />,
  errorComponent: ProjectsError,
  component: ProjectsPage,
});

function ProjectsError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState message={error instanceof Error ? error.message : "Could not load."} onRetry={() => { router.invalidate(); reset(); }} />;
}

function ProjectsPage() {
  const { data: projects } = useSuspenseQuery(projectsQuery());
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <h1 className="text-3xl font-extrabold">Projects</h1>
        <NewProjectDialog />
      </div>
      {projects.length === 0 ? (
        <EmptyState title="No projects yet" body="Create your first project to start assigning workers." />
      ) : (
        <ul className="grid gap-3">{projects.map((p, i) => <ProjectCard key={p.id} p={p} index={i} />)}</ul>
      )}
    </div>
  );
}
