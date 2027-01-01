import { CONFIG } from './config.js';
import {
  getSavedLang, setSavedLang,
  loadDrafts, saveDraft, deleteDraft,
  loadQuizDrafts, saveQuizDraft, deleteQuizDraft,
  downloadPyFile, readPyFile
} from './storage.js';
import { getSavedLang, setSavedLang, loadDrafts, saveDraft, deleteDraft, downloadPyFile, readPyFile } from './storage.js';
import { ensureSkulptLoaded, runPython } from './python-engine.js';
import { translateError } from './error-helper.js';
import { gradeMission } from './checker.js';
import {
  signUpStudent, signInStudent, signOut, loadSessionBundle,
  saveMissionProgress, logAttempt, saveQuizResult, updateStudentXp
} from './supabase-client.js';
import { t, pick, escapeHtml } from './i18n.js';
import { createCodeEditor } from './editor.js';
import { createLecturePlayer } from './lecture-player.js';
import { createQuizRunner } from './quiz-runner.js';
import { renderMemoryInspector, renderSceneVisualizer } from './scene-visualizer.js';
import { MODULE_P3_1 } from '../data/p3_1.js';

const MOD = MODULE_P3_1;
const $ = (id) => document.getElementById(id);

const state = {
  lang: getSavedLang(),
  stage: 'lecture', // 'lecture' | 'quiz' | 'practice' | 'sandbox'
  currentMissionId: MOD.missions[0].id,
  profile: null,
  progressMap: {},
  quizMap: {},
  drafts: loadDrafts(null),
  quizDrafts: loadQuizDrafts(null),
  sandboxCode: MOD.sandboxPresets[0].code,
  sandboxStdin: MOD.sandboxPresets[0].stdin,
  skulptSource: null,
  skulptReady: false,
  traceSteps: [],
  traceIdx: -1,
  autoTimer: null,
  hintOpen: false,
  scratchOpen: false,
  localFlags: {}, // { [missionId]: { used_hint, used_scratch_bridge, attempts_count } }
  authMode: 'login',
  autosaveTimer: null,
  lastGrade: null,
  lastError: null
};

const editor = createCodeEditor($('codeEditorMount'), {
  onChange: handleEditorChange,
  onRunShortcut: handleRunCode
});

const lecturePlayer = createLecturePlayer($('viewLecture'), {
  onGoQuiz: () => switchStage('quiz'),
  onTryCode: (code, stdin) => {
    state.sandboxCode = code;
    state.sandboxStdin = stdin || '';
    switchStage('sandbox');
  }
});

const quizRunner = createQuizRunner($('viewQuiz'), {
  onComplete: handleQuizComplete,
  onSkip: handleQuizSkip,
  onGoPractice: () => switchStage('practice'),
  onProgress: handleQuizProgress,
  onReset: handleQuizReset
});

function showToast(msg, isError = false) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.toggle('is-error', isError);
  el.classList.remove('is-hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add('is-hidden'), 3500);
}

function getMission(id = state.currentMissionId) {
  return MOD.missions.find((m) => m.id === id) || MOD.missions[0];
}

function getFlags(missionId) {
  if (!state.localFlags[missionId]) {
    const row = state.progressMap[missionId];
    state.localFlags[missionId] = {
      used_hint: Boolean(row?.used_hint),
      used_scratch_bridge: Boolean(row?.used_scratch_bridge),
      attempts_count: Number(row?.attempts_count || 0)
    };
  }
  return state.localFlags[missionId];
}

function computeRankKey(xp) {
  if (xp >= 1300) return 'rank3';
  if (xp >= 800) return 'rank2';
  if (xp >= 350) return 'rank1';
  return 'rank0';
}

function updateEngineBadge() {
  const badge = $('engineBadge');
  if (!state.skulptReady) {
    badge.textContent = t(state.lang, state.skulptSource === 'failed' ? 'engineError' : 'engineLoading');
    badge.className = `badge ${state.skulptSource === 'failed' ? 'badge-rose' : 'badge-neutral'}`;
    return;
  }
  badge.textContent = t(state.lang, state.skulptSource === 'local' ? 'engineReadyLocal' : 'engineReady');
  badge.className = 'badge badge-emerald';
}

