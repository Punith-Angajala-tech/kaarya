import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Building2, Users, CircleAlert, Clock } from "lucide-react";
import { activityQuery, attentionQuery, deadlinesQuery, totalsQuery, workspaceHead } from "@/lib/karya";
import { NewProjectDialog } from "@/components/karya/project-form";
import { NewWorkerDialog } from "@/components/karya/worker-form";
import { LoadingSkeleton } from "@/components/karya/glass";
import { ActivityList, Blank, Deadline, Metric, PageHeading, ProjectSummaryCard, RefreshButton, Section, WorkspaceError } from "@/components/karya/workspace";
export const Route=createFileRoute("/_authenticated/dashboard")({head:()=>workspaceHead("Home","Your recorded project finances, work confirmations, activity and deadlines."),loader:({context})=>Promise.all([context.queryClient.ensureQueryData(totalsQuery()),context.queryClient.ensureQueryData(attentionQuery()),context.queryClient.ensureQueryData(deadlinesQuery()),context.queryClient.ensureQueryData(activityQuery())]),pendingComponent:()=> <LoadingSkeleton/>,errorComponent:WorkspaceError,component:Dashboard});
function Dashboard(){
 const {data:t}=useSuspenseQuery(totalsQuery());const {data:attention}=useSuspenseQuery(attentionQuery());const {data:deadlines}=useSuspenseQuery(deadlinesQuery());
 return <div className="space-y-7"><PageHeading title="Home" subtitle="Every effort deserves recognition." action={<RefreshButton/>}/>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[{label:"Active projects",value:t.active_projects,icon:Building2},{label:"Registered workers",value:t.workers,icon:Users},{label:"Pending confirmations",value:t.pending_confirmations,icon:Clock},{label:"Awaiting clarification",value:t.pending_reconciliation,icon:CircleAlert}].map(s=><div key={s.label} className="glass min-w-0 rounded-2xl p-4"><s.icon className="mb-3 h-5 w-5 text-primary"/><p className="font-display text-3xl font-bold">{s.value}</p><p className="mt-1 text-xs text-muted-foreground">{s.label}</p></div>)}</div>
 <div className="flex flex-wrap gap-2"><NewProjectDialog/><NewWorkerDialog/></div>
 <Section title="Recorded finances" action={<Link to="/analytics" className="inline-flex min-h-11 items-center gap-1 text-sm text-primary">Financial analytics <ArrowRight className="h-4 w-4"/></Link>}><div className="grid grid-cols-2 gap-3 lg:grid-cols-3"><Metric label="Pending wages" value={t.pending_wages}/><Metric label="Actual wage expense" value={t.actual_wage_expense} note="Confirmed earned wages"/><Metric label="Other recorded expenses" value={t.other_expense}/><Metric label="Recorded revenue" value={t.revenue} note={t.revenue===null?"No revenue recorded yet.":undefined}/><Metric label="Projected profit / loss" value={t.projected_result} note={`${t.projected_count} of ${t.project_count} projects have required inputs`}/><Metric label="Actual profit / loss" value={t.actual_result} note={`${t.actual_count} of ${t.project_count} projects have revenue and expenses`}/></div></Section>
 <Section title="Projects requiring attention">{attention.length?<ul className="grid gap-3 lg:grid-cols-2">{attention.map(p=><ProjectSummaryCard key={p.id} p={p}/>)}</ul>:<Blank>No projects requiring attention.</Blank>}</Section>
 <div className="grid gap-7 lg:grid-cols-2"><Section title="Recent activity"><ActivityList/></Section><Section title="Upcoming deadlines">{deadlines.length?deadlines.map(p=><Deadline key={p.id} p={p}/>):<Blank>No upcoming deadlines recorded.</Blank>}</Section></div>
 </div>;
}
