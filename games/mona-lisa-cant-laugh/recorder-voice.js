// Recorder voice for 《蒙娜麗莎不能笑》 v0.7.0.
//
// Yi-hen confirmed the v0.6.0 recorder did load, but its breath/chiff
// was far too prominent. Cache-busting still prevents mixed old/new
// scripts; this voice keeps air barely audible under a clean tone.
// This voice is deliberately wind-like rather than struck: a slower
// breath attack, a flat sustained middle, continuous air noise, a
// small pitch scoop, unsteady vibrato and a release that sounds like
// the player stopping the air. There is no exponential decay envelope.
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
    breathSustain: 0.012,
    breathAttack: 0.045,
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

  // Air is present for the whole note, with a stronger chiff while
  // the tongue releases the attack.
  function breathEnvelopeAt(t, dur, overblow) {
    if (t <= 0 || t >= dur) return 0;
    var sustain = PROFILE.breathSustain * (overblow ? 1.6 : 1);
    var attack = PROFILE.breathAttack * (overblow ? 1.5 : 1);
    var chiff = Math.max(0, 1 - t / 0.055);
    return envelopeAt(t, dur) * (sustain + (attack - sustain) * chiff * chiff);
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

  function renderBreath(ctx, destination, noiseBuffer, t, dur, velocity, freq) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq || 2100;
    bp.Q.value = 0.65;
    var g = ctx.createGain();
    // A phrase breath rises and falls like inhaled air; it is not a
    // pitched note and does not use the note envelope.
    g.gain.setValueCurveAtTime(curve(dur, velocity, function (x, d) {
      return Math.sin(Math.PI * clamp(x / d, 0, 1));
    }), t, dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(destination);
    src.start(t);
    src.stop(t + dur + 0.03);
    return [src];
  }

  function renderNote(ctx, destination, noiseBuffer, ev, startAt, rng) {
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

    // Slow breath-pressure wobble, separate from pitch vibrato.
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

    // Pitch starts a little flat as air pressure builds, settles to
    // the planned tuning/mistake, then acquires a small unsteady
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

    // Continuous air through the whole sustained note. This is the
    // other major cue that the sound is blown, not struck.
    var air = ctx.createBufferSource();
    air.buffer = noiseBuffer;
    air.loop = true;
    var airFilter = ctx.createBiquadFilter();
    airFilter.type = "bandpass";
    airFilter.frequency.value = clamp(f0 * 3.1, 1600, over ? 4200 : 3400);
    airFilter.Q.value = 0.55;
    var airGain = ctx.createGain();
    airGain.gain.setValueCurveAtTime(curve(dur, vel, function (x, d) {
      return breathEnvelopeAt(x, d, over);
    }), t, dur);
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(destination);
    air.start(t);
    air.stop(t + dur + 0.05);
    nodes.push(air);

    return nodes;
  }

  return {
    PROFILE: PROFILE,
    envelopeAt: envelopeAt,
    breathEnvelopeAt: breathEnvelopeAt,
    midiFreq: midiFreq,
    renderBreath: renderBreath,
    renderNote: renderNote
  };
});
