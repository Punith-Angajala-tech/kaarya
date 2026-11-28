import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { setAppStatus } from "@/lib/app-status";
import { defaultRecordFilters, formatINR, friendlyError, projectQuery, projectSummaryQuery, workerListQuery, workspaceHead } from "@/lib/karya";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LoadingSkeleton } from "@/components/karya/glass";
import { InvitePanel } from "@/components/karya/invite-panel";
import { ProjectDetailsForm } from "@/components/karya/project-details-form";
import { FinancialRecordForm, FinancialRecordsPaged, Receipts, WorkReports, WorkStatuses } from "@/components/karya/records";
import { ActivityList, Blank, DateText, FinancialMetrics, PageHeading, Pager, QuerySection, SearchInput, Section, StatusSelect, WorkspaceError } from "@/components/karya/workspace";
const tabSchema=z.enum(["overview","workers","reports","attendance","reconciliation","payments","receipts","activity"]);
export const Route=createFileRoute("/_authenticated/projects/$projectId")({
 head:()=>workspaceHead("Project workspace","Project overview, roster, reports, attendance, reconciliation, payments and shared receipts."),
 validateSearch:(s):{tab?:z.infer<typeof tabSchema>}=>s["tab"] ? {tab:tabSchema.catch("overview").parse(s["tab"])} : {},
 loader:async({context,params})=>{const [p]=await Promise.all([context.queryClient.ensureQueryData(projectQuery(params.projectId)),context.queryClient.ensureQueryData(projectSummaryQuery(params.projectId))]);if(!p)throw notFound();},
 pendingComponent:()=> <LoadingSkeleton/>,errorComponent:WorkspaceError,notFoundComponent:()=> <Blank>Project not found. <Link to="/projects" className="text-primary underline">Back to projects</Link></Blank>,component:ProjectPage,
});
function ProjectPage(){
 const {projectId}=Route.useParams();const {tab:initialTab="overview"}=Route.useSearch();const [tab,setTab]=useState(initialTab);const navigate=Route.useNavigate();const {data:p}=useSuspenseQuery(projectQuery(projectId));const {data:summary}=useSuspenseQuery(projectSummaryQuery(projectId));const qc=useQueryClient();const [page,setPage]=useState(0);
 const setStatus=useMutation({mutationFn:async(status:string)=>{const valid=z.enum(["active","paused","completed"]).parse(status);const {error}=await supabase.from("projects").update({status:valid}).eq("id",projectId);if(error)throw new Error(friendlyError(error));},onSuccess:async()=>{await Promise.all([qc.invalidateQueries({queryKey:["workspace"]}),qc.invalidateQueries({queryKey:["projects"]})]);setAppStatus("success","Status updated");},onError:(e:Error)=>{toast.error(e.message);setAppStatus("error");}});
 if(!p)return null;const filters={...defaultRecordFilters,projectId,page};
 return <div className="space-y-5"><Button asChild variant="ghost" className="min-h-11 px-0"><Link to="/projects"><ArrowLeft/> Projects</Link></Button><PageHeading title={p.name} subtitle={p.location || "Location not set"} action={<div className="w-40"><fieldset disabled={setStatus.isPending}><StatusSelect value={p.status} label="Project status" onChange={v=>{if(!setStatus.isPending)setStatus.mutate(v);}} options={[{value:"active",label:"Active"},{value:"paused",label:"Paused"},{value:"completed",label:"Completed"}]}/></fieldset></div>}/><Tabs value={tab} onValueChange={v=>{setTab(tabSchema.parse(v));setPage(0);void navigate({search:{tab:tabSchema.parse(v)},replace:true});}}><div className="max-w-full overflow-x-auto border-b pb-2"><TabsList className="h-auto justify-start bg-transparent p-0">{tabSchema.options.map(t=><TabsTrigger key={t} value={t} className="min-h-11 capitalize">{t}</TabsTrigger>)}</TabsList></div>
 <TabsContent value="overview" className="space-y-6 pt-4"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Start: <DateText date={p.start_date}/> · End: <DateText date={p.end_date}/></p>{p.status!=="completed" && <ProjectDetailsForm project={p}/>}</div><FinancialMetrics p={summary}/><InvitePanel projectId={projectId} active={p.status==="active"}/></TabsContent>
 <TabsContent value="workers" className="pt-4"><QuerySection><Roster projectId={projectId} readOnly={p.status==="completed"}/></QuerySection></TabsContent>
 <TabsContent value="reports" className="pt-4"><QuerySection><WorkReports filters={filters} onPage={setPage}/></QuerySection></TabsContent>
 <TabsContent value="attendance" className="pt-4"><Section title="Confirmed attendance"><QuerySection><Receipts filters={filters} onPage={setPage} attendanceOnly/></QuerySection></Section></TabsContent>
 <TabsContent value="reconciliation" className="pt-4"><QuerySection><WorkStatuses filters={filters} onPage={setPage}/></QuerySection></TabsContent>
 <TabsContent value="payments" className="space-y-4 pt-4">{p.status!=="completed" && <FinancialRecordForm projectId={projectId}/>}<QuerySection><FinancialRecordsPaged filters={filters} onPage={setPage}/></QuerySection></TabsContent>
 <TabsContent value="receipts" className="pt-4"><QuerySection><Receipts filters={filters} onPage={setPage}/></QuerySection></TabsContent>
 <TabsContent value="activity" className="pt-4"><QuerySection><ActivityList projectId={projectId}/></QuerySection></TabsContent>
 </Tabs></div>;
}
function Roster({projectId,readOnly}:{projectId:string;readOnly:boolean}){
 const [search,setSearch]=useState("");const [page,setPage]=useState(0);const [mode,setMode]=useState("assigned");const {data}=useSuspenseQuery(workerListQuery(search,mode==="assigned"?projectId:"",page));const qc=useQueryClient();
 const toggle=useMutation({mutationFn:async({workerId,assign}:{workerId:string;assign:boolean})=>{const r=assign?await supabase.from("project_workers").insert({project_id:projectId,worker_id:workerId}):await supabase.from("project_workers").delete().eq("project_id",projectId).eq("worker_id",workerId);if(r.error)throw new Error(friendlyError(r.error));},onSuccess:async()=>{await Promise.all([qc.invalidateQueries({queryKey:["workspace"]}),qc.invalidateQueries({queryKey:["projects"]})]);setAppStatus("success","Roster updated");},onError:(e:Error)=>{toast.error(e.message);setAppStatus("error");}});
 return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><SearchInput value={search} label="Search roster" onChange={v=>{setSearch(v);setPage(0);}}/><StatusSelect value={mode} label="Roster view" onChange={v=>{setMode(v);setPage(0);}} options={[{value:"assigned",label:"Assigned workers"},{value:"all",label:"All registered workers"}]}/></div>{data.rows.length?<ul className="divide-y">{data.rows.map(w=>w.id?<li key={w.id} className="flex min-h-16 items-center gap-3 py-3"><Checkbox id={`roster-${w.id}`} checked={w.project_ids?.includes(projectId) ?? false} disabled={readOnly || toggle.isPending} onCheckedChange={v=>{if(w.id)toggle.mutate({workerId:w.id,assign:v===true});}}/><label htmlFor={`roster-${w.id}`} className="min-w-0 flex-1"><span className="block break-words font-semibold">{w.full_name}</span><span className="block text-xs text-muted-foreground">{w.trade || "Category not set"} · {w.access_confirmed?"Access confirmed":"Not joined yet"}</span></label><span className="text-xs">{formatINR(w.daily_rate ?? 0)}/day</span></li>:null)}</ul>:<Blank>No workers in this view. <Link to="/workers" className="text-primary underline">Registered workers</Link></Blank>}<Pager page={page} count={data.count} onChange={setPage}/></div>;
}
