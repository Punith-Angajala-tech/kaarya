import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/projects")({
  head: () => guestHead("projects"),
  component: () => <DemoScreen section="projects" />,
});
