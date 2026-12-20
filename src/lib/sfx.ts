/**
 * Pure Web Audio API sound effects synthesizer.
 * Zero external audio files required; gracefully no-ops on SSR or blocked autoplay.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
  slideToFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideToFreq) {
    osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playPacketHop() {
  playTone(540, 0.09, "triangle", 0.05, 760);
}

export function playShieldBlock() {
  playTone(620, 0.14, "sine", 0.08, 980);
  window.setTimeout(() => playTone(1174, 0.2, "triangle", 0.06), 70);
}

export function playBreachAlert() {
  playTone(220, 0.22, "sawtooth", 0.07, 140);
  window.setTimeout(() => playTone(185, 0.28, "sawtooth", 0.07, 110), 180);
}

/** MFA push arriving on the victim phone: triple buzz. */
export function playPushBuzz() {
  [0, 140, 280].forEach((d) => window.setTimeout(() => playTone(880, 0.07, "square", 0.045), d));
}

/** C2 beacon tick: short sonar ping. */
export function playBeaconTick() {
  playTone(1320, 0.12, "sine", 0.05, 990);
}

/** Victim clicks "Enable Content" / accepts consent: decisive blip. */
export function playConsentBlip() {
  playTone(440, 0.1, "triangle", 0.07, 660);
}

/** Encryption spread: rapid downward ticks. */
export function playEncryptTicks() {
  [0, 90, 180, 270].forEach((d, i) =>
    window.setTimeout(() => playTone(900 - i * 140, 0.07, "sawtooth", 0.04), d)
  );
}

export function playVictoryChime() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => {
    window.setTimeout(() => playTone(n, 0.18, "triangle", 0.07), i * 85);
  });
}
