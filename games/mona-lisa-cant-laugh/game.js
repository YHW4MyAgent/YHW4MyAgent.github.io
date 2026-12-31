"use strict";
/* 蒙娜麗莎不能笑 — 一分鐘挑戰 v0.10.0
   相機畫面只在本裝置運算，不上傳、不錄影、不存照片。 */
const $ = (id) => document.getElementById(id);
const canvas = $("stage"), ctx = canvas.getContext("2d");
const video = $("pip"), statusEl = $("status");
const smileFill = $("smileFill"), healthFill = $("healthFill"), timerEl = $("timer");
const overlay = $("overlay"), overlayTitle = $("overlayTitle"), overlayText = $("overlayText");
const W = canvas.width, H = canvas.height;

// Landmarks on the cropped painting (normalized), measured from the source image.
/* All landmarks are normalized coordinates relative to the cropped
   painting itself (0..1 on both axes). Every draw call maps them through
   the same W/H, and every drawImage source rect is computed from the
   image's natural size -- never from canvas pixels. (v0.1.0 bug: slice
   warp used canvas 800x929 as source coords for a 640x743 image, so the
   painting rendered at 743px tall while overlays used 929px.) */
const LM = {
  eyeL: { x: 0.402, y: 0.396 }, eyeR: { x: 0.613, y: 0.393 },
  browL: { x: 0.395, y: 0.360 }, browR: { x: 0.620, y: 0.352 },
  nose: { x: 0.495, y: 0.562 }, mouth: { x: 0.498, y: 0.618 },
  mouthL: { x: 0.428, y: 0.620 }, mouthR: { x: 0.572, y: 0.613 }
};
const qs = new URLSearchParams(location.search);
const DEBUG = qs.has("debug");
const img = new Image();
let imgReady = false;
img.onload = () => { imgReady = true; };
img.src = window.MONA_IMAGE_DATA;

const EXPRESSIONS = {
  serious:    { label: "一本正經", p: {} },
  brow:       { label: "挑眉", p: { browOne: 1, squint: 0.25 } },
  squint:     { label: "瞇眼盯人", p: { squint: 0.85, browFurrow: 0.6 } },
  asym:       { label: "大小眼", p: { asym: 1, browOne: 0.7 } },
  eyeroll:    { label: "翻白眼", p: { eyeRoll: 1, browRaise: 0.45, tilt: 0.03, grin: 0.35 } },
  kiss:       { label: "啾咪", p: { kiss: 1, pout: 0.85, cheek: 0.6, browOne: 0.5 } },
  sour:       { label: "酸梅臉", p: { sour: 1, squint: 0.8, noseScrunch: 1, pout: 0.75, browFurrow: 0.8, cheek: 0.3 } },
  surprised:  { label: "張嘴驚訝", p: { mouthOpen: 0.75, browRaise: 0.9, eyeWide: 0.8 } },
  pout:       { label: "嘟嘴", p: { pout: 1, browRaise: 0.4, cheek: 0.7 } },
  suppressed: { label: "憋笑", p: { suppress: 1, cheek: 0.9, squint: 0.6 } },
  zoom:       { label: "突然湊近", p: { zoom: 0.36, eyeWide: 0.7, browRaise: 0.5 } },
  scrunch:    { label: "臉部糾結", p: { browFurrow: 1, squint: 0.7, noseScrunch: 1, mouthOpen: 0.2 } },
  caught:     { label: "抓到你了", p: { squint: 0.9, grin: 1, cheek: 0.8 } },
  waiting:    { label: "歪頭等待", p: { tilt: 0.09, browRaise: 0.5 } },
  angry:      { label: "生氣皺臉", p: { anger: 1, browFurrow: 1, squint: 0.32, noseScrunch: 0.85 } },
  laugh:      { label: "誇張大笑", p: { laugh: 1, grin: 1, cheek: 1, squint: 0.65 } },
  sad:        { label: "哀傷哭喪", p: { sad: 1, pout: 0.3 } },
  fear:       { label: "驚嚇", p: { fear: 1, browRaise: 1, eyeWide: 1, mouthOpen: 0.7 } },
  /* Steady face (Yi-hen reference photo, final 3s): brows pressed low
     and crushed toward centre, eyes narrowed in a hard stare, lips
     pursed slightly asymmetric, cheeks hollowed, chin tucked. */
  steady:     { label: "穩臉收尾", p: { steady: 1, squint: 0.16, browFurrow: 0.7, anger: 0.28, pout: 0.38, noseScrunch: 0.3 } },
  /* Lose face (Yi-hen reference: smug background fish) -- half-lowered
     lids, pupils glancing down-sideways, wide upturned smirk, slight
     head tilt. Warped from the painting only, no cartoon lips. */
  smug:       { label: "得意臉", p: { smug: 1, cheek: 0.55, tilt: -0.045 } },
  /* "Mosaic" scrunched face (Yi-hen reference): eyes squeezed to slits,
     brows crushed to centre, nose wrinkled, cheeks puffed, lips pushed
     out and shifted to one side, chin tucked -- whole face bunched up. */
  mosaic:     { label: "馬賽克臉", p: { mosaic: 1, browFurrow: 1, noseScrunch: 1, pout: 1, cheek: 0.8, squint: 0.6 } }
};
const PARAM_KEYS = ["browOne","browRaise","browFurrow","squint","eyeWide","mouthOpen","pout","cheek","suppress","zoom","closeup","filterEyes","filterMouth","filterNose","filterSqueeze","filterStretch","filterSquash","noseScrunch","grin","tilt","anger","laugh","sad","fear","asym","eyeRoll","kiss","sour","steady","smug","mosaic"];

