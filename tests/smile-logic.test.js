"use strict";
const assert = require("node:assert");
const S = require("../games/mona-lisa-cant-laugh/smile-logic.js");

const neutral = { mouthSmileLeft: 0.05, mouthSmileRight: 0.05, cheekSquintLeft: 0.02, cheekSquintRight: 0.02, jawOpen: 0.02 };
const smile = { mouthSmileLeft: 0.8, mouthSmileRight: 0.85, cheekSquintLeft: 0.5, cheekSquintRight: 0.5, jawOpen: 0.3 };
const talking = { mouthSmileLeft: 0.1, mouthSmileRight: 0.1, cheekSquintLeft: 0, cheekSquintRight: 0, jawOpen: 0.7 };

// Neutral face stays near zero; a real smile scores high.
assert.ok(S.rawSmile(neutral) < 0.1, "neutral raw smile low");
assert.ok(S.rawSmile(smile) > 0.75, "smile raw score high");
// Talking (jaw open, no smile) must not be punished like laughing.
assert.ok(S.rawSmile(talking) < 0.2, "talking not counted as laugh");
// Calibration removes a naturally upturned mouth baseline.
const base = S.rawSmile({ mouthSmileLeft: 0.3, mouthSmileRight: 0.3 });
assert.strictEqual(S.calibratedScore({ mouthSmileLeft: 0.3, mouthSmileRight: 0.3 }, base), 0);
assert.ok(S.calibratedScore(smile, base) > 0.6, "smile above baseline scores");
// MediaPipe category array input works too.
const cats = Object.entries(smile).map(([categoryName, score]) => ({ categoryName, score }));
assert.ok(Math.abs(S.rawSmile(cats) - S.rawSmile(smile)) < 1e-9);
// Drain: zero below threshold, positive and increasing above it.
assert.strictEqual(S.drainPerSecond(S.THRESHOLD), 0);
assert.ok(S.drainPerSecond(0.7) > 0 && S.drainPerSecond(1) > S.drainPerSecond(0.7));
// Smoothing and median behave.
assert.ok(Math.abs(S.smooth(0, 1, 0.5) - 0.5) < 1e-9);
assert.strictEqual(S.median([3, 1, 2]), 2);
assert.strictEqual(S.median([]), 0);

console.log("smile-logic tests passed");

// v0.3.0 one-minute choreography: serious stare -> basic joy/anger/
// sorrow/fear -> advanced faces quickening -> steady-face finale.
assert.strictEqual(S.GAME_SECONDS, 60);
assert.strictEqual(S.timelineAt(0).expr, "serious");
assert.strictEqual(S.timelineAt(2.9).phase, "intro");
const basicSeen = new Set();
for (let t = 3; t < 23; t += 0.5) { basicSeen.add(S.timelineAt(t).expr); assert.strictEqual(S.timelineAt(t).phase, "basic"); }
assert.deepStrictEqual([...basicSeen].sort(), ["angry", "fear", "laugh", "sad"]);
// Basic slots are 2.5s; advanced 2s then 1.6s (switching speeds up).
assert.strictEqual(S.timelineAt(3).expr, S.timelineAt(5.4).expr);
assert.notStrictEqual(S.timelineAt(3).expr, S.timelineAt(5.6).expr);
assert.strictEqual(S.timelineAt(23).expr, S.timelineAt(24.9).expr);
assert.notStrictEqual(S.timelineAt(23).expr, S.timelineAt(25.1).expr);
assert.strictEqual(S.timelineAt(39).expr, S.timelineAt(40.5).expr);
assert.notStrictEqual(S.timelineAt(39).expr, S.timelineAt(40.7).expr);
const advSeen = new Set();
for (let t = 23; t < 57; t += 0.4) advSeen.add(S.timelineAt(t).expr);
for (const e of ["squint", "asym", "eyeroll", "kiss", "sour", "mosaic"]) assert.ok(advSeen.has(e), "advanced has " + e);
assert.ok(!advSeen.has("tongue") && !basicSeen.has("tongue"), "tongue removed");
assert.strictEqual(S.timelineAt(56.9).phase, "advanced");
assert.strictEqual(S.timelineAt(57).expr, "steady");
assert.strictEqual(S.timelineAt(59.9).expr, "steady");
assert.strictEqual(S.timelineAt(59.9).phase, "finale");
console.log("timeline tests passed");

