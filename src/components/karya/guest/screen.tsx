import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Check, ClipboardCheck, Clock, FileCheck2, LockKeyhole, Mic, Plus, Scale, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { demoMoney, demoProject, demoReports, demoWorkers } from "@/lib/guest-demo";
import { useGuest } from "./context";

export type DemoSection = "home" | "projects" | "workers" | "history" | "analytics" | "reconciliation" | "attendance" | "earnings" | "profile";
const titles: Record<DemoSection, string> = { home: "Home", projects: "Projects", workers: "Workers", history: "Work history", analytics: "Financial analytics", reconciliation: "Work reconciliation", attendance: "Daily attendance", earnings: "My earnings", profile: "My profile" };
export function guestHead(section: DemoSection) {
  const title = `${titles[section]} · Guest exploration — KARYA`;
  const description = `Explore illustrative ${titles[section].toLowerCase()} in KARYA without accessing real accounts or records.`;
  return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
}

function Metric({ title, value, icon: Icon }: { title: string; value: string; icon: typeof Wallet }) {
  return <div className="glass min-w-0 rounded-2xl p-4"><Icon className="mb-3 h-5 w-5 text-primary" /><p className="break-words font-display text-2xl font-bold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{title} · Illustrative</p></div>;
}
function SampleTag() { return <span className="rounded-full bg-accent px-2 py-1 text-[10px] font-bold text-accent-foreground">DEMO DATA</span>; }
function Project({ onAction }: { onAction: (action: string) => void }) {
  const [details, setDetails] = useState(false);
  return <article className="glass rounded-2xl p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><Building2 className="h-6 w-6 text-primary" /><SampleTag /></div>
    <h3 className="mt-4 text-lg font-bold">{demoProject.name}</h3><p className="mt-1 text-sm text-muted-foreground">{demoProject.location}</p>
    <div className="mt-5 grid grid-cols-2 gap-3 border-y border-border py-4"><div><p className="text-xs text-muted-foreground">Status</p><p className="mt-1 text-sm text-primary">Ongoing</p></div><div><p className="text-xs text-muted-foreground">Team</p><p className="mt-1 text-sm">3 sample workers</p></div></div>
    <Button variant="ghost" className="mt-3 min-h-11 px-0" onClick={() => setDetails(v => !v)} aria-expanded={details}>{details ? "Hide details" : "View sample project"}<ArrowRight className="h-4 w-4" /></Button>
    {details && <div className="space-y-4 border-t border-border pt-4"><p className="text-sm">Ground-floor construction · 25–30 Nov 2026</p><p className="text-sm text-muted-foreground">Sample shift: 8 hours. Demo Worker: {demoMoney(600)} per day. Overtime rate: Unreported.</p><Button variant="outline" className="min-h-11" onClick={() => onAction("Invite Worker")}><Users /> Invite Worker</Button></div>}
  </article>;
}
function Reports() {
  const [receipt, setReceipt] = useState<(typeof demoReports)[number] | null>(null);
  return <><div className="divide-y divide-border">
    {demoReports.map(report => <article key={report.date} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-medium">{report.task}</p><p className="mt-1 text-xs text-muted-foreground">{report.date} · Worker: {report.workerHours}h · Supervisor: {report.supervisorHours}h</p></div><div className="flex flex-wrap items-center gap-3"><span className="rounded-full bg-accent px-2 py-1 text-xs text-accent-foreground">{report.status}</span><Button variant="outline" className="min-h-11" onClick={() => setReceipt(report)}><FileCheck2 className="h-4 w-4" /> View record</Button></div></article>)}
  </div><Dialog open={receipt !== null} onOpenChange={open => { if (!open) setReceipt(null); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogTitle>Illustrative work record</DialogTitle><DialogDescription>DEMO DATA — not a real receipt or payment.</DialogDescription>{receipt && <div className="space-y-4"><h3 className="text-lg font-bold">{receipt.task}</h3><p className="text-sm text-muted-foreground">{demoProject.name} · {receipt.date}</p><dl className="grid grid-cols-2 gap-3 text-sm"><dt>Worker report</dt><dd>{receipt.workerHours} hours</dd><dt>Supervisor report</dt><dd>{receipt.supervisorHours} hours</dd><dt>Agreed wages</dt><dd>{receipt.wage === null ? "Not agreed" : demoMoney(receipt.wage)}</dd><dt>Receipt</dt><dd>{receipt.wage === null ? "Not issued" : "Sample shared confirmation"}</dd></dl><p className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">{receipt.wage === null ? "Different hours need clarification. Neither report is treated as proof that the other is wrong." : "Both sample parties confirmed the same hours and wage. The original reports remain unchanged."}</p></div>}</DialogContent></Dialog></>;
}
function Reconciliation({ onAction }: { onAction: (action: string) => void }) {
  const [agreed, setAgreed] = useState(false);
  return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Wall preparation · 26 Nov 2026</h2><SampleTag /></div>
    <div className="flex flex-wrap gap-2"><Button variant={!agreed ? "default" : "outline"} className="min-h-11" aria-pressed={!agreed} onClick={() => setAgreed(false)}>Needs clarification</Button><Button variant={agreed ? "default" : "outline"} className="min-h-11" aria-pressed={agreed} onClick={() => setAgreed(true)}>View confirmed example</Button></div>
    <div className="grid gap-3 sm:grid-cols-2">{[{ title: "Worker's original report", hours: 8 }, { title: "Supervisor's original report", hours: agreed ? 8 : 7 }].map(report => <article key={report.title} className="glass rounded-2xl p-5"><p className="text-sm text-muted-foreground">{report.title}</p><p className="mt-3 text-3xl font-bold">{report.hours} hours</p><p className="mt-2 text-sm">Wall preparation</p><p className="mt-4 text-xs text-muted-foreground">Original sample record · Read only</p></article>)}</div>
    <div className="border-l-2 border-primary pl-4"><p className="font-medium">{agreed ? "Both parties confirmed" : "1-hour difference — clarification needed"}</p><p className="mt-2 text-sm text-muted-foreground">{agreed ? "Sample agreed wage: ₹600. Two independent confirmations produced an illustrative receipt. No real receipt was issued." : "The worker reported cleanup after the main shift. The supervisor requested clarification. Wages remain unagreed; no receipt has been issued."}</p></div>
    <Button className="min-h-11" onClick={() => onAction(agreed ? "Issue shared receipt" : "Confirm work")}><Check />{agreed ? "Issue shared receipt" : "Confirm work"}</Button>
  </div>;
}
function Finances({ worker, onAction }: { worker: boolean; onAction: (action: string) => void }) {
  return <div className="space-y-6"><div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
    {worker ? <><Metric title="Confirmed earnings" value={demoMoney(1200)} icon={FileCheck2} /><Metric title="Recorded payments" value={demoMoney(600)} icon={Wallet} /><Metric title="Unpaid confirmed wages" value={demoMoney(600)} icon={Clock} /></> : <><Metric title="Project budget (not revenue)" value={demoMoney(demoProject.budget)} icon={Building2} /><Metric title="Recorded expenses" value={demoMoney(demoProject.expenses)} icon={Wallet} /><Metric title="Confirmed wage obligations" value={demoMoney(demoProject.confirmedWages)} icon={FileCheck2} /><Metric title="Recorded wage payments" value={demoMoney(demoProject.paidWages)} icon={Wallet} /><Metric title="Unpaid confirmed wages" value={demoMoney(600)} icon={Clock} /><Metric title="Recorded revenue" value="Unreported" icon={Building2} /></>}
  </div><section><h2 className="text-lg font-bold">{worker ? "Sample wage records" : "Sample spending breakdown"}</h2><SampleTag />{worker ? <Reports /> : <div className="mt-5 space-y-5">{[{ name: "Materials", value: 18000, share: 75 }, { name: "Equipment", value: 6000, share: 25 }].map(item => <div key={item.name}><div className="mb-2 flex justify-between text-sm"><span>{item.name}</span><span>{demoMoney(item.value)}</span></div><progress aria-label={item.name} value={item.share} max={100} className="demo-progress h-2 w-full" /></div>)}<p className="text-sm text-muted-foreground">Profit and loss: Unreported. Recorded revenue and complete cost inputs are not available in this sample.</p></div>}</section><Button variant="outline" className="min-h-11" onClick={() => onAction("Process Payment")}><Wallet /> Process Payment</Button></div>;
}

export function DemoScreen({ section }: { section: DemoSection }) {
  const { guestRole, displayName } = useGuest();
  const worker = guestRole === "worker";
  const [action, setAction] = useState<string | null>(null);
  const [task, setTask] = useState("Ground-floor brickwork");
  const [hours, setHours] = useState("8");
  return <><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="mb-1 text-xs font-semibold text-primary">{displayName} · ILLUSTRATIVE DATA</p><h1 className="text-2xl font-bold">{titles[section]}</h1><p className="mt-2 text-sm text-muted-foreground">{section === "home" ? "Every effort deserves recognition." : demoProject.name}</p></div><SampleTag /></div>
    {section === "home" && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{worker ? <><Metric title="Assigned projects" value="1" icon={Building2} /><Metric title="Confirmed hours" value="16h" icon={Clock} /><Metric title="Confirmed earnings" value={demoMoney(1200)} icon={Wallet} /><Metric title="Shared sample receipts" value="2" icon={FileCheck2} /></> : <><Metric title="Active projects" value="1" icon={Building2} /><Metric title="Registered workers" value="3" icon={Users} /><Metric title="Confirmed wage obligations" value={demoMoney(2400)} icon={Wallet} /><Metric title="Awaiting clarification" value="1" icon={Scale} /></>}</div>
      <div className="flex flex-wrap gap-2">{worker ? <Button asChild className="min-h-11"><Link to="/explore/$role/attendance" params={{ role: guestRole }}><ClipboardCheck /> Report work</Link></Button> : <><Button className="min-h-11" onClick={() => setAction("Create Project")}><Plus /> Create Project</Button><Button variant="outline" className="min-h-11" onClick={() => setAction("Invite Worker")}><Users /> Invite Worker</Button></>}</div>
      <section className="space-y-4"><h2 className="text-lg font-bold">{worker ? "My sample assignment" : "Project requiring attention"}</h2><Project onAction={setAction} /></section>
      <section><h2 className="text-lg font-bold">Recent sample work</h2><Reports /></section>
    </>}
    {section === "projects" && <><Button className="min-h-11" onClick={() => setAction("Create Project")}><Plus /> Create Project</Button><Project onAction={setAction} /></>}
    {section === "workers" && <><Button className="min-h-11" onClick={() => setAction("Invite Worker")}><Users /> Invite Worker</Button><div className="divide-y divide-border">{demoWorkers.map(person => <article key={person.name} className="flex flex-wrap items-center justify-between gap-3 py-5"><div><p className="font-medium">{person.name}</p><p className="mt-1 text-sm text-muted-foreground">{person.role} · {demoMoney(person.dailyWage)} / day · Sample shift {person.hours}h</p></div><SampleTag /></article>)}</div></>}
    {section === "history" && <Reports />}
    {section === "reconciliation" && <Reconciliation onAction={setAction} />}
    {(section === "analytics" || section === "earnings") && <Finances worker={worker} onAction={setAction} />}
    {section === "attendance" && <form className="max-w-xl space-y-5" onSubmit={e => { e.preventDefault(); setAction("Submit Real Attendance"); }}><div className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">Sample draft only — nothing is sent or saved to a work record.</div><div className="space-y-2"><Label htmlFor="sample-task">Task</Label><Input id="sample-task" value={task} onChange={e => setTask(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="sample-hours">Hours worked</Label><Input id="sample-hours" type="number" min="0" max="24" step="0.5" value={hours} onChange={e => setHours(e.target.value)} /></div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" className="min-h-11" onClick={() => setAction("Voice work reporting")}><Mic /> Report by voice</Button><Button type="submit" className="min-h-11"><ClipboardCheck /> Submit Real Attendance</Button></div></form>}
    {section === "profile" && <section className="space-y-5"><UserIcon /><h2 className="text-xl font-bold">{displayName}</h2><dl className="grid max-w-md grid-cols-2 gap-4 text-sm"><dt className="text-muted-foreground">Account</dt><dd>Guest · Not authenticated</dd><dt className="text-muted-foreground">Role</dt><dd>Demo Worker</dd><dt className="text-muted-foreground">Email</dt><dd>Not registered</dd><dt className="text-muted-foreground">Project</dt><dd>{demoProject.name}</dd></dl><Button className="min-h-11" onClick={() => setAction("Edit real profile")}>Edit profile</Button></section>}
    <Dialog open={action !== null} onOpenChange={open => { if (!open) setAction(null); }}><DialogContent><LockKeyhole className="h-6 w-6 text-primary" /><DialogTitle>{action} requires sign-in</DialogTitle><DialogDescription>You are exploring DEMO DATA. This action cannot create records, send invitations or email, confirm work, or move money. Sign in to use your authorized account.</DialogDescription><div className="flex flex-wrap gap-2"><Button asChild className="min-h-11"><Link to="/auth">Sign In <ArrowRight /></Link></Button><Button variant="outline" className="min-h-11" onClick={() => setAction(null)}>Keep exploring</Button></div></DialogContent></Dialog>
  </>;
}
function UserIcon() { return <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-2xl font-bold text-primary">DW</div>; }
