// Referee-whistle voice for 《蒙娜麗莎不能笑》 v1.1.0.
//
// Yi-hen rejected the first whistle sample as unlike a real
// whistle (a plain sine + vibrato reads electronic). A pea
// referee whistle is not a steady tone: the rolling pea chops the
// airstream, producing a fast ~30-40Hz amplitude trill, and most
// sports whistles sound two close pitches at once (dual chamber),
// plus broadband breath noise around the tone. This voice models
// exactly that:
//   - two detuned fundamentals (~2.35kHz and ~2.95kHz at full
//     pressure; pitch rises slightly as you blow harder)
//   - pea trill: deep amplitude modulation, rate rising with
//     pressure, slightly irregular
//   - band-passed breath noise mixed under the tone
//   - attack chirp (pitch scoops up as the pea starts rolling)
//   - overblow （破音）: pitch jumps and wobbles, trill turns
//     ragged, noise and mild distortion take over
// Pure profile/envelope helpers are exported for Node tests.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WhistleVoice = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PROFILE = {
    baseFreq: 2350,          // lower chamber at gentle pressure
    chamberRatio: 1.255,     // upper chamber (~2950Hz)
    pressureRise: 0.10,      // +10% pitch blown hard
    trillRate: [26, 42],     // pea trill Hz, light -> hard
    trillDepth: 0.55,        // deep AM is the whistle signature
    noiseMix: [0.10, 0.30],  // breath noise share, light -> hard
    attackSec: 0.018,
    releaseSec: 0.045
  };

  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function lerp(a, b, x) { return a + (b - a) * x; }
  function smoothstep(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  function freqAt(intensity) {
    return PROFILE.baseFreq * (1 + PROFILE.pressureRise * clamp(intensity, 0, 1));
  }
  function trillRateAt(intensity) {
    return lerp(PROFILE.trillRate[0], PROFILE.trillRate[1], clamp(intensity, 0, 1));
  }
  function envelopeAt(t, dur) {
    if (t <= 0 || t >= dur) return 0;
    var attack = Math.min(PROFILE.attackSec, dur * 0.3);
    var release = Math.min(PROFILE.releaseSec, dur * 0.35);
    if (t < attack) return smoothstep(t / attack);
    if (t > dur - release) return 1 - smoothstep((t - (dur - release)) / release);
    return 1;
  }

  var noiseBuffer = null;
  function getNoise(ctx) {
    if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
    var len = ctx.sampleRate;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  function renderNote(ctx, destination, ev, startAt, rng) {
    rng = rng || Math.random;
    var t = startAt + ev.t;
    var dur = Math.max(0.09, ev.dur);
    var intensity = clamp(ev.intensity == null ? 0.5 : ev.intensity, 0, 1);
    var over = ev.kind === "overblow";
    var nodes = [];

    var out = ctx.createGain();
    out.gain.value = 0;
    // Envelope via automation points (attack/sustain/release).
    var attack = Math.min(PROFILE.attackSec, dur * 0.3);
    var release = Math.min(PROFILE.releaseSec, dur * 0.35);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(ev.vel, t + attack);
    out.gain.setValueAtTime(ev.vel, Math.max(t + attack, t + dur - release));
    out.gain.linearRampToValueAtTime(0, t + dur);
    var sink = out;
    if (over && ctx.createWaveShaper) {
      var shaper = ctx.createWaveShaper();
      var curve = new Float32Array(128);
      for (var i = 0; i < 128; i++) {
        var x = i / 63.5 - 1;
        curve[i] = Math.tanh(2.2 * x);
      }
      shaper.curve = curve;
      out.connect(shaper); shaper.connect(destination);
    } else {
      out.connect(destination);
    }

    // Pea trill: LFO -> depth gain -> trill gain.gain (AM).
    var trillGain = ctx.createGain();
    trillGain.gain.value = 1 - PROFILE.trillDepth / 2;
    trillGain.connect(sink);
    var lfo = ctx.createOscillator();
    lfo.type = "sine";
    var rate = trillRateAt(intensity) * (over ? 1.25 : 1) * (0.94 + rng() * 0.12);
    lfo.frequency.setValueAtTime(rate * 0.7, t); // pea spins up
    lfo.frequency.linearRampToValueAtTime(rate, t + Math.min(0.09, dur * 0.4));
    if (over) lfo.frequency.linearRampToValueAtTime(rate * (0.75 + rng() * 0.5), t + dur);
    var lfoDepth = ctx.createGain();
    lfoDepth.gain.value = PROFILE.trillDepth / 2;
    lfo.connect(lfoDepth); lfoDepth.connect(trillGain.gain);
    lfo.start(t); lfo.stop(t + dur + 0.05);
    nodes.push(lfo);

    // Two chambers. Pitch scoops up at attack; overblow jumps and
    // wobbles instead of holding.
    var f0 = freqAt(intensity) * (0.985 + rng() * 0.03);
    [[1, 0.62], [PROFILE.chamberRatio, 0.38]].forEach(function (ch) {
      var osc = ctx.createOscillator();
      osc.type = "sine";
      var f = f0 * ch[0];
      osc.frequency.setValueAtTime(f * 0.92, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.05, dur * 0.3));
      if (over) {
        osc.frequency.linearRampToValueAtTime(f * (1.12 + rng() * 0.15), t + dur * 0.45);
        osc.frequency.linearRampToValueAtTime(f * (0.94 + rng() * 0.1), t + dur);
      } else {
        osc.frequency.linearRampToValueAtTime(f * (1 + intensity * 0.015), t + dur);
      }
      var g = ctx.createGain(); g.gain.value = ch[1];
      osc.connect(g); g.connect(trillGain);
      osc.start(t); osc.stop(t + dur + 0.05);
      nodes.push(osc);
    });

    // Breath noise, band-passed around the tone; share rises with
    // pressure and dominates when the whistle cracks.
    var noise = ctx.createBufferSource();
    noise.buffer = getNoise(ctx);
    noise.loop = true;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f0 * 1.1;
    bp.Q.value = over ? 1.1 : 2.2;
    var ng = ctx.createGain();
    ng.gain.value = lerp(PROFILE.noiseMix[0], PROFILE.noiseMix[1], intensity) *
      (over ? 2.1 : 1);
    noise.connect(bp); bp.connect(ng); ng.connect(trillGain);
    noise.start(t, rng() * 0.5); noise.stop(t + dur + 0.05);
    nodes.push(noise);
    return nodes;
  }

  return {
    PROFILE: PROFILE, freqAt: freqAt, trillRateAt: trillRateAt,
    envelopeAt: envelopeAt, renderNote: renderNote
  };
});
