import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { workerWorkspaceQuery, workerHistoryQuery } from "@/lib/worker-queries";
import { workspaceHead } from "@/lib/karya";
import { WorkerHistory, WorkerMoneySummary, WorkerProjectDetails, WorkerRefresh } from "@/components/karya/worker-records";
import { useWorkerLanguage } from "@/components/karya/worker-context";
import { PageHeading, Pager, QuerySection, Section, WorkspaceError } from "@/components/karya/workspace";
import { LoadingSkeleton } from "@/components/karya/glass";
export const Route = createFileRoute("/_worker/worker/earnings")({head: () => workspaceHead("My earnings", "Your agreed project wages, confirmed earnings, remaining wages and received payments."), loader: ({context}) => Promise.all([context.queryClient.ensureQueryData(workerWorkspaceQuery()), context.queryClient.ensureQueryData(workerHistoryQuery("payment"))]), pendingComponent: LoadingSkeleton, errorComponent: WorkspaceError, component: Earnings});
function Earnings() {
 const {t} = useWorkerLanguage(); const [page, setPage] = useState(0); const {data} = useSuspenseQuery(workerWorkspaceQuery(page));
 return <div className="space-y-6"><PageHeading title={t.earnings} action={<WorkerRefresh/>}/><WorkerMoneySummary/><p className="text-sm text-muted-foreground">{t.reportPending}</p><details className="border-y py-3"><summary className="min-h-11 cursor-pointer text-base font-semibold">{t.earned} · {t.pending}</summary><p className="mt-2 text-sm text-muted-foreground">{t.calculation}</p></details><Section title={t.projects}><div className="grid gap-3">{data.projects.map(p => <WorkerProjectDetails key={`${p.project_id}:${p.worker_id}`} p={p}/>)}</div>{data.project_count > 20 && <Pager page={page} count={data.project_count} onChange={setPage}/>}</Section><Section title={t.paid}><QuerySection><WorkerHistory kind="payment"/></QuerySection></Section><Section title={t.receipts}><QuerySection><WorkerHistory kind="receipt"/></QuerySection></Section></div>;
}