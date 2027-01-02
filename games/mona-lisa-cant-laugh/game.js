"use strict";
/* 蒙娜麗莎不能笑 — 一分鐘挑戰 v0.11.0
   相機畫面只在本裝置運算，不上傳、不錄影、不存照片。 */
const $ = (id) => document.getElementById(id);
const canvas = $("stage"), ctx = canvas.getContext("2d");
const video = $("pip"), statusEl = $("status"), frameEl = $("frame");
const timerEl = $("timer"), timeFill = $("timeFill");
const titleWrap = $("titleWrap"), hud = $("hud"), resultEl = $("result");
const modal = $("modal");
/* v0.11.0 i18n: language follows the browser (?lang= overrides, for
   testing/screenshots). All UI copy comes from i18n.js. */
const LANG = GameI18n.pickLang(
  new URLSearchParams(location.search).get("lang") || navigator.languages || navigator.language);
const T = GameI18n.STRINGS[LANG];
document.documentElement.lang = LANG;
document.title = T.title;
$("gameTitle").textContent = T.title;
$("playBtn").textContent = T.play;
$("modalTitle").textContent = T.modalTitle;
$("modalBody").textContent = T.modalBody;
$("exitBtn").textContent = T.exit;
$("startBtn").textContent = T.start;
$("againBtn").textContent = T.playAgain;
$("credit").textContent = T.credit;
timerEl.textContent = GameI18n.fmt(T.remain, 60);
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
  mosaic:     { label: "馬賽克臉", p: { mosaic: 1, browFurrow: 1, noseScrunch: 1, pout: 1, cheek: 0.8, squint: 0.6 } },
  /* Win face (Yi-hen reference photo): brows pressed low in a glare,
     lips tightly pursed and downturned, chin wrinkled up -- the
     sore-loser face she makes when the player survives 60s. */
  grudge:     { label: "不甘心臭臉", p: { grudge: 1, browFurrow: 1, anger: 0.55, squint: 0.3, noseScrunch: 0.45, pout: 0.55 } }
};
const PARAM_KEYS = ["browOne","browRaise","browFurrow","squint","eyeWide","mouthOpen","pout","cheek","suppress","zoom","closeup","filterEyes","filterMouth","filterNose","filterSqueeze","filterStretch","filterSquash","accessory","noseScrunch","grin","tilt","anger","laugh","sad","fear","asym","eyeRoll","kiss","sour","steady","smug","mosaic","grudge"];

