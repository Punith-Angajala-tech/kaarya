import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/history")({
  head: () => guestHead("history"),
  component: () => <DemoScreen section="history" />,
});
