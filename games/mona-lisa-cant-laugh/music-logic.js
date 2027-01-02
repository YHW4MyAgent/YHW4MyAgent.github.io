// Pure whistle-rhythm scheduling logic for 《蒙娜麗莎不能笑》 v1.2.0,
// shared by the game page and Node unit tests.
//
// Yi-hen (2027-01-02): whistle and human voice strictly alternate
// eight-beat cycles -- whistle 2s -> voice 2s -> whistle -> voice,
// never voice after voice. 60s = 30 cycles (15 whistle, 15 voice),
// halving whistle density. Voice cycles repeat one syllable for
// eight beats: 6 syllables （逼/叭/哈/呵/噗/啵， 「嚕」 dropped as
// indistinct, replaced by 「呵」), female/male random per cycle,
// no syllable repeated in consecutive voice cycles. Both light ->
// heavy; whistle cracks only in the heavy section at reduced
// density, and the finale (steady face) ends on a whistle crack
// punctuation after the last voice cycle. Expression accents land
// on cycle downbeats (basic 4s / advanced 2s / accelerated 1s).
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
  var SYLLABLES = ["bi", "ba", "ha", "he", "pu", "bo"]; // 逼叭哈呵噗啵
  var TOTAL_CYCLES = GAME_SECONDS / CYCLE; // 30
  function cycleKind(cycle) { return cycle % 2 === 0 ? "whistle" : "voice"; }
  function shuffled(rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* Blow intensity 0..1 across the minute: gentle at first,
     straining by the finale. */
  function intensityAt(t) {
    var x = Math.max(0, Math.min(1, t / GAME_SECONDS));
    return Math.pow(x, 1.35);
  }

  /* Plan the whole minute: strict whistle/voice alternation.
     Note: { t, dur, vel, intensity, beat, cycle, beatInCycle,
             source: "whistle"|"voice", kind, accent,
             syllable?, gender?, rate? }
     Guarantees: cycles alternate whistle/voice starting and
     (cycle-wise) never repeating; 15 voice cycles each pick a
     syllable (no consecutive repeat, each used 2-3x) and gender
     (7/8 split, both present); velocity/rate rise light->heavy;
     whistle cracks only t>=36 at reduced density; final note is
     a whistle crack ending exactly at 60s. */
  function schedule(rng, expressionCues) {
    rng = rng || Math.random;
    var voiceCycles = TOTAL_CYCLES / 2; // 15
    // Syllable bag: 6+6+3 shuffled, repaired so no neighbours match.
    var bag = shuffled(rng, SYLLABLES).concat(shuffled(rng, SYLLABLES),
      shuffled(rng, SYLLABLES).slice(0, voiceCycles - 12));
    for (var b = 1; b < bag.length; b++) {
      if (bag[b] !== bag[b - 1]) continue;
      for (var k = b + 1; k < bag.length; k++) {
        if (bag[k] !== bag[b - 1] && (k + 1 >= bag.length || bag[k + 1] !== bag[b])) {
          var tmp = bag[b]; bag[b] = bag[k]; bag[k] = tmp; break;
        }
      }
    }
    var genders = shuffled(rng,
      Array(7).fill("f").concat(Array(8).fill("m")));
    if (rng() < 0.5) genders = genders.map(function (g) { return g === "f" ? "m" : "f"; });

    var notes = [], voiceIdx = 0;
    for (var cycle = 0; cycle < TOTAL_CYCLES; cycle++) {
      var source = cycleKind(cycle);
      var syllable = source === "voice" ? bag[voiceIdx] : null;
      var gender = source === "voice" ? genders[voiceIdx] : null;
      if (source === "voice") voiceIdx++;
      for (var bic = 0; bic < BEATS_PER_CYCLE; bic++) {
        var beat = cycle * BEATS_PER_CYCLE + bic;
        var t = beat * BEAT;
        // Finale punctuation replaces the last two voice beats:
        // steady face, voice stops at 59.5, whistle crack to 60.
        if (cycle === TOTAL_CYCLES - 1 && bic >= 6) continue;
        var intensity = intensityAt(t);
        var accent = bic === 0 || bic === 4;
        var note;
        if (source === "whistle") {
          var dur = BEAT * (0.48 + intensity * 0.46) * (accent ? 1.08 : 1);
          var vel = Math.min(MAX_VEL,
            (0.16 + intensity * 0.72) * (accent ? 1.18 : 1) * (0.94 + rng() * 0.12));
          note = { t: t, dur: dur, vel: vel, intensity: intensity,
            beat: beat, cycle: cycle, beatInCycle: bic, accent: accent,
            source: "whistle", kind: "clean" };
          // Reduced crack density: whistle cycles are half as
          // frequent now, and each crack chance is lower too.
          var crackChance = t < CRACK_FROM ? 0
            : 0.01 + intensity * intensity * 0.14;
          if (rng() < crackChance) note.kind = "overblow";
        } else {
          note = { t: t, dur: BEAT * 0.92,
            vel: Math.min(MAX_VEL, (0.18 + intensity * 0.52) *
              (accent ? 1.15 : 1) * (0.94 + rng() * 0.12)),
            intensity: intensity, beat: beat, cycle: cycle,
            beatInCycle: bic, accent: accent, source: "voice",
            kind: "voice", syllable: syllable, gender: gender,
            rate: 0.94 + intensity * 0.24 };
        }
        notes.push(note);
      }
    }
    notes.push({ t: 59.5, dur: 0.5, vel: 0.9, intensity: 1,
      beat: TOTAL_BEATS - 2, cycle: TOTAL_CYCLES - 1, beatInCycle: 6,
      accent: true, source: "whistle", kind: "overblow", finale: true });

    /* Exaggerated expression switches in the heavy section startle
       that beat: whistle beats crack, voice beats jump louder /
       faster. Cues sit on cycle downbeats, alignment exact. */
    var cues = expressionCues || [];
    var lastCrackT = -Infinity;
    cues.forEach(function (cue) {
      if (cue.t < CRACK_FROM || cue.t >= 57 || EXAGGERATED.indexOf(cue.expr) < 0) return;
      var note = null;
      for (var i = 0; i < notes.length; i++)
        if (Math.abs(notes[i].t - cue.t) < 0.01) { note = notes[i]; break; }
      if (!note || cue.t - lastCrackT < 3) return;
      if (rng() >= 0.4 + intensityAt(cue.t) * 0.5) return;
      if (note.source === "whistle") note.kind = "overblow";
      else { note.vel = Math.min(MAX_VEL, note.vel * 1.25); note.rate *= 1.12; }
      note.cueExpr = cue.expr; note.cueT = cue.t;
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
      return { t: n[0], dur: n[1], vel: n[2], kind: n[3], source: "whistle", phase: "sting",
        intensity: kind === "lose" ? 0.9 - i * 0.25 : 0.55 + i * 0.15,
        beat: i, cycle: 0, beatInCycle: i, accent: i === 0 };
    });
  }

  return {
    GAME_SECONDS: GAME_SECONDS, BEAT: BEAT, CYCLE: CYCLE,
    BEATS_PER_CYCLE: BEATS_PER_CYCLE, TOTAL_BEATS: TOTAL_BEATS,
    MAX_VEL: MAX_VEL, CRACK_FROM: CRACK_FROM, EXAGGERATED: EXAGGERATED,
    SYLLABLES: SYLLABLES, TOTAL_CYCLES: TOTAL_CYCLES, cycleKind: cycleKind,
    intensityAt: intensityAt, schedule: schedule, sting: sting
  };
});