const state = {
  mode: "idle",            // idle | show | camera
  phase: "intro",          // intro | attack | calibrating | playing | paused | over
  expr: "serious", params: {}, target: {},
  gazeX: 0, gazeY: 0, gazeTX: 0, gazeTY: 0,
  proximity: 0, smile: 0, health: 100, elapsed: 0,
  baseline: 0, calibSamples: [], calibEnds: 0,
  caughtUntil: 0, showStartedAt: 0, accessory: null,
  faceSeenAt: 0, startedAt: 0, pausedAccum: 0, pauseStartedAt: 0, blinkAt: 2000, blinkUntil: 0,
  stream: null, landmarker: null, detecting: false, lastDetect: 0,
  choreo: null, occludedSince: 0, geometryOk: true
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
  const tl = SmileLogic.timelineAt(elapsed, state.choreo);
  setExpression(tl.expr);
  // Super close-up envelope + photo-filter warp are choreography, not
  // expression params: set them after setExpression (which resets
  // expression-owned params). Filter strength follows the envelope.
  state.target.closeup = tl.closeup || 0;
  for (const [name, key] of Object.entries(FILTER_KEYS))
    state.target[key] = tl.filter === name ? (tl.closeup || 0) : 0;
  if (tl.accessory) state.accessory = tl.accessory;
  state.target.accessory = tl.accessory ? (tl.closeup || 0) : 0;
}
const FILTER_KEYS = {
  eyes: "filterEyes", mouth: "filterMouth", nose: "filterNose",
  squeeze: "filterSqueeze", stretch: "filterStretch", squash: "filterSquash"
};
function clearCloseup() {
  state.target.closeup = 0;
  state.target.accessory = 0;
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
  add(0.5, 0.72, 90, 0, -7 * p.anger + 5 * p.sad - 10 * p.sour - 9 * p.mosaic - 8 * p.steady - 16 * p.grudge);
  // Grudge chin: lower lip + chin pad pushed up and wrinkled.
  add(LM.mouth.x, 0.655, 40, 0, -13 * p.grudge);
  add(0.462, 0.685, 30, 3 * p.grudge, -9 * p.grudge);
  add(0.538, 0.685, 30, -3 * p.grudge, -9 * p.grudge);
  // Mouth. open drives the jaw; corners carry grin/laugh/sad/anger/pout.
  const open = Math.max(p.mouthOpen, p.laugh * 0.38);
    for (const [corner, side] of [[LM.mouthL, -1], [LM.mouthR, 1]]) {
    add(corner.x, corner.y, 44,
        side * (p.grin * 11 + p.laugh * 15 + p.smug * 18 + p.fear * 7) - side * (p.pout * 27 + p.sad * 4 + p.sour * 8 + p.grudge * 10) + p.mosaic * 9,
        -(p.grin * 11 + p.laugh * 19 + p.smug * 23) + p.sad * 23 + p.anger * 13 + p.pout * 4 + p.steady * (side < 0 ? 7 : 2) + p.grudge * 17);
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
  return { controls, mag };
}

/* ---------- realistic accessories & makeup (v0.10.0 close-ups) ----------
   Yi-hen: no cartoon elements, but realistic funny glasses / sleep
   mask / special makeup are welcome. Everything is drawn in code
   (no external assets) with gradients, highlights and soft shadows
   for material feel, positioned on the painting landmarks inside the
   same zoom/tilt transform, so accessories ride the warp, head tilt
   and super close-up scaling. Rotated by the timeline, close-ups only. */
function drawAccessory(p, warp) {
  const a = p.accessory;
  if (!state.accessory || a < 0.02) return;
  /* v0.10.1: anchors go through the SAME displacement field as the
     painting mesh. Fixed landmark coords drifted off the features
     whenever a filter warp (squeeze/stretch/mouth) pushed the face
     around -- makeup, sleep mask and red nose visibly missed. */
  const anchor = (x, y) => {
    const d = warp ? displace(x, y, warp.controls, warp.mag) : [x * W, y * H];
    return { x: d[0], y: d[1] };
  };
  const eyeL = anchor(LM.eyeL.x, LM.eyeL.y);
  const eyeR = anchor(LM.eyeR.x, LM.eyeR.y);
  const nose = anchor(0.500, 0.540);           // nose tip, not nostril base
  const mouth = anchor(LM.mouth.x, LM.mouth.y);
  const cheekL = anchor(0.372, 0.518), cheekR = anchor(0.638, 0.512);
  const forehead = anchor(0.505, 0.348);
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 1.15);
  const pop = 0.94 + 0.06 * a;
  ctx.translate(W * 0.505, H * 0.47); ctx.scale(pop, pop); ctx.translate(-W * 0.505, -H * 0.47);
  const shadow = (blur, dy) => {
    ctx.shadowColor = "rgba(20,10,5,0.45)"; ctx.shadowBlur = blur; ctx.shadowOffsetY = dy;
  };
  const noShadow = () => { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };
  const lensShine = (x, y, w, h) => {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2); ctx.clip();
    const g = ctx.createLinearGradient(x - w, y - h, x + w, y + h);
    g.addColorStop(0, "rgba(255,255,255,0.28)");
    g.addColorStop(0.45, "rgba(255,255,255,0.04)");
    g.addColorStop(0.62, "rgba(255,255,255,0.20)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - w, y - h, w * 2, h * 2);
    ctx.restore();
  };
  const temples = (y, color) => {
    ctx.strokeStyle = color; ctx.lineCap = "round";
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(eyeL.x - 82, y - 8); ctx.quadraticCurveTo(W * 0.24, y - 22, W * 0.205, y + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(eyeR.x + 82, y - 8); ctx.quadraticCurveTo(W * 0.775, y - 22, W * 0.81, y + 16); ctx.stroke();
  };
  const bridge = (y, color, wdt) => {
    ctx.strokeStyle = color; ctx.lineWidth = wdt; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(eyeL.x + 62, y);
    ctx.quadraticCurveTo(W * 0.507, y - 26, eyeR.x - 62, y);
    ctx.stroke();
    // nose pads
    ctx.lineWidth = 6; ctx.strokeStyle = "rgba(240,230,210,0.75)";
    ctx.beginPath(); ctx.moveTo(W * 0.487, y + 8); ctx.lineTo(W * 0.480, y + 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W * 0.528, y + 8); ctx.lineTo(W * 0.535, y + 30); ctx.stroke();
  };
  const rim = (x, y, w, h, color, wdt) => {
    shadow(14, 7);
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = wdt; ctx.stroke();
    noShadow();
    ctx.beginPath(); ctx.ellipse(x, y, w - wdt * 0.32, h - wdt * 0.32, 0, Math.PI * 1.05, Math.PI * 1.55);
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 4; ctx.stroke();
  };
  const heartPath = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.78);
    ctx.bezierCurveTo(x - s * 1.25, y - s * 0.05, x - s * 0.72, y - s * 0.95, x, y - s * 0.38);
    ctx.bezierCurveTo(x + s * 0.72, y - s * 0.95, x + s * 1.25, y - s * 0.05, x, y + s * 0.78);
    ctx.closePath();
  };

  if (state.accessory === "round" || state.accessory === "spiral") {
    const frame = state.accessory === "round" ? "#2b2118" : "#3a2c4a";
    temples(eyeL.y, frame);
    for (const eye of [eyeL, eyeR]) {
      ctx.beginPath(); ctx.ellipse(eye.x, eye.y, 80, 76, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(210,225,235,0.13)"; ctx.fill();
      if (state.accessory === "spiral") {
        ctx.save();
        ctx.beginPath(); ctx.ellipse(eye.x, eye.y, 72, 68, 0, 0, Math.PI * 2); ctx.clip();
        ctx.strokeStyle = "rgba(30,25,45,0.88)"; ctx.lineWidth = 9; ctx.lineCap = "round";
        ctx.beginPath();
        for (let t = 0; t <= Math.PI * 7; t += 0.12) {
          const r = 4 + t * 3.1;
          const px = eye.x + Math.cos(t) * r, py = eye.y + Math.sin(t) * r * 0.94;
          t === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
      lensShine(eye.x, eye.y, 80, 76);
      rim(eye.x, eye.y, 80, 76, frame, 15);
    }
    bridge(eyeL.y - 18, frame, 13);
  } else if (state.accessory === "heart") {
    temples(eyeL.y, "#7d1f2d");
    for (const eye of [eyeL, eyeR]) {
      shadow(16, 8);
      heartPath(eye.x, eye.y + 2, 70);
      const g = ctx.createLinearGradient(eye.x - 70, eye.y - 70, eye.x + 70, eye.y + 80);
      g.addColorStop(0, "rgba(190,40,70,0.82)");
      g.addColorStop(0.55, "rgba(120,15,45,0.88)");
      g.addColorStop(1, "rgba(70,8,30,0.92)");
      ctx.fillStyle = g; ctx.fill();
      noShadow();
      heartPath(eye.x, eye.y + 2, 70);
      ctx.strokeStyle = "#4d0d1d"; ctx.lineWidth = 10; ctx.stroke();
      ctx.save(); heartPath(eye.x, eye.y + 2, 63); ctx.clip();
      const shine = ctx.createLinearGradient(eye.x - 80, eye.y - 80, eye.x + 60, eye.y + 70);
      shine.addColorStop(0, "rgba(255,255,255,0.42)");
      shine.addColorStop(0.4, "rgba(255,255,255,0.03)");
      shine.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = shine; ctx.fillRect(eye.x - 90, eye.y - 90, 180, 180);
      ctx.restore();
    }
    bridge(eyeL.y - 26, "#7d1f2d", 12);
  } else if (state.accessory === "sleepmask") {
    // Pushed up on the forehead, eyes free -- the funny way to wear it.
    const cx = forehead.x, cy = forehead.y;
    ctx.strokeStyle = "#4a3550"; ctx.lineWidth = 17; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx - 168, cy); ctx.quadraticCurveTo(W * 0.22, cy - 16, W * 0.205, cy + 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 168, cy); ctx.quadraticCurveTo(W * 0.79, cy - 16, W * 0.81, cy + 42); ctx.stroke();
    shadow(20, 10);
    ctx.beginPath();
    ctx.moveTo(cx - 172, cy - 26);
    ctx.quadraticCurveTo(cx - 88, cy - 52, cx, cy - 32);
    ctx.quadraticCurveTo(cx + 88, cy - 52, cx + 172, cy - 26);
    ctx.quadraticCurveTo(cx + 180, cy + 26, cx + 94, cy + 36);
    ctx.quadraticCurveTo(cx, cy + 18, cx - 94, cy + 36);
    ctx.quadraticCurveTo(cx - 180, cy + 26, cx - 172, cy - 26);
    ctx.closePath();
    const g = ctx.createLinearGradient(cx, cy - 52, cx, cy + 38);
    g.addColorStop(0, "#8a5f86"); g.addColorStop(0.5, "#6d4669"); g.addColorStop(1, "#4e2f4c");
    ctx.fillStyle = g; ctx.fill();
    noShadow();
    ctx.strokeStyle = "rgba(255,230,240,0.65)"; ctx.lineWidth = 3;
    ctx.setLineDash([9, 7]); ctx.stroke(); ctx.setLineDash([]);
    // closed-eye embroidery + sheen
    ctx.strokeStyle = "rgba(255,240,245,0.9)"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (const dx of [-82, 82]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy - 10, 30, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + dx + i * 22, cy + 14);
        ctx.lineTo(cx + dx + i * 25, cy + 26);
        ctx.stroke();
      }
    }
    const sheen = ctx.createLinearGradient(cx - 180, cy - 50, cx + 120, cy + 36);
    sheen.addColorStop(0, "rgba(255,255,255,0.20)"); sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen; ctx.fill();
  } else if (state.accessory === "makeup") {
    // Heavy blush + exaggerated eyeshadow, soft-edged like real makeup.
    for (const { x, y } of [cheekL, cheekR]) {
      const g = ctx.createRadialGradient(x, y, 5, x, y, 64);
      g.addColorStop(0, "rgba(225,80,95,0.62)");
      g.addColorStop(0.55, "rgba(220,90,100,0.34)");
      g.addColorStop(1, "rgba(220,90,100,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, 66, 46, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const eye of [eyeL, eyeR]) {
      const g = ctx.createRadialGradient(eye.x, eye.y - 10, 6, eye.x, eye.y - 8, 56);
      g.addColorStop(0, "rgba(90,60,160,0.66)");
      g.addColorStop(0.6, "rgba(120,80,170,0.34)");
      g.addColorStop(1, "rgba(120,80,170,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(eye.x, eye.y - 4, 60, 34, 0, Math.PI, Math.PI * 2); ctx.fill();
      // winged liner
      ctx.strokeStyle = "rgba(25,18,30,0.85)"; ctx.lineWidth = 5; ctx.lineCap = "round";
      const dir = eye === eyeL ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(eye.x - dir * 44, eye.y + 2);
      ctx.quadraticCurveTo(eye.x, eye.y - 12, eye.x + dir * 48, eye.y - 4);
      ctx.lineTo(eye.x + dir * 70, eye.y - 18);
      ctx.stroke();
    }
    // glossy lipstick over her own lips
    const mx = mouth.x, my = mouth.y;
    const lg = ctx.createRadialGradient(mx - 10, my - 6, 3, mx, my, 48);
    lg.addColorStop(0, "rgba(235,110,130,0.75)");
    lg.addColorStop(0.6, "rgba(190,45,75,0.62)");
    lg.addColorStop(1, "rgba(170,35,65,0)");
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(mx, my, 50, 20, 0, 0, Math.PI * 2); ctx.fill();
  } else if (state.accessory === "mole") {
    /* v0.11.0 (Yi-hen): red nose never landed right -- replaced by a
       very conspicuous mole on her philtrum, with one hair growing
       out of it. Anchored between nose and mouth, rides the warp. */
    const philtrum = anchor(0.500, 0.591);
    const mx = philtrum.x, my = philtrum.y;
    shadow(8, 4);
    const g = ctx.createRadialGradient(mx - 4, my - 5, 2, mx, my, 17);
    g.addColorStop(0, "#6b4a33"); g.addColorStop(0.45, "#3d2718");
    g.addColorStop(0.85, "#241407"); g.addColorStop(1, "#170c03");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(mx, my, 12, 9, 0.15, 0, Math.PI * 2); ctx.fill();
    noShadow();
    ctx.beginPath(); ctx.ellipse(mx - 5, my - 6, 4.5, 3, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,235,210,0.55)"; ctx.fill();
    // the one proud hair, curving up out of the mole
    ctx.strokeStyle = "rgba(28,18,10,0.95)"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mx + 2, my - 9);
    ctx.quadraticCurveTo(mx + 7, my - 24, mx + 17, my - 31);
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,90,60,0.6)"; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mx + 3, my - 10);
    ctx.quadraticCurveTo(mx + 8, my - 24, mx + 17, my - 31);
    ctx.stroke();
  }
  ctx.restore();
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
      : (k === "closeup" || k.startsWith("filter") || k === "accessory") ? (state.target[k] > state.params[k] ? 11 : 6)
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
  const maskFraming = state.accessory === "sleepmask" ? p.accessory : 0;
  const zoom = 1 + Math.max(p.zoom, p.closeup * (1.3 - maskFraming * 0.45)) + state.proximity * 0.16;
  const focalX = W * (0.5 + p.closeup * 0.005);
  const focalY = H * (0.44 + p.closeup * (0.065 - maskFraming * 0.115));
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
  const warp = drawWarped(p, blink, now);
  drawAccessory(p, warp);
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


