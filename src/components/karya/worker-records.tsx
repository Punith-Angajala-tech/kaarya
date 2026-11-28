import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Bell, CheckCircle2, Download, RefreshCw } from "lucide-react";
import { formatINR } from "@/lib/karya";
import { workerHistoryQuery, workerWorkspaceQuery, type WorkerHistoryKind, type WorkerHistoryRow, type WorkerProject } from "@/lib/worker-queries";
import { remainingWages } from "@/lib/finance";
import { useWorkerLanguage } from "./worker-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getReconciliationDetail, downloadSharedReceipt } from "@/lib/reconciliation";
import { reconciliationCopy } from "@/lib/reconciliation-copy";
import { ReconciliationNotifications } from "./reconciliation-list";
import { Blank, DateText, Pager, Section, QuerySection } from "./workspace";

export function WorkerRefresh() {
 const qc = useQueryClient(); const [busy, setBusy] = useState(false); const {t} = useWorkerLanguage();
 return <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={t.refresh} disabled={busy} onClick={async () => {setBusy(true); try {await Promise.all([qc.invalidateQueries({queryKey: ["worker"]}), qc.invalidateQueries({queryKey: ["reconciliation"]})]);} finally {setBusy(false);}}}><RefreshCw className={busy ? "animate-spin" : ""}/></Button>;
}
export function WorkerMoneySummary() {
 const {data} = useSuspenseQuery(workerWorkspaceQuery()); const {t} = useWorkerLanguage();
 const values = [[t.earned, data.earned], [t.pending, remainingWages(data.earned, data.paid)], [t.paid, data.paid]] as const;
 return <div className="space-y-3"><dl className="grid gap-3 sm:grid-cols-3">{values.map(([label, value]) => <div key={label} className="min-w-0 border-b py-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-2xl font-bold">{value === null ? <span className="text-base font-medium">{label === t.paid ? t.noPayments : t.noEarnings}</span> : formatINR(value)}</dd></div>)}</dl><p className="text-sm text-muted-foreground">{t.days}: {data.confirmed_days} · {t.awaiting}: {data.awaiting} · {t.clarification}: {data.clarification}</p></div>;
}
export function WorkerProjectDetails({p}: {p: WorkerProject}) {
 const {t} = useWorkerLanguage();
 return <article className="glass min-w-0 space-y-3 rounded-2xl p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="break-words text-xl font-bold">{p.name}</h3><Badge variant="secondary">{p.status}</Badge></div><p className="break-words text-muted-foreground">{p.location}</p><dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">{t.start}</dt><dd><DateText date={p.start_date}/></dd></div><div><dt className="text-muted-foreground">{t.end}</dt><dd><DateText date={p.end_date}/></dd></div><div className="min-w-0"><dt className="text-muted-foreground">{t.dailyWage}</dt><dd className="break-words font-semibold">{p.daily_wage === null ? t.notRecorded : formatINR(p.daily_wage)}</dd></div><div><dt className="text-muted-foreground">{t.dailyHours}</dt><dd>{p.daily_hours ?? t.notRecorded}</dd></div><div className="col-span-2"><dt className="text-muted-foreground">{t.role}</dt><dd className="break-words">{p.project_role || t.notRecorded}</dd></div></dl>{p.instructions && <p className="whitespace-pre-wrap break-words text-sm">{p.instructions}</p>}</article>;
}
async function downloadReceipt(r: WorkerHistoryRow) {
 if (r.reconciliation_id) {downloadSharedReceipt(await getReconciliationDetail(r.reconciliation_id)); return;}
 const text = [`KARYA — Shared work receipt`, `Project: ${r.project_name}`, `Receipt: ${r.id}`, `Date: ${r.work_date}`, `Attendance: ${r.attendance}`, `Hours: ${r.hours}`, `Confirmed overtime: ${r.overtime_hours ?? "Not recorded"}`, `Tasks: ${r.tasks}`, `Confirmed earned wages: ${r.amount === null ? "Not recorded" : formatINR(r.amount)}`, `Status: Confirmed by both parties`].join("\n");
 const url = URL.createObjectURL(new Blob([text], {type: "text/plain;charset=utf-8"})); const a = document.createElement("a"); a.href = url; a.download = `karya-receipt-${r.work_date}-${r.id}.txt`; a.click(); URL.revokeObjectURL(url);
}
export function WorkerHistory({kind = "all", compact = false}: {kind?: WorkerHistoryKind; compact?: boolean}) {
 const [page, setPage] = useState(0); const [error, setError] = useState(""); const {data} = useSuspenseQuery(workerHistoryQuery(kind, page)); const {t, language} = useWorkerLanguage(); const reviewCopy = reconciliationCopy[language];
 const rows = compact ? data.rows.slice(0, 3) : data.rows;
 return <div className="space-y-3">{rows.length ? <ul className="divide-y">{rows.map(r => <li key={`${r.kind}-${r.id}`} className="space-y-2 py-4"><div className="flex flex-wrap justify-between gap-2"><span className="text-base font-semibold">{r.kind === "payment" ? t.paymentLabel : r.kind === "receipt" ? t.receiptLabel : r.source === "worker" ? t.reportLabel : t.supervisorResponse}</span><Badge variant={r.status === "needs_clarification" ? "destructive" : "secondary"}>{r.status && r.status in reviewCopy ? reviewCopy[r.status as keyof typeof reviewCopy] : r.status === "paid" ? t.paid : r.status === "needs_clarification" ? t.clarification : t.awaiting}</Badge></div><p className="break-words text-sm font-medium">{r.project_name} · <DateText date={r.work_date}/></p>{r.hours !== null && <p className="text-sm">{t.hours}: {r.hours} · {t.overtime}: {r.overtime_hours ?? t.notRecorded}</p>}{r.attendance && <p className="text-sm">{t.attendance}: {r.attendance === "present" ? t.present : r.attendance === "absent" ? t.absent : t.half_day}</p>}<p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{r.tasks}</p>{r.amount !== null && <p className="font-semibold">{formatINR(r.amount)}</p>}<p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("en-IN")}</p>{r.kind === "receipt" && <Button variant="outline" className="min-h-11" onClick={() => {setError(""); void downloadReceipt(r).catch(e => setError(e instanceof Error ? e.message : "Could not download receipt"));}}><Download/> {t.receiptLabel}</Button>}</li>)}</ul> : <Blank>{kind === "payment" ? t.noPayments : kind === "receipt" ? t.noReceipts : kind === "notification" ? t.noUpdates : t.noReports}</Blank>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}{!compact && data.count > 20 && <Pager page={page} count={data.count} onChange={setPage}/>}</div>;
}
export function WorkerUpdates() {
 const {data} = useSuspenseQuery(workerWorkspaceQuery()); const {t, language} = useWorkerLanguage();
 return <Section title={t.updates} action={<Bell className="h-5 w-5 text-primary"/>}><p className="flex gap-2 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary"/>{t.verified}</p>{data.clarification > 0 && <Button asChild variant="outline" className="min-h-11"><Link to="/worker/attendance">{t.clarification}: {data.clarification}</Link></Button>}<QuerySection><ReconciliationNotifications worker language={language}/></QuerySection><WorkerHistory kind="notification" compact/></Section>;
}