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
    var smile = (clamp01(b.mouthSmileLeft) + clamp01(b.mouthSmileRight)) / 2;
    var cheek = (clamp01(b.cheekSquintLeft) + clamp01(b.cheekSquintRight)) / 2;
    var jaw = clamp01(b.jawOpen);
    var dimple = (clamp01(b.mouthDimpleLeft) + clamp01(b.mouthDimpleRight)) / 2;
    // Mouth corners dominate; cheek squint confirms a real laugh, jaw only
    // counts when the mouth is already smiling (talking should not punish).
    return clamp01(smile * 0.72 + cheek * 0.2 + dimple * 0.08 + jaw * smile * 0.25);
  }

  // Subtract the player's neutral baseline, rescale the remaining range.
  function calibratedScore(input, baseline) {
    var base = clamp01(baseline);
    var raw = rawSmile(input);
    if (raw <= base) return 0;
    return clamp01((raw - base) / Math.max(0.25, 1 - base));
  }

  function smooth(prev, next, alpha) {
    var a = alpha == null ? 0.35 : clamp01(alpha);
    return clamp01(prev + (next - prev) * a);
  }

  // Health drain per second: forgiving below threshold, faster the harder
  // the player laughs. Returns HP/sec to subtract.
  var THRESHOLD = 0.45;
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

  // One-minute choreography (v0.3.0): dead-serious stare, basic
  // joy/anger/sorrow/fear, advanced faces at a quickening pace, then a
  // steady face to close. Pure function of elapsed seconds so the whole
  // timeline is unit-testable.
  var GAME_SECONDS = 60;
  var BASIC = ["laugh", "angry", "sad", "fear", "angry", "laugh", "fear", "sad"];
  var ADVANCED_SLOW = ["squint", "asym", "eyeroll", "kiss", "sour", "mosaic", "pout", "suppressed"];
  var ADVANCED_FAST = ["zoom", "scrunch", "asym", "mosaic", "kiss", "eyeroll", "squint", "sour", "zoom", "mosaic"];
  function timelineAt(t) {
    var s = Math.max(0, Number(t) || 0);
    if (s < 3) return { expr: "serious", phase: "intro" };
    if (s < 23) return { expr: BASIC[Math.floor((s - 3) / 2.5) % BASIC.length], phase: "basic" };
    if (s < 39) return { expr: ADVANCED_SLOW[Math.floor((s - 23) / 2) % ADVANCED_SLOW.length], phase: "advanced" };
    if (s < 55) return { expr: ADVANCED_FAST[Math.floor((s - 39) / 1.6) % ADVANCED_FAST.length], phase: "advanced" };
    return { expr: "steady", phase: "finale" };
  }

  return {
    GAME_SECONDS: GAME_SECONDS,
    timelineAt: timelineAt,
    clamp01: clamp01,
    rawSmile: rawSmile,
    calibratedScore: calibratedScore,
    smooth: smooth,
    drainPerSecond: drainPerSecond,
    median: median,
    THRESHOLD: THRESHOLD
  };
});
