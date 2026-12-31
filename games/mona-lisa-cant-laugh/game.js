"use strict";
/* 蒙娜麗莎不能笑 — 最小驗證版 v1
   相機畫面只在本裝置運算，不上傳、不錄影、不存照片。 */
const $ = (id) => document.getElementById(id);
const canvas = $("stage"), ctx = canvas.getContext("2d");
const video = $("pip"), captionEl = $("caption"), statusEl = $("status");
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
  serious:    { label: "一本正經", p: {}, lines: ["……", "你先笑，我等你。", "五百年了，我很有耐心。"] },
  brow:       { label: "挑眉", p: { browOne: 1, squint: 0.25 }, lines: ["就這樣？", "嗯？我聽到了喔。", "你的嘴角剛剛動了。"] },
  squint:     { label: "瞇眼盯人", p: { squint: 0.85, browFurrow: 0.6 }, lines: ["我看著你喔。", "不要躲，躲也沒用。", "眼神不要飄。"] },
  surprised:  { label: "張嘴驚訝", p: { mouthOpen: 0.9, browRaise: 0.9, eyeWide: 0.8 }, lines: ["哇——你差點笑了對不對！", "什麼？你說你不癢？", "喔喔喔，嘴角！"] },
  tongue:     { label: "吐舌", p: { tongue: 1, squint: 0.4, cheek: 0.5 }, lines: ["略——", "達文西沒畫這段，賺到了吧。", "來啊，互相傷害啊。"] },
  pout:       { label: "嘟嘴", p: { pout: 1, browRaise: 0.4, cheek: 0.7 }, lines: ["人家等你笑等到嘴都嘟了。", "這樣也不笑？鐵石心腸。", "嘟——"] },
  suppressed: { label: "憋笑", p: { suppress: 1, cheek: 0.9, squint: 0.6 }, lines: ["我、我沒有在笑……", "你先笑啦，拜託。", "憋住憋住憋住——"] },
  zoom:       { label: "突然湊近", p: { zoom: 0.36, eyeWide: 0.7, browRaise: 0.5 }, lines: ["太近了嗎？那我再近一點。", "看清楚，我的毛孔都在笑你。", "哈囉。"] },
  scrunch:    { label: "臉部糾結", p: { browFurrow: 1, squint: 0.7, noseScrunch: 1, mouthOpen: 0.25 }, lines: ["這張臉，博物館沒看過吧。", "為了你，我豁出去了。", "皺紋是歲月的勳章，笑吧。"] },
  caught:     { label: "抓到你了", p: { squint: 0.9, grin: 1, cheek: 0.8 }, lines: ["抓到你了！", "笑了笑了，我看到了！", "嘴角失守，扣血！"] },
  waiting:    { label: "歪頭等待", p: { tilt: 0.09, browRaise: 0.5 }, lines: ["人呢？回來面對我。", "躲起來不算撐住喔。", "我在等你，慢慢來。"] },
  angry:      { label: "生氣皺臉", p: { anger: 1, browFurrow: 1, squint: 0.32, noseScrunch: 0.85 }, lines: ["你、你給我笑出來！", "五百年沒人敢這樣對我！", "氣死我了，笑啊！"] },
  laugh:      { label: "誇張大笑", p: { laugh: 1, grin: 1, cheek: 1, squint: 0.65 }, lines: ["哈哈哈哈——你也笑啊！", "我都笑成這樣了，你忍心嗎？", "笑聲是會傳染的喔。"] },
  sad:        { label: "哀傷哭喪", p: { sad: 1, pout: 0.3 }, lines: ["嗚……你都不笑，我好難過。", "達文西把我畫得這麼憂鬱，你還不逗我。", "哭給你看喔，真的哭喔。"] },
  fear:       { label: "驚嚇", p: { fear: 1, browRaise: 1, eyeWide: 1, mouthOpen: 0.85 }, lines: ["哇啊啊——嚇到了吧！", "你後面有東西！……騙你的。", "心臟還好嗎？笑一個壓壓驚。"] }
};
const ATTACKS = ["brow", "squint", "surprised", "tongue", "pout", "suppressed", "zoom", "scrunch", "angry", "laugh", "sad", "fear"];
const PARAM_KEYS = ["browOne","browRaise","browFurrow","squint","eyeWide","mouthOpen","tongue","pout","cheek","suppress","zoom","noseScrunch","grin","tilt","anger","laugh","sad","fear"];

