import type { LanguageCode } from "./karya";

export type VoiceState = "idle" | "listening" | "processing" | "recognising" | "recognised" | "confirming" | "saving" | "completed" | "error";
export type SpeechError = "permission" | "unsupported" | "no-speech" | "network" | "recognition" | "language";
export const speechLocales: Record<LanguageCode, string> = { en: "en-IN", te: "te-IN", hi: "hi-IN", ta: "ta-IN" };
export type SpeechAlternative = { transcript: string; confidence?: number };
type Result = ArrayLike<SpeechAlternative> & { isFinal?: boolean };
export interface RecognitionEngine {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onstart: (() => void) | null; onspeechstart: (() => void) | null; onspeechend: (() => void) | null;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<Result> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
export interface SpeechCallbacks {
  state(state: VoiceState): void; activity(active: boolean): void;
  result(text: string, alternatives: string[], ambiguous: boolean): void;
  error(error: SpeechError): void;
}
export interface SpeechSession { stop(): void; cancel(): void }
export interface SpeechProvider {
  supported(): boolean;
  listen(language: LanguageCode, callbacks: SpeechCallbacks): SpeechSession;
  speak(text: string, language: LanguageCode): boolean;
  silence(): void;
}
function constructor(): (new () => RecognitionEngine) | undefined {
  if (typeof window === "undefined") return undefined;
  const browser = window as unknown as { SpeechRecognition?: new () => RecognitionEngine; webkitSpeechRecognition?: new () => RecognitionEngine };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}
export function speechError(code: string): SpeechError {
  if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") return "permission";
  if (code === "language-not-supported") return "language";
  if (code === "network") return "network";
  if (code === "no-speech") return "no-speech";
  return "recognition";
}
/** A script mismatch is a warning, not a guess about the speaker's language. */
export function scriptMismatch(text: string, language: LanguageCode): boolean {
  const scripts: Record<LanguageCode, RegExp> = { en: /[a-z]/i, te: /[\u0c00-\u0c7f]/, hi: /[\u0900-\u097f]/, ta: /[\u0b80-\u0bff]/ };
  return /[\u0900-\u097f\u0b80-\u0bff\u0c00-\u0c7f]/.test(text) && !scripts[language].test(text);
}
let activeSession: SpeechSession | null = null;
export const browserSpeech: SpeechProvider = {
  supported: () => constructor() !== undefined,
  listen(language, callbacks) {
    activeSession?.cancel();
    browserSpeech.silence();
    const Engine = constructor();
    if (!Engine) { callbacks.error("unsupported"); return { stop() {}, cancel() {} }; }
    const engine = new Engine();
    let ended = false; let received = false; let failed = false;
    engine.lang = speechLocales[language]; engine.interimResults = true; engine.continuous = false; engine.maxAlternatives = 5;
    const detach = () => { engine.onstart = null; engine.onspeechstart = null; engine.onspeechend = null; engine.onresult = null; engine.onerror = null; engine.onend = null; };
    const session: SpeechSession = {
      stop() { if (!ended) { callbacks.state("processing"); callbacks.activity(false); try { engine.stop(); } catch { callbacks.error("recognition"); } } },
      cancel() { if (ended) return; ended = true; detach(); engine.abort(); callbacks.activity(false); callbacks.state("idle"); if (activeSession === session) activeSession = null; },
    };
    engine.onstart = () => callbacks.state("listening");
    engine.onspeechstart = () => callbacks.activity(true);
    engine.onspeechend = () => { callbacks.activity(false); callbacks.state("processing"); };
    engine.onresult = event => {
      const results = Array.from(event.results);
      const text = results.map(result => result[0]?.transcript ?? "").join(" ").trim();
      const final = results.length > 0 && results.every(result => result.isFinal !== false);
      if (!final) { callbacks.state("recognising"); return; }
      if (!text) return;
      received = true; callbacks.activity(false);
      const first = results[0];
      const alternatives = first ? Array.from(first).map(a => a.transcript.trim()).filter(Boolean) : [text];
      const confidence = first?.[0]?.confidence;
      ended = true; detach(); engine.abort(); if (activeSession === session) activeSession = null;
      callbacks.result(text, alternatives, (confidence !== undefined && confidence > 0 && confidence < 0.6) || scriptMismatch(text, language));
      callbacks.state("recognised");
    };
    engine.onerror = event => { failed = true; callbacks.activity(false); callbacks.error(speechError(event.error)); };
    engine.onend = () => { ended = true; detach(); callbacks.activity(false); if (!received && !failed) callbacks.error("no-speech"); if (activeSession === session) activeSession = null; };
    activeSession = session;
    callbacks.state("processing");
    try { engine.start(); } catch { failed = true; ended = true; detach(); callbacks.error("recognition"); if (activeSession === session) activeSession = null; }
    return session;
  },
  speak(text, language) {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return false;
    const synthesis = window.speechSynthesis;
    const voice = synthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(language));
    // Never silently read Telugu/Hindi/Tamil using an unrelated voice.
    if (!voice && language !== "en") return false;
    synthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = speechLocales[language]; utterance.rate = 0.9;
    if (voice) utterance.voice = voice;
    synthesis.speak(utterance); return true;
  },
  silence() { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); },
};