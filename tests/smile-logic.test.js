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
// v1.0.1 sensitivity: a slight smile must cross the judge threshold,
// while neutral and talking faces stay below it.
const neutralBaseline = S.baselineFromSamples([
  S.rawSmile(neutral), S.rawSmile(neutral), S.rawSmile(neutral),
  S.rawSmile({ mouthSmileLeft: 0.35, mouthSmileRight: 0.35 }),
  S.rawSmile({ mouthSmileLeft: 0.4, mouthSmileRight: 0.4 })
]);
assert.ok(neutralBaseline <= S.BASELINE_CAP, "baseline cap is conservative");
assert.strictEqual(S.baselineFromSamples([0.8, 0.9, 1]), S.BASELINE_CAP);
const microSmile = { mouthSmileLeft: 0.2, mouthSmileRight: 0.2, cheekSquintLeft: 0.03, cheekSquintRight: 0.03, jawOpen: 0 };
const animatedTalking = { mouthSmileLeft: 0.2, mouthSmileRight: 0.2, cheekSquintLeft: 0, cheekSquintRight: 0, jawOpen: 0.6 };
const oneSidedSmirk = { mouthSmileLeft: 0.4, mouthSmileRight: 0.1, cheekSquintLeft: 0.03, cheekSquintRight: 0.03, jawOpen: 0 };
assert.ok(S.calibratedScore(neutral, neutralBaseline) <= S.THRESHOLD, "neutral below threshold");
assert.ok(S.calibratedScore(talking, neutralBaseline) <= S.THRESHOLD, "talking below threshold");
assert.ok(S.calibratedScore(animatedTalking, neutralBaseline) <= S.THRESHOLD, "animated talking below threshold");
assert.ok(S.calibratedScore(microSmile, neutralBaseline) > S.THRESHOLD, "micro-smile crosses threshold");
assert.ok(S.calibratedScore(oneSidedSmirk, neutralBaseline) > S.THRESHOLD, "one-sided smirk crosses threshold");
// With the game's 0.80 rise smoothing, that micro-smile crosses within
// two ~18fps detection frames, leaving the 0.3s judge to confirm it.
let smoothedMicro = 0;
smoothedMicro = S.smooth(smoothedMicro, S.calibratedScore(microSmile, neutralBaseline), 0.8);
smoothedMicro = S.smooth(smoothedMicro, S.calibratedScore(microSmile, neutralBaseline), 0.8);
assert.ok(smoothedMicro > S.THRESHOLD, "micro-smile smoothing crosses in two frames");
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

// v0.10.0 super close-ups: six brief punches on exaggerated
// expression switches in advanced/fast sections only.
assert.strictEqual(S.CLOSEUPS.length, 6);
for (const c of S.CLOSEUPS) {
  assert.ok(c.dur >= 0.8 && c.dur <= 1.5, "closeup duration restrained");
  assert.ok(c.start >= 23 && c.start + c.dur < 57, "closeup in advanced/fast only");
  const mid = c.start + c.dur / 2;
  assert.strictEqual(S.timelineAt(mid).phase, "advanced");
  assert.ok(["eyeroll","sour","zoom","mosaic"].includes(S.timelineAt(c.start + 0.01).expr),
    "closeup aligned with exaggerated switch at " + c.start);
  assert.ok(S.closeupAt(mid) > 0.95, "closeup peaks mid-window");
  assert.strictEqual(S.closeupAt(c.start - 0.01), 0, "closeup off before window");
  assert.strictEqual(S.closeupAt(c.start + c.dur + 0.01), 0, "closeup off after window");
}
for (const t of [0, 2.9, 10, 22.9, 57, 59.9]) {
  assert.strictEqual(S.timelineAt(t).closeup, 0, "no closeup at " + t);
  assert.strictEqual(S.timelineAt(t).filter, null, "no filter at " + t);
}
// Photo-filter warps rotate: every close-up a different filter.
assert.deepStrictEqual(S.CLOSEUPS.map(c => c.filter),
  ["eyes", "squeeze", "stretch", "mouth", "nose", "squash"]);
for (const c of S.CLOSEUPS)
  assert.strictEqual(S.timelineAt(c.start + c.dur / 2).filter, c.filter);
// Realistic accessories/makeup rotate with the close-ups too.
assert.deepStrictEqual(S.CLOSEUPS.map(c => c.accessory),
  ["heart", "makeup", "sleepmask", "mole", "round", "spiral"]);
