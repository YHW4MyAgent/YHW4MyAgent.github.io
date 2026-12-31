// Tenor "la la la" voice for 《蒙娜麗莎不能笑》 v0.9.0 (trial).
//
// Yi-hen's idea: swap the school-kid recorder for a tenor singing
// Für Elise on "la", with human mistakes -- voice cracks into
// falsetto, sliding out of tune, laughing until he chokes in the
// chaos segment, stuttering "la-la-la" at the end. Formant
// synthesis: sawtooth source through parallel bandpass resonances
// for the vowel /a/, a quick formant/amplitude dip at each onset
// for the "l" tongue tap, delayed natural vibrato. Theme is sung
// an octave down into tenor range. No loud breath noise.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TenorVoice = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PROFILE = {
    transpose: -12,               // theme into tenor range
    attackSec: 0.045,
    releaseSec: 0.07,
    sustainLevel: 1,
    laDipSec: 0.055,              // "l" tongue-tap onset
    laDipDepth: 0.55,
    vibratoHz: 5.4,
    vibratoCents: 26,
    vibratoDelaySec: 0.16,
    // Male /a/ formants [Hz, Q, gain]
    formants: [[730, 6, 1.0], [1090, 9, 0.55], [2440, 12, 0.22], [3400, 14, 0.08]],
    falsettoCents: 720,           // crack flips up, then drops back
    laughPulses: [3, 5]           // "ha-ha-ha" burst count range
  };

  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function smoothstep(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function midiFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  // Sung envelope: quick "la" onset (dip then open), flat sustain,
  // soft release. Not a struck decay.
  function envelopeAt(t, dur) {
    if (t <= 0 || t >= dur) return 0;
    var attack = Math.min(PROFILE.attackSec, dur * 0.3);
    var release = Math.min(PROFILE.releaseSec, dur * 0.3);
    var env;
    if (t < attack) env = smoothstep(t / attack);
    else if (t < dur - release) env = PROFILE.sustainLevel;
    else env = PROFILE.sustainLevel * (1 - smoothstep((t - (dur - release)) / release));
    // Tongue tap: brief dip right at the start of the vowel.
    var dip = Math.min(PROFILE.laDipSec, dur * 0.35);
    if (t < dip) env *= 1 - PROFILE.laDipDepth * Math.sin(Math.PI * t / dip);
    return env;
  }

  // Laugh burst pulse train: n "ha" pulses, each a fast attack
  // decaying to the next, pitch stepping down (handled in render).
  function laughPulses(dur, rng) {
    rng = rng || Math.random;
    var lo = PROFILE.laughPulses[0], hi = PROFILE.laughPulses[1];
    var n = lo + Math.floor(rng() * (hi - lo + 1));
    var pulses = [];
    var span = Math.max(0.24, dur);
    for (var i = 0; i < n; i++)
      pulses.push({ at: span * i / n, len: span / n * 0.92, drop: i * 140 });
    return pulses;
  }

  function curve(dur, velocity, fn) {
    var points = 96, values = new Float32Array(points);
    for (var i = 0; i < points; i++)
      values[i] = velocity * fn(dur * i / (points - 1), dur);
    values[0] = 0; values[points - 1] = 0;
    return values;
  }

  function renderNote(ctx, destination, ev, startAt, rng) {
    rng = rng || Math.random;
    var t = startAt + ev.t;
    var dur = Math.max(0.09, ev.dur + 0.03);
    var nodes = [];
    var midi = ev.midi + PROFILE.transpose;
    var f0 = midiFreq(midi);

    var g = ctx.createGain();
    g.connect(destination);

    // Voice source -> formant bank -> gain.
    var src = ctx.createOscillator();
    src.type = "sawtooth";
    src.frequency.value = f0;
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 4200; lp.Q.value = 0.4;
    src.connect(lp);
    PROFILE.formants.forEach(function (f) {
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = f[0]; bp.Q.value = f[1];
      var fg = ctx.createGain(); fg.gain.value = f[2] * 0.5;
      lp.connect(bp); bp.connect(fg); fg.connect(g);
    });
    // A little direct body so it is not all resonance.
    var body = ctx.createGain(); body.gain.value = 0.10;
    lp.connect(body); body.connect(g);

    // Vibrato, delayed like a real singer settling in.
    var vib = ctx.createOscillator();
    var vibDepth = ctx.createGain();
    vib.frequency.value = PROFILE.vibratoHz + (rng() * 0.8 - 0.4);
    vibDepth.gain.setValueAtTime(0, t);
    vibDepth.gain.linearRampToValueAtTime(
      ev.kind === "laugh" ? PROFILE.vibratoCents * 2.2 : PROFILE.vibratoCents,
      t + Math.min(PROFILE.vibratoDelaySec + 0.15, dur));
    vib.connect(vibDepth); vibDepth.connect(src.detune);
    vib.start(t); vib.stop(t + dur + 0.4); nodes.push(vib);

    // Pitch behaviour per mistake kind.
    var cents = ev.cents || 0;
    if (ev.kind === "falsetto") {
      // Crack: flips up into falsetto mid-note, drops back.
      var crackAt = t + Math.min(0.09, dur * 0.3);
      src.detune.setValueAtTime(cents, t);
      src.detune.linearRampToValueAtTime(cents + PROFILE.falsettoCents, crackAt + 0.035);
      src.detune.setValueAtTime(cents + PROFILE.falsettoCents, t + dur * 0.72);
      src.detune.linearRampToValueAtTime(cents - 30, t + dur);
    } else if (ev.kind === "pitch") {
      // Slides in from off pitch, hunting for the note.
      var from = cents + (cents >= 0 ? 170 : -170);
      src.detune.setValueAtTime(from, t);
      src.detune.exponentialRampToValueAtTime(
        Math.max(1, Math.abs(cents)) * (cents >= 0 ? 1 : -1) || 1, t + Math.min(0.16, dur * 0.7));
      src.detune.linearRampToValueAtTime(cents * 0.85, t + dur);
    } else if (ev.kind === "laugh") {
      // Laughing through the note: pitch shakes and sags.
      src.detune.setValueAtTime(cents + 60, t);
      src.detune.linearRampToValueAtTime(cents - 160, t + dur);
    } else {
      src.detune.setValueAtTime(cents - 25, t);
      src.detune.linearRampToValueAtTime(cents * 0.9, t + Math.min(0.1, dur));
    }

    // Amplitude: laugh kind becomes a "ha-ha-ha" pulse train that
    // interrupts the melody; others sing the "la" envelope.
    var vel = Math.min(0.85, ev.vel) * 0.9;
    if (ev.kind === "laugh") {
      var pulses = laughPulses(dur, rng);
      g.gain.setValueAtTime(0, t);
      pulses.forEach(function (p) {
        var pt = t + p.at;
        g.gain.linearRampToValueAtTime(vel, pt + 0.018);
        g.gain.exponentialRampToValueAtTime(Math.max(0.02, vel * 0.12), pt + p.len);
      });
      g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
      dur += 0.08;
    } else {
      g.gain.setValueCurveAtTime(curve(dur, vel, envelopeAt), t, dur);
    }

    src.start(t);
    src.stop(t + dur + 0.1);
    nodes.push(src);
    return nodes;
  }

  return {
    PROFILE: PROFILE,
    envelopeAt: envelopeAt,
    laughPulses: laughPulses,
    midiFreq: midiFreq,
    renderNote: renderNote
  };
});