function applyStaticLabels() {
  const L = state.lang;
  $('siteTitle').textContent = t(L, 'siteTitle');
  $('siteSubtitle').textContent = t(L, 'siteSubtitle');
  $('btnLangRu').classList.toggle('is-active', L === 'ru');
  $('btnLangKz').classList.toggle('is-active', L === 'kz');

  $('tabLecture').textContent = t(L, 'tabLecture');
  $('tabQuiz').textContent = t(L, 'tabQuiz');
  $('tabPractice').textContent = t(L, 'tabPractice');
  $('tabSandbox').textContent = t(L, 'tabSandbox');

  $('guestBannerText').textContent = t(L, 'guestBanner');
  $('btnGuestLogin').textContent = t(L, 'loginBtn');
  $('logoutBtn')?.remove?.();
  $('btnLogout').textContent = t(L, 'logoutBtn');

  $('storyLabel').textContent = t(L, 'storyLabel');
  $('taskHeading').textContent = t(L, 'taskHeading');
  $('exInputLabel').textContent = t(L, 'exInputLabel');
  $('exOutputLabel').textContent = t(L, 'exOutputLabel');
  $('theoryHeading').textContent = t(L, 'theoryHeading');
  $('btnToggleScratch').textContent = t(L, 'scratchBtn');
  $('btnToggleHint').textContent = t(L, 'hintBtn');
  $('scratchPanelTitle').textContent = t(L, 'scratchTitle');
  $('hintPanelTitle').textContent = t(L, 'hintTitle');

  $('editorShortcutHint').textContent = t(L, 'editorHint');
  $('btnSavePy').textContent = t(L, 'savePy');
  $('btnLoadPy').textContent = t(L, 'loadPy');
  $('btnResetCode').textContent = t(L, 'resetCode');
  $('resetConfirmText').textContent = t(L, 'resetConfirm');
  $('btnConfirmReset').textContent = t(L, 'resetYes');
  $('btnCancelReset').textContent = t(L, 'resetNo');
  $('stdinLabel').textContent = t(L, 'stdinLabel');
  $('stdinInput').placeholder = t(L, 'stdinPlaceholder');
  $('btnRunCode').textContent = t(L, 'runBtn');
  $('btnCheckMission').textContent = t(L, 'checkBtn');

  $('stepperTitle').textContent = t(L, 'stepperTitle');
  $('stepperTip').textContent = t(L, 'stepperTip');
  $('memoryTitle').textContent = t(L, 'memoryTitle');
  $('memorySub').textContent = t(L, 'memorySub');
  $('consoleTitle').textContent = t(L, 'consoleTitle');
  $('btnClearConsole').textContent = t(L, 'consoleClear');
  $('errorHelperTitle').textContent = t(L, 'errorHelperTitle');
  $('errorRawSummary').textContent = t(L, 'errorRawSummary');

  $('thTest').textContent = t(L, 'thTest');
  $('thInput').textContent = t(L, 'thInput');
  $('thExpected').textContent = t(L, 'thExpected');
  $('thActual').textContent = t(L, 'thActual');
  $('thStatus').textContent = t(L, 'thStatus');

  $('authModalTitle').textContent = t(L, 'authTitle');
  $('tabLoginMode').textContent = t(L, 'authTabLogin');
  $('tabSignupMode').textContent = t(L, 'authTabSignup');
  $('lblAuthLogin').textContent = t(L, 'authLogin');
  $('lblAuthPassword').textContent = t(L, 'authPassword');
  $('lblAuthFullName').textContent = t(L, 'authFullName');
  $('lblAuthClassCode').textContent = t(L, 'authClassCode');
  $('authHint').textContent = t(L, 'authHint');
  $('btnAuthSubmit').textContent = t(L, state.authMode === 'login' ? 'authSubmitLogin' : 'authSubmitSignup');

  $('btnCelebrateStay').textContent = t(L, 'celebrateStay');
  $('footerLeft').textContent = t(L, 'footerLeft');
  $('footerRight').textContent = t(L, 'footerRight');

  updateEngineBadge();
  updateHeaderProfile();
  updateStageTabs();
}

function updateHeaderProfile() {
  const xp = state.profile ? Number(state.profile.xp || 0) : 0;
  $('xpCounter').textContent = `${xp} XP`;
  $('rankLabel').textContent = t(state.lang, computeRankKey(xp));

  if (state.profile) {
    const rolePart = state.profile.role === 'teacher' ? ` · ${t(state.lang, 'teacherTag')}` : ` (${state.profile.class_name})`;
    $('btnAuthOpen').textContent = `${state.profile.full_name}${rolePart}`;
    $('btnLogout').classList.remove('is-hidden');
    $('guestBanner').classList.add('is-hidden');
    $('syncStatus').textContent = t(state.lang, 'savedCloud');
  } else {
    $('btnAuthOpen').textContent = t(state.lang, 'loginBtn');
    $('btnLogout').classList.add('is-hidden');
    $('guestBanner').classList.remove('is-hidden');
    $('syncStatus').textContent = t(state.lang, 'savedLocal');
  }
}

function updateStageTabs() {
  const quizRec = state.quizMap[MOD.quizId];
  const allMissionsDone = MOD.missions.every((m) => state.progressMap[m.id]?.status === 'completed');

  ['lecture', 'quiz', 'practice', 'sandbox'].forEach((s) => {
    const btn = $(`tab${s[0].toUpperCase() + s.slice(1)}`);
    btn.classList.toggle('is-active', state.stage === s);
  });

  $('tabQuiz').classList.toggle('is-done', quizRec?.status === 'completed');
  $('tabQuiz').classList.toggle('is-skipped', quizRec?.status === 'skipped');
  $('tabPractice').classList.toggle('is-done', allMissionsDone);
}

