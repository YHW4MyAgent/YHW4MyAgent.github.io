import { SUBJECTS, STUDY_PHASES, LOCAL_EXAM_NOTE } from './data/study-plan.js';
import { STUDY_GUIDES } from './data/guides.js';
import { PAST_ESSAYS, MOEX_DOWNLOAD_LINKS } from './data/essays.js';
import { AI_PREDICTIONS } from './data/ai-predictions.js';
import { MCQ_BANK } from './data/mcq-bank.js';
import { CHAPTER_FABLES, WEEKLY_PODCASTS } from './data/fables-podcasts.js';
import { KnowledgeConstellation } from './three-scene.js';
import { PodcastEngine } from './podcast.js';

const STORAGE_KEY = 'infogov116_state_v1';

const defaultState = {
  theme: 'dark',
  enable3D: true,
  doneTasks: {},
  readGuides: {},
  weakItems: {},
  essayDrafts: {},
  chineseEssay: { promptIdx: 0, p1: '', p2: '', p3: '', p4: '' },
  quiz: {
    answered: 0,
    correct: 0,
    streak: 0,
    wrongIds: [],
  },
};

const CHINESE_PROMPTS = [
  '【模擬題 1】論數位時代的「慢」與「溫度」（請結合自身經驗，論述在追求效率的現代社會中，為何仍需保留傾聽與人文關懷）',
  '【模擬題 2】變與不變（面對人工智慧與科技劇變，身為公部門與專業工作者，應如何拿捏創新與堅守的原則？）',
  '【模擬題 3】從挫折中鍛造韌性（論面對突發危機與失敗時，冷靜排查與未雨綢繆的重要性）',
  '【模擬題 4】專業與謙卑（在高度分工的時代，如何兼顧技術深耕與跨領域溝通合作？）',
  '【模擬題 5】看不見的基礎工程（論日常細節、制度維護與默默耕耘的價值）',
];

const CHINESE_MATERIALS = [
  { title: '素材 A｜慢下來的系統上線', tags: '傾聽・溫度・同理心', text: '團隊開發便民系統追求最炫功能與速度，卻發現長輩因字體小、流程繁瑣而卻步。後來走進第一線傾聽需求並簡化介面，體悟「科技的價值不在冰冷程式碼，而在於接住最需要幫助的人」。' },
  { title: '素材 B｜深夜除錯與系統備援', tags: '韌性・細節・面對挫折', text: '面對突發系統異常，慌亂只會擴大災情；唯有冷靜逐行排查日誌、建立容錯與備援機制，才能在危機中穩住陣腳，把每次失敗化為下一次更堅固的防線。' },
  { title: '素材 C｜AI 浪潮下的判斷初心', tags: '變與不變・專業・倫理', text: '生成式 AI 能在數秒產出程式碼與文章，但真正承擔責任、衡量公眾利益與倫理界線的仍是人類。「工具在變，但追求真理與服務他人的初心不變」。' },
];

let state = loadState();
let currentTab = 'dashboard';
let activeGuideSubject = 'all';
let activeEssaySubject = 'all';
let activePhaseId = STUDY_PHASES[0].id;
let constellation = null;

// Quiz session runtime state
let quizSession = {
  mode: 'random10',
  questions: [],
  index: 0,
  answeredCurrent: false,
  selectedIdx: null,
  sessionCorrect: 0,
};

// Pomodoro runtime state
let pomo = {
  minutes: 25,
  secondsLeft: 25 * 60,
  running: false,
  timerId: null,
};

// Podcast engine singleton
const RATES = [0.82, 0.88, 0.96, 1.1];
const podcast = new PodcastEngine((snap, err) => {
  if (err === 'unsupported') {
    showToast('此瀏覽器不支援語音合成（建議使用 Chrome / Safari / Edge）');
    return;
  }
  syncPodcastDock(snap);
});

function syncPodcastDock(snap) {
  const dock = document.getElementById('podcastDock');
  if (!dock) return;
  if (snap.status === 'idle') {
    dock.classList.add('hidden');
    return;
  }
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

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(defaultState),
      ...parsed,
      quiz: { ...defaultState.quiz, ...(parsed.quiz || {}) },
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('localStorage save failed', e);
  }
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
  const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

function calcOverallPlanProgress() {
  let total = 0;
  let done = 0;
  STUDY_PHASES.forEach((p) =>
    p.weeks.forEach((w) =>
      w.tasks.forEach((t) => {
        total++;
        if (state.doneTasks[t.id]) done++;
      })
    )
  );
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

function calcSubjectProgress(subjectId) {
  const guides = STUDY_GUIDES.filter((g) => g.subject === subjectId);
  if (!guides.length) return 0;
  const readCount = guides.filter((g) => state.readGuides[g.id]).length;
  return Math.round((readCount / guides.length) * 100);
}

// ==================== Theme & Utility Controls ====================
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const btn = document.getElementById('themeToggle');
  const mBtn = document.getElementById('mobileThemeToggle');
  if (btn) btn.textContent = state.theme === 'dark' ? '🌙 深色' : '☀️ 淺色';
  if (mBtn) mBtn.textContent = state.theme === 'dark' ? '🌙' : '☀️';
}