const state = {
  mode: "idle",            // idle | show | camera
  phase: "intro",          // intro | attack | calibrating | playing | paused | over
  expr: "serious", params: {}, target: {},
  gazeX: 0, gazeY: 0, gazeTX: 0, gazeTY: 0,
  proximity: 0, smile: 0, health: 100, elapsed: 0,
  baseline: 0, calibSamples: [], calibEnds: 0,
  caughtUntil: 0, showStartedAt: 0,
  faceSeenAt: 0, startedAt: 0, pausedAccum: 0, pauseStartedAt: 0, blinkAt: 2000, blinkUntil: 0,
  stream: null, landmarker: null, detecting: false, lastDetect: 0
};
PARAM_KEYS.forEach(k => { state.params[k] = 0; state.target[k] = 0; });

function setExpression(name) {
  if (state.expr === name && state.mode !== "idle") return;
  state.expr = name;
  const ex = EXPRESSIONS[name];
  PARAM_KEYS.forEach(k => { state.target[k] = ex.p[k] || 0; });
}
/* One-minute choreography from SmileLogic.timelineAt: serious stare ->
   basic joy/anger/sorrow/fear -> advanced faces, quickening -> steady
   face finale. A caught-you reaction may briefly interrupt. */
function driveTimeline(elapsed, now) {
  if (now < state.caughtUntil) return;
  const tl = SmileLogic.timelineAt(elapsed);
  setExpression(tl.expr);
  // Super close-up envelope + photo-filter warp are choreography, not
  // expression params: set them after setExpression (which resets
  // expression-owned params). Filter strength follows the envelope.
  state.target.closeup = tl.closeup || 0;
  for (const [name, key] of Object.entries(FILTER_KEYS))
    state.target[key] = tl.filter === name ? (tl.closeup || 0) : 0;
}
const FILTER_KEYS = {
  eyes: "filterEyes", mouth: "filterMouth", nose: "filterNose",
  squeeze: "filterSqueeze", stretch: "filterStretch", squash: "filterSquash"
};
function clearCloseup() {
  state.target.closeup = 0;
  Object.values(FILTER_KEYS).forEach(k => { state.target[k] = 0; });
}

/* ---------- drawing: continuous mesh warp of the painting ----------
   v0.1.1 moved feathered patches of the painting over itself; where a
   displaced patch overlapped the original, the feather blend showed a
   ghost copy of the feature (double eyelid / smeared lips) -- the
   "clipping" look Yi-hen reported. v0.2.0 instead deforms ONE
   triangulated mesh of the whole painting: every vertex is displaced by
   a sum of smooth gaussian influences from feature controls (brows,
   lids, nose, cheeks, mouth corners, jaw...), so skin always follows
   the feature it belongs to and there are no patch edges at all.
   Nothing cartoon is drawn on top; the only non-painting pixels are the
   No painted mouth-interior shadow: v0.3.0's translucent ellipse still
   read as a round black blob on her mouth (Yi-hen screenshot), so
   v0.4.0 removed it entirely -- the warp alone opens the mouth. */
const GRID_X = [0,.06,.12,.18,.23,.27,.30,.33,.355,.38,.402,.425,.45,.475,.498,.52,.545,.57,.595,.613,.64,.665,.69,.72,.76,.81,.87,.93,1];
const GRID_Y = [0,.05,.10,.15,.20,.24,.28,.31,.335,.355,.375,.393,.41,.43,.455,.485,.515,.545,.565,.585,.602,.618,.635,.655,.68,.71,.75,.80,.86,.92,1];
const baseCanvas = document.createElement("canvas");
baseCanvas.width = W; baseCanvas.height = H;
let baseReady = false;
function buildBase() {
  baseCanvas.getContext("2d").drawImage(img, 0, 0, W, H);
  baseReady = true;
}
if (imgReady) buildBase(); else img.addEventListener("load", buildBase);

