// Offline Web-Audio-faithful synth bank matching dicey web client (engine.ts, sfx.ts, music.ts).
// Uses a seeded PRNG for reproducible WAV assets.
const path = require('node:path');
const ts = require('typescript');
const fs = require('node:fs');

fs.mkdirSync('assets/sounds', { recursive: true });

// 22.05 kHz mono (Nyquist 11.025 kHz) preserves the full 4.2 kHz SFX / 2.2 kHz BGM
// lowpass spectrum while cutting raw audio asset size in half with sample-exact loops.
const RATE = 22050;
const BASE_SFX_GAIN = 6.8;
const BASE_MUSIC_GAIN = 2.2;

// Pink-tinted velvet noise buffer matching engine.ts getNoiseBuffer()
function createNoiseBuffer(seedStart = 17) {
  const length = Math.floor(RATE * 0.4);
  const data = new Float32Array(length);
  let seed = seedStart >>> 0;
  let prev = 0;
  for (let i = 0; i < length; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const white = (seed / 2147483648) - 1;
    prev = 0.64 * prev + 0.36 * white;
    data[i] = prev * 1.45;
  }
  return data;
}

const SHARED_NOISE = createNoiseBuffer(17);

// W3C Web Audio RBJ BiquadFilter (Direct Form II Transposed)
function createBiquad(type, freq, q = 1) {
  let z1 = 0;
  let z2 = 0;
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;

  function setParams(f, qVal) {
    const clamped = Math.min(Math.max(20, f), RATE * 0.49);
    const w0 = (2 * Math.PI * clamped) / RATE;
    const cosW0 = Math.cos(w0);
    const sinW0 = Math.sin(w0);

    let alpha;
    let rawB0, rawB1, rawB2;
    if (type === 'lowpass') {
      // Gentle Butterworth-referenced Q in dB matching Web Audio lowpass warmth
      const qLin = Math.SQRT1_2 * Math.pow(10, qVal / 20);
      alpha = sinW0 / (2 * qLin);
      rawB0 = (1 - cosW0) * 0.5;
      rawB1 = 1 - cosW0;
      rawB2 = (1 - cosW0) * 0.5;
    } else {
      // Constant 0 dB peak gain bandpass (W3C Web Audio spec)
      alpha = sinW0 / (2 * Math.max(0.05, qVal));
      rawB0 = alpha;
      rawB1 = 0;
      rawB2 = -alpha;
    }
    const a0 = 1 + alpha;
    b0 = rawB0 / a0;
    b1 = rawB1 / a0;
    b2 = rawB2 / a0;
    a1 = (-2 * cosW0) / a0;
    a2 = (1 - alpha) / a0;
  }

  setParams(freq, q);

  return {
    setParams,
    process(x) {
      const y = b0 * x + z1;
      z1 = b1 * x - a1 * y + z2;
      z2 = b2 * x - a2 * y;
      return y;
    },
  };
}

// Soft-knee dynamics compressor matching engine.ts (-6 dB threshold, 14 dB knee, 3.5:1 ratio)
function applyCompressor(samples, thresholdDb = -6, kneeDb = 14, ratio = 3.5, attackSec = 0.005, releaseSec = 0.14) {
  const attackCoeff = Math.exp(-1 / (RATE * attackSec));
  const releaseCoeff = Math.exp(-1 / (RATE * releaseSec));
  let env = 0;
  const out = new Float32Array(samples.length);
  const halfKnee = kneeDb * 0.5;

  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    const absX = Math.abs(x);
    const coeff = absX > env ? attackCoeff : releaseCoeff;
    env = coeff * env + (1 - coeff) * absX;

    let gain = 1;
    if (env > 1e-6) {
      const db = 20 * Math.log10(env);
      let overDb = 0;
      if (db > thresholdDb + halfKnee) {
        overDb = db - thresholdDb;
      } else if (db > thresholdDb - halfKnee) {
        const diff = db - (thresholdDb - halfKnee);
        overDb = (diff * diff) / (2 * kneeDb);
      }
      if (overDb > 0) {
        const reductionDb = overDb * (1 - 1 / ratio);
        gain = Math.pow(10, -reductionDb / 20);
      }
    }
    out[i] = x * gain;
  }
  return out;
}

