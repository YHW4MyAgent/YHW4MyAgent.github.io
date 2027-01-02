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

// v1.1.1 random choreography: whistle 2s/eight beats metronome,
// expression accents basic 4s / advanced 2s / accelerated 1s on
// downbeats, steady finale, order random per run.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
assert.strictEqual(S.GAME_SECONDS, 60);
assert.strictEqual(S.BEAT, 0.25);
assert.strictEqual(S.BEATS_PER_CYCLE, 8);
{
  const orders = new Set();
  for (let run = 0; run < 300; run++) {
    const ch = S.createChoreography(mulberry32(2000 + run));
    orders.add(ch.slots.map(sl => sl.expr).join(","));
    // Slots tile the minute exactly, switches on beat boundaries.
    assert.strictEqual(ch.slots[0].start, 0);
    assert.strictEqual(ch.slots[ch.slots.length - 1].end, 60);
    for (let i = 0; i < ch.slots.length; i++) {
      const sl = ch.slots[i];
      assert.ok(Math.abs(sl.start / S.BEAT - Math.round(sl.start / S.BEAT)) < 1e-9,
        "switch on beat at " + sl.start);
      if (i) assert.strictEqual(sl.start, ch.slots[i - 1].end, "slots contiguous");
      if (i) assert.notStrictEqual(sl.expr, ch.slots[i - 1].expr, "no repeat switch");
    }
    assert.strictEqual(S.timelineAt(0, ch).expr, "serious");
    assert.strictEqual(S.timelineAt(3.9, ch).phase, "intro");
    // Accent spacing: basic slots 4s, advanced 2s, accelerated 1s.
    for (const sl of ch.slots) {
      if (sl.phase === "basic") assert.strictEqual(sl.end - sl.start, 4, "basic 4s");
      if (sl.phase === "advanced" && sl.start < 44)
        assert.strictEqual(sl.end - sl.start, 2, "advanced 2s");
      if (sl.phase === "advanced" && sl.start >= 44)
        assert.strictEqual(sl.end - sl.start, 1, "accelerated 1s");
      assert.strictEqual(sl.start % 1, 0, "accent on whole second/downbeat");
    }
    const basicSeen = new Set();
    for (let t = 4; t < 28; t += 0.5) {
      basicSeen.add(S.timelineAt(t, ch).expr);
      assert.strictEqual(S.timelineAt(t, ch).phase, "basic");
    }
    assert.deepStrictEqual([...basicSeen].sort(), ["angry", "fear", "laugh", "sad"]);
    for (let t = 28; t < 57; t += 0.5) {
      assert.strictEqual(S.timelineAt(t, ch).phase, "advanced");
      assert.ok(S.ADVANCED_POOL.includes(S.timelineAt(t, ch).expr));
    }
    assert.strictEqual(S.timelineAt(57, ch).expr, "steady");
    assert.strictEqual(S.timelineAt(59.9, ch).phase, "finale");
    // Six close-ups, advanced only, shuffled filter/accessory sets.
    assert.strictEqual(ch.closeups.length, 6);
    assert.deepStrictEqual(ch.closeups.map(c => c.filter).sort(),
      ["eyes", "mouth", "nose", "smash".replace("smash", "squash"), "squeeze", "stretch"]);
    assert.deepStrictEqual(ch.closeups.map(c => c.accessory).sort(),
      ["heart", "makeup", "mole", "round", "sleepmask", "spiral"]);
    for (const c of ch.closeups) {
      assert.ok(c.start >= 28 && c.start + c.dur < 57, "closeup in advanced");
      assert.ok(c.dur >= 1.1 && c.dur <= 1.3, "closeup duration");
      assert.strictEqual(S.timelineAt(c.start + 0.01, ch).expr, c.expr,
        "closeup on expression switch");
      assert.ok(S.closeupAt(c.start + c.dur / 2, ch) > 0.95, "closeup peaks");
      assert.strictEqual(S.closeupAt(c.start - 0.01, ch), 0);
    }
    for (const t of [0, 3.9, 10, 27.9, 57, 59.9]) {
      assert.strictEqual(S.timelineAt(t, ch).closeup, 0, "no closeup at " + t);
      assert.strictEqual(S.timelineAt(t, ch).filter, null);
    }
    // Cues mirror slots for whistle accent alignment.
    assert.strictEqual(ch.cues.length, ch.slots.length - 2);
    for (const cue of ch.cues)
      assert.ok(Math.abs(cue.t / S.BEAT - Math.round(cue.t / S.BEAT)) < 1e-9);
  }
  assert.ok(orders.size > 290, "choreography actually varies: " + orders.size + "/300 unique");
  console.log("random choreography tests passed (unique orders:", orders.size + "/300)");
}
// Default timelineAt(t) still works without a choreography.
assert.strictEqual(S.timelineAt(0).expr, "serious");
assert.strictEqual(S.timelineAt(58).expr, "steady");