/* Feature controls for one frame: [x, y, radiusPx, dxPx, dyPx]. */
function buildControls(p, blink, now) {
  const c = [];
  const add = (x, y, r, dx, dy) => { if (dx || dy) c.push([x, y, r, dx, dy]); };
  const coverBase = blink * 0.94 + p.squint * 0.42 + p.laugh * 0.48 + p.smug * 0.52 + p.steady * 0.04;
  for (const [eye, brow, side] of [[LM.eyeL, LM.browL, -1], [LM.eyeR, LM.browR, 1]]) {
    // Asymmetric eyes / wink: one lid squeezes shut, the other opens wide.
    const asymCover = side < 0 ? -0.38 * p.asym : 0.82 * p.asym + 0.95 * p.kiss;
    const cover = Math.max(0, Math.min(1, coverBase + asymCover - p.eyeRoll * 0.30 + p.mosaic * 0.55));
    const wide = p.eyeWide + (side < 0 ? p.asym * 0.9 : 0);
    // Gaze: whole eye area drifts a little, iris a little more. Eye-roll
    // drags the iris texture up so the white shows below it.
    add(eye.x, eye.y, 40, state.gazeX * 5 - p.smug * 3 + p.eyeRoll * 4, state.gazeY * 2.5 - p.eyeRoll * 7 + p.smug * 4);
    add(eye.x, eye.y, 17, state.gazeX * 6 - p.smug * 5 + p.eyeRoll * 7, state.gazeY * 3 - p.eyeRoll * 13 + p.smug * 8);
    // Blink / squint: upper lid skin travels down, lower lid rises --
    // the eye texture compresses shut instead of a patch sliding over it.
    add(eye.x, eye.y - 0.020, 34, 0, cover * 34 - wide * 9 - p.eyeRoll * 7);
    add(eye.x, eye.y + 0.006, 24, 0, cover * 13);
    add(eye.x, eye.y + 0.024, 30, 0, -cover * 9 + wide * 5);
    // Brows: raise, one-brow, furrow (inner ends down+in), sad (inner up).
    const raise = p.browRaise * 14 + (side < 0 ? p.browOne * 18 : -p.browOne * 3);
    add(brow.x, brow.y, 46, -side * (p.browFurrow * 5 + p.steady * 4), -raise + p.browFurrow * 6 + p.anger * 5 + p.smug * 5 + p.steady * 4);
    const innerX = eye.x - side * -0.052; // toward nose
    add(innerX, brow.y + 0.004, 30, -side * (p.browFurrow * 7 + p.anger * 4 + p.steady * 6),
        p.browFurrow * 14 + p.anger * 11 + p.steady * 7 - p.sad * 20 - p.fear * 6);
    add(brow.x + side * 0.055, brow.y, 30, 0, p.sad * 9 - p.browRaise * 8);
    // Cheeks rise for grin/laugh, pull in for anger/fear.
    const cheekX = side < 0 ? 0.365 : 0.640;
    add(cheekX, 0.522, 78, side * p.cheek * 4 + side * p.mosaic * 9 - side * (p.anger * 9 + p.fear * 5 + p.sour * 13 + p.steady * 11),
        -13 * p.cheek - 6 * p.laugh + 5 * p.anger + 7 * p.steady);
  }
  // Nose scrunch: bridge compresses, nostrils flare.
  add(LM.nose.x, 0.478, 42, 0, -9 * p.noseScrunch - 5 * p.anger);
  add(LM.nose.x - 0.038, LM.nose.y, 30, -6 * p.noseScrunch, -4 * p.noseScrunch);
  add(LM.nose.x + 0.038, LM.nose.y, 30,  6 * p.noseScrunch, -4 * p.noseScrunch);
  add(LM.nose.x, LM.nose.y, 34, 0, -6 * p.noseScrunch);
  // Forehead / chin pull toward centre when the whole face scrunches.
  add(0.5, 0.30, 110, 0, 7 * p.anger + 9 * p.sour);
  add(0.5, 0.72, 90, 0, -7 * p.anger + 5 * p.sad - 10 * p.sour - 9 * p.mosaic - 8 * p.steady);
  // Mouth. open drives the jaw; corners carry grin/laugh/sad/anger/pout.
  const open = Math.max(p.mouthOpen, p.laugh * 0.38);
    for (const [corner, side] of [[LM.mouthL, -1], [LM.mouthR, 1]]) {
    add(corner.x, corner.y, 44,
        side * (p.grin * 11 + p.laugh * 15 + p.smug * 18 + p.fear * 7) - side * (p.pout * 27 + p.sad * 4 + p.sour * 8) + p.mosaic * 9,
        -(p.grin * 11 + p.laugh * 19 + p.smug * 23) + p.sad * 23 + p.anger * 13 + p.pout * 4 + p.steady * (side < 0 ? 7 : 2));
    // Skin beside the mouth follows the corners (no isolated lip blob).
    add(corner.x + side * 0.055, corner.y - 0.012, 52,
        side * (p.grin * 6 + p.laugh * 8 + p.smug * 9) - side * p.pout * 13,
        -(p.grin * 6 + p.laugh * 10 + p.smug * 11) + p.sad * 8);
  }
  add(LM.mouth.x, 0.600, 40, p.mosaic * 11 + p.steady * 6, -9 * p.pout - 4 * open + 5 * p.suppress + 4 * p.anger);
  add(LM.mouth.x, 0.640, 42, p.mosaic * 11 + p.steady * 6, 12 * p.pout + 27 * open - 5 * p.suppress + 9 * p.sad + 5 * p.smug - 6 * p.mosaic);
  add(LM.mouth.x, 0.700, 70, 0, 36 * open - 4 * p.anger);
  add(0.420, 0.680, 56, 0, 19 * open);
  add(0.580, 0.680, 56, 0, 19 * open);
  /* Photo-app filter warps (v0.10.0 close-ups): magnifiers push mesh
     vertices away from (or toward) a centre, stretching the painting
     texture there -- big eyes/mouth/nose, features bunched to the
     centre, face stretched long or squashed wide. [x,y,radiusPx,sx,sy] */
  const mag = [];
  const magnify = (x, y, r, sx, sy) => { if (sx || sy) mag.push([x, y, r, sx, sy]); };
  magnify(LM.eyeL.x, LM.eyeL.y, 58, p.filterEyes * 0.55, p.filterEyes * 0.55);
  magnify(LM.eyeR.x, LM.eyeR.y, 58, p.filterEyes * 0.55, p.filterEyes * 0.55);
  magnify(LM.mouth.x, LM.mouth.y, 70, p.filterMouth * 0.95, p.filterMouth * 0.95);
  magnify(LM.nose.x, 0.535, 48, p.filterNose * 0.8, p.filterNose * 0.8);
  magnify(0.505, 0.505, 260, -p.filterSqueeze * 0.17, -p.filterSqueeze * 0.17);
  magnify(0.505, 0.505, 300, -p.filterStretch * 0.08, p.filterStretch * 0.33);
  magnify(0.505, 0.505, 300, p.filterSquash * 0.15, -p.filterSquash * 0.21);
  return { controls: c, open, mag };
}
function displace(x, y, controls, mag) {
  let dx = 0, dy = 0;
  const px = x * W, py = y * H;
  for (let i = 0; i < controls.length; i++) {
    const c = controls[i];
    const ddx = px - c[0] * W, ddy = py - c[1] * H;
    const r = c[2];
    const w = Math.exp(-(ddx * ddx + ddy * ddy) / (2 * r * r));
    if (w > 0.003) { dx += c[3] * w; dy += c[4] * w; }
  }
  if (mag) for (let i = 0; i < mag.length; i++) {
    const m = mag[i];
    const ddx = px - m[0] * W, ddy = py - m[1] * H;
    const r = m[2];
    const w = Math.exp(-(ddx * ddx + ddy * ddy) / (2 * r * r));
    if (w > 0.003) { dx += ddx * m[3] * w; dy += ddy * m[4] * w; }
  }
  return [px + dx, py + dy];
}
/* Affine-map one source triangle of the base painting onto its displaced
   destination triangle. Slightly expanded clip hides hairline seams. */