/* ---------- eight-beat referee whistle (v1.1.0) ----------
   Yi-hen: drop the recorder Für Elise; whistle eight-beat rhythm
   with expression accents on the beats, light at first and blown
   harder and harder until it cracks. Scheduling logic is pure
   and unit-tested in music-logic.js; timbre (pea trill, dual
   chamber, breath noise) lives in whistle-voice.js.
   Accent cracks still get 沐禧's exasperated 「蛤？！」 after the
   squeak ends (v0.13.2 rule). No on/off switch: start is the
   user gesture that unlocks AudioContext. */
const Music = (() => {
  let ctx = null, master = null, nodes = [], playing = false;
  let pendingStart = false, fallbackArmed = false;
  let plan = null, planIdx = 0, baseT = 0;
  /* 沐禧「蛤？！」 sample (assets/ha-voice.js, base64). Decoded
     once when the context is created; v0.13.2 the shout reacts
     after the accent squeak ends (ev.haT), at full volume. */
  let haBuffer = null, haDecoding = false;
  function decodeHa() {
    if (!ctx || haBuffer || haDecoding || !window.HA_VOICE_DATA) return;
    haDecoding = true;
    try {
      const b64 = window.HA_VOICE_DATA.split(",")[1];
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const p = ctx.decodeAudioData(bytes.buffer);
      if (p && p.then) p.then(buf => { haBuffer = buf; haDecoding = false; },
        () => { haDecoding = false; });
    } catch (e) { haDecoding = false; }
  }
  function playHa(ev, T) {
    if (!ctx || !haBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = haBuffer;
    src.playbackRate.value = ev.haRate || 1;
    const g = ctx.createGain();
    g.gain.value = Math.min(1.3, ev.haVel || 1.1);
    src.connect(g); g.connect(master);
    src.start(T + (ev.haT != null ? ev.haT : ev.t));
    nodes.push(src);
  }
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
      decodeHa();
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
  function note(ev, T) {
    if (ev.ha) playHa(ev, T); // crack first, 蛤 reacts after it ends
    nodes.push(...WhistleVoice.renderNote(ctx, master, ev, T, Math.random));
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
    const cues = state.choreo ? state.choreo.cues : [];
    plan = MusicLogic.schedule(Math.random, cues).notes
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
    MusicLogic.sting(kind, Math.random).forEach(ev => note(ev, T));
  }
  return {
    unlock: ensure, start, stop, sting, scheduleAhead,
    get playing() { return playing; },
    suspend() { if (ctx && playing) ctx.suspend(); },
    resume() { if (ctx && playing) ctx.resume(); }
  };
})();

/* ---------- game flow (v0.11.0 UI) ----------
   Pre-game: frame + Renaissance title + Play button. Play opens the
   camera-consent modal; Start requests the front camera, calibrates,
   then the minute runs with only frame + countdown bar/time below.
   Lose: smile > threshold continuously for 0.3s, or no face for 5s
   (SmileLogic judge). No pause -- hiding counts toward the 5s. */
let lastTick = performance.now();
function setHud(remain) {
  timerEl.textContent = GameI18n.fmt(T.remain, Math.ceil(Math.max(0, remain)));
  timeFill.style.width = Math.max(0, Math.min(100, remain / SmileLogic.GAME_SECONDS * 100)) + "%";
}
function enterGameUI() {
  titleWrap.classList.add("hidden");
  resultEl.classList.remove("on");
  hud.classList.add("on");
}
function tick(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000); lastTick = now;
  if (state.mode === "show") {
    if (state.fixedExpr) return;
    const t = ((now - state.showStartedAt) / 1000) % SmileLogic.GAME_SECONDS;
    if (state.showT != null && t < state.showT) { // loop restart, fresh choreography
      state.choreo = SmileLogic.createChoreography(Math.random); Music.start();
    }
    state.showT = t;
    Music.scheduleAhead(t);
    driveTimeline(t, now);
    setHud(SmileLogic.GAME_SECONDS - t);
    return;
  }
  if (state.mode !== "camera") return;
  if (state.phase === "calibrating") {
    const left = Math.max(0, (state.calibEnds - now) / 1000);
    statusEl.textContent = GameI18n.fmt(T.calibrating, left.toFixed(1));
    if (now >= state.calibEnds) {
      state.baseline = SmileLogic.baselineFromSamples(state.calibSamples);
      state.phase = "playing"; state.startedAt = now; state.elapsed = 0;
      state.choreo = SmileLogic.createChoreography(Math.random);
      state.judge = SmileLogic.createJudge(); state.expr = "";
      state.faceSeenAt = now;
      statusEl.textContent = "";
      Music.start();
    }
    return;
  }
  if (state.phase !== "playing") return;
  /* Wall-clock elapsed (v0.8.0): frame-dt accumulation lagged real
     time below 10fps, desyncing game end from the music. */
  state.elapsed = (now - state.startedAt) / 1000;
  Music.scheduleAhead(state.elapsed);
  setHud(SmileLogic.GAME_SECONDS - state.elapsed);
  if (state.elapsed >= SmileLogic.GAME_SECONDS) { gameWin(); return; }
  const facePresent = now - state.faceSeenAt < 900 && state.geometryOk;
  const smiling = facePresent && state.smile > SmileLogic.THRESHOLD;
  frameEl.classList.toggle("warn", !facePresent || smiling);
  const verdict = SmileLogic.updateJudge(state.judge, dt, smiling, facePresent);
  if (verdict) { gameOver(verdict); return; }
  if (smiling && now > state.caughtUntil) {
    state.caughtUntil = now + 1200; setExpression("caught"); state.target.closeup = 0;
  } else {
    driveTimeline(state.elapsed, now);
  }
}
function showResult(main, text) {
  $("resultMain").textContent = main;
  $("resultText").textContent = text;
  resultEl.classList.add("on");
  frameEl.classList.remove("warn");
}
function gameOver(reason) {
  state.phase = "over";
  setExpression("smug"); clearCloseup(); // smug face settles behind the result
  state.gazeTX = -0.35; state.gazeTY = 0.7; Music.sting("lose");
  const secs = Math.floor(state.elapsed);
  const lead = reason === "noface" ? T.loseNoFace : T.loseSmile;
  showResult(GameI18n.fmt(T.survived, secs),
             lead + " " + GameI18n.tauntFor(LANG, secs));
}
function gameWin() {
  state.phase = "over";
  setExpression("grudge"); clearCloseup(); Music.sting("win");
  state.gazeTX = 0; state.gazeTY = 0.1;
  setHud(0);
  showResult(GameI18n.fmt(T.survived, 60), T.winText);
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
  if (!marks) { state.smile = SmileLogic.smooth(state.smile, 0, 0.2); return; }
  /* Occlusion anti-cheat (v1.1.0): implausible landmark geometry
     sustained >0.7s (e.g. hand over mouth dragging mouth landmarks
     onto hand edges) counts as no-face for the 5s rule. Brief
     glitches and head turns pass; ranges are deliberately broad. */
  const geo = SmileLogic.faceGeometry(marks);
  if (geo.ok) { state.occludedSince = 0; state.geometryOk = true; }
  else {
    if (!state.occludedSince) state.occludedSince = now;
    if (now - state.occludedSince > 700) state.geometryOk = false;
  }
  if (!state.geometryOk) { state.smile = SmileLogic.smooth(state.smile, 0, 0.2); return; }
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
  if (state.phase === "calibrating" && geo.ok) state.calibSamples.push(SmileLogic.rawSmile(cats));
  const score = SmileLogic.calibratedScore(cats, state.baseline);
  // Faster rise (0.80) so a slight smile crosses within about two
  // detection frames; the 0.3s judge still filters one-frame spikes.
  state.smile = SmileLogic.smooth(state.smile, score, score > state.smile ? 0.8 : 0.3);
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
  modal.classList.remove("on");
  enterGameUI();
  statusEl.textContent = T.loading;
  setHud(SmileLogic.GAME_SECONDS);
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
      throw Object.assign(new Error(T.errUnsupported), { name: "Unsupported" });
    if (!state.stream) {
      state.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false
      });
      video.srcObject = state.stream;
      await video.play();
    }
    $("pipWrap").classList.add("live"); // player window appears only in game
    await loadLandmarker();
  } catch (err) {
    showError(err);
    return;
  }
  state.mode = "camera"; state.phase = "calibrating";
  state.calibSamples = []; state.calibEnds = performance.now() + 3000;
  state.faceSeenAt = performance.now(); state.smile = 0;
  state.judge = SmileLogic.createJudge();
  state.expr = ""; setExpression("serious");
  requestAnimationFrame(detectLoop);
}
function showError(err) {
  const name = err && err.name;
  let msg = T.errGeneric;
  if (name === "NotAllowedError") msg = T.errDenied;
  else if (name === "NotFoundError") msg = T.errNoCam;
  else if (err && err.message) msg = err.message;
  statusEl.textContent = msg;
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "Unsupported")
    setNoCamera(true);
  titleWrap.classList.remove("hidden");
  hud.classList.remove("on");
}
function startShow() {
  modal.classList.remove("on");
  enterGameUI();
  state.mode = "show"; state.phase = "intro";
  state.choreo = SmileLogic.createChoreography(Math.random);
  state.showStartedAt = performance.now(); state.showT = 0; state.expr = "";
  setExpression("serious");
  statusEl.textContent = T.showcase;
}
$("playBtn").addEventListener("click", () => {
  $("exitHint").textContent = "";
  modal.classList.add("on");
});
$("exitBtn").addEventListener("click", () => {
  window.close();
  setTimeout(() => { $("exitHint").textContent = T.exitHint; }, 350);
});
$("startBtn").addEventListener("click", () => { Music.unlock(); startCamera(); });
$("againBtn").addEventListener("click", () => { Music.unlock(); startCamera(); });
window.addEventListener("pointermove", (e) => {
  if (state.mode === "camera") return;
  state.gazeTX = (e.clientX / window.innerWidth - 0.5) * 2;
  state.gazeTY = (e.clientY / window.innerHeight - 0.5) * 2;
});
setExpression("serious");
requestAnimationFrame(render);

