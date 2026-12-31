// Zero-asset synthesized Web Audio & Haptic feedback for juicy idle moments!

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
  delaySec = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // ignore audio policy restrictions
  }
}

export function vibratePattern(pattern: number | number[]) {
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function' &&
    (!('userActivation' in navigator) || navigator.userActivation?.hasBeenActive)
  ) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

export function playLootFanfare(hasSsr: boolean, enabled: boolean) {
  if (!enabled) return;
  if (hasSsr) {
    // Classic sparkling gold SSR arpeggio!
    playTone(587.33, 0.14, 'triangle', 0.11, 0);
    playTone(739.99, 0.14, 'triangle', 0.11, 0.08);
    playTone(880.0, 0.16, 'triangle', 0.12, 0.16);
    playTone(1174.66, 0.32, 'sine', 0.13, 0.24);
    vibratePattern([25, 40, 45]);
  } else {
    playTone(523.25, 0.11, 'triangle', 0.08, 0);
    playTone(659.25, 0.16, 'triangle', 0.09, 0.07);
    vibratePattern(18);
  }
}

export function playCrownChime(enabled: boolean) {
  if (!enabled) return;
  playTone(659.25, 0.12, 'sine', 0.1, 0);
  playTone(987.77, 0.14, 'sine', 0.11, 0.09);
  playTone(1318.51, 0.34, 'triangle', 0.12, 0.18);
  vibratePattern([30, 35, 30]);
}

export function playTurfWarRoar(enabled: boolean) {
  if (!enabled) return;
  playTone(110, 0.26, 'sawtooth', 0.09, 0);
  playTone(82.4, 0.34, 'sawtooth', 0.1, 0.14);
  vibratePattern([40, 30, 60]);
}

export function playBountyClaim(enabled: boolean) {
  if (!enabled) return;
  playTone(587.33, 0.1, 'triangle', 0.09, 0);
  playTone(880.0, 0.18, 'triangle', 0.1, 0.07);
  vibratePattern(20);
}

export function playImpact(enabled: boolean) {
  if (!enabled) return;
  playTone(94, .105, 'triangle', .075);
  vibratePattern(22);
}
