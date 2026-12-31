import { SUBJECTS, STUDY_PHASES, INTERVIEW_NOTE } from './data/study-plan.js';
import { STUDY_GUIDES } from './data/guides.js';
import { PAST_ESSAYS, POST_EXAM_LINKS } from './data/essays.js';
import { AI_PREDICTIONS } from './data/ai-predictions.js';
import { MCQ_BANK } from './data/mcq-bank.js';
import { CHAPTER_FABLES, WEEKLY_PODCASTS } from './data/fables-podcasts.js';
import { KnowledgeConstellation } from './three-scene.js';
import { PodcastEngine } from './podcast.js';

const STORAGE_KEY = 'postsec116_state_v1';

const defaultState = {
  theme: 'dark',
  enable3D: true,
  doneTasks: {},
  readGuides: {},
  weakItems: {},
  essayDrafts: {},
  shortEssay: { promptIdx: 0, p1: '', p2: '', p3: '' },
  quiz: { answered: 0, correct: 0, streak: 0, wrongIds: [] },
};

const SHORT_PROMPTS = [
  '【短文題 1】論數位時代的「信任」與「溫度」（請以 450～600 字論述科技便利下如何守護民眾信賴）',
  '【短文題 2】面對詐騙橫行，金融與資訊從業人員的責任（450～600 字）',
  '【短文題 3】傳統與創新並進（論百年老店如何在數位浪潮中蛻變，450～600 字）',
  '【短文題 4】細節決定成敗（從系統維運或日常服務談專注與嚴謹，450～600 字）',
];

let state = loadState();
let currentTab = 'dashboard';
let activeGuideSubject = 'all';
let activeEssaySubject = 'all';
let activePhaseId = STUDY_PHASES[0].id;
let constellation = null;

let quizSession = { mode: 'random10', questions: [], index: 0, answeredCurrent: false, selectedIdx: null, sessionCorrect: 0 };
let pomo = { minutes: 25, secondsLeft: 25 * 60, running: false, timerId: null };

const RATES = [0.82, 0.88, 0.96, 1.1];
const podcast = new PodcastEngine((snap, err) => {
  if (err === 'unsupported') return showToast('此瀏覽器不支援語音合成');
  syncPodcastDock(snap);
});

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(defaultState),
      ...parsed,
      quiz: { ...defaultState.quiz, ...(parsed.quiz || {}) },
      shortEssay: { ...defaultState.shortEssay, ...(parsed.shortEssay || {}) },
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2400);
}

function daysUntil(dateStr) {
  const target = new Date(dateStr + 'T00:00:00+08:00');
  const now = new Date();
  return Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
}

