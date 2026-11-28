import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { workerWorkspaceQuery, workerHistoryQuery, type WorkerHistoryKind } from "@/lib/worker-queries";
import { workspaceHead } from "@/lib/karya";
import { WorkerReportForm } from "@/components/karya/worker-report-form";
import { WorkerHistory, WorkerRefresh } from "@/components/karya/worker-records";
import { useWorkerLanguage } from "@/components/karya/worker-context";
import { PageHeading, QuerySection, Section, WorkspaceError } from "@/components/karya/workspace";
import { LoadingSkeleton } from "@/components/karya/glass";
import { Button } from "@/components/ui/button";
import { ReconciliationList } from "@/components/karya/reconciliation-list";
import { reconciliationCopy } from "@/lib/reconciliation-copy";
export const Route = createFileRoute("/_worker/worker/attendance")({head: () => workspaceHead("My attendance", "Review and submit your own attendance, hours, overtime and completed tasks on KARYA."), loader: ({context}) => Promise.all([context.queryClient.ensureQueryData(workerWorkspaceQuery()), context.queryClient.ensureQueryData(workerHistoryQuery())]), pendingComponent: LoadingSkeleton, errorComponent: WorkspaceError, component: Attendance});
function Attendance() {
 const {t, language} = useWorkerLanguage(); const [kind, setKind] = useState<WorkerHistoryKind>("all");
 return <div className="space-y-6"><PageHeading title={t.attendance} action={<WorkerRefresh/>}/><WorkerReportForm/><Section title={reconciliationCopy[language].title}><QuerySection><ReconciliationList worker language={language}/></QuerySection></Section><Section title={t.history}><div className="flex flex-wrap gap-2">{(["all", "report", "receipt", "payment"] as const).map(k => <Button key={k} variant={kind === k ? "secondary" : "ghost"} className="min-h-11 whitespace-normal" aria-pressed={kind === k} onClick={() => setKind(k)}>{k === "all" ? t.all : k === "report" ? t.reportLabel : k === "receipt" ? t.receiptLabel : t.paid}</Button>)}</div><QuerySection><WorkerHistory key={kind} kind={kind}/></QuerySection></Section></div>;
}