function initGlobalControls() {
  applyTheme();

  const toggleTheme = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
  };
  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
  document.getElementById('mobileThemeToggle')?.addEventListener('click', toggleTheme);

  const btn3D = document.getElementById('toggle3DBtn');
  const update3DLabel = () => {
    if (btn3D) btn3D.textContent = state.enable3D ? '✨ 3D開' : '🔋 3D關';
  };
  update3DLabel();
  btn3D?.addEventListener('click', () => {
    state.enable3D = !state.enable3D;
    saveState();
    update3DLabel();
    if (currentTab === 'dashboard') renderDashboard();
    showToast(state.enable3D ? '已開啟 Three.js 3D 知識星圖' : '已切換省電模式（關閉 3D）');
  });

  // Export / Import JSON
  const doExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infogov116-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已匯出學習進度檔，可傳到手機匯入同步！');
  };
  document.getElementById('exportBtn')?.addEventListener('click', doExport);
  document.getElementById('mobileSyncBtn')?.addEventListener('click', doExport);

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn')?.addEventListener('click', () => importFile?.click());
  importFile?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      state = { ...structuredClone(defaultState), ...parsed };
      saveState();
      applyTheme();
      renderCurrentTab();
      showToast('學習進度匯入成功！');
    } catch {
      showToast('匯入失敗：檔案格式不正確');
    }
    e.target.value = '';
  });

  // Pomodoro
  const updatePomoUI = () => {
    const m = String(Math.floor(pomo.secondsLeft / 60)).padStart(2, '0');
    const s = String(pomo.secondsLeft % 60).padStart(2, '0');
    const disp = document.getElementById('pomoDisplay');
    const tog = document.getElementById('pomoToggle');
    const mode = document.getElementById('pomoMode');
    if (disp) disp.textContent = `${m}:${s}`;
    if (tog) tog.textContent = pomo.running ? '暫停' : '開始';
    if (mode) mode.textContent = `${pomo.minutes}m`;
  };
  document.getElementById('pomoToggle')?.addEventListener('click', () => {
    if (pomo.running) {
      clearInterval(pomo.timerId);
      pomo.running = false;
    } else {
      pomo.running = true;
      pomo.timerId = setInterval(() => {
        if (pomo.secondsLeft > 0) {
          pomo.secondsLeft--;
          updatePomoUI();
        } else {
          clearInterval(pomo.timerId);
          pomo.running = false;
          updatePomoUI();
          showToast('🍅 專注時段完成！起身喝水休息 5 分鐘吧！');
        }
      }, 1000);
    }
    updatePomoUI();
  });
  document.getElementById('pomoReset')?.addEventListener('click', () => {
    clearInterval(pomo.timerId);
    pomo.running = false;
    pomo.secondsLeft = pomo.minutes * 60;
    updatePomoUI();
  });
  document.getElementById('pomoMode')?.addEventListener('click', () => {
    clearInterval(pomo.timerId);
    pomo.running = false;
    pomo.minutes = pomo.minutes === 25 ? 50 : 25;
    pomo.secondsLeft = pomo.minutes * 60;
    updatePomoUI();
  });
  updatePomoUI();

  // Mobile header countdown
  const d = daysUntil('2027-07-02');
  const mcd = document.getElementById('mobileCountdown');
  if (mcd) mcd.textContent = `高考倒數 ${d} 天`;

  // Navigation switching
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Podcast dock controls
  document.getElementById('podPlayPause')?.addEventListener('click', () => podcast.togglePause());
  document.getElementById('podStop')?.addEventListener('click', () => podcast.stop());
  document.getElementById('podAmbience')?.addEventListener('click', () => podcast.toggleAmbience());
  document.getElementById('podVoice')?.addEventListener('change', (e) => podcast.setVoice(e.target.value));
  document.getElementById('podRate')?.addEventListener('click', () => {
    const idx = RATES.indexOf(podcast.rate);
    podcast.setRate(RATES[(idx + 1) % RATES.length]);
  });
  document.getElementById('podScriptBtn')?.addEventListener('click', () => {
    document.getElementById('podTranscript')?.classList.toggle('hidden');
  });

  // Pause Three.js when tab is hidden to save CPU/battery
  document.addEventListener('visibilitychange', () => {
    if (!constellation) return;
    if (document.hidden) {
      constellation.destroy();
      constellation = null;
    } else if (currentTab === 'dashboard' && state.enable3D) {
      renderDashboard();
    }
  });
}

function navigateToTarget(target) {
  if (!target) return;
  if (target.tab === 'guides') {
    activeGuideSubject = target.subject || 'all';
    switchTab('guides');
    if (target.id) {
      requestAnimationFrame(() => {
        const card = document.getElementById(`gcard-${target.id}`);
        const body = document.getElementById(`gbody-${target.id}`);
        body?.classList.remove('collapsed');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
          card.classList.remove('flash-focus');
          void card.offsetWidth;
          card.classList.add('flash-focus');
        }
      });
    }
  } else if (target.tab === 'essays') {
    activeEssaySubject = target.subject || 'all';
    switchTab('essays');
    if (target.id) {
      requestAnimationFrame(() => {
        const card = document.getElementById(`ecard-${target.id}`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
          card.classList.remove('flash-focus');
          void card.offsetWidth;
          card.classList.add('flash-focus');
        }
      });
    }
  } else if (target.tab === 'ai') {
    switchTab('ai');
    if (target.id) {
      requestAnimationFrame(() => {
        const card = document.getElementById(`aicard-${target.id}`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
          card.classList.remove('flash-focus');
          void card.offsetWidth;
          card.classList.add('flash-focus');
        }
      });
    }
  } else if (target.tab === 'quiz') {
    startQuiz(target.mode || 'random10');
    switchTab('quiz');
  }
}

function findTaskTargetById(taskId) {
  for (const p of STUDY_PHASES) {
    for (const w of p.weeks) {
      for (const t of w.tasks) {
        if (t.id === taskId) return t.target;
      }
    }
  }
  return null;
}