function tri(s0, s1, s2, d0, d1, d2) {
  const det = (s1[0] - s0[0]) * (s2[1] - s0[1]) - (s2[0] - s0[0]) * (s1[1] - s0[1]);
  if (!det) return;
  const a = ((d1[0] - d0[0]) * (s2[1] - s0[1]) - (d2[0] - d0[0]) * (s1[1] - s0[1])) / det;
  const b = ((d1[1] - d0[1]) * (s2[1] - s0[1]) - (d2[1] - d0[1]) * (s1[1] - s0[1])) / det;
  const c = ((d2[0] - d0[0]) * (s1[0] - s0[0]) - (d1[0] - d0[0]) * (s2[0] - s0[0])) / det;
  const d = ((d2[1] - d0[1]) * (s1[0] - s0[0]) - (d1[1] - d0[1]) * (s2[0] - s0[0])) / det;
  const e = d0[0] - a * s0[0] - c * s0[1];
  const f = d0[1] - b * s0[0] - d * s0[1];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(d0[0], d0[1]); ctx.lineTo(d1[0], d1[1]); ctx.lineTo(d2[0], d2[1]);
  ctx.closePath(); ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(baseCanvas, 0, 0);
  ctx.restore();
}
function drawWarped(p, blink, now) {
  const { controls, open, mag } = buildControls(p, blink, now);
  const nx = GRID_X.length, ny = GRID_Y.length;
  const dst = new Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++)
      dst[j * nx + i] = displace(GRID_X[i], GRID_Y[j], controls, mag);
  const src = (i, j) => [GRID_X[i] * W, GRID_Y[j] * H];
  // Base first; only triangles that actually moved are redrawn warped.
  // Displacement falls off smoothly to zero, so skipped triangles are
  // identity-mapped and the base underneath is already correct -- this
  // keeps per-frame triangle count low enough for phone Safari.
  ctx.drawImage(baseCanvas, 0, 0);
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;
      const moved = Math.max(
        Math.abs(dst[a][0] - GRID_X[i] * W), Math.abs(dst[a][1] - GRID_Y[j] * H),
        Math.abs(dst[b][0] - GRID_X[i + 1] * W), Math.abs(dst[b][1] - GRID_Y[j] * H),
        Math.abs(dst[cc][0] - GRID_X[i] * W), Math.abs(dst[cc][1] - GRID_Y[j + 1] * H),
        Math.abs(dst[d][0] - GRID_X[i + 1] * W), Math.abs(dst[d][1] - GRID_Y[j + 1] * H));
      if (moved < 0.6) continue;
      tri(src(i, j), src(i + 1, j), src(i, j + 1), dst[a], dst[b], dst[cc]);
      tri(src(i + 1, j), src(i + 1, j + 1), src(i, j + 1), dst[b], dst[d], dst[cc]);
    }
  }
}
let lastRender = performance.now(), perfFrames = 0, perfMs = 0;
function render(now) {
  requestAnimationFrame(render);
  const t0 = performance.now();
  const dt = Math.min(0.05, (now - lastRender) / 1000); lastRender = now;
  // Frame-rate independent easing toward expression targets + gaze.
  const ease = 1 - Math.exp(-dt * 7), gazeEase = 1 - Math.exp(-dt * 9);
  PARAM_KEYS.forEach(k => {
    // Close-up punches in fast and releases a touch slower; the
    // timeline envelope already smooths both ends.
    const rate = k === "zoom" ? 3.2
      : (k === "closeup" || k.startsWith("filter")) ? (state.target[k] > state.params[k] ? 11 : 6)
      : 7;
    const e = 1 - Math.exp(-dt * rate);
    state.params[k] += (state.target[k] - state.params[k]) * e;
  });
  const gazeDamp = 1 - state.params.steady * 0.75;
  state.gazeX += (state.gazeTX * gazeDamp - state.gazeX) * gazeEase;
  state.gazeY += (state.gazeTY * gazeDamp - state.gazeY) * gazeEase;
  const p = state.params;
  ctx.fillStyle = "#241b12"; ctx.fillRect(0, 0, W, H);
  if (!imgReady || !baseReady) { tick(now); return; }
  /* Super close-up (v0.10.0): scale ~2.3x around the eyes-to-mouth
     midpoint so her face fills the frame. It supersedes (rather than
     stacks with) the ordinary zoom expression. Smooth scaling keeps
     the limited-resolution painting readable. */
  const zoom = 1 + Math.max(p.zoom, p.closeup * 1.3) + state.proximity * 0.16;
  const focalX = W * (0.5 + p.closeup * 0.005);
  const focalY = H * (0.44 + p.closeup * 0.065);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.save();
  ctx.translate(focalX + state.gazeX * 7, focalY);
  ctx.rotate(p.tilt + state.gazeX * 0.018);
  ctx.scale(zoom, zoom);
  ctx.translate(-focalX, -focalY);
  // Blink: 230ms, fast close / slower open, never a hard pop.
  let blink = 0;
  if (now < state.blinkUntil) {
    const t = 1 - (state.blinkUntil - now) / 230;
    blink = t < 0.38 ? t / 0.38 : 1 - (t - 0.38) / 0.62;
    blink = blink * blink * (3 - 2 * blink);
  }
  if (now > state.blinkAt && !qs.has("blink")) {
    state.blinkUntil = now + 230;
    state.blinkAt = now + 2400 + Math.random() * 2800;
  }
  if (qs.has("blink")) blink = Math.min(1, Math.max(0, parseFloat(qs.get("blink")) || 0));
  drawWarped(p, blink, now);
  if (DEBUG) {
    ctx.strokeStyle = "#ff3860"; ctx.lineWidth = 2;
    Object.values(LM).forEach(pt => {
      ctx.beginPath();
      ctx.moveTo(pt.x * W - 12, pt.y * H); ctx.lineTo(pt.x * W + 12, pt.y * H);
      ctx.moveTo(pt.x * W, pt.y * H - 12); ctx.lineTo(pt.x * W, pt.y * H + 12);
      ctx.stroke();
    });
  }
  ctx.restore();
  if (qs.has("perf")) {
    perfMs += performance.now() - t0; perfFrames++; window.__perf = { frames: perfFrames, avgMs: perfMs / perfFrames };
    if (perfFrames === 180) statusEl.textContent = "render avg ms: " + (perfMs / perfFrames).toFixed(2);
  }
  tick(now);
}


