import { z } from "zod";
import { gmailFailure,notificationMessageId,notificationRawEmail,type EmailOutcome } from "./notification-email";

const GATEWAY_URL="https://connector-gateway.lovable.dev/google_mail/gmail/v1";
export function emailConfigured(){return (process.env["KARYA_EMAIL_PROVIDER"] ?? "gmail")==="gmail" && Boolean(process.env["LOVABLE_API_KEY"] && process.env["GOOGLE_MAIL_API_KEY"]);}
function headers(){return {Authorization:`Bearer ${process.env["LOVABLE_API_KEY"]}`,"X-Connection-Api-Key":process.env["GOOGLE_MAIL_API_KEY"] ?? "","Content-Type":"application/json"};}
export async function gmailSentStatus(id:string,to:string):Promise<EmailOutcome> {
 z.string().email().parse(to);if(/[\r\n]/.test(to))throw new Error("Invalid email recipient");
 if(!emailConfigured())return {status:"not_configured",message:"Gmail sending is not configured."};
 try{
  const q=new URLSearchParams({q:`in:sent to:${to} rfc822msgid:${notificationMessageId(id)}`,maxResults:"1",fields:"messages(id),resultSizeEstimate"});
  const response=await fetch(`${GATEWAY_URL}/users/me/messages?${q}`,{headers:headers(),signal:AbortSignal.timeout(15000)});
  if(!response.ok){const body=await response.text();console.error(`Gmail status [${response.status}]: ${body}`);return gmailFailure(response.status,body,response.headers.get("Retry-After"));}
  if(response.status===204)return {status:"unconfirmed",message:"Not found in Gmail Sent. Recipient delivery is unconfirmed."};
  const result=z.object({messages:z.array(z.object({id:z.string()})).optional()}).parse(await response.json());
  const saved=result.messages?.[0];
  return saved?{status:"already_sent",message:"Accepted by Gmail; recipient delivery is not confirmed.",providerId:saved.id}:{status:"unconfirmed",message:"Not found in Gmail Sent. Recipient delivery is unconfirmed."};
 }catch(error){const message=error instanceof Error?error.message:"Unknown provider failure";console.error(`Gmail status check failed: ${message}`);return {status:"unconfirmed",message:`Gmail status could not be confirmed: ${message}. No automatic resend was attempted.`};}
}
export async function sendNotificationEmail(to:string,title:string,body:string,id:string):Promise<EmailOutcome>{
 const previous=await gmailSentStatus(id,to);
 if(previous.status!=="unconfirmed" || previous.message!=="Not found in Gmail Sent. Recipient delivery is unconfirmed.")return previous;
 try{
  const response=await fetch(`${GATEWAY_URL}/users/me/messages/send`,{method:"POST",headers:headers(),body:JSON.stringify({raw:notificationRawEmail(to,`KARYA · ${title}`,body,id)}),signal:AbortSignal.timeout(15000)});
  if(!response.ok){const error=await response.text();console.error(`Gmail send [${response.status}]: ${error}`);return gmailFailure(response.status,error,response.headers.get("Retry-After"));}
  const data=z.object({id:z.string()}).safeParse(await response.json());
  if(!data.success)return {status:"unconfirmed",message:"Gmail response did not confirm acceptance. Check Sent before retrying."};
  return {status:"accepted",providerId:data.data.id,message:"Accepted by Gmail; recipient delivery is not confirmed."};
 }catch(error){const message=error instanceof Error?error.message:"Unknown provider failure";console.error(`Gmail acceptance unknown: ${message}`);return {status:"unconfirmed",message:`Gmail acceptance is unknown: ${message}. Check Sent before retrying; no automatic resend was attempted.`};}
}
export function notificationBody(row:{title:string;description:string;project_name:string;created_at:string;destination:string;record_id:string}){
 const base=process.env["KARYA_PUBLIC_URL"];
 let link="";
 if(base){const parsed=z.string().url().safeParse(base);if(parsed.success && new URL(base).protocol==="https:"){const root=base.replace(/\/$/,"");link=row.destination==="reconciliation"?`${root}/reconciliation/${row.record_id}`:row.destination==="worker_reconciliation"?`${root}/worker/reconciliation/${row.record_id}`:row.destination==="worker_project"?`${root}/worker`:`${root}/projects/${row.record_id}`;}}
 return ["KARYA — Every effort deserves recognition",row.title,`Project: ${row.project_name}`,row.description,`Saved: ${row.created_at}`,link?`Review your notification: ${link}`:"Open your KARYA notification centre to review this saved record.","This notice records a saved update, not proof of payment delivery or a decision about a discrepancy."].join("\n\n");
}