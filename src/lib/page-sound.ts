// Web Audio API sound engine + Anime Character Voice synthesis:
// - Book opening, page-turn sounds, continuous ambient reading music
// - Cursed Blue Beam burst, Manga Throw whoosh, Manga Burn crackle, Heaven Harp chime
// - Deep Anime Character Voice ("MANGA SECTION", manga title) & Sweet Anime Girl Voice ("NORMAL BOOK SECTION")

let audioCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;

let musicPlaying = false;
let musicMasterGain: GainNode | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let chordStep = 0;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore audio errors
  }
}

function getPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const frameCount = Math.floor(ctx.sampleRate * durationSec);
  if (noiseBufferCache && noiseBufferCache.length === frameCount) {
    return noiseBufferCache;
  }
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < frameCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.28));
  }
  noiseBufferCache = buffer;
  return buffer;
}

export function playBookOpenSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.16);
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.24, now + 0.025);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);

    const dur = 0.38;
    const noise = ctx.createBufferSource();
    noise.buffer = getPinkNoiseBuffer(ctx, dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(950, now + 0.04);
    filter.frequency.exponentialRampToValueAtTime(2500, now + 0.24);
    filter.frequency.exponentialRampToValueAtTime(1100, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now + 0.02);
    noise.stop(now + dur);
  } catch {}
}

export function playPageTurnSound(direction: 'next' | 'prev' = 'next'): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 0.24;
    const src = ctx.createBufferSource();
    src.buffer = getPinkNoiseBuffer(ctx, dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.05;
    filter.frequency.setValueAtTime(direction === 'next' ? 1200 : 1900, now);
    filter.frequency.exponentialRampToValueAtTime(
      direction === 'next' ? 2700 : 1050,
      now + 0.15
    );
    filter.frequency.exponentialRampToValueAtTime(950, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.035);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.11);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur);
  } catch {}
}

// Cursed Blue Beam Burst SFX
export function playCursedBeamSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Deep sub-bass domain boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.85);

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(420, now);
    subFilter.frequency.exponentialRampToValueAtTime(110, now + 0.85);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.36, now + 0.05);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    sub.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.92);

    // Electric blue energy sweep
    const dur = 0.85;
    const noise = ctx.createBufferSource();
    noise.buffer = getPinkNoiseBuffer(ctx, dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(2800, now + 0.35);
    bp.frequency.exponentialRampToValueAtTime(600, now + dur);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.38, now + 0.08);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);
  } catch {}
}

// Cursed Manga Throw SFX
export function playMangaThrowSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 0.65;
    const noise = ctx.createBufferSource();
    noise.buffer = getPinkNoiseBuffer(ctx, dur);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(450, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.25);
    bp.frequency.exponentialRampToValueAtTime(220, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.45, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);

    // Impact thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(110, now + 0.28);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.56);
    thudGain.gain.setValueAtTime(0.001, now + 0.28);
    thudGain.gain.linearRampToValueAtTime(0.32, now + 0.31);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now + 0.28);
    thud.stop(now + 0.6);
  } catch {}
}

// Manga Burning Exit SFX
export function playMangaBurnSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 0.85;
    const noise = ctx.createBufferSource();
    noise.buffer = getPinkNoiseBuffer(ctx, dur);

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.Q.value = 0.8;
    hp.frequency.setValueAtTime(1400, now);
    hp.frequency.exponentialRampToValueAtTime(3400, now + 0.45);
    hp.frequency.exponentialRampToValueAtTime(900, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.38, now + 0.1);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);
  } catch {}
}

// Heaven Transition Shimmer Chime SFX
export function playHeavenTransitionSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const start = now + idx * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.14, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.75);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.78);
    });
  } catch {}
}

// Deep Anime Character Voice (for "MANGA SECTION" & Manga Title)
export function speakDeepAnimeVoice(phrase: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    const voices = window.speechSynthesis.getVoices();
    const lower = (s: string) => s.toLowerCase();

    const deepVoice =
      voices.find((v) =>
        /david|daniel|mark|george|madhur|male|guy|ryan|alex|rishi/i.test(v.name)
      ) ||
      voices.find((v) => lower(v.lang).startsWith('en')) ||
      voices[0];

    if (deepVoice) {
      utter.voice = deepVoice;
      utter.lang = deepVoice.lang;
    } else {
      utter.lang = 'en-US';
    }
    utter.pitch = 0.42; // Ultra-deep dramatic anime voice
    utter.rate = 0.84;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {}
}

// Sweet Anime Girl Voice (for "NORMAL BOOK SECTION")
export function speakSweetAnimeGirlVoice(phrase: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    const voices = window.speechSynthesis.getVoices();
    const lower = (s: string) => s.toLowerCase();

    const sweetVoice =
      voices.find((v) =>
        /aria|neerja|zira|samantha|victoria|karen|hazel|susan|female|google uk english female|google us english/i.test(
          v.name
        )
      ) ||
      voices.find((v) => lower(v.lang).startsWith('en')) ||
      voices[0];

    if (sweetVoice) {
      utter.voice = sweetVoice;
      utter.lang = sweetVoice.lang;
    } else {
      utter.lang = 'en-US';
    }
    utter.pitch = 1.62; // Bright, sweet anime girl pitch
    utter.rate = 1.02;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {}
}

// Gentle warm ambient reading chords (Cmaj9 -> Am9 -> Fmaj7 -> G6)
const AMBIENT_CHORDS = [
  [130.81, 196.0, 246.94, 293.66],
  [110.0, 164.81, 220.0, 246.94],
  [87.31, 130.81, 174.61, 220.0],
  [98.0, 146.83, 196.0, 246.94],
];

function triggerAmbientChord(ctx: AudioContext, dest: AudioNode): void {
  const chord = AMBIENT_CHORDS[chordStep % AMBIENT_CHORDS.length];
  chordStep += 1;
  const now = ctx.currentTime;
  const dur = 5.4;

  for (const freq of chord) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 1.4);
    env.gain.setValueAtTime(0.085, now + 3.4);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(now);
    osc.stop(now + dur + 0.05);
  }
}

export function startAmbientMusic(ducked = false): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (!musicMasterGain) {
    musicMasterGain = ctx.createGain();
    musicMasterGain.gain.value = ducked ? 0.04 : 0.16;
    musicMasterGain.connect(ctx.destination);
  } else {
    musicMasterGain.gain.setTargetAtTime(
      ducked ? 0.04 : 0.16,
      ctx.currentTime,
      0.25
    );
  }

  if (musicPlaying) return;
  musicPlaying = true;

  triggerAmbientChord(ctx, musicMasterGain);
  musicTimer = setInterval(() => {
    if (!musicPlaying || !audioCtx || !musicMasterGain) return;
    if (document.hidden) return;
    triggerAmbientChord(audioCtx, musicMasterGain);
  }, 4600);
}

export function setAmbientMusicDucked(ducked: boolean): void {
  if (!audioCtx || !musicMasterGain) return;
  musicMasterGain.gain.setTargetAtTime(
    ducked ? 0.035 : 0.16,
    audioCtx.currentTime,
    0.25
  );
}

export function stopAmbientMusic(): void {
  musicPlaying = false;
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  if (audioCtx && musicMasterGain) {
    try {
      musicMasterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.2);
    } catch {}
  }
}