function writeWav(name, samples) {
  const frames = samples.length;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    wav.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync('assets/sounds/' + name + '.wav', wav);
}

// Linear attack from 0.0001 -> peak, exponential decay from peak -> 0.0001 (exact Web Audio envelope)
function adEnvelope(t, duration, attack, peak) {
  if (t < 0 || t >= duration) return 0;
  if (t < attack) {
    return 0.0001 + ((peak - 0.0001) * t) / attack;
  }
  const decayDur = Math.max(0.001, duration - attack);
  return peak * Math.pow(0.0001 / Math.max(0.0001, peak), (t - attack) / decayDur);
}

function oscSample(wave, phaseCycles) {
  const p = phaseCycles - Math.floor(phaseCycles);
  if (wave === 'triangle') {
    return 4 * Math.abs(((p + 0.25) % 1) - 0.5) - 1;
  }
  return Math.sin(2 * Math.PI * p);
}

// Render an SFX cue using web's exact engine.ts DSP chain
function renderSfx(name, play) {
  const layers = [];

  function tone(_bus, startFreq, duration, wave = 'sine', peak = 0.05, delay = 0, endFreq = startFreq) {
    const targetEnd = Math.max(24, endFreq);
    const attack = Math.min(0.02, Math.max(0.007, duration * 0.22));
    let phase = 0;
    layers.push({
      delay,
      length: duration,
      sample(t) {
        const freq = startFreq * Math.pow(targetEnd / startFreq, t / duration);
        phase += freq / RATE;
        return oscSample(wave, phase) * adEnvelope(t, duration, attack, peak);
      },
    });
  }

  function addNoise(duration, startFreq, endFreq, q, peak, delay, attack) {
    const sFreq = Math.max(40, startFreq);
    const eFreq = Math.max(40, endFreq);
    const filter = createBiquad('bandpass', sFreq, q);
    let idx = 0;
    const noiseLen = SHARED_NOISE.length;
    layers.push({
      delay,
      length: duration,
      sample(t) {
        if (sFreq !== eFreq) {
          const f = sFreq * Math.pow(eFreq / sFreq, t / duration);
          filter.setParams(f, q);
        }
        const n = SHARED_NOISE[idx % noiseLen];
        idx++;
        return filter.process(n) * adEnvelope(t, duration, attack, peak);
      },
    });
  }

  function noiseBurst(_bus, duration, freq, q, peak, delay = 0) {
    const attack = Math.min(0.01, Math.max(0.005, duration * 0.2));
    addNoise(duration, freq, freq, q, peak, delay, attack);
  }

  function sweptNoiseBurst(_bus, duration, startFreq, endFreq, q, peak, delay = 0) {
    const attack = Math.min(0.055, duration * 0.2);
    addNoise(duration, startFreq, endFreq, q, peak, delay, attack);
  }

  play({ tone, noiseBurst, sweptNoiseBurst, duckMusic() {} });

  const totalSec = Math.max(...layers.map(({ delay, length }) => delay + length)) + 0.025;
  const frames = Math.ceil(RATE * totalSec);
  const raw = new Float32Array(frames);

  // Warm 4200 Hz lowpass filter on the SFX bus (matching engine.ts sfxWarmFilter)
  const sfxWarmFilter = createBiquad('lowpass', 4200, 0.55);

  for (let i = 0; i < frames; i++) {
    const t = i / RATE;
    let sum = 0;
    for (let j = 0; j < layers.length; j++) {
      const layer = layers[j];
      const local = t - layer.delay;
      if (local >= 0 && local < layer.length) {
        sum += layer.sample(local);
      }
    }
    raw[i] = sfxWarmFilter.process(sum * BASE_SFX_GAIN);
  }

  const compressed = applyCompressor(raw);
  writeWav(name, compressed);
}

