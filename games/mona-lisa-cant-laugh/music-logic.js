// Pure music scheduling logic for 《蒙娜麗莎不能笑》 v0.6.1, shared by
// the game page and Node unit tests.
//
// Yi-hen: the synthesised piano sounded muffled, so the whole minute is
// now one school-kid recorder playing Beethoven's Für Elise (public
// domain), tempo following the choreography, with restrained random
// mistakes -- occasional out-of-tune notes and timing wobbles, while
// overblown squeaks mostly land on exaggerated-expression cue points,
// as if the kid was startled by the face. Breaths land in rests and between
// repeats. This module only plans events; game.js renders them with
// Web Audio. rng is injectable so tests can seed it and verify the
// mistake rates stay inside the designed ranges.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MusicLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* Für Elise opening, [midi, length in eighth-note units]; 0 = rest. */
  var THEME = [
    [76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],
    [69,1],[0,.5],[60,.5],[64,.5],[69,.5],
    [71,1],[0,.5],[64,.5],[68,.5],[71,.5],
    [72,1],[0,.5],[64,.5],[76,.5],[75,.5],
    [76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],
    [69,1],[0,.5],[60,.5],[64,.5],[69,.5],
    [71,1],[0,.5],[64,.5],[72,.5],[71,.5],[69,1.5]
  ];

  /* Tempo map against game elapsed seconds:
     [until, eighthSec, velocity, mistakeRate]. One recorder, no
     doubling -- a kid alone with a plastic flute. Mistakes climb as
     the tempo does: the joke escalates with the faces. */
  // Human-playable school-recorder tempo: even the fastest eighth
  // note is 0.22s. The relative slow-to-fast arc remains, but it no
  // longer sounds mechanically impossible to blow.
  var TEMPO = [
    [3,  0.42,  0.50, 0.03],  // calm opening, mostly in tune
    [23, 0.34,  0.54, 0.06],  // basic emotions, easing faster
    [39, 0.27,  0.58, 0.09],  // advanced faces, technique slips
    [57, 0.22,  0.62, 0.12]   // fastest, still humanly playable
  ];
  /* Random mistakes are mostly pitch/timing. Overblow is rare here;
     most squeaks are deliberately aligned to expression cues below. */
  var KIND_WEIGHTS = [["pitch", 0.60], ["timing", 0.38], ["overblow", 0.02]];
  var EXAGGERATED = ["mosaic", "sour", "zoom", "scrunch", "eyeroll"];
  var CUE_OVERBLOW_RATE = { advanced: 0.34, fast: 0.42 };
  var MAX_VEL = 0.85; // hard cap even for overblown squeaks

  function tempoAt(sec) {
    for (var i = 0; i < TEMPO.length; i++) if (sec < TEMPO[i][0]) return TEMPO[i];
    return TEMPO[TEMPO.length - 1];
  }
  function phaseAt(sec) {
    if (sec < 3) return "intro";
    if (sec < 23) return "basic";
    if (sec < 39) return "advanced";
    if (sec < 57) return "fast";
    return "finale";
  }

  /* Default cue points mirror smile-logic.js timelineAt. The game
     passes cues derived directly from SmileLogic so the two stay in
     sync even if choreography changes. */
  function defaultExpressionCues() {
    var slow = ["squint", "asym", "eyeroll", "kiss", "sour", "mosaic", "pout", "suppressed"];
    var fast = ["zoom", "scrunch", "asym", "mosaic", "kiss", "eyeroll", "squint", "sour", "zoom", "mosaic"];
    var cues = [];
    for (var t = 23; t < 39; t += 2) cues.push({ t: t, expr: slow[Math.floor((t - 23) / 2) % slow.length] });
    for (var u = 39; u < 57; u += 1.6) cues.push({ t: Math.round(u * 10) / 10, expr: fast[Math.floor((u - 39) / 1.6) % fast.length] });
    return cues;
  }

  /* Plan one whole minute. Returns { notes, breaths } where a note is
     { t, midi, dur, vel, cents, kind, phase } (t/dur in game seconds,
     kind: clean|pitch|timing|overblow) and a breath is { t, dur, vel }. */
  function schedule(rng, expressionCues) {
    rng = rng || Math.random;
    var notes = [], breaths = [];
    var t = 0, firstRepeat = true;
    while (t < 57) {
      if (!firstRepeat && t < 56.5 && rng() < 0.85) {
        // Audible breath between repeats; the kid needs air.
        breaths.push({ t: Math.max(0, t - 0.14), dur: 0.16, vel: 0.5 + rng() * 0.3 });
      }
      firstRepeat = false;
      for (var i = 0; i < THEME.length; i++) {
        if (t >= 57) break;
        var midi = THEME[i][0], units = THEME[i][1];
        var row = tempoAt(t), step = row[1], vel = row[2], rate = row[3];
        // Gentle accelerando inside the basic phase, kept playable.
        var ease = t >= 3 && t < 23 ? 1 - (t - 3) / 20 * 0.12 : 1;
        var dur = units * step * ease;
        if (!midi) {
          // Rests are where a kid breathes (not every single one).
          if (rng() < 0.25) breaths.push({ t: t, dur: Math.min(dur, 0.22), vel: 0.35 + rng() * 0.3 });
        } else {
          var note = {
            t: t, midi: midi, dur: Math.max(0.07, dur * 0.92),
            vel: vel * (0.92 + rng() * 0.16), cents: 0,
            kind: "clean", phase: phaseAt(t)
          };
          if (rng() < rate) {
            var pick = rng(), acc = 0, kind = "pitch";
            for (var k = 0; k < KIND_WEIGHTS.length; k++) {
              acc += KIND_WEIGHTS[k][1];
              if (pick < acc) { kind = KIND_WEIGHTS[k][0]; break; }
            }
            note.kind = kind;
            if (kind === "pitch") {
              // ±30..80 cents: clearly off, not a different note.
              note.cents = (rng() < 0.5 ? -1 : 1) * (30 + rng() * 50);
            } else if (kind === "timing") {
              // Early or dragging, up to ~40% of an eighth note.
              note.t = Math.max(0, t + (rng() < 0.5 ? -1 : 1) * step * (0.15 + rng() * 0.25));
            } else { // overblow: too much air, pitch jumps, squeaks
              note.cents = 60 + rng() * 80;
              note.vel = Math.min(MAX_VEL, note.vel * (1.45 + rng() * 0.35));
              note.dur *= 0.8;
            }
          }
          notes.push(note);
        }
        t += dur;
      }
    }
    /* Expression-cue squeaks: at exaggerated face changes, the kid
       is startled and overblows. Convert the nearest note within one
       eighth note, with restraint and no immediate repeats. */
    var cues = expressionCues || defaultExpressionCues();
    var lastCueSqueak = -Infinity;
    cues.forEach(function (cue) {
      if (cue.t < 23 || cue.t >= 57 || EXAGGERATED.indexOf(cue.expr) < 0) return;
      var phase = phaseAt(cue.t);
      var rate = CUE_OVERBLOW_RATE[phase] || 0;
      if (cue.t - lastCueSqueak < 3.2) rate *= 0.35;
      if (rng() >= rate) return;
      var step = tempoAt(cue.t)[1];
      var best = null, bestDist = Infinity;
      notes.forEach(function (note) {
        var dist = Math.abs(note.t - cue.t);
        if (dist <= step && dist < bestDist) { best = note; bestDist = dist; }
      });
      if (!best || best.kind === "overblow") return;
      best.kind = "overblow";
      best.cents = 60 + rng() * 80;
      best.vel = Math.min(MAX_VEL, best.vel * (1.35 + rng() * 0.3));
      best.dur *= 0.85;
      best.cueExpr = cue.expr;
      best.cueT = cue.t;
      lastCueSqueak = cue.t;
    });
    /* 57-60s steady face: motif slows to a halt on a held suspense
       note, then silence. Nearly clean -- one faintly flat note is
       funnier than a squeak here. */
    notes.push({ t: 57.0,  midi: 76, dur: 0.5,  vel: 0.52, cents: -18, kind: "pitch", phase: "finale" });
    notes.push({ t: 57.55, midi: 75, dur: 0.55, vel: 0.50, cents: 0,   kind: "clean", phase: "finale" });
    notes.push({ t: 58.15, midi: 76, dur: 1.6,  vel: 0.55, cents: 0,   kind: "clean", phase: "finale" });
    return { notes: notes, breaths: breaths };
  }

  /* Lose/win stings in the same recorder voice. */
  function sting(kind, rng) {
    rng = rng || Math.random;
    var seq = kind === "lose"
      ? [[76,0,.2],[75,.22,.2],[71,.44,.3],[69,.78,.55]]       // droops down
      : [[69,0,.15],[71,.16,.15],[72,.32,.15],[76,.48,.22],[81,.72,.7]]; // resolves up
    return seq.map(function (n, i) {
      var note = { t: n[1], midi: n[0], dur: n[2], vel: 0.55, cents: 0, kind: "clean", phase: "sting" };
      if (kind === "lose") note.cents = -i * 22; // sagging flatter and flatter
      else if (i === seq.length - 1 && rng() < 0.5) { // victory squeak, sometimes
        note.kind = "overblow"; note.cents = 70; note.vel = Math.min(MAX_VEL, 0.8);
      }
      return note;
    });
  }

  return {
    THEME: THEME, TEMPO: TEMPO, KIND_WEIGHTS: KIND_WEIGHTS, MAX_VEL: MAX_VEL,
    EXAGGERATED: EXAGGERATED, CUE_OVERBLOW_RATE: CUE_OVERBLOW_RATE,
    defaultExpressionCues: defaultExpressionCues,
    tempoAt: tempoAt, phaseAt: phaseAt, schedule: schedule, sting: sting
  };
});
