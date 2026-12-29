// Sons et musique du Donjon Médiéval : tout est fabriqué par le navigateur (aucun fichier à télécharger).
// Le navigateur n'autorise le son qu'après un premier toucher : audio.unlock() est appelé au premier geste.
let ctx = null, master = null, sfxBus = null, musicBus = null;
let soundOn = true, musicOn = true;
let musicTimer = null, musicStep = 0;
let noiseBuf = null;

const MELODY = [0, 2, 4, 2, 5, 4, 2, 0, 3, 5, 7, 5, 4, 2, 1, 0];
const ROOTS = [0, 0, 3, 2];

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(master);
    const len = Math.floor(ctx.sampleRate * 0.4);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') { ctx.resume().catch(function () {}); }
  return ctx;
}

function tone(freq, dur, type, vol, endFreq, when, bus) {
  const c = ctx;
  if (!c) return;
  const t0 = c.currentTime + (when || 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.25), t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(bus || sfxBus);
  o.start(t0); o.stop(t0 + dur + 0.03);
}

function noise(dur, vol, freq, q, when, endFreq) {
  const c = ctx;
  if (!c || !noiseBuf) return;
  const t0 = c.currentTime + (when || 0);
  const s = c.createBufferSource(); s.buffer = noiseBuf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq || 900, t0); f.Q.value = q || 0.8;
  if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(Math.max(0.0002, vol || 0.25), t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(sfxBus);
  s.start(t0); s.stop(t0 + dur + 0.03);
}

function playSfx(name) {
  if (!soundOn || !ensure()) return;
  switch (name) {
    case 'swing': noise(0.16, 0.3, 1600, 1.2, 0, 380); break;
    case 'hit': noise(0.09, 0.35, 620, 0.9); tone(150, 0.12, 'square', 0.18, 70); break;
    case 'kill': noise(0.22, 0.3, 500, 0.7, 0, 180); tone(260, 0.32, 'sawtooth', 0.18, 70); break;
    case 'hurt': tone(210, 0.24, 'square', 0.24, 85); noise(0.1, 0.2, 400, 0.8); break;
    case 'step': noise(0.05, 0.12, 320, 0.9); break;
    case 'coin': tone(880, 0.09, 'sine', 0.22, 0); tone(1320, 0.14, 'sine', 0.2, 0, 0.07); break;
    case 'key': tone(660, 0.1, 'triangle', 0.24); tone(990, 0.16, 'triangle', 0.22, 0, 0.09); break;
    case 'heal': tone(440, 0.14, 'sine', 0.22, 660); tone(660, 0.18, 'sine', 0.18, 880, 0.1); break;
    case 'chest': tone(392, 0.12, 'triangle', 0.24); tone(523, 0.14, 'triangle', 0.24, 0, 0.09); tone(784, 0.22, 'triangle', 0.22, 0, 0.19); break;
    case 'trap': noise(0.14, 0.28, 260, 0.7); tone(120, 0.18, 'sawtooth', 0.2, 55); break;
    case 'win': [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.26, 'triangle', 0.26, 0, i * 0.14); }); break;
    case 'lose': tone(320, 0.7, 'sawtooth', 0.24, 65); noise(0.4, 0.18, 300, 0.7, 0, 90); break;
    case 'pause': tone(420, 0.1, 'sine', 0.16, 300); break;
    case 'ui': tone(620, 0.06, 'sine', 0.14); break;
    default: break;
  }
}

function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}

function startMusic() {
  if (!ctx || !musicOn || musicTimer) return;
  musicTimer = setInterval(function () {
    if (!musicOn || !ctx || ctx.state !== 'running') return;
    const i = musicStep % MELODY.length;
    const note = MELODY[i];
    const root = ROOTS[Math.floor(musicStep / 4) % ROOTS.length];
    const freq = 196 * Math.pow(2, (note + root) / 12);
    tone(freq, 0.55, 'triangle', 0.2, 0, 0, musicBus);
    tone(freq * 2, 0.3, 'sine', 0.07, 0, 0.02, musicBus);
    if (i % 4 === 0) tone(98 * Math.pow(2, root / 12), 1.2, 'sine', 0.22, 0, 0, musicBus);
    musicStep++;
  }, 620);
}

export const audio = {
  get soundOn() { return soundOn; },
  get musicOn() { return musicOn; },
  unlock: function () {
    if (!ensure()) return;
    if (musicOn) startMusic();
  },
  setSound: function (on) { soundOn = !!on; },
  setMusic: function (on) {
    musicOn = !!on;
    if (!musicOn) stopMusic();
    else if (ctx) startMusic();
  },
  sfx: function (name) { try { playSfx(name); } catch (e) {} }
};
