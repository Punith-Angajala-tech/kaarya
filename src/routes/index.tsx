import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardCheck, Compass, Mic, Scale, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { WelcomePopup } from "@/components/karya/welcome-popup";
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
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("karya-welcome-seen")) {
        sessionStorage.setItem("karya-welcome-seen", "1");
        setWelcome(true);
      }
    } catch { setWelcome(true); }
  }, []);
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <WelcomePopup open={welcome} onOpenChange={setWelcome} />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5">
        <KaryaWordmark />
        <Button variant="outline" className="min-h-11" onClick={() => setWelcome(true)}><Compass /> Explore</Button>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-6 md:grid-cols-[1.2fr_1fr] md:pt-16">
          <div>
            <p className="mb-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold tracking-wide text-accent-foreground">
              తెలుగు · हिन्दी · தமிழ் · English
            </p>
            <h1 className="text-[2.6rem] font-extrabold leading-[1] sm:text-6xl md:text-7xl">
              Every effort deserves <span className="text-primary">recognition.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              KARYA keeps a fair, shared record of daily work and wages between construction supervisors and the people
              they employ.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="min-h-12">
                <Link to="/auth">Start as a supervisor</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="min-h-12"><Link to="/explore"><Compass /> Explore Without Login</Link></Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Worker? <Link to="/join" className="text-primary underline">Join with your invitation</Link>
            </p>
          </div>

          <div className="glass relative rounded-3xl p-5 sm:p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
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
                    <p className="text-sm text-muted-foreground">{s.body}</p>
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