function renderMissionSwitcher() {
  const el = $('missionSwitcher');
  if (state.stage !== 'practice') {
    el.classList.add('is-hidden');
    return;
  }
  el.classList.remove('is-hidden');
  el.innerHTML = MOD.missions.map((m) => {
    const row = state.progressMap[m.id];
    const done = row?.status === 'completed';
    const active = m.id === state.currentMissionId;
    const scoreText = row?.auto_score != null ? `${row.auto_score}/10` : `+${m.xp} XP`;
    return `
      <button type="button" class="mission-chip ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}" data-mid="${m.id}">
        <div>
          <div class="mission-chip-sub">${escapeHtml(m.codeNum)} · ${escapeHtml(scoreText)}</div>
          <div class="mission-chip-title">${escapeHtml(pick(m.shortTitle, state.lang))}</div>
        </div>
        <span class="badge ${done ? 'badge-emerald' : 'badge-neutral'}">${done ? '✓' : m.codeNum}</span>
      </button>
    `;
  }).join('');

  el.querySelectorAll('[data-mid]').forEach((btn) => {
    btn.onclick = () => selectMission(btn.dataset.mid);
  });
}

function renderSandboxPresets() {
  const wrap = $('sandboxPresets');
  wrap.innerHTML = `<span class="editor-hint">${escapeHtml(t(state.lang, 'presetsLabel'))}</span>` +
    MOD.sandboxPresets.map((p) => `<button type="button" class="btn-tool" data-preset="${p.key}">${escapeHtml(pick(p.label, state.lang))}</button>`).join('');
  wrap.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.onclick = () => {
      const p = MOD.sandboxPresets.find((x) => x.key === btn.dataset.preset);
      if (!p) return;
      state.sandboxCode = p.code;
      state.sandboxStdin = p.stdin;
      editor.setValue(p.code);
      $('stdinInput').value = p.stdin;
      clearFeedback();
    };
  });
}

function clearFeedback() {
  stopAutoStep();
  state.traceSteps = [];
  state.traceIdx = -1;
  state.lastGrade = null;
  state.lastError = null;
  editor.clearLineMarkers();
  $('stepperCard').classList.add('is-hidden');
  $('errorBox').classList.add('is-hidden');
  $('gradingPanel').classList.add('is-hidden');
  $('consoleOutput').innerHTML = `<span class="console-muted">${escapeHtml(t(state.lang, 'consoleIdle'))}</span>`;
  renderMemoryInspector($('memoryGrid'), {}, {}, state.lang, true);
  const visType = state.stage === 'practice' ? getMission().visualizerType : 'sandbox';
  renderSceneVisualizer($('sceneContainer'), visType, '', state.lang);
}

function renderWorkspaceContent() {
  const L = state.lang;
  if (state.stage === 'sandbox') {
    $('missionSwitcher').classList.add('is-hidden');
    $('sandboxPresets').classList.remove('is-hidden');
    renderSandboxPresets();
    $('btnCheckMission').classList.add('is-hidden');
    $('missionStoryBox').classList.add('is-hidden');
    $('missionTaskBox').classList.add('is-hidden');
    $('helperRow').classList.add('is-hidden');
    $('scratchPanel').classList.add('is-hidden');
    $('hintPanel').classList.add('is-hidden');
    $('missionScoreBadge').classList.add('is-hidden');
    $('missionBadge').textContent = t(L, 'sandboxBadge');
    $('missionXpBadge').textContent = t(L, 'sandboxXp');
    $('missionXpBadge').className = 'badge badge-neutral';
    $('missionTitle').textContent = t(L, 'sandboxTitle');
    $('missionSubtitle').textContent = t(L, 'sandboxSub');
    $('missionTheory').innerHTML = t(L, 'sandboxTheory');
    $('sceneTitle').textContent = t(L, 'sceneTitle');
    $('sceneTag').textContent = t(L, 'sandboxTag');
    $('editorFilename').textContent = 'sandbox.py';
    editor.setValue(state.sandboxCode);
    $('stdinInput').value = state.sandboxStdin;
    return;
  }

  const m = getMission();
  const row = state.progressMap[m.id];
  const done = row?.status === 'completed';
  renderMissionSwitcher();
  $('sandboxPresets').classList.add('is-hidden');
  $('btnCheckMission').classList.remove('is-hidden');
  $('missionStoryBox').classList.remove('is-hidden');
  $('missionTaskBox').classList.remove('is-hidden');
  $('helperRow').classList.remove('is-hidden');

  $('missionBadge').textContent = `${MOD.code} · ${m.codeNum}`;
  $('missionXpBadge').textContent = done
    ? `${t(L, 'missionDoneLabel')} (+${m.xp} XP)`
    : t(L, 'missionRewardLabel', { xp: m.xp });
  $('missionXpBadge').className = `badge ${done ? 'badge-emerald' : 'badge-amber'}`;

  if (row?.auto_score != null) {
    $('missionScoreBadge').textContent = t(L, 'scoreChip', { score: row.auto_score });
    $('missionScoreBadge').classList.remove('is-hidden');
  } else {
    $('missionScoreBadge').classList.add('is-hidden');
  }

  $('missionTitle').textContent = pick(m.title, L);
  $('missionSubtitle').textContent = pick(m.subtitle, L);
  $('missionStory').textContent = pick(m.story, L);
  $('missionTask').innerHTML = pick(m.taskHtml, L);
  $('exampleInput').textContent = pick(m.exampleInput, L);
  $('exampleOutput').textContent = m.exampleOutput;
  $('missionTheory').innerHTML = pick(m.theoryHtml, L);
  $('scratchContent').innerHTML = pick(m.scratchHtml, L);
  $('hintContent').innerHTML = pick(m.hintHtml, L);
  $('scratchPanel').classList.toggle('is-hidden', !state.scratchOpen);
  $('hintPanel').classList.toggle('is-hidden', !state.hintOpen);

  $('sceneTitle').textContent = pick(m.visualizerTitle, L);
  $('sceneTag').textContent = pick(m.visualizerTag, L);
  $('editorFilename').textContent = `mission_${m.codeNum}.py`;

  const savedCode = state.drafts[m.id] ?? row?.saved_code ?? m.starterCode;
  editor.setValue(savedCode);
  $('stdinInput').value = m.defaultStdin || '';
}

