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
