import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Bell } from "lucide-react";
import type { LanguageCode } from "@/lib/karya";
import { reconciliationListQuery, reconciliationInboxQuery, type ReconciliationRow } from "@/lib/reconciliation";
import { reconciliationCopy, eventLabel } from "@/lib/reconciliation-copy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Blank, DateText, Pager } from "./workspace";
export function ReconciliationStatus({state, language}: {state: ReconciliationRow["state"]; language: LanguageCode}) { return <Badge variant={state === "resolved" ? "default" : "secondary"} className="max-w-full whitespace-normal text-left">{reconciliationCopy[language][state]}</Badge>; }
export function ReviewLink({id, worker, language}: {id: string; worker: boolean; language: LanguageCode}) {
  return <Button asChild variant="ghost" className="min-h-11 px-0 text-primary">{worker ? <Link to="/worker/reconciliation/$recordId" params={{recordId: id}}>{reconciliationCopy[language].review}<ArrowRight className="shrink-0"/></Link> : <Link to="/reconciliation/$recordId" params={{recordId: id}}>{reconciliationCopy[language].review}<ArrowRight className="shrink-0"/></Link>}</Button>;
}
export function ReconciliationList({projectId = "", worker = false, language = "en"}: {projectId?: string; worker?: boolean; language?: LanguageCode}) {
  const [page, setPage] = useState(0); const {data} = useSuspenseQuery(reconciliationListQuery(projectId, page)); const t = reconciliationCopy[language];
  return <>{data.rows.length ? <ul className="divide-y">{data.rows.map(r => <li key={r.id} className="space-y-3 py-5"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="break-words font-semibold">{worker ? r.project_name : r.worker_name}</h3><p className="text-sm text-muted-foreground"><DateText date={r.work_date}/></p></div><ReconciliationStatus state={r.state} language={language}/></div>{Object.entries(r.differences).map(([field, diff]) => <p key={field} className="text-sm">{field in t ? t[field as keyof typeof t] : field === "overtime_hours" ? t.overtime : field === "agreed_conditions" ? t.conditions : field}: {t.worker} {String(diff.worker)} · {t.supervisor} {String(diff.supervisor)}{diff.delta !== undefined && <span className="block font-semibold text-primary">{t.difference}: {diff.delta} {t.hoursUnit}</span>}</p>)}<ReviewLink id={r.id} worker={worker} language={language}/></li>)}</ul> : <Blank>{t.noRecords}</Blank>}<Pager page={page} count={data.count} onChange={setPage}/></>;
}
export function ReconciliationNotifications({worker = false, language = "en"}: {worker?: boolean; language?: LanguageCode}) {
  const [page, setPage] = useState(0); const {data} = useSuspenseQuery(reconciliationInboxQuery(page)); const t = reconciliationCopy[language];
  return <div className="space-y-3"><h2 className="text-xl font-bold">{t.notifications}</h2>{data.rows.length ? <ul className="divide-y">{data.rows.map(n => <li key={n.id} className="flex gap-3 py-4"><Bell className="mt-1 h-5 w-5 shrink-0 text-primary"/><div className="min-w-0 space-y-2"><p className="break-words font-semibold">{n.project_name} · {n.worker_name}</p><p className="text-sm">{eventLabel(n.kind, language)}</p><ReconciliationStatus state={n.state} language={language}/><p className="text-xs text-muted-foreground"><DateText date={n.work_date}/></p><ReviewLink id={n.reconciliation_id} worker={worker} language={language}/></div></li>)}</ul> : <Blank>{t.noRecords}</Blank>}<Pager page={page} count={data.count} onChange={setPage}/></div>;
}