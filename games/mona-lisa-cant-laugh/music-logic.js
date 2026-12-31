// Pure music scheduling logic for 《蒙娜麗莎不能笑》 v0.7.0, shared by
// the game page and Node unit tests.
//
// Yi-hen: the synthesised piano sounded muffled, so the whole minute is
// now one school-kid recorder playing Beethoven's Für Elise (public
// domain), tempo following the choreography, with restrained random
// mistakes -- occasional out-of-tune notes and timing wobbles, while
// overblown squeaks mostly land on exaggerated-expression cue points,
// as if the kid was startled by the face. Breaths land in rests and between
// repeats. v0.7.0: the last ten seconds slow to a held-breath crawl
// (long notes, wide gaps, audible breaths, never fully silent), pitch
// mistakes in the first 15s are guaranteed audible, and speeding up
// is nervous rushing inside each phrase -- intervals shrink unevenly
// as the phrase goes on, then a hesitation while the kid recovers --
// not a smooth metronome ramp. This module only plans events; game.js renders them with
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
  // Human-playable school-recorder tempo: the effective eighth note
  // never goes below 0.22s, even at the most rushed end of a phrase.
  // Base steps leave headroom so nervous rushing (below) has room to
  // shrink intervals unevenly instead of a smooth tempo ramp.
  var MIN_STEP = 0.22;
  var FINALE_START = 50; // last ten seconds: ultra-slow held breath
  var TEMPO = [
    [3,  0.44,  0.50, 0.10],  // calm opening, but audibly out of tune
    [23, 0.36,  0.54, 0.09],  // basic emotions, starting to rush
    [39, 0.30,  0.58, 0.11],  // advanced faces, technique slips
    [50, 0.26,  0.62, 0.14]   // fastest base; rushing floors at 0.22
  ];
  /* Nervous rushing per phase: how much intervals shrink by the end
     of a phrase (rush), per-note interval jitter, and the chance of
     a hesitation gap between phrases while the kid recovers. */
  var RUSH = {
    intro:    { rush: 0.02, jitter: 0.01, hesitate: 0.10 },
    basic:    { rush: 0.10, jitter: 0.03, hesitate: 0.30 },
    advanced: { rush: 0.16, jitter: 0.05, hesitate: 0.45 },
    fast:     { rush: 0.22, jitter: 0.07, hesitate: 0.55 }
  };
  /* Random mistakes are mostly pitch/timing. Overblow is rare here;
     most squeaks are deliberately aligned to expression cues below. */
  var KIND_WEIGHTS = [["pitch", 0.65], ["timing", 0.33], ["overblow", 0.02]];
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
    if (sec < FINALE_START) return "fast";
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
    for (var u = 39; u < FINALE_START; u += 1.6) cues.push({ t: Math.round(u * 10) / 10, expr: fast[Math.floor((u - 39) / 1.6) % fast.length] });
    return cues;
  }

  /* Plan one whole minute. Returns { notes, breaths } where a note is
     { t, midi, dur, vel, cents, kind, phase } (t/dur in game seconds,
     kind: clean|pitch|timing|overblow) and a breath is { t, dur, vel }. */
  function schedule(rng, expressionCues) {
    rng = rng || Math.random;
    var notes = [], breaths = [];
    var t = 0, firstRepeat = true, lastPitchT = 0;
    while (t < FINALE_START - 0.3) {
      if (!firstRepeat && t < FINALE_START - 0.5) {
        var rp = RUSH[phaseAt(t)] || RUSH.fast;
        // Nervous recovery: after rushing a phrase the kid sometimes
        // hesitates a beat to find the rhythm again, breath shorter
        // and more urgent as the phases advance.
        if (rng() < rp.hesitate) {
          var gap = tempoAt(t)[1] * (0.5 + rng() * 0.7);
          breaths.push({ t: t, dur: Math.min(gap, 0.2), vel: 0.5 + rng() * 0.3 });
          t += gap;
        } else if (rng() < 0.85) {
          breaths.push({ t: Math.max(0, t - 0.14), dur: 0.16, vel: 0.5 + rng() * 0.3 });
        }
      }
      firstRepeat = false;
      for (var i = 0; i < THEME.length; i++) {
        if (t >= FINALE_START - 0.3) break;
        var midi = THEME[i][0], units = THEME[i][1];
        var row = tempoAt(t), step = row[1], vel = row[2], rate = row[3];
        var phase = phaseAt(t), rushCfg = RUSH[phase] || RUSH.fast;
        // Nervous rushing: intervals shrink unevenly as the phrase
        // goes on (progress squared), with per-note jitter. This is
        // the kid blowing faster because of nerves, not a metronome
        // speeding up. The effective step never drops below the
        // human-playable floor.
        var progress = i / THEME.length;
        var rushFactor = 1 - rushCfg.rush * progress * progress;
        var jitterFactor = 1 + (rng() * 2 - 1) * rushCfg.jitter;
        var stepEff = Math.max(MIN_STEP, step * rushFactor * jitterFactor);
        var dur = units * stepEff;
        if (!midi) {
          // Rests are where a kid breathes (not every single one);
          // breaths get shorter as nerves rise.
          if (rng() < 0.25) breaths.push({ t: t, dur: Math.min(dur, phase === "fast" ? 0.14 : 0.22), vel: 0.35 + rng() * 0.3 });
        } else {
          var note = {
            t: t, midi: midi, dur: Math.max(0.07, dur * 0.92), units: units,
            step: stepEff,
            vel: vel * (0.92 + rng() * 0.16) * (1 + 0.08 * progress * rushCfg.rush / 0.22),
            cents: 0, kind: "clean", phase: phase
          };
          // First 15s: guarantee audible pitch mistakes -- if none
          // has happened for a while, force one. A phrase should
          // always contain a clearly off note early on.
          var forcePitch = t < 15 && t - lastPitchT > 3.2;
          if (forcePitch || rng() < rate) {
            var pick = rng(), acc = 0, kind = "pitch";
            for (var k = 0; k < KIND_WEIGHTS.length; k++) {
              acc += KIND_WEIGHTS[k][1];
              if (pick < acc) { kind = KIND_WEIGHTS[k][0]; break; }
            }
            if (forcePitch) kind = "pitch";
            note.kind = kind;
            if (kind === "pitch") {
              // ±40..90 cents: clearly off, not a different note.
              note.cents = (rng() < 0.5 ? -1 : 1) * (40 + rng() * 50);
              lastPitchT = t;
            } else if (kind === "timing") {
              // Early or dragging, up to ~40% of an eighth note.
              note.t = Math.max(0, t + (rng() < 0.5 ? -1 : 1) * stepEff * (0.15 + rng() * 0.25));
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
      if (cue.t < 23 || cue.t >= FINALE_START || EXAGGERATED.indexOf(cue.expr) < 0) return;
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
    /* Last ten seconds (50-60s, including the 57-60 steady face):
       ultra-slow held-breath playing. Long notes, wide gaps, and
       occasional audible breaths in between -- never fully silent,
       like the kid is holding on by a thread. Slightly flat notes
       here and there; no squeaks, the tension is the joke. */
    var finaleNotes = [
      [50.0, 76, 1.4, -22], [52.0, 75, 1.3, 14], [54.1, 76, 1.5, -16],
      [56.3, 71, 1.4, 0],   [58.3, 69, 1.6, -12]
    ];
    finaleNotes.forEach(function (fn) {
      notes.push({
        t: fn[0], midi: fn[1], dur: fn[2], units: 2, step: fn[2] / 2,
        vel: 0.5 + rng() * 0.06, cents: fn[3],
        kind: fn[3] ? "pitch" : "clean", phase: "finale"
      });
    });
    // Breaths in the gaps: 51.55, 53.65, 55.9, 57.95 -- occasional
    // air while the kid gathers courage for the next long note.
    [51.55, 53.65, 55.9, 57.95].forEach(function (bt) {
      breaths.push({ t: bt, dur: 0.32 + rng() * 0.12, vel: 0.6 + rng() * 0.2 });
    });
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
    MIN_STEP: MIN_STEP, FINALE_START: FINALE_START, RUSH: RUSH,
    EXAGGERATED: EXAGGERATED, CUE_OVERBLOW_RATE: CUE_OVERBLOW_RATE,
    defaultExpressionCues: defaultExpressionCues,
    tempoAt: tempoAt, phaseAt: phaseAt, schedule: schedule, sting: sting
  };
});
