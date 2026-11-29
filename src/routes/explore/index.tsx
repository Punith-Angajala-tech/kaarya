import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, HardHat, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KaryaWordmark } from "@/components/karya/logo";
export const Route = createFileRoute("/explore/")({
  head: () => ({ meta: [{ title: "Choose your guest experience — KARYA" }, { name: "description", content: "Explore KARYA as a demo supervisor or worker. All sample data is isolated from real work records." }, { property: "og:title", content: "Choose your guest experience — KARYA" }, { property: "og:description", content: "Explore isolated supervisor and worker sample dashboards without signing in." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: RoleSelection,
});
function RoleSelection() {
  return <div className="mx-auto max-w-4xl px-4 py-8"><header className="flex flex-wrap items-center justify-between gap-3"><KaryaWordmark /><Button asChild variant="ghost" className="min-h-11"><Link to="/"><ArrowLeft /> Home</Link></Button></header><main className="py-12"><h1 className="text-3xl font-bold">Choose Your Experience</h1><p className="mt-3 text-muted-foreground">Select a role to explore how KARYA works.</p><div className="mt-8 grid gap-4 md:grid-cols-2">
    {[{ role: "supervisor", title: "Explore as Supervisor", icon: Building2, description: "Explore project management, worker records, financial insights, and work reconciliation.", button: "Explore Supervisor Dashboard" }, { role: "worker", title: "Explore as Worker", icon: HardHat, description: "Explore daily work reports, attendance, wage records, and shared work receipts.", button: "Explore Worker Dashboard" }].map(item => <article key={item.role} className="glass flex flex-col rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1"><item.icon className="h-10 w-10 text-primary" /><h2 className="mt-6 text-xl font-bold">{item.title}</h2><p className="mb-6 mt-3 text-sm leading-relaxed text-muted-foreground">{item.description}</p><Button asChild variant={item.role === "supervisor" ? "default" : "outline"} className="mt-auto min-h-12 whitespace-normal"><Link to="/explore/$role" params={{ role: item.role }}>{item.button}<ArrowRight className="shrink-0" /></Link></Button></article>)}
  </div><p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0" /> DEMO DATA only. No real account or work record is accessed.</p></main></div>;
}