function calcOverallPlanProgress() {
  let total = 0, done = 0;
  STUDY_PHASES.forEach((p) => p.weeks.forEach((w) => w.tasks.forEach((t) => {
    total++;
    if (state.doneTasks[t.id]) done++;
  })));
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

function calcSubjectProgress(subjectId) {
  const guides = STUDY_GUIDES.filter((g) => g.subject === subjectId);
  if (!guides.length) return 0;
  return Math.round((guides.filter((g) => state.readGuides[g.id]).length / guides.length) * 100);
}

function syncPodcastDock(snap) {
  const dock = document.getElementById('podcastDock');
  if (!dock) return;
  if (snap.status === 'idle') { dock.classList.add('hidden'); return; }
  dock.classList.remove('hidden');
  document.getElementById('podTitle').textContent = `🎧 ${snap.title}${snap.usingMp3 ? ' [STUDIO AUDIO]' : ''}`;
  document.getElementById('podLine').textContent = snap.currentLine || snap.subtitle;
  document.getElementById('podProgress').style.width = `${snap.progressPct}%`;
  document.getElementById('podPlayPause').textContent = snap.status === 'playing' ? '⏸ 暫停' : '▶ 繼續';
  document.getElementById('podRate').textContent = `${snap.rate}x`;
  document.getElementById('podTranscript').textContent = snap.fullScript;

  const ambBtn = document.getElementById('podAmbience');
  if (ambBtn) {
    ambBtn.classList.toggle('ghost', !snap.ambienceOn);
    ambBtn.textContent = snap.ambienceOn ? '🌙 空間感開' : '🌙 空間感';
  }
  const voiceSel = document.getElementById('podVoice');
  if (voiceSel && snap.voices?.length && voiceSel.options.length !== snap.voices.length) {
    voiceSel.innerHTML = snap.voices
      .map((v) => `<option value="${escapeHtml(v.name)}" ${v.name === snap.activeVoiceName ? 'selected' : ''}>${escapeHtml(v.name.slice(0, 18))}</option>`)
      .join('');
  }
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const btn = document.getElementById('themeToggle');
  const mBtn = document.getElementById('mobileThemeToggle');
  if (btn) btn.textContent = state.theme === 'dark' ? '🌙 深色' : '☀️ 淺色';
  if (mBtn) mBtn.textContent = state.theme === 'dark' ? '🌙' : '☀️';
}

function initGlobalControls() {
  applyTheme();
  const toggleTheme = () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; saveState(); applyTheme(); };
  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
  document.getElementById('mobileThemeToggle')?.addEventListener('click', toggleTheme);

  const btn3D = document.getElementById('toggle3DBtn');
  const update3DLabel = () => { if (btn3D) btn3D.textContent = state.enable3D ? '✨ 3D開' : '🔋 3D關'; };
  update3DLabel();
  btn3D?.addEventListener('click', () => {
    state.enable3D = !state.enable3D; saveState(); update3DLabel();
    if (currentTab === 'dashboard') renderDashboard();
  });

  const doExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `postsec116-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url);
    showToast('已匯出郵局備考進度檔！');
  };
  document.getElementById('exportBtn')?.addEventListener('click', doExport);
  document.getElementById('mobileSyncBtn')?.addEventListener('click', doExport);

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn')?.addEventListener('click', () => importFile?.click());
  importFile?.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      state = { ...structuredClone(defaultState), ...JSON.parse(await f.text()) };
      saveState(); applyTheme(); renderCurrentTab(); showToast('進度匯入成功！');
    } catch { showToast('匯入失敗'); }
    e.target.value = '';
  });

  const updatePomoUI = () => {
    const m = String(Math.floor(pomo.secondsLeft / 60)).padStart(2, '0');
    const s = String(pomo.secondsLeft % 60).padStart(2, '0');
    document.getElementById('pomoDisplay').textContent = `${m}:${s}`;
    document.getElementById('pomoToggle').textContent = pomo.running ? '暫停' : '開始';
    document.getElementById('pomoMode').textContent = `${pomo.minutes}m`;
  };
  document.getElementById('pomoToggle')?.addEventListener('click', () => {
    if (pomo.running) { clearInterval(pomo.timerId); pomo.running = false; }
    else {
      pomo.running = true;
      pomo.timerId = setInterval(() => {
        if (pomo.secondsLeft > 0) { pomo.secondsLeft--; updatePomoUI(); }
        else { clearInterval(pomo.timerId); pomo.running = false; updatePomoUI(); showToast('🍅 專注完成！'); }
      }, 1000);
    }
    updatePomoUI();
  });
  document.getElementById('pomoReset')?.addEventListener('click', () => { clearInterval(pomo.timerId); pomo.running = false; pomo.secondsLeft = pomo.minutes * 60; updatePomoUI(); });
  document.getElementById('pomoMode')?.addEventListener('click', () => { clearInterval(pomo.timerId); pomo.running = false; pomo.minutes = pomo.minutes === 25 ? 50 : 25; pomo.secondsLeft = pomo.minutes * 60; updatePomoUI(); });
  updatePomoUI();

  const mcd = document.getElementById('mobileCountdown');
  if (mcd) mcd.textContent = `3/21 倒數 ${daysUntil('2027-03-21')} 天`;

  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  document.getElementById('podPlayPause')?.addEventListener('click', () => podcast.togglePause());
  document.getElementById('podStop')?.addEventListener('click', () => podcast.stop());
  document.getElementById('podAmbience')?.addEventListener('click', () => podcast.toggleAmbience());
  document.getElementById('podVoice')?.addEventListener('change', (e) => podcast.setVoice(e.target.value));
  document.getElementById('podRate')?.addEventListener('click', () => {
    const idx = RATES.indexOf(podcast.rate);
    podcast.setRate(RATES[(idx + 1) % RATES.length]);
  });
  document.getElementById('podScriptBtn')?.addEventListener('click', () => document.getElementById('podTranscript')?.classList.toggle('hidden'));

  document.addEventListener('visibilitychange', () => {
    if (!constellation) return;
    if (document.hidden) { constellation.destroy(); constellation = null; }
    else if (currentTab === 'dashboard' && state.enable3D) renderDashboard();
  });
}

function navigateToTarget(target) {
  if (!target) return;
  if (target.tab === 'guides') {
    activeGuideSubject = target.subject || 'all';
    switchTab('guides');
    if (target.id) requestAnimationFrame(() => focusCard(`gcard-${target.id}`, `gbody-${target.id}`));
  } else if (target.tab === 'essays') {
    activeEssaySubject = target.subject || 'all';
    switchTab('essays');
    if (target.id) requestAnimationFrame(() => focusCard(`ecard-${target.id}`));
  } else if (target.tab === 'ai') {
    switchTab('ai');
    if (target.id) requestAnimationFrame(() => focusCard(`aicard-${target.id}`));
  } else if (target.tab === 'quiz') {
    startQuiz(target.mode || 'random10');
    switchTab('quiz');
  }
}

function focusCard(cardId, bodyId) {
  if (bodyId) document.getElementById(bodyId)?.classList.remove('collapsed');
  const card = document.getElementById(cardId);
  if (card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    card.classList.remove('flash-focus'); void card.offsetWidth; card.classList.add('flash-focus');
  }
}

function findTaskTargetById(taskId) {
  for (const p of STUDY_PHASES) for (const w of p.weeks) for (const t of w.tasks) if (t.id === taskId) return t.target;
  return null;
}

function switchTab(tabId) {
  currentTab = tabId;
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabId}`));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderCurrentTab();
}

function renderCurrentTab() {
  if (constellation && currentTab !== 'dashboard') { constellation.destroy(); constellation = null; }
  if (currentTab === 'dashboard') renderDashboard();
  else if (currentTab === 'plan') renderPlan();
  else if (currentTab === 'guides') renderGuides();
  else if (currentTab === 'essays') renderEssays();
  else if (currentTab === 'ai') renderAI();
  else if (currentTab === 'quiz') renderQuiz();
}