for (const c of S.CLOSEUPS)
  assert.strictEqual(S.timelineAt(c.start + c.dur / 2).accessory, c.accessory);
assert.strictEqual(S.timelineAt(10).accessory, null);
{
  // Total close-up time stays a punchline, not the whole game.
  let total = 0;
  for (let t = 0; t < 60; t += 0.01) if (S.closeupAt(t) > 0.5) total += 0.01;
  assert.ok(total > 3 && total < 8, "closeup screen time restrained: " + total.toFixed(2));
  console.log("closeup tests passed (peak screen time:", total.toFixed(2) + "s)");
}

// v0.10.0 recorder music (tenor logic kept switchable): four 15s segments -- normal /
// nervous rushing / laughing chaos / slow stutter -- full 60s.
// Seeded RNG, 300 simulated minutes, rates in design range.
const M = require("../games/mona-lisa-cant-laugh/music-logic.js");
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
assert.deepStrictEqual(M.SEGMENTS.map(r => r.until), [15, 30, 45, 60]);
assert.deepStrictEqual(M.SEGMENTS.map(r => r.name),
  ["normal", "nervous", "chaos", "stutter"]);
assert.strictEqual(M.phaseAt(0), "normal");
assert.strictEqual(M.phaseAt(15), "nervous");
assert.strictEqual(M.phaseAt(30), "chaos");
assert.strictEqual(M.phaseAt(45), "stutter");
assert.strictEqual(M.phaseAt(59.9), "stutter");
assert.strictEqual(M.MIN_STEP, 0.22);

const counts = {}, mistakes = {}, kinds = {};
const segSteps = { normal: [], nervous: [], chaos: [], stutter: [] };
let maxVel = 0, cueOverblows = 0, maxCueAlign = 0;
let worstGap = 0, worstCoverage = 1, minEnd = Infinity, stutterTotal = 0;
for (let run = 0; run < 300; run++) {
  const plan = M.schedule(mulberry32(1000 + run));
  assert.ok(plan.notes.length > 150, "full minute of notes");
  assert.ok(!plan.breaths || plan.breaths.length === 0, "no breath events");
  const sorted = [...plan.notes].sort((a, b) => a.t - b.t);
  // Absolute-axis fill: last note ends at/after 60s, every 1s window
  // has a note sounding, silent gaps never exceed the stutter cap.
  const end = Math.max(...sorted.map(n => n.t + n.dur));
  minEnd = Math.min(minEnd, end);
  assert.ok(end >= 60, "music reaches 60s, ends " + end.toFixed(2));
  assert.strictEqual(sorted[0].t, 0, "music starts at 0");
  let coveredUntil = 0, covered = 0, maxGap = 0;
  for (const n of sorted) {
    if (n.t > coveredUntil) {
      maxGap = Math.max(maxGap, n.t - coveredUntil);
      covered += Math.max(0, Math.min(n.t + n.dur, 60) - n.t);
      coveredUntil = n.t + n.dur;
    } else if (n.t + n.dur > coveredUntil) {
      covered += Math.min(n.t + n.dur, 60) - Math.min(coveredUntil, 60);
      coveredUntil = n.t + n.dur;
    }
  }
  worstGap = Math.max(worstGap, maxGap);
  worstCoverage = Math.min(worstCoverage, covered / 60);
  assert.ok(maxGap <= M.MAX_GAP + 1e-9, "max silent gap " + maxGap.toFixed(3));
  for (let w = 0; w < 60; w++)
    assert.ok(sorted.some(n => n.t < w + 1 && n.t + n.dur > w),
      "note sounding in window " + w + "-" + (w + 1) + "s");
  // Segment 4 must actually stutter: repeated attacks exist.
  const stutters = plan.notes.filter(n => n.kind === "stutter");
  assert.ok(stutters.length >= 4, "stutter attacks in last segment");
  assert.ok(stutters.every(n => n.t >= 45), "stutter only in segment 4");
  stutterTotal += stutters.length;
  for (const n of plan.notes) {
    assert.ok(n.t >= 0 && n.t < 60, "note inside the minute");
    assert.ok(n.vel <= M.MAX_VEL, "velocity capped");
    assert.ok(n.dur > 0 && n.step >= M.MIN_STEP - 1e-9, "step floor");
    maxVel = Math.max(maxVel, n.vel);
    segSteps[n.phase].push(n.step);
    counts[n.phase] = (counts[n.phase] || 0) + 1;
    if (n.kind !== "clean" && n.kind !== "stutter") {
      mistakes[n.phase] = (mistakes[n.phase] || 0) + 1;
      kinds[n.kind] = (kinds[n.kind] || 0) + 1;
      if (n.kind === "pitch")
        assert.ok(Math.abs(n.cents) >= 40 && Math.abs(n.cents) <= 110);
      if (n.kind === "overblow") {
        assert.ok(n.t < 45, "no squeaks in stutter segment");
        if (n.cueExpr) {
          cueOverblows++;
          assert.ok(M.EXAGGERATED.includes(n.cueExpr));
          const align = Math.abs(n.t - n.cueT);
          maxCueAlign = Math.max(maxCueAlign, align);
          assert.ok(align <= M.segmentAt(n.cueT).step + 0.05,
            "cue squeak near expression switch");
        }
      }
      if (n.kind === "wrong" || n.kind === "repeat")
        assert.strictEqual(n.phase, "chaos", "wrong/repeat only in chaos");
    }
  }
}
// Mistake rates rise segment by segment, chaos highest; stutter
// segment's non-stutter mistakes fall back below chaos.
const rate = ph => (mistakes[ph] || 0) / counts[ph];
assert.ok(rate("normal") < rate("nervous") &&
  rate("nervous") < rate("chaos"), "mistakes escalate to chaos: " +
  ["normal","nervous","chaos","stutter"].map(p => p + "=" + rate(p).toFixed(3)).join(" "));