// Render web's exact ROYAL_TRACK ambient background music (music.ts) as a seamless loop
function renderMusic() {
  const ROYAL_TRACK = {
    stepSec: 0.306,
    totalSteps: 32,
    chords: [
      [293.66, 369.99, 440.0], // D
      [246.94, 293.66, 369.99], // Bm
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [220.0, 277.18, 329.63, 392.0], // A7
    ],
    bass: [
      146.83, null, null, 110.0, 146.83, null, 164.81, null,
      123.47, null, null, 146.83, 123.47, null, 110.0, null,
      98.0, null, null, 146.83, 98.0, null, 110.0, null,
      110.0, null, null, 164.81, 110.0, null, 138.59, null,
    ],
    melody: [
      587.33, null, 659.25, 739.99, null, 587.33, 659.25, null,
      739.99, null, 587.33, 493.88, null, 587.33, null, null,
      493.88, null, 587.33, 659.25, 739.99, null, 659.25, 587.33,
      659.25, null, 554.37, 440.0, null, 493.88, 554.37, null,
    ],
  };

  const loopSec = ROYAL_TRACK.stepSec * ROYAL_TRACK.totalSteps;
  const loopFrames = Math.round(loopSec * RATE);
  // Render 2 full cycles so echo & decay tails from cycle 1 wrap seamlessly into cycle 2
  const totalCycles = 2;
  const totalFrames = loopFrames * totalCycles;
  const bus = new Float32Array(totalFrames);

  function addBass(freq, startSec, dur) {
    const startIdx = Math.round(startSec * RATE);
    const lenFrames = Math.ceil((dur + 0.04) * RATE);
    const filter = createBiquad('lowpass', 300, 1);
    let phase = 0;
    for (let i = 0; i < lenFrames; i++) {
      const idx = startIdx + i;
      if (idx >= totalFrames) break;
      const t = i / RATE;
      const fCut = 300 * Math.pow(150 / 300, Math.min(1, t / dur));
      filter.setParams(fCut, 1);
      phase += freq / RATE;
      const x = oscSample('triangle', phase) + oscSample('sine', phase);
      const env = adEnvelope(t, dur, 0.022, 0.04);
      bus[idx] += filter.process(x) * env;
    }
  }

  function addChord(chord, startSec, dur) {
    const startIdx = Math.round(startSec * RATE);
    const lenFrames = Math.ceil((dur + 0.06) * RATE);
    const filter = createBiquad('lowpass', 820, 1);
    const phases = chord.map(() => 0);
    for (let i = 0; i < lenFrames; i++) {
      const idx = startIdx + i;
      if (idx >= totalFrames) break;
      const t = i / RATE;
      const env = adEnvelope(t, dur, 0.28, 0.014);
      let sum = 0;
      for (let c = 0; c < chord.length; c++) {
        phases[c] += chord[c] / RATE;
        sum += oscSample('sine', phases[c]) * env;
      }
      bus[idx] += filter.process(sum);
    }
  }

  function addLead(freq, startSec) {
    const dur = 0.46;
    const startIdx = Math.round(startSec * RATE);
    const lenFrames = Math.ceil((dur + 0.05) * RATE);
    const filter = createBiquad('lowpass', 1400, 1);
    let phase = 0;
    const halfFreq = freq * 0.5;
    for (let i = 0; i < lenFrames; i++) {
      const idx = startIdx + i;
      if (idx >= totalFrames) break;
      const t = i / RATE;
      const fCut = 1400 * Math.pow(560 / 1400, Math.min(1, t / 0.38));
      filter.setParams(fCut, 1);
      phase += halfFreq / RATE;
      const env = adEnvelope(t, dur, 0.018, 0.026);
      bus[idx] += filter.process(oscSample('sine', phase)) * env;
    }
  }

  function addDrum(startFreq, endFreq, dur, peak, startSec) {
    const startIdx = Math.round(startSec * RATE);
    const lenFrames = Math.ceil((dur + 0.02) * RATE);
    const targetEnd = Math.max(32, endFreq);
    let phase = 0;
    for (let i = 0; i < lenFrames; i++) {
      const idx = startIdx + i;
      if (idx >= totalFrames) break;
      const t = i / RATE;
      const freq = startFreq * Math.pow(targetEnd / startFreq, Math.min(1, t / dur));
      phase += freq / RATE;
      bus[idx] += oscSample('sine', phase) * adEnvelope(t, dur, 0.008, peak);
    }
  }

  function addHiHat(dur, freq, q, peak, startSec) {
    const startIdx = Math.round(startSec * RATE);
    const lenFrames = Math.ceil((dur + 0.015) * RATE);
    const filter = createBiquad('bandpass', freq, q);
    const noiseLen = SHARED_NOISE.length;
    for (let i = 0; i < lenFrames; i++) {
      const idx = startIdx + i;
      if (idx >= totalFrames) break;
      const t = i / RATE;
      const n = SHARED_NOISE[i % noiseLen];
      bus[idx] += filter.process(n) * adEnvelope(t, dur, 0.006, peak);
    }
  }

  for (let step = 0; step < ROYAL_TRACK.totalSteps * totalCycles; step++) {
    const time = step * ROYAL_TRACK.stepSec;
    const stepInBar = step % 8;
    const barIndex = Math.floor(step / 8) % ROYAL_TRACK.chords.length;

    if (stepInBar === 0) {
      addChord(ROYAL_TRACK.chords[barIndex], time, ROYAL_TRACK.stepSec * 7.6);
    }
    const bassFreq = ROYAL_TRACK.bass[step % ROYAL_TRACK.bass.length];
    if (bassFreq) {
      addBass(bassFreq, time, ROYAL_TRACK.stepSec * 1.85);
    }
    const leadFreq = ROYAL_TRACK.melody[step % ROYAL_TRACK.melody.length];
    if (leadFreq) {
      addLead(leadFreq, time);
    }
    if (stepInBar === 0 || stepInBar === 4) {
      addDrum(142, 78, 0.14, 0.036, time);
    }
    if (stepInBar === 2 || stepInBar === 6) {
      addDrum(280, 215, 0.065, 0.018, time);
    }
    if (stepInBar % 2 === 1) {
      addHiHat(0.03, 2200, 1.3, 0.005, time);
    }
  }

  // Room echo matching engine.ts: dry 0.84, delay 0.28s, lowpass 1350 Hz, feedback 0.2, wet 0.22
  const delaySamples = Math.round(0.28 * RATE);
  const delayBuf = new Float32Array(delaySamples);
  const echoFilter = createBiquad('lowpass', 1350, 1);
  const mixed = new Float32Array(totalFrames);
  let delayPos = 0;

  for (let i = 0; i < totalFrames; i++) {
    const dry = bus[i];
    const delayed = delayBuf[delayPos];
    const filteredEcho = echoFilter.process(delayed);
    delayBuf[delayPos] = dry + filteredEcho * 0.2;
    delayPos = (delayPos + 1) % delaySamples;
    mixed[i] = (dry * 0.84 + filteredEcho * 0.22) * BASE_MUSIC_GAIN;
  }

  const compressed = applyCompressor(mixed);
  // Extract cycle 2 for a 100% seamless loop
  const loopSlice = compressed.subarray(loopFrames, loopFrames * 2);
  writeWav('music', loopSlice);
}

// Run the web client's cue definitions against our Web-Audio-faithful offline renderer.
const webSfx = path.resolve(__dirname, '../../dicey/client/src/audio/sfx.ts');
const source = ts.transpileModule(fs.readFileSync(webSfx, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function exportCue(name, cue, ...args) {
  renderSfx(name, (engine) => {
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
]) {
  exportCue(name, cue, ...args);
}

for (let i = 0; i < 7; i++) {
  exportCue(i === 0 ? 'hop' : 'hop-' + i, 'step', i);
}

renderMusic();
