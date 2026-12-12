let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playFeedbackSound(
  type: 'correct' | 'incorrect' | 'tick' | 'complete',
  enabled: boolean
): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (freq: number, start: number, duration: number, vol = 0.08, oscType: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    };

    if (type === 'correct') {
      playTone(587.33, 0, 0.11, 0.07); // D5
      playTone(880.0, 0.08, 0.18, 0.08); // A5
    } else if (type === 'incorrect') {
      playTone(311.13, 0, 0.14, 0.07, 'triangle'); // Eb4
      playTone(233.08, 0.11, 0.2, 0.07, 'triangle'); // Bb3
    } else if (type === 'tick') {
      playTone(720, 0, 0.04, 0.03);
    } else if (type === 'complete') {
      playTone(523.25, 0, 0.12, 0.07);
      playTone(659.25, 0.1, 0.12, 0.07);
      playTone(783.99, 0.2, 0.14, 0.07);
      playTone(1046.5, 0.32, 0.28, 0.09);
    }
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}