/* ---------- no-camera devices (v1.1.0, Yi-hen: 「沒鏡頭的也幫我
   把按鈕disable」) ----------
   Disable Play when the device definitely has no camera:
   mediaDevices/getUserMedia missing, or enumerateDevices reports
   zero videoinput devices (kind is readable even before permission
   is granted; only labels are hidden). If enumeration fails or is
   unavailable the state is uncertain -- never disable a device
   that might have a camera. devicechange re-checks (USB webcam
   plugged in re-enables). */
let noCamera = false;
function setNoCamera(off) {
  noCamera = off;
  for (const id of ["playBtn", "startBtn", "againBtn"]) {
    const btn = $(id);
    btn.disabled = off;
    btn.classList.toggle("disabled", off);
  }
  const notice = $("camNotice");
  if (notice) { notice.textContent = off ? T.noCamera : ""; notice.classList.toggle("on", off); }
  if (off) modal.classList.remove("on");
}
async function checkCameraPresence() {
  if (state.stream) return; // already have a working camera
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setNoCamera(true); return;
  }
  if (!navigator.mediaDevices.enumerateDevices) return; // uncertain: leave enabled
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    if (!devices.length) return; // some browsers return [] pre-permission: uncertain
    setNoCamera(!devices.some(d => d.kind === "videoinput"));
  } catch (e) { /* uncertain: leave enabled */ }
}
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener)
  navigator.mediaDevices.addEventListener("devicechange", checkCameraPresence);