function switchStage(stage) {
  stopAutoStep();
  lecturePlayer.stop();
  state.stage = stage;

  $('viewLecture').classList.toggle('is-hidden', stage !== 'lecture');
  $('viewQuiz').classList.toggle('is-hidden', stage !== 'quiz');
  $('viewPractice').classList.toggle('is-hidden', stage !== 'practice' && stage !== 'sandbox');

  if (stage === 'lecture') lecturePlayer.setLang(state.lang);
  if (stage === 'quiz') {
    quizRunner.setData(MOD.quiz, state.quizMap[MOD.quizId], state.lang, state.quizDrafts[MOD.quizId]);
  }
  if (stage === 'practice' || stage === 'sandbox') {
    renderWorkspaceContent();
    clearFeedback();
  }
  updateStageTabs();
}

function selectMission(missionId) {
  state.currentMissionId = missionId;
  state.hintOpen = false;
  state.scratchOpen = false;
  renderWorkspaceContent();
  clearFeedback();
}

function handleEditorChange(val) {
  if (state.stage === 'sandbox') {
    state.sandboxCode = val;
    return;
  }
  const m = getMission();
  saveDraft(state.profile?.id, m.id, val);
  state.drafts[m.id] = val;

  if (state.profile) {
    clearTimeout(state.autosaveTimer);
    state.autosaveTimer = setTimeout(() => {
      if (val.trim() && val.trim() !== m.starterCode.trim()) {
        const flags = getFlags(m.id);
        saveMissionProgress(state.profile.id, m.id, {
          status: state.progressMap[m.id]?.status || 'in_progress',
          saved_code: val,
          attempts_count: flags.attempts_count,
          used_hint: flags.used_hint,
          used_scratch_bridge: flags.used_scratch_bridge
        }).then((r) => {
          $('syncStatus').textContent = t(state.lang, r.ok ? 'savedCloud' : 'syncError');
        });
      }
    }, CONFIG.CLOUD_AUTOSAVE_MS);
  }
}

function showFriendlyError(errObj, code) {
  state.lastError = { errObj, code };
  const tr = translateError(errObj, code, state.lang);
  $('errorTypeBadge').textContent = tr.badge;
  $('errorFriendlyText').textContent = tr.explanation;
  $('errorTipText').innerHTML = `<strong>${escapeHtml(t(state.lang, 'errorFixLabel'))}</strong>${escapeHtml(tr.tip)}`;
  $('errorRawText').textContent = errObj.raw || `${errObj.type}: ${errObj.message}`;
  $('errorBox').classList.remove('is-hidden');
  if (tr.line) editor.setErrorLine(tr.line);
}

function stopAutoStep() {
  if (state.autoTimer) {
    clearInterval(state.autoTimer);
    state.autoTimer = null;
    $('btnStepAuto').textContent = t(state.lang, 'stepperAuto');
  }
}

function renderTraceStep(idx) {
  const total = state.traceSteps.length;
  if (total === 0) return;
  const clamped = Math.max(0, Math.min(total - 1, idx));
  state.traceIdx = clamped;
  const step = state.traceSteps[clamped];

  $('stepperCard').classList.remove('is-hidden');
  $('stepperInfo').textContent = t(state.lang, 'stepperInfo', { cur: clamped + 1, total, line: step.line });
  $('btnStepStart').disabled = clamped === 0;
  $('btnStepPrev').disabled = clamped === 0;
  $('btnStepNext').disabled = clamped === total - 1;
  $('btnStepEnd').disabled = clamped === total - 1;
  $('btnStepAuto').textContent = t(state.lang, state.autoTimer ? 'stepperPause' : 'stepperAuto');

  if (!state.lastError) editor.setActiveLine(step.line);
  renderMemoryInspector($('memoryGrid'), step.vars, { changed: step.changed, oldValues: step.oldValues }, state.lang, false);
  if (!state.lastError) {
    $('consoleOutput').textContent = step.output || '';
    const visType = state.stage === 'practice' ? getMission().visualizerType : 'sandbox';
    renderSceneVisualizer($('sceneContainer'), visType, step.output, state.lang);
  }
}