const state = {
  mode: "idle",            // idle | show | camera
  phase: "intro",          // intro | attack | calibrating | playing | paused | over
  expr: "serious", params: {}, target: {},
  gazeX: 0, gazeY: 0, gazeTX: 0, gazeTY: 0,
  proximity: 0, smile: 0, health: 100, elapsed: 0,
  baseline: 0, calibSamples: [], calibEnds: 0,
  nextAttack: 0, lastAttack: "", caughtUntil: 0,
  faceSeenAt: 0, startedAt: 0, blinkAt: 2000, blinkUntil: 0,
  stream: null, landmarker: null, detecting: false, lastDetect: 0
};
PARAM_KEYS.forEach(k => { state.params[k] = 0; state.target[k] = 0; });

function setExpression(name, line) {
  state.expr = name;
  const ex = EXPRESSIONS[name];
  PARAM_KEYS.forEach(k => { state.target[k] = ex.p[k] || 0; });
  captionEl.textContent = line || ex.lines[Math.floor(Math.random() * ex.lines.length)];
}
function pickAttack(now) {
  let name;
  do { name = ATTACKS[Math.floor(Math.random() * ATTACKS.length)]; } while (name === state.lastAttack);
  state.lastAttack = name;
  setExpression(name);
  const base = state.smile > SmileLogic.THRESHOLD ? 1700 : 3000;
  state.nextAttack = now + base + Math.random() * 1500;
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
   soft shadow inside an open mouth and the tongue, shaded like paint. */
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
  const cover = Math.min(1, blink * 0.94 + p.squint * 0.42 + p.laugh * 0.3);
  for (const [eye, brow, side] of [[LM.eyeL, LM.browL, -1], [LM.eyeR, LM.browR, 1]]) {
    // Gaze: whole eye area drifts a little, iris a little more.
    add(eye.x, eye.y, 40, state.gazeX * 5, state.gazeY * 2.5);
    add(eye.x, eye.y, 17, state.gazeX * 6, state.gazeY * 3);
    // Blink / squint: upper lid skin travels down, lower lid rises --
    // the eye texture compresses shut instead of a patch sliding over it.
    add(eye.x, eye.y - 0.020, 34, 0, cover * 34 - p.eyeWide * 9);
    add(eye.x, eye.y + 0.006, 24, 0, cover * 13);
    add(eye.x, eye.y + 0.024, 30, 0, -cover * 9 + p.eyeWide * 5);
    // Brows: raise, one-brow, furrow (inner ends down+in), sad (inner up).
    const raise = p.browRaise * 14 + (side < 0 ? p.browOne * 18 : -p.browOne * 3);
    add(brow.x, brow.y, 46, -side * p.browFurrow * 5, -raise + p.browFurrow * 6 + p.anger * 5);
    const innerX = eye.x - side * -0.052; // toward nose
    add(innerX, brow.y + 0.004, 30, -side * (p.browFurrow * 7 + p.anger * 4),
        p.browFurrow * 14 + p.anger * 11 - p.sad * 20 - p.fear * 6);
    add(brow.x + side * 0.055, brow.y, 30, 0, p.sad * 9 - p.browRaise * 8);
    // Cheeks rise for grin/laugh, pull in for anger/fear.
    const cheekX = side < 0 ? 0.365 : 0.640;
    add(cheekX, 0.522, 78, side * p.cheek * 4 - side * (p.anger * 9 + p.fear * 5),
        -13 * p.cheek - 6 * p.laugh + 5 * p.anger);
  }
  // Nose scrunch: bridge compresses, nostrils flare.
  add(LM.nose.x, 0.478, 42, 0, -9 * p.noseScrunch - 5 * p.anger);
  add(LM.nose.x - 0.038, LM.nose.y, 30, -6 * p.noseScrunch, -4 * p.noseScrunch);
  add(LM.nose.x + 0.038, LM.nose.y, 30,  6 * p.noseScrunch, -4 * p.noseScrunch);
  add(LM.nose.x, LM.nose.y, 34, 0, -6 * p.noseScrunch);
  // Forehead / chin pull toward centre when the whole face scrunches.
  add(0.5, 0.30, 110, 0, 7 * p.anger);
  add(0.5, 0.72, 90, 0, -7 * p.anger + 5 * p.sad);
  // Mouth. open drives the jaw; corners carry grin/laugh/sad/anger/pout.
  const open = Math.max(p.mouthOpen, p.tongue * 0.55, p.laugh * 0.2);
    for (const [corner, side] of [[LM.mouthL, -1], [LM.mouthR, 1]]) {
    add(corner.x, corner.y, 44,
        side * (p.grin * 11 + p.laugh * 15) - side * (p.pout * 27 + p.fear * 9 + p.sad * 4),
        -(p.grin * 11 + p.laugh * 19) + p.sad * 23 + p.anger * 13 + p.pout * 4);
    // Skin beside the mouth follows the corners (no isolated lip blob).
    add(corner.x + side * 0.055, corner.y - 0.012, 52,
        side * (p.grin * 6 + p.laugh * 8) - side * p.pout * 13,
        -(p.grin * 6 + p.laugh * 10) + p.sad * 8);
  }
  add(LM.mouth.x, 0.600, 40, 0, -9 * p.pout - 4 * open + 5 * p.suppress + 4 * p.anger);
  add(LM.mouth.x, 0.640, 42, 0, 12 * p.pout + 27 * open - 5 * p.suppress + 9 * p.sad);
  add(LM.mouth.x, 0.700, 70, 0, 36 * open - 4 * p.anger);
  add(0.420, 0.680, 56, 0, 19 * open);
  add(0.580, 0.680, 56, 0, 19 * open);
  return { controls: c, open };
}
function displace(x, y, controls) {
  let dx = 0, dy = 0;
  const px = x * W, py = y * H;
  for (let i = 0; i < controls.length; i++) {
    const c = controls[i];
    const ddx = px - c[0] * W, ddy = py - c[1] * H;
    const r = c[2];
    const w = Math.exp(-(ddx * ddx + ddy * ddy) / (2 * r * r));
    if (w > 0.003) { dx += c[3] * w; dy += c[4] * w; }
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
function softShadow(x, y, rx, ry, rgb, alpha) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.72, `rgba(${rgb},${alpha * 0.8})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function drawMouthInterior(p, open) {
  if (open < 0.08) return;
  const x = LM.mouth.x * W, y = LM.mouth.y * H;
  const rx = (30 + open * 18) * (1 - p.fear * 0.42), ry = 6 + open * 36;
  softShadow(x, y + open * 15, rx, ry, "36,18,14", 0.9);
  softShadow(x, y + open * 22, rx * 0.55, ry * 0.55, "72,30,26", 0.5);
  if (p.tongue > 0.05) {
    // Tongue: paint-shaded flesh shape emerging between the real lips,
    // textured with a feathered strip of her own lip colour.
    const len = 54 * p.tongue, wid = 23 + 5 * p.tongue, top = y + 2;
    const g = ctx.createLinearGradient(x, top, x, top + len);
    g.addColorStop(0, "rgba(122,58,48,0.96)");
    g.addColorStop(0.55, "rgba(158,84,66,0.96)");
    g.addColorStop(1, "rgba(104,46,40,0.96)");
    ctx.save();
    ctx.shadowColor = "rgba(60,26,20,0.55)"; ctx.shadowBlur = 7;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - wid, top);
    ctx.quadraticCurveTo(x - wid, top + len * 0.72, x, top + len);
    ctx.quadraticCurveTo(x + wid, top + len * 0.72, x + wid, top);
    ctx.quadraticCurveTo(x, top + len * 0.16, x - wid, top);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.30; ctx.clip();
    ctx.drawImage(baseCanvas, x - wid, LM.mouth.y * H - 16, wid * 2, 30,
                  x - wid, top, wid * 2, len);
    ctx.restore();
    softShadow(x, top + len * 0.42, wid * 0.42, len * 0.34, "70,30,26", 0.35);
  }
}
function drawWarped(p, blink, now) {
  const { controls, open } = buildControls(p, blink, now);
  const nx = GRID_X.length, ny = GRID_Y.length;
  const dst = new Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++)
      dst[j * nx + i] = displace(GRID_X[i], GRID_Y[j], controls);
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
  drawMouthInterior(p, open);
}
let lastRender = performance.now(), perfFrames = 0, perfMs = 0;
function render(now) {
  requestAnimationFrame(render);
  const t0 = performance.now();
  const dt = Math.min(0.05, (now - lastRender) / 1000); lastRender = now;
  // Frame-rate independent easing toward expression targets + gaze.
  const ease = 1 - Math.exp(-dt * 7), gazeEase = 1 - Math.exp(-dt * 9);
  PARAM_KEYS.forEach(k => {
    const e = k === "zoom" ? 1 - Math.exp(-dt * 3.2) : ease;
    state.params[k] += (state.target[k] - state.params[k]) * e;
  });
  state.gazeX += (state.gazeTX - state.gazeX) * gazeEase;
  state.gazeY += (state.gazeTY - state.gazeY) * gazeEase;
  const p = state.params;
  ctx.fillStyle = "#241b12"; ctx.fillRect(0, 0, W, H);
  if (!imgReady || !baseReady) { tick(now); return; }
  const zoom = 1 + p.zoom + state.proximity * 0.16;
  ctx.save();
  ctx.translate(W / 2 + state.gazeX * 7, H * 0.44);
  ctx.rotate(p.tilt + state.gazeX * 0.018);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H * 0.44);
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

/* ---------- game flow ---------- */
let lastTick = performance.now();
function tick(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000); lastTick = now;
  if (state.mode === "show") {
    if (now > state.nextAttack) pickAttack(now);
    return;
  }
  if (state.mode !== "camera") return;
  if (state.phase === "calibrating") {
    const left = Math.max(0, (state.calibEnds - now) / 1000);
    statusEl.textContent = `校準中：請面無表情看著鏡頭… ${left.toFixed(1)} 秒`;
    if (now >= state.calibEnds) {
      state.baseline = Math.min(0.35, SmileLogic.median(state.calibSamples));
      state.phase = "playing"; state.startedAt = now; state.elapsed = 0;
      state.health = 100; state.nextAttack = now + 4200;
      setExpression("serious", "好，開始。忍住喔。");
      statusEl.textContent = "撐住！笑意值超過紅線就開始扣血。";
    }
    return;
  }
  if (state.phase !== "playing" && state.phase !== "paused") return;
  const faceFresh = now - state.faceSeenAt < 900;
  if (!faceFresh && state.phase === "playing") {
    state.phase = "paused"; setExpression("waiting");
    statusEl.textContent = "偵測不到臉，遊戲暫停——回來面對蒙娜麗莎。";
  } else if (faceFresh && state.phase === "paused") {
    state.phase = "playing"; state.nextAttack = now + 900;
    statusEl.textContent = "回來了。繼續撐住！";
  }
  if (state.phase !== "playing") return;
  state.elapsed += dt;
  timerEl.textContent = state.elapsed.toFixed(1) + " 秒";
  if (state.smile > SmileLogic.THRESHOLD && now > state.caughtUntil) {
    state.caughtUntil = now + 1400; setExpression("caught");
    state.nextAttack = Math.min(state.nextAttack, now + 1500);
  } else if (now > state.nextAttack && now > state.caughtUntil) {
    pickAttack(now);
  }
  state.health -= SmileLogic.drainPerSecond(state.smile) * dt;
  healthFill.style.width = Math.max(0, state.health) + "%";
  if (state.health <= 0) gameOver();
}
function gameOver() {
  state.phase = "over";
  setExpression("grin" in EXPRESSIONS ? "caught" : "serious", "你笑了。我贏了，五百年來沒輸過。");
  overlayTitle.textContent = "你笑了！";
  overlayText.textContent = `你撐了 ${state.elapsed.toFixed(1)} 秒。蒙娜麗莎表示：下次再來。`;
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
  healthFill.style.width = "100%"; timerEl.textContent = "0.0 秒";
  setExpression("serious", "先面無表情三秒，讓我記住你不笑的樣子。");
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
  setExpression("serious", "表情秀模式：移動滑鼠或手指，我的眼睛會跟著你。");
  state.nextAttack = performance.now() + 3500;
  statusEl.textContent = "不開相機模式：純看顏藝，笑出來不扣血。";
}
$("startBtn").addEventListener("click", startCamera);
$("showBtn").addEventListener("click", startShow);
window.addEventListener("pointermove", (e) => {
  if (state.mode === "camera") return;
  state.gazeTX = (e.clientX / window.innerWidth - 0.5) * 2;
  state.gazeTY = (e.clientY / window.innerHeight - 0.5) * 2;
});
setExpression("serious", "……");
requestAnimationFrame(render);
/* Screenshot/debug hooks: ?show=1&expr=tongue opens the showcase on a
   fixed expression; ?debug=1 draws landmark crosses. */
if (qs.has("show")) {
  startShow();
  const fixed = qs.get("expr");
  if (fixed && EXPRESSIONS[fixed]) {
    setExpression(fixed);
    state.nextAttack = performance.now() + 1e9; state.blinkAt = performance.now() + 1e9;
    const mix = qs.has("mix") ? Math.min(1, Math.max(0, parseFloat(qs.get("mix")) || 0)) : 1;
    PARAM_KEYS.forEach(k => { state.params[k] = state.target[k] * mix; });
  }
}