function switchTab(tabId) {
  currentTab = tabId;
  document.querySelectorAll('[data-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabId}`);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderCurrentTab();
}

function renderCurrentTab() {
  if (constellation && currentTab !== 'dashboard') {
    constellation.destroy();
    constellation = null;
  }
  switch (currentTab) {
    case 'dashboard': renderDashboard(); break;
    case 'plan': renderPlan(); break;
    case 'guides': renderGuides(); break;
    case 'essays': renderEssays(); break;
    case 'ai': renderAI(); break;
    case 'quiz': renderQuiz(); break;
  }
}

// ==================== 1. Dashboard ====================
function renderDashboard() {
  const panel = document.getElementById('tab-dashboard');
  const daysGaokao = daysUntil('2027-07-02');
  const daysLocal = daysUntil('2027-12-04');
  const planProg = calcOverallPlanProgress();
  const readTotal = STUDY_GUIDES.length;
  const readDone = Object.values(state.readGuides).filter(Boolean).length;
  const quizAcc = state.quiz.answered
    ? Math.round((state.quiz.correct / state.quiz.answered) * 100)
    : 0;

  // Find next 3 unfinished tasks
  const nextTasks = [];
  for (const p of STUDY_PHASES) {
    for (const w of p.weeks) {
      for (const t of w.tasks) {
        if (!state.doneTasks[t.id] && nextTasks.length < 3) {
          nextTasks.push({ ...t, weekLabel: w.label });
        }
      }
    }
  }

  panel.innerHTML = `
    <div class="hero-3d-card">
      <div class="hero-info">
        <div class="hero-pill">🎯 資管系 × 前端工程師專屬必上路徑</div>
        <h2>116 年高普考・地特 資訊處理戰情室</h2>
        <p>每天 1～2 小時精準攻克「高考 4 科＋普考 2 科＋共同科目」，免買磚頭書，直接用真題、AI 預測與通勤刷題直取上榜。</p>
        <div class="countdown-grid">
          <div class="countdown-box">
            <div class="countdown-label">116 高普考（預計 2027/07/02）</div>
            <div class="countdown-num">${daysGaokao} <span style="font-size:0.85rem;font-weight:400;">天</span></div>
          </div>
          <div class="countdown-box secondary">
            <div class="countdown-label">116 地方特考（預計 2027/12/04）</div>
            <div class="countdown-num">${daysLocal} <span style="font-size:0.85rem;font-weight:400;">天</span></div>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn" id="quickQuizBtn">⚡ 通勤快刷 10 題</button>
          <button class="btn amber" id="quickAIBtn">🤖 看 AI 必考預測</button>
          <button class="btn secondary" id="quickEssayBtn">✍️ 練歷屆申論</button>
        </div>
      </div>

      <div class="hero-canvas-wrap">
        <canvas id="threeCanvas"></canvas>
        <div class="node-tooltip" id="nodeTooltip"></div>
        <div class="canvas-hint">${state.enable3D ? '🖱️ 拖曳旋轉 3D 星圖・點擊星球進科目' : '🔋 3D 已關閉（省電模式）'}</div>
      </div>
    </div>

    <div class="grid-4" style="margin-bottom:22px;">
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">📅 6個月計畫完成度</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;">${planProg.pct}%</div>
        <div class="progress-track"><div class="progress-fill" style="width:${planProg.pct}%"></div></div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">已完成 ${planProg.done} / ${planProg.total} 項任務</div>
      </div>
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">📚 核心講義精讀</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;">${readDone} / ${readTotal}</div>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round((readDone/readTotal)*100)}%"></div></div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">涵蓋高普考 7 大科目精華</div>
      </div>
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">⚡ 選擇題累計正確率</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;color:var(--emerald);">${quizAcc}%</div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">已刷 ${state.quiz.answered} 題 · 待複習錯題 ${state.quiz.wrongIds.length} 題</div>
      </div>
      <div class="card">
        <div style="color:var(--text-secondary);font-size:0.82rem;">⭐ 考前必看弱點標記</div>
        <div style="font-size:1.7rem;font-weight:800;margin:4px 0;color:var(--amber);">${Object.values(state.weakItems).filter(Boolean).length}</div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">考前 30 天集中清空區</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 class="card-title">🔥 今日優先任務（建議 1～2 小時）</h3>
        ${nextTasks.length ? nextTasks.map((t) => `
          <div class="task-item">
            <input type="checkbox" data-dash-task="${t.id}" aria-label="標記完成" />
            <div class="task-link" data-jump-task="${t.id}" title="點擊前往對應學習內容">
              <div>
                <div class="task-text">${t.text}</div>
                <div class="task-meta">${t.weekLabel} · ${t.meta}</div>
              </div>
              ${t.target ? `<span class="task-jump-badge">${t.target.label} →</span>` : ''}
            </div>
          </div>
        `).join('') : `<p style="color:var(--emerald);font-weight:600;">🎉 恭喜！所有 6 個月計畫任務已全部完成，準備上考場大殺四方！</p>`}
        <button class="btn secondary" style="width:100%;margin-top:10px;" id="goPlanBtn">查看完整 6 個月計畫 →</button>
      </div>

      <div class="card">
        <h3 class="card-title">🧭 高普考 7 科掌握度總覽</h3>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${SUBJECTS.map((s) => {
            const pct = calcSubjectProgress(s.id);
            return `
              <div style="cursor:pointer;" data-jump-guide="${s.id}">
                <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:4px;">
                  <span><strong>${s.name}</strong> <span class="tag" style="margin-left:4px;">${s.exam}</span></span>
                  <span style="font-family:var(--font-mono);color:var(--text-secondary);">${pct}%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%;background:${s.color};"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  // Bind Dashboard Events
  document.getElementById('quickQuizBtn')?.addEventListener('click', () => {
    startQuiz('random10');
    switchTab('quiz');
  });
  document.getElementById('quickAIBtn')?.addEventListener('click', () => switchTab('ai'));
  document.getElementById('quickEssayBtn')?.addEventListener('click', () => switchTab('essays'));
  document.getElementById('goPlanBtn')?.addEventListener('click', () => switchTab('plan'));

  panel.querySelectorAll('[data-dash-task]').forEach((cb) => {
    cb.addEventListener('change', () => {
      state.doneTasks[cb.dataset.dashTask] = cb.checked;
      saveState();
      showToast('太棒了！今日進度已儲存 🎉');
      renderDashboard();
    });
  });

  panel.querySelectorAll('[data-jump-task]').forEach((el) => {
    el.addEventListener('click', () => {
      navigateToTarget(findTaskTargetById(el.dataset.jumpTask));
    });
  });

  panel.querySelectorAll('[data-jump-guide]').forEach((el) => {
    el.addEventListener('click', () => {
      activeGuideSubject = el.dataset.jumpGuide;
      switchTab('guides');
    });
  });

  // Mount Three.js 3D Constellation
  if (state.enable3D) {
    const canvas = document.getElementById('threeCanvas');
    const tooltip = document.getElementById('nodeTooltip');
    const subjWithProg = SUBJECTS.map((s) => ({ ...s, progress: calcSubjectProgress(s.id) }));
    if (constellation) constellation.destroy();
    constellation = new KnowledgeConstellation(canvas, tooltip, subjWithProg, (subjId) => {
      activeGuideSubject = subjId;
      switchTab('guides');
    });
    constellation.init();
  }
}

// ==================== 2. Study Plan ====================
function renderPlan() {
  const panel = document.getElementById('tab-plan');
  const prog = calcOverallPlanProgress();
  const phase = STUDY_PHASES.find((p) => p.id === activePhaseId) || STUDY_PHASES[0];

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>📅 6 個月高普考必上學習計畫（每天 1～2 小時）</h2>
        <p>專為「資管系＋前端工程師」設計：放大你的 MIS/DB/程式優勢，精準補強資料結構、網路資安與共同科目。</p>
      </div>
      <div style="text-align:right;">
        <span class="tag emerald">總完成度 ${prog.pct}% (${prog.done}/${prog.total})</span>
      </div>
    </div>

    <div class="filter-bar">
      ${STUDY_PHASES.map((p, i) => `
        <button class="pill-btn ${p.id === phase.id ? 'active' : ''}" data-phase="${p.id}">
          階段 ${i + 1}：${p.badge}
        </button>
      `).join('')}
    </div>

    <div class="card" style="margin-bottom:18px;border-color:var(--border-strong);">
      <h3 class="card-title">${phase.title}</h3>
      <p style="margin:0 0 8px;font-size:0.92rem;"><strong>⏱️ 每日時間配置：</strong>${phase.dailyRule}</p>
      <p style="margin:0;font-size:0.92rem;color:var(--text-secondary);"><strong>🎯 本階段目標：</strong>${phase.goal}</p>
    </div>

    ${phase.weeks.map((w) => {
      const pod = WEEKLY_PODCASTS[w.id];
      return `
      <div class="card" style="margin-bottom:16px;">
        <div class="week-header-row">
          <h4 style="margin:0;color:var(--cyan);">${w.label}</h4>
          ${pod ? `<button class="btn-xs" data-play-week="${w.id}">🎧 聽本週 Podcast</button>` : ''}
        </div>
        ${w.tasks.map((t) => {
          const checked = !!state.doneTasks[t.id];
          return `
            <div class="task-item ${checked ? 'done' : ''}">
              <input type="checkbox" data-plan-task="${t.id}" ${checked ? 'checked' : ''} aria-label="標記完成" />
              <div class="task-link" data-jump-task="${t.id}" title="點擊前往對應講義／真題／刷題">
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
      <h3 class="card-title">${LOCAL_EXAM_NOTE.title}</h3>
      <p style="margin:0;font-size:0.92rem;color:var(--text-secondary);">${LOCAL_EXAM_NOTE.desc}</p>
    </div>
  `;

  panel.querySelectorAll('[data-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePhaseId = btn.dataset.phase;
      renderPlan();
    });
  });

  panel.querySelectorAll('[data-plan-task]').forEach((cb) => {
    cb.addEventListener('change', () => {
      state.doneTasks[cb.dataset.planTask] = cb.checked;
      saveState();
      renderPlan();
    });
  });

  panel.querySelectorAll('[data-jump-task]').forEach((el) => {
    el.addEventListener('click', () => {
      navigateToTarget(findTaskTargetById(el.dataset.jumpTask));
    });
  });

  panel.querySelectorAll('[data-play-week]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.playWeek;
      const pod = WEEKLY_PODCASTS[id];
      if (pod) podcast.play({ id, title: pod.title, subtitle: '台灣女聲・貼耳複習', script: pod.script });
    });
  });
}

// ==================== 3. Study Guides ====================
function renderGuides() {
  const panel = document.getElementById('tab-guides');
  const filtered = activeGuideSubject === 'all'
    ? STUDY_GUIDES
    : activeGuideSubject === 'weak'
      ? STUDY_GUIDES.filter((g) => state.weakItems[g.id])
      : STUDY_GUIDES.filter((g) => g.subject === activeGuideSubject);

  const selectedSubjMeta = SUBJECTS.find((s) => s.id === activeGuideSubject);

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>📚 全科精編講義（免買磚頭書 80/20 精華）</h2>
        <p>涵蓋高考 4 科＋普考 2 科＋共同科目，只留會考的核心定義、比較表與記憶口訣。</p>
      </div>
    </div>

    <div class="filter-bar">
      <button class="pill-btn ${activeGuideSubject === 'all' ? 'active' : ''}" data-gsubj="all">全部科目</button>
      ${SUBJECTS.map((s) => `
        <button class="pill-btn ${activeGuideSubject === s.id ? 'active' : ''}" data-gsubj="${s.id}">${s.name}</button>
      `).join('')}
      <button class="pill-btn ${activeGuideSubject === 'weak' ? 'active' : ''}" data-gsubj="weak">⭐ 弱點標記</button>
    </div>

    ${selectedSubjMeta ? `
      <div class="card" style="margin-bottom:16px;border-left:4px solid ${selectedSubjMeta.color};">
        <strong>${selectedSubjMeta.name}（${selectedSubjMeta.exam} · ${selectedSubjMeta.type}）備考心法：</strong>
        <span style="color:var(--text-secondary);">${selectedSubjMeta.tip}</span>
      </div>
    ` : ''}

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
              <h3 style="margin:0;font-size:1.08rem;">${g.title}</h3>
            </div>
            <span style="font-size:1.2rem;color:var(--text-muted);">▾</span>
          </div>
          <div class="guide-body" id="gbody-${g.id}">
            <p style="color:var(--text-secondary);margin-top:14px;">${g.summary}</p>
            ${CHAPTER_FABLES[g.id] ? `
              <div class="fable-box">
                <div class="fable-header">
                  <span class="fable-title">📖 寓言故事（小學生也懂）：${CHAPTER_FABLES[g.id].title}</span>
                  <button class="btn-xs" data-play-guide="${g.id}">🔊 語音聽故事＆口訣</button>
                </div>
                <p class="fable-text">${CHAPTER_FABLES[g.id].story}</p>
              </div>
            ` : ''}
            ${g.sections.map((sec) => `
              <h4>${sec.heading}</h4>
              ${sec.points ? `<ul>${sec.points.map((pt) => `<li>${pt}</li>`).join('')}</ul>` : ''}
              ${sec.table ? `
                <div style="overflow-x:auto;">
                  <table class="compare-table">
                    <thead><tr>${sec.table.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
                    <tbody>
                      ${sec.table.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}
                    </tbody>
                  </table>
                </div>
              ` : ''}
            `).join('')}
            ${g.workedExample ? `
              <div class="worked-example-box">
                <div class="worked-example-title">📐 手把手實戰例題：${g.workedExample.title}</div>
                <pre>${escapeHtml(g.workedExample.steps)}</pre>
              </div>
            ` : ''}
            ${g.id === 'common-1' ? renderChineseEssayWorkshop() : ''}
            <div class="mnemonic-box">${g.mnemonic}</div>
            <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
              <button class="btn ${isRead ? 'emerald' : 'secondary'}" data-mark-read="${g.id}">
                ${isRead ? '✓ 已完成精讀' : '標記為已讀'}
              </button>
              <button class="btn ${isWeak ? 'amber' : 'secondary'}" data-mark-weak="${g.id}">
                ${isWeak ? '⭐ 已加入弱點清單' : '☆ 標記為弱點複習'}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('') : `<div class="card"><p style="margin:0;color:var(--text-secondary);">目前沒有標記弱點的章節，繼續保持！</p></div>`}
  `;

  panel.querySelectorAll('[data-gsubj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeGuideSubject = btn.dataset.gsubj;
      renderGuides();
    });
  });

  panel.querySelectorAll('[data-toggle-guide]').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      const body = document.getElementById(`gbody-${hdr.dataset.toggleGuide}`);
      body?.classList.toggle('collapsed');
    });
  });

  panel.querySelectorAll('[data-mark-read]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.markRead;
      state.readGuides[id] = !state.readGuides[id];
      saveState();
      renderGuides();
      showToast(state.readGuides[id] ? '已記錄精讀進度！' : '已取消精讀標記');
    });
  });

  panel.querySelectorAll('[data-mark-weak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.markWeak;
      state.weakItems[id] = !state.weakItems[id];
      saveState();
      renderGuides();
      showToast(state.weakItems[id] ? '已加入考前必看弱點清單 ⭐' : '已移出弱點清單');
    });
  });

  panel.querySelectorAll('[data-play-guide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = STUDY_GUIDES.find((x) => x.id === btn.dataset.playGuide);
      const fable = CHAPTER_FABLES[btn.dataset.playGuide];
      if (!g || !fable) return;
      const cleanMnemonic = g.mnemonic.replace(/^💡\s*/, '');
      podcast.play({
        id: g.id,
        title: `${g.title}`,
        subtitle: fable.title,
        script: `嗨…聽我說個小故事喔，${fable.title}。${fable.story} 最後偷偷幫你複習口訣啦…${cleanMnemonic}`,
      });
    });
  });

  // Chinese Essay Workshop events
  document.getElementById('nextCnPromptBtn')?.addEventListener('click', () => {
    state.chineseEssay.promptIdx = ((state.chineseEssay.promptIdx || 0) + 1) % CHINESE_PROMPTS.length;
    saveState();
    renderGuides();
  });
  document.getElementById('copyCnEssayBtn')?.addEventListener('click', async () => {
    const ce = state.chineseEssay || {};
    const full = [ce.p1, ce.p2, ce.p3, ce.p4].filter(Boolean).join('\n\n');
    if (!full) return showToast('請先輸入內容再複製喔！');
    try {
      await navigator.clipboard.writeText(`${CHINESE_PROMPTS[ce.promptIdx || 0]}\n\n${full}`);
      showToast('已複製全文！可直接貼給 AI 幫你依考選部標準批改給分 ✅');
    } catch {
      showToast('複製失敗，請手動選取複製');
    }
  });
  panel.querySelectorAll('[data-cn-para]').forEach((ta) => {
    ta.addEventListener('input', () => {
      state.chineseEssay[ta.dataset.cnPara] = ta.value;
      saveState();
      updateCnWordCount();
    });
  });
}

