// Web Audio API sound engine:
// 1. Crisp book-opening & page-turn paper sounds
// 2. Continuous soothing ambient reading music (looped harmonic pad, zero MP3 lag)

let audioCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;

// Ambient music state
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
  } catch {
    // Ignore audio failures
  }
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
  } catch {
    // Ignore audio errors
  }
}

// Gentle warm ambient reading chords (Cmaj9 -> Am9 -> Fmaj9 -> G6)
const AMBIENT_CHORDS = [
  [130.81, 196.0, 246.94, 293.66], // Cmaj9
  [110.0, 164.81, 220.0, 246.94],  // Am9
  [87.31, 130.81, 174.61, 220.0],  // Fmaj7
  [98.0, 146.83, 196.0, 246.94],   // G6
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
    } catch {
      // Ignore
    }
  }
}
