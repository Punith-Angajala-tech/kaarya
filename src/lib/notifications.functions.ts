import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const idInput=z.object({id:z.string().uuid()});
export const notificationEmailStatus=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(v=>idInput.parse(v)).handler(async({data,context})=>{
 const {data:row,error}=await context.supabase.from("app_notifications").select("id").eq("id",data.id).eq("recipient_id",context.userId).maybeSingle();
 if(error || !row)throw new Error("This notification is not yours.");
 const email=z.string().email().safeParse(context.claims.email);if(!email.success)throw new Error("Your verified email is unavailable.");
 const {gmailSentStatus}=await import("./notification-email.server");return gmailSentStatus(row.id,email.data);
});
export const retryNotificationEmail=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(v=>idInput.parse(v)).handler(async({data,context})=>{
 const {data:row,error}=await context.supabase.from("app_notifications").select("*").eq("id",data.id).eq("recipient_id",context.userId).maybeSingle();
 if(error || !row)throw new Error("This notification is not yours.");
 const email=z.string().email().safeParse(context.claims.email);if(!email.success)throw new Error("Your verified email is unavailable.");
 const {sendNotificationEmail,notificationBody}=await import("./notification-email.server");return sendNotificationEmail(email.data,row.title,notificationBody(row),row.id);
});
export const dispatchNotificationSource=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(v=>z.object({kind:z.enum(["project","invitation","worker","financial","reconciliation","report"]),id:z.string().uuid(),revision:z.number().int().optional(),page:z.number().int().min(0).max(1000).default(0)}).parse(v)).handler(async({data,context})=>{
 let kind:string=data.kind;let id=data.id;let actorId:string|null=context.userId;
 if(data.kind==="worker"){
  const {data:worker,error:workerError}=await context.supabase.from("workers").select("id").eq("id",id).eq("user_id",context.userId).maybeSingle();
  if(workerError || !worker)throw new Error("This verified worker account is not yours.");
  // Account linking is privileged, so its trusted trigger has no browser actor.
  actorId=null;
 }
 if(data.kind==="report"){
  const {data:report,error}=await context.supabase.from("work_reports").select("actor_id,project_id,worker_id,work_date").eq("id",data.id).maybeSingle();
  if(error || !report || report.actor_id!==context.userId)throw new Error("This report is not yours.");
  const {data:record,error:recordError}=await context.supabase.from("reconciliations").select("id").eq("project_id",report.project_id).eq("worker_id",report.worker_id).eq("work_date",report.work_date).maybeSingle();
  if(recordError || !record)throw new Error("Saved review is unavailable.");kind="reconciliation";id=record.id;
 }
 // The caller must be the actor of an RLS-visible saved event before any privileged recipient read.
 let proofQuery=context.supabase.from("app_notifications").select("source_version").eq("source_kind",kind).eq("source_id",id).eq("recipient_id",context.userId).order("created_at",{ascending:false}).limit(20);
 proofQuery=actorId===null?proofQuery.is("actor_id",null):proofQuery.eq("actor_id",actorId);
 if(data.revision!==undefined)proofQuery=proofQuery.like("source_version",`${data.revision}:%`);
 const {data:proof,error}=await proofQuery;
 if(error || !proof?.length)throw new Error("No authorised saved notification event exists.");
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 let rowsQuery=supabaseAdmin.from("app_notifications").select("*").eq("source_kind",kind).eq("source_id",id).in("source_version",proof.map(p=>p.source_version)).order("id").range(data.page*20,data.page*20+19);
 rowsQuery=actorId===null?rowsQuery.is("actor_id",null):rowsQuery.eq("actor_id",actorId);
 const {data:rows,error:rowsError}=await rowsQuery;
 if(rowsError)throw new Error("Could not load notification recipients.");
 const {sendNotificationEmail,notificationBody}=await import("./notification-email.server");
 const results=[];
 // Sequential bounded sends avoid exhausting worker connection limits. Recipient addresses never come from the browser.
 for(const row of rows){
  const {data:user,error:userError}=await supabaseAdmin.auth.admin.getUserById(row.recipient_id);
  const address=z.string().email().safeParse(user.user?.email);
  if(userError || !address.success){results.push({id:row.id,status:"failed",message:"Verified recipient email unavailable."});continue;}
  const outcome=await sendNotificationEmail(address.data,row.title,notificationBody(row),row.id);results.push({id:row.id,...outcome});if(outcome.status==="retry_later" || outcome.status==="not_configured")break;
 }
 return {results,hasMore:rows.length===20 && !results.some(r=>r.status==="retry_later" || r.status==="not_configured")};
});