/* ---------- Für Elise on a kid's recorder (v0.10.0) ----------
   Yi-hen: the synthesised piano sounded muffled (that was the stacked
   lowpass + generated reverb + octave doubling, not the camera or the
   network), so the whole minute is now one kid blowing a recorder --
   dry, clean, mostly fundamental, no breath/air sounds --
   playing the same Für Elise for a full continuous 60 seconds,
   tempo following the choreography, with restrained random mistakes
   (out of tune, timing wobbles, overblown squeaks)
   that multiply as the tempo runs away. Scheduling/mistake logic is
   pure and unit-tested in music-logic.js; this block only renders.
   No audio files, no on/off switch: pressing start (or entering the
   showcase) is the user gesture that unlocks AudioContext, playback
   auto-starts with the game, and the first touch retries if the
   browser still blocks it. */
const Music = (() => {
  let ctx = null, master = null, nodes = [], playing = false;
  let pendingStart = false, fallbackArmed = false;
  let plan = null, planIdx = 0, baseT = 0;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.55;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 8;
      comp.attack.value = 0.003; comp.release.value = 0.18;
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      const p = ctx.resume();
      if (p && p.catch) p.catch(() => {});
    }
    return true;
  }
  function armFallback() {
    if (fallbackArmed) return;
    fallbackArmed = true;
    const retry = () => {
      fallbackArmed = false;
      ensure();
      if (pendingStart && ctx && ctx.state === "running") start();
      else if (pendingStart) armFallback();
    };
    window.addEventListener("pointerdown", retry, { once: true });
    window.addEventListener("touchend", retry, { once: true });
  }
  /* v0.10.0: back to recorder (Yi-hen on the v0.9.0 tenor trial:
     "不像 還是直笛好了"). Tenor logic kept, switchable via
     MUSIC_VOICE = "tenor", but recorder is the shipped voice. */
  const MUSIC_VOICE = "recorder";
  function note(ev, T) {
    const V = MUSIC_VOICE === "tenor" ? TenorVoice : RecorderVoice;
    nodes.push(...V.renderNote(ctx, master, ev, T, Math.random));
  }
  function stop() {
    nodes.forEach(n => { try { n.stop(); } catch (e) {} });
    nodes = []; playing = false; pendingStart = false; plan = null; planIdx = 0;
  }
  /* v0.8.0: schedule ahead against GAME elapsed, not all upfront on
     AudioContext time. v0.7.1 scheduled the whole minute at once
     while the game clock advanced by capped frame dt, so at low
     frame rates (camera + detection) the music finished ~12s before
     the game did. Now the game clock is wall-clock and notes are
     rendered ~2.5s ahead of elapsed; pause suspends the context. */
  function start() {
    if (!ensure()) return;
    if (ctx.state !== "running") { pendingStart = true; armFallback(); return; }
    stop(); playing = true;
    const cues = [];
    let prevExpr = "";
    for (let ct = 0; ct < 57; ct += 0.05) {
      const expr = SmileLogic.timelineAt(ct).expr;
      if (expr !== prevExpr) { cues.push({ t: Math.round(ct * 100) / 100, expr }); prevExpr = expr; }
    }
    plan = MusicLogic.schedule(Math.random, cues, { voice: MUSIC_VOICE }).notes
      .slice().sort((a, b) => a.t - b.t);
    planIdx = 0;
    baseT = ctx.currentTime + 0.08;
    scheduleAhead(0);
  }
  function scheduleAhead(elapsed) {
    if (!playing || !plan || !ctx) return;
    while (planIdx < plan.length && plan[planIdx].t <= elapsed + 2.5) {
      note(plan[planIdx], baseT);
      planIdx++;
    }
  }
  function sting(kind) {
    if (!ensure()) return;
    if (ctx.state !== "running") { armFallback(); return; }
    stop();
    const T = ctx.currentTime + 0.05;
    MusicLogic.sting(kind, Math.random, { voice: MUSIC_VOICE }).forEach(ev => note(ev, T));
  }
  return {
    unlock: ensure, start, stop, sting, scheduleAhead,
    get playing() { return playing; },
    suspend() { if (ctx && playing) ctx.suspend(); },
    resume() { if (ctx && playing) ctx.resume(); }
  };
})();

