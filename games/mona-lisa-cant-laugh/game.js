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
const DEBUG = new URLSearchParams(location.search).has("debug");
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
  suppressed: { label: "憋笑抖動", p: { suppress: 1, cheek: 0.9, squint: 0.6, shake: 1 }, lines: ["我、我沒有在笑……", "你先笑啦，拜託。", "憋住憋住憋住——"] },
  zoom:       { label: "突然湊近", p: { zoom: 0.55, eyeWide: 0.7, browRaise: 0.5 }, lines: ["太近了嗎？那我再近一點。", "看清楚，我的毛孔都在笑你。", "哈囉。"] },
  scrunch:    { label: "臉部糾結", p: { browFurrow: 1, squint: 0.7, noseScrunch: 1, mouthOpen: 0.25 }, lines: ["這張臉，博物館沒看過吧。", "為了你，我豁出去了。", "皺紋是歲月的勳章，笑吧。"] },
  caught:     { label: "抓到你了", p: { squint: 0.9, grin: 1, cheek: 0.8 }, lines: ["抓到你了！", "笑了笑了，我看到了！", "嘴角失守，扣血！"] },
  waiting:    { label: "歪頭等待", p: { tilt: 0.09, browRaise: 0.5 }, lines: ["人呢？回來面對我。", "躲起來不算撐住喔。", "我在等你，慢慢來。"] }
};
const ATTACKS = ["brow", "squint", "surprised", "tongue", "pout", "suppressed", "zoom", "scrunch"];
const PARAM_KEYS = ["browOne","browRaise","browFurrow","squint","eyeWide","mouthOpen","tongue","pout","cheek","suppress","shake","zoom","noseScrunch","grin","tilt"];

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

/* ---------- drawing: warp the painting itself, no cartoon overlays ----------
   Expressions are made only by moving/stretching patches of the original
   painting (feathered elliptical masks), a skin-toned eyelid shade sampled
   from the painting, and soft shadow for an open mouth. Nothing is drawn
   on top as lines or flat colour shapes. */
