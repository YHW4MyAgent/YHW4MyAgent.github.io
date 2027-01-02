// Pure smile-scoring logic, shared by the game page and Node unit tests.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SmileLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var clamp01 = function (v) { return Math.max(0, Math.min(1, Number(v) || 0)); };

  // Blendshapes arrive as { mouthSmileLeft: 0..1, ... } or MediaPipe categories.
  function toMap(input) {
    if (!input) return {};
    if (!Array.isArray(input)) return input;
    var map = {};
    for (var i = 0; i < input.length; i++) map[input[i].categoryName] = input[i].score;
    return map;
  }

  // Raw smile intensity 0..1 before personal calibration.
  function rawSmile(input) {
    var b = toMap(input);
    var smileLeft = clamp01(b.mouthSmileLeft);
    var smileRight = clamp01(b.mouthSmileRight);
    // Blend the average with the stronger corner so a one-sided smirk is
    // not diluted by the still side of the mouth.
    var smile = (smileLeft + smileRight) / 2 * 0.75 +
      Math.max(smileLeft, smileRight) * 0.25;
    var cheek = (clamp01(b.cheekSquintLeft) + clamp01(b.cheekSquintRight)) / 2;
    var jaw = clamp01(b.jawOpen);
    var dimple = (clamp01(b.mouthDimpleLeft) + clamp01(b.mouthDimpleRight)) / 2;
    // v1.0.1 sensitivity: mouth corners now dominate (0.88). Jaw opening
    // only helps once the corners are already strongly raised; below that
    // it is treated as speech and slightly discounted, so talking does
    // not look like a suppressed smile.
    return clamp01(smile * 0.88 + cheek * 0.08 + dimple * 0.04 +
      jaw * smile * 0.08 - jaw * 0.05);
  }

  // Subtract the player's neutral baseline. A fixed 0.55-wide scoring
  // range amplifies the small raw-score movement of a slight smile;
  // the old (1 - baseline) range required roughly 0.70 mouthSmile for a
  // typical player, which read as "only a wide grin counts".
  var CALIBRATION_RANGE = 0.55;
  function calibratedScore(input, baseline) {
    var base = clamp01(baseline);
    var raw = rawSmile(input);
    if (raw <= base) return 0;
    return clamp01((raw - base) / CALIBRATION_RANGE);
  }

  function smooth(prev, next, alpha) {
    var a = alpha == null ? 0.35 : clamp01(alpha);
    return clamp01(prev + (next - prev) * a);
  }

  // Health drain per second: forgiving below threshold, faster the harder
  // the player laughs. Returns HP/sec to subtract.
  var THRESHOLD = 0.22;
  function drainPerSecond(score) {
    var s = clamp01(score);
    if (s <= THRESHOLD) return 0;
    return ((s - THRESHOLD) / (1 - THRESHOLD)) * 14;
  }

  function median(values) {
    if (!values.length) return 0;
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  // Calibration baseline: use the 35th percentile rather than the median
  // so a few smiling/noisy calibration frames cannot raise the bar, and
  // cap it at 0.18 (was 0.35) so an accidentally smiling calibration
  // cannot hide later slight smiles.
  var BASELINE_CAP = 0.18;
  function baselineFromSamples(values) {
    if (!values.length) return 0;
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var pos = (sorted.length - 1) * 0.35;
    var lo = Math.floor(pos), hi = Math.ceil(pos);
    var value = lo === hi ? sorted[lo] :
      sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
    return Math.min(BASELINE_CAP, clamp01(value));
  }

  /* v1.1.0 random choreography on an eight-beat whistle grid
     (Yi-hen: expression accents random each run, aligned to the
     whistle beats; basic joy/anger/sorrow/fear first, advanced
     faces after). One beat = 0.75s, eight beats = 6s cycle,
     80 beats = the minute. Structure is fixed, order is not:
       beats  0- 3 (0-3s)   serious stare, gaze follows
       beats  4-31 (3-24s)  basic emotions, switch every 4 beats
       beats 32-55 (24-42s) advanced, switch every 2 beats
       beats 56-75 (42-57s) advanced fast, 1-2 beat switches
       beats 76-79 (57-60s) steady face finale
     Six super close-ups land on random advanced slots with shuffled
     filter/accessory pairs. rng injectable for seeded tests. */
  var GAME_SECONDS = 60;
  var BEAT = 0.75, BEATS_PER_CYCLE = 8;
  var BASIC_POOL = ["laugh", "angry", "sad", "fear"];
  var ADVANCED_POOL = ["squint", "asym", "eyeroll", "kiss", "sour",
    "mosaic", "pout", "suppressed", "zoom", "scrunch"];
  var FILTER_POOL = ["eyes", "squeeze", "stretch", "mouth", "nose", "squash"];
  var ACCESSORY_POOL = ["heart", "makeup", "sleepmask", "mole", "round", "spiral"];
  function shuffled(rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  /* Draw `count` expressions from pool in shuffled rounds, never
     repeating the previous one (a repeat reads as no switch). */
  function drawSequence(rng, pool, count, prev) {
    var out = [], bag = [];
    while (out.length < count) {
      if (!bag.length) bag = shuffled(rng, pool);
      var next = bag.pop();
      if (next === prev && bag.length) { bag.unshift(next); next = bag.pop(); }
      if (next === prev) continue;
      out.push(next); prev = next;
    }
    return out;
  }
  function createChoreography(rng) {
    rng = rng || Math.random;
    var slots = [{ start: 0, end: 3, expr: "serious", phase: "intro" }];
    var basics = drawSequence(rng, BASIC_POOL, 7, "serious");
    basics.forEach(function (expr, i) {
      slots.push({ start: 3 + i * 3, end: 6 + i * 3, expr: expr, phase: "basic" });
    });
    var adv = drawSequence(rng, ADVANCED_POOL, 12, basics[basics.length - 1]);
    adv.forEach(function (expr, i) {
      slots.push({ start: 24 + i * 1.5, end: 25.5 + i * 1.5, expr: expr, phase: "advanced" });
    });
    // Fast section: random 1/2-beat slots summing to 20 beats.
    var fastDurs = [], remaining = 20;
    while (remaining > 0) {
      var d = remaining === 1 ? 1 : (rng() < 0.45 ? 1 : 2);
      if (remaining - d === 1 && rng() < 0.5) d = 1;
      fastDurs.push(d); remaining -= d;
    }
    var fast = drawSequence(rng, ADVANCED_POOL, fastDurs.length, adv[adv.length - 1]);
    var beat = 56;
    fastDurs.forEach(function (d, i) {
      slots.push({ start: beat * BEAT, end: (beat + d) * BEAT, expr: fast[i], phase: "advanced" });
      beat += d;
    });
    slots.push({ start: 57, end: 60, expr: "steady", phase: "finale" });
    // Six close-ups on random advanced slots (spaced >=3s apart),
    // filter/accessory pairs shuffled per run.
    var advSlots = slots.filter(function (sl) { return sl.phase === "advanced"; });
    var order = shuffled(rng, advSlots.map(function (_, i) { return i; }));
    var filters = shuffled(rng, FILTER_POOL);
    var accessories = shuffled(rng, ACCESSORY_POOL);
    var closeups = [];
    for (var k = 0; k < order.length && closeups.length < 6; k++) {
      var sl = advSlots[order[k]];
      if (sl.start + 1.3 >= 57) continue; // never bleed into the steady finale
      if (closeups.some(function (c) { return Math.abs(c.start - sl.start) < 3; })) continue;
      var idx = closeups.length;
      closeups.push({ start: sl.start, dur: 1.1 + rng() * 0.2,
        filter: filters[idx], accessory: accessories[idx], expr: sl.expr });
    }
    closeups.sort(function (a, b) { return a.start - b.start; });
    return { slots: slots, closeups: closeups,
      cues: slots.slice(1, -1).map(function (sl) { return { t: sl.start, expr: sl.expr }; }) };
  }
  /* Deterministic default so timelineAt(t) without a choreography
     (older callers/tests) still works; the game always passes a
     fresh random one per run. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  var DEFAULT_CHOREO = createChoreography(mulberry32(1100));
  var CLOSEUPS = DEFAULT_CHOREO.closeups;
  function smoothstep(v) {
    var x = clamp01(v);
    return x * x * (3 - 2 * x);
  }
  function closeupEntryAt(t, choreo) {
    var s = Math.max(0, Number(t) || 0);
    var list = (choreo || DEFAULT_CHOREO).closeups;
    for (var i = 0; i < list.length; i++)
      if (s >= list[i].start && s <= list[i].start + list[i].dur) return list[i];
    return null;
  }
  function closeupAt(t, choreo) {
    var c = closeupEntryAt(t, choreo);
    if (!c) return 0;
    var local = Math.max(0, Number(t) || 0) - c.start;
    return Math.min(smoothstep(local / 0.18), smoothstep((c.dur - local) / 0.28));
  }
  function closeupAccessoryAt(t, choreo) {
    var c = closeupEntryAt(t, choreo);
    return c ? c.accessory : null;
  }
  function closeupFilterAt(t, choreo) {
    var c = closeupEntryAt(t, choreo);
    return c ? c.filter : null;
  }
  function timelineAt(t, choreo) {
    var s = Math.max(0, Number(t) || 0);
    var ch = choreo || DEFAULT_CHOREO;
    var slot = ch.slots[ch.slots.length - 1];
    for (var i = 0; i < ch.slots.length; i++)
      if (s >= ch.slots[i].start && s < ch.slots[i].end) { slot = ch.slots[i]; break; }
    return { expr: slot.expr, phase: slot.phase,
      closeup: closeupAt(s, ch), filter: closeupFilterAt(s, ch),
      accessory: closeupAccessoryAt(s, ch) };
  }

  /* Occlusion / anti-cheat geometry (v1.1.0, Yi-hen: covering the
     face to dodge smile detection). Full cover already yields no
     landmarks -> the 5s no-face rule. Partial cover (hand over
     mouth, eyes showing) is harder: MediaPipe still hallucinates
     mouth landmarks, but they tend to land on hand edges, breaking
     face proportions. This checks landmark geometry plausibility
     with deliberately broad ranges (head tilt/turn must pass);
     sustained implausible geometry counts as no-face in game.js.
     Honest limit: a neat cover that keeps proportions plausible
     can still pass -- there is no hand/occlusion model here. */
  function faceGeometry(landmarks) {
    if (!landmarks || landmarks.length < 468) return { ok: false, reason: "missing" };
    var eyeL = landmarks[33], eyeR = landmarks[263], nose = landmarks[1];
    var mouthL = landmarks[61], mouthR = landmarks[291];
    var forehead = landmarks[10], chin = landmarks[152];
    var pts = [eyeL, eyeR, nose, mouthL, mouthR, forehead, chin];
    for (var i = 0; i < pts.length; i++)
      if (!pts[i] || !isFinite(pts[i].x) || !isFinite(pts[i].y))
        return { ok: false, reason: "missing" };
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    var eyeDist = dist(eyeL, eyeR);
    if (eyeDist < 0.03) return { ok: false, reason: "tiny" };
    var mouthW = dist(mouthL, mouthR) / eyeDist;
    var faceH = dist(forehead, chin) / eyeDist;
    var noseMouth = Math.abs(((mouthL.y + mouthR.y) / 2) - nose.y) / eyeDist;
    var eyeMidY = (eyeL.y + eyeR.y) / 2;
    var mouthMidY = (mouthL.y + mouthR.y) / 2;
    var ordered = eyeMidY < nose.y + eyeDist * 0.35 && nose.y < mouthMidY + eyeDist * 0.2;
    var ok = ordered && mouthW > 0.32 && mouthW < 1.15 &&
      faceH > 1.15 && faceH < 3.4 && noseMouth > 0.12 && noseMouth < 1.05;
    return { ok: ok, reason: ok ? "ok" : "implausible",
      mouthW: mouthW, faceH: faceH, noseMouth: noseMouth };
  }

  /* Lose rules (Yi-hen, v0.12.2): smiling continuously for
     0.3 seconds loses; no face detected for 5 seconds loses.
     Pure + unit-testable. */
  var SMILE_LIMIT = 0.3, NOFACE_LIMIT = 5;
  function createJudge() { return { smileFor: 0, noFaceFor: 0, verdict: null }; }
  function updateJudge(j, dt, smiling, facePresent) {
    if (j.verdict) return j.verdict;
    var step = Math.max(0, Number(dt) || 0);
    j.smileFor = smiling ? j.smileFor + step : 0;
    j.noFaceFor = facePresent ? 0 : j.noFaceFor + step;
    if (j.smileFor >= SMILE_LIMIT) j.verdict = "smile";
    else if (j.noFaceFor >= NOFACE_LIMIT) j.verdict = "noface";
    return j.verdict;
  }

  return {
    SMILE_LIMIT: SMILE_LIMIT,
    NOFACE_LIMIT: NOFACE_LIMIT,
    createJudge: createJudge,
    updateJudge: updateJudge,
    GAME_SECONDS: GAME_SECONDS,
    BEAT: BEAT, BEATS_PER_CYCLE: BEATS_PER_CYCLE,
    BASIC_POOL: BASIC_POOL, ADVANCED_POOL: ADVANCED_POOL,
    createChoreography: createChoreography,
    faceGeometry: faceGeometry,
    CLOSEUPS: CLOSEUPS,
    closeupAt: closeupAt,
    closeupFilterAt: closeupFilterAt,
    closeupAccessoryAt: closeupAccessoryAt,
    timelineAt: timelineAt,
    clamp01: clamp01,
    rawSmile: rawSmile,
    calibratedScore: calibratedScore,
    smooth: smooth,
    drainPerSecond: drainPerSecond,
    median: median,
    baselineFromSamples: baselineFromSamples,
    BASELINE_CAP: BASELINE_CAP,
    CALIBRATION_RANGE: CALIBRATION_RANGE,
    THRESHOLD: THRESHOLD
  };
});