async function handleRunCode() {
  stopAutoStep();
  $('errorBox').classList.add('is-hidden');
  $('gradingPanel').classList.add('is-hidden');
  editor.clearLineMarkers();
  state.lastError = null;

  const code = editor.getValue();
  const stdin = $('stdinInput').value;
  if (state.stage === 'sandbox') {
    state.sandboxCode = code;
    state.sandboxStdin = stdin;
  }

  $('consoleOutput').innerHTML = `<span class="console-muted">...</span>`;
  const res = await runPython(code, stdin, { allowPrompt: true, trace: true });

  state.traceSteps = res.trace || [];
  const visType = state.stage === 'practice' ? getMission().visualizerType : 'sandbox';

  if (res.error) {
    const partial = res.output ? `${escapeHtml(res.output)}\n` : '';
    $('consoleOutput').innerHTML = `${partial}<span class="console-err">${escapeHtml(t(state.lang, 'consoleStopped', { type: res.error.type }))}</span>`;
    showFriendlyError(res.error, code);
    if (state.traceSteps.length > 0) renderTraceStep(state.traceSteps.length - 1);
    else renderMemoryInspector($('memoryGrid'), res.vars, {}, state.lang, false);
    return;
  }

  if (state.traceSteps.length > 0) {
    renderTraceStep(state.traceSteps.length - 1);
  } else {
    $('stepperCard').classList.add('is-hidden');
    renderMemoryInspector($('memoryGrid'), res.vars, {}, state.lang, false);
  }

  if (!res.output) {
    $('consoleOutput').innerHTML = `<span class="console-muted">${escapeHtml(t(state.lang, 'consoleEmptyRun'))}</span>`;
  } else {
    $('consoleOutput').textContent = res.output;
  }
  renderSceneVisualizer($('sceneContainer'), visType, res.output, state.lang);
}

function renderGradingPanel(grade) {
  state.lastGrade = grade;
  const L = state.lang;
  const circle = $('gradeCircle');
  circle.textContent = `${grade.totalScore}`;
  circle.className = `grade-circle lvl-${grade.level}`;
  $('gradeTitle').textContent = t(L, 'gradeTitle', { score: grade.totalScore });
  $('gradeLevel').textContent = t(L, grade.level === 'high' ? 'levelHigh' : (grade.level === 'medium' ? 'levelMedium' : 'levelLow'));

  const badge = $('testSummaryBadge');
  badge.textContent = t(L, 'testsBadge', { passed: grade.passedCount, total: grade.totalCount });
  badge.className = `badge ${grade.passedAll ? 'badge-emerald' : 'badge-amber'}`;

  const crits = [
    { label: t(L, 'critRun'), val: grade.criteria.run, max: 2 },
    { label: t(L, 'critMethod'), val: grade.criteria.method, max: 2 },
    { label: t(L, 'critLogic'), val: grade.criteria.logic, max: 4 },
    { label: t(L, 'critFormat'), val: grade.criteria.format, max: 2 }
  ];
  $('criteriaGrid').innerHTML = crits.map((c) => {
    const pct = Math.round((c.val / c.max) * 100);
    const barCls = c.val === c.max ? 'is-full' : (c.val === 0 ? 'is-zero' : '');
    return `
      <div class="crit-item">
        <div class="crit-label">${escapeHtml(c.label)}</div>
        <div class="crit-val">${c.val} / ${c.max}</div>
        <div class="crit-bar ${barCls}"><span style="width:${pct}%"></span></div>
      </div>
    `;
  }).join('');

  const issues = [...(grade.methodIssues || [])];
  if (grade.cappedTo5) issues.unshift(t(L, 'capNotice'));
  if (issues.length > 0) {
    $('methodIssuesBox').innerHTML = issues.map((x) => `<div>• ${escapeHtml(x)}</div>`).join('');
    $('methodIssuesBox').classList.remove('is-hidden');
  } else {
    $('methodIssuesBox').classList.add('is-hidden');
  }

  $('testResultsBody').innerHTML = grade.testResults.map((r) => {
    const statusBadge = r.passed
      ? `<span class="badge badge-emerald">${escapeHtml(t(L, 'statusPass'))}</span>`
      : (r.loosePassed
          ? `<span class="badge badge-amber">${escapeHtml(t(L, 'statusFormat'))}</span>`
          : `<span class="badge badge-rose">${escapeHtml(t(L, 'statusFail'))}</span>`);
    return `
      <tr>
        <td><strong>#${r.num}</strong></td>
        <td><pre>${escapeHtml(r.input || t(L, 'noInputText'))}</pre></td>
        <td><pre>${escapeHtml(r.expected)}</pre></td>
        <td><pre>${escapeHtml(r.actual)}</pre></td>
        <td>${statusBadge}</td>
      </tr>
    `;
  }).join('');

  $('gradingPanel').classList.remove('is-hidden');
}

