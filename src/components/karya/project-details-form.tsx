import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, projectDetailsSchema } from "@/lib/karya";
import { setAppStatus } from "@/lib/app-status";
import { notifySavedSource } from "@/lib/notifications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
const fields=[{key:"name",label:"Project name",type:"text"},{key:"location",label:"Site location",type:"text"},{key:"start_date",label:"Start date",type:"date"},{key:"end_date",label:"End date",type:"date"},{key:"budget",label:"Project budget (₹)",type:"number"},{key:"expected_working_days",label:"Expected working days",type:"number"},{key:"projected_wage_cost",label:"Wage forecast when days are unknown (₹)",type:"number"},{key:"projected_other_cost",label:"Projected other costs (₹)",type:"number"},{key:"expected_revenue",label:"Expected revenue (₹)",type:"number"}] as const;
export function ProjectDetailsForm({project}:{project?:Tables<"projects">}) {
 const [open,setOpen]=useState(false);const [error,setError]=useState(""); const qc=useQueryClient();
 const initial=()=>Object.fromEntries(fields.map(f=>[f.key,String(project?.[f.key] ?? "")])) as Record<(typeof fields)[number]["key"],string>;
 const [form,setForm]=useState(initial);
 const save=useMutation({mutationFn:async()=>{
  const parsed=projectDetailsSchema.safeParse(form);if(!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check project details");
  const values={...parsed.data,expected_working_days:parsed.data.expected_working_days ?? null,start_date:parsed.data.start_date || null,end_date:parsed.data.end_date || null};
  const res=project?await supabase.from("projects").update(values).eq("id",project.id).select("id").single():await supabase.from("projects").insert(values).select("id").single();
  if(res.error) throw new Error(friendlyError(res.error));
  if(res.data)void notifySavedSource("project",res.data.id);
 },onSuccess:async()=>{await Promise.all([qc.invalidateQueries({queryKey:["workspace"]}),qc.invalidateQueries({queryKey:["projects"]})]);setAppStatus("success",project?"Project updated":"Project created");setOpen(false);},onError:(e:Error)=>{setAppStatus("error");setError(e.message);}});
 function submit(e:FormEvent){e.preventDefault();if(save.isPending)return;setError("");save.mutate();}
 return <Dialog open={open} onOpenChange={v=>{setOpen(v);if(v){setForm(initial());setError("");}}}><DialogTrigger asChild><Button variant={project?"outline":"default"} className="min-h-11">{project?<Pencil/>:<Plus/>}{project?"Edit overview":"New project"}</Button></DialogTrigger><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{project?"Edit project overview":"New project"}</DialogTitle></DialogHeader><form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">{fields.map(f=><div key={f.key} className="min-w-0 space-y-2"><Label htmlFor={`details-${f.key}`}>{f.label}</Label><Input id={`details-${f.key}`} className="min-h-11" type={f.type} step={f.type==="number"?"0.01":undefined} min={f.type==="number"?0:undefined} value={form[f.key]} onChange={e=>setForm({...form,[f.key]:e.target.value})} placeholder={f.type==="number"?"Not recorded":undefined}/></div>)}{error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}<Button type="submit" className="min-h-11 sm:col-span-2" disabled={save.isPending}>{save.isPending?"Saving…":"Save project"}</Button></form></DialogContent></Dialog>;
}
