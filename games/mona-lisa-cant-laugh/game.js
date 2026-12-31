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
const LM = {
  eyeL: { x: 0.4004, y: 0.4027 }, eyeR: { x: 0.6124, y: 0.3952 },
  nose: { x: 0.4826, y: 0.5615 }, mouth: { x: 0.4921, y: 0.6215 }
};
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

/* ---------- drawing ---------- */
function skinPatch(x, y, rx, ry, alpha) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
  g.addColorStop(0, `rgba(205,164,130,${alpha})`);
  g.addColorStop(1, "rgba(205,164,130,0)");
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function drawEye(c, p, blink) {
  const x = c.x * W, y = c.y * H;
  const open = Math.max(0.06, (1 - blink) * (1 - p.squint * 0.72) * (1 + p.eyeWide * 0.35));
  const rx = 40, ry = 17 * open + 2;
  skinPatch(x, y, 52, 30, 0.5);
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, Math.max(ry, 3), 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "#e8dcc8"; ctx.fillRect(x - rx, y - 22, rx * 2, 44);
  const ix = x + state.gazeX * 15, iy = y + state.gazeY * 7;
  ctx.fillStyle = "#4a3220"; ctx.beginPath(); ctx.arc(ix, iy, 14.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#140d08"; ctx.beginPath(); ctx.arc(ix, iy, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,250,240,.85)"; ctx.beginPath(); ctx.arc(ix - 4, iy - 5, 2.6, 0, Math.PI * 2); ctx.fill();
  // eyelid
  ctx.fillStyle = "rgba(190,148,112,.92)";
  ctx.fillRect(x - rx - 2, y - 24, rx * 2 + 4, 24 - ry + blink * 22);
  ctx.restore();
  ctx.strokeStyle = "rgba(70,45,28,.75)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.ellipse(x, y, rx, Math.max(ry, 3), 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  if (p.squint > 0.4) { // crow's feet
    ctx.lineWidth = 2; ctx.strokeStyle = `rgba(90,60,38,${0.35 * p.squint})`;
    const dir = c === LM.eyeL ? -1 : 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + dir * rx, y + i * 5);
      ctx.lineTo(x + dir * (rx + 20), y + i * 11); ctx.stroke();
    }
  }
}
function drawBrow(c, p, side) {
  const x = c.x * W, y = c.y * H - 44;
  const raise = p.browRaise * 16 + (side < 0 ? p.browOne * 22 : p.browOne * -4);
  const furrow = p.browFurrow * 10;
  ctx.strokeStyle = "rgba(74,50,30,.88)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 42, y - raise * 0.4 + furrow * (side < 0 ? 0.4 : 1));
  ctx.quadraticCurveTo(x, y - 12 - raise, x + 42, y - raise * 0.4 + furrow * (side < 0 ? 1 : 0.4));
  ctx.stroke();
}
function drawMouth(p, now) {
  const x = LM.mouth.x * W, y = LM.mouth.y * H;
  skinPatch(x, y, 86, 46, 0.62);
  ctx.lineCap = "round";
  if (p.mouthOpen > 0.08) {
    const w = 34 + p.mouthOpen * 22, h = 12 + p.mouthOpen * 46;
    ctx.fillStyle = "#5e2a22";
    ctx.beginPath(); ctx.ellipse(x, y + h * 0.25, w, h, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e9e0cd";
    ctx.beginPath(); ctx.ellipse(x, y + h * 0.25 - h * 0.72, w * 0.8, h * 0.3, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#a85a52";
    ctx.beginPath(); ctx.ellipse(x, y + h * 0.25 + h * 0.62, w * 0.62, h * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  } else if (p.pout > 0.08) {
    const r = 13 + p.pout * 9;
    ctx.fillStyle = "#9c5a4a";
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6e3a30";
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.42, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(90,55,38,.5)"; ctx.lineWidth = 2.5;
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(x + s * (r + 8), y - 8); ctx.quadraticCurveTo(x + s * (r + 22), y, x + s * (r + 8), y + 10); ctx.stroke(); });
  } else {
    const w = 58 + p.grin * 26;
    const lift = p.grin * 14 + p.suppress * 4;
    ctx.strokeStyle = "rgba(110,58,44,.92)"; ctx.lineWidth = 5;
    ctx.beginPath();
    if (p.suppress > 0.3) { // wavy held-back laugh
      const amp = 5 * p.suppress, f = now / 55;
      ctx.moveTo(x - w, y - lift * 0.4);
      for (let i = 1; i <= 12; i++) ctx.lineTo(x - w + (2 * w * i) / 12, y - lift * 0.4 + Math.sin(f + i * 1.6) * amp);
    } else {
      ctx.moveTo(x - w, y - lift);
      ctx.quadraticCurveTo(x, y + 10 + p.grin * 12, x + w, y - lift);
    }
    ctx.stroke();
    if (p.grin > 0.3) { // teeth hint
      ctx.fillStyle = `rgba(238,230,214,${0.75 * p.grin})`;
      ctx.beginPath(); ctx.ellipse(x, y + 4, w * 0.62, 9 * p.grin, 0, 0, Math.PI); ctx.fill();
    }
  }
  if (p.tongue > 0.05) {
    const tw = 30 * p.tongue, th = 58 * p.tongue, ty = y + 8;
    ctx.fillStyle = "#c06a68";
    ctx.beginPath();
    ctx.moveTo(x - tw, ty);
    ctx.quadraticCurveTo(x - tw, ty + th, x, ty + th);
    ctx.quadraticCurveTo(x + tw, ty + th, x + tw, ty);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(130,60,58,.65)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, ty + 8); ctx.lineTo(x, ty + th - 12); ctx.stroke();
  }
}
function drawFaceDetails(p, now) {
  // cheeks
  if (p.cheek > 0.05) {
    [[0.345, 0.5], [0.655, 0.49]].forEach(([cx, cy]) => {
      const g = ctx.createRadialGradient(cx * W, cy * H, 4, cx * W, cy * H, 74);
      g.addColorStop(0, `rgba(198,110,92,${0.34 * p.cheek})`); g.addColorStop(1, "rgba(198,110,92,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx * W, cy * H, 74, 0, Math.PI * 2); ctx.fill();
    });
  }
  // forehead wrinkles + nose scrunch + nasolabial folds: the "muscle" lines
  ctx.strokeStyle = "rgba(96,64,40,.55)"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
  const wrinkle = Math.max(p.browRaise, p.browFurrow, p.noseScrunch);
  if (wrinkle > 0.15) {
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = wrinkle * (0.5 - i * 0.12);
      ctx.beginPath();
      ctx.moveTo(W * 0.36, H * (0.245 + i * 0.028));
      ctx.quadraticCurveTo(W * 0.5, H * (0.232 + i * 0.028), W * 0.64, H * (0.24 + i * 0.028));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (p.noseScrunch > 0.1) {
    ctx.globalAlpha = p.noseScrunch * 0.7;
    [-1, 1].forEach(s => {
      ctx.beginPath();
      ctx.moveTo(LM.nose.x * W + s * 12, H * 0.475);
      ctx.quadraticCurveTo(LM.nose.x * W + s * 40, H * 0.5, LM.nose.x * W + s * 30, H * 0.535);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  const fold = Math.max(p.cheek, p.grin, p.suppress);
  if (fold > 0.15) {
    ctx.globalAlpha = fold * 0.55;
    [-1, 1].forEach(s => {
      ctx.beginPath();
      ctx.moveTo(LM.mouth.x * W + s * 52, LM.mouth.y * H - 34);
      ctx.quadraticCurveTo(LM.mouth.x * W + s * 78, LM.mouth.y * H - 6, LM.mouth.x * W + s * 62, LM.mouth.y * H + 26);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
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
  for (let i = 0; i < slices; i++) {
    const sy = i * sh, yn = sy / H;
    const mouthPull = Math.exp(-Math.pow((yn - 0.62) / 0.07, 2)) * (p.grin * 5 - p.pout * 4);
    const cheekPull = Math.exp(-Math.pow((yn - 0.5) / 0.09, 2)) * p.cheek * 3;
    const jitter = p.shake ? Math.sin(now / 47 + i * 1.7) * 2.2 * p.shake : 0;
    ctx.drawImage(img, 0, sy, W, sh + 1, mouthPull + cheekPull + jitter - 6, sy, W + 12, sh + 1);
  }
  const blink = now < state.blinkUntil ? Math.sin(Math.min(1, (state.blinkUntil - now) / 170) * Math.PI) : 0;
  if (now > state.blinkAt) { state.blinkUntil = now + 170; state.blinkAt = now + 2400 + Math.random() * 2800; }
  drawFaceDetails(p, now);
  drawEye(LM.eyeL, p, blink); drawEye(LM.eyeR, p, blink);
  drawBrow(LM.eyeL, p, -1); drawBrow(LM.eyeR, p, 1);
  drawMouth(p, now);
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
