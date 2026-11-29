import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const emailProjectInvitations=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(v=>z.object({invitationId:z.string().uuid(),token:z.string().regex(/^[A-Za-z0-9_-]{43}$/),page:z.number().int().min(0).max(25).default(0)}).parse(v)).handler(async({data,context})=>{
 const {data:allowed,error:roleError}=await context.supabase.rpc("has_role",{_user_id:context.userId,_role:"supervisor"});if(roleError || !allowed)throw new Error("Supervisor access required.");
 const {data:invite,error}=await context.supabase.from("invitations").select("project_id,token_hash,expires_at,revoked_at,projects(name)").eq("id",data.invitationId).eq("supervisor_id",context.userId).maybeSingle();
 const {sha256Hex}=await import("./access.server");
 if(error || !invite || invite.revoked_at || new Date(invite.expires_at).getTime()<=Date.now() || await sha256Hex(data.token)!==invite.token_hash)throw new Error("This invitation is invalid, expired or revoked.");
 const publicUrl=process.env["KARYA_PUBLIC_URL"];
 if(!publicUrl || !z.string().url().safeParse(publicUrl).success || new URL(publicUrl).protocol!=="https:")return {results:[],hasMore:false,status:"not_configured" as const,message:"Invitation email needs the published KARYA address. Your invitation link remains available to copy."};
 const {data:roster,error:rosterError}=await context.supabase.from("project_workers").select("worker_id,workers(full_name,email)").eq("project_id",invite.project_id).order("worker_id").range(data.page*20,data.page*20+19);
 if(rosterError)throw new Error("Could not read your saved project roster.");
 const {sendNotificationEmail}=await import("./notification-email.server");const results=[];
 for(const row of roster){if(!row.workers)continue;
  const hash=await sha256Hex(`invite:${data.invitationId}:${row.worker_id}`);const id=`${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-a${hash.slice(17,20)}-${hash.slice(20,32)}`;
  const body=["KARYA — Every effort deserves recognition",`Hello ${row.workers.full_name},`,`You have been invited to ${invite.projects?.name ?? "your project"}.`,`Open your invitation: ${publicUrl.replace(/\/$/,"")}/join?invite=${encodeURIComponent(data.token)}`,`Expires: ${invite.expires_at}`,"Verify your registered email using the sign-in code. Never share your code. This email contains no sign-in code."].join("\n\n");
  const outcome=await sendNotificationEmail(row.workers.email,"Your project invitation",body,id);results.push({workerId:row.worker_id,...outcome});if(outcome.status==="retry_later" || outcome.status==="not_configured")break;
 }
 return {results,hasMore:roster.length===20 && !results.some(r=>r.status==="retry_later" || r.status==="not_configured"),status:"processed" as const,message:"Invitation email attempts processed. Recipient delivery is unconfirmed."};
});