// The phone's ringtone and the click when a call connects, synthesized as raw samples so the
// browser, the tests and an exported .wav play exactly the same sound. The melody is original.

const PEAK = 0.89; // about -1 dBFS: loud on a phone speaker without clipping
const ATTACK = 0.004;

// [start s, frequency Hz, decay s]: E5 B5 A5 E6 C#6 E6, a marimba-like motif played twice.
const MOTIF = [
  [0.00, 659.26, 0.16], [0.14, 987.77, 0.16], [0.28, 880.0, 0.16],
  [0.42, 1318.51, 0.2], [0.7, 1108.73, 0.18], [0.84, 1318.51, 0.34],
];
const MOTIF_STARTS = [0, 1.4];
const NOTE_LENGTH = 1.0;

export const RING_PERIOD = 3.8;
export const RING_VIBRATION = [900, 500, 900];

export function ringtone(sampleRate) {
  const out = new Float32Array(Math.round(RING_PERIOD * sampleRate));
  for (const offset of MOTIF_STARTS) {
    for (const [at, freq, decay] of MOTIF) addNote(out, sampleRate, offset + at, freq, decay);
  }
  return normalize(out, PEAK);
}

export function connectClick(sampleRate) {
  const out = new Float32Array(Math.round(0.12 * sampleRate));
  let seed = 7;
  const noise = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 1073741824) - 1;
  for (const [at, level] of [[0, 1], [0.07, 0.45]]) {
    const start = Math.round(at * sampleRate);
    for (let i = 0; i < 0.012 * sampleRate && start + i < out.length; i++) {
      const t = i / sampleRate;
      out[start + i] += level * Math.exp(-t / 0.0018) * (0.6 * noise() + 0.4 * Math.sin(2 * Math.PI * 1800 * t));
    }
  }
  return normalize(out, 0.6);
}

function addNote(out, sampleRate, start, freq, decay) {
  const first = Math.round(start * sampleRate);
  const length = Math.min(Math.round(NOTE_LENGTH * sampleRate), out.length - first);
  const fadeOut = Math.round(0.08 * sampleRate);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const fade = Math.min(1, (length - i) / fadeOut);
    const env = Math.min(1, t / ATTACK) * Math.exp(-t / decay) * fade;
    // A marimba bar's first overtone sits near 4x the fundamental and dies out faster.
    const partials = Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.exp(-t / 0.05) * Math.sin(2 * Math.PI * 4 * freq * t);
    out[first + i] += env * partials;
  }
}

function normalize(samples, peak) {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  if (max > 0) for (let i = 0; i < samples.length; i++) samples[i] *= peak / max;
  return samples;
}