checkCameraPresence();

/* ---------- screen off/on recovery (v1.1.0, Yi-hen: 手機或平板
   螢幕關閉重新開啟能偵測到再重整網頁) ----------
   Locking the screen freezes rAF, the camera track and the audio
   clock; coming back can leave a black pip and dead detection.
   If the page was hidden >=3s mid-game (calibrating/playing), or
   returns from bfcache, or the camera track ended/muted, reload
   cleanly instead of limping. Brief tab switches (<3s) and
   hiding on the title/result screens never reload. A session
   flag prevents reload loops. */
let hiddenAt = 0;
function reloadForRecovery() {
  try {
    const last = Number(sessionStorage.getItem("mona-recovery-reload") || 0);
    if (Date.now() - last < 15000) return;
    sessionStorage.setItem("mona-recovery-reload", String(Date.now()));
  } catch (e) { /* storage unavailable: still reload once */ }
  location.reload();
}
function midGame() {
  return state.mode === "camera" &&
    (state.phase === "calibrating" || state.phase === "playing");
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
  if (!midGame()) return;
  const hiddenFor = hiddenAt ? Date.now() - hiddenAt : 0;
  hiddenAt = 0;
  const track = state.stream && state.stream.getVideoTracks()[0];
  if (track && (track.readyState === "ended" || track.muted)) { reloadForRecovery(); return; }
  if (hiddenFor >= 3000) { reloadForRecovery(); return; }
  // Short hide: verify the video clock actually resumes; a frozen
  // currentTime means the camera pipeline died while hidden.
  const t0 = video.currentTime;
  setTimeout(() => {
    if (midGame() && document.visibilityState === "visible" &&
        video.readyState >= 2 && video.currentTime === t0)
      reloadForRecovery();
  }, 900);
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted && midGame()) reloadForRecovery(); // bfcache restore mid-game
});

