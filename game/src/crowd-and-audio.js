// Crowd and synth audio: suit-radio chatter, a whistle, kicks, and the roar when it crosses.
// One job: every sound is synthesized here; the game ships no audio files.
let ctx = null, master = null, muted = false;

export function unlockAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startSuitRadioAmbience();
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }

function tone(freq, dur, type = "sine", gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master); osc.start(t); osc.stop(t + dur + 0.02);
}
function noiseBurst(dur, gain, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master); src.start(t);
}

function startSuitRadioAmbience() {
  // A low habitat hum plus the odd radio blip: the only crowd noise vacuum allows, piped in.
  tone(58, 2.4, "sine", 0.018);
  setInterval(() => { if (Math.random() < 0.5) tone(1180 + Math.random() * 500, 0.07, "square", 0.012); }, 2600);
}

export function playKickSound(power) { tone(120, 0.13, "sine", 0.12 + power * 0.14, 46); noiseBurst(0.06, 0.05, 900); }
export function playBounceSound() { tone(210, 0.16, "sine", 0.05, 130); }
export function playPostClang() { tone(1244, 0.5, "triangle", 0.16, 1180); tone(1866, 0.34, "triangle", 0.08, 1740); }
export function playWhistle(times = 1) {
  for (let i = 0; i < times; i++) { tone(2350, 0.16, "square", 0.05, 2280, i * 0.22); noiseBurst(0.14, 0.03, 3200, i * 0.22); }
}
export function playCrowdRoar(big) {
  // The crowd is on suit radio, so the roar arrives as a swelling band of voices.
  noiseBurst(big ? 2.6 : 1.2, big ? 0.34 : 0.16, 760);
  noiseBurst(big ? 2.2 : 1.0, 0.2, 1250, 0.12);
  for (let i = 0; i < (big ? 14 : 6); i++)
    tone(520 + Math.random() * 620, 0.34, "sawtooth", 0.016, 700 + Math.random() * 500, Math.random() * 0.7);
  tone(392, 0.5, "triangle", 0.1); tone(523, 0.5, "triangle", 0.1, null, 0.14); tone(659, 0.8, "triangle", 0.12, null, 0.28);
}
export function playSaveGasp() { noiseBurst(0.7, 0.18, 980); tone(880, 0.3, "sine", 0.05, 620); }
export function playTackleThud() { tone(84, 0.18, "sine", 0.18, 40); noiseBurst(0.1, 0.09, 420); }

// Crowd figures are drawn by the renderer; this decides how hard they bounce.
export function crowdBounceHeight(match, index) {
  const base = 2 + match.crowdExcitement * 7;
  return Math.abs(Math.sin(match.time * (2.2 + match.crowdExcitement * 3.4) + index * 1.37)) * base;
}
export function exciteCrowd(match, amount) {
  match.crowdExcitement = Math.min(1, match.crowdExcitement + amount);
}
export function calmCrowd(match, dt) {
  match.crowdExcitement = Math.max(0.22, match.crowdExcitement - dt * 0.16);
}
