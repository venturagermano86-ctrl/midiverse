let unlocked = false;
let voiceEl: HTMLAudioElement | null = null;
let resumeTimer: number | null = null;
let wake: WakeLockSentinel | null = null;
let lastSpoken = "";
let queue: string[] = [];
let talking = false;

function setPlaybackRoute(): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
}

function voice(): HTMLAudioElement {
  if (!voiceEl) {
    voiceEl = document.createElement("audio");
    voiceEl.setAttribute("playsinline", "true");
    voiceEl.setAttribute("webkit-playsinline", "true");
    voiceEl.setAttribute("referrerpolicy", "no-referrer");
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
    if (p.length <= 160) out.push(p);
    else {
      for (let i = 0; i < p.length; i += 160) out.push(p.slice(i, i + 160));
    }
  }
  return out.length ? out : [text];
}

function ttsUrl(text: string): string {
  return `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=it&q=${encodeURIComponent(text)}`;
}

function kickSrc(): string {
  try {
    return new URL("mi-senti.mp3", window.location.href).href;
  } catch {
    return "/mi-senti.mp3";
  }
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

function speakSynth(text: string, done?: () => void): void {
  const synth = window.speechSynthesis;
  if (!synth) {
    done?.();
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "it-IT";
  u.rate = 0.9;
  u.volume = 1;
  u.pitch = 1;
  if (done) {
    u.onend = done;
    u.onerror = done;
  }
  try {
    synth.resume();
  } catch {
    /* ignore */
  }
  synth.speak(u);
}

function playClip(src: string, done?: () => void): void {
  const a = voice();
  setPlaybackRoute();
  a.setAttribute("referrerpolicy", "no-referrer");
  a.volume = 1;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    a.onended = null;
    a.onerror = null;
    done?.();
  };
  a.onended = finish;
  a.onerror = finish;
  a.src = src;
  const p = a.play();
  if (p) p.catch(() => finish());
}

function playOne(text: string, done: () => void): void {
  let heard = false;
  const a = voice();
  a.addEventListener("playing", () => {
    heard = true;
  }, { once: true });
  playClip(ttsUrl(text), done);
  window.setTimeout(() => {
    if (!heard) speakSynth(text);
  }, 1600);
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
  drain();
}

export function startGuideHold(): void {
  if (typeof window === "undefined") return;
  unlocked = true;
  setPlaybackRoute();
  void holdWake();
  const a = voice();
  a.setAttribute("referrerpolicy", "no-referrer");
  a.volume = 1;
  a.src = kickSrc();
  void a.play().catch(() => {
    speakSynth("Mi senti. Guida vocale attiva.");
  });
  speakSynth("Mi senti. Guida vocale attiva. Alza il volume laterale.");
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