async function handleCheckMission() {
  if (state.stage !== 'practice') return;
  stopAutoStep();
  $('errorBox').classList.add('is-hidden');
  $('gradingPanel').classList.add('is-hidden');
  editor.clearLineMarkers();
  state.lastError = null;

  const m = getMission();
  const code = editor.getValue();
  const grade = await gradeMission(m, code, state.lang);

  if (grade.status === 'not_started') {
    showToast(t(state.lang, 'notStartedMsg'), true);
    return;
  }

  renderMemoryInspector($('memoryGrid'), grade.firstVars, {}, state.lang, false);
  if (grade.firstError) {
    showFriendlyError(grade.firstError, code);
    $('consoleOutput').innerHTML = `<span class="console-err">${escapeHtml(t(state.lang, 'consoleStopped', { type: grade.firstError.type }))}</span>`;
  } else {
    const firstOut = grade.testResults[0]?.actual || '';
    $('consoleOutput').textContent = firstOut;
    renderSceneVisualizer($('sceneContainer'), m.visualizerType, firstOut, state.lang);
  }

  renderGradingPanel(grade);

  const flags = getFlags(m.id);
  flags.attempts_count++;
  const prevRow = state.progressMap[m.id];
  const wasCompleted = prevRow?.status === 'completed';
  const newBest = Math.max(prevRow?.auto_score || 0, grade.totalScore);
  const nextStatus = (wasCompleted || grade.passedAll) ? 'completed' : 'in_progress';

  state.progressMap[m.id] = {
    ...(prevRow || {}),
    mission_id: m.id,
    status: nextStatus,
    saved_code: code,
    auto_score: newBest,
    last_score: grade.totalScore,
    score_breakdown: grade.criteria,
    attempts_count: flags.attempts_count,
    used_hint: flags.used_hint,
    used_scratch_bridge: flags.used_scratch_bridge
  };

  let earnedXpNow = false;
  if (grade.passedAll && !wasCompleted) {
    earnedXpNow = true;
    if (state.profile) state.profile.xp = Number(state.profile.xp || 0) + m.xp;
  }

  if (state.profile) {
    const [pRes, aRes] = await Promise.all([
      saveMissionProgress(state.profile.id, m.id, {
        status: nextStatus,
        saved_code: code,
        auto_score: newBest,
        last_score: grade.totalScore,
        score_breakdown: grade.criteria,
        attempts_count: flags.attempts_count,
        used_hint: flags.used_hint,
        used_scratch_bridge: flags.used_scratch_bridge
      }),
      logAttempt(state.profile.id, m.id, {
        is_success: grade.passedAll,
        attempt_score: grade.totalScore,
        score_breakdown: grade.criteria,
        error_type: grade.firstError?.type || (grade.methodIssues.length ? 'MethodRule' : (!grade.passedAll ? 'WrongOutput' : null)),
        error_line: grade.firstError?.line || null,
        error_message: grade.firstError?.message || (grade.methodIssues[0] || null),
        submitted_code: code
      })
    ]);
    if (earnedXpNow) await updateStudentXp(state.profile.id, state.profile.xp);
    $('syncStatus').textContent = t(state.lang, (pRes.ok && aRes.ok) ? 'savedCloud' : 'syncError');
  }

  updateHeaderProfile();
  updateStageTabs();
  renderMissionSwitcher();
  if (state.progressMap[m.id]?.auto_score != null) {
    $('missionScoreBadge').textContent = t(state.lang, 'scoreChip', { score: state.progressMap[m.id].auto_score });
    $('missionScoreBadge').classList.remove('is-hidden');
  }

  if (grade.passedAll) {
    $('celebrateXpBadge').textContent = earnedXpNow
      ? t(state.lang, 'celebrateXp', { xp: m.xp })
      : t(state.lang, 'celebrateDoneXp', { xp: m.xp });
    $('celebrateTitle').textContent = t(state.lang, 'celebrateTitle', { code: m.codeNum });
    const nextMission = MOD.missions[MOD.missions.findIndex((x) => x.id === m.id) + 1];
    $('celebrateDesc').textContent = nextMission
      ? pick(nextMission.title, state.lang)
      : t(state.lang, 'sandboxTitle');
    $('btnCelebrateNext').textContent = t(state.lang, nextMission ? 'celebrateNext' : 'celebrateSandbox');
    $('btnCelebrateNext').onclick = () => {
      $('celebrationModal').classList.add('is-hidden');
      if (nextMission) selectMission(nextMission.id);
      else switchStage('sandbox');
    };
    $('celebrationModal').classList.remove('is-hidden');
  }
}

function handleQuizProgress(quizId, answers) {
  state.quizDrafts[quizId] = { ...answers };
  saveQuizDraft(state.profile?.id, quizId, state.quizDrafts[quizId]);
}

function handleQuizReset(quizId) {
  delete state.quizDrafts[quizId];
  deleteQuizDraft(state.profile?.id, quizId);
}

async function handleQuizComplete(result) {
  state.quizMap[MOD.quizId] = result;
  quizRunner.setRecord(result);
  updateStageTabs();
  if (state.profile) {
    const r = await saveQuizResult(state.profile.id, MOD.quizId, result);
    if (r.ok) {
      deleteQuizDraft(state.profile.id, MOD.quizId);
    } else {
      showToast(t(state.lang, 'syncError'), true);
    }
  } else {
    deleteQuizDraft(null, MOD.quizId);
  }
}

