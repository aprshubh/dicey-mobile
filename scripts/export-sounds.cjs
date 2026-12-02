// Small offline synth bank. The noise generator is seeded for reproducible assets.
const path = require('node:path');
const ts = require('typescript');
const fs = require('node:fs');
fs.mkdirSync('assets/sounds', { recursive: true });
const rate = 22050;
function synth(name, notes, beat, noise = 0) {
  const frames = Math.round(rate * beat * notes.length),
    wav = Buffer.alloc(44 + 2 * frames);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(frames * 2, 40);
  let seed = 17;
  for (let i = 0; i < frames; i++) {
    const t = i / rate,
      step = Math.floor(t / beat),
      local = t - step * beat,
      f = notes[step];
    seed = (1664525 * seed + 1013904223) >>> 0;
    const envelope =
      Math.min(1, local / 0.007) *
      Math.exp((-5 * local) / beat) *
      Math.min(1, (beat - local) / 0.012);
    const tone = Math.sin(2 * Math.PI * f * local) + 0.25 * Math.sin(4 * Math.PI * f * local);
    wav.writeInt16LE(
      Math.round(12500 * envelope * ((1 - noise) * tone + noise * (seed / 2147483648 - 1))),
      44 + i * 2,
    );
  }
  fs.writeFileSync('assets/sounds/' + name + '.wav', wav);
}

function render(name, play) {
  const layers = [];
  const envelope = (t, length, attack, peak) =>
    t < attack
      ? (peak * t) / attack
      : peak * Math.pow(0.0001 / peak, (t - attack) / (length - attack));
  function tone(_bus, start, length, _wave, peak, delay = 0, end = start) {
    let phase = 0;
    layers.push({
      delay,
      length,
      sample(t) {
        phase += (2 * Math.PI * start * (end / start) ** (t / length)) / rate;
        return (
          Math.sin(phase) *
          envelope(t, length, Math.min(0.02, Math.max(0.007, length * 0.22)), peak)
        );
      },
    });
  }
  function noise(_bus, length, start, end, q, peak, delay = 0) {
    let seed = 17,
      low = 0,
      band = 0,
      pink = 0;
    layers.push({
      delay,
      length,
      sample(t) {
        seed = (1664525 * seed + 1013904223) >>> 0;
        pink = 0.64 * pink + 0.36 * (seed / 2147483648 - 1);
        const f = 2 * Math.sin((Math.PI * start * (end / start) ** (t / length)) / rate);
        low += f * band;
        band += f * (pink * 1.45 - low - band / q);
        return band * envelope(t, length, Math.min(0.01, Math.max(0.005, length * 0.2)), peak);
      },
    });
  }
  play({
    tone,
    noiseBurst: (bus, length, freq, q, peak, delay) =>
      noise(bus, length, freq, freq, q, peak, delay),
    sweptNoiseBurst: noise,
    duckMusic() {},
  });
  const frames = Math.ceil(
    rate * (Math.max(...layers.map(({ delay, length }) => delay + length)) + 0.025),
  );
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) {
    const t = i / rate;
    const sample = layers.reduce((sum, layer) => {
      const local = t - layer.delay;
      return sum + (local >= 0 && local < layer.length ? layer.sample(local) : 0);
    }, 0);
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample * 4)) * 32767), 44 + i * 2);
  }
  fs.writeFileSync('assets/sounds/' + name + '.wav', wav);
}

// Run the web client's cue definitions against an offline PCM renderer.
const webSfx = path.resolve(__dirname, '../../dicey/client/src/audio/sfx.ts');
const source = ts.transpileModule(fs.readFileSync(webSfx, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function exportCue(name, cue, ...args) {
  render(name, (engine) => {
    const exports = {};
    new Function('exports', 'require', source)(exports, (specifier) => {
      if (specifier !== './engine.js') throw new Error('Unexpected sound dependency: ' + specifier);
      return engine;
    });
    exports.soundFx[cue](...args);
  });
}
for (const [name, cue, args] of [
  ['click', 'click', []],
  ['roll', 'diceRoll', []],
  ['six', 'six', []],
  ['capture', 'capture', [0.74]],
  ['capture-land', 'captureLand', []],
  ['ladder', 'ladderClimb', []],
  ['snake', 'snakeBite', [0.55]],
  ['safe', 'safe', []],
  ['home', 'home', []],
  ['win', 'win', []],
  ['forfeit', 'forfeit', []],
  ['no-moves', 'noMoves', []],
  ['chat-message', 'chatMessage', []],
])
  exportCue(name, cue, ...args);
for (let i = 0; i < 7; i++) exportCue(i === 0 ? 'hop' : 'hop-' + i, 'step', i);
synth(
  'music',
  [262, 392, 494, 392, 330, 392, 523, 392, 294, 370, 440, 370, 196, 294, 392, 294],
  0.32,
);
