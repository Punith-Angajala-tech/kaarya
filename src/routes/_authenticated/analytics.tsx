import { lazy, Suspense, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { defaultRecordFilters,financeQuery,workspaceHead,type RecordFilters } from "@/lib/karya";
import { FinancialRecordsPaged } from "@/components/karya/records";
import { FinanceMetricGrid } from "@/components/karya/finance-metrics";
import { FinanceProjectDetails } from "@/components/karya/finance-project-details";
import { Blank,PageHeading,Pager,ProjectPicker,QuerySection,RefreshButton,Section,StatusSelect,WorkspaceError } from "@/components/karya/workspace";
import { LoadingSkeleton } from "@/components/karya/glass";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
const FinanceCharts=lazy(()=>import("@/components/karya/finance-charts").then(m=>({default:m.FinanceCharts})));
export const Route=createFileRoute("/_authenticated/analytics")({head:()=>workspaceHead("Financial analytics","Recorded cash expenses, confirmed wage obligations, budget utilisation and project forecasts for your KARYA workspace."),loader:({context})=>context.queryClient.ensureQueryData(financeQuery()),pendingComponent:()=> <LoadingSkeleton/>,errorComponent:WorkspaceError,component:Analytics});
function Analytics(){
 const [f,setF]=useState<RecordFilters>(defaultRecordFilters);
 const [projectPage,setProjectPage]=useState(0);
 const change=(p:Partial<RecordFilters>)=>{setF({...f,...p,page:0});if(p.projectId!==undefined)setProjectPage(0);};
 return <div className="space-y-7"><PageHeading title="Financial analytics" action={<RefreshButton/>}/><div className="max-w-sm"><QuerySection><ProjectPicker value={f.projectId} onChange={v=>change({projectId:v})}/></QuerySection></div><QuerySection><FinancialOverview projectId={f.projectId} page={projectPage} onPage={setProjectPage}/></QuerySection><Section title="Financial records"><div className="grid items-end gap-3 sm:grid-cols-3"><StatusSelect value={f.kind} label="Financial record filter" onChange={v=>change({kind:v})} options={[{value:"all",label:"All record types"},{value:"revenue",label:"Revenue"},{value:"expense",label:"Other expenses"},{value:"wage_payment",label:"Wage payments"}]}/><div className="space-y-2"><Label htmlFor="analytics-from">Records from</Label><Input id="analytics-from" className="min-h-11" type="date" value={f.from} onChange={e=>change({from:e.target.value})}/></div><div className="space-y-2"><Label htmlFor="analytics-to">Records to</Label><Input id="analytics-to" className="min-h-11" type="date" value={f.to} onChange={e=>change({to:e.target.value})}/></div></div><QuerySection><FinancialRecordsPaged filters={f} onPage={page=>setF({...f,page})}/></QuerySection></Section></div>;
}
function FinancialOverview({projectId,page,onPage}:{projectId:string;page:number;onPage:(page:number)=>void}){
 const {data}=useSuspenseQuery(financeQuery(projectId,page));
 return <div className="space-y-7"><FinanceMetricGrid totals={data.totals}/><Section title={projectId?"Project financial position":`Project comparisons · ${data.totals.project_count} projects`}>{data.projects.length?<FinanceProjectDetails projects={data.projects}/>:<Blank>No projects recorded.</Blank>}{!projectId && data.totals.project_count>20 && <Pager page={page} count={data.totals.project_count} onChange={onPage}/>}</Section><Suspense fallback={<LoadingSkeleton/>}><FinanceCharts projects={data.projects} trends={data.trends}/></Suspense></div>;
}