/* ---------- game flow ---------- */
let lastTick = performance.now();
function tick(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000); lastTick = now;
  if (state.mode === "show") {
    if (state.fixedExpr) return;
    const t = ((now - state.showStartedAt) / 1000) % SmileLogic.GAME_SECONDS;
    if (state.showT != null && t < state.showT) Music.start(); // loop restart
    state.showT = t;
    Music.scheduleAhead(t);
    driveTimeline(t, now);
    timerEl.textContent = "剩 " + Math.ceil(SmileLogic.GAME_SECONDS - t) + " 秒";
    return;
  }
  if (state.mode !== "camera") return;
  if (state.phase === "calibrating") {
    const left = Math.max(0, (state.calibEnds - now) / 1000);
    statusEl.textContent = `校準中：請面無表情看著鏡頭… ${left.toFixed(1)} 秒`;
    if (now >= state.calibEnds) {
      state.baseline = Math.min(0.35, SmileLogic.median(state.calibSamples));
      state.phase = "playing"; state.startedAt = now; state.elapsed = 0;
      state.pausedAccum = 0; state.pauseStartedAt = 0;
      state.health = 100; state.expr = "";
      statusEl.textContent = "一分鐘挑戰開始，撐住不要笑！";
      Music.start();
    }
    return;
  }
  if (state.phase !== "playing" && state.phase !== "paused") return;
  const faceFresh = now - state.faceSeenAt < 900;
  if (!faceFresh && state.phase === "playing") {
    state.phase = "paused"; state.pauseStartedAt = now;
    setExpression("waiting"); Music.suspend();
    statusEl.textContent = "偵測不到臉，遊戲暫停——回來面對蒙娜麗莎。";
  } else if (faceFresh && state.phase === "paused") {
    state.phase = "playing"; state.expr = "";
    state.pausedAccum += now - state.pauseStartedAt;
    Music.resume();
    statusEl.textContent = "回來了。繼續撐住！";
  }
  if (state.phase !== "playing") return;
  /* Wall-clock elapsed (v0.8.0): frame-dt accumulation lagged real
     time below 10fps, desyncing game end from the music. */
  state.elapsed = (now - state.startedAt - state.pausedAccum) / 1000;
  Music.scheduleAhead(state.elapsed);
  const remain = Math.max(0, SmileLogic.GAME_SECONDS - state.elapsed);
  timerEl.textContent = "剩 " + Math.ceil(remain) + " 秒";
  if (state.elapsed >= SmileLogic.GAME_SECONDS) { gameWin(); return; }
  if (state.smile > SmileLogic.THRESHOLD && now > state.caughtUntil) {
    state.caughtUntil = now + 1200; setExpression("caught"); state.target.closeup = 0;
  } else {
    driveTimeline(state.elapsed, now);
  }
  state.health -= SmileLogic.drainPerSecond(state.smile) * dt;
  healthFill.style.width = Math.max(0, state.health) + "%";
  if (state.health <= 0) gameOver();
}
function gameOver() {
  state.phase = "over";
  setExpression("smug"); clearCloseup(); // settle on the smug face behind the result overlay
  state.gazeTX = -0.35; state.gazeTY = 0.7; Music.sting("lose");
  overlayTitle.textContent = "你笑了！";
  overlayText.textContent = `你撐了 ${state.elapsed.toFixed(1)} 秒。蒙娜麗莎表示：下次再來。`;
  $("startBtn").textContent = "再挑戰一次";
  overlay.classList.remove("hidden");
}
function gameWin() {
  state.phase = "over";
  setExpression("steady"); clearCloseup(); Music.sting("win");
  overlayTitle.textContent = "撐滿一分鐘！";
  overlayText.textContent = "你贏了。五百年來第一次有人面對她的顏藝全身而退。";
  $("startBtn").textContent = "再挑戰一次";
  overlay.classList.remove("hidden");
}
function updateSmileUI() {
  smileFill.style.width = Math.round(state.smile * 100) + "%";
  smileFill.classList.toggle("danger", state.smile > SmileLogic.THRESHOLD);
}