// ==================== 1. Dashboard ====================
function renderDashboard() {
  const panel = document.getElementById('tab-dashboard');
  const daysExam = daysUntil('2027-03-21');
  const daysReg = daysUntil('2027-01-20');
  const planProg = calcOverallPlanProgress();
  const readDone = Object.values(state.readGuides).filter(Boolean).length;
  const quizAcc = state.quiz.answered ? Math.round((state.quiz.correct / state.quiz.answered) * 100) : 0;

  const nextTasks = [];
  for (const p of STUDY_PHASES) for (const w of p.weeks) for (const t of w.tasks) {
    if (!state.doneTasks[t.id] && nextTasks.length < 3) nextTasks.push({ ...t, weekLabel: w.label });
  }

  panel.innerHTML = `
    <div class="hero-3d-card">
      <div class="hero-info">
        <div class="hero-pill">POSTSEC 116 // 專業職(一) 資訊與資安類 80天衝刺</div>
        <h2>中華郵政招考・資訊與資安戰情室</h2>
        <p>報名 <strong>2027/01/20 ～ 02/02</strong>，初試 <strong>2027/03/21</strong>！把共同科目（郵政三法＋金融科技）刷成提款機，專業雙科與 7 月高考完美雙吃。</p>
        <div class="countdown-grid">
          <div class="countdown-box">
            <div class="countdown-label">第一試筆試（2027/03/21）</div>
            <div class="countdown-num">${daysExam} <span style="font-size:0.85rem;font-weight:400;">天</span></div>
          </div>
          <div class="countdown-box secondary">
            <div class="countdown-label">報名開放（2027/01/20～02/02）</div>
            <div class="countdown-num">${daysReg > 0 ? `${daysReg} 天後` : '報名中!'}</div>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn" id="quickQuizBtn">⚡ 刷郵政三法／金融科技</button>
          <button class="btn amber" id="quickAIBtn">🤖 金融 AI 資安押題</button>
          <button class="btn secondary" id="quickPodBtn">🎧 聽本週語音複習</button>
        </div>
      </div>
      <div class="hero-canvas-wrap">
        <canvas id="threeCanvas"></canvas>
        <div class="node-tooltip" id="nodeTooltip"></div>
        <div class="canvas-hint">${state.enable3D ? '🖱️ 拖曳旋轉 3D 星盤・點擊節點進科目' : '🔋 3D 已關閉'}</div>
      </div>
    </div>

    <div class="grid-4" style="margin-bottom:22px;">
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">📅 80天衝刺完成度</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;">${planProg.pct}%</div>
        <div class="progress-track"><div class="progress-fill" style="width:${planProg.pct}%"></div></div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">已完成 ${planProg.done} / ${planProg.total} 項</div>
      </div>
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">📚 核心講義精讀</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;">${readDone} / ${STUDY_GUIDES.length}</div>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round((readDone/STUDY_GUIDES.length)*100)}%"></div></div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">含專業雙科＋郵政三法＋口試</div>
      </div>
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">⚡ 共同科目刷題正確率</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;color:var(--emerald);">${quizAcc}%</div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">已刷 ${state.quiz.answered} 題 · 錯題 ${state.quiz.wrongIds.length} 題</div>
      </div>
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">⭐ 考前必看弱點標記</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;color:var(--accent-light);">${Object.values(state.weakItems).filter(Boolean).length}</div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">考前 14 天集中清零</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 class="card-title">🔥 今日優先衝刺任務</h3>
        ${nextTasks.length ? nextTasks.map((t) => `
          <div class="task-item">
            <input type="checkbox" data-dash-task="${t.id}" aria-label="標記完成" />
            <div class="task-link" data-jump-task="${t.id}">
              <div>
                <div class="task-text">${t.text}</div>
                <div class="task-meta">${t.weekLabel} · ${t.meta}</div>
              </div>
              ${t.target ? `<span class="task-jump-badge">${t.target.label} →</span>` : ''}
            </div>
          </div>
        `).join('') : `<p style="color:var(--emerald);font-weight:600;">🎉 80 天衝刺任務全部完成，3/21 必勝！</p>`}
        <button class="btn secondary" style="width:100%;margin-top:10px;" id="goPlanBtn">查看完整 80 天衝刺計畫 →</button>
      </div>

      <div class="card">
        <h3 class="card-title">🧭 郵局專業職(一) 5 大模組掌握度</h3>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${SUBJECTS.map((s) => {
            const pct = calcSubjectProgress(s.id);
            return `
              <div style="cursor:pointer;" data-jump-guide="${s.id}">
                <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:4px;">
                  <span><strong>${s.name}</strong> <span class="tag" style="margin-left:4px;">${s.exam}</span></span>
                  <span style="font-family:var(--font-mono);color:var(--text-secondary);">${pct}%</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${s.color};"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('quickQuizBtn')?.addEventListener('click', () => { startQuiz('random10'); switchTab('quiz'); });
  document.getElementById('quickAIBtn')?.addEventListener('click', () => switchTab('ai'));
  document.getElementById('quickPodBtn')?.addEventListener('click', () => {
    const pod = WEEKLY_PODCASTS['pw1'];
    podcast.play({ id: 'pw1', title: pod.title, subtitle: '台灣女聲・貼耳複習', script: pod.script });
  });
  document.getElementById('goPlanBtn')?.addEventListener('click', () => switchTab('plan'));
  panel.querySelectorAll('[data-dash-task]').forEach((cb) => cb.addEventListener('change', () => { state.doneTasks[cb.dataset.dashTask] = cb.checked; saveState(); renderDashboard(); }));
  panel.querySelectorAll('[data-jump-task]').forEach((el) => el.addEventListener('click', () => navigateToTarget(findTaskTargetById(el.dataset.jumpTask))));
  panel.querySelectorAll('[data-jump-guide]').forEach((el) => el.addEventListener('click', () => { activeGuideSubject = el.dataset.jumpGuide; switchTab('guides'); }));

  if (state.enable3D) {
    const canvas = document.getElementById('threeCanvas');
    const tooltip = document.getElementById('nodeTooltip');
    const subjWithProg = SUBJECTS.map((s) => ({ ...s, progress: calcSubjectProgress(s.id) }));
    if (constellation) constellation.destroy();
    constellation = new KnowledgeConstellation(canvas, tooltip, subjWithProg, (subjId) => { activeGuideSubject = subjId; switchTab('guides'); });
    constellation.init();
  }
}