assert.ok(rate("stutter") < rate("chaos"), "stutter calms below chaos");
assert.ok(rate("normal") > 0.04 && rate("chaos") > 0.28, "rates audible");
assert.ok(kinds.wrong > 0 && kinds.repeat > 0, "chaos wrong/repeat notes");
assert.ok(kinds.overblow > 0, "recorder squeaks present (default voice)");
assert.ok(!kinds.falsetto && !kinds.laugh, "no tenor kinds in recorder voice");
assert.ok(cueOverblows / 300 >= 1.5, "cue squeaks present: " + (cueOverblows/300).toFixed(2));
// v0.13.0: every accent-point squeak shouts 「蛤」; random squeaks
// only occasionally do. v0.13.2: the shout lands after the squeak
// ends (haT = t + dur + HA_GAP), louder, narrower rate range.
{
  let cueHa = 0, cueTotal = 0, randHa = 0, randTotal = 0, haPerRun = [];
  for (let run = 0; run < 300; run++) {
    const notes = M.schedule(mulberry32(5000 + run)).notes;
    let runHa = 0;
    for (const n of notes) {
      if (n.ha) {
        runHa++;
        assert.strictEqual(n.kind, "overblow", "ha only on squeaks");
        assert.ok(n.haRate >= 0.95 && n.haRate <= 1.08, "ha rate range");
        assert.ok(n.haVel >= 0.95 && n.haVel <= 1.25, "ha louder range");
        assert.ok(Math.abs(n.haT - (n.t + n.dur + M.HA_GAP)) < 1e-9,
          "ha after squeak ends");
        assert.ok(n.t < 45, "no ha in stutter segment");
      }
      if (n.kind === "overblow" && n.cueExpr) { cueTotal++; if (n.ha) cueHa++; }
      if (n.kind === "overblow" && !n.cueExpr) { randTotal++; if (n.ha) randHa++; }
    }
    haPerRun.push(runHa);
  }
  assert.strictEqual(cueHa, cueTotal, "every accent squeak shouts ha");
  assert.ok(cueTotal / 300 >= 1.5, "accent ha present: " + (cueTotal/300).toFixed(2));
  assert.ok(randHa > 0 && randHa / randTotal < 0.4,
    "random squeaks occasionally ha: " + (randHa/randTotal).toFixed(2));
  const avgHa = haPerRun.reduce((a, b) => a + b, 0) / 300;
  assert.ok(avgHa >= 2 && avgHa <= 8, "ha per run sane: " + avgHa.toFixed(2));
  const ten = M.schedule(mulberry32(42), null, { voice: "tenor" }).notes;
  assert.ok(!ten.some(n => n.ha), "no ha in tenor voice");
  console.log("ha tests passed (accent ha/run:", (cueTotal/300).toFixed(2),
    "| random ha rate:", (randHa/randTotal).toFixed(2),
    "| total ha/run:", avgHa.toFixed(2) + ")");
}
// Mean step: normal > nervous > chaos (speeding up), stutter slowest.
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
assert.ok(mean(segSteps.normal) > mean(segSteps.nervous) &&
  mean(segSteps.nervous) > mean(segSteps.chaos), "tempo rises to chaos");
