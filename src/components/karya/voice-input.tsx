import { useId, useState } from "react";
import { Check, Keyboard, Mic, RotateCcw, Square, Volume2, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useSpeech } from "@/hooks/use-speech";
import type { LanguageCode } from "@/lib/karya";
import { LANGUAGES } from "@/lib/karya";
import { browserSpeech, type VoiceState } from "@/lib/speech";
import { voiceCopy } from "@/lib/voice-copy";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export function AnimatedWaveform({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  return <div className="flex h-9 items-center justify-center gap-1.5" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map(i => <motion.span key={i} className="w-1 rounded-full bg-primary" animate={active && !reduce ? { height: [8, 16 + (i % 3) * 8, 10, 22, 8] } : { height: 8 }} transition={{ duration: 0.7, repeat: active && !reduce ? Infinity : 0, delay: i * 0.08 }} />)}</div>;
}
export function VoiceStatus({ state, language }: { state: VoiceState; language: LanguageCode }) {
  return <p role="status" aria-live="polite" className="text-sm font-medium text-muted-foreground">{voiceCopy[language][state]}</p>;
}
export function SpeakButton({ text, language, instruction = false }: { text: string; language: LanguageCode; instruction?: boolean }) {
  const [unavailable, setUnavailable] = useState(false); const t = voiceCopy[language];
  return <div><Button type="button" variant="ghost" className="min-h-11 whitespace-normal" title={instruction ? t.replay : t.read} onClick={() => setUnavailable(!browserSpeech.speak(text, language))}><Volume2 className="shrink-0" />{instruction ? t.replay : t.read}</Button>{unavailable && <p role="status" className="text-sm text-muted-foreground">{t.noVoice}</p>}</div>;
}

export function VoiceInput({ language, prompt, onConfirm, choices, maxLength = 2000 }: {
  language: LanguageCode; prompt: string; onConfirm: (text: string) => boolean | void;
  choices?: string[]; maxLength?: number;
}) {
  const speech = useSpeech(language); const t = voiceCopy[language]; const id = useId();
  const [manual, setManual] = useState(false); const [noVoice, setNoVoice] = useState(false);
  const capturing = ["processing", "listening", "recognising"].includes(speech.state);
  const editing = manual || speech.state === "recognised" || speech.state === "confirming";
  const errorText = speech.error === "permission" ? t.permission : speech.error === "network" ? t.network : speech.error === "no-speech" ? t.noSpeech : speech.error === "language" ? t.languageError : speech.error === "unsupported" ? t.unavailable : t.recognition;
  function read(text: string) { setNoVoice(!speech.speak(text)); }
  return <section className="space-y-3 border-y py-4" aria-label={prompt} lang={language}>
    <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-primary">{LANGUAGES.find(l => l.code === language)?.label}</span><VoiceStatus state={speech.state} language={language}/></div>
    <p className="break-words text-base font-medium">{prompt}</p>
    <div className="flex flex-wrap items-center justify-center gap-3">
      {speech.supported && <Button type="button" size="icon" className="h-14 w-14 shrink-0 rounded-full" title={capturing ? t.stop : t.speak} aria-label={capturing ? t.stop : t.speak} aria-pressed={capturing} onClick={() => { setManual(false); capturing ? speech.stop() : speech.start(); }}>{capturing ? <Square/> : <Mic/>}</Button>}
      <AnimatedWaveform active={speech.active}/>
      <Button type="button" variant="ghost" size="icon" className="h-11 w-11 shrink-0" title={t.replay} aria-label={t.replay} disabled={capturing} onClick={() => read(prompt)}><Volume2/></Button>
      <Button type="button" variant="ghost" size="icon" className="h-11 w-11 shrink-0" title={t.manual} aria-label={t.manual} onClick={() => { speech.reset(); setManual(true); speech.correct(""); }}><Keyboard/></Button>
    </div>
    {!speech.supported && <p className="text-sm text-muted-foreground">{t.unavailable}</p>}
    {speech.error && <p role="alert" className="text-sm text-destructive">{errorText}</p>}
    {noVoice && <p role="status" className="text-sm text-muted-foreground">{t.noVoice}</p>}
    {editing && <div className="space-y-3">
      {speech.ambiguous && <p role="alert" className="text-sm text-muted-foreground">{t.ambiguous}</p>}
      <Label htmlFor={id}>{t.correction}</Label>
      <Textarea id={id} value={speech.text} rows={3} maxLength={maxLength} onChange={e => speech.correct(e.target.value)} className="text-base"/>
      {choices && <div className="flex flex-wrap gap-2">{choices.map(choice => <Button key={choice} type="button" variant={speech.text === choice ? "default" : "outline"} className="min-h-11 whitespace-normal" onClick={() => speech.correct(choice)}>{choice}</Button>)}</div>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="min-h-11 whitespace-normal" disabled={!speech.text.trim()} onClick={() => { if (speech.state !== "confirming") { speech.review(); return; } if (onConfirm(speech.text) !== false) { speech.complete(); setManual(false); } }}><Check className="shrink-0"/>{speech.state === "confirming" ? t.confirm : t.review}</Button>
        <Button type="button" variant="secondary" size="icon" className="h-11 w-11" aria-label={t.read} title={t.read} onClick={() => read(speech.text)}><Volume2/></Button>
        {speech.supported && <Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label={t.retry} title={t.retry} onClick={() => { setManual(false); speech.start(); }}><RotateCcw/></Button>}
        <Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label={t.discard} title={t.discard} onClick={() => { speech.reset(); setManual(false); }}><X/></Button>
      </div>
    </div>}
  </section>;
}