async function handleQuizSkip(result) {
  // Не пишем повторный skip подряд, если последний статус уже skipped
  const prev = state.quizMap[MOD.quizId];
  if (!prev) {
    state.quizMap[MOD.quizId] = { ...result, score: null };
    if (state.profile) {
      const r = await saveQuizResult(state.profile.id, MOD.quizId, result);
      if (!r.ok) showToast(t(state.lang, 'syncError'), true);
    }
  }
  updateStageTabs();
  showToast(t(state.lang, 'quizSkipToast'));
  switchStage('practice');
}

function toggleHelper(kind) {
  const m = getMission();
  const flags = getFlags(m.id);
  if (kind === 'hint') {
    state.hintOpen = !state.hintOpen;
    $('hintPanel').classList.toggle('is-hidden', !state.hintOpen);
    if (state.hintOpen && !flags.used_hint) {
      flags.used_hint = true;
      persistFlags(m);
    }
  } else {
    state.scratchOpen = !state.scratchOpen;
    $('scratchPanel').classList.toggle('is-hidden', !state.scratchOpen);
    if (state.scratchOpen && !flags.used_scratch_bridge) {
      flags.used_scratch_bridge = true;
      persistFlags(m);
    }
  }
}

function persistFlags(m) {
  if (!state.profile) return;
  const flags = getFlags(m.id);
  const row = state.progressMap[m.id];
  saveMissionProgress(state.profile.id, m.id, {
    status: row?.status || 'in_progress',
    saved_code: editor.getValue(),
    auto_score: row?.auto_score ?? null,
    attempts_count: flags.attempts_count,
    used_hint: flags.used_hint,
    used_scratch_bridge: flags.used_scratch_bridge
  });
}

function setAuthMode(mode) {
  state.authMode = mode;
  $('tabLoginMode').classList.toggle('is-active', mode === 'login');
  $('tabSignupMode').classList.toggle('is-active', mode === 'signup');
  $('signupExtraFields').classList.toggle('is-hidden', mode !== 'signup');
  $('btnAuthSubmit').textContent = t(state.lang, mode === 'login' ? 'authSubmitLogin' : 'authSubmitSignup');
  $('authError').classList.add('is-hidden');
}

async function restoreSession() {
  const bundle = await loadSessionBundle();
  if (!bundle) {
    state.profile = null;
    state.progressMap = {};
    state.quizMap = {};
    state.localFlags = {};
    state.drafts = loadDrafts(null);
    state.quizDrafts = loadQuizDrafts(null);
    updateHeaderProfile();
    updateStageTabs();
    if (state.stage === 'quiz') {
      quizRunner.setData(MOD.quiz, null, state.lang, state.quizDrafts[MOD.quizId]);
    }
    return;
  }
  state.profile = bundle.profile;
  state.progressMap = bundle.progressMap;
  state.quizMap = bundle.quizMap;
  state.localFlags = {};
  state.drafts = loadDrafts(bundle.profile.id);
  state.quizDrafts = loadQuizDrafts(bundle.profile.id);
  updateHeaderProfile();
  updateStageTabs();
  if (state.stage === 'quiz') {
    quizRunner.setData(MOD.quiz, state.quizMap[MOD.quizId], state.lang, state.quizDrafts[MOD.quizId]);
  }
  if (state.stage === 'practice') renderWorkspaceContent();
}

