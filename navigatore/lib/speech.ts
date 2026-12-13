let unlocked = false;

export function unlockSpeech(): void {
  if (typeof window === "undefined" || unlocked) return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  synth.speak(u);
  synth.cancel();
  unlocked = true;
}

function italianVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === "it-it") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("it")) ||
    null
  );
}

export function speak(text: string): void {
  if (typeof window === "undefined" || !text.trim()) return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "it-IT";
  u.rate = 0.96;
  u.pitch = 1;
  const voice = italianVoice();
  if (voice) u.voice = voice;
  synth.speak(u);
}

export function stopSpeech(): void {
  if (typeof window === "undefined") return;
  window.speechSynthesis?.cancel();
}

export function preloadVoices(): void {
  if (typeof window === "undefined") return;
  window.speechSynthesis?.getVoices();
  window.speechSynthesis?.addEventListener("voiceschanged", () => {
    window.speechSynthesis.getVoices();
  });
}