const patchCanvas = document.createElement("canvas");
const pctx = patchCanvas.getContext("2d");
function drawPatch(cx, cy, rx, ry, dx, dy, scaleX, scaleY, alpha) {
  if (!imgReady) return;
  scaleX = scaleX || 1; scaleY = scaleY || 1; alpha = alpha == null ? 1 : alpha;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const dw = Math.max(2, Math.round(rx * 2 * W * scaleX));
  const dh = Math.max(2, Math.round(ry * 2 * H * scaleY));
  patchCanvas.width = dw; patchCanvas.height = dh;
  pctx.clearRect(0, 0, dw, dh);
  pctx.drawImage(img, (cx - rx) * iw, (cy - ry) * ih, rx * 2 * iw, ry * 2 * ih, 0, 0, dw, dh);
  pctx.globalCompositeOperation = "destination-in";
  pctx.save(); pctx.translate(dw / 2, dh / 2); pctx.scale(1, dh / dw);
  const g = pctx.createRadialGradient(0, 0, dw * 0.18, 0, 0, dw * 0.5);
  g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.72, "rgba(0,0,0,0.92)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  pctx.fillStyle = g; pctx.beginPath(); pctx.arc(0, 0, dw * 0.5, 0, Math.PI * 2); pctx.fill();
  pctx.restore(); pctx.globalCompositeOperation = "source-over";
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(patchCanvas, cx * W + dx - dw / 2, cy * H + dy - dh / 2);
  ctx.restore();
}
function softShadow(x, y, rx, ry, rgb, alpha) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.75, `rgba(${rgb},${alpha * 0.75})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function drawEye(c, p, blink) {
  // Move her real eye patch a few px with the gaze; iris stays in the socket.
  drawPatch(c.x, c.y, 0.060, 0.032, state.gazeX * 7, state.gazeY * 3,
            1, 1 + p.eyeWide * 0.28, 0.96);
  // Deepen the real pupil slightly so gaze direction reads on a phone.
  const px = c.x * W + state.gazeX * 11, py = c.y * H + state.gazeY * 4;
  softShadow(px, py, 9, 11, "26,16,10", 0.42);
  // Eyelid: her own upper-lid skin patch slides down over the eye
  // (painting texture, feathered) for blink / squint.
  const cover = Math.min(1, blink * 0.96 + p.squint * 0.44);
  if (cover > 0.03) {
    drawPatch(c.x, c.y - 0.032, 0.060, 0.034, 0, cover * 40, 1, 1 + cover * 0.25, 0.97);
    if (p.squint > 0.2) // lower lid rises when squinting
      drawPatch(c.x, c.y + 0.034, 0.058, 0.030, 0, -p.squint * 15, 1, 1, 0.92);
  }
}
function drawBrow(c, p, side) {
  const raise = p.browRaise * 13 + (side < 0 ? p.browOne * 17 : -p.browOne * 3);
  const furrowDy = p.browFurrow * 7, furrowDx = -side * p.browFurrow * 6;
  drawPatch(c.x, c.y, 0.062, 0.024, furrowDx, -raise + furrowDy, 1, 1, 0.94);
}
function drawMouth(p, now) {
  const m = LM.mouth, x = m.x * W, y = m.y * H;
  const open = Math.max(p.mouthOpen, p.tongue * 0.55);
  if (open > 0.06) {
    // Jaw drops: chin/lower-lip area of the painting slides down.
    drawPatch(m.x, 0.665, 0.095, 0.050, 0, open * 30, 1, 1, 0.95);
    // Mouth cavity as soft oil-paint shadow, no drawn teeth/tongue shapes.
    softShadow(x, y + open * 14, 34 + open * 18, 10 + open * 42, "34,16,12", 0.92);
    softShadow(x, y + open * 20, 20 + open * 10, 6 + open * 20, "74,32,28", 0.55);
    // Her real lower lip rides on the dropped jaw.
    drawPatch(m.x, 0.640, 0.070, 0.022, 0, open * 27, 1, 1, 0.92);
  }
  if (p.tongue > 0.05) {
    // Tongue = her own lip flesh stretched downward out of the mouth.
    drawPatch(m.x, 0.628, 0.041, 0.017, 0, 27 * p.tongue, 0.95, 1 + 3.1 * p.tongue, 0.96);
  }
  // The lips themselves: widen for grin, pucker for pout, tremble to suppress.
  const tremble = p.suppress ? Math.sin(now / 46) * 2.4 * p.suppress : 0;
  if (open < 0.35) drawPatch(m.x, m.y, 0.098, 0.036, tremble, -p.grin * 3,
            1 + p.grin * 0.17 - p.pout * 0.38,
            1 + p.pout * 0.55 + p.suppress * 0.18, 0.96 * (1 - open));
  // Mouth corners lift with a grin / cheek raise.
  const lift = p.grin * 11 + p.cheek * 5;
  if (lift > 0.5) {
    drawPatch(LM.mouthL.x, LM.mouthL.y, 0.034, 0.024, -p.grin * 5, -lift, 1, 1, 0.9);
    drawPatch(LM.mouthR.x, LM.mouthR.y, 0.034, 0.024, p.grin * 5, -lift, 1, 1, 0.9);
  }
}
function drawFaceWarp(p) {
  // Cheeks rise, nose bridge scrunches -- all painting patches, no lines.
  if (p.cheek > 0.04) {
    drawPatch(0.365, 0.525, 0.075, 0.052, 0, -9 * p.cheek, 1.02, 1, 0.85 * p.cheek + 0.1);
    drawPatch(0.640, 0.518, 0.075, 0.052, 0, -9 * p.cheek, 1.02, 1, 0.85 * p.cheek + 0.1);
  }
  if (p.noseScrunch > 0.04) {
    drawPatch(LM.nose.x, 0.505, 0.048, 0.048, 0, -7 * p.noseScrunch, 1, 0.94, 0.9);
    drawPatch(LM.nose.x, LM.nose.y, 0.052, 0.030, 0, -4 * p.noseScrunch, 1.06, 1, 0.9);
  }
}
function render(now) {
  requestAnimationFrame(render);
  // ease params + gaze toward targets
  PARAM_KEYS.forEach(k => { state.params[k] += (state.target[k] - state.params[k]) * 0.09; });
  state.gazeX += (state.gazeTX - state.gazeX) * 0.12;
  state.gazeY += (state.gazeTY - state.gazeY) * 0.12;
  const p = state.params;
  ctx.fillStyle = "#241b12"; ctx.fillRect(0, 0, W, H);
  if (!imgReady) return;
  const zoom = 1 + p.zoom + state.proximity * 0.16;
  const shakeX = p.shake ? Math.sin(now / 34) * 4 * p.shake : 0;
  const shakeY = p.shake ? Math.cos(now / 41) * 3 * p.shake : 0;
  ctx.save();
  ctx.translate(W / 2 + shakeX + state.gazeX * 7, H * 0.44 + shakeY);
  ctx.rotate(p.tilt + state.gazeX * 0.018);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H * 0.44);
  // horizontal-slice warp: rows near the mouth/cheeks pull with expression
  const slices = 56, sh = H / slices;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  for (let i = 0; i < slices; i++) {
    const sy = i * sh, yn = sy / H;
    const mouthPull = Math.exp(-Math.pow((yn - LM.mouth.y) / 0.07, 2)) * (p.grin * 5 - p.pout * 4);
    const cheekPull = Math.exp(-Math.pow((yn - 0.52) / 0.09, 2)) * p.cheek * 3;
    const jitter = p.shake ? Math.sin(now / 47 + i * 1.7) * 2.2 * p.shake : 0;
    // Source rect in image pixels, dest rect in canvas pixels: same
    // normalized band on both sides, so features land where LM says.
    ctx.drawImage(img, 0, yn * ih, iw, (sh / H) * ih + 1,
                  mouthPull + cheekPull + jitter - 6, sy, W + 12, sh + 1);
  }
  const blink = now < state.blinkUntil ? Math.sin(Math.min(1, (state.blinkUntil - now) / 170) * Math.PI) : 0;
  if (now > state.blinkAt) { state.blinkUntil = now + 170; state.blinkAt = now + 2400 + Math.random() * 2800; }
  drawFaceWarp(p);
  drawBrow(LM.browL, p, -1); drawBrow(LM.browR, p, 1);
  drawEye(LM.eyeL, p, blink); drawEye(LM.eyeR, p, blink);
  drawMouth(p, now);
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
const qs = new URLSearchParams(location.search);
if (qs.has("show")) {
  startShow();
  const fixed = qs.get("expr");
  if (fixed && EXPRESSIONS[fixed]) {
    setExpression(fixed);
    state.nextAttack = performance.now() + 1e9; state.blinkAt = performance.now() + 1e9;
    PARAM_KEYS.forEach(k => { state.params[k] = state.target[k]; });
  }
}
