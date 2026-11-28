import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LANGUAGES, type LanguageCode } from "@/lib/karya";
import { workerWorkspaceQuery } from "@/lib/worker-queries";
import { workerCopy } from "@/lib/worker-copy";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
const Context = createContext<{language: LanguageCode; setLanguage: (l: LanguageCode) => void}>({language: "en", setLanguage: () => {}});
export function WorkerLanguageProvider({children}: {children: ReactNode}) {
  const {data} = useSuspenseQuery(workerWorkspaceQuery());
  const [language, setLanguage] = useState<LanguageCode>(data.workers[0]?.preferred_language ?? "en");
  const key = `karya-worker-language-${data.workers[0]?.id ?? "unassigned"}`;
  useEffect(() => {const stored = localStorage.getItem(key); if (stored === "en" || stored === "te" || stored === "hi" || stored === "ta") setLanguage(stored);}, [key]);
  return <Context.Provider value={{language, setLanguage: l => {setLanguage(l); localStorage.setItem(key, l);}}}>{children}</Context.Provider>;
}
export function useWorkerLanguage() {const value = useContext(Context); return {...value, t: workerCopy[value.language]};}
export function WorkerLanguageSelect() {
  const {language, setLanguage, t} = useWorkerLanguage();
  return <Select value={language} onValueChange={v => {if (v === "en" || v === "te" || v === "hi" || v === "ta") setLanguage(v);}}><SelectTrigger aria-label={t.language} className="min-h-11 w-full"><SelectValue/></SelectTrigger><SelectContent>{LANGUAGES.map(l => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent></Select>;
}