function renderChineseEssayWorkshop() {
  const ce = state.chineseEssay || { promptIdx: 0, p1: '', p2: '', p3: '', p4: '' };
  const totalLen = (ce.p1 + ce.p2 + ce.p3 + ce.p4).replace(/\s/g, '').length;
  const pct = Math.min(100, Math.round((totalLen / 900) * 100));
  const statusText = totalLen >= 850 ? '✅ 已達 850+ 高分安全字數！' : `距離 850 字高分線還差 ${850 - totalLen} 字`;
  return `
    <div class="essay-workshop">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <strong style="color:var(--accent-light);">📝 國文作文模組化練筆器（工程師四段組裝法）</strong>
        <div style="display:flex;gap:6px;">
          <button class="btn-xs ghost" id="nextCnPromptBtn">🎲 換一題歷屆模擬題</button>
          <button class="btn-xs" id="copyCnEssayBtn">📋 複製全文給 AI 批改</button>
        </div>
      </div>
      <div class="essay-prompt-box">${CHINESE_PROMPTS[ce.promptIdx || 0]}</div>
      <div class="material-cards">
        ${CHINESE_MATERIALS.map((m) => `
          <div class="material-card">
            <div style="font-weight:700;color:var(--accent-light);margin-bottom:3px;">${m.title}</div>
            <div style="font-family:var(--font-mono);font-size:0.7rem;color:var(--emerald);margin-bottom:4px;">${m.tags}</div>
            <div style="color:var(--text-secondary);line-height:1.55;">${m.text}</div>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:4px;">
        <span id="cnCountLabel" style="font-family:var(--font-mono);color:${totalLen >= 850 ? 'var(--emerald)' : 'var(--accent-light)'};">目前總字數：${totalLen} 字（${statusText}）</span>
        <span style="font-family:var(--font-mono);color:var(--text-muted);">目標 850～1000 字</span>
      </div>
      <div class="progress-track" style="margin-bottom:12px;">
        <div class="progress-fill" id="cnCountBar" style="width:${pct}%;background:${totalLen >= 850 ? 'var(--emerald)' : 'var(--accent)'};"></div>
      </div>
      <div class="essay-para-grid">
        <div>
          <div class="task-meta" style="margin-bottom:4px;">一、起（破題點題｜目標 150 字）</div>
          <textarea data-cn-para="p1" placeholder="時代背景切入 → 點出題目關鍵字 → 亮出核心立場...">${escapeHtml(ce.p1 || '')}</textarea>
        </div>
        <div>
          <div class="task-meta" style="margin-bottom:4px;">二、承（正面實例｜目標 280 字）</div>
          <textarea data-cn-para="p2" placeholder="套用上方素材 A/B/C，具體寫出情境與正向轉折...">${escapeHtml(ce.p2 || '')}</textarea>
        </div>
        <div>
          <div class="task-meta" style="margin-bottom:4px;">三、轉（反面思辨｜目標 250 字）</div>
          <textarea data-cn-para="p3" placeholder="反面思考：若過度依賴或缺乏此特質會如何？拉高層次...">${escapeHtml(ce.p3 || '')}</textarea>
        </div>
        <div>
          <div class="task-meta" style="margin-bottom:4px;">四、合（昇華收尾｜目標 180 字）</div>
          <textarea data-cn-para="p4" placeholder="呼應首段 → 連結身為公職/資訊人的期許 → 有力短句結尾...">${escapeHtml(ce.p4 || '')}</textarea>
        </div>
      </div>
    </div>
  `;
}

function updateCnWordCount() {
  const ce = state.chineseEssay || {};
  const totalLen = ((ce.p1 || '') + (ce.p2 || '') + (ce.p3 || '') + (ce.p4 || '')).replace(/\s/g, '').length;
  const pct = Math.min(100, Math.round((totalLen / 900) * 100));
  const statusText = totalLen >= 850 ? '✅ 已達 850+ 高分安全字數！' : `距離 850 字高分線還差 ${850 - totalLen} 字`;
  const lbl = document.getElementById('cnCountLabel');
  const bar = document.getElementById('cnCountBar');
  if (lbl) {
    lbl.textContent = `目前總字數：${totalLen} 字（${statusText}）`;
    lbl.style.color = totalLen >= 850 ? 'var(--emerald)' : 'var(--accent-light)';
  }
  if (bar) {
    bar.style.width = `${pct}%`;
    bar.style.background = totalLen >= 850 ? 'var(--emerald)' : 'var(--accent)';
  }
}

// ==================== 4. Past Exams & Essays ====================
function renderEssays() {
  const panel = document.getElementById('tab-essays');
  const filtered = activeEssaySubject === 'all'
    ? PAST_ESSAYS
    : activeEssaySubject === 'mock'
      ? PAST_ESSAYS.filter((e) => e.isMock)
      : PAST_ESSAYS.filter((e) => e.subject === activeEssaySubject);
  const mockCount = PAST_ESSAYS.filter((e) => e.isMock).length;

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>✍️ 歷屆真題 ＆ 116 命題老師模擬申論</h2>
        <p>收錄 113、114 年考選部真題＋依講義揣測命題老師思維的高擬真模擬題！支援遮蔽擬答自測與草稿自動儲存。</p>
      </div>
    </div>

    <div class="card" style="margin-bottom:18px;border-left:4px solid var(--cyan);">
      <strong>📥 官方歷屆原題 PDF 免費下載：</strong>
      ${MOEX_DOWNLOAD_LINKS.map((l) => `
        <div style="margin-top:6px;">
          <a href="${l.url}" target="_blank" rel="noopener noreferrer" style="font-weight:700;">🔗 ${l.title} ↗</a>
          <div style="font-size:0.84rem;color:var(--text-secondary);margin-top:2px;">${l.note}</div>
        </div>
      `).join('')}
    </div>

    <div class="filter-bar">
      <button class="pill-btn ${activeEssaySubject === 'all' ? 'active' : ''}" data-esubj="all">全部 (${PAST_ESSAYS.length})</button>
      <button class="pill-btn ${activeEssaySubject === 'mock' ? 'active' : ''}" data-esubj="mock">🎯 116 命題模擬 (${mockCount})</button>
      ${['ds', 'netsec', 'db', 'mis', 'prog'].map((id) => {
        const s = SUBJECTS.find((x) => x.id === id);
        return `<button class="pill-btn ${activeEssaySubject === id ? 'active' : ''}" data-esubj="${id}">${s.name}</button>`;
      }).join('')}
    </div>

    ${filtered.map((e) => {
      const s = SUBJECTS.find((x) => x.id === e.subject);
      const draft = state.essayDrafts[e.id] || '';
      return `
        <article class="essay-card" id="ecard-${e.id}">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="tag emerald">${e.year}</span>
            <span class="tag">${s?.name || ''}</span>
            <span class="tag amber">${e.score}</span>
          </div>
          <h3 style="margin:10px 0 6px;">${e.title}</h3>
          <div class="essay-question">${e.question}</div>
          <div style="font-size:0.86rem;color:var(--cyan);margin-bottom:10px;">
            <strong>💡 審題與得分策略：</strong>${e.strategy}
          </div>
          <div class="keywords-box">
            <span style="font-size:0.8rem;color:var(--text-secondary);align-self:center;">必寫關鍵字：</span>
            ${e.keywords.map((k) => `<span class="tag cyan">${k}</span>`).join('')}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn" data-reveal="${e.id}">👁️ 展開／遮蔽高分申論擬答</button>
            <button class="btn secondary" data-toggle-draft="${e.id}">📝 開啟手打練筆區</button>
          </div>
          <div class="essay-answer hidden" id="ans-${e.id}">${escapeHtml(e.answer)}</div>
          <div id="draft-wrap-${e.id}" style="display:none;">
            <textarea class="practice-textarea" data-draft-id="${e.id}" placeholder="試著先憑記憶默寫大綱與關鍵字（系統會自動儲存你的草稿）...">${escapeHtml(draft)}</textarea>
          </div>
        </article>
      `;
    }).join('')}
  `;

  panel.querySelectorAll('[data-esubj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeEssaySubject = btn.dataset.esubj;
      renderEssays();
    });
  });

  panel.querySelectorAll('[data-reveal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = document.getElementById(`ans-${btn.dataset.reveal}`);
      box?.classList.toggle('hidden');
    });
  });

  panel.querySelectorAll('[data-toggle-draft]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = document.getElementById(`draft-wrap-${btn.dataset.toggleDraft}`);
      if (wrap) wrap.style.display = wrap.style.display === 'none' ? 'block' : 'none';
    });
  });

  panel.querySelectorAll('[data-draft-id]').forEach((ta) => {
    ta.addEventListener('input', () => {
      state.essayDrafts[ta.dataset.draftId] = ta.value;
      saveState();
    });
  });
}