// v0.6.0 recorder music: Für Elise tempo map + restrained kid mistakes.
// Seeded RNG, many simulated minutes, rates must stay in design range.
const M = require("../games/mona-lisa-cant-laugh/music-logic.js");
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
// Tempo map: eighth-note step strictly shrinks across phases.
assert.deepStrictEqual(M.TEMPO.map(r => r[0]), [3, 23, 39, 57]);
for (let i = 1; i < M.TEMPO.length; i++)
  assert.ok(M.TEMPO[i][1] < M.TEMPO[i - 1][1], "tempo accelerates");
assert.strictEqual(M.tempoAt(0)[1], 0.42);
assert.strictEqual(M.tempoAt(56.9)[1], 0.22);
assert.ok(M.TEMPO.every(r => r[1] >= 0.22),
  "no eighth note faster than a school kid can blow");
assert.strictEqual(M.phaseAt(57), "finale");

const design = { intro: 0.03, basic: 0.06, advanced: 0.10, fast: 0.145 };
const counts = {}, mistakes = {}, kinds = { pitch: 0, timing: 0, overblow: 0 };
let breathTotal = 0, maxVel = 0, cueOverblows = 0, maxCueAlign = 0;
for (let run = 0; run < 300; run++) {
  const plan = M.schedule(mulberry32(1000 + run));
  assert.ok(plan.notes.length > 150, "full minute of notes");
  breathTotal += plan.breaths.length;
  for (const b of plan.breaths) assert.ok(b.t >= 0 && b.dur > 0 && b.vel <= 0.85);
  for (const n of plan.notes) {
    assert.ok(n.t >= 0 && n.t < 60, "note inside the minute");
    assert.ok(n.vel <= M.MAX_VEL, "velocity capped, no ear-splitting squeak");
    assert.ok(n.dur > 0);
    maxVel = Math.max(maxVel, n.vel);
    if (n.phase === "finale") continue;
    counts[n.phase] = (counts[n.phase] || 0) + 1;
    if (n.kind !== "clean") {
      mistakes[n.phase] = (mistakes[n.phase] || 0) + 1;
      kinds[n.kind]++;
      if (n.kind === "pitch")
        assert.ok(Math.abs(n.cents) >= 30 && Math.abs(n.cents) <= 80, "pitch off by 30-80 cents");
      if (n.kind === "overblow") {
        assert.ok(n.cents >= 60 && n.cents <= 140, "overblow jumps sharp");
        if (n.cueExpr) {
          cueOverblows++;
          assert.ok(M.EXAGGERATED.includes(n.cueExpr), "cue squeak on exaggerated face");
          const align = Math.abs(n.t - n.cueT);
          maxCueAlign = Math.max(maxCueAlign, align);
          assert.ok(align <= M.tempoAt(n.cueT)[1],
            "cue squeak within one eighth note of expression switch");
        }
      }
    } else assert.strictEqual(n.cents, 0, "clean notes in tune");
  }
  // Finale: held suspense note ends the minute, then silence.
  const fin = plan.notes.filter(n => n.phase === "finale");
  assert.strictEqual(fin.length, 3);
  assert.strictEqual(fin[0].t, 57);
  assert.ok(fin[2].t + fin[2].dur <= 60);
}
for (const phase of Object.keys(design)) {
  const rate = (mistakes[phase] || 0) / counts[phase];
  assert.ok(Math.abs(rate - design[phase]) < 0.025,
    phase + " mistake rate " + rate.toFixed(3) + " near design " + design[phase]);
}
const totalMistakes = kinds.pitch + kinds.timing + kinds.overblow;
assert.ok(kinds.pitch > kinds.timing && kinds.timing > kinds.overblow,
  "pitch most common, overblow rarest");
assert.ok(breathTotal / 300 >= 8, "audible breaths every run");
assert.ok(cueOverblows / 300 >= 3 && cueOverblows / 300 <= 5.5,
  "restrained cue squeaks per minute: " + (cueOverblows / 300).toFixed(2));
assert.ok(cueOverblows / kinds.overblow > 0.75,
  "most overblows land on expression cues, share " +
  (cueOverblows / kinds.overblow).toFixed(3));
console.log("music-logic tests passed (mistake rates:",
  Object.keys(design).map(p => p + "=" + ((mistakes[p] || 0) / counts[p]).toFixed(3)).join(" "),
  "| kinds:", JSON.stringify(kinds),
  "| cue squeaks/run:", (cueOverblows / 300).toFixed(2),
  "| cue share:", (cueOverblows / kinds.overblow).toFixed(3),
  "| max cue align:", maxCueAlign.toFixed(3) + "s",
  "| breaths/run:", (breathTotal / 300).toFixed(1),
  "| maxVel:", maxVel.toFixed(2) + ")");
