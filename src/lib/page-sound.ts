// Synthesizes a realistic crisp paper page-turn sound using the Web Audio API
// with zero external audio downloads or latency.

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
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

export function playPageTurnSound(direction: 'next' | 'prev' = 'next'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const duration = 0.24;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * duration);

    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish noise shaped with an authentic paper-flick envelope
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < frameCount; i++) {
      const t = i / frameCount;
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const pink = (b0 + b1 + b2 + white * 0.1848) * 0.22;

      // Double-crest paper lift + settle envelope
      const lift = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.65;
      const settle = Math.exp(-Math.pow((t - 0.58) * 5.2, 2)) * 0.9;
      data[i] = pink * (lift + settle);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.15;
    filter.frequency.setValueAtTime(
      direction === 'next' ? 1350 : 1750,
      now
    );
    filter.frequency.exponentialRampToValueAtTime(
      direction === 'next' ? 2450 : 1200,
      now + duration
    );

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  } catch {
    // Ignore audio errors when blocked by browser autoplay policy
  }
}
