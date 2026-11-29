import { z } from "zod";

export const emailOutcomeSchema=z.object({status:z.enum(["accepted","already_sent","not_configured","failed","unconfirmed","retry_later"]),message:z.string(),providerId:z.string().optional(),providerStatus:z.number().optional()});
export type EmailOutcome=z.infer<typeof emailOutcomeSchema>;
export function notificationMessageId(id:string){return `karya-${z.string().uuid().parse(id)}@notifications.karya.invalid`;}
const base64=(value:string)=>btoa(Array.from(new TextEncoder().encode(value),b=>String.fromCharCode(b)).join(""));
const safeHeader=(value:string)=>{if(/[\r\n]/.test(value))throw new Error("Invalid email header");return /^[\x00-\x7F]*$/.test(value)?value:`=?UTF-8?B?${base64(value)}?=`;};
export function notificationRawEmail(to:string,subject:string,body:string,id:string){
 const address=z.string().email().parse(to);
 const raw=[`To: ${safeHeader(address)}`,`Subject: ${safeHeader(subject)}`,`Message-ID: <${notificationMessageId(id)}>`,`MIME-Version: 1.0`,`Content-Type: text/plain; charset=UTF-8`,`Content-Transfer-Encoding: base64`,"",base64(body)].join("\r\n");
 return base64(raw).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
export function gmailFailure(status:number,body:string):EmailOutcome {
 return {status:status===429?"retry_later":status>=500?"unconfirmed":"failed",providerStatus:status,message:`Gmail [${status}]: ${body.slice(0,1000)}`};
}