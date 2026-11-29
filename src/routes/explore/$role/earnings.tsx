import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/earnings")({
  head: () => guestHead("earnings"),
  component: () => <DemoScreen section="earnings" />,
});
