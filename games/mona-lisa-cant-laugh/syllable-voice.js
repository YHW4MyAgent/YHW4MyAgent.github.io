// Human syllable voice for 《蒙娜麗莎不能笑》 v1.2.0.
//
// Yi-hen: whistle and voice strictly alternate eight-beat cycles;
// voice cycles chant one syllable （逼/叭/哈/呵/噗/啵） eight times,
// female (U3) / male random per cycle, light -> urgent. Clips are
// Muse TTS, trimmed and base64-embedded in assets/voice-data.js;
// this module decodes all twelve once and plays per beat with
// rising playback rate / velocity from music-logic.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SyllableVoice = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var KEYS = [];
  ["f", "m"].forEach(function (g) {
    ["bi", "ba", "ha", "he", "pu", "bo"].forEach(function (s) {
      KEYS.push(g + "-" + s);
    });
  });
  var PROFILE = { clipSec: 0.34, attackSec: 0.008, releaseSec: 0.03 };
  function keyFor(ev) { return ev.gender + "-" + ev.syllable; }
  function rateAt(intensity) {
    var x = Math.max(0, Math.min(1, intensity || 0));
    return 0.94 + x * 0.24; // light -> urgent, mirrors music-logic
  }

  var buffers = {}, decoding = false;
  function decode(ctx) {
    if (!ctx || decoding) return;
    var data = (typeof window !== "undefined") && window.VOICE_DATA;
    if (!data) return;
    decoding = true;
    KEYS.forEach(function (key) {
      if (buffers[key] || !data[key]) return;
      try {
        var bin = atob(data[key]);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        var p = ctx.decodeAudioData(bytes.buffer);
        if (p && p.then) p.then(function (buf) { buffers[key] = buf; },
          function () {});
      } catch (e) { /* missing clip: that beat stays silent */ }
    });
  }
  function ready() { return KEYS.every(function (k) { return !!buffers[k]; }); }

  function renderNote(ctx, destination, ev, startAt, rng) {
    rng = rng || Math.random;
    decode(ctx);
    var buffer = buffers[keyFor(ev)];
    if (!buffer) return []; // still decoding; first beats may skip
    var t = startAt + ev.t;
    var dur = Math.max(0.07, ev.dur);
    var out = ctx.createGain();
    out.gain.value = 0;
    var attack = Math.min(PROFILE.attackSec, dur * 0.2);
    var release = Math.min(PROFILE.releaseSec, dur * 0.3);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(ev.vel, t + attack);
    out.gain.setValueAtTime(ev.vel, Math.max(t + attack, t + dur - release));
    out.gain.linearRampToValueAtTime(0, t + dur);
    out.connect(destination);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = (ev.rate || rateAt(ev.intensity)) *
      (0.99 + rng() * 0.02);
    src.connect(out);
    src.start(t); src.stop(t + dur + 0.05);
    return [src];
  }

  return {
    KEYS: KEYS, PROFILE: PROFILE, keyFor: keyFor, rateAt: rateAt,
    decode: decode, ready: ready, renderNote: renderNote
  };
});