function wireEvents() {
  $('btnLangRu').onclick = () => switchLang('ru');
  $('btnLangKz').onclick = () => switchLang('kz');

  document.querySelectorAll('.stage-tab').forEach((btn) => {
    btn.onclick = () => switchStage(btn.dataset.stage);
  });

  $('btnToggleScratch').onclick = () => toggleHelper('scratch');
  $('btnToggleHint').onclick = () => toggleHelper('hint');
  $('btnCloseScratch').onclick = () => { state.scratchOpen = false; $('scratchPanel').classList.add('is-hidden'); };
  $('btnCloseHint').onclick = () => { state.hintOpen = false; $('hintPanel').classList.add('is-hidden'); };

  $('btnRunCode').onclick = handleRunCode;
  $('btnCheckMission').onclick = handleCheckMission;
  $('btnClearConsole').onclick = () => {
    $('consoleOutput').innerHTML = `<span class="console-muted">${escapeHtml(t(state.lang, 'consoleIdle'))}</span>`;
  };

  $('btnSavePy').onclick = () => {
    const fileName = state.stage === 'practice' ? `PyQuest6_${getMission().codeNum}.py` : 'PyQuest6_Sandbox.py';
    downloadPyFile(editor.getValue(), fileName);
    showToast(t(state.lang, 'fileSaved', { name: fileName }));
  };
  $('btnLoadPy').onclick = () => $('pyFileInput').click();
  $('pyFileInput').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const code = await readPyFile(file);
      editor.setValue(code);
      handleEditorChange(code);
      clearFeedback();
      showToast(t(state.lang, 'fileLoaded', { name: file.name }));
    } catch {
      showToast(t(state.lang, 'fileError'), true);
    }
    e.target.value = '';
  };

  $('btnResetCode').onclick = () => $('resetConfirmBar').classList.remove('is-hidden');
  $('btnCancelReset').onclick = () => $('resetConfirmBar').classList.add('is-hidden');
  $('btnConfirmReset').onclick = () => {
    $('resetConfirmBar').classList.add('is-hidden');
    if (state.stage === 'practice') {
      const m = getMission();
      deleteDraft(state.profile?.id, m.id);
      delete state.drafts[m.id];
      editor.setValue(m.starterCode);
      $('stdinInput').value = m.defaultStdin || '';
    } else {
      state.sandboxCode = MOD.sandboxPresets[0].code;
      editor.setValue(state.sandboxCode);
      $('stdinInput').value = MOD.sandboxPresets[0].stdin;
    }
    clearFeedback();
  };

  // Stepper controls
  $('btnStepStart').onclick = () => { stopAutoStep(); renderTraceStep(0); };
  $('btnStepPrev').onclick = () => { stopAutoStep(); renderTraceStep(state.traceIdx - 1); };
  $('btnStepNext').onclick = () => { stopAutoStep(); renderTraceStep(state.traceIdx + 1); };
  $('btnStepEnd').onclick = () => { stopAutoStep(); renderTraceStep(state.traceSteps.length - 1); };
  $('btnStepAuto').onclick = () => {
    if (state.autoTimer) {
      stopAutoStep();
      return;
    }
    if (state.traceIdx >= state.traceSteps.length - 1) state.traceIdx = -1;
    state.autoTimer = setInterval(() => {
      if (state.traceIdx < state.traceSteps.length - 1) renderTraceStep(state.traceIdx + 1);
      else stopAutoStep();
    }, 950);
    $('btnStepAuto').textContent = t(state.lang, 'stepperPause');
  };

  // Auth modal
  const openAuth = () => { setAuthMode('login'); $('authModal').classList.remove('is-hidden'); };
  $('btnAuthOpen').onclick = () => { if (!state.profile) openAuth(); };
  $('btnGuestLogin').onclick = openAuth;
  $('btnCloseAuth').onclick = () => $('authModal').classList.add('is-hidden');
  $('tabLoginMode').onclick = () => setAuthMode('login');
  $('tabSignupMode').onclick = () => setAuthMode('signup');
  $('btnLogout').onclick = async () => {
    await signOut();
    state.profile = null;
    state.progressMap = {};
    state.quizMap = {};
    state.localFlags = {};
    state.drafts = loadDrafts(null);
    state.quizDrafts = loadQuizDrafts(null);
    updateHeaderProfile();
    updateStageTabs();
    if (state.stage === 'quiz') {
      quizRunner.setData(MOD.quiz, null, state.lang, state.quizDrafts[MOD.quizId]);
    }
    if (state.stage === 'practice') renderWorkspaceContent();
    showToast(t(state.lang, 'logoutToast'));
  };

  $('authForm').onsubmit = async (e) => {
    e.preventDefault();
    const errBox = $('authError');
    errBox.classList.add('is-hidden');
    const login = $('authLogin').value.trim().toLowerCase();
    const password = $('authPassword').value;

    if (!/^[a-z0-9_]{3,32}$/.test(login)) {
      errBox.textContent = t(state.lang, 'authBadLogin');
      errBox.classList.remove('is-hidden');
      return;
    }

    let res;
    if (state.authMode === 'login') {
      res = await signInStudent({ login, password });
    } else {
      const fullName = $('authFullName').value.trim();
      const classCode = $('authClassCode').value.trim().toUpperCase();
      if (fullName.length < 2 || !classCode) {
        errBox.textContent = t(state.lang, 'authNeedFields');
        errBox.classList.remove('is-hidden');
        return;
      }
      res = await signUpStudent({ login, password, fullName, classCode });
    }

    if (!res.ok) {
      errBox.textContent = res.error;
      errBox.classList.remove('is-hidden');
      return;
    }

    $('authModal').classList.add('is-hidden');
    await restoreSession();
  };

  $('btnCelebrateStay').onclick = () => $('celebrationModal').classList.add('is-hidden');
}

function switchLang(lang) {
  state.lang = lang;
  setSavedLang(lang);
  applyStaticLabels();
  lecturePlayer.setLang(lang);
  quizRunner.setLang(lang);
  if (state.stage === 'practice' || state.stage === 'sandbox') {
    const saved = editor.getValue();
    renderWorkspaceContent();
    editor.setValue(saved);
    if (state.lastError) showFriendlyError(state.lastError.errObj, state.lastError.code);
    if (state.lastGrade) renderGradingPanel(state.lastGrade);
    if (state.traceIdx >= 0) renderTraceStep(state.traceIdx);
  }
}

async function init() {
  wireEvents();
  applyStaticLabels();
  lecturePlayer.setData(MOD, state.lang);
  quizRunner.setData(MOD.quiz, null, state.lang, state.quizDrafts[MOD.quizId]);
  switchStage('lecture');

  ensureSkulptLoaded().then((status) => {
    state.skulptReady = status.ready;
    state.skulptSource = status.ready ? status.source : 'failed';
    updateEngineBadge();
  });

  await restoreSession();
}

init();
