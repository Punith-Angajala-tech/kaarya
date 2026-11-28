import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardCheck, Mic, Scale, ShieldCheck } from "lucide-react";
import { KaryaWordmark } from "@/components/karya/logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KARYA — Every effort deserves recognition" },
      { name: "description", content: "Supervisors and workers record hours separately. KARYA compares them and builds a shared, confirmed work receipt." },
      { property: "og:title", content: "KARYA — Every effort deserves recognition" },
      { property: "og:description", content: "Two-sided work and wage records for construction teams in India." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  { icon: Mic, title: "Both sides report", body: "Supervisor and worker each record hours and tasks, by voice or tap, in their own language." },
  { icon: Scale, title: "KARYA compares", body: "Differences are flagged for a conversation, never treated as proof that someone is wrong." },
  { icon: ClipboardCheck, title: "One shared receipt", body: "Once both confirm, a work receipt is saved that either side can show later." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <KaryaWordmark />
        <Button asChild variant="outline" size="sm">
          <Link to="/auth">Supervisor sign in</Link>
        </Button>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 md:grid-cols-[1.2fr_1fr] md:pt-16">
          <div>
            <p className="mb-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
              తెలుగు · हिन्दी · தமிழ் · English
            </p>
            <h1 className="text-5xl font-extrabold leading-[0.95] md:text-7xl">
              Every effort deserves <span className="text-primary">recognition.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              KARYA keeps a fair, shared record of daily work and wages between construction supervisors and the people
              they employ.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth">Start as a supervisor</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Workers join through an invitation from their supervisor.</p>
          </div>

          <div className="relative rounded-3xl bg-ink p-6 text-ink-foreground shadow-xl">
            <div className="flex items-center gap-2 text-sm opacity-80">
              <ShieldCheck className="h-4 w-4" /> How a work day is confirmed
            </div>
            <ol className="mt-6 space-y-5">
              {steps.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold">
                      {i + 1}. {s.title}
                    </p>
                    <p className="text-sm opacity-80">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
    </div>
  );
}
