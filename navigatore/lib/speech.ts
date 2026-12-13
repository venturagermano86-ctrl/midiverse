let unlocked = false;
let keepAudio: HTMLAudioElement | null = null;
let resumeTimer: number | null = null;
let wake: WakeLockSentinel | null = null;
let lastSpoken = "";
let audioCtx: AudioContext | null = null;

const SILENCE =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function italianVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const it = voices.filter((v) => v.lang.toLowerCase().startsWith("it"));
  const preferred = ["alice", "federica", "siri", "luca", "enhanced", "premium", "google"];
  for (const p of preferred) {
    const hit = it.find((v) => v.name.toLowerCase().includes(p));
    if (hit) return hit;
  }
  return it.find((v) => v.lang.toLowerCase() === "it-it") || it[0] || null;
}

function setPlaybackRoute(): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
}

async function holdWake(): Promise<void> {
  try {
    wake = (await navigator.wakeLock?.request("screen")) ?? null;
    wake?.addEventListener("release", () => {
      if (unlocked) void holdWake();
    });
  } catch {
    /* iOS Safari may ignore */
  }
}

function ping(): void {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    void audioCtx.resume();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = 720;
    g.gain.value = 0.2;
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 0.16);
  } catch {
    /* ignore */
  }
}

export function startGuideHold(): void {
  if (typeof window === "undefined") return;
  unlocked = true;
  setPlaybackRoute();
  ping();
  const synth = window.speechSynthesis;
  if (synth) {
    const kick = new SpeechSynthesisUtterance(
      "Guida vocale attiva. Se hai le cuffie ti parla lì, altrimenti dall'altoparlante. Alza il volume laterale.",
    );
    kick.lang = "it-IT";
    kick.volume = 1;
    kick.rate = 0.88;
    const voice = italianVoice();
    if (voice) kick.voice = voice;
    synth.cancel();
    synth.speak(kick);
  }
  if (!keepAudio) {
    keepAudio = new Audio(SILENCE);
    keepAudio.loop = true;
    keepAudio.setAttribute("playsinline", "true");
    keepAudio.volume = 0.02;
  }
  void keepAudio.play().catch(() => undefined);
  void holdWake();
  if (resumeTimer != null) window.clearInterval(resumeTimer);
  resumeTimer = window.setInterval(() => {
    setPlaybackRoute();
    try {
      window.speechSynthesis?.resume();
    } catch {
      /* ignore */
    }
    if (wake?.released !== false) void holdWake();
    if (keepAudio?.paused) void keepAudio.play().catch(() => undefined);
    if (audioCtx?.state === "suspended") void audioCtx.resume();
  }, 4000);
}

export function unlockSpeech(): void {
  startGuideHold();
}

export function speak(text: string): void {
  if (typeof window === "undefined" || !text.trim()) return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  setPlaybackRoute();
  if (text === lastSpoken && synth.speaking) return;
  lastSpoken = text;
  synth.cancel();
  const chunks = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const voice = italianVoice();
  chunks.forEach((chunk, i) => {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = "it-IT";
    u.rate = 0.88;
    u.pitch = 1;
    u.volume = 1;
    if (voice) u.voice = voice;
    if (i === 0) u.onstart = () => synth.resume();
    synth.speak(u);
  });
}

export function stopSpeech(): void {
  if (typeof window === "undefined") return;
  unlocked = false;
  lastSpoken = "";
  window.speechSynthesis?.cancel();
  keepAudio?.pause();
  if (resumeTimer != null) window.clearInterval(resumeTimer);
  resumeTimer = null;
  void wake?.release();
  wake = null;
}

export function preloadVoices(): void {
  if (typeof window === "undefined") return;
  setPlaybackRoute();
  window.speechSynthesis?.getVoices();
  window.speechSynthesis?.addEventListener("voiceschanged", () => {
    window.speechSynthesis.getVoices();
  });
}
