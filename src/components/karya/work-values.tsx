import { useId, useState } from "react";
import type { LanguageCode } from "@/lib/karya";
import { reconciliationCopy } from "@/lib/reconciliation-copy";
import type { WorkValues, Agreement } from "@/lib/reconciliation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Mic } from "lucide-react";
import { VoiceInput, SpeakButton } from "./voice-input";

export type ValuesDraft = {attendance: "present" | "half_day" | "absent"; hours: string; overtime_hours: string; tasks: string; agreed_conditions: string; earned_wages: string; wage_calculation: string};
export function draftValues(values?: WorkValues | null): ValuesDraft { return {attendance: values?.attendance ?? "present", hours: values ? String(values.hours) : "", overtime_hours: values ? String(values.overtime_hours) : "0", tasks: values?.tasks ?? "", agreed_conditions: values?.agreed_conditions ?? "", earned_wages: "", wage_calculation: ""}; }
export function ValuesEditor({value, onChange, language, agreement = false}: {value: ValuesDraft; onChange: (v: ValuesDraft) => void; language: LanguageCode; agreement?: boolean}) {
  const id = useId(); const t = reconciliationCopy[language]; const [voice, setVoice] = useState(false);
  function update(key: keyof ValuesDraft, text: string) { if (key === "attendance") {if (text === "present" || text === "half_day" || text === "absent") onChange({...value, attendance: text});} else onChange({...value, [key]: text}); }
  const number = (key: "hours" | "overtime_hours" | "earned_wages", label: string) => <div className="space-y-2"><Label htmlFor={`${id}-${key}`}>{label}</Label><Input id={`${id}-${key}`} className="min-h-12 text-base" type="number" inputMode="decimal" min={0} max={key === "earned_wages" ? 999999999999 : 24} step="0.01" value={value[key]} onChange={e => update(key, e.target.value)}/></div>;
  return <div className="space-y-4"><div className="space-y-2"><Label>{t.attendance}</Label><div className="grid grid-cols-3 gap-2">{(["present", "half_day", "absent"] as const).map(a => <Button key={a} type="button" className="min-h-12 whitespace-normal px-2" variant={value.attendance === a ? "default" : "outline"} aria-pressed={value.attendance === a} onClick={() => update("attendance", a)}>{t[a]}</Button>)}</div></div><div className="grid gap-4 sm:grid-cols-2">{number("hours", t.hours)}{number("overtime_hours", t.overtime)}</div><div className="space-y-2"><Label htmlFor={`${id}-tasks`}>{t.tasks}</Label><Textarea id={`${id}-tasks`} rows={3} maxLength={2000} className="text-base" value={value.tasks} onChange={e => update("tasks", e.target.value)}/><Button type="button" variant="ghost" className="min-h-11" aria-expanded={voice} onClick={() => setVoice(!voice)}><Mic className="shrink-0"/>{t.tasks}</Button>{voice && <VoiceInput key={language} language={language} prompt={t.tasks} onConfirm={text => update("tasks", text)}/>}</div><div className="space-y-2"><Label htmlFor={`${id}-conditions`}>{t.conditions}</Label><Textarea id={`${id}-conditions`} rows={2} maxLength={2000} value={value.agreed_conditions} onChange={e => update("agreed_conditions", e.target.value)}/></div>{agreement && <>{number("earned_wages", t.wages)}<div className="space-y-2"><Label htmlFor={`${id}-calculation`}>{t.calculation}</Label><Textarea id={`${id}-calculation`} maxLength={2000} value={value.wage_calculation} onChange={e => update("wage_calculation", e.target.value)}/></div></>}</div>;
}
export function WorkValuesDisplay({values, language}: {values: WorkValues | Agreement; language: LanguageCode}) {
  const t = reconciliationCopy[language];
  const fields: [string, string | number][] = [[t.attendance, t[values.attendance]], [t.hours, values.hours], [t.overtime, values.overtime_hours], [t.tasks, values.tasks], [t.conditions, values.agreed_conditions || t.unknown]];
  if ("earned_wages" in values) fields.push([t.wages, values.earned_wages], [t.calculation, values.wage_calculation]);
  return <dl className="grid gap-3 sm:grid-cols-2">{fields.map(([label, text]) => <div key={label} className="min-w-0"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap break-words font-medium">{text}</dd></div>)}</dl>;
}
export function valuesReadback(values: WorkValues | Agreement, language: LanguageCode) {const t = reconciliationCopy[language]; return `${t.attendance}: ${t[values.attendance]}. ${t.hours}: ${values.hours}. ${t.overtime}: ${values.overtime_hours}. ${t.tasks}: ${values.tasks}. ${t.conditions}: ${values.agreed_conditions}. ${"earned_wages" in values ? `${t.wages}: ${values.earned_wages}. ${t.calculation}: ${values.wage_calculation}.` : ""}`;}
export function ValuesReadback({values, language}: {values: WorkValues | Agreement; language: LanguageCode}) {return <SpeakButton text={valuesReadback(values, language)} language={language}/>;}