import { useState } from "react";
import { Check, Mic } from "lucide-react";
import { useWorkerLanguage } from "./worker-context";
import { VoiceInput } from "./voice-input";
import { voiceCopy } from "@/lib/voice-copy";
import { exactAttendance, exactSpokenHours, type VoiceField } from "@/lib/voice-fields";
import { Button } from "@/components/ui/button";

export function WorkerVoice({ onField, overtime }: { onField: (field: VoiceField, value: string) => void; overtime: boolean }) {
  const {language, t} = useWorkerLanguage(); const v = voiceCopy[language];
  const [open, setOpen] = useState(false); const [step, setStep] = useState(0); const [error, setError] = useState(""); const [done, setDone] = useState(false);
  const fields: VoiceField[] = overtime ? ["attendance", "hours", "tasks", "overtime_hours"] : ["attendance", "hours", "tasks"];
  const field = fields[step] ?? "tasks";
  const prompts = { attendance: v.attendance, hours: v.hours, tasks: v.tasks, overtime_hours: v.overtime };
  function confirm(text: string) {
    const value = field === "attendance" ? exactAttendance(text) : field === "tasks" ? text : exactSpokenHours(text);
    if (value === null) { setError(field === "attendance" ? v.chooseAttendance : v.number); return false; }
    onField(field, value); setError("");
    if (step < fields.length - 1) setStep(step + 1); else setDone(true);
    return true;
  }
  return <div className="space-y-3">
    <Button type="button" variant="secondary" className="min-h-12 w-full whitespace-normal" aria-expanded={open} onClick={() => { setOpen(!open); setDone(false); setStep(0); setError(""); }}><Mic className="shrink-0"/>{t.voice}</Button>
    {open && <>{done ? <p role="status" className="flex items-center gap-2 text-sm text-primary"><Check className="shrink-0"/>{t.review}</p> : <>
      <div className="flex flex-wrap gap-2">{fields.map((item, index) => <Button key={item} type="button" variant={step === index ? "default" : "ghost"} className="min-h-11 whitespace-normal text-sm" aria-pressed={step === index} onClick={() => { setStep(index); setError(""); }}>{index + 1}. {item === "overtime_hours" ? t.overtime : t[item]}</Button>)}</div>
      <VoiceInput key={`${language}-${field}`} language={language} prompt={prompts[field]} onConfirm={confirm} {...(field === "attendance" ? {choices: [t.present, t.half_day, t.absent]} : {})}/>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </>}</>}
  </div>;
}