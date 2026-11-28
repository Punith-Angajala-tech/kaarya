import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { setAppStatus } from "@/lib/app-status";
import { Button } from "@/components/ui/button";
import type { LanguageCode } from "@/lib/karya";

type Rec = {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};

const SPEECH_LANG: Record<LanguageCode, string> = { te: "te-IN", hi: "hi-IN", ta: "ta-IN", en: "en-IN" };

function getRecognition(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function AnimatedWaveform({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex h-8 items-center gap-1" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.span key={i} className="w-1.5 rounded-full bg-primary"
          animate={active && !reduce ? { height: [8, 28, 12, 22, 8] } : { height: 8 }}
          transition={{ duration: 0.9, repeat: active ? Infinity : 0, delay: i * 0.1 }} />
      ))}
    </div>
  );
}

/** Captures a spoken name with the browser's speech recognition; returns alternatives heard. */
export function VoiceName({ language, onHeard }: { language: LanguageCode; onHeard: (alternatives: string[]) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rec = useRef<Rec | null>(null);

  useEffect(() => { setSupported(getRecognition() !== null); }, []);

  function start() {
    const R = getRecognition();
    if (!R) return;
    const r = new R();
    r.lang = SPEECH_LANG[language];
    r.interimResults = false;
    r.maxAlternatives = 5;
    r.onresult = (e) => {
      const first = e.results[0];
      const alts: string[] = [];
      if (first) for (let i = 0; i < first.length; i++) { const t = first[i]?.transcript.trim(); if (t) alts.push(t); }
      setAppStatus("recognising");
      onHeard(alts);
    };
    r.onerror = (e) => {
      setErr(e.error === "not-allowed" ? "Microphone access was blocked. Allow it or type your name." : "We couldn't hear that. Try again or type your name.");
      setAppStatus("error");
    };
    r.onend = () => { setListening(false); };
    rec.current = r;
    setErr(null);
    setListening(true);
    setAppStatus("listening");
    r.start();
  }

  function stop() { rec.current?.stop(); }

  if (!supported) return <p className="text-sm text-muted-foreground">Voice input isn't available in this browser. Please type your name.</p>;
  return (
    <div className="flex flex-col items-center gap-3">
      <Button type="button" size="lg" className="h-16 w-16 rounded-full" onClick={listening ? stop : start} aria-label={listening ? "Stop listening" : "Speak your name"}>
        {listening ? <Square /> : <Mic />}
      </Button>
      <AnimatedWaveform active={listening} />
      <p className="text-sm text-muted-foreground">{listening ? "Listening… say your name" : "Tap and say your name"}</p>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    </div>
  );
}
