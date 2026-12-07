// All sound is synthesized live with WebAudio: no audio files, no network.
// Every effect is a short envelope over one or two oscillators (or filtered
// noise for the sea), started on the first user gesture so browsers allow it.

let context = null;
let muted = false;
let ambientNodes = null;

function ensureContext() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;
  context = new AudioContext();
  return context;
}

/** Call once from the first click or keypress: unlocks audio and starts the sea. */
export function unlockAudio() {
  const ctx = ensureContext();
  if (!ctx) return;
  startAmbientSea(ctx);
}

/** A low, slow wash of filtered noise: the sea breathing under the scene. */
function startAmbientSea(ctx) {
  if (ambientNodes) return;
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
  lfo.start();
  ambientNodes = { source, lfo };
}

/** One tone with an attack/decay envelope. */
function tone(ctx, { type = 'sine', from = 440, to = null, at = 0, dur = 0.15, vol = 0.12 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

/** A short burst of filtered noise, for clicks, clunks and the lamp catching. */
function noiseBurst(ctx, { at = 0, dur = 0.12, vol = 0.15, freq = 1200 }) {
  const length = Math.ceil(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(ctx.currentTime + at);
}

/** Play one named effect. Silent when muted or when audio is not unlocked yet. */
export function playSound(name) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  switch (name) {
    case 'click':
      tone(ctx, { type: 'triangle', from: 660, to: 520, dur: 0.07, vol: 0.08 });
      break;
    case 'step':
      noiseBurst(ctx, { dur: 0.05, vol: 0.05, freq: 500 });
      break;
    case 'pickup':
      tone(ctx, { type: 'sine', from: 523, dur: 0.12, vol: 0.1 });
      tone(ctx, { type: 'sine', from: 784, at: 0.09, dur: 0.18, vol: 0.1 });
      break;
    case 'unlock':
      noiseBurst(ctx, { dur: 0.08, vol: 0.18, freq: 300 });
      tone(ctx, { type: 'square', from: 180, to: 90, dur: 0.16, vol: 0.07 });
      break;
    case 'pour':
      noiseBurst(ctx, { dur: 0.5, vol: 0.1, freq: 2400 });
      break;
    case 'lamp':
      noiseBurst(ctx, { dur: 0.6, vol: 0.2, freq: 900 });
      tone(ctx, { type: 'sine', from: 220, to: 440, dur: 0.7, vol: 0.06 });
      tone(ctx, { type: 'sine', from: 330, to: 660, at: 0.15, dur: 0.7, vol: 0.05 });
      break;
    case 'gull':
      tone(ctx, { type: 'sine', from: 1400, to: 900, dur: 0.18, vol: 0.06 });
      tone(ctx, { type: 'sine', from: 1500, to: 1000, at: 0.2, dur: 0.15, vol: 0.05 });
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((freq, i) => tone(ctx, { type: 'sine', from: freq, at: i * 0.13, dur: 0.35, vol: 0.1 }));
      break;
    case 'wrong':
      tone(ctx, { type: 'sine', from: 220, to: 180, dur: 0.14, vol: 0.07 });
      break;
    default:
      break;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