// Stings stay in the recorder voice and inside caps.
for (const kind of ["lose", "win"]) {
  const s = M.sting(kind, mulberry32(7));
  assert.ok(s.length >= 4 && s.every(n => n.vel <= M.MAX_VEL && n.dur > 0));
}
console.log("sting tests passed");

// v0.6.1 recorder timbre: render one sustained note in Node from the
// same profile/envelope the browser voice uses. A recorder must hold
// its middle level (not decay like piano) and be fundamental-led.
const R = require("../games/mona-lisa-cant-laugh/recorder-voice.js");
assert.ok(R.PROFILE.attackSec >= 0.04, "breath attack is not a struck transient");
assert.strictEqual(R.PROFILE.sustainLevel, 1);
assert.ok(R.PROFILE.partials[1][1] <= 0.1, "second harmonic stays faint");
assert.ok(R.breathEnvelopeAt(0.4, 0.8, false) > 0.008 &&
  R.breathEnvelopeAt(0.4, 0.8, false) < 0.02,
  "air noise is barely audible through the sustained middle");
assert.ok(R.breathEnvelopeAt(0.01, 0.8, false) < 0.05,
  "attack chiff stays subtle");
assert.ok(R.breathEnvelopeAt(0.01, 0.8, true) < 0.075,
  "overblow breath is also kept down");
for (const t of [0.12, 0.3, 0.5, 0.68])
  assert.strictEqual(R.envelopeAt(t, 0.8), 1, "flat sustain at " + t + "s");

function renderRecorderSample() {
  const sampleRate = 44100, dur = 0.8, f0 = R.midiFreq(76);
  const out = new Float64Array(Math.floor(sampleRate * dur));
  const rng = mulberry32(20261231);
  let airState = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sampleRate;
    let tone = 0;
    for (const [mult, amp] of R.PROFILE.partials)
      tone += amp * Math.sin(2 * Math.PI * f0 * mult * t);
    // One-pole filtered deterministic noise approximates breath air.
    airState += 0.18 * ((rng() * 2 - 1) - airState);
    out[i] = R.envelopeAt(t, dur) * tone +
      R.breathEnvelopeAt(t, dur, false) * airState * 2.4;
  }
  return { out, sampleRate, f0 };
}
function rmsWindow(samples, sampleRate, start, end) {
  let sum = 0, n = 0;
  for (let i = Math.floor(start * sampleRate); i < Math.floor(end * sampleRate); i++) {
    sum += samples[i] * samples[i]; n++;
  }
  return Math.sqrt(sum / n);
}
function goertzelPower(samples, sampleRate, freq, start, end) {
  let re = 0, im = 0;
  for (let i = Math.floor(start * sampleRate); i < Math.floor(end * sampleRate); i++) {
    const phase = 2 * Math.PI * freq * i / sampleRate;
    re += samples[i] * Math.cos(phase);
    im -= samples[i] * Math.sin(phase);
  }
  return re * re + im * im;
}
const rendered = renderRecorderSample();
const earlySustain = rmsWindow(rendered.out, rendered.sampleRate, 0.18, 0.30);
const lateSustain = rmsWindow(rendered.out, rendered.sampleRate, 0.52, 0.64);
const sustainRatio = lateSustain / earlySustain;
assert.ok(sustainRatio > 0.9 && sustainRatio < 1.1,
  "sustain RMS stays flat, ratio " + sustainRatio.toFixed(3));
const fundamental = goertzelPower(rendered.out, rendered.sampleRate, rendered.f0, 0.18, 0.64);
const second = goertzelPower(rendered.out, rendered.sampleRate, rendered.f0 * 2, 0.18, 0.64);
const third = goertzelPower(rendered.out, rendered.sampleRate, rendered.f0 * 3, 0.18, 0.64);
assert.ok(fundamental > second * 50, "fundamental dominates second harmonic");
assert.ok(fundamental > third * 500, "fundamental dominates third harmonic");
console.log("recorder-voice tests passed (sustain RMS ratio:",
  sustainRatio.toFixed(3), "| fundamental/second power:",
  (fundamental / second).toFixed(1) + ")");
