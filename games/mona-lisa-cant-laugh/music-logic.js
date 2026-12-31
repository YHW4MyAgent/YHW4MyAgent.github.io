// Pure music scheduling logic for 《蒙娜麗莎不能笑》 v0.6.1, shared by
// the game page and Node unit tests.
//
// Yi-hen: the synthesised piano sounded muffled, so the whole minute is
// now one school-kid recorder playing Beethoven's Für Elise (public
// domain), tempo following the choreography, with restrained random
// mistakes -- occasional out-of-tune notes, timing wobbles and
// overblown squeaks -- that get more frequent as the tempo runs away
// from the player. Breaths land in the theme's rests and between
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
  var TEMPO = [
    [3,  0.34,  0.50, 0.04],  // calm opening, mostly in tune
    [23, 0.27,  0.55, 0.08],  // basic emotions, easing faster
    [39, 0.20,  0.60, 0.14],  // advanced faces, starting to slip
    [57, 0.155, 0.66, 0.22]   // fast finale run, hanging on
  ];
  /* Given a mistake happens, which kind: pitch / timing / overblow. */
  var KIND_WEIGHTS = [["pitch", 0.50], ["timing", 0.32], ["overblow", 0.18]];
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

  /* Plan one whole minute. Returns { notes, breaths } where a note is
     { t, midi, dur, vel, cents, kind, phase } (t/dur in game seconds,
     kind: clean|pitch|timing|overblow) and a breath is { t, dur, vel }. */
  function schedule(rng) {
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
        // Gentle accelerando inside the basic phase (as v0.5.0).
        var ease = t >= 3 && t < 23 ? 1 - (t - 3) / 20 * 0.18 : 1;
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
    tempoAt: tempoAt, phaseAt: phaseAt, schedule: schedule, sting: sting
  };
});
