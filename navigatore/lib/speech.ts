let unlocked = false;
let voiceEl: HTMLAudioElement | null = null;
let resumeTimer: number | null = null;
let wake: WakeLockSentinel | null = null;
let lastSpoken = "";
let queue: string[] = [];
let talking = false;
let usedSynth = false;

function italianVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices() || [];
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

function voice(): HTMLAudioElement {
  if (!voiceEl) {
    voiceEl = document.createElement("audio");
    voiceEl.setAttribute("playsinline", "true");
    voiceEl.setAttribute("webkit-playsinline", "true");
    voiceEl.preload = "auto";
    voiceEl.volume = 1;
    document.body.appendChild(voiceEl);
  }
  return voiceEl;
}

function chunkText(text: string): string[] {
  const parts = text.split(/(?<=[.!?;:])\s+/).filter(Boolean);
  const out: string[] = [];
  for (const p of parts) {
    if (p.length <= 170) out.push(p);
    else {
      for (let i = 0; i < p.length; i += 170) out.push(p.slice(i, i + 170));
    }
  }
  return out.length ? out : [text];
}

function ttsUrl(text: string, client = "gtx"): string {
  const host =
    client === "gtx"
      ? "https://translate.googleapis.com/translate_tts"
      : "https://translate.google.com/translate_tts";
  return `${host}?ie=UTF-8&client=${client}&tl=it&q=${encodeURIComponent(text)}`;
}

function beepUrl(): string {
  const sr = 16000;
  const n = Math.floor(sr * 0.32);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  w(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  w(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const env = Math.min(1, i / 500, (n - i) / 900);
    v.setInt16(44 + i * 2, Math.sin((2 * Math.PI * 880 * i) / sr) * env * 0.9 * 32767, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

async function holdWake(): Promise<void> {
  try {
    wake = (await navigator.wakeLock?.request("screen")) ?? null;
    wake?.addEventListener("release", () => {
      if (unlocked) void holdWake();
    });
  } catch {
    /* ignore */
  }
}

function speakSynth(text: string): void {
  const synth = window.speechSynthesis;
  if (!synth) return;
  usedSynth = true;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "it-IT";
  u.rate = 0.9;
  u.volume = 1;
  u.pitch = 1;
  const vox = italianVoice();
  if (vox) u.voice = vox;
  u.onend = () => {
    talking = false;
    drain();
  };
  u.onerror = () => {
    talking = false;
    drain();
  };
  try {
    synth.resume();
  } catch {
    /* ignore */
  }
  synth.speak(u);
}

function playOne(text: string, onDone: () => void): void {
  const a = voice();
  setPlaybackRoute();
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    a.onended = null;
    a.onerror = null;
    onDone();
  };
  let heard = false;
  a.onplaying = () => {
    heard = true;
  };
  a.onended = finish;
  a.onerror = () => {
    speakSynth(text);
    window.setTimeout(finish, Math.min(8000, 400 + text.length * 50));
  };
  a.volume = 1;
  a.src = ttsUrl(text, "gtx");
  const start = a.play();
  if (start) {
    start.catch(() => {
      a.src = ttsUrl(text, "tw-ob");
      a.play().catch(() => {
        speakSynth(text);
        window.setTimeout(finish, Math.min(8000, 400 + text.length * 50));
      });
    });
  }
  window.setTimeout(() => {
    if (!heard && !usedSynth) speakSynth(text);
    if (!heard) window.setTimeout(finish, 2500);
  }, 1400);
}

function drain(): void {
  if (talking) return;
  const next = queue.shift();
  if (!next) return;
  talking = true;
  playOne(next, () => {
    talking = false;
    drain();
  });
}

export function speak(text: string): void {
  if (typeof window === "undefined" || !text.trim()) return;
  if (text === lastSpoken && talking) return;
  lastSpoken = text;
  queue = chunkText(text);
  talking = false;
  const a = voice();
  a.pause();
  window.speechSynthesis?.cancel();
  drain();
}

export function startGuideHold(): void {
  if (typeof window === "undefined") return;
  unlocked = true;
  setPlaybackRoute();
  void holdWake();
  const a = voice();
  a.volume = 1;
  a.src = beepUrl();
  void a.play().catch(() => undefined);
  a.onended = () => {
    a.onended = null;
    speak("Mi senti? Guida vocale attiva. Se hai le cuffie ti parla lì, senno dall'altoparlante. Alza il volume laterale e togli il silenzioso.");
  };
  window.setTimeout(() => {
    if (a.paused) speak("Mi senti? Guida vocale attiva. Alza il volume laterale e togli il silenzioso.");
  }, 600);
  if (resumeTimer != null) window.clearInterval(resumeTimer);
  resumeTimer = window.setInterval(() => {
    setPlaybackRoute();
    try {
      if (window.speechSynthesis?.paused) window.speechSynthesis.resume();
    } catch {
      /* ignore */
    }
    if (wake?.released !== false) void holdWake();
  }, 250);
}

export function unlockSpeech(): void {
  startGuideHold();
}

export function stopSpeech(): void {
  if (typeof window === "undefined") return;
  unlocked = false;
  lastSpoken = "";
  queue = [];
  talking = false;
  window.speechSynthesis?.cancel();
  voiceEl?.pause();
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
