import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/reconciliation")({
  head: () => guestHead("reconciliation"),
  component: () => <DemoScreen section="reconciliation" />,
});
