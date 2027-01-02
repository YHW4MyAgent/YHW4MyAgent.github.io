// Real referee-whistle voice for 《蒙娜麗莎不能笑》 v1.1.1.
//
// Yi-hen rejected both synthesized whistles as unlike a real one,
// and picked the short-blow recording: "Short Referee Whistle
// Blow" by Versilian Studios, CC0, via DailySounds
// (https://dailysounds.org/sounds/32417). A 0.18s blow is cropped
// and embedded base64 in assets/whistle-data.js; this module
// decodes it once and plays it per beat:
//   - light blows: short, soft, slightly lower playback rate
//   - heavy blows: the steady middle of the recording loops to
//     sustain longer, louder, rate rises with pressure
//   - overblow （破音）: playback rate jumps and wobbles, waveshaper
//     distortion and band-passed breath noise take over -- the
//     recording cracking, not a synthesized tone
// Pure profile helpers are exported for Node tests.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WhistleVoice = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PROFILE = {
    clipSec: 0.18,           // cropped recording length
    loopStart: 0.03,         // steady-blow sustain loop inside clip
    loopEnd: 0.11,
    rateLight: 0.97,         // playback rate, gentle blow
    rateHeavy: 1.07,         // playback rate, blown hard
    noiseMix: [0.02, 0.16],  // added breath noise, light -> hard
    attackSec: 0.012,
    releaseSec: 0.035
  };

  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function lerp(a, b, x) { return a + (b - a) * x; }
  function rateAt(intensity) {
    return lerp(PROFILE.rateLight, PROFILE.rateHeavy, clamp(intensity, 0, 1));
  }
  function noiseAt(intensity, over) {
    return lerp(PROFILE.noiseMix[0], PROFILE.noiseMix[1], clamp(intensity, 0, 1)) *
      (over ? 2.4 : 1);
  }

  var buffer = null, decoding = false;
  function decode(ctx) {
    if (!ctx || buffer || decoding) return;
    var data = (typeof window !== "undefined") && window.WHISTLE_DATA;
    if (!data) return;
    decoding = true;
    try {
      var bin = atob(data);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var p = ctx.decodeAudioData(bytes.buffer);
      if (p && p.then) p.then(function (buf) { buffer = buf; decoding = false; },
        function () { decoding = false; });
    } catch (e) { decoding = false; }
  }
  function ready() { return !!buffer; }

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
    decode(ctx);
    if (!buffer) return []; // still decoding; first beats may skip
    var t = startAt + ev.t;
    var dur = Math.max(0.07, ev.dur);
    var intensity = clamp(ev.intensity == null ? 0.5 : ev.intensity, 0, 1);
    var over = ev.kind === "overblow";
    var nodes = [];

    var out = ctx.createGain();
    out.gain.value = 0;
    var attack = Math.min(PROFILE.attackSec, dur * 0.25);
    var release = Math.min(PROFILE.releaseSec, dur * 0.35);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(ev.vel, t + attack);
    out.gain.setValueAtTime(ev.vel, Math.max(t + attack, t + dur - release));
    out.gain.linearRampToValueAtTime(0, t + dur);
    if (over && ctx.createWaveShaper) {
      var shaper = ctx.createWaveShaper();
      var curve = new Float32Array(256);
      for (var i = 0; i < 256; i++) {
        var x = i / 127.5 - 1;
        curve[i] = Math.tanh(2.6 * x);
      }
      shaper.curve = curve;
      out.connect(shaper); shaper.connect(destination);
    } else {
      out.connect(destination);
    }

    // The recording itself. Sustain loop lets a 0.18s blow stretch
    // to heavy-beat lengths; rate rises with pressure and jumps /
    // wobbles when it cracks.
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = PROFILE.loopStart;
    src.loopEnd = PROFILE.loopEnd;
    var rate = rateAt(intensity) * (0.99 + rng() * 0.02);
    if (over) {
      src.playbackRate.setValueAtTime(rate * 1.1, t);
      src.playbackRate.linearRampToValueAtTime(rate * (1.16 + rng() * 0.14), t + dur * 0.45);
      src.playbackRate.linearRampToValueAtTime(rate * (0.93 + rng() * 0.08), t + dur);
    } else {
      src.playbackRate.setValueAtTime(rate, t);
      src.playbackRate.linearRampToValueAtTime(rate * (1 + intensity * 0.02), t + dur);
    }
    src.connect(out);
    src.start(t); src.stop(t + dur + 0.05);
    nodes.push(src);

    // Breath noise under the recording; dominates when cracking.
    var noise = ctx.createBufferSource();
    noise.buffer = getNoise(ctx);
    noise.loop = true;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = over ? 3200 : 2600;
    bp.Q.value = over ? 0.9 : 1.8;
    var ng = ctx.createGain();
    ng.gain.value = noiseAt(intensity, over);
    noise.connect(bp); bp.connect(ng); ng.connect(out);
    noise.start(t, rng() * 0.5); noise.stop(t + dur + 0.05);
    nodes.push(noise);
    return nodes;
  }

  return {
    PROFILE: PROFILE, rateAt: rateAt, noiseAt: noiseAt,
    decode: decode, ready: ready, renderNote: renderNote
  };
});
