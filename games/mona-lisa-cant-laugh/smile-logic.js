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

  // One-minute choreography (v0.5.0): dead-serious stare, basic
  // joy/anger/sorrow/fear, advanced faces at a quickening pace, then a
  // steady face to close. Pure function of elapsed seconds so the whole
  // timeline is unit-testable.
  var GAME_SECONDS = 60;
  var BASIC = ["laugh", "angry", "sad", "fear", "angry", "laugh", "fear", "sad"];
  var ADVANCED_SLOW = ["squint", "asym", "eyeroll", "kiss", "sour", "mosaic", "pout", "suppressed"];
  var ADVANCED_FAST = ["zoom", "scrunch", "asym", "mosaic", "kiss", "eyeroll", "squint", "sour", "zoom", "mosaic"];
  /* v0.10.0 super close-ups: brief face-filling punches aligned with
     exaggerated expression switches in the advanced/fast sections.
     Six per minute, 1.1-1.3s each, smooth in/out so it feels like she
     suddenly leans right into the frame and then pulls back. */
  /* Each close-up also carries a photo-app filter warp (Yi-hen:
     "近距離也可以像拍照軟體誇張的表情濾鏡那樣"), rotating so no
     two punches look alike. Still only the painting, warped. */
  var CLOSEUPS = [
    { start: 27.0, dur: 1.1, filter: "eyes", accessory: "heart" },   // eyeroll + heart shades
    { start: 31.0, dur: 1.2, filter: "squeeze", accessory: "makeup" }, // sour + heavy makeup
    { start: 39.0, dur: 1.3, filter: "stretch", accessory: "sleepmask" }, // zoom + sleep mask on forehead
    { start: 43.8, dur: 1.2, filter: "mouth", accessory: "mole" },  // mosaic + philtrum mole with a hair
    { start: 50.2, dur: 1.1, filter: "nose", accessory: "round" },     // sour + big round glasses
    { start: 53.4, dur: 1.3, filter: "squash", accessory: "spiral" }  // mosaic + spiral glasses
  ];
  function smoothstep(v) {
    var x = clamp01(v);
    return x * x * (3 - 2 * x);
  }
  function closeupAt(t) {
    var s = Math.max(0, Number(t) || 0);
    for (var i = 0; i < CLOSEUPS.length; i++) {
      var c = CLOSEUPS[i];
      if (s >= c.start && s <= c.start + c.dur) {
        var local = s - c.start;
        var attack = smoothstep(local / 0.18);
        var release = smoothstep((c.dur - local) / 0.28);
        return Math.min(attack, release);
      }
    }
    return 0;
  }
  function closeupAccessoryAt(t) {
    var s = Math.max(0, Number(t) || 0);
    for (var i = 0; i < CLOSEUPS.length; i++) {
      var c = CLOSEUPS[i];
      if (s >= c.start && s <= c.start + c.dur) return c.accessory;
    }
    return null;
  }
  function closeupFilterAt(t) {
    var s = Math.max(0, Number(t) || 0);
    for (var i = 0; i < CLOSEUPS.length; i++) {
      var c = CLOSEUPS[i];
      if (s >= c.start && s <= c.start + c.dur) return c.filter;
    }
    return null;
  }
  function timelineAt(t) {
    var s = Math.max(0, Number(t) || 0);
    var closeup = closeupAt(s);
    var filter = closeupFilterAt(s);
    var accessory = closeupAccessoryAt(s);
    if (s < 3) return { expr: "serious", phase: "intro", closeup: closeup, filter: filter, accessory: accessory };
    if (s < 23) return { expr: BASIC[Math.floor((s - 3) / 2.5) % BASIC.length], phase: "basic", closeup: closeup, filter: filter, accessory: accessory };
    if (s < 39) return { expr: ADVANCED_SLOW[Math.floor((s - 23) / 2) % ADVANCED_SLOW.length], phase: "advanced", closeup: closeup, filter: filter, accessory: accessory };
    if (s < 57) return { expr: ADVANCED_FAST[Math.floor((s - 39) / 1.6) % ADVANCED_FAST.length], phase: "advanced", closeup: closeup, filter: filter, accessory: accessory };
    return { expr: "steady", phase: "finale", closeup: closeup, filter: filter, accessory: accessory };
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
