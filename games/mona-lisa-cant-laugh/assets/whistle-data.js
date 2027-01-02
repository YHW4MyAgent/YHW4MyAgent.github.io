// Real referee-whistle recording, cropped to a 0.18s blow and
// embedded as base64 MP3 (same pattern as mona-image.js; the
// GitHub connector cannot push binary assets).
// Source: "Short Referee Whistle Blow" by Versilian Studios,
// DailySounds https://dailysounds.org/sounds/32417
// License: CC0 1.0 / public domain (no attribution required;
// credited here anyway). Cropped 0.02-0.20s, mono, peak-normalized.
window.WHISTLE_DATA =
  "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";
