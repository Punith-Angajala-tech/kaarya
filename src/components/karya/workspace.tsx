import { useState, type ReactNode, Suspense } from "react";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Building2, CalendarDays, ChevronRight, RefreshCw, Search } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { activityQuery, formatINR, PAGE_SIZE, projectListQuery, workerListQuery } from "@/lib/karya";
import { actualResult, projectedResult } from "@/lib/finance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ErrorState, LoadingSkeleton } from "./glass";

export function WorkspaceError({error,reset}:ErrorComponentProps) {
  const router=useRouter();
  return <ErrorState message={error instanceof Error ? error.message : "Could not load records"} onRetry={()=>{void router.invalidate();reset();}}/>;
}
export function PageHeading({title,subtitle,action}:{title:string;subtitle?:string;action?:ReactNode}) {
  return <header className="flex flex-wrap items-end justify-between gap-4"><div className="min-w-0"><h1 className="text-3xl font-extrabold break-words">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}</div>{action}</header>;
}
export function Blank({children}:{children:ReactNode}) {return <div className="border-y border-dashed py-8 text-center text-sm text-muted-foreground">{children}</div>;}
export function Section({title,children,action}:{title:string;children:ReactNode;action?:ReactNode}) {
 return <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-bold">{title}</h2>{action}</div>{children}</section>;
}
export function Metric({label,value,note}:{label:string;value:number|null;note?:string|undefined}) {
 return <div className="glass min-w-0 rounded-2xl p-4"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className={`mt-2 break-all font-display text-xl font-extrabold ${value !== null && value<0 ? "text-destructive" : ""}`}>{value===null ? <span className="text-base font-medium text-muted-foreground">Not recorded</span>:formatINR(value)}</p>{note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}</div>;
}
export function FinancialMetrics({p}:{p:Tables<"project_summaries">}) {
 return <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
  <Metric label="Project budget" value={p.budget}/><Metric label="Projected wage cost" value={p.projected_wage_cost}/><Metric label="Projected other costs" value={p.projected_other_cost}/>
  <Metric label="Expected revenue" value={p.expected_revenue}/><Metric label="Actual wage expense" value={p.actual_wage_expense} note="Confirmed earned wages"/><Metric label="Pending wages" value={p.pending_wages}/>
  <Metric label="Recorded revenue" value={p.revenue}/><Metric label="Other recorded expenses" value={p.other_expense}/>
  <Metric label="Projected profit / loss" value={projectedResult(p.expected_revenue,p.projected_wage_cost,p.projected_other_cost)}/>
  <Metric label="Actual profit / loss" value={actualResult(p.revenue,p.actual_wage_expense,p.other_expense)} note="Based on recorded revenue and expenses"/>
 </div>;
}
export function DateText({date}:{date:string|null}) {return <>{date ? new Date(`${date.slice(0,10)}T12:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}) : "Not set"}</>;}
export function StatusSelect({value,onChange,options,label}:{value:string;onChange:(v:string)=>void;options:{value:string;label:string}[];label:string}) {
 return <Select value={value || "all"} onValueChange={onChange}><SelectTrigger className="min-h-11 w-full" aria-label={label}><SelectValue/></SelectTrigger><SelectContent>{options.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>;
}
export function Pager({page,count,onChange}:{page:number;count:number;onChange:(page:number)=>void}) {
 return <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground"><span>{count ? `${page*PAGE_SIZE+1}–${Math.min((page+1)*PAGE_SIZE,count)} of ${count}`:"0 records"}</span><div className="flex items-center gap-2"><Button variant="outline" size="icon" className="h-11 w-11" aria-label="Previous page" disabled={page===0} onClick={()=>onChange(page-1)}><ArrowLeft/></Button><span>Page {page+1}</span><Button variant="outline" size="icon" className="h-11 w-11" aria-label="Next page" disabled={(page+1)*PAGE_SIZE>=count} onClick={()=>onChange(page+1)}><ArrowRight/></Button></div></div>;
}
export function ProjectSummaryCard({p}:{p:Tables<"project_summaries">}) {
 if(!p.id) return null;
 return <li className="glass rounded-2xl p-4"><Link to="/projects/$projectId" params={{projectId:p.id}} className="flex min-h-11 items-center justify-between gap-3"><div className="min-w-0"><p className="font-display text-lg font-bold break-words">{p.name}</p><p className="text-sm text-muted-foreground break-words">{p.location || "Location not set"}</p></div><ChevronRight className="h-5 w-5 shrink-0 text-primary"/></Link><div className="mt-3 flex flex-wrap items-center gap-2"><Badge variant={p.status==="active"?"default":"secondary"}>{p.status}</Badge><span className="text-xs text-muted-foreground">{p.worker_count ?? 0} workers</span></div><div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs"><p><span className="text-muted-foreground">Start </span><DateText date={p.start_date}/></p><p><span className="text-muted-foreground">End </span><DateText date={p.end_date}/></p><p>{p.confirmed_attendance ?? 0} confirmed attendance records</p><p>{p.pending_reconciliation ?? 0} awaiting clarification</p><p className="col-span-2">Pending wages: {p.pending_wages===null?"No confirmed wages yet":formatINR(p.pending_wages)}</p></div><Button asChild variant="ghost" className="mt-2 min-h-11 px-0 text-primary"><Link to="/projects/$projectId" params={{projectId:p.id}} search={{tab:"overview"}}>Open project & invitation <ArrowRight/></Link></Button></li>;
}
export function ActivityList({projectId=""}:{projectId?:string}) {
 const [page,setPage]=useState(0); const {data}=useSuspenseQuery(activityQuery(projectId,page));
 return <>{data.rows.length ? <ul className="divide-y">{data.rows.map(a=><li key={a.id} className="flex items-start gap-3 py-3"><span className="mt-1 rounded-lg bg-accent p-2 text-primary"><Building2 className="h-4 w-4"/></span><div className="min-w-0 flex-1"><p className="text-sm font-medium">{a.description}</p><Link to="/projects/$projectId" params={{projectId:a.project_id}} className="break-words text-xs text-muted-foreground underline">{a.projects?.name}</Link><p className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString("en-IN")}</p></div></li>)}</ul>:<Blank>No activity recorded yet.</Blank>}{data.count>PAGE_SIZE && <Pager page={page} count={data.count} onChange={setPage}/>}</>;
}
export function ProjectPicker({value,onChange}:{value:string;onChange:(id:string)=>void}) {
 const [search,setSearch]=useState("");const [page,setPage]=useState(0);
 const {data}=useSuspenseQuery(projectListQuery({search,status:"all",page}));
 return <div className="space-y-2"><Input className="min-h-11" placeholder="Find project" aria-label="Find project" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/><StatusSelect value={value} label="Filter by project" onChange={v=>onChange(v==="all"?"":v)} options={[{value:"all",label:"All projects"},...data.rows.flatMap(p=>p.id?[{value:p.id,label:p.name ?? "Project"}]:[]),...(value && !data.rows.some(p=>p.id===value)?[{value,label:"Selected project"}]:[])]}/>{data.count>PAGE_SIZE && <Pager page={page} count={data.count} onChange={setPage}/>}</div>;
}
export function WorkerPicker({value,onChange,projectId=""}:{value:string;onChange:(id:string)=>void;projectId?:string}) {
 const [search,setSearch]=useState("");const [page,setPage]=useState(0);const {data}=useSuspenseQuery(workerListQuery(search,projectId,page));
 return <div className="space-y-2"><Input className="min-h-11" placeholder="Find worker" aria-label="Find worker" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/><StatusSelect value={value} label="Filter by worker" onChange={v=>onChange(v==="all"?"":v)} options={[{value:"all",label:"All workers"},...data.rows.flatMap(w=>w.id?[{value:w.id,label:w.full_name ?? "Worker"}]:[]),...(value && !data.rows.some(w=>w.id===value)?[{value,label:"Selected worker"}]:[])]}/>{data.count>PAGE_SIZE && <Pager page={page} count={data.count} onChange={setPage}/>}</div>;
}
export function SearchInput({value,onChange,label="Search projects"}:{value:string;onChange:(v:string)=>void;label?:string}) {return <div className="relative"><Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground"/><Input className="min-h-11 pl-9" aria-label={label} placeholder={label} value={value} onChange={e=>onChange(e.target.value)}/></div>;}
export function RefreshButton(){const router=useRouter();const [busy,setBusy]=useState(false);return <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Refresh records" disabled={busy} onClick={async()=>{setBusy(true);try {await router.options.context?.queryClient.invalidateQueries({queryKey:["workspace"]});await router.invalidate();} finally {setBusy(false);}}}><RefreshCw className={busy?"animate-spin":""}/></Button>;}
export function QuerySection({children}:{children:ReactNode}) {return <Suspense fallback={<LoadingSkeleton rows={2}/>}>{children}</Suspense>;}
export function Deadline({p}:{p:Tables<"project_summaries">}) {return p.id?<Link to="/projects/$projectId" params={{projectId:p.id}} className="flex min-h-14 items-center gap-3 border-b py-3"><CalendarDays className="h-5 w-5 text-primary"/><span className="min-w-0 flex-1 break-words text-sm font-medium">{p.name}</span><span className="text-xs text-muted-foreground"><DateText date={p.end_date}/></span></Link>:null;}
