import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { dispatchNotificationSource } from "./notifications.functions";
import { toast } from "sonner";
import { emailProjectInvitations } from "./invitation-email.functions";

export const notificationQuery=(unreadOnly=false,page=0)=>queryOptions({queryKey:["notifications","list",unreadOnly,page],queryFn:async()=>{
 let q=supabase.from("app_notifications").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id").range(page*20,page*20+19);
 if(unreadOnly)q=q.is("read_at",null);
 const {data,error,count}=await q;if(error)throw new Error("Notifications could not be loaded. Please try again.");return {rows:data,count:count ?? 0};
}});
export const unreadNotificationsQuery=()=>queryOptions({queryKey:["notifications","unread"],queryFn:async()=>{
 const {count,error}=await supabase.from("app_notifications").select("id",{count:"exact",head:true}).is("read_at",null);if(error)throw new Error("Unread count unavailable.");return count ?? 0;
}});
export async function markNotificationRead(id:string,read:boolean){const {error}=await supabase.from("app_notifications").update({read_at:read?new Date().toISOString():null}).eq("id",id);if(error)throw new Error("Read status could not be saved.");}
export async function markAllNotificationsRead(){const {error}=await supabase.from("app_notifications").update({read_at:new Date().toISOString()}).is("read_at",null);if(error)throw new Error("Read status could not be saved.");}
/** Email is a separate best-effort result; never turn a saved business record into a failed save or replay it. */
export async function notifySavedSource(kind:"project"|"invitation"|"worker"|"financial"|"reconciliation"|"report",id:string,revision?:number){
 try{let page=0;let more=true;let failed=false;while(more){const result=await dispatchNotificationSource({data:{kind,id,page,...revision!==undefined?{revision}:{}}});more=result.hasMore;page++;failed ||=result.results.some(r=>!["accepted","already_sent"].includes(r.status));}if(failed)toast.warning("Record saved. Some email alerts are unconfirmed; check the notification centre.");}
 catch{toast.warning("Record saved. Email alert status is unconfirmed; check the notification centre.");}
}
export async function deliverSavedInvitations(invitationId:string,token:string){
 try{let page=0;let more=true;while(more){const result=await emailProjectInvitations({data:{invitationId,token,page}});if(result.status==="not_configured"){toast.warning(result.message);return;}if(result.results.some(r=>!["accepted","already_sent"].includes(r.status)))toast.warning("Some invitation emails are unconfirmed. The invitation link remains available.");more=result.hasMore;page++;}}
 catch{toast.warning("Invitations are saved. Email sending is unconfirmed; you can copy the invitation link.");}
}