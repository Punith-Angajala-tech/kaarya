import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { FolderKanban, Home, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Sun, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { KaryaMark, KaryaWordmark } from "@/components/karya/logo";
import { DynamicIsland } from "@/components/karya/dynamic-island";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    const set = new Set((roles ?? []).map((r) => r.role));
    if (!set.has("supervisor")) throw redirect({ to: set.has("worker") ? "/worker" : "/auth" });
    return { user: data.user };
  },
  component: AuthedLayout,
});

const NAV = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/workers", label: "Workers", icon: Users },
] as const;

function useTheme() {
  const [dark, setDark] = useState(true);
  useEffect(() => { setDark(localStorage.getItem("karya-theme") !== "light"); }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  return { dark, toggle: () => setDark((d) => { localStorage.setItem("karya-theme", d ? "light" : "dark"); return !d; }) };
}

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const reduce = useReducedMotion();
  const theme = useTheme();
  const [collapsed, setCollapsed] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const isActive = (to: string) => pathname === to || (to !== "/dashboard" && pathname.startsWith(to));

  return (
    <div className="min-h-dvh">
      <DynamicIsland />

      <aside className={cn("glass fixed inset-y-3 left-3 z-30 hidden flex-col rounded-3xl p-3 transition-[width] md:flex", collapsed ? "w-20" : "w-60")}>
        <div className="flex items-center justify-between px-1 py-2">
          {collapsed ? <KaryaMark /> : <KaryaWordmark />}
        </div>
        <nav aria-label="Main" className="mt-4 flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} aria-current={isActive(n.to) ? "page" : undefined}
              className={cn("flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition-colors",
                isActive(n.to) ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>
              <n.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {collapsed ? <span className="sr-only">{n.label}</span> : n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          {!collapsed && <p className="truncate px-3 pb-1 text-xs text-muted-foreground">{user.email}</p>}
          <SideButton collapsed={collapsed} onClick={theme.toggle} icon={theme.dark ? Sun : Moon} label={theme.dark ? "Light theme" : "Dark theme"} />
          <SideButton collapsed={collapsed} onClick={signOut} icon={LogOut} label="Sign out" />
          <SideButton collapsed={collapsed} onClick={() => setCollapsed((c) => !c)} icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? "Expand sidebar" : "Collapse sidebar"} />
        </div>
      </aside>

      <header className="pt-safe md:hidden">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 pb-2 pt-6">
          <KaryaWordmark />
          <div className="flex">
            <Button variant="ghost" size="icon" className="h-11 w-11" onClick={theme.toggle} aria-label={theme.dark ? "Light theme" : "Dark theme"}>
              {theme.dark ? <Sun /> : <Moon />}
            </Button>
            <Button variant="ghost" size="icon" className="h-11 w-11" onClick={signOut} aria-label="Sign out"><LogOut /></Button>
          </div>
        </div>
      </header>

      <main className={cn("mx-auto max-w-4xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-2 md:pb-10 md:pt-14", collapsed ? "md:pl-28" : "md:pl-68")}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={pathname} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? {} : { opacity: 0 }} transition={{ duration: 0.18 }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <nav aria-label="Main" className="glass fixed inset-x-3 bottom-3 z-30 rounded-3xl pb-safe md:hidden">
        <ul className="grid grid-cols-3">
          {NAV.map((n) => (
            <li key={n.to}>
              <Link to={n.to} aria-current={isActive(n.to) ? "page" : undefined}
                className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium", isActive(n.to) ? "text-primary" : "text-muted-foreground")}>
                <n.icon className="h-5 w-5" aria-hidden="true" />
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function SideButton({ collapsed, onClick, icon: Icon, label }: { collapsed: boolean; onClick: () => void; icon: typeof Sun; label: string }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground">
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      {collapsed ? <span className="sr-only">{label}</span> : label}
    </button>
  );
}
