import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/analytics")({
  head: () => guestHead("analytics"),
  component: () => <DemoScreen section="analytics" />,
});
