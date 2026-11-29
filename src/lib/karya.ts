import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const LANGUAGES = [
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "en", label: "English" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const projectSchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(120),
  location: z.string().trim().max(200),
  start_date: z.string().trim(),
});

export const workerSchema = z.object({
  full_name: z.string().trim().min(2, "Name needs at least 2 characters").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[0-9+ ]{10,15}$/.test(v), "Phone must be 10–15 digits"),
  trade: z.string().trim().max(80),
  preferred_language: z.enum(["te", "hi", "ta", "en"]),
  daily_rate: z.coerce.number().min(0, "Wage cannot be negative").max(100000, "Wage looks too high"),
});

export function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
}

/** Turn a database error into a message a supervisor can act on. */
export function friendlyError(err: { message?: string; code?: string } | null | undefined) {
  if (!err) return "Something went wrong. Please try again.";
  if (err.code === "23505") return "A worker with this email is already registered.";
  if (err.code === "23514") return "Some details are not valid. Please check the form.";
  return err.message ?? "Something went wrong. Please try again.";
}

export const projectsQuery = () =>
  queryOptions({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, location, start_date, status, created_at, project_workers(count)")
        .order("created_at", { ascending: false });
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });

export const workersQuery = () =>
  queryOptions({
    queryKey: ["workers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workers")
        .select("id, full_name, email, phone, trade, preferred_language, daily_rate, created_at")
        .order("created_at", { ascending: false });
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });

export const projectQuery = (projectId: string) =>
  queryOptions({
    queryKey: ["projects", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .maybeSingle();
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });


export const PAGE_SIZE = 20;
export const moneyInput = z.union([z.literal(""), z.coerce.number().finite().min(0).max(999999999999)]).transform(v => v === "" ? null : Number(v));
export const projectDetailsSchema = projectSchema.extend({
  end_date: z.string(), budget: moneyInput, projected_wage_cost: moneyInput,
  projected_other_cost: moneyInput, expected_revenue: moneyInput,
  expected_working_days: z.union([z.literal(""), z.coerce.number().int().min(1).max(3660)]).transform(v => v === "" ? null : v).optional(),
}).refine(v => !v.start_date || !v.end_date || v.end_date >= v.start_date, {message: "End date cannot be before start date", path: ["end_date"]});
const requiredNumber = (label: string, min: number, max: number) => z.union([z.number(), z.string().trim().min(1, `${label} is required`)]).transform(Number).pipe(z.number().finite().min(min, `${label} must be at least ${min}`).max(max, `${label} must be no more than ${max}`));
export const projectRosterWorkerSchema = z.object({
  full_name: z.string().trim().min(2, "Enter the worker's full name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid registered email").max(254),
  role: z.string().trim().max(80),
});
export const completeProjectSchema = z.object({
  name: z.string().trim().min(2, "Enter a project name").max(120),
  location: z.string().trim().min(1, "Enter the project location").max(200),
  description: z.string().trim().min(1, "Enter a project description").max(2000),
  worker_count: requiredNumber("Worker count", 1, 500).pipe(z.number().int("Worker count must be a whole number")),
  budget: requiredNumber("Budget", 0, 999999999999),
  start_date: z.string().date("Choose a valid start date"),
  end_date: z.string().date("Choose a valid end date"),
  daily_hours: requiredNumber("Daily working hours", 0.25, 24),
  daily_wage: requiredNumber("Daily wage", 0, 100000),
  worker_category: z.string().trim().max(80),
  overtime_policy: z.string().trim().max(1000),
  break_schedule: z.string().trim().max(1000),
  perks: z.string().trim().max(1000),
  instructions: z.string().trim().max(2000),
  roster: z.array(projectRosterWorkerSchema).min(1, "Register at least one worker").max(500),
}).superRefine((p, ctx) => {
  if (p.end_date < p.start_date) ctx.addIssue({code: "custom", path: ["end_date"], message: "End date cannot be before start date"});
  if (p.worker_count !== p.roster.length) ctx.addIssue({code: "custom", path: ["worker_count"], message: `Declared ${p.worker_count} workers but registered ${p.roster.length}`});
  const emails = new Set<string>();
  p.roster.forEach((w, i) => {
    if (emails.has(w.email)) ctx.addIssue({code: "custom", path: ["roster", i, "email"], message: "This email is already in the project roster"});
    emails.add(w.email);
  });
});
export const completeProjectRequestSchema = z.object({requestId: z.string().uuid(), invitationToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/), project: completeProjectSchema});
export const projectAssignmentsQuery = (projectId: string) => queryOptions({queryKey: ["workspace", "assignments", projectId], queryFn: async () => {
  const {data, error} = await supabase.from("project_workers").select("worker_id, daily_wage, project_role").eq("project_id", projectId).order("created_at").limit(500);
  if (error) throw new Error(friendlyError(error)); return data;
}});
export const projectInvitationStatusQuery = (projectId: string) => queryOptions({queryKey: ["invitations", projectId, "active-status"], queryFn: async () => {
  const {data, error} = await supabase.from("invitations").select("expires_at").eq("project_id", projectId).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", {ascending: false}).limit(1);
  if (error) throw new Error(friendlyError(error)); return data[0] ?? null;
}});
export const financialSchema = z.object({
  kind: z.enum(["revenue", "expense", "wage_payment"]),
  amount: z.coerce.number().finite().positive("Enter an amount greater than zero").max(999999999999).refine(v=>Math.abs(v*100-Math.round(v*100))<0.000001,"Use up to two decimal places"),
  recorded_on: z.string().date("Choose a valid date"),
  description: z.string().trim().min(2, "Add a description").max(500),
});
const totalsSchema = z.object({
  active_projects: z.number(), workers: z.number(), project_count: z.number(),
  pending_wages: z.number().nullable(), actual_wage_expense: z.number().nullable(),
  other_expense: z.number().nullable(), revenue: z.number().nullable(),
  pending_confirmations: z.number(), pending_reconciliation: z.number(),
  projected_result: z.number().nullable(), actual_result: z.number().nullable(),
  projected_count: z.number(), actual_count: z.number(),
});
export const totalsQuery = () => queryOptions({queryKey: ["workspace", "totals"], staleTime: 30_000, queryFn: async () => {
  const {data, error} = await supabase.rpc("supervisor_totals");
  if(error) throw new Error(friendlyError(error));
  return totalsSchema.parse(data);
}});
const financialAmount = z.number().nullable();
const financeAmountsSchema = z.object({budget:financialAmount,projected_wages:financialAmount,earned:financialAmount,paid:financialAmount,other_expense:financialAmount,revenue:financialAmount,expenses:financialAmount,pending:financialAmount,projected_result:financialAmount,actual_result:financialAmount});
export const financeProjectSchema = financeAmountsSchema.extend({id:z.string().uuid(),name:z.string(),status:z.string(),expected_working_days:z.number().nullable(),forecast_source:z.string(),projected_other_cost:financialAmount,expected_revenue:financialAmount,worker_count:z.number(),receipt_count:z.number(),pending_confirmations:z.number(),pending_reconciliation:z.number(),utilisation:financialAmount});
export const financeResponseSchema = z.object({totals:financeAmountsSchema.extend({project_count:z.number(),budget_count:z.number(),forecast_count:z.number(),projected_count:z.number(),actual_count:z.number()}),projects:z.array(financeProjectSchema),trends:z.array(z.object({month:z.string(),revenue:financialAmount,paid:financialAmount,expenses:financialAmount,earned:financialAmount}))});
export type FinanceSummary = z.infer<typeof financeResponseSchema>["totals"];
export type FinanceProject = z.infer<typeof financeProjectSchema>;
export const financeQuery = (projectId="",page=0) => queryOptions({queryKey:["workspace","finance",projectId,page],queryFn:async()=>{
  const {data,error}=await supabase.rpc("supervisor_finance",{...projectId?{_project_id:projectId}:{},_page:page});
  if(error) throw new Error(friendlyError(error));
  return financeResponseSchema.parse(data);
}});
export const activityQuery = (projectId = "", page = 0) => queryOptions({queryKey: ["workspace", "activity", projectId, page], queryFn: async () => {
  let q = supabase.from("project_activity").select("*, projects(name)", {count: "exact"}).order("created_at", {ascending:false}).order("id");
  if(projectId) q = q.eq("project_id", projectId);
  const {data,error,count} = await q.range(page * PAGE_SIZE, (page+1)*PAGE_SIZE-1);
  if(error) throw new Error(friendlyError(error));
  return {rows:data, count:count ?? 0};
}});
export type ProjectFilters = {search:string; status:string; page:number; from?:string; to?:string};
export const projectListQuery = (f:ProjectFilters) => queryOptions({queryKey:["workspace", "project-list", f], queryFn:async () => {
  let q = supabase.from("project_summaries").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id");
  if(f.search) q=q.ilike("name",`%${f.search.replace(/[%_]/g, "")}%`);
  if(f.status === "attention") q=q.or(`pending_reconciliation.gt.0,pending_confirmations.gt.0,pending_wages.gt.0,and(status.neq.completed,end_date.lte.${new Date(Date.now()+7*86400000).toLocaleDateString("en-CA")})`);
  else if(f.status === "ongoing") q=q.neq("status","completed");
  else if(f.status !== "all") q=q.eq("status",f.status);
  if(f.from) q=q.gte("end_date",f.from);
  if(f.to) q=q.lte("end_date",f.to);
  const {data,error,count}=await q.range(f.page*PAGE_SIZE,(f.page+1)*PAGE_SIZE-1);
  if(error) throw new Error(friendlyError(error));
  return {rows:data,count:count ?? 0};
}});
export const attentionQuery = () => queryOptions({queryKey:["workspace","attention"],queryFn:async()=>{
  const {data,error}=await supabase.from("project_summaries").select("*").or(`pending_reconciliation.gt.0,pending_confirmations.gt.0,pending_wages.gt.0,and(status.neq.completed,end_date.lt.${new Date().toLocaleDateString("en-CA")})`).order("end_date",{nullsFirst:false}).limit(8);
  if(error) throw new Error(friendlyError(error)); return data;
}});
export const deadlinesQuery = () => queryOptions({queryKey:["workspace","deadlines"],queryFn:async()=>{
  const {data,error}=await supabase.from("project_summaries").select("*").neq("status","completed").gte("end_date",new Date().toLocaleDateString("en-CA")).order("end_date").limit(5);
  if(error) throw new Error(friendlyError(error)); return data;
}});
export const projectSummaryQuery = (id:string) => queryOptions({queryKey:["workspace","project",id],queryFn:async()=>{
  const {data,error}=await supabase.from("project_summaries").select("*").eq("id",id).single();
  if(error) throw new Error(friendlyError(error)); return data;
}});
export const workerListQuery = (search="",projectId="",page=0,access="all") => queryOptions({queryKey:["workspace","worker-list",search,projectId,page,access],queryFn:async()=>{
  let q=supabase.from("worker_summaries").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id");
  if(search) q=q.ilike("full_name",`%${search.replace(/[%_]/g, "")}%`);
  if(projectId) q=q.contains("project_ids",[projectId]);
  if(access!=="all") q=q.eq("access_confirmed",access==="confirmed");
  const {data,error,count}=await q.range(page*PAGE_SIZE,(page+1)*PAGE_SIZE-1);
  if(error) throw new Error(friendlyError(error)); return {rows:data,count:count ?? 0};
}});
export type RecordFilters = {projectId:string; workerId:string; from:string; to:string; page:number; kind:string};
export const defaultRecordFilters:RecordFilters={projectId:"",workerId:"",from:"",to:"",page:0,kind:"all"};
export const financialRecordsQuery = (f:RecordFilters) => queryOptions({queryKey:["workspace","financial-records",f],queryFn:async()=>{
  let q=supabase.from("financial_records").select("*, projects(name), workers(full_name)",{count:"exact"}).order("recorded_on",{ascending:false}).order("created_at",{ascending:false}).order("id");
  if(f.projectId) q=q.eq("project_id",f.projectId);
  if(f.workerId) q=q.eq("worker_id",f.workerId);
  if(f.kind!=="all") q=q.eq("kind",f.kind);
  if(f.from) q=q.gte("recorded_on",f.from);
  if(f.to) q=q.lte("recorded_on",f.to);
  const {data,error,count}=await q.range(f.page*PAGE_SIZE,(f.page+1)*PAGE_SIZE-1);
  if(error) throw new Error(friendlyError(error)); return {rows:data,count:count ?? 0};
}});
export const receiptsQuery = (f:RecordFilters) => queryOptions({queryKey:["workspace","receipts",f],queryFn:async()=>{
  let q=supabase.from("work_receipts").select("*, projects(name), workers(full_name), financial_records(amount)",{count:"exact"}).order("work_date",{ascending:false}).order("id");
  if(f.projectId) q=q.eq("project_id",f.projectId);
  if(f.workerId) q=q.eq("worker_id",f.workerId);
  if(f.from) q=q.gte("work_date",f.from);
  if(f.to) q=q.lte("work_date",f.to);
  const {data,error,count}=await q.range(f.page*PAGE_SIZE,(f.page+1)*PAGE_SIZE-1);
  if(error) throw new Error(friendlyError(error)); return {rows:data,count:count ?? 0};
}});
export const reportsQuery = (f:RecordFilters) => queryOptions({queryKey:["workspace","reports",f],queryFn:async()=>{
  let q=supabase.from("work_reports").select("*, projects(name), workers(full_name)",{count:"exact"}).order("work_date",{ascending:false}).order("id");
  if(f.projectId) q=q.eq("project_id",f.projectId);
  if(f.workerId) q=q.eq("worker_id",f.workerId);
  if(f.from) q=q.gte("work_date",f.from);
  if(f.to) q=q.lte("work_date",f.to);
  const {data,error,count}=await q.range(f.page*PAGE_SIZE,(f.page+1)*PAGE_SIZE-1);
  if(error) throw new Error(friendlyError(error)); return {rows:data,count:count ?? 0};
}});
export const preferencesQuery = () => queryOptions({queryKey:["workspace","preferences"],queryFn:async()=>{
  const {data,error}=await supabase.from("supervisor_preferences").select("preferred_language").maybeSingle();
  if(error) throw new Error(friendlyError(error)); return data;
}});
export const workspaceHead = (title:string,description:string) => ({meta:[
  {title:`${title} — KARYA`},{name:"description",content:description},
  {property:"og:title",content:`${title} — KARYA`},{property:"og:description",content:description},
  {property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex"},
]});
export const workStatusQuery = (f:RecordFilters) => queryOptions({queryKey:["workspace","work-status",f],queryFn:async()=>{
 let q=supabase.from("work_day_status").select("*",{count:"exact"}).order("work_date",{ascending:false}).order("project_id").order("worker_id");
 if(f.projectId) q=q.eq("project_id",f.projectId);
 if(f.workerId) q=q.eq("worker_id",f.workerId);
 if(f.from) q=q.gte("work_date",f.from);
 if(f.to) q=q.lte("work_date",f.to);
 if(f.kind!=="all") q=q.eq("status",f.kind);
 const {data,error,count}=await q.range(f.page*PAGE_SIZE,(f.page+1)*PAGE_SIZE-1);
 if(error) throw new Error(friendlyError(error));
 const pids=[...new Set(data.flatMap(r=>r.project_id?[r.project_id]:[]))];const wids=[...new Set(data.flatMap(r=>r.worker_id?[r.worker_id]:[]))];
 if(!data.length) return {rows:[],count:count ?? 0};
 const [ps,ws]=await Promise.all([supabase.from("projects").select("id,name").in("id",pids),supabase.from("workers").select("id,full_name").in("id",wids)]);
 if(ps.error || ws.error) throw new Error(friendlyError(ps.error ?? ws.error));
 return {rows:data.map(r=>({...r,project_name:ps.data.find(p=>p.id===r.project_id)?.name ?? "Project",worker_name:ws.data.find(w=>w.id===r.worker_id)?.full_name ?? "Worker"})),count:count ?? 0};
}});

export const workerReportSchema = z.object({
  submission_id: z.string().uuid(), worker_id: z.string().uuid(), project_id: z.string().uuid(),
  work_date: z.string().date("Choose a valid work date"),
  attendance: z.enum(["present", "half_day", "absent"]),
  hours: requiredNumber("Working hours", 0, 24).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.000001, "Use up to two decimal places"),
  overtime_hours: requiredNumber("Overtime hours", 0, 24).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.000001, "Use up to two decimal places"),
  tasks: z.string().max(2000, "Task details must be no more than 2000 characters"),
  agreed_conditions: z.string().max(2000).default(""),
}).superRefine((v, ctx) => {
  if (v.overtime_hours > v.hours) ctx.addIssue({code: "custom", path: ["overtime_hours"], message: "Overtime cannot exceed total working hours"});
  if (v.attendance === "absent" && (v.hours !== 0 || v.overtime_hours !== 0)) ctx.addIssue({code: "custom", path: ["hours"], message: "An absent day must have zero work and overtime hours"});
  if (v.attendance !== "absent" && v.hours === 0) ctx.addIssue({code: "custom", path: ["hours"], message: "Enter the hours you worked"});
  if (v.attendance !== "absent" && !v.tasks.trim()) ctx.addIssue({code: "custom", path: ["tasks"], message: "Describe the work you completed"});
});
