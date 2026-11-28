import { useEffect, useRef, useState } from "react";
import type { LanguageCode } from "@/lib/karya";
import { browserSpeech, type SpeechProvider, type SpeechSession, type SpeechError, type VoiceState } from "@/lib/speech";

export function useSpeech(language: LanguageCode, provider: SpeechProvider = browserSpeech) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<VoiceState>("idle");
  const [active, setActive] = useState(false);
  const [text, setText] = useState("");
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [ambiguous, setAmbiguous] = useState(false);
  const [error, setError] = useState<SpeechError | null>(null);
  const session = useRef<SpeechSession | null>(null);
  useEffect(() => {
    setSupported(provider.supported()); setText(""); setState("idle"); setError(null); setAmbiguous(false);
    return () => { session.current?.cancel(); session.current = null; provider.silence(); };
  }, [language, provider]);
  function start() {
    session.current?.cancel(); setError(null); setText(""); setAlternatives([]); setAmbiguous(false);
    session.current = provider.listen(language, {
      state: setState, activity: setActive,
      result: (value, values, uncertain) => { setText(value); setAlternatives(values); setAmbiguous(uncertain); },
      error: value => { setError(value); setState("error"); },
    });
  }
  function reset() { session.current?.cancel(); provider.silence(); setText(""); setState("idle"); setError(null); setActive(false); }
  return { supported, state, active, text, alternatives, ambiguous, error, start, stop: () => session.current?.stop(), reset,
    correct: (value: string) => { setText(value); setState("confirming"); },
    review: () => { session.current?.cancel(); setState("confirming"); },
    complete: () => { session.current?.cancel(); setState("completed"); },
    speak: (value: string) => { session.current?.cancel(); return provider.speak(value, language); },
  };
}