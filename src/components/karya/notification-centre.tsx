import { useEffect,useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation,useQuery,useQueryClient,useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight,Bell,CheckCheck,Mail,RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { markAllNotificationsRead,markNotificationRead,notificationQuery,unreadNotificationsQuery } from "@/lib/notifications";
import { notificationCopy,notificationTitle } from "@/lib/notification-copy";
import { notificationEmailStatus,retryNotificationEmail } from "@/lib/notifications.functions";
import type { EmailOutcome } from "@/lib/notification-email";
import type { LanguageCode } from "@/lib/karya";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Blank,PageHeading,Pager,QuerySection } from "./workspace";

export function useNotificationRealtime(userId:string){
 const qc=useQueryClient();
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;let subscribed=false;
  const refresh=()=>{if(timer)clearTimeout(timer);timer=setTimeout(()=>{void qc.invalidateQueries({queryKey:["notifications"]});},150);};
  const channel=supabase.channel(`notifications-${userId}-${crypto.randomUUID()}`).on("postgres_changes",{event:"INSERT",schema:"public",table:"app_notifications",filter:`recipient_id=eq.${userId}`},refresh).on("postgres_changes",{event:"UPDATE",schema:"public",table:"app_notifications",filter:`recipient_id=eq.${userId}`},refresh).subscribe(status=>{if(status==="SUBSCRIBED"){if(subscribed)refresh();else {const state=qc.getQueryState(["notifications","unread"]);if(!state || Date.now()-state.dataUpdatedAt>10000)refresh();}subscribed=true;}});
  const focus=()=>refresh();window.addEventListener("focus",focus);
  return()=>{if(timer)clearTimeout(timer);window.removeEventListener("focus",focus);void supabase.removeChannel(channel);};
 },[qc,userId]);
}
export function NotificationBell({worker=false,language="en"}:{worker?:boolean;language?:LanguageCode}){
 const {data:count}=useQuery(unreadNotificationsQuery());const t=notificationCopy[language];
 return <Button asChild variant="ghost" size="icon" className="relative h-11 w-11" title={t.title}><Link to={worker?"/worker/notifications":"/notifications"} aria-label={`${t.title}${count?` · ${count} ${t.unread}`:""}`}><Bell/>{Boolean(count) && <span className="absolute right-0 top-0 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] text-primary-foreground">{count && count>99?"99+":count}</span>}</Link></Button>;
}
export function NotificationCentre({language="en",worker=false}:{language?:LanguageCode;worker?:boolean}){
 const t=notificationCopy[language];const [unread,setUnread]=useState(false);const [page,setPage]=useState(0);const qc=useQueryClient();
 const allRead=useMutation({mutationFn:markAllNotificationsRead,onSuccess:()=>qc.invalidateQueries({queryKey:["notifications"]})});
 return <div className="space-y-5"><PageHeading title={t.title} action={<Button variant="ghost" size="icon" className="h-11 w-11" aria-label={t.refresh} onClick={()=>void qc.invalidateQueries({queryKey:["notifications"]})}><RefreshCw/></Button>}/><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex gap-1" role="group" aria-label={t.title}><Button variant={!unread?"secondary":"ghost"} aria-pressed={!unread} className="min-h-11" onClick={()=>{setUnread(false);setPage(0);}}>{t.all}</Button><Button variant={unread?"secondary":"ghost"} aria-pressed={unread} className="min-h-11" onClick={()=>{setUnread(true);setPage(0);}}>{t.unread}</Button></div><Button variant="ghost" className="min-h-11 whitespace-normal" disabled={allRead.isPending} onClick={()=>allRead.mutate()}><CheckCheck/>{t.markAll}</Button></div>{allRead.isError && <p role="alert" className="text-sm text-destructive">{allRead.error.message}</p>}<QuerySection><NotificationRows unread={unread} page={page} onPage={setPage} language={language} worker={worker}/></QuerySection></div>;
}
function NotificationRows({unread,page,onPage,language,worker}:{unread:boolean;page:number;onPage:(p:number)=>void;language:LanguageCode;worker:boolean}){
 const {data}=useSuspenseQuery(notificationQuery(unread,page));const t=notificationCopy[language];
 return <>{data.rows.length?<ul className="divide-y">{data.rows.map(row=><NotificationItem key={row.id} row={row} language={language} worker={worker}/>)}</ul>:<Blank>{t.empty}</Blank>}<Pager page={page} count={data.count} onChange={onPage}/></>;
}
export function NotificationPreview({language="en",worker=false}:{language?:LanguageCode;worker?:boolean}){
 const {data}=useSuspenseQuery(notificationQuery());const t=notificationCopy[language];
 return <div className="space-y-3">{data.rows.length?<ul className="divide-y">{data.rows.slice(0,3).map(row=><NotificationItem key={row.id} row={row} language={language} worker={worker}/>)}</ul>:<Blank>{t.empty}</Blank>}<Button asChild variant="outline" className="min-h-11"><Link to={worker?"/worker/notifications":"/notifications"}><Bell/>{t.title}<ArrowRight/></Link></Button></div>;
}
function NotificationItem({row,language,worker}:{row:Tables<"app_notifications">;language:LanguageCode;worker:boolean}){
 const qc=useQueryClient();const t=notificationCopy[language];const mark=useMutation({mutationFn:()=>markNotificationRead(row.id,!row.read_at),onSuccess:()=>qc.invalidateQueries({queryKey:["notifications"]})});
 const linkText=<>{t.open}<ArrowRight className="h-4 w-4 shrink-0"/></>;
 const opened=()=>{if(!row.read_at)mark.mutate();};
 return <li className="flex gap-3 py-5"><Bell className={`mt-1 h-5 w-5 shrink-0 ${row.read_at?"text-muted-foreground":"text-primary"}`}/><div className="min-w-0 flex-1 space-y-2"><div className="flex flex-wrap items-start justify-between gap-2"><h2 className="break-words font-semibold">{language==="en"?row.title:notificationTitle(row.kind,language,row.title)}</h2><Badge variant={row.read_at?"secondary":"default"}>{row.read_at?t.read:t.unread}</Badge></div><p className="break-words text-sm text-muted-foreground">{row.project_name}</p><p className="break-words text-sm">{language==="en"?row.description:notificationTitle(row.kind,language,row.description)}</p><time dateTime={row.created_at} className="block text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString(language==="en"?"en-IN":`${language}-IN`)}</time><div className="flex flex-wrap gap-2"><Button asChild variant="ghost" className="min-h-11 px-0 text-primary">{worker?(row.destination==="worker_reconciliation"?<Link to="/worker/reconciliation/$recordId" params={{recordId:row.record_id}} onClick={opened}>{linkText}</Link>:<Link to="/worker" onClick={opened}>{linkText}</Link>):(row.destination==="reconciliation"?<Link to="/reconciliation/$recordId" params={{recordId:row.record_id}} onClick={opened}>{linkText}</Link>:<Link to="/projects/$projectId" params={{projectId:row.project_id}} search={{tab:row.source_kind==="financial"?"payments":"overview"}} onClick={opened}>{linkText}</Link>)}</Button><Button variant="ghost" className="min-h-11 whitespace-normal" disabled={mark.isPending} onClick={()=>mark.mutate()}>{row.read_at?t.markUnread:t.markRead}</Button></div>{mark.isError && <p role="alert" className="text-sm text-destructive">{mark.error.message}</p>}<details><summary className="min-h-11 cursor-pointer py-3 text-xs text-muted-foreground">{t.email}</summary><EmailStatus id={row.id} language={language}/></details></div></li>;
}
function EmailStatus({id,language}:{id:string;language:LanguageCode}){
 const t=notificationCopy[language];const check=useServerFn(notificationEmailStatus);const resend=useServerFn(retryNotificationEmail);
 const [retryAt,setRetryAt]=useState(0);const [waiting,setWaiting]=useState(false);
 const defer=(result:EmailOutcome)=>{if(result.retryAfterSeconds)setRetryAt(Date.now()+result.retryAfterSeconds*1000);};
 useEffect(()=>{if(!retryAt)return;setWaiting(true);const timer=setTimeout(()=>setWaiting(false),Math.max(0,retryAt-Date.now()));return()=>clearTimeout(timer);},[retryAt]);
 const status=useMutation({mutationFn:()=>check({data:{id}}),onSuccess:defer});const send=useMutation({mutationFn:()=>resend({data:{id}}),onSuccess:defer});const result=send.data ?? status.data;
 return <div className="space-y-2 pb-3"><p role="status" className="break-words text-xs text-muted-foreground">{result?result.message:t.unknown}</p><div className="flex flex-wrap gap-2"><Button variant="outline" className="min-h-11 whitespace-normal text-xs" disabled={waiting || status.isPending || send.isPending} onClick={()=>{send.reset();status.mutate();}}><RefreshCw className="h-4 w-4"/>{t.check}</Button><Button variant="outline" className="min-h-11 whitespace-normal text-xs" disabled={waiting || status.isPending || send.isPending || result?.status==="accepted" || result?.status==="already_sent"} onClick={()=>send.mutate()}><Mail className="h-4 w-4"/>{t.resend}</Button></div>{(status.isError || send.isError) && <p role="alert" className="break-words text-xs text-destructive">{status.error?.message ?? send.error?.message}</p>}</div>;
}