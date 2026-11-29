import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { completeProjectSchema, formatINR } from "@/lib/karya";
import { createCompleteProject, prepareProjectInvitation } from "@/lib/project-creation.functions";
import { setAppStatus } from "@/lib/app-status";
import { deliverSavedInvitations,notifySavedSource } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const fields = {
  name: "Project name", location: "Project location", description: "Project description", worker_count: "Total number of workers", budget: "Total project budget (₹)", start_date: "Start date", end_date: "End date",
  daily_hours: "Daily working hours", daily_wage: "Daily wage per worker (₹)", worker_category: "Worker category (optional)", overtime_policy: "Overtime policy (optional)", break_schedule: "Break schedule (optional)", perks: "Project perks (optional)", instructions: "Additional instructions (optional)",
} as const;
type Field = keyof typeof fields;
type RosterEntry = { key: string; full_name: string; email: string; role: string };
type Draft = Record<Field, string> & { roster: RosterEntry[] };
const blankWorker = (): RosterEntry => ({key: crypto.randomUUID(), full_name: "", email: "", role: ""});
const initial = (): Draft => ({name: "", location: "", description: "", worker_count: "1", budget: "", start_date: "", end_date: "", daily_hours: "", daily_wage: "", worker_category: "", overtime_policy: "", break_schedule: "", perks: "", instructions: "", roster: []});
const steps = ["Project details", "Work conditions", "Worker registration", "Review & submit"];
const shortSteps = ["Details", "Conditions", "Workers", "Review"];
const projectFields: Field[] = ["name", "location", "description", "worker_count", "budget", "start_date", "end_date"];
const conditionFields: Field[] = ["daily_hours", "daily_wage", "worker_category", "overtime_policy", "break_schedule", "perks", "instructions"];
const multiFields: Field[] = ["description", "overtime_policy", "break_schedule", "perks", "instructions"];
const pageSize = 5;

