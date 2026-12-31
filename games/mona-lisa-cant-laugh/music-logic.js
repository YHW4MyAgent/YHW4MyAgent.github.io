// Pure music scheduling logic for 《蒙娜麗莎不能笑》 v0.13.2, shared by
// the game page and Node unit tests.
// v0.13.0: expression-accent squeaks now shout 沐禧's 「蛤？！」
// (Yi-hen: 「直笛破音的頓點都用這個語音喊：『蛤』」). Cue notes
// carry ha=true plus per-hit haRate/haVel variation; random
// overblows mostly stay recorder squeaks with an occasional 蛤.
// v0.13.2: Yi-hen: 「蛤加在破音頓點結束 要在大聲一點 語氣傻眼」
// plus 「不用什麼啦 只要蛤就好」 -- the shout now lands AFTER the
// squeak note ends (haT = note end + a beat), louder, exasperated
// single 「蛤？！」 sample, narrower rate variation.
//
// Beethoven's Für Elise (public domain) for the full 60 seconds.
// v0.10.0: recorder is the shipped voice again (Yi-hen on the
// v0.9.0 tenor trial: "不像 還是直笛好了"). Tenor logic kept
// behind opts.voice="tenor" but no longer the default.
// Yi-hen's
// v0.8.0 four-segment arrangement:
//   0-15s  normal tempo, occasional squeaks, a little out of tune
//   15-30s nervous rushing, mistakes multiply
//   30-45s laughing too hard to play -- rhythm/pitch fall apart,
//          frequent squeaks, wrong/repeated notes, wild dynamics,
//          but still recognisably the same tune collapsing
//   45-60s slow, stuttering -- long notes, repeated attacks on the
//          same note, hesitations, notes cut off and restarted,
//          yet continuous to the 60s mark (stutter gaps stay short)
// The plan is built on an absolute time axis and always fills to
// >=60s regardless of random mistakes. (v0.7.1's plan also ended at
// 60s; the last-12s silence Yi-hen heard came from the game clock
// lagging real time at low frame rates while the music ran on
// AudioContext time -- game.js now uses a wall clock and schedules
// ahead against game elapsed.) rng is injectable for seeded tests.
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

  var GAME_SECONDS = 60;
  var MIN_STEP = 0.22; // fastest eighth a kid can actually blow
  var MAX_GAP = 0.12;  // longest allowed silent gap (stutter pause)
  var MAX_VEL = 0.85;

  /* Four 15-second segments. step = base eighth-note seconds. */
  var SEGMENTS = [
    { until: 15, name: "normal",  step: 0.36,  vel: 0.54, rate: 0.07,
      rush: 0.02, jitter: 0.015, hesitate: 0.05, cueRate: 0.22,
      kinds: [["pitch",0.55],["timing",0.30],["overblow",0.15]] },
    { until: 30, name: "nervous", step: 0.305, vel: 0.58, rate: 0.16,
      rush: 0.14, jitter: 0.05, hesitate: 0.35, cueRate: 0.32,
      kinds: [["pitch",0.48],["timing",0.37],["overblow",0.15]] },
    { until: 45, name: "chaos",   step: 0.27,  vel: 0.62, rate: 0.36,
      rush: 0.20, jitter: 0.10, hesitate: 0.20, cueRate: 0.45,
      kinds: [["pitch",0.32],["timing",0.22],["overblow",0.18],
              ["wrong",0.15],["repeat",0.13]] },
    { until: 60, name: "stutter", step: 0.74,  vel: 0.50, rate: 0.20,
      rush: 0, jitter: 0.06, hesitate: 0, cueRate: 0,
      kinds: [["pitch",0.7],["timing",0.3]] }
  ];
  var EXAGGERATED = ["mosaic","sour","zoom","scrunch","eyeroll","laugh","angry"];

  function segmentAt(sec) {
    for (var i = 0; i < SEGMENTS.length; i++)
      if (sec < SEGMENTS[i].until) return SEGMENTS[i];
    return SEGMENTS[SEGMENTS.length - 1];
  }
  function phaseAt(sec) { return segmentAt(sec).name; }
  function tempoAt(sec) {
    var s = segmentAt(sec);
    return [s.until, s.step, s.vel, s.rate];
  }

  /* Default cue points mirror smile-logic.js timelineAt. The game
     passes cues derived directly from SmileLogic. */
  function defaultExpressionCues() {
    var basic = ["laugh","angry","sad","fear","angry","laugh","fear","sad"];
    var slow = ["squint","asym","eyeroll","kiss","sour","mosaic","pout","suppressed"];
    var fast = ["zoom","scrunch","asym","mosaic","kiss","eyeroll","squint","sour","zoom","mosaic"];
    var cues = [], i = 0, t;
    for (t = 3; t < 23; t += 2.5, i++) cues.push({ t: t, expr: basic[i % basic.length] });
    for (t = 23, i = 0; t < 39; t += 2, i++) cues.push({ t: t, expr: slow[i % slow.length] });
    for (t = 39, i = 0; t < 57; t += 1.6, i++)
      cues.push({ t: Math.round(t * 10) / 10, expr: fast[i % fast.length] });
    return cues;
  }

  function pickKind(rng, kinds) {
    var pick = rng(), acc = 0;
    for (var k = 0; k < kinds.length; k++) {
      acc += kinds[k][1];
      if (pick < acc) return kinds[k][0];
    }
    return kinds[kinds.length - 1][0];
  }

  /* 「蛤」 hit: slight playback-rate and volume variation per
     shout so repeats never sound copy-pasted. haVel is the sample
     gain (before the master compressor). v0.13.2: louder than
     v0.13.0 (0.95-1.25 vs 0.55-0.80) and the rate range narrows
     (0.95-1.08) so the exasperated tone stays intact; the master
     compressor still caps peaks. haT (when to shout) is stamped
     after the continuity pass: squeak end + HA_GAP. */
  var HA_GAP = 0.04;
  function markHa(note, rng) {
    note.ha = true;
    note.haRate = 0.95 + rng() * 0.13;      // 0.95-1.08
    note.haVel = 0.95 + rng() * 0.3;        // 0.95-1.25
    return note;
  }

  /* Plan one whole minute on an absolute time axis. Returns { notes }
     where a note is { t, midi, dur, vel, cents, kind, phase }.
     kind: clean|pitch|timing|overblow(recorder)|falsetto/laugh(tenor)|wrong|repeat|stutter.
     Guarantees: first note at 0, last note ends >=60s, no silent
     gap over MAX_GAP, every 1s window has a note sounding. */
  function schedule(rng, expressionCues, opts) {
    rng = rng || Math.random;
    var voice = (opts && opts.voice) || "recorder";
    var notes = [];
    var t = 0, prevMidi = null, lastPitchT = -Infinity, lastLaughT = -Infinity;
    while (t < GAME_SECONDS) {
      for (var i = 0; i < THEME.length && t < GAME_SECONDS; i++) {
        var midi = THEME[i][0], units = THEME[i][1];
        var seg = segmentAt(t);
        var progress = i / THEME.length;
        var rushFactor = 1 - seg.rush * progress * progress;
        var jitterFactor = 1 + (rng() * 2 - 1) * seg.jitter;
        var stepEff = Math.max(MIN_STEP, seg.step * rushFactor * jitterFactor);
        var dur = units * stepEff;
        if (!midi) {
          // Rests played legato through: no silent hole.
          if (notes.length) notes[notes.length - 1].dur += dur * 0.95;
          t += dur;
          continue;
        }
        var vel = seg.vel * (0.92 + rng() * 0.16);
        if (seg.name === "chaos") vel *= 0.65 + rng() * 0.75; // wild dynamics
        var note = {
          t: t, midi: midi, dur: Math.max(0.07, dur * 1.02),
          units: units, step: stepEff,
          vel: Math.min(MAX_VEL, vel), cents: 0, kind: "clean",
          phase: seg.name
        };
        // Segment 1: keep pitch mistakes audible (guaranteed cadence).
        var forcePitch = t < 15 && t - lastPitchT > 4.5;
        if (forcePitch || rng() < seg.rate) {
          var kind = forcePitch ? "pitch" : pickKind(rng, seg.kinds);
          note.kind = kind;
          if (kind === "pitch") {
            var span = seg.name === "chaos" ? 110 : 90;
            note.cents = (rng() < 0.5 ? -1 : 1) * (40 + rng() * (span - 40));
            lastPitchT = t;
          } else if (kind === "timing") {
            if (t > 0) {
              var amt = seg.name === "chaos" ? 0.55 : 0.4;
              note.t = Math.max(0, t + (rng() < 0.5 ? -1 : 1) *
                stepEff * (0.15 + rng() * (amt - 0.15)));
            } else note.kind = "clean";
          } else if (kind === "overblow") {
            note.cents = 60 + rng() * 80;
            note.vel = Math.min(MAX_VEL, note.vel * (1.45 + rng() * 0.35));
            note.dur *= 0.8;
            // Random squeaks stay recorder, but one in five also
            // gets a startled 「蛤」 for surprise.
            if (voice === "recorder" && rng() < 0.2) markHa(note, rng);
          } else if (kind === "wrong") {
            var offs = [-2, -1, 1, 2, -4, 3];
            note.midi = midi + offs[Math.floor(rng() * offs.length)];
            note.cents = (rng() * 2 - 1) * 40;
          } else if (kind === "repeat") {
            if (prevMidi != null) note.midi = prevMidi;
            note.cents = (rng() * 2 - 1) * 50;
          }
        }
        if (voice === "tenor") {
          // Human version of the mistakes.
          if (note.kind === "overblow") note.kind = "falsetto";
          // Chaos: laughing until he chokes interrupts the melody.
          // Guaranteed cadence so every run gets laugh bursts.
          if (seg.name === "chaos" &&
              (t - lastLaughT > 7 || rng() < 0.045)) {
            note.kind = "laugh";
            note.cents = (rng() * 2 - 1) * 60;
            note.vel = Math.min(MAX_VEL, note.vel * 1.15);
            lastLaughT = t;
          }
        }
        notes.push(note);
        prevMidi = note.midi;

        /* Segment 4 stutter: the same note attacked again after a
           short cut-off, sometimes twice -- 口吃式重複起音, or a
           note blown halfway, stopped, and restarted. Gaps stay
           under MAX_GAP so it never reads as the music stopping. */
        if (seg.name === "stutter" && rng() < 0.42 && dur > 0.3) {
          var attacks = rng() < 0.3 ? 2 : 1;
          var firstDur = dur * (0.3 + rng() * 0.15);
          note.dur = firstDur;
          var cursor = t + firstDur;
          for (var a = 0; a < attacks; a++) {
            var gap = 0.05 + rng() * 0.06; // <=0.11 < MAX_GAP
            var remain = (t + dur) - (cursor + gap);
            if (remain < 0.12) break;
            var isLast = a === attacks - 1;
            var segDur = isLast ? remain : Math.min(remain * 0.45, 0.22);
            notes.push({
              t: cursor + gap, midi: note.midi,
              dur: segDur * 1.02, units: units, step: stepEff,
              vel: Math.min(MAX_VEL, note.vel * (0.8 + rng() * 0.35)),
              cents: note.cents + (rng() * 2 - 1) * 25,
              kind: "stutter", phase: "stutter"
            });
            cursor = cursor + gap + segDur;
          }
          // If the split left the tail short, stretch the last
          // attack to the slot end so coverage stays continuous.
          var tail = notes[notes.length - 1];
          if (tail.t + tail.dur < t + dur) tail.dur = t + dur - tail.t;
        }
        t += dur;
        // Phrase-end hesitation (segments 2-3): brief, and the
        // continuity pass below rings the previous note across it.
        if (i === THEME.length - 1 && t < 45 && rng() < seg.hesitate)
          t += seg.step * (0.15 + rng() * 0.3);
      }
    }

    /* Expression-cue squeaks (segments 1-3): exaggerated face change
       startles the kid into overblowing the nearest note. */
    var cues = expressionCues || defaultExpressionCues();
    var lastCueSqueak = -Infinity;
    cues.forEach(function (cue) {
      if (cue.t >= 45 || EXAGGERATED.indexOf(cue.expr) < 0) return;
      var seg = segmentAt(cue.t);
      var rate = seg.cueRate;
      if (cue.t - lastCueSqueak < 3) rate *= 0.35;
      if (rng() >= rate) return;
      var best = null, bestDist = Infinity;
      notes.forEach(function (note) {
        var dist = Math.abs(note.t - cue.t);
        if (dist <= seg.step && dist < bestDist && note.kind !== "stutter") {
          best = note; bestDist = dist;
        }
      });
      if (!best || best.kind === "overblow" || best.kind === "falsetto" ||
          best.kind === "laugh") return;
      // Punchline sync: exaggerated face = voice crack, and in the
      // chaos segment often a laugh burst, right on the switch.
      best.kind = voice === "tenor"
        ? (seg.name === "chaos" && rng() < 0.5 ? "laugh" : "falsetto")
        : "overblow";
      // v0.13.0: every accent-point squeak shouts 「蛤」.
      if (voice === "recorder") markHa(best, rng);
      best.cents = 60 + rng() * 80;
      best.vel = Math.min(MAX_VEL, best.vel * (1.35 + rng() * 0.3));
      best.dur *= 0.85;
      best.cueExpr = cue.expr;
      best.cueT = cue.t;
      lastCueSqueak = cue.t;
    });

    /* Continuity pass: fill any hole over MAX_GAP by ringing the
       previous note across it -- except deliberate stutter gaps
       (<=MAX_GAP), which are the joke and stay audible. Then force
       the final note to reach the 60s mark. */
    notes = notes.filter(function (n) { return n.t < GAME_SECONDS; });
    notes.sort(function (a, b) { return a.t - b.t; });
    var coveredUntil = 0, coverNote = null;
    notes.forEach(function (n) {
      var gap = n.t - coveredUntil;
      if (coverNote && gap > MAX_GAP)
        coverNote.dur += (n.t + 0.02) - coveredUntil;
      if (n.t + n.dur > coveredUntil) {
        coveredUntil = n.t + n.dur; coverNote = n;
      }
    });
    var last = notes[notes.length - 1];
    if (last.t + last.dur < GAME_SECONDS + 0.05)
      last.dur = GAME_SECONDS + 0.05 - last.t;
    /* v0.13.2: stamp haT after final durations are known -- the
       「蛤」 reacts after the squeak finishes, never stacked on it. */
    notes.forEach(function (n) {
      if (n.ha) n.haT = n.t + n.dur + HA_GAP;
    });
    return { notes: notes };
  }

  /* Lose/win stings in the same recorder voice. */
  function sting(kind, rng, opts) {
    rng = rng || Math.random;
    var voice = (opts && opts.voice) || "recorder";
    var seq = kind === "lose"
      ? [[76,0,.2],[75,.22,.2],[71,.44,.3],[69,.78,.55]]
      : [[69,0,.15],[71,.16,.15],[72,.32,.15],[76,.48,.22],[81,.72,.7]];
    return seq.map(function (n, i) {
      var note = { t: n[1], midi: n[0], dur: n[2], vel: 0.55, cents: 0, kind: "clean", phase: "sting" };
      if (kind === "lose") note.cents = -i * 22;
      else if (i === seq.length - 1 && rng() < 0.5) {
        note.kind = voice === "tenor" ? "falsetto" : "overblow";
        note.cents = 70; note.vel = Math.min(MAX_VEL, 0.8);
      }
      if (kind === "lose" && voice === "tenor" && i === seq.length - 1)
        note.kind = "falsetto"; // final note cracks as he gives up
      return note;
    });
  }

  return {
    THEME: THEME, SEGMENTS: SEGMENTS, MAX_VEL: MAX_VEL,
    MIN_STEP: MIN_STEP, MAX_GAP: MAX_GAP, GAME_SECONDS: GAME_SECONDS,
    EXAGGERATED: EXAGGERATED,
    defaultExpressionCues: defaultExpressionCues,
    segmentAt: segmentAt, tempoAt: tempoAt, phaseAt: phaseAt,
    HA_GAP: HA_GAP, markHa: markHa, schedule: schedule, sting: sting
  };
});