// ==================== 2. 80-Day Sprint Plan ====================
function renderPlan() {
  const panel = document.getElementById('tab-plan');
  const prog = calcOverallPlanProgress();
  const phase = STUDY_PHASES.find((p) => p.id === activePhaseId) || STUDY_PHASES[0];

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>📅 中華郵政 80 天必上衝刺計畫（1/1 ～ 3/21 初試）</h2>
        <p>點左側打勾完成任務，點文字直接跳往對應講義／真題／刷題；每週右上角可聽台灣女聲貼耳複習 Podcast。</p>
      </div>
      <span class="tag emerald">完成度 ${prog.pct}% (${prog.done}/${prog.total})</span>
    </div>

    <div class="filter-bar">
      ${STUDY_PHASES.map((p, i) => `<button class="pill-btn ${p.id === phase.id ? 'active' : ''}" data-phase="${p.id}">階段 ${i + 1}：${p.badge}</button>`).join('')}
    </div>

    <div class="card" style="margin-bottom:18px;border-color:var(--border-strong);">
      <h3 class="card-title">${phase.title}</h3>
      <p style="margin:0 0 8px;font-size:0.92rem;"><strong>⏱️ 每日配置：</strong>${phase.dailyRule}</p>
      <p style="margin:0;font-size:0.92rem;color:var(--text-secondary);"><strong>🎯 本階段目標：</strong>${phase.goal}</p>
    </div>

    ${phase.weeks.map((w) => {
      const pod = WEEKLY_PODCASTS[w.id];
      return `
        <div class="card" style="margin-bottom:16px;">
          <div class="week-header-row">
            <h4 style="margin:0;color:var(--accent-light);">${w.label}</h4>
            ${pod ? `<button class="btn-xs" data-play-week="${w.id}">🎧 聽本週 Podcast</button>` : ''}
          </div>
          ${w.tasks.map((t) => {
            const checked = !!state.doneTasks[t.id];
            return `
              <div class="task-item ${checked ? 'done' : ''}">
                <input type="checkbox" data-plan-task="${t.id}" ${checked ? 'checked' : ''} aria-label="標記完成" />
                <div class="task-link" data-jump-task="${t.id}">
                  <div>
                    <div class="task-text">${t.text}</div>
                    <div class="task-meta">${t.meta}</div>
                  </div>
                  ${t.target ? `<span class="task-jump-badge">${t.target.label} →</span>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('')}

    <div class="card" style="border-left:4px solid var(--emerald);">
      <h3 class="card-title">${INTERVIEW_NOTE.title}</h3>
      <p style="margin:0;font-size:0.92rem;color:var(--text-secondary);">${INTERVIEW_NOTE.desc}</p>
    </div>
  `;

  panel.querySelectorAll('[data-phase]').forEach((b) => b.addEventListener('click', () => { activePhaseId = b.dataset.phase; renderPlan(); }));
  panel.querySelectorAll('[data-plan-task]').forEach((cb) => cb.addEventListener('change', () => { state.doneTasks[cb.dataset.planTask] = cb.checked; saveState(); renderPlan(); }));
  panel.querySelectorAll('[data-jump-task]').forEach((el) => el.addEventListener('click', () => navigateToTarget(findTaskTargetById(el.dataset.jumpTask))));
  panel.querySelectorAll('[data-play-week]').forEach((btn) => btn.addEventListener('click', () => {
    const id = btn.dataset.playWeek;
    const pod = WEEKLY_PODCASTS[id];
    if (pod) podcast.play({ id, title: pod.title, subtitle: '台灣女聲・貼耳複習', script: pod.script });
  }));
}

// ==================== 3. Study Guides ====================
function renderGuides() {
  const panel = document.getElementById('tab-guides');
  const filtered = activeGuideSubject === 'all' ? STUDY_GUIDES
    : activeGuideSubject === 'weak' ? STUDY_GUIDES.filter((g) => state.weakItems[g.id])
    : STUDY_GUIDES.filter((g) => g.subject === activeGuideSubject);

  const meta = SUBJECTS.find((s) => s.id === activeGuideSubject);

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>📚 郵局專業職(一) 全科精編講義（含小學生寓言＋語音）</h2>
        <p>涵蓋資訊系統安全管理、通訊與網路安全、郵政三法、金融科技、國英短文與第二試口試攻略。</p>
      </div>
    </div>

    <div class="filter-bar">
      <button class="pill-btn ${activeGuideSubject === 'all' ? 'active' : ''}" data-gsubj="all">全部 (${STUDY_GUIDES.length})</button>
      ${SUBJECTS.map((s) => `<button class="pill-btn ${activeGuideSubject === s.id ? 'active' : ''}" data-gsubj="${s.id}">${s.name}</button>`).join('')}
      <button class="pill-btn ${activeGuideSubject === 'weak' ? 'active' : ''}" data-gsubj="weak">⭐ 弱點標記</button>
    </div>

    ${meta ? `<div class="card" style="margin-bottom:16px;border-left:4px solid ${meta.color};"><strong>${meta.name}（${meta.exam}）：</strong><span style="color:var(--text-secondary);">${meta.tip}</span></div>` : ''}

    ${filtered.length ? filtered.map((g) => {
      const isRead = !!state.readGuides[g.id];
      const isWeak = !!state.weakItems[g.id];
      const subj = SUBJECTS.find((s) => s.id === g.subject);
      return `
        <article class="guide-card" id="gcard-${g.id}">
          <div class="guide-header" data-toggle-guide="${g.id}">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                <span class="tag">${subj?.name || ''}</span>
                <span class="tag amber">${'★'.repeat(g.stars)} 必考</span>
                ${g.tags.map((tg) => `<span class="tag cyan">${tg}</span>`).join('')}
                ${isRead ? `<span class="tag emerald">✓ 已精讀</span>` : ''}
              </div>
              <h3 style="margin:0;font-size:1.06rem;">${g.title}</h3>
            </div>
            <span style="font-size:1.2rem;color:var(--text-muted);">▾</span>
          </div>
          <div class="guide-body" id="gbody-${g.id}">
            <p style="color:var(--text-secondary);margin-top:14px;">${g.summary}</p>
            ${CHAPTER_FABLES[g.id] ? `
              <div class="fable-box">
                <div class="fable-header">
                  <span class="fable-title">📖 寓言故事（小學生也懂）：${CHAPTER_FABLES[g.id].title}</span>
                  <button class="btn-xs" data-play-guide="${g.id}">🔊 聽故事＆口訣</button>
                </div>
                <p class="fable-text">${CHAPTER_FABLES[g.id].story}</p>
              </div>
            ` : ''}
            ${g.sections.map((sec) => `
              <h4>${sec.heading}</h4>
              ${sec.points ? `<ul>${sec.points.map((pt) => `<li>${pt}</li>`).join('')}</ul>` : ''}
              ${sec.table ? `<div style="overflow-x:auto;"><table class="compare-table"><thead><tr>${sec.table.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${sec.table.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
            `).join('')}
            ${g.workedExample ? `<div class="worked-example-box"><div class="worked-example-title">📐 手把手實戰例題：${g.workedExample.title}</div><pre>${escapeHtml(g.workedExample.steps)}</pre></div>` : ''}
            ${g.id === 'cneng-1' ? renderShortEssayWorkshop() : ''}
            <div class="mnemonic-box">${g.mnemonic}</div>
            <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
              <button class="btn ${isRead ? 'emerald' : 'secondary'}" data-mark-read="${g.id}">${isRead ? '✓ 已完成精讀' : '標記為已讀'}</button>
              <button class="btn ${isWeak ? 'amber' : 'secondary'}" data-mark-weak="${g.id}">${isWeak ? '⭐ 已加入弱點清單' : '☆ 標記為弱點複習'}</button>
            </div>
          </div>
        </article>
      `;
    }).join('') : `<div class="card"><p style="margin:0;color:var(--text-secondary);">目前沒有弱點標記。</p></div>`}
  `;

  panel.querySelectorAll('[data-gsubj]').forEach((b) => b.addEventListener('click', () => { activeGuideSubject = b.dataset.gsubj; renderGuides(); }));
  panel.querySelectorAll('[data-toggle-guide]').forEach((h) => h.addEventListener('click', () => document.getElementById(`gbody-${h.dataset.toggleGuide}`)?.classList.toggle('collapsed')));
  panel.querySelectorAll('[data-mark-read]').forEach((b) => b.addEventListener('click', () => { state.readGuides[b.dataset.markRead] = !state.readGuides[b.dataset.markRead]; saveState(); renderGuides(); }));
  panel.querySelectorAll('[data-mark-weak]').forEach((b) => b.addEventListener('click', () => { state.weakItems[b.dataset.markWeak] = !state.weakItems[b.dataset.markWeak]; saveState(); renderGuides(); }));
  panel.querySelectorAll('[data-play-guide]').forEach((b) => b.addEventListener('click', () => {
    const g = STUDY_GUIDES.find((x) => x.id === b.dataset.playGuide);
    const f = CHAPTER_FABLES[b.dataset.playGuide];
    if (!g || !f) return;
    podcast.play({ id: g.id, title: g.title, subtitle: f.title, script: `嗨…聽我說個小故事喔，${f.title}。${f.story} 最後偷偷複習口訣啦…${g.mnemonic.replace(/^💡\s*/, '')}` });
  }));

  document.getElementById('nextShortPromptBtn')?.addEventListener('click', () => {
    state.shortEssay.promptIdx = ((state.shortEssay.promptIdx || 0) + 1) % SHORT_PROMPTS.length;
    saveState(); renderGuides();
  });
  document.getElementById('copyShortEssayBtn')?.addEventListener('click', async () => {
    const se = state.shortEssay || {};
    const full = [se.p1, se.p2, se.p3].filter(Boolean).join('\n\n');
    if (!full) return showToast('請先輸入短文再複製喔！');
    try { await navigator.clipboard.writeText(`${SHORT_PROMPTS[se.promptIdx || 0]}\n\n${full}`); showToast('已複製短文！可直接貼給 AI 幫你批改 ✅'); } catch {}
  });
  panel.querySelectorAll('[data-se-para]').forEach((ta) => ta.addEventListener('input', () => {
    state.shortEssay[ta.dataset.sePara] = ta.value; saveState();
    const se = state.shortEssay;
    const len = ((se.p1 || '') + (se.p2 || '') + (se.p3 || '')).replace(/\s/g, '').length;
    const lbl = document.getElementById('seCountLabel');
    const bar = document.getElementById('seCountBar');
    if (lbl) lbl.textContent = `目前字數：${len} 字（${len >= 450 ? '✅ 已達 450～600 字郵局短文標準！' : `距離 450 字還差 ${450 - len} 字`}）`;
    if (bar) bar.style.width = `${Math.min(100, Math.round((len / 550) * 100))}%`;
  }));
}

function renderShortEssayWorkshop() {
  const se = state.shortEssay || { promptIdx: 0, p1: '', p2: '', p3: '' };
  const len = ((se.p1 || '') + (se.p2 || '') + (se.p3 || '')).replace(/\s/g, '').length;
  return `
    <div class="essay-workshop">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <strong style="color:var(--accent-light);">📝 郵局 30 分鐘短文快寫練筆器（目標 450～600 字）</strong>
        <div style="display:flex;gap:6px;">
          <button class="btn-xs ghost" id="nextShortPromptBtn">🎲 換一題模擬短文</button>
          <button class="btn-xs" id="copyShortEssayBtn">📋 複製給 AI 批改</button>
        </div>
      </div>
      <div class="essay-prompt-box">${SHORT_PROMPTS[se.promptIdx || 0]}</div>
      <div id="seCountLabel" style="font-family:var(--font-mono);font-size:0.8rem;color:var(--accent-light);margin-bottom:4px;">目前字數：${len} 字（${len >= 450 ? '✅ 已達 450～600 字郵局短文標準！' : `距離 450 字還差 ${450 - len} 字`}）</div>
      <div class="progress-track" style="margin-bottom:12px;"><div class="progress-fill" id="seCountBar" style="width:${Math.min(100, Math.round((len / 550) * 100))}%"></div></div>
      <div class="essay-para-grid">
        <div><div class="task-meta">一段：破題立論 (100字)</div><textarea data-se-para="p1" placeholder="開門見山回應題意，點出關鍵字...">${escapeHtml(se.p1 || '')}</textarea></div>
        <div><div class="task-meta">二段：實例論述 (250字)</div><textarea data-se-para="p2" placeholder="套用你的工程師／數位防詐／服務長輩實例...">${escapeHtml(se.p2 || '')}</textarea></div>
        <div style="grid-column:1 / -1;"><div class="task-meta">三段：扣回郵政精神收尾 (150字)</div><textarea data-se-para="p3" placeholder="連結中華郵政「可靠、親切、效率、創新」核心價值收尾...">${escapeHtml(se.p3 || '')}</textarea></div>
      </div>
    </div>
  `;
}

// ==================== 4. Essays ====================
function renderEssays() {
  const panel = document.getElementById('tab-essays');
  const filtered = activeEssaySubject === 'all' ? PAST_ESSAYS
    : activeEssaySubject === 'mock' ? PAST_ESSAYS.filter((e) => e.isMock)
    : PAST_ESSAYS.filter((e) => e.subject === activeEssaySubject);
  const mockCount = PAST_ESSAYS.filter((e) => e.isMock).length;

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>✍️ 專業雙科非選申論 ＆ 2027 命題模擬題</h2>
        <p>收錄郵局專業職(一)高頻非選題＋依講義揣測命題老師思維的實務模擬題！支援遮蔽答案自測與草稿自動儲存。</p>
      </div>
    </div>
    <div class="card" style="margin-bottom:18px;border-left:4px solid var(--accent);">
      ${POST_EXAM_LINKS.map((l) => `<a href="${l.url}" target="_blank" rel="noopener noreferrer" style="font-weight:700;">🔗 ${l.title} ↗</a><div style="font-size:0.84rem;color:var(--text-secondary);margin-top:4px;">${l.note}</div>`).join('')}
    </div>
    <div class="filter-bar">
      <button class="pill-btn ${activeEssaySubject === 'all' ? 'active' : ''}" data-esubj="all">全部 (${PAST_ESSAYS.length})</button>
      <button class="pill-btn ${activeEssaySubject === 'mock' ? 'active' : ''}" data-esubj="mock">🎯 2027 命題模擬 (${mockCount})</button>
      <button class="pill-btn ${activeEssaySubject === 'syssec' ? 'active' : ''}" data-esubj="syssec">資訊系統安全管理概要</button>
      <button class="pill-btn ${activeEssaySubject === 'netsec' ? 'active' : ''}" data-esubj="netsec">通訊與網路安全概要</button>
      <button class="pill-btn ${activeEssaySubject === 'interview' ? 'active' : ''}" data-esubj="interview">口試情境應變</button>
    </div>
    ${filtered.map((e) => `
      <article class="essay-card" id="ecard-${e.id}">
        <div style="display:flex;gap:8px;flex-wrap:wrap;"><span class="tag emerald">${e.year}</span><span class="tag amber">${e.score}</span></div>
        <h3 style="margin:10px 0 6px;">${e.title}</h3>
        <div class="essay-question">${e.question}</div>
        <div style="font-size:0.86rem;color:var(--accent-light);margin-bottom:10px;"><strong>💡 得分策略：</strong>${e.strategy}</div>
        <div class="keywords-box">${e.keywords.map((k) => `<span class="tag cyan">${k}</span>`).join('')}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn" data-reveal="${e.id}">👁️ 展開／遮蔽高分擬答</button>
          <button class="btn secondary" data-toggle-draft="${e.id}">📝 手打練筆區</button>
        </div>
        <div class="essay-answer hidden" id="ans-${e.id}">${escapeHtml(e.answer)}</div>
        <div id="draft-wrap-${e.id}" style="display:none;"><textarea class="practice-textarea" data-draft-id="${e.id}" placeholder="試著默寫大綱與關鍵字（自動儲存）...">${escapeHtml(state.essayDrafts[e.id] || '')}</textarea></div>
      </article>
    `).join('')}
  `;

  panel.querySelectorAll('[data-esubj]').forEach((b) => b.addEventListener('click', () => { activeEssaySubject = b.dataset.esubj; renderEssays(); }));
  panel.querySelectorAll('[data-reveal]').forEach((b) => b.addEventListener('click', () => document.getElementById(`ans-${b.dataset.reveal}`)?.classList.toggle('hidden')));
  panel.querySelectorAll('[data-toggle-draft]').forEach((b) => b.addEventListener('click', () => { const w = document.getElementById(`draft-wrap-${b.dataset.toggleDraft}`); if (w) w.style.display = w.style.display === 'none' ? 'block' : 'none'; }));
  panel.querySelectorAll('[data-draft-id]').forEach((ta) => ta.addEventListener('input', () => { state.essayDrafts[ta.dataset.draftId] = ta.value; saveState(); }));
}

// ==================== 5. AI Predictions ====================
function renderAI() {
  const panel = document.getElementById('tab-ai');
  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>🤖 2027 金融 AI 與郵政資安必考押題</h2>
        <p>緊扣行動郵局 API、AI 防詐、OWASP LLM、Deepfake 視訊核身與後量子密碼遷移。</p>
      </div>
    </div>
    ${AI_PREDICTIONS.map((item) => `
      <article class="essay-card" id="aicard-${item.id}" style="border-color:var(--border-strong);">
        <div style="display:flex;gap:8px;flex-wrap:wrap;"><span class="tag rose">🔥 命題機率 ${item.prob}</span>${item.subjects.map((s) => `<span class="tag amber">${s}</span>`).join('')}</div>
        <h3 style="margin:10px 0 6px;">${item.title}</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);margin:0 0 12px;"><strong>📌 必考理由：</strong>${item.whyHot}</p>
        <div class="essay-question" style="background:var(--bg-elevated);padding:12px 14px;border:1px solid var(--border);">${item.question}</div>
        <div class="keywords-box">${item.keywords.map((k) => `<span class="tag cyan">${k}</span>`).join('')}</div>
        <button class="btn amber" data-ai-reveal="${item.id}">👁️ 展開／遮蔽高分擬答</button>
        <div class="essay-answer hidden" id="ai-ans-${item.id}">${escapeHtml(item.answer)}</div>
      </article>
    `).join('')}
  `;
  panel.querySelectorAll('[data-ai-reveal]').forEach((b) => b.addEventListener('click', () => document.getElementById(`ai-ans-${b.dataset.aiReveal}`)?.classList.toggle('hidden')));
}

// ==================== 6. Quiz ====================
function startQuiz(mode) {
  let pool = [];
  if (mode === 'random10') pool = [...MCQ_BANK].sort(() => Math.random() - 0.5).slice(0, 10);
  else if (mode === 'wrong') pool = MCQ_BANK.filter((q) => state.quiz.wrongIds.includes(q.id));
  else pool = MCQ_BANK.filter((q) => q.category === mode);
  quizSession = { mode, questions: pool, index: 0, answeredCurrent: false, selectedIdx: null, sessionCorrect: 0 };
}

function renderQuiz() {
  const panel = document.getElementById('tab-quiz');
  if (!quizSession.questions.length && quizSession.mode !== 'wrong') startQuiz('random10');

  const countBy = (cat) => MCQ_BANK.filter((x) => x.category === cat).length;
  const modes = [
    { id: 'random10', label: `🎲 隨機 10 題（全庫 ${MCQ_BANK.length} 題）` },
    { id: 'postlaw', label: `📮 郵政三法 (${countBy('postlaw')})` },
    { id: 'fintech', label: `💳 金融科技 (${countBy('fintech')})` },
    { id: 'eng', label: `🔤 郵政英文 (${countBy('eng')})` },
    { id: 'wrong', label: `🔁 錯題重練 (${state.quiz.wrongIds.length})` },
  ];

  const isDone = quizSession.questions.length > 0 && quizSession.index >= quizSession.questions.length;
  const q = !isDone ? quizSession.questions[quizSession.index] : null;

  panel.innerHTML = `
    <div class="quiz-container">
      <div class="section-header">
        <div>
          <h2>⚡ 共同科目通勤互動刷題（郵政三法 × 金融科技 × 英文）</h2>
          <p>占筆試 40% 的必勝提款機！目標考前把錯題重練區刷到 0 題。</p>
        </div>
        <div style="display:flex;gap:8px;"><span class="tag emerald">連對 ${state.quiz.streak} 題</span><span class="tag cyan">累計 ${state.quiz.answered} 題</span></div>
      </div>
      <div class="filter-bar">${modes.map((m) => `<button class="pill-btn ${quizSession.mode === m.id ? 'active' : ''}" data-qmode="${m.id}">${m.label}</button>`).join('')}</div>
      ${!quizSession.questions.length ? `
        <div class="card" style="text-align:center;padding:34px 20px;">
          <h3>🎉 錯題區是空的！</h3>
          <button class="btn" id="restartRandomBtn">🎲 開始隨機 10 題</button>
        </div>
      ` : isDone ? `
        <div class="card" style="text-align:center;padding:34px 20px;">
          <div style="font-size:2.2rem;">🏆</div>
          <h3>本輪完成！答對 ${quizSession.sessionCorrect} / ${quizSession.questions.length} 題（${Math.round((quizSession.sessionCorrect / quizSession.questions.length) * 100)}%）</h3>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:14px;">
            <button class="btn" id="replayModeBtn">再刷一輪</button>
            ${state.quiz.wrongIds.length ? `<button class="btn amber" id="goWrongBtn">🔁 重練錯題 (${state.quiz.wrongIds.length})</button>` : ''}
          </div>
        </div>
      ` : `
        <div class="card">
          <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
            <span class="tag">${q.catLabel}</span>
            <span style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-secondary);">第 ${quizSession.index + 1} / ${quizSession.questions.length} 題</span>
          </div>
          <div class="progress-track" style="margin-bottom:16px;"><div class="progress-fill" style="width:${Math.round(((quizSession.index + 1) / quizSession.questions.length) * 100)}%"></div></div>
          <h3 style="font-size:1.08rem;line-height:1.65;margin:0 0 16px;">${q.q}</h3>
          ${q.options.map((opt, idx) => {
            let cls = '';
            if (quizSession.answeredCurrent) { if (idx === q.ans) cls = 'correct'; else if (idx === quizSession.selectedIdx) cls = 'wrong'; }
            return `<button class="quiz-option ${cls}" data-opt="${idx}" ${quizSession.answeredCurrent ? 'disabled' : ''}><strong style="color:var(--accent-light);">${['A','B','C','D'][idx]}.</strong><span>${opt}</span></button>`;
          }).join('')}
          ${quizSession.answeredCurrent ? `<div class="quiz-explain"><strong>${quizSession.selectedIdx === q.ans ? '✅ 答對了！' : '❌ 答錯囉（已收入錯題本）'}</strong><br/>${q.explain}</div><button class="btn" style="width:100%;margin-top:14px;" id="nextQBtn">${quizSession.index + 1 < quizSession.questions.length ? '下一題 →' : '看本輪成績 →'}</button>` : ''}
        </div>
      `}
    </div>
  `;

  panel.querySelectorAll('[data-qmode]').forEach((b) => b.addEventListener('click', () => { startQuiz(b.dataset.qmode); renderQuiz(); }));
  panel.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => {
    if (quizSession.answeredCurrent) return;
    const idx = Number(b.dataset.opt);
    const currQ = quizSession.questions[quizSession.index];
    quizSession.answeredCurrent = true; quizSession.selectedIdx = idx;
    state.quiz.answered++;
    if (idx === currQ.ans) { state.quiz.correct++; state.quiz.streak++; quizSession.sessionCorrect++; state.quiz.wrongIds = state.quiz.wrongIds.filter((id) => id !== currQ.id); }
    else { state.quiz.streak = 0; if (!state.quiz.wrongIds.includes(currQ.id)) state.quiz.wrongIds.push(currQ.id); }
    saveState(); renderQuiz();
  }));
  document.getElementById('nextQBtn')?.addEventListener('click', () => { quizSession.index++; quizSession.answeredCurrent = false; quizSession.selectedIdx = null; renderQuiz(); });
  document.getElementById('restartRandomBtn')?.addEventListener('click', () => { startQuiz('random10'); renderQuiz(); });
  document.getElementById('replayModeBtn')?.addEventListener('click', () => { startQuiz(quizSession.mode); renderQuiz(); });
  document.getElementById('goWrongBtn')?.addEventListener('click', () => { startQuiz('wrong'); renderQuiz(); });
}

function escapeHtml(str) {
  return String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

initGlobalControls();
renderDashboard();
