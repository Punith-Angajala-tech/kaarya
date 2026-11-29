import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Home, LogOut, Mic, User, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { KaryaWordmark } from "@/components/karya/logo";
import { DynamicIsland } from "@/components/karya/dynamic-island";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { workerWorkspaceQuery } from "@/lib/worker-queries";
import { WorkerLanguageProvider, WorkerLanguageSelect, useWorkerLanguage } from "@/components/karya/worker-context";
import { WorkspaceError } from "@/components/karya/workspace";
import { LoadingSkeleton } from "@/components/karya/glass";
import { NotificationBell,useNotificationRealtime } from "@/components/karya/notification-centre";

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
  loader: ({context}) => context.queryClient.ensureQueryData(workerWorkspaceQuery()),
  pendingComponent: LoadingSkeleton,
  errorComponent: WorkspaceError,
  component: WorkerLayout,
});

const NAV = [
  { to: "/worker", label: "home", icon: Home },
  { to: "/worker/attendance", label: "attendance", icon: CalendarCheck },
  { to: "/worker/earnings", label: "earnings", icon: Wallet },
  { to: "/worker/profile", label: "profile", icon: User },
] as const;

function WorkerLayout() { return <WorkerLanguageProvider><WorkerShell/></WorkerLanguageProvider>; }

function WorkerShell() {
  const {t,language} = useWorkerLanguage();
  const {user}=Route.useRouteContext();
  useNotificationRealtime(user.id);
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
          <div className="flex items-center"><NotificationBell worker language={language}/><Button variant="ghost" size="icon" className="h-11 w-11" aria-label={t.signOut} onClick={signOut}><LogOut /></Button></div>
        </div>
      </header>
      <div className="mx-auto grid max-w-2xl grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3"><WorkerLanguageSelect/><Button asChild variant="outline" className="min-h-11"><Link to="/worker/attendance" aria-label={t.voice}><Mic/></Link></Button></div>
      <main className="mx-auto max-w-2xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-2">
        <Outlet />
      </main>
      <nav aria-label="Main" className="glass fixed inset-x-3 bottom-3 z-30 mx-auto max-w-md rounded-3xl pb-safe">
        <ul className="grid grid-cols-4">
          {NAV.map((n) => (
            <li key={n.to}>
              <Link to={n.to} aria-current={pathname === n.to ? "page" : undefined}
                className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium", pathname === n.to ? "text-primary" : "text-muted-foreground")}>
                <n.icon className="h-5 w-5" aria-hidden="true" /><span className="max-w-full break-words px-0.5 text-center text-[10px] sm:text-xs">{t[n.label]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
