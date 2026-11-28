import type { LanguageCode } from "@/lib/karya";
import { voiceCopy } from "@/lib/voice-copy";
import { VoiceInput } from "./voice-input";
export { AnimatedWaveform } from "./voice-input";

/** Only the explicitly reviewed name is passed to roster matching. */
export function VoiceName({ language, onHeard }: { language: LanguageCode; onHeard: (alternatives: string[]) => void }) {
  return <VoiceInput key={language} language={language} prompt={voiceCopy[language].name} maxLength={200} onConfirm={text => onHeard([text.trim()])}/>;
}
