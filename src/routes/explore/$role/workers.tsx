import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/workers")({
  head: () => guestHead("workers"),
  component: () => <DemoScreen section="workers" />,
});
