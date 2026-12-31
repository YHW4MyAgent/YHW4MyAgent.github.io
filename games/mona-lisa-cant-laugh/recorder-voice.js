// Recorder voice for 《蒙娜麗莎不能笑》 v0.7.1.
//
// v0.7.1: Yi-hen asked for every breath/air sound removed, so this
// voice is a clean sustained recorder tone only -- no chiff, no
// continuous air noise, no breath phrases. It stays wind-like rather
// than struck via a slower attack, a flat sustained middle, a small
// pitch scoop, unsteady vibrato and a soft release. There is no
// exponential decay envelope. Overblow squeaks keep their sharp
// harmonic jump, just without the noise.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RecorderVoice = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PROFILE = {
    attackSec: 0.055,
    releaseSec: 0.075,
    sustainLevel: 1,
    amplitudeWobble: 0.025,
    pitchScoopCents: -20,
    vibratoCents: 5,
    partials: [[1, 1], [2, 0.075], [3, 0.012]],
    overblowPartials: [[1, 1], [2, 0.42], [3, 0.14], [4, 0.05]]
  };

  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function smoothstep(x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  }
  function envelopeTimes(dur) {
    var attack = Math.min(PROFILE.attackSec, dur * 0.35);
    var release = Math.min(PROFILE.releaseSec, dur * 0.35);
    return {
      attack: attack,
      releaseStart: Math.max(attack, dur - release),
      release: release
    };
  }

  // Normalised wind envelope. The middle is intentionally flat: this
  // is the main audible difference from a piano/string decay.
  function envelopeAt(t, dur) {
    if (t <= 0 || t >= dur) return 0;
    var e = envelopeTimes(dur);
    if (t < e.attack) return smoothstep(t / e.attack);
    if (t < e.releaseStart) return PROFILE.sustainLevel;
    return PROFILE.sustainLevel * (1 - smoothstep((t - e.releaseStart) / e.release));
  }


  function curve(dur, velocity, fn) {
    var points = 96;
    var values = new Float32Array(points);
    for (var i = 0; i < points; i++) {
      var t = dur * i / (points - 1);
      values[i] = velocity * fn(t, dur);
    }
    values[0] = 0;
    values[points - 1] = 0;
    return values;
  }

  function midiFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }


  function renderNote(ctx, destination, ev, startAt, rng) {
    rng = rng || Math.random;
    var t = startAt + ev.t;
    // A tiny legato overlap stops fast passages sounding like separate
    // struck keys; the next tongue attack still reads clearly.
    var dur = Math.max(0.08, ev.dur + 0.035);
    var vel = ev.vel;
    var f0 = midiFreq(ev.midi);
    var over = ev.kind === "overblow";
    var nodes = [];

    var g = ctx.createGain();
    g.gain.setValueCurveAtTime(curve(dur, vel, envelopeAt), t, dur);
    g.connect(destination);

    // Slow amplitude wobble, separate from pitch vibrato.
    var ampLfo = ctx.createOscillator();
    var ampDepth = ctx.createGain();
    var ampTrim = ctx.createGain();
    ampLfo.frequency.value = 4.4 + rng() * 1.1;
    ampDepth.gain.setValueAtTime(0, t);
    ampDepth.gain.linearRampToValueAtTime(PROFILE.amplitudeWobble, t + Math.min(0.28, dur));
    ampTrim.gain.value = 1;
    ampLfo.connect(ampDepth);
    ampDepth.connect(ampTrim.gain);
    ampTrim.connect(g);
    ampLfo.start(t);
    ampLfo.stop(t + dur + 0.05);
    nodes.push(ampLfo);

    // Pitch starts a little flat, settles toward the planned
    // tuning/mistake, then acquires a small unsteady
    // vibrato. Overblown notes jump sharp instead.
    var vib = ctx.createOscillator();
    var vibDepth = ctx.createGain();
    vib.frequency.value = 4.7 + rng() * 1.3;
    vibDepth.gain.setValueAtTime(0, t);
    vibDepth.gain.linearRampToValueAtTime(PROFILE.vibratoCents, t + Math.min(0.32, dur));
    vib.connect(vibDepth);
    vib.start(t);
    vib.stop(t + dur + 0.05);
    nodes.push(vib);

    var partials = over ? PROFILE.overblowPartials : PROFILE.partials;
    partials.forEach(function (partial) {
      var osc = ctx.createOscillator();
      var og = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f0 * partial[0];
      osc.detune.setValueAtTime(ev.cents + PROFILE.pitchScoopCents, t);
      if (over) {
        osc.detune.linearRampToValueAtTime(ev.cents + 90, t + Math.min(0.12, dur));
      } else {
        // Settle most of the way but keep the mistake audible:
        // v0.6.1 recovered to 58% and early pitch errors vanished.
        osc.detune.linearRampToValueAtTime(ev.cents * 0.92, t + Math.min(0.09, dur));
        osc.detune.linearRampToValueAtTime(ev.cents * 0.85, t + dur);
      }
      vibDepth.connect(osc.detune);
      og.gain.value = partial[1];
      osc.connect(og);
      og.connect(ampTrim);
      osc.start(t);
      osc.stop(t + dur + 0.05);
      nodes.push(osc);
    });
    return nodes;
  }

  return {
    PROFILE: PROFILE,
    envelopeAt: envelopeAt,
    midiFreq: midiFreq,
    renderNote: renderNote
  };
});
