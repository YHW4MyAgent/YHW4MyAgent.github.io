// Pure whistle-rhythm scheduling logic for 《蒙娜麗莎不能笑》 v1.1.1,
// shared by the game page and Node unit tests.
//
// Yi-hen (2027-01-02): the reference 「動物挑戰」 video runs eight
// beats in about 2 seconds, but expression accents every 3-4s read
// more naturally. So the whistle is the metronome (1 beat = 0.25s,
// 8 beats = 2s cycle, 30 cycles = 60s) and expression switches land
// on cycle downbeats: basic emotions every 4s, advanced every 2s,
// accelerated every 1s, steady face for the last 3s (see
// smile-logic createChoreography). The 「蛤」 voice is removed.
//
// Blowing goes light -> heavy: velocity, duration and pressure rise
// with elapsed time; only the heavy section (t >= 36s) can overblow
// into a crack （破音）, guaranteed in the final cycle and on the
// final blow. Timbre is a real CC0 referee-whistle recording
// (assets/whistle-data.js), processed in whistle-voice.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MusicLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var GAME_SECONDS = 60;
  var BEAT = 0.25;
  var BEATS_PER_CYCLE = 8;
  var CYCLE = BEAT * BEATS_PER_CYCLE; // 2s
  var TOTAL_BEATS = GAME_SECONDS / BEAT; // 240
  var MAX_VEL = 0.95;
  var CRACK_FROM = 36; // cracks only once blowing hard
  var EXAGGERATED = ["mosaic", "sour", "zoom", "scrunch", "eyeroll", "laugh", "angry"];

  /* Blow intensity 0..1 across the minute: gentle at first,
     straining by the finale. */
  function intensityAt(t) {
    var x = Math.max(0, Math.min(1, t / GAME_SECONDS));
    return Math.pow(x, 1.35);
  }

  /* Plan the whole minute: one whistle blow per beat.
     Note: { t, dur, vel, intensity, beat, cycle, beatInCycle,
             kind: "clean"|"overblow", accent }
     Guarantees: 240 beats on the 0.25s grid, first at 0, last ends
     at 60s, velocity/duration rise over time, overblows only in
     the heavy section and guaranteed in the final cycle. */
  function schedule(rng, expressionCues) {
    rng = rng || Math.random;
    var notes = [];
    for (var beat = 0; beat < TOTAL_BEATS; beat++) {
      var t = beat * BEAT;
      var intensity = intensityAt(t);
      var beatInCycle = beat % BEATS_PER_CYCLE;
      var accent = beatInCycle === 0 || beatInCycle === 4;
      // Light taps early (short, soft), long hard blows late.
      var dur = BEAT * (0.48 + intensity * 0.46) * (accent ? 1.08 : 1);
      if (beat === TOTAL_BEATS - 1) dur = GAME_SECONDS - t; // final blow to 60s
      var vel = Math.min(MAX_VEL,
        (0.16 + intensity * 0.72) * (accent ? 1.18 : 1) * (0.94 + rng() * 0.12));
      var note = {
        t: t, dur: Math.min(dur, GAME_SECONDS - t), vel: vel,
        intensity: intensity, beat: beat,
        cycle: Math.floor(beat / BEATS_PER_CYCLE),
        beatInCycle: beatInCycle, accent: accent, kind: "clean"
      };
      // Overblow （破音） only once blowing hard; chance grows with
      // pressure toward the finale.
      var crackChance = t < CRACK_FROM ? 0
        : 0.02 + intensity * intensity * 0.24;
      if (rng() < crackChance) note.kind = "overblow";
      notes.push(note);
    }
    // Final cycle (58-60s) guaranteed to crack at least three times,
    // final blow included.
    var lastCycle = notes.filter(function (n) { return n.cycle === TOTAL_BEATS / BEATS_PER_CYCLE - 1; });
    var cracks = lastCycle.filter(function (n) { return n.kind === "overblow"; }).length;
    for (var i = lastCycle.length - 1; cracks < 3 && i >= 0; i -= 2) {
      if (lastCycle[i].kind !== "overblow") { lastCycle[i].kind = "overblow"; cracks++; }
    }
    notes[notes.length - 1].kind = "overblow"; // final blow cracks

    /* Exaggerated expression switches in the heavy section can
       startle that beat's blow into a crack. Cues sit on cycle
       downbeats, so alignment is exact. No voice answers anymore
       (Yi-hen removed the 「蛤」 in v1.1.1). */
    var cues = expressionCues || [];
    var lastCrackT = -Infinity;
    cues.forEach(function (cue) {
      if (cue.t < CRACK_FROM || cue.t >= 57 || EXAGGERATED.indexOf(cue.expr) < 0) return;
      var beatIdx = Math.round(cue.t / BEAT);
      var note = notes[beatIdx];
      if (!note || Math.abs(note.t - cue.t) > 0.01) return;
      if (cue.t - lastCrackT < 3) return;
      var rate = 0.4 + intensityAt(cue.t) * 0.5;
      if (rng() >= rate) return;
      note.kind = "overblow";
      note.cueExpr = cue.expr;
      note.cueT = cue.t;
      lastCrackT = cue.t;
    });
    return { notes: notes };
  }

  /* Lose/win stings in whistle voice: lose = deflating cracks,
     win = two short referee blasts and a long one. */
  function sting(kind, rng) {
    rng = rng || Math.random;
    var seq = kind === "lose"
      ? [[0, 0.32, 0.55, "overblow"], [0.42, 0.3, 0.46, "overblow"], [0.85, 0.7, 0.38, "overblow"]]
      : [[0, 0.18, 0.6, "clean"], [0.28, 0.18, 0.65, "clean"], [0.56, 0.85, 0.75, "clean"]];
    return seq.map(function (n, i) {
      return { t: n[0], dur: n[1], vel: n[2], kind: n[3], phase: "sting",
        intensity: kind === "lose" ? 0.9 - i * 0.25 : 0.55 + i * 0.15,
        beat: i, cycle: 0, beatInCycle: i, accent: i === 0 };
    });
  }

  return {
    GAME_SECONDS: GAME_SECONDS, BEAT: BEAT, CYCLE: CYCLE,
    BEATS_PER_CYCLE: BEATS_PER_CYCLE, TOTAL_BEATS: TOTAL_BEATS,
    MAX_VEL: MAX_VEL, CRACK_FROM: CRACK_FROM, EXAGGERATED: EXAGGERATED,
    intensityAt: intensityAt, schedule: schedule, sting: sting
  };
});
