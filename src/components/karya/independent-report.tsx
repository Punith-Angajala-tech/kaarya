import { useEffect, useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardCheck, Loader2 } from "lucide-react";
import { workerReportSchema, type LanguageCode } from "@/lib/karya";
import { reconciliationRosterQuery, submitIndependentReport, workValuesSchema, type WorkValues } from "@/lib/reconciliation";
import { reconciliationCopy } from "@/lib/reconciliation-copy";
import { setAppStatus } from "@/lib/app-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { draftValues, ValuesEditor, WorkValuesDisplay, ValuesReadback } from "./work-values";

export function IndependentReportForm({projectId, language = "en", workerId = "", workDate = ""}: {projectId: string; language?: LanguageCode; workerId?: string; workDate?: string}) {
  const {data: roster} = useSuspenseQuery(reconciliationRosterQuery(projectId)); const t = reconciliationCopy[language]; const qc = useQueryClient();
  const [selected, setSelected] = useState(workerId); const [date, setDate] = useState(workDate); const [values, setValues] = useState(draftValues()); const [review, setReview] = useState<WorkValues | null>(null); const [id, setId] = useState(""); const [error, setError] = useState("");
  useEffect(() => {setId(crypto.randomUUID()); if (!workDate) setDate(new Date().toLocaleDateString("en-CA", {timeZone: "Asia/Kolkata"}));}, [workDate]);
  const save = useMutation({mutationFn: () => submitIndependentReport(workerReportSchema.parse({...values, submission_id: id, project_id: projectId, worker_id: selected, work_date: date})), onSuccess: async () => {await Promise.all([qc.invalidateQueries({queryKey: ["reconciliation"]}), qc.invalidateQueries({queryKey: ["workspace"]}), qc.invalidateQueries({queryKey: ["worker"]})]); setAppStatus("success", t.savedReport);}, onError: (e: Error) => {setError(e.message); setAppStatus("error");}});
  if (!roster.length) return <p className="text-sm text-muted-foreground">{t.noRecords}</p>;
  return <form className="space-y-4 border-y py-5" onSubmit={e => {e.preventDefault(); if (save.isPending || save.isSuccess) return;setError(""); const parsed = workerReportSchema.safeParse({...values,submission_id: id,project_id: projectId,worker_id: selected,work_date: date}); if (!parsed.success) {setError(parsed.error.issues[0]?.message ?? t.error);return;} if (!review) {setReview(workValuesSchema.parse(parsed.data));return;} save.mutate();}}>
    <h2 className="text-xl font-bold">{t.report}</h2>
    {save.isSuccess ? <p role="status" className="text-primary">{t.savedReport}</p> : <><fieldset disabled={save.isPending} className="space-y-4">
      {review ? <><p className="font-medium">{roster.find(w => w.id === selected)?.name} · {date}</p><WorkValuesDisplay values={review} language={language}/><ValuesReadback values={review} language={language}/><Button type="button" variant="outline" className="min-h-11" onClick={() => setReview(null)}>{t.correction}</Button></> : <><div className="space-y-2"><Label>{t.chooseWorker}</Label><Select value={selected} disabled={!!workerId} onValueChange={setSelected}><SelectTrigger className="min-h-12" aria-label={t.chooseWorker}><SelectValue/></SelectTrigger><SelectContent>{roster.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="independent-work-date">{t.workDate}</Label><Input id="independent-work-date" type="date" className="min-h-12" value={date} disabled={!!workDate} onChange={e => setDate(e.target.value)}/></div><ValuesEditor value={values} onChange={setValues} language={language}/></>}
    </fieldset><Button type="submit" className="min-h-12 w-full whitespace-normal" disabled={save.isPending || !id}>{save.isPending ? <Loader2 className="shrink-0 animate-spin"/> : <ClipboardCheck className="shrink-0"/>}{review ? t.save : t.reviewReport}</Button></>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </form>;
}