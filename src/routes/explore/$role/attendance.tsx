import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/attendance")({
  head: () => guestHead("attendance"),
  component: () => <DemoScreen section="attendance" />,
});
