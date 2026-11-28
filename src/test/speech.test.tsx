import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { browserSpeech, speechError, scriptMismatch, type RecognitionEngine, type SpeechCallbacks } from "@/lib/speech";
import { exactAttendance, exactSpokenHours } from "@/lib/voice-fields";
import { VoiceInput } from "@/components/karya/voice-input";

class FakeRecognition implements RecognitionEngine {
  static last: FakeRecognition | null = null;
  lang = ""; interimResults = false; continuous = false; maxAlternatives = 1;
  onstart: RecognitionEngine["onstart"] = null; onspeechstart: RecognitionEngine["onspeechstart"] = null; onspeechend: RecognitionEngine["onspeechend"] = null;
  onresult: RecognitionEngine["onresult"] = null; onerror: RecognitionEngine["onerror"] = null; onend: RecognitionEngine["onend"] = null;
  start = vi.fn(() => { FakeRecognition.last = this; this.onstart?.(); });
  stop = vi.fn(() => this.onend?.()); abort = vi.fn();
  result(text: string, final = true, confidence = 0.9) { this.onresult?.({results: [Object.assign([{transcript: text, confidence}], {isFinal: final})]}); }
}
function engine() { const value = FakeRecognition.last; if (!value) throw new Error("Recognition was not started"); return value; }
function callbacks(): SpeechCallbacks { return {state: vi.fn(), activity: vi.fn(), result: vi.fn(), error: vi.fn()}; }
beforeEach(() => { vi.stubGlobal("SpeechRecognition", FakeRecognition); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("Browser speech lifecycle", () => {
  it.each(["te", "hi", "ta", "en"] as const)("uses the selected %s locale", language => {
    const session = browserSpeech.listen(language, callbacks()); expect(engine().lang).toBe(`${language}-IN`); session.cancel();
  });
  it("activates waveform only when the engine detects speech", () => {
    const cb = callbacks(); const session = browserSpeech.listen("en", cb);
    expect(cb.activity).not.toHaveBeenCalledWith(true); engine().onspeechstart?.(); expect(cb.activity).toHaveBeenCalledWith(true);
    engine().onspeechend?.(); expect(cb.activity).toHaveBeenLastCalledWith(false); session.cancel();
  });
  it("does not use interim speech as a confirmed result", () => {
    const cb = callbacks(); const session = browserSpeech.listen("en", cb); engine().result("unfinished", false);
    expect(cb.result).not.toHaveBeenCalled(); expect(cb.state).toHaveBeenLastCalledWith("recognising"); session.cancel();
  });
  it("keeps completed recognition stable and detaches late events", () => {
    const cb = callbacks(); browserSpeech.listen("en", cb); const rec = engine(); rec.result("Built a wall");
    expect(cb.result).toHaveBeenCalledWith("Built a wall", ["Built a wall"], false); expect(cb.state).toHaveBeenLastCalledWith("recognised");
    expect(rec.onend).toBeNull(); expect(rec.abort).toHaveBeenCalled();
  });
  it("reports no speech on an empty completed capture", () => {
    const cb = callbacks(); browserSpeech.listen("en", cb); engine().onend?.(); expect(cb.error).toHaveBeenCalledWith("no-speech");
  });
  it("flags low confidence instead of guessing", () => {
    const cb = callbacks(); browserSpeech.listen("en", cb); engine().result("Ram", true, 0.3); expect(cb.result).toHaveBeenCalledWith("Ram", ["Ram"], true);
  });
  it.each([["not-allowed", "permission"], ["network", "network"], ["no-speech", "no-speech"], ["language-not-supported", "language"], ["unknown", "recognition"]])("classifies %s", (input, output) => expect(speechError(input)).toBe(output));
  it("warns about a mismatched script without rejecting romanised names", () => {
    expect(scriptMismatch("राम", "te")).toBe(true); expect(scriptMismatch("రామ", "te")).toBe(false); expect(scriptMismatch("Rama", "te")).toBe(false);
  });
  it("supports browsers exposing only prefixed recognition", () => {
    vi.stubGlobal("SpeechRecognition", undefined); vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    expect(browserSpeech.supported()).toBe(true); const session = browserSpeech.listen("ta", callbacks()); expect(engine().lang).toBe("ta-IN"); session.cancel();
  });
  it("cancels previous capture when another field starts listening", () => {
    const cb = callbacks(); browserSpeech.listen("en", cb); const previous = engine(); const next = browserSpeech.listen("hi", callbacks());
    expect(previous.abort).toHaveBeenCalled(); expect(previous.onresult).toBeNull(); expect(cb.state).toHaveBeenLastCalledWith("idle"); next.cancel();
  });
});
describe("Spoken responses", () => {
  it("does not use an unrelated voice for a missing language", () => {
    const speak = vi.fn(); vi.stubGlobal("speechSynthesis", {getVoices: () => [{lang: "en-US"}], cancel: vi.fn(), speak});
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    expect(browserSpeech.speak("నమస్కారం", "te")).toBe(false); expect(speak).not.toHaveBeenCalled();
  });
  it.each(["te", "hi", "ta", "en"] as const)("selects the device's %s voice for readback", language => {
    const voice = {lang: `${language}-IN`}; const speak = vi.fn();
    vi.stubGlobal("speechSynthesis", {getVoices: () => [voice], cancel: vi.fn(), speak});
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    expect(browserSpeech.speak("Reviewed details", language)).toBe(true);
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({text: "Reviewed details", lang: `${language}-IN`, voice}));
  });
});
describe("Explicit review and confirmation", () => {
  it("never passes a recognised name to matching until confirmed, and uses corrected text only", () => {
    const onConfirm = vi.fn(); render(<VoiceInput language="en" prompt="Say your registered name." onConfirm={onConfirm}/>);
    fireEvent.click(screen.getByRole("button", {name: /^Speak$/})); act(() => engine().result("Wrong name"));
    expect(onConfirm).not.toHaveBeenCalled(); fireEvent.change(screen.getByRole("textbox"), {target: {value: "Correct name"}});
    expect(onConfirm).not.toHaveBeenCalled(); fireEvent.click(screen.getByRole("button", {name: "Confirm text"}));
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("Correct name");
  });
  it("requires a review action for unedited recognised speech", () => {
    const onConfirm = vi.fn(); render(<VoiceInput language="en" prompt="Tasks" onConfirm={onConfirm}/>);
    fireEvent.click(screen.getByRole("button", {name: /^Speak$/})); act(() => engine().result("Built a wall"));
    fireEvent.click(screen.getByRole("button", {name: "Review text"})); expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", {name: "Confirm text"})); expect(onConfirm).toHaveBeenCalledExactlyOnceWith("Built a wall");
  });
  it("supports manual input without requesting a microphone", () => {
    vi.stubGlobal("SpeechRecognition", undefined); vi.stubGlobal("webkitSpeechRecognition", undefined);
    const onConfirm = vi.fn(); render(<VoiceInput language="en" prompt="Tasks" onConfirm={onConfirm}/>);
    expect(screen.queryByRole("button", {name: /^Speak$/})).toBeNull();
    fireEvent.click(screen.getByRole("button", {name: "Type instead"})); fireEvent.change(screen.getByRole("textbox"), {target: {value: "Dictated with a system tool"}});
    fireEvent.click(screen.getByRole("button", {name: "Confirm text"})); expect(onConfirm).toHaveBeenCalledExactlyOnceWith("Dictated with a system tool");
  });
  it("discards speech without passing it to the form", () => {
    const onConfirm = vi.fn(); render(<VoiceInput language="en" prompt="Tasks" onConfirm={onConfirm}/>);
    fireEvent.click(screen.getByRole("button", {name: /^Speak$/})); act(() => engine().result("Discard me")); fireEvent.click(screen.getByRole("button", {name: "Discard"}));
    expect(onConfirm).not.toHaveBeenCalled(); expect(screen.queryByRole("textbox")).toBeNull();
  });
  it("cleans up microphone capture on language change", () => {
    const {rerender} = render(<VoiceInput language="en" prompt="Name" onConfirm={() => {}}/>);
    fireEvent.click(screen.getByRole("button", {name: /^Speak$/})); const rec = engine();
    rerender(<VoiceInput language="te" prompt="Name" onConfirm={() => {}}/>); expect(rec.abort).toHaveBeenCalled(); expect(rec.onresult).toBeNull();
  });
});
describe("Voice field safety", () => {
  it("preserves exact decimal hours", () => expect(exactSpokenHours("8.50")).toBe("8.50"));
  it.each(["8.123", "eight or nine", "8 hours and 2 overtime", "25", "-1"])("does not guess or round %s", text => expect(exactSpokenHours(text)).toBeNull());
  it.each(["८.५", "౮.౫", "௮.௫"])("accepts explicit local-script digits %s", text => expect(exactSpokenHours(text)).toBe("8.5"));
  it("does not decide attendance from ambiguous speech", () => expect(exactAttendance("maybe present or absent")).toBeNull());
  it.each([["హాజరు", "present"], ["गैरहाज़िर", "absent"], ["அரை நாள்", "half_day"], ["Present", "present"]])("accepts the selected attendance %s", (text, result) => expect(exactAttendance(text)).toBe(result));
});