export function ProjectCreationDialog() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(initial);
  const [step, setStep] = useState(0);
  const [page, setPage] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [saved, setSaved] = useState<{projectId: string; link: string; expiresAt: string} | null>(null);
  const identity = useRef<{requestId: string; token: string} | null>(null);
  const pending = useRef(false);
  const scrollArea = useRef<HTMLDivElement>(null);
  useEffect(() => {if (scrollArea.current) scrollArea.current.scrollTop = 0;}, [step, page]);
  const qc = useQueryClient();
  const prepare = useServerFn(prepareProjectInvitation);
  const create = useServerFn(createCompleteProject);
  const save = useMutation({
    mutationFn: async () => {
      const project = completeProjectSchema.parse(draft);
      if (!identity.current) identity.current = {requestId: crypto.randomUUID(), token: (await prepare()).token};
      const submission = identity.current;
      const result = await create({data: {requestId: submission.requestId, invitationToken: submission.token, project}});
      void notifySavedSource("project",result.projectId);
      void notifySavedSource("invitation",result.invitationId);
      void deliverSavedInvitations(result.invitationId,submission.token);
      return {...result, link: `${window.location.origin}/join?invite=${encodeURIComponent(submission.token)}`};
    },
    onSuccess: (result) => {
      setSaved(result);
      setAppStatus("success", "Project and roster saved");
      void Promise.all([qc.invalidateQueries({queryKey: ["workspace"]}), qc.invalidateQueries({queryKey: ["projects"]}), qc.invalidateQueries({queryKey: ["workers"]}),qc.invalidateQueries({queryKey:["notifications"]})]);
    },
    onError: (e: Error) => {setFailure(e.message); setAppStatus("error");},
    onSettled: () => {pending.current = false;},
  });
  function update(key: Field, value: string) {setDraft(d => ({...d, [key]: value})); setErrors(e => {const next = {...e}; delete next[key]; return next;});}
  function validate(nextStep: number) {
    const parsed = completeProjectSchema.safeParse(draft);
    const relevant = !parsed.success ? parsed.error.issues.filter(i => {
      const key = String(i.path[0]);
      if (nextStep === 0) return projectFields.includes(key as Field) && !(key === "worker_count" && i.code === "custom");
      if (nextStep === 1) return conditionFields.includes(key as Field);
      return true;
    }) : [];
    if (!relevant.length) {setErrors({}); return true;}
    const found: Record<string, string> = {};
    for (const issue of relevant) found[issue.path.join(".")] ??= issue.message;
    setErrors(found);
    const first = relevant[0];
    if (first?.path[0] === "roster" && typeof first.path[1] === "number") setPage(Math.floor(first.path[1] / pageSize));
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    return false;
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (save.isPending || pending.current) return;
    setFailure("");
    if (step < 3) {if (validate(step)) {setStep(step + 1); setPage(0);} return;}
    if (!validate(3)) {setStep(2); return;}
    pending.current = true;
    save.mutate();
  }
  function changeWorker(index: number, key: "full_name" | "email" | "role", value: string) {
    setDraft(d => ({...d, roster: d.roster.map((w, i) => i === index ? {...w, [key]: value} : w)}));
    setErrors(e => {const next = {...e}; delete next[`roster.${index}.${key}`]; return next;});
  }
  const visible = draft.roster.slice(page * pageSize, (page + 1) * pageSize);
  const renderField = (key: Field) => {
    const id = `create-${key}`;
    const error = errors[key];
    const numeric = ["worker_count", "budget", "daily_hours", "daily_wage"].includes(key);
    const maxLength = key === "name" ? 120 : key === "location" ? 200 : key === "description" || key === "instructions" ? 2000 : key === "worker_category" ? 80 : 1000;
    return <div key={key} className={cn("min-w-0 space-y-2", multiFields.includes(key) && "sm:col-span-2")}><Label htmlFor={id}>{fields[key]}</Label>{multiFields.includes(key) ? <Textarea id={id} value={draft[key]} maxLength={maxLength} rows={3} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} onChange={e => update(key, e.target.value)}/> : <Input id={id} className="min-h-11" value={draft[key]} type={key.endsWith("date") ? "date" : numeric ? "number" : "text"} inputMode={numeric ? "decimal" : undefined} min={key === "worker_count" ? 1 : key === "daily_hours" ? 0.25 : numeric ? 0 : undefined} max={key === "worker_count" ? 500 : key === "daily_hours" ? 24 : key === "daily_wage" ? 100000 : undefined} step={key === "worker_count" ? 1 : numeric ? "0.01" : undefined} maxLength={maxLength} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} onChange={e => update(key, e.target.value)}/>} {error && <p id={`${id}-error`} className="text-sm text-destructive">{error}</p>}</div>;
  };
  function reset() {setDraft({...initial(), roster: [blankWorker()]}); setStep(0); setPage(0); setSaved(null); setErrors({}); setFailure(""); identity.current = null;}
  return <Dialog open={open} onOpenChange={v => {if (save.isPending) return; if (v && (saved || !draft.roster.length)) reset(); setOpen(v);}}><DialogTrigger asChild><Button className="min-h-11"><Plus/> New project</Button></DialogTrigger><DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-3xl flex-col gap-4 overflow-hidden rounded-2xl p-4 sm:p-6" aria-describedby={undefined}><DialogHeader><DialogTitle>{saved ? "Project created" : "New project"}</DialogTitle></DialogHeader>
  {saved ? <div className="space-y-5 overflow-y-auto"><CheckCircle2 className="h-10 w-10 text-primary"/><div><h2 className="break-words text-xl font-bold">{draft.name}</h2><p className="mt-1 text-sm text-muted-foreground">{draft.roster.length} workers registered · {formatINR(Number(draft.daily_wage))}/worker/day</p></div><div className="space-y-2"><Label htmlFor="created-invitation">Invitation link</Label><Input id="created-invitation" readOnly value={saved.link}/><p className="text-sm text-muted-foreground">Expires {new Date(saved.expiresAt).toLocaleString("en-IN")}</p><Button className="min-h-11" onClick={async () => {try {await navigator.clipboard.writeText(saved.link); toast.success("Invitation link copied");} catch {toast.error("Select the invitation link and copy it.");}}}><Copy/> Copy Invitation Link</Button></div><p className="text-sm text-muted-foreground">Project saved. Recipient email delivery is unconfirmed.</p><Button asChild variant="outline" className="min-h-11"><Link to="/projects/$projectId" params={{projectId: saved.projectId}} search={{tab: "overview"}} onClick={() => setOpen(false)}>Open project <ArrowRight/></Link></Button></div> : <>
  <ol aria-label="Creation progress" className="grid grid-cols-4 gap-2">{steps.map((title, i) => <li key={title} className="min-w-0"><div className={cn("flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold", i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")} aria-current={i === step ? "step" : undefined}>{i < step ? <Check className="h-4 w-4"/> : i + 1}</div><p className={cn("mt-1 break-words text-xs", i === step ? "font-semibold" : "text-muted-foreground")}><span className="sm:hidden">{shortSteps[i]}</span><span className="hidden sm:inline">{title}</span></p></li>)}</ol>
  <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col gap-4"><div ref={scrollArea} className="min-h-0 flex-1 overflow-y-auto pr-1"><fieldset disabled={save.isPending} className="space-y-4"><legend className="mb-4 text-lg font-semibold">{steps[step]}</legend>
  {step === 0 && <div className="grid gap-4 sm:grid-cols-2">{projectFields.map(renderField)}</div>}
  {step === 1 && <div className="grid gap-4 sm:grid-cols-2">{conditionFields.map(renderField)}</div>}
  {step === 2 && <><p className="text-sm font-medium">{draft.roster.length} registered / {draft.worker_count || "0"} declared</p>{errors["worker_count"] && <p role="alert" className="text-sm text-destructive">{errors["worker_count"]}</p>}{errors["roster"] && <p role="alert" className="text-sm text-destructive">{errors["roster"]}</p>}<div className="divide-y">{visible.map((w, offset) => {const i = page * pageSize + offset; return <div key={w.key} className="space-y-3 py-4"><div className="flex items-center justify-between"><h3 className="font-semibold">Worker {i + 1}</h3><Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label={`Remove worker ${i + 1}`} onClick={() => {setDraft(d => ({...d, roster: d.roster.filter((_, j) => j !== i)})); setPage(Math.max(0, Math.min(page, Math.ceil((draft.roster.length - 1) / pageSize) - 1))); setErrors({});}}><Trash2/></Button></div><div className="grid gap-3 sm:grid-cols-2">{(["full_name", "email", "role"] as const).map(key => {const id = `roster-${i}-${key}`; const error = errors[`roster.${i}.${key}`]; return <div key={key} className="min-w-0 space-y-2"><Label htmlFor={id}>{key === "full_name" ? "Full name" : key === "email" ? "Registered email" : "Role / category (optional)"}</Label><Input id={id} className="min-h-11" value={w[key]} type={key === "email" ? "email" : "text"} autoCapitalize={key === "email" ? "none" : "words"} maxLength={key === "email" ? 254 : key === "full_name" ? 120 : 80} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} onChange={e => changeWorker(i, key, e.target.value)}/>{error && <p id={`${id}-error`} className="text-sm text-destructive">{error}</p>}</div>;})}</div></div>;})}</div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" className="min-h-11" disabled={draft.roster.length >= 500} onClick={() => {setDraft(d => ({...d, roster: [...d.roster, blankWorker()]})); setPage(Math.floor(draft.roster.length / pageSize));}}><Plus/> Add worker</Button>{Number(draft.worker_count) > draft.roster.length && Number(draft.worker_count) <= 500 && <Button type="button" variant="secondary" className="min-h-11" onClick={() => setDraft(d => ({...d, roster: [...d.roster, ...Array.from({length: Number(d.worker_count) - d.roster.length}, blankWorker)]}))}><Plus/> Add remaining workers</Button>}</div></>}
  {step === 3 && <><dl className="grid gap-4 sm:grid-cols-2">{Object.entries(fields).map(([key, label]) => <div key={key} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap break-words text-sm font-medium">{key === "budget" || key === "daily_wage" ? formatINR(Number(draft[key as Field])) : draft[key as Field] || "Not specified"}</dd></div>)}</dl><h3 className="border-t pt-4 font-semibold">Worker roster · {draft.roster.length}</h3><ul className="divide-y">{visible.map(w => <li key={w.key} className="py-3"><p className="break-words font-medium">{w.full_name}</p><p className="break-all text-sm text-muted-foreground">{w.email}</p><p className="text-sm text-muted-foreground">{w.role || draft.worker_category || "Role not specified"} · {formatINR(Number(draft.daily_wage))}/day</p></li>)}</ul></>}
  {(step === 2 || step === 3) && draft.roster.length > pageSize && <div className="flex items-center justify-between gap-2"><Button type="button" variant="outline" size="icon" className="h-11 w-11" aria-label="Previous roster page" disabled={!page} onClick={() => setPage(p => p - 1)}><ArrowLeft/></Button><span className="text-xs">{page * pageSize + 1}–{Math.min((page + 1) * pageSize, draft.roster.length)} of {draft.roster.length}</span><Button type="button" variant="outline" size="icon" className="h-11 w-11" aria-label="Next roster page" disabled={(page + 1) * pageSize >= draft.roster.length} onClick={() => setPage(p => p + 1)}><ArrowRight/></Button></div>}
  </fieldset></div>{failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}<div className="flex items-center justify-between gap-3 border-t pt-3"><Button type="button" variant="outline" className="min-h-11" disabled={!step || save.isPending} onClick={() => {setStep(s => s - 1); setPage(0); setErrors({});}}><ArrowLeft/> Back</Button><Button type="submit" className="min-h-11" disabled={save.isPending}>{save.isPending ? <><Loader2 className="animate-spin"/> Saving…</> : step === 3 ? <>Create project <Check/></> : <>Continue <ArrowRight/></>}</Button></div></form></>}
  </DialogContent></Dialog>;
}