import { createFileRoute, notFound } from "@tanstack/react-router";
import { isGuestRole } from "@/lib/guest-demo";
import { GuestProvider } from "@/components/karya/guest/context";
import { GuestShell } from "@/components/karya/guest/shell";
export const Route = createFileRoute("/explore/$role")({
  beforeLoad: ({ params }) => { if (!isGuestRole(params.role)) throw notFound(); },
  component: GuestLayout,
});
function GuestLayout() {
  const { role } = Route.useParams();
  if (!isGuestRole(role)) return null;
  return <GuestProvider role={role}><GuestShell /></GuestProvider>;
}