assert.ok(mean(segSteps.stutter) > mean(segSteps.normal), "stutter is slow");
console.log("music-logic tests passed (mistake rates:",
  ["normal","nervous","chaos","stutter"].map(p => p + "=" + rate(p).toFixed(3)).join(" "),
  "| kinds:", JSON.stringify(kinds),
  "| cue squeaks/run:", (cueOverblows / 300).toFixed(2),
  "| stutters/run:", (stutterTotal / 300).toFixed(1),
  "| worst silent gap:", worstGap.toFixed(3) + "s",
  "| worst coverage:", worstCoverage.toFixed(3),
  "| min end:", minEnd.toFixed(2) + "s",
  "| maxVel:", maxVel.toFixed(2) + ")");
// Tenor voice still switchable (v0.10.0 keeps both, recorder default).
{
  const ten = M.schedule(mulberry32(42), null, { voice: "tenor" }).notes;
  assert.ok(ten.some(n => n.kind === "falsetto" || n.kind === "laugh"),
    "tenor cracks/laughs kept behind switch");
  assert.ok(!ten.some(n => n.kind === "overblow"),
    "no recorder squeaks in tenor voice");
  const def = M.schedule(mulberry32(42)).notes;
  assert.ok(def.some(n => n.kind === "overblow"), "default voice is recorder");
}
// Stings stay in voice and inside caps.
for (const kind of ["lose", "win"]) {
  const s = M.sting(kind, mulberry32(7));
  assert.ok(s.length >= 4 && s.every(n => n.vel <= M.MAX_VEL && n.dur > 0));
}
console.log("sting tests passed");

// v0.8.0 recorder timbre: render one sustained note in Node from the
// same profile/envelope the browser voice uses. A recorder must hold
// its middle level (not decay like piano) and be fundamental-led.
const R = require("../games/mona-lisa-cant-laugh/recorder-voice.js");
assert.ok(R.PROFILE.attackSec >= 0.04, "soft attack is not a struck transient");
assert.strictEqual(R.PROFILE.sustainLevel, 1);
assert.ok(R.PROFILE.partials[1][1] <= 0.1, "second harmonic stays faint");
// v0.8.0: all breath/air sound removed from the voice.
assert.strictEqual(R.PROFILE.breathSustain, undefined, "no sustained air noise");
assert.strictEqual(R.PROFILE.breathAttack, undefined, "no attack chiff");
assert.strictEqual(R.breathEnvelopeAt, undefined, "no breath envelope");
assert.strictEqual(R.renderBreath, undefined, "no breath renderer");
for (const t of [0.12, 0.3, 0.5, 0.68])
  assert.strictEqual(R.envelopeAt(t, 0.8), 1, "flat sustain at " + t + "s");

