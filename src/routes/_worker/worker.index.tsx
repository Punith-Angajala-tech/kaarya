import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Mic, ClipboardCheck } from "lucide-react";
import { workerWorkspaceQuery, workerHistoryQuery } from "@/lib/worker-queries";
import { workspaceHead } from "@/lib/karya";
import { useWorkerLanguage } from "@/components/karya/worker-context";
import { WorkerHistory, WorkerMoneySummary, WorkerProjectDetails, WorkerRefresh, WorkerUpdates } from "@/components/karya/worker-records";
import { Blank, PageHeading, Pager, QuerySection, Section, WorkspaceError } from "@/components/karya/workspace";
import { LoadingSkeleton } from "@/components/karya/glass";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_worker/worker/")({head: () => workspaceHead("My work", "Your KARYA projects, agreed work conditions, confirmed earnings and work updates."), loader: ({context}) => Promise.all([context.queryClient.ensureQueryData(workerWorkspaceQuery()), context.queryClient.ensureQueryData(workerHistoryQuery("receipt")), context.queryClient.ensureQueryData(workerHistoryQuery("notification"))]), pendingComponent: LoadingSkeleton, errorComponent: WorkspaceError, component: WorkerHome});
function WorkerHome() {
 const {t} = useWorkerLanguage(); const [page, setPage] = useState(0); const {data} = useSuspenseQuery(workerWorkspaceQuery(page));
 return <div className="space-y-6"><PageHeading title={`${t.hello}${data.workers[0]?.full_name ? `, ${data.workers[0].full_name}` : ""}`} action={<WorkerRefresh/>}/><div className="grid gap-3"><Button asChild className="min-h-14 whitespace-normal text-base"><Link to="/worker/attendance"><ClipboardCheck className="shrink-0"/>{t.report}</Link></Button><Button asChild variant="outline" className="min-h-14 whitespace-normal text-base"><Link to="/worker/attendance"><Mic className="shrink-0"/>{t.voice}</Link></Button></div><WorkerMoneySummary/><Section title={t.projects}>{data.projects.length ? <div className="grid gap-3">{data.projects.map(p => <WorkerProjectDetails key={`${p.project_id}:${p.worker_id}`} p={p}/>)}</div> : <Blank>No assigned projects.</Blank>}{data.project_count > 20 && <Pager page={page} count={data.project_count} onChange={setPage}/>}</Section><QuerySection><WorkerUpdates/></QuerySection><Section title={t.receipts}><QuerySection><WorkerHistory kind="receipt" compact/></QuerySection></Section></div>;
}
