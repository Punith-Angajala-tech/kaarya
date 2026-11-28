import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Home, LogOut, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { KaryaWordmark } from "@/components/karya/logo";
import { DynamicIsland } from "@/components/karya/dynamic-island";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_worker")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/join" });
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    const set = new Set((roles ?? []).map((r) => r.role));
    if (!set.has("worker")) throw redirect({ to: set.has("supervisor") ? "/dashboard" : "/join" });
    return { user: data.user };
  },
  component: WorkerLayout,
});

const NAV = [
  { to: "/worker", label: "Home", icon: Home },
  { to: "/worker/profile", label: "Profile", icon: User },
] as const;

function WorkerLayout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/join", replace: true });
  }

  return (
    <div className="min-h-dvh">
      <DynamicIsland />
      <header className="pt-safe">
        <div className="mx-auto grid max-w-2xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 pb-2 pt-6">
          <KaryaWordmark />
          <Button variant="ghost" className="min-h-11" onClick={signOut}><LogOut /> Sign out</Button>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-2">
        <Outlet />
      </main>
      <nav aria-label="Main" className="glass fixed inset-x-3 bottom-3 z-30 mx-auto max-w-md rounded-3xl pb-safe">
        <ul className="grid grid-cols-2">
          {NAV.map((n) => (
            <li key={n.to}>
              <Link to={n.to} aria-current={pathname === n.to ? "page" : undefined}
                className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium", pathname === n.to ? "text-primary" : "text-muted-foreground")}>
                <n.icon className="h-5 w-5" aria-hidden="true" />{n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
