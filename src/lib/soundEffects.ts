// Sintetizador leve de efeitos sonoros via Web Audio API

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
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

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue = 0.12,
  delay = 0,
  endFreq?: number,
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      now + duration,
    );
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainValue, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const gameSounds = {
  playCardTap(muted: boolean) {
    if (muted) return;
    playTone(587.33, 0.07, 'triangle', 0.09, 0, 740);
  },

  playLockIn(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.12, 'triangle', 0.12, 0);
    playTone(659.25, 0.14, 'triangle', 0.12, 0.08);
    playTone(783.99, 0.2, 'sine', 0.13, 0.16);
  },

  playRevealMatch(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.14, 'triangle', 0.14, 0);
    playTone(659.25, 0.14, 'triangle', 0.14, 0.08);
    playTone(1046.5, 0.28, 'sine', 0.15, 0.16);
  },

  playRevealMiss(muted: boolean) {
    if (muted) return;
    playTone(349.23, 0.16, 'sawtooth', 0.07, 0, 277.18);
    playTone(277.18, 0.22, 'sawtooth', 0.07, 0.14, 220);
  },

  playPerfectRound(muted: boolean) {
    if (muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      playTone(n, 0.22, 'triangle', 0.13, idx * 0.08);
    });
  },

  playVictoryFanfare(muted: boolean) {
    if (muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.11, 0.22, 0.33, 0.5, 0.62];
    const durations = [0.14, 0.14, 0.14, 0.22, 0.12, 0.48];
    notes.forEach((n, i) => {
      playTone(n, durations[i], 'triangle', 0.14, delays[i]);
    });
  },
};