// v1.1.0 occlusion geometry: plausible face passes, mouth landmarks
// dragged onto a covering hand (implausible proportions) fail.
{
  function face(overrides) {
    const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
    lm[33] = { x: 0.36, y: 0.42 }; lm[263] = { x: 0.64, y: 0.42 };
    lm[1] = { x: 0.50, y: 0.55 };
    lm[61] = { x: 0.42, y: 0.68 }; lm[291] = { x: 0.58, y: 0.68 };
    lm[10] = { x: 0.50, y: 0.18 }; lm[152] = { x: 0.50, y: 0.82 };
    return Object.assign(lm, overrides || {});
  }
  assert.strictEqual(S.faceGeometry(face()).ok, true, "normal face ok");
  // Head tilt: whole face rotated-ish still passes broad ranges.
  assert.strictEqual(S.faceGeometry(face({
    33: { x: 0.38, y: 0.38 }, 263: { x: 0.65, y: 0.46 },
    61: { x: 0.44, y: 0.66 }, 291: { x: 0.59, y: 0.72 }
  })).ok, true, "tilted face ok");
  // Hand over mouth: mouth corners collapse onto hand edge.
  assert.strictEqual(S.faceGeometry(face({
    61: { x: 0.48, y: 0.60 }, 291: { x: 0.53, y: 0.61 }
  })).ok, false, "collapsed mouth rejected");
  // Mouth dragged far below nose (hand edge low on chin).
  assert.strictEqual(S.faceGeometry(face({
    61: { x: 0.40, y: 0.86 }, 291: { x: 0.60, y: 0.86 }
  })).ok, false, "displaced mouth rejected");
  assert.strictEqual(S.faceGeometry(null).ok, false);
  assert.strictEqual(S.faceGeometry([]).ok, false);
  console.log("occlusion geometry tests passed");
}

// v1.1.1 whistle schedule: 2s/eight beats (240 beats), light ->
// heavy, cracks only in the heavy section, no 「蛤」 anywhere.
const M = require("../games/mona-lisa-cant-laugh/music-logic.js");
assert.strictEqual(M.BEAT, 0.25);
assert.strictEqual(M.CYCLE, 2);
assert.strictEqual(M.TOTAL_BEATS, 240);
assert.strictEqual(M.CRACK_FROM, 36);
{
  let crackLate = 0, runs = 300;
  let velEarly = 0, velLate = 0, durEarly = 0, durLate = 0, nEarly = 0, nLate = 0;
  for (let run = 0; run < runs; run++) {
    const ch = S.createChoreography(mulberry32(3000 + run));
    const notes = M.schedule(mulberry32(4000 + run), ch.cues).notes;
    assert.strictEqual(notes.length, 240, "one blow per beat");
    notes.forEach((n, i) => {
      assert.strictEqual(n.t, i * 0.25, "beat grid 2s/eight beats");
      assert.strictEqual(n.beatInCycle, i % 8);
      assert.strictEqual(n.cycle, Math.floor(i / 8));
      assert.ok(n.vel <= M.MAX_VEL && n.dur > 0 && n.t + n.dur <= 60.0001);
      assert.ok(!("ha" in n) && !("haT" in n), "no ha voice");
      if (n.t < 12) { velEarly += n.vel; durEarly += n.dur; nEarly++; }
      if (n.t >= 48) { velLate += n.vel; durLate += n.dur; nLate++; }
      if (n.kind === "overblow") assert.ok(n.t >= M.CRACK_FROM, "cracks only when heavy");
      if (n.cueExpr) {
        assert.strictEqual(n.kind, "overblow");
        assert.strictEqual(n.t, n.cueT, "accent crack exactly on switch downbeat");
        assert.ok(n.beatInCycle === 0 || n.beatInCycle === 4, "accent on downbeat/half-cycle");
      }
    });
    assert.strictEqual(notes[239].t + notes[239].dur, 60, "final blow ends at 60");
    assert.strictEqual(notes[239].kind, "overblow", "final blow cracks");
    const lastCycleCracks = notes.filter(n => n.cycle === 29 && n.kind === "overblow").length;
    assert.ok(lastCycleCracks >= 3, "final cycle cracks");
    crackLate += notes.filter(n => n.t >= 44 && n.kind === "overblow").length;
  }
  assert.ok(velLate / nLate > velEarly / nEarly * 2.2, "blown much harder late");
  assert.ok(durLate / nLate > durEarly / nEarly * 1.5, "longer blows late");
  console.log("whistle schedule tests passed (late cracks/run:", (crackLate / runs).toFixed(2),
    "| vel early/late:", (velEarly / nEarly).toFixed(2) + "/" + (velLate / nLate).toFixed(2),
    "| dur early/late:", (durEarly / nEarly).toFixed(3) + "/" + (durLate / nLate).toFixed(3) + ")");
}
for (const kind of ["lose", "win"]) {
  const s = M.sting(kind, mulberry32(7));
  assert.ok(s.length >= 3 && s.every(n => n.vel <= M.MAX_VEL && n.dur > 0 && !("ha" in n)));
}
console.log("sting tests passed");

// v1.1.1 whistle voice: real CC0 recording profile -- sustain loop
// inside the clip, rate/noise rise with pressure, crack processing.
const Wv = require("../games/mona-lisa-cant-laugh/whistle-voice.js");
assert.ok(Wv.PROFILE.loopStart < Wv.PROFILE.loopEnd &&
  Wv.PROFILE.loopEnd <= Wv.PROFILE.clipSec, "sustain loop inside clip");
assert.ok(Wv.rateAt(1) > Wv.rateAt(0), "rate rises blown hard");
assert.ok(Wv.noiseAt(1, false) > Wv.noiseAt(0, false), "more breath noise hard");
assert.ok(Wv.noiseAt(1, true) > Wv.noiseAt(1, false), "crack noise dominates");
assert.strictEqual(Wv.ready(), false, "no buffer before decode");
console.log("whistle-voice tests passed");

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
