import { Link, Outlet } from "@tanstack/react-router";
import { Building2, ChartNoAxesCombined, ClipboardCheck, Clock, Home, LogIn, Scale, Shuffle, UserRound, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KaryaWordmark } from "@/components/karya/logo";
import { DynamicIsland } from "@/components/karya/dynamic-island";
import { useGuest } from "./context";

export function GuestShell() {
  const { guestRole: role, displayName } = useGuest();
  const navigation = [
    { name: "Home", icon: Home, to: "/explore/$role" as const },
    ...(role === "supervisor" ? [
      { name: "Projects", icon: Building2, to: "/explore/$role/projects" as const },
      { name: "Workers", icon: Users, to: "/explore/$role/workers" as const },
      { name: "Analytics", icon: ChartNoAxesCombined, to: "/explore/$role/analytics" as const },
    ] : [
      { name: "Attendance", icon: ClipboardCheck, to: "/explore/$role/attendance" as const },
      { name: "Earnings", icon: Wallet, to: "/explore/$role/earnings" as const },
      { name: "Profile", icon: UserRound, to: "/explore/$role/profile" as const },
    ]),
    { name: "History", icon: Clock, to: "/explore/$role/history" as const },
    { name: "Reconciliation", icon: Scale, to: "/explore/$role/reconciliation" as const },
  ];
  return <div className="min-h-dvh">
    <DynamicIsland />
    <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pb-4 pt-4">
      <Link to="/" aria-label="KARYA home"><KaryaWordmark /></Link>
      <div className="flex items-center gap-2 text-sm"><UserRound className="h-4 w-4 text-primary" />{displayName}</div>
    </header>
    <div className="border-y border-border bg-accent">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <p className="text-xs font-semibold text-accent-foreground">DEMO MODE — Exploring as {role === "supervisor" ? "Supervisor" : "Worker"} · DEMO DATA</p>
        <div className="flex gap-2"><Button asChild size="sm" variant="ghost" className="min-h-11"><Link to="/explore"><Shuffle /> Switch Role</Link></Button><Button asChild size="sm" className="min-h-11"><Link to="/auth"><LogIn /> Sign In</Link></Button></div>
      </div>
    </div>
    <div className="mx-auto grid max-w-7xl lg:grid-cols-[210px_minmax(0,1fr)]">
      <nav aria-label="Demo navigation" className="flex gap-1 overflow-x-auto border-b border-border p-3 lg:flex-col lg:border-b-0 lg:border-r lg:py-6">
        {navigation.map(item => <Button key={item.name} asChild variant="ghost" className="min-h-11 shrink-0 justify-start"><Link to={item.to} params={{ role }} activeProps={{ className: "bg-accent text-primary" }} activeOptions={{ exact: true }}><item.icon className="h-4 w-4" />{item.name}</Link></Button>)}
      </nav>
      <main className="min-w-0 space-y-6 px-4 py-6 sm:px-6"><Outlet /></main>
    </div>
  </div>;
}
