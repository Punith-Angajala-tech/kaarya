import { createFileRoute } from "@tanstack/react-router";
import { DemoScreen, guestHead } from "@/components/karya/guest/screen";
export const Route = createFileRoute("/explore/$role/profile")({
  head: () => guestHead("profile"),
  component: () => <DemoScreen section="profile" />,
});
