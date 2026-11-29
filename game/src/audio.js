// Synthesised sound effects with the Web Audio API — no audio files, no
// network. The context is created only after the first user gesture
// (browsers block autoplay), and a mute toggle lives on the title screen.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqStart, freqEnd, seconds, type, volume) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noiseBurst(seconds, volume, lowpass) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start();
}

export const sfx = {
  unlock() { ensureCtx(); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
  swing() { blip(320, 140, 0.09, 'triangle', 0.18); },
  hit() { noiseBurst(0.12, 0.5, 1800); blip(180, 60, 0.12, 'square', 0.22); },
  block() { blip(520, 420, 0.06, 'square', 0.12); noiseBurst(0.05, 0.2, 3200); },
  jump() { blip(240, 520, 0.12, 'sine', 0.14); },
  ko() { noiseBurst(0.5, 0.6, 900); blip(220, 40, 0.5, 'sawtooth', 0.25); },
  round() { blip(440, 440, 0.12, 'square', 0.18); blip(660, 660, 0.18, 'square', 0.18); },
  sambal() { noiseBurst(0.25, 0.5, 2400); blip(90, 320, 0.25, 'sawtooth', 0.2); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => blip(f, f, 0.22, 'triangle', 0.2), i * 110);
    });
  },
};