/* Hidden showcase/debug hooks (not in the formal UI):
   ?showcase=1 (or legacy ?show=1) runs the choreography without a
   camera; &expr=sour fixes an expression; ?debug=1 landmark crosses;
   ?shot=modal|playing|lose|win stages UI states for screenshots. */
if (qs.has("showcase") || qs.has("show")) {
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
    if (qs.has("accessory")) {
      state.accessory = qs.get("accessory");
      state.target.accessory = 1; state.params.accessory = 1;
    }
  }
}
if (qs.get("shot") === "modal") modal.classList.add("on");
if (qs.get("shot") === "playing" || qs.get("shot") === "lose" || qs.get("shot") === "win") {
  enterGameUI(); statusEl.textContent = "";
  if (qs.get("shot") === "playing") setHud(37);
  if (qs.get("shot") === "lose") {
    state.elapsed = 23.4; setHud(37); setExpression("smug");
    PARAM_KEYS.forEach(k => { state.params[k] = state.target[k]; });
    showResult(GameI18n.fmt(T.survived, 23), T.loseSmile + " " + GameI18n.tauntFor(LANG, 23));
  }
  if (qs.get("shot") === "win") {
    setHud(0); setExpression("grudge");
    PARAM_KEYS.forEach(k => { state.params[k] = state.target[k]; });
    showResult(GameI18n.fmt(T.survived, 60), T.winText);
  }
}