function renderRecorderSample() {
  const sampleRate = 44100, dur = 0.8, f0 = R.midiFreq(76);
  const out = new Float64Array(Math.floor(sampleRate * dur));
  for (let i = 0; i < out.length; i++) {
    const t = i / sampleRate;
    let tone = 0;
    for (const [mult, amp] of R.PROFILE.partials)
      tone += amp * Math.sin(2 * Math.PI * f0 * mult * t);
    out[i] = R.envelopeAt(t, dur) * tone; // clean tone, no air noise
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

// v0.9.0 tenor formant voice: /a/ formants, "la" onset dip, flat
// sustain, laugh pulse train, falsetto crack range.
const T = require("../games/mona-lisa-cant-laugh/tenor-voice.js");
assert.strictEqual(T.PROFILE.transpose, -12, "sung in tenor range");
assert.deepStrictEqual(T.PROFILE.formants.map(f => f[0]), [730, 1090, 2440, 3400]);
assert.ok(T.PROFILE.falsettoCents >= 500 && T.PROFILE.falsettoCents <= 900);
assert.ok(T.envelopeAt(0.03, 0.8) < T.envelopeAt(0.2, 0.8), "la tongue dip then open");
for (const t of [0.2, 0.4, 0.6])
  assert.strictEqual(T.envelopeAt(t, 0.8), 1, "sung sustain flat at " + t);
{
  const pulses = T.laughPulses(0.6, mulberry32(3));
  assert.ok(pulses.length >= 3 && pulses.length <= 5, "ha-ha-ha pulse count");
  assert.ok(pulses.every((p, i) => i === 0 || p.at > pulses[i-1].at), "pulses ordered");
  assert.ok(pulses[pulses.length-1].drop > 0, "laugh pitch sags");
}
// Render a sung sample in Node: sawtooth source shaped by formant
// gains -- harmonically rich (unlike recorder), sustain holds.
{
  const sr = 44100, dur = 0.8, f0 = T.midiFreq(76 + T.PROFILE.transpose);
  const out = new Float64Array(Math.floor(sr * dur));
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    let tone = 0;
    for (let h = 1; h <= 12; h++) {
      // Formant weighting: harmonics near F1/F2 boosted.
      let w = 1 / h;
      for (const [fc, q, g] of T.PROFILE.formants)
        w += g * Math.exp(-Math.pow((h * f0 - fc) / (fc / q), 2));
      tone += w * Math.sin(2 * Math.PI * f0 * h * t);
    }
    out[i] = T.envelopeAt(t, dur) * tone;
  }
  const e = rmsWindow(out, sr, 0.2, 0.32), l = rmsWindow(out, sr, 0.52, 0.64);
  assert.ok(l / e > 0.85 && l / e < 1.15, "tenor sustain holds, ratio " + (l/e).toFixed(3));
  const fund = goertzelPower(out, sr, f0, 0.2, 0.64);
  const harm = goertzelPower(out, sr, f0 * 4, 0.2, 0.64);
  assert.ok(harm > fund * 0.02, "formant harmonics present (voice, not sine)");
  console.log("tenor-voice tests passed (sustain ratio:", (l/e).toFixed(3),
    "| 4th harmonic/fundamental power:", (harm/fund).toFixed(3) + ")");
}


// Lose rules (v0.13.1): smile continuously 0.3s, or no face 5s.
{
  let j = S.createJudge();
  assert.strictEqual(S.SMILE_LIMIT, 0.3);
  assert.strictEqual(S.updateJudge(j, 0.29, true, true), null);
  assert.strictEqual(S.updateJudge(j, 0.02, true, true), "smile");
  // Interrupted smile resets the clock.
  j = S.createJudge();
  S.updateJudge(j, 0.29, true, true);
  S.updateJudge(j, 0.1, false, true);
  assert.strictEqual(S.updateJudge(j, 0.29, true, true), null);
  // No face: 4.9s survives, 5s loses; face returning resets.
  j = S.createJudge();
  assert.strictEqual(S.updateJudge(j, 4.9, false, false), null);
  S.updateJudge(j, 0.1, false, true);
  assert.strictEqual(S.updateJudge(j, 4.9, false, false), null);
  assert.strictEqual(S.updateJudge(j, 0.2, false, false), "noface");
  console.log("judge tests passed");
}

// v0.11.0 i18n: browser-language picking + complete string tables.
{
  const I = require("../games/mona-lisa-cant-laugh/i18n.js");
  assert.strictEqual(I.pickLang(["zh-TW"]), "zh-Hant");
  assert.strictEqual(I.pickLang(["zh-Hans-CN"]), "zh-Hans");
  assert.strictEqual(I.pickLang(["en-US"]), "en");
  assert.strictEqual(I.pickLang(["ja"]), "ja");
  assert.strictEqual(I.pickLang(["ko-KR"]), "ko");
  assert.strictEqual(I.pickLang(["fr-FR", "ja-JP"]), "ja");
  assert.strictEqual(I.pickLang(["fr-FR"]), "en");
  const keys = Object.keys(I.STRINGS["zh-Hant"]).sort();
  for (const lang of Object.keys(I.STRINGS)) {
    assert.deepStrictEqual(Object.keys(I.STRINGS[lang]).sort(), keys, lang + " complete");
    assert.strictEqual(I.STRINGS[lang].taunts.length, 5, lang + " taunts");
    assert.ok(I.STRINGS[lang].modalBody.includes("MediaPipe"), lang + " modal mentions MediaPipe");
  }
  assert.notStrictEqual(I.tauntFor("zh-Hant", 3), I.tauntFor("zh-Hant", 50));
  console.log("i18n tests passed");
}
