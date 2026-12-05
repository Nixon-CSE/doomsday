/**
 * The strike, as sound: synthesised in the browser (no audio files), and silent until the viewer
 * turns it on, because a page must never make noise on its own.
 */
let ctx: AudioContext | undefined;
let on = false;

export const soundOn = () => on;

export function setSound(enabled: boolean) {
  on = enabled;
  if (enabled && !ctx) ctx = new AudioContext();
  if (enabled) void ctx?.resume();
}

function noise(c: AudioContext, seconds: number): AudioBufferSourceNode {
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const src = c.createBufferSource();
  src.buffer = buffer;
  return src;
}

/** A steel hatch landing: a deep thud, a clank, and the room ringing after. */
export function strike() {
  if (!on || !ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const out = c.createGain();
  out.gain.value = 0.55;
  out.connect(c.destination);

  const thud = c.createOscillator();
  const thudGain = c.createGain();
  thud.frequency.setValueAtTime(70, t);
  thud.frequency.exponentialRampToValueAtTime(28, t + 0.7);
  thudGain.gain.setValueAtTime(1, t);
  thudGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
  thud.connect(thudGain).connect(out);
  thud.start(t);
  thud.stop(t + 1.2);

  for (const f of [182, 237, 411]) {
    const clank = c.createOscillator();
    const g = c.createGain();
    clank.type = "square";
    clank.frequency.value = f;
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.5);
    clank.connect(g).connect(out);
    clank.start(t);
    clank.stop(t + 0.55);
  }

  const hiss = noise(c, 0.9);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  hiss.connect(lp).connect(out);
  hiss.start(t);
}

/** A refused trade: a short dry spark. */
export function spark() {
  if (!on || !ctx) return;
  const c = ctx;
  const src = noise(c, 0.12);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2400;
  const g = c.createGain();
  g.gain.value = 0.25;
  src.connect(hp).connect(g).connect(c.destination);
  src.start();
}