/* ---------- camera + MediaPipe ---------- */
async function loadLandmarker() {
  if (state.landmarker) return state.landmarker;
  const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3");
  const fileset = await vision.FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm");
  state.landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true
  });
  return state.landmarker;
}
function onDetection(result, now) {
  const marks = result.faceLandmarks && result.faceLandmarks[0];
  if (!marks) { state.smile = SmileLogic.smooth(state.smile, 0, 0.2); updateSmileUI(); return; }
  state.faceSeenAt = now;
  const nose = marks[1];
  // Raw camera x is unmirrored; the pip is mirrored, so gaze follows the
  // face position as the player sees it in the pip (player moves to their
  // left -> pip face moves left -> her pupils move to viewer's left).
  state.gazeTX = Math.max(-1, Math.min(1, (0.5 - nose.x) * 2.4));
  state.gazeTY = Math.max(-1, Math.min(1, (nose.y - 0.45) * 2.2));
  const eyeDist = Math.abs(marks[263].x - marks[33].x);
  state.proximity = Math.max(0, Math.min(1, (eyeDist - 0.16) / 0.22));
  const cats = result.faceBlendshapes && result.faceBlendshapes[0]
    ? result.faceBlendshapes[0].categories : [];
  if (state.phase === "calibrating") state.calibSamples.push(SmileLogic.rawSmile(cats));
  const score = SmileLogic.calibratedScore(cats, state.baseline);
  state.smile = SmileLogic.smooth(state.smile, score, score > state.smile ? 0.55 : 0.25);
  updateSmileUI();
}
function detectLoop(now) {
  if (state.mode !== "camera" || !state.landmarker) return;
  requestAnimationFrame(detectLoop);
  if (now - state.lastDetect < 55 || video.readyState < 2) return; // ~18fps
  state.lastDetect = now;
  try { onDetection(state.landmarker.detectForVideo(video, now), now); }
  catch (e) { /* transient frame errors are ignored */ }
}
async function startCamera() {
  overlay.classList.add("hidden");
  statusEl.textContent = "正在開啟相機與載入偵測模型…";
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
      throw new Error("這個瀏覽器不支援相機，請用 Safari 或 Chrome 開啟。");
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false
    });
    video.srcObject = state.stream;
    await video.play();
    document.querySelector(".pipWrap").classList.add("live");
    await loadLandmarker();
  } catch (err) {
    showError(err);
    return;
  }
  state.mode = "camera"; state.phase = "calibrating";
  state.calibSamples = []; state.calibEnds = performance.now() + 3000;
  state.faceSeenAt = performance.now(); state.smile = 0; state.health = 100;
  healthFill.style.width = "100%"; timerEl.textContent = "剩 60 秒";
  state.expr = ""; setExpression("serious");
  requestAnimationFrame(detectLoop);
}
function showError(err) {
  const name = err && err.name;
  let msg = "啟動失敗，請再試一次。";
  if (name === "NotAllowedError") msg = "相機權限被拒絕了。請到瀏覽器設定允許相機，再按一次開始。";
  else if (name === "NotFoundError") msg = "找不到相機裝置，可以先看「不開相機表情秀」。";
  else if (err && err.message) msg = err.message;
  overlayTitle.textContent = "沒辦法開始";
  overlayText.textContent = msg;
  $("startBtn").textContent = "重新嘗試";
  overlay.classList.remove("hidden");
  statusEl.textContent = msg;
}
function startShow() {
  overlay.classList.add("hidden");
  $("pipHint").textContent = "表情秀模式";
  state.mode = "show"; state.phase = "intro";
  state.showStartedAt = performance.now(); state.showT = 0; state.expr = "";
  setExpression("serious");
  statusEl.textContent = "表情秀模式：一分鐘編排循環，移動滑鼠或手指她的眼睛會跟著你。";
}
$("startBtn").addEventListener("click", () => { Music.unlock(); startCamera(); });
$("showBtn").addEventListener("click", () => { Music.unlock(); startShow(); Music.start(); });
window.addEventListener("pointermove", (e) => {
  if (state.mode === "camera") return;
  state.gazeTX = (e.clientX / window.innerWidth - 0.5) * 2;
  state.gazeTY = (e.clientY / window.innerHeight - 0.5) * 2;
});
setExpression("serious");
requestAnimationFrame(render);
/* Screenshot/debug hooks: ?show=1&expr=sour opens the showcase on a
   fixed expression; ?debug=1 draws landmark crosses. */
if (qs.has("show")) {
  startShow();
  const fixed = qs.get("expr");
  if (fixed && EXPRESSIONS[fixed]) {
    state.fixedExpr = fixed; setExpression(fixed);
    state.blinkAt = performance.now() + 1e9;
    const mix = qs.has("mix") ? Math.min(1, Math.max(0, parseFloat(qs.get("mix")) || 0)) : 1;
    PARAM_KEYS.forEach(k => { state.params[k] = state.target[k] * mix; });
    if (qs.has("closeup")) {
      const c = Math.min(1, Math.max(0, parseFloat(qs.get("closeup")) || 0));
      state.target.closeup = c; state.params.closeup = c;
    }
    const filterKey = FILTER_KEYS[qs.get("filter")];
    if (filterKey) { state.target[filterKey] = 1; state.params[filterKey] = 1; }
  }
}