// ==================== 5. AI Predictions ====================
function renderAI() {
  const panel = document.getElementById('tab-ai');

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2>🤖 115–116 年 AI 時代必考預測 ＆ 跨科申論範本</h2>
        <p>114 年高考已出現 Deepfake 考題！這裡整理近兩年最高機率的 5 大 AI 跨科必考題，背熟這些模板上考場直接降維打擊。</p>
      </div>
    </div>

    ${AI_PREDICTIONS.map((item) => `
      <article class="essay-card" id="aicard-${item.id}" style="border-color:var(--border-strong);">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="tag rose">🔥 命題機率 ${item.prob}</span>
          ${item.subjects.map((sub) => `<span class="tag amber">${sub}</span>`).join('')}
        </div>
        <h3 style="margin:10px 0 6px;">${item.title}</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);margin:0 0 12px;"><strong>📌 為什麼必考：</strong>${item.whyHot}</p>
        <div class="essay-question" style="background:var(--bg-elevated);padding:12px 14px;border-radius:var(--radius-sm);border:1px solid var(--border);">${item.question}</div>
        <div class="keywords-box">
          <span style="font-size:0.8rem;color:var(--text-secondary);align-self:center;">高分關鍵字：</span>
          ${item.keywords.map((k) => `<span class="tag cyan">${k}</span>`).join('')}
        </div>
        <button class="btn amber" data-ai-reveal="${item.id}">👁️ 展開／遮蔽 AI 高分申論擬答</button>
        <div class="essay-answer hidden" id="ai-ans-${item.id}">${escapeHtml(item.answer)}</div>
      </article>
    `).join('')}
  `;

  panel.querySelectorAll('[data-ai-reveal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(`ai-ans-${btn.dataset.aiReveal}`)?.classList.toggle('hidden');
    });
  });
}

// ==================== 6. Interactive Commute Quiz ====================
function startQuiz(mode) {
  let pool = [];
  if (mode === 'random10') {
    pool = [...MCQ_BANK].sort(() => Math.random() - 0.5).slice(0, 10);
  } else if (mode === 'wrong') {
    pool = MCQ_BANK.filter((q) => state.quiz.wrongIds.includes(q.id));
  } else {
    pool = MCQ_BANK.filter((q) => q.category === mode);
  }

  quizSession = {
    mode,
    questions: pool,
    index: 0,
    answeredCurrent: false,
    selectedIdx: null,
    sessionCorrect: 0,
  };
}

function renderQuiz() {
  const panel = document.getElementById('tab-quiz');
  if (!quizSession.questions.length && quizSession.mode !== 'wrong') {
    startQuiz('random10');
  }

  const countBy = (cat) => MCQ_BANK.filter((x) => x.category === cat).length;
  const modes = [
    { id: 'random10', label: `🎲 隨機 10 題（全庫 ${MCQ_BANK.length} 題）` },
    { id: 'cs', label: `💻 計算機概要 (${countBy('cs')})` },
    { id: 'const', label: `⚖️ 憲法 (${countBy('const')})` },
    { id: 'law', label: `📜 法學緒論 (${countBy('law')})` },
    { id: 'eng', label: `🔤 公職英文 (${countBy('eng')})` },
    { id: 'wrong', label: `🔁 錯題重練 (${state.quiz.wrongIds.length})` },
  ];

  const isDone = quizSession.questions.length > 0 && quizSession.index >= quizSession.questions.length;
  const q = !isDone ? quizSession.questions[quizSession.index] : null;

  panel.innerHTML = `
    <div class="quiz-container">
      <div class="section-header">
        <div>
          <h2>⚡ 手機通勤互動刷題（普考計概 × 法學知識 × 英文）</h2>
          <p>零碎時間 5 分鐘刷一輪，答錯自動收入「錯題重練專區」，英文題附字根與文法解析！</p>
        </div>
        <div style="display:flex;gap:8px;">
          <span class="tag emerald">連對 ${state.quiz.streak} 題</span>
          <span class="tag cyan">累計 ${state.quiz.answered} 題</span>
        </div>
      </div>

      <div class="filter-bar">
        ${modes.map((m) => `
          <button class="pill-btn ${quizSession.mode === m.id ? 'active' : ''}" data-qmode="${m.id}">${m.label}</button>
        `).join('')}
      </div>

      ${!quizSession.questions.length ? `
        <div class="card" style="text-align:center;padding:36px 20px;">
          <h3 style="margin:0 0 8px;">🎉 太神了！錯題區目前是空的</h3>
          <p style="color:var(--text-secondary);">去刷一輪「隨機 10 題」保持手感吧！</p>
          <button class="btn" id="restartRandomBtn">🎲 開始隨機 10 題</button>
        </div>
      ` : isDone ? `
        <div class="card" style="text-align:center;padding:36px 20px;">
          <div style="font-size:2.4rem;">🏆</div>
          <h3 style="margin:8px 0;">本輪刷題完成！</h3>
          <p style="font-size:1.1rem;">答對 <strong>${quizSession.sessionCorrect} / ${quizSession.questions.length}</strong> 題（正確率 ${Math.round((quizSession.sessionCorrect / quizSession.questions.length) * 100)}%）</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">
            <button class="btn" id="replayModeBtn">再刷一輪</button>
            ${state.quiz.wrongIds.length ? `<button class="btn amber" id="goWrongBtn">🔁 立即重練錯題 (${state.quiz.wrongIds.length})</button>` : ''}
          </div>
        </div>
      ` : `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="tag">${q.catLabel}</span>
            <span style="font-family:var(--font-mono);font-size:0.86rem;color:var(--text-secondary);">
              第 ${quizSession.index + 1} / ${quizSession.questions.length} 題
            </span>
          </div>
          <div class="progress-track" style="margin-bottom:18px;">
            <div class="progress-fill" style="width:${Math.round(((quizSession.index + 1) / quizSession.questions.length) * 100)}%"></div>
          </div>

          <h3 style="font-size:1.1rem;line-height:1.65;margin:0 0 18px;">${q.q}</h3>

          <div>
            ${q.options.map((opt, idx) => {
              let cls = '';
              if (quizSession.answeredCurrent) {
                if (idx === q.ans) cls = 'correct';
                else if (idx === quizSession.selectedIdx) cls = 'wrong';
              }
              const letter = ['A', 'B', 'C', 'D'][idx];
              return `
                <button class="quiz-option ${cls}" data-opt="${idx}" ${quizSession.answeredCurrent ? 'disabled' : ''}>
                  <strong style="color:var(--cyan);">${letter}.</strong>
                  <span>${opt}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${quizSession.answeredCurrent ? `
            <div class="quiz-explain">
              <strong>${quizSession.selectedIdx === q.ans ? '✅ 答對了！' : '❌ 答錯囉（已加入錯題本）'}</strong><br/>
              ${q.explain}
            </div>
            <button class="btn" style="width:100%;margin-top:16px;" id="nextQBtn">
              ${quizSession.index + 1 < quizSession.questions.length ? '下一題 →' : '查看本輪成績 →'}
            </button>
          ` : ''}
        </div>
      `}
    </div>
  `;

  panel.querySelectorAll('[data-qmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startQuiz(btn.dataset.qmode);
      renderQuiz();
    });
  });

  panel.querySelectorAll('[data-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (quizSession.answeredCurrent) return;
      const idx = Number(btn.dataset.opt);
      const currQ = quizSession.questions[quizSession.index];
      quizSession.answeredCurrent = true;
      quizSession.selectedIdx = idx;

      state.quiz.answered++;
      if (idx === currQ.ans) {
        state.quiz.correct++;
        state.quiz.streak++;
        quizSession.sessionCorrect++;
        // Remove from wrongIds if mastered
        state.quiz.wrongIds = state.quiz.wrongIds.filter((id) => id !== currQ.id);
      } else {
        state.quiz.streak = 0;
        if (!state.quiz.wrongIds.includes(currQ.id)) {
          state.quiz.wrongIds.push(currQ.id);
        }
      }
      saveState();
      renderQuiz();
    });
  });

  document.getElementById('nextQBtn')?.addEventListener('click', () => {
    quizSession.index++;
    quizSession.answeredCurrent = false;
    quizSession.selectedIdx = null;
    renderQuiz();
  });

  document.getElementById('restartRandomBtn')?.addEventListener('click', () => {
    startQuiz('random10');
    renderQuiz();
  });
  document.getElementById('replayModeBtn')?.addEventListener('click', () => {
    startQuiz(quizSession.mode);
    renderQuiz();
  });
  document.getElementById('goWrongBtn')?.addEventListener('click', () => {
    startQuiz('wrong');
    renderQuiz();
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

// ==================== Boot ====================
initGlobalControls();
renderDashboard();
