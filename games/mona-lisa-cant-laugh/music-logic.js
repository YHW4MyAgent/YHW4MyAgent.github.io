// Pure whistle-rhythm scheduling logic for 《蒙娜麗莎不能笑》 v1.1.0,
// shared by the game page and Node unit tests.
//
// Yi-hen (2027-01-02): drop the recorder Für Elise; use an
// eight-beat whistle rhythm like the reference 「動物挑戰」 video,
// expression accents aligned to the whistle beats. The video's
// audio could not be measured through public page access (only its
// title was readable), so the beat length is an estimate chosen to
// divide the minute cleanly: 1 beat = 0.75s, 8 beats = 6s cycle,
// 10 cycles = 60s. Expression switches land on beat boundaries
// (see smile-logic createChoreography).
//
// The whistle starts light and gets blown harder and harder:
// velocity/duration/pressure rise with elapsed time, and late
// beats increasingly overblow into a squeak （破音）. Exaggerated
// expression switches can startle an overblow whose end is
// answered by 沐禧's exasperated 「蛤？！」 (v0.13.2 rule kept:
// shout after the squeak ends, haT = t + dur + HA_GAP).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MusicLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var GAME_SECONDS = 60;
  var BEAT = 0.75;
  var BEATS_PER_CYCLE = 8;
  var CYCLE = BEAT * BEATS_PER_CYCLE; // 6s
  var TOTAL_BEATS = GAME_SECONDS / BEAT; // 80
  var MAX_VEL = 0.9;
  var HA_GAP = 0.04;
  var EXAGGERATED = ["mosaic", "sour", "zoom", "scrunch", "eyeroll", "laugh", "angry"];

  function markHa(note, rng) {
    note.ha = true;
    note.haRate = 0.95 + rng() * 0.13; // 0.95-1.08, keep the tone
    note.haVel = 0.95 + rng() * 0.3;   // 0.95-1.25, loud
    return note;
  }

  /* Blow intensity 0..1 across the minute: gentle at first,
     straining by the finale. */
  function intensityAt(t) {
    var x = Math.max(0, Math.min(1, t / GAME_SECONDS));
    return Math.pow(x, 1.35);
  }

  /* Plan the whole minute: one whistle blow per beat.
     Note: { t, dur, vel, intensity, beat, cycle, beatInCycle,
             kind: "clean"|"overblow", accent, ha?, haT? }
     Guarantees: 80 beats on the 0.75s grid, first at 0, last ends
     at 60s, velocity/intensity rise over time, overblows only
     from mid-game on and guaranteed in the final cycle. */
  function schedule(rng, expressionCues) {
    rng = rng || Math.random;
    var notes = [];
    for (var beat = 0; beat < TOTAL_BEATS; beat++) {
      var t = beat * BEAT;
      var intensity = intensityAt(t);
      var beatInCycle = beat % BEATS_PER_CYCLE;
      var accent = beatInCycle === 0 || beatInCycle === 4;
      // Light taps early (short, soft), long hard blows late.
      var dur = BEAT * (0.42 + intensity * 0.5) * (accent ? 1.12 : 1);
      if (beat === TOTAL_BEATS - 1) dur = GAME_SECONDS - t; // final blow to 60s
      var vel = Math.min(MAX_VEL,
        (0.20 + intensity * 0.62) * (accent ? 1.15 : 1) * (0.94 + rng() * 0.12));
      var note = {
        t: t, dur: Math.min(dur, GAME_SECONDS - t), vel: vel,
        intensity: intensity, beat: beat,
        cycle: Math.floor(beat / BEATS_PER_CYCLE),
        beatInCycle: beatInCycle, accent: accent, kind: "clean"
      };
      // Overblow （破音） chance grows with pressure; the last cycle
      // is guaranteed to crack at least twice, finale included.
      var crackChance = t < 24 ? 0 : 0.04 + intensity * intensity * 0.5;
      if (rng() < crackChance) note.kind = "overblow";
      notes.push(note);
    }
    var lastCycle = notes.filter(function (n) { return n.cycle === 9; });
    var cracks = lastCycle.filter(function (n) { return n.kind === "overblow"; }).length;
    for (var i = lastCycle.length - 1; cracks < 2 && i >= 0; i -= 3) {
      if (lastCycle[i].kind !== "overblow") { lastCycle[i].kind = "overblow"; cracks++; }
    }
    notes[notes.length - 1].kind = "overblow"; // final blow cracks

    /* Expression accents: an exaggerated face switch on a beat can
       startle an overblow + 「蛤」 after it. Cues already sit on
       beat boundaries, so alignment is exact. Rate rises with
       intensity; spacing keeps 蛤 a punchline, not a metronome. */
    var cues = expressionCues || [];
    var lastHaT = -Infinity;
    cues.forEach(function (cue) {
      if (cue.t < 24 || cue.t >= 57 || EXAGGERATED.indexOf(cue.expr) < 0) return; // light phase never cracks
      var beatIdx = Math.round(cue.t / BEAT);
      var note = notes[beatIdx];
      if (!note || Math.abs(note.t - cue.t) > 0.01) return;
      if (cue.t - lastHaT < 4.5) return;
      var rate = 0.35 + intensityAt(cue.t) * 0.55;
      if (rng() >= rate) return;
      note.kind = "overblow";
      note.cueExpr = cue.expr;
      note.cueT = cue.t;
      markHa(note, rng);
      lastHaT = cue.t;
    });
    // A couple of random late cracks also get a startled 蛤.
    notes.forEach(function (note) {
      if (note.kind === "overblow" && !note.ha && note.t >= 36 &&
          note.t < 57 && rng() < 0.18 && note.t - lastHaT >= 4.5) {
        markHa(note, rng);
        lastHaT = note.t;
      }
      if (note.ha) note.haT = note.t + note.dur + HA_GAP;
    });
    return { notes: notes };
  }

  /* Lose/win stings in whistle voice: lose = deflating cracks,
     win = two short referee blasts and a long one. */
  function sting(kind, rng) {
    rng = rng || Math.random;
    var seq = kind === "lose"
      ? [[0, 0.32, 0.5, "overblow"], [0.42, 0.3, 0.42, "overblow"], [0.85, 0.7, 0.34, "overblow"]]
      : [[0, 0.18, 0.55, "clean"], [0.28, 0.18, 0.6, "clean"], [0.56, 0.85, 0.7, "clean"]];
    return seq.map(function (n, i) {
      return { t: n[0], dur: n[1], vel: n[2], kind: n[3], phase: "sting",
        intensity: kind === "lose" ? 0.9 - i * 0.25 : 0.55 + i * 0.15,
        beat: i, cycle: 0, beatInCycle: i, accent: i === 0 };
    });
  }

  return {
    GAME_SECONDS: GAME_SECONDS, BEAT: BEAT, CYCLE: CYCLE,
    BEATS_PER_CYCLE: BEATS_PER_CYCLE, TOTAL_BEATS: TOTAL_BEATS,
    MAX_VEL: MAX_VEL, HA_GAP: HA_GAP, EXAGGERATED: EXAGGERATED,
    intensityAt: intensityAt, markHa: markHa,
    schedule: schedule, sting: sting
  };
});
