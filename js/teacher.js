import { CONFIG } from './config.js';
import { escapeHtml, pick } from './i18n.js';
import { MODULES } from '../data/modules.js';

const $ = (id) => document.getElementById(id);

const ERROR_LABELS = {
  SyntaxError: 'Синтаксическая ошибка (SyntaxError)',
  IndentationError: 'Ошибка отступа (IndentationError)',
  NameError: 'Неизвестное имя / регистр (NameError)',
  TypeError: 'Несовместимые типы (TypeError)',
  ValueError: 'Некорректное значение (ValueError)',
  ZeroDivisionError: 'Деление на ноль (ZeroDivisionError)',
  EOFError: 'Не хватило input() (EOFError)',
  TimeoutError: 'Зацикливание (TimeoutError)',
  MethodRule: 'Нарушен способ решения / хардкод',
  WrongOutput: 'Неверный вывод'
};

const state = {
  sb: null,
  profile: null,
  activeTab: 'matrix',
  selectedClass: 'all',
  searchQuery: '',
  students: [],
  progressByKey: {},     // `${studentId}::${missionId}` -> row
  attemptsByKey: {},     // `${studentId}::${missionId}` -> rows[]
  attemptsAll: [],
  quizHistoryByKey: {},  // `${studentId}::${quizId}` -> rows[] (desc by created_at)
  classCodes: [],
  openStudentId: null
};

function showToast(msg, isError = false) {
  const el = $('tToast');
  el.textContent = msg;
  el.classList.toggle('is-error', isError);
  el.classList.remove('is-hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add('is-hidden'), 3500);
}

function getLevel(score) {
  if (score == null) return 'empty';
  if (score >= 8) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}

function getEffectiveScore(row) {
  if (!row) return null;
  if (row.manual_score != null) return Number(row.manual_score);
  if (row.auto_score != null) return Number(row.auto_score);
  return null;
}

function avgOf(nums) {
  const valid = nums.filter((x) => typeof x === 'number' && !Number.isNaN(x));
  if (!valid.length) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  } catch {
    return String(iso);
  }
}

function getFilteredStudents({ withSearch = true } = {}) {
  const q = state.searchQuery.trim().toLowerCase();
  return state.students.filter((s) => {
    if (state.selectedClass !== 'all' && s.class_name !== state.selectedClass) return false;
    if (withSearch && q) {
      const hay = `${s.full_name} ${s.login} ${s.class_name}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function showView(name) {
  $('teacherLoginView').classList.toggle('is-hidden', name !== 'login');
  $('teacherDeniedView').classList.toggle('is-hidden', name !== 'denied');
  $('teacherAppView').classList.toggle('is-hidden', name !== 'app');
}

function switchTab(tab) {
  state.activeTab = tab;
  $('tTabMatrix').classList.toggle('is-active', tab === 'matrix');
  $('tTabAnalytics').classList.toggle('is-active', tab === 'analytics');
  $('tTabCodes').classList.toggle('is-active', tab === 'codes');

  $('tViewMatrix').classList.toggle('is-hidden', tab !== 'matrix');
  $('tViewAnalytics').classList.toggle('is-hidden', tab !== 'analytics');
  $('tViewCodes').classList.toggle('is-hidden', tab !== 'codes');

  if (tab === 'analytics') renderAnalytics();
  if (tab === 'codes') renderClassCodes();
}

function initSupabase() {
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    throw new Error('Supabase SDK не загрузился');
  }
  state.sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
}

async function fetchCurrentProfile() {
  const { data: userData } = await state.sb.auth.getUser();
  if (!userData?.user) return null;
  const { data, error } = await state.sb
    .from('profiles')
    .select('id, login, full_name, class_name, role')
    .eq('id', userData.user.id)
    .single();
  if (error) return null;
  return data;
}

async function loadDashboardData() {
  const [profRes, progRes, attRes, quizRes, codeRes] = await Promise.all([
    state.sb.from('profiles')
      .select('id, login, full_name, class_name, role, xp, created_at')
      .eq('role', 'student')
      .order('class_name')
      .order('full_name'),
    state.sb.from('mission_progress')
      .select('student_id, mission_id, status, saved_code, auto_score, last_score, score_breakdown, manual_score, teacher_comment, attempts_count, used_hint, used_scratch_bridge, updated_at'),
    state.sb.from('attempts_log')
      .select('id, student_id, mission_id, is_success, attempt_score, score_breakdown, error_type, error_line, error_message, submitted_code, created_at')
      .order('created_at', { ascending: false })
      .limit(2000),
    state.sb.from('quiz_results')
      .select('id, student_id, quiz_id, status, score, total_questions, answers_json, created_at')
      .order('created_at', { ascending: false }),
    state.sb.from('class_codes')
      .select('code, class_name, is_active, created_at')
      .order('class_name')
  ]);

  if (profRes.error || progRes.error || attRes.error || quizRes.error || codeRes.error) {
    const msg = profRes.error?.message || progRes.error?.message || attRes.error?.message || quizRes.error?.message || codeRes.error?.message;
    showToast(`Ошибка загрузки БД: ${msg}`, true);
    return;
  }

  state.students = profRes.data || [];
  state.progressByKey = {};
  for (const r of progRes.data || []) {
    state.progressByKey[`${r.student_id}::${r.mission_id}`] = r;
  }

  state.attemptsAll = attRes.data || [];
  state.attemptsByKey = {};
  for (const a of state.attemptsAll) {
    const k = `${a.student_id}::${a.mission_id}`;
    if (!state.attemptsByKey[k]) state.attemptsByKey[k] = [];
    state.attemptsByKey[k].push(a);
  }

  state.quizHistoryByKey = {};
  for (const q of quizRes.data || []) {
    const k = `${q.student_id}::${q.quiz_id}`;
    if (!state.quizHistoryByKey[k]) state.quizHistoryByKey[k] = [];
    state.quizHistoryByKey[k].push(q);
  }

  state.classCodes = codeRes.data || [];
  populateClassFilter();
  renderAll();
}

function populateClassFilter() {
  const names = new Set();
  for (const s of state.students) names.add(s.class_name);
  for (const c of state.classCodes) names.add(c.class_name);
  const sorted = Array.from(names).sort((a, b) => a.localeCompare(b, 'ru'));

  const prev = state.selectedClass;
  $('tClassFilter').innerHTML = `<option value="all">Все классы</option>` +
    sorted.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
  if (prev !== 'all' && names.has(prev)) $('tClassFilter').value = prev;
  else {
    state.selectedClass = 'all';
    $('tClassFilter').value = 'all';
  }
}

function renderAll() {
  renderKpis();
  renderMatrix();
  if (state.activeTab === 'analytics') renderAnalytics();
  if (state.activeTab === 'codes') renderClassCodes();
  if (state.openStudentId) renderStudentModal(state.openStudentId);
}

function renderKpis() {
  const students = getFilteredStudents({ withSearch: false });
  const ids = new Set(students.map((s) => s.id));

  const studentAvgs = [];
  let skippedLatest = 0;
  let completedLatest = 0;

  for (const s of students) {
    const scores = [];
    for (const mod of MODULES) {
      for (const m of mod.missions) {
        const eff = getEffectiveScore(state.progressByKey[`${s.id}::${m.id}`]);
        if (eff != null) scores.push(eff);
      }
      const hist = state.quizHistoryByKey[`${s.id}::${mod.quizId}`] || [];
      if (hist.length > 0) {
        if (hist[0].status === 'skipped') skippedLatest++;
        else if (hist[0].status === 'completed') completedLatest++;
      }
    }
    const a = avgOf(scores);
    if (a != null) studentAvgs.push(a);
  }

  const classAvg = avgOf(studentAvgs);

  const errCounts = {};
  for (const att of state.attemptsAll) {
    if (!ids.has(att.student_id) || !att.error_type) continue;
    errCounts[att.error_type] = (errCounts[att.error_type] || 0) + 1;
  }
  const topErr = Object.entries(errCounts).sort((a, b) => b[1] - a[1])[0];

  $('tKpiGrid').innerHTML = `
    <div class="t-kpi">
      <div class="t-kpi-label">Учеников</div>
      <div class="t-kpi-val">${students.length}</div>
      <div class="t-kpi-sub">${escapeHtml(state.selectedClass === 'all' ? 'Все классы' : `Класс ${state.selectedClass}`)}</div>
    </div>
    <div class="t-kpi">
      <div class="t-kpi-label">Средний балл</div>
      <div class="t-kpi-val">${classAvg != null ? `${Math.round(classAvg)} / 10` : '—'}</div>
      <div class="t-kpi-sub">${classAvg != null ? `Точно: ${classAvg.toFixed(1)} · оценено: ${studentAvgs.length}` : 'Пока нет проверок'}</div>
    </div>
    <div class="t-kpi">
      <div class="t-kpi-label">Мини-тесты</div>
      <div class="t-kpi-val">${completedLatest} <span style="font-size:15px;color:var(--amber)">/ ${skippedLatest} проп.</span></div>
      <div class="t-kpi-sub">По последнему статусу каждого ученика</div>
    </div>
    <div class="t-kpi">
      <div class="t-kpi-label">Частая ошибка</div>
      <div class="t-kpi-val" style="font-size:17px">${topErr ? escapeHtml(topErr[0]) : '—'}</div>
      <div class="t-kpi-sub">${topErr ? `Встретилась ${topErr[1]} раз(а)` : 'Ошибок пока нет'}</div>
    </div>
  `;
}

function renderMatrix() {
  const students = getFilteredStudents({ withSearch: true });
  if (!students.length) {
    $('tMatrixWrap').innerHTML = `<div class="t-empty">Нет учеников по выбранному фильтру.</div>`;
    return;
  }

  let headCols = `<th class="t-sticky-col">Ученик</th>`;
  for (const mod of MODULES) {
    headCols += `<th class="t-cell-center">${escapeHtml(mod.code)} Тест</th>`;
    for (const m of mod.missions) {
      headCols += `<th class="t-cell-center" title="${escapeHtml(pick(m.title, 'ru'))}">${escapeHtml(m.codeNum)}</th>`;
    }
    headCols += `<th class="t-cell-center">Ср. ${escapeHtml(mod.code)}</th>`;
  }
  headCols += `<th class="t-cell-center">Итог</th>`;

  const rowsHtml = students.map((s) => {
    let cells = `
      <td class="t-sticky-col">
        <div class="t-student-name">${escapeHtml(s.full_name)}</div>
        <div class="t-student-meta">${escapeHtml(s.login)} · ${escapeHtml(s.class_name)} · ${Number(s.xp || 0)} XP</div>
      </td>
    `;

    const allScores = [];
    for (const mod of MODULES) {
      // Статус теста
      const qHist = state.quizHistoryByKey[`${s.id}::${mod.quizId}`] || [];
      if (!qHist.length) {
        cells += `<td class="t-cell-center"><span class="t-score-pill lvl-empty">—</span></td>`;
      } else {
        const latest = qHist[0];
        const hadSkip = qHist.some((x) => x.status === 'skipped');
        if (latest.status === 'skipped') {
          cells += `<td class="t-cell-center"><span class="badge badge-amber">Пропущен</span></td>`;
        } else {
          const pct = latest.total_questions ? latest.score / latest.total_questions : 0;
          const lvl = pct >= 0.75 ? 'lvl-high' : (pct >= 0.5 ? 'lvl-medium' : 'lvl-low');
          cells += `<td class="t-cell-center">
            <span class="t-score-pill ${lvl}">${latest.score}/${latest.total_questions}</span>
            ${hadSkip ? `<div class="t-cell-flags">был пропуск</div>` : ''}
          </td>`;
        }
      }

      // Миссии параграфа
      const modScores = [];
      for (const m of mod.missions) {
        const row = state.progressByKey[`${s.id}::${m.id}`];
        const eff = getEffectiveScore(row);
        if (eff == null) {
          cells += `<td class="t-cell-center"><span class="t-score-pill lvl-empty">—</span></td>`;
        } else {
          modScores.push(eff);
          allScores.push(eff);
          const flags = [];
          if (row.manual_score != null) flags.push('✎');
          if (row.used_hint) flags.push('💡');
          if (row.used_scratch_bridge) flags.push('🧩');
          if (row.attempts_count > 0) flags.push(`${row.attempts_count}п`);
          const tip = row.manual_score != null
            ? `Ручная оценка (авто: ${row.auto_score ?? '—'})`
            : `Автооценка: ${row.auto_score}`;
          cells += `<td class="t-cell-center" title="${escapeHtml(tip)}">
            <span class="t-score-pill lvl-${getLevel(eff)}">${eff}</span>
            ${flags.length ? `<div class="t-cell-flags">${flags.join(' ')}</div>` : ''}
          </td>`;
        }
      }

      const modAvg = avgOf(modScores);
      cells += `<td class="t-cell-center">
        ${modAvg != null
          ? `<span class="t-score-pill lvl-${getLevel(Math.round(modAvg))}">${Math.round(modAvg)}</span><span class="t-avg-sub">${modAvg.toFixed(1)}</span>`
          : `<span class="t-score-pill lvl-empty">—</span>`}
      </td>`;
    }

    const totalAvg = avgOf(allScores);
    cells += `<td class="t-cell-center">
      ${totalAvg != null
        ? `<span class="t-score-pill lvl-${getLevel(Math.round(totalAvg))}">${Math.round(totalAvg)}</span><span class="t-avg-sub">${totalAvg.toFixed(1)}</span>`
        : `<span class="t-score-pill lvl-empty">—</span>`}
    </td>`;

    return `<tr class="t-row-click" data-student-id="${escapeHtml(s.id)}">${cells}</tr>`;
  }).join('');

  $('tMatrixWrap').innerHTML = `
    <table class="t-table">
      <thead><tr>${headCols}</tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  $('tMatrixWrap').querySelectorAll('[data-student-id]').forEach((tr) => {
    tr.onclick = () => openStudentModal(tr.dataset.studentId);
  });
}

function renderAnalytics() {
  const students = getFilteredStudents({ withSearch: false });
  const ids = new Set(students.map((s) => s.id));
  $('tAnalyticsClassLabel').textContent = state.selectedClass === 'all'
    ? 'Учтены попытки по всем классам.'
    : `Класс: ${state.selectedClass}.`;

  // 1. Ошибки в коде
  const errCounts = {};
  let totalErrors = 0;
  for (const att of state.attemptsAll) {
    if (!ids.has(att.student_id) || !att.error_type) continue;
    errCounts[att.error_type] = (errCounts[att.error_type] || 0) + 1;
    totalErrors++;
  }
  const sortedErr = Object.entries(errCounts).sort((a, b) => b[1] - a[1]);

  if (!sortedErr.length) {
    $('tErrorsWrap').innerHTML = `<div class="t-empty">Ошибок в выбранном классе пока не зафиксировано.</div>`;
  } else {
    $('tErrorsWrap').innerHTML = `<div class="t-bar-list">` +
      sortedErr.map(([type, count]) => {
        const pct = Math.round((count / totalErrors) * 100);
        const label = ERROR_LABELS[type] || type;
        return `
          <div class="t-bar-item">
            <div class="t-bar-head">
              <span>${escapeHtml(label)}</span>
              <span>${count} (${pct}%)</span>
            </div>
            <div class="t-bar-track"><div class="t-bar-fill is-rose" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('') + `</div>`;
  }

  // 2. Аналитика встроенных тестов
  let quizHtml = '';
  for (const mod of MODULES) {
    const quiz = mod.quiz;
    let completed = 0;
    let skipped = 0;
    const scoreRatios = [];
    const qStats = {};
    for (const q of quiz.questions) {
      qStats[q.id] = { total: 0, correct: 0 };
    }

    for (const s of students) {
      const hist = state.quizHistoryByKey[`${s.id}::${mod.quizId}`] || [];
      if (!hist.length) continue;
      const latest = hist[0];
      if (latest.status === 'skipped') {
        skipped++;
      } else if (latest.status === 'completed') {
        completed++;
        if (latest.total_questions > 0 && latest.score != null) {
          scoreRatios.push(latest.score / latest.total_questions);
        }
        if (Array.isArray(latest.answers_json)) {
          for (const a of latest.answers_json) {
            if (!qStats[a.id]) continue;
            qStats[a.id].total++;
            if (a.is_correct) qStats[a.id].correct++;
          }
        }
      }
    }

    const avgRatio = avgOf(scoreRatios);
    const avgScoreTxt = avgRatio != null
      ? `${(avgRatio * quiz.questions.length).toFixed(1)} / ${quiz.questions.length}`
      : '—';

    quizHtml += `
      <div class="t-quiz-card">
        <strong>${escapeHtml(pick(quiz.title, 'ru'))}</strong>
        <div class="t-quiz-stats">
          <span class="badge badge-emerald">Прошли: ${completed}</span>
          <span class="badge badge-amber">Пропустили: ${skipped}</span>
          <span class="badge badge-indigo">Средний: ${avgScoreTxt}</span>
        </div>
        <div class="t-bar-list">
          ${quiz.questions.map((q) => {
            const st = qStats[q.id];
            const pct = st.total ? Math.round((st.correct / st.total) * 100) : 0;
            const fillCls = !st.total ? '' : (pct >= 75 ? 'is-emerald' : (pct >= 50 ? 'is-amber' : 'is-rose'));
            return `
              <div class="t-bar-item">
                <div class="t-bar-head">
                  <span>${escapeHtml(pick(q.q, 'ru'))}</span>
                  <span>${st.total ? `${st.correct}/${st.total} (${pct}%)` : 'нет ответов'}</span>
                </div>
                <div class="t-bar-track"><div class="t-bar-fill ${fillCls}" style="width:${pct}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }
  $('tQuizAnalyticsWrap').innerHTML = quizHtml;
}

function renderClassCodes() {
  const counts = {};
  for (const s of state.students) {
    counts[s.class_name] = (counts[s.class_name] || 0) + 1;
  }

  if (!state.classCodes.length) {
    $('tCodesTableBody').innerHTML = `<tr><td colspan="5" class="t-empty">Кодов классов пока нет.</td></tr>`;
    return;
  }

  $('tCodesTableBody').innerHTML = state.classCodes.map((c) => `
    <tr>
      <td><code style="font-family:var(--font-mono);font-weight:700">${escapeHtml(c.code)}</code></td>
      <td>${escapeHtml(c.class_name)}</td>
      <td>${counts[c.class_name] || 0}</td>
      <td>
        <span class="badge ${c.is_active ? 'badge-emerald' : 'badge-neutral'}">
          ${c.is_active ? 'Активен' : 'Выключен'}
        </span>
      </td>
      <td>
        <button type="button" class="btn btn-ghost btn-sm" data-toggle-code="${escapeHtml(c.code)}" data-next="${c.is_active ? 'false' : 'true'}">
          ${c.is_active ? 'Отключить' : 'Включить'}
        </button>
      </td>
    </tr>
  `).join('');

  $('tCodesTableBody').querySelectorAll('[data-toggle-code]').forEach((btn) => {
    btn.onclick = async () => {
      const code = btn.dataset.toggleCode;
      const isActive = btn.dataset.next === 'true';
      const { error } = await state.sb
        .from('class_codes')
        .update({ is_active: isActive })
        .eq('code', code);
      if (error) {
        showToast(error.message, true);
        return;
      }
      const target = state.classCodes.find((x) => x.code === code);
      if (target) target.is_active = isActive;
      renderClassCodes();
      showToast(`Код ${code}: ${isActive ? 'включён' : 'отключён'}`);
    };
  });
}

function openStudentModal(studentId) {
  state.openStudentId = studentId;
  renderStudentModal(studentId);
  $('tStudentModal').classList.remove('is-hidden');
}

function renderStudentModal(studentId) {
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return;

  $('tStudentModalTitle').textContent = s.full_name;
  $('tStudentModalSub').textContent = `Логин: ${s.login} · Класс: ${s.class_name} · ${Number(s.xp || 0)} XP`;

  let bodyHtml = '';

  for (const mod of MODULES) {
    bodyHtml += `<h4 class="t-section-title">${escapeHtml(pick(mod.title, 'ru'))}</h4>`;

    // Встроенный тест
    const qHist = state.quizHistoryByKey[`${s.id}::${mod.quizId}`] || [];
    if (!qHist.length) {
      bodyHtml += `<div class="t-mission-box"><strong>Мини-тест:</strong> <span class="badge badge-neutral">Не открывал</span></div>`;
    } else {
      const latest = qHist[0];
      const badgeHtml = latest.status === 'skipped'
        ? `<span class="badge badge-amber">Пропущен (${fmtDate(latest.created_at)})</span>`
        : `<span class="badge badge-emerald">${latest.score} / ${latest.total_questions} (${fmtDate(latest.created_at)})</span>`;

      const ansHtml = (latest.status === 'completed' && Array.isArray(latest.answers_json))
        ? latest.answers_json.map((a) => {
            const qDef = mod.quiz.questions.find((q) => q.id === a.id);
            const qText = qDef ? pick(qDef.q, 'ru') : a.id;
            const chosenTxt = qDef?.options[a.chosen] ?? a.chosen;
            const corrTxt = qDef?.options[a.correct] ?? a.correct;
            return `<div class="t-q-ans">
              <span>${escapeHtml(qText)}</span>
              <span style="white-space:nowrap;font-weight:700;color:${a.is_correct ? '#065f46' : '#9f1239'}">
                ${a.is_correct ? '✅' : '❌'} ${escapeHtml(String(chosenTxt))}${!a.is_correct ? ` (верно: ${escapeHtml(String(corrTxt))})` : ''}
              </span>
            </div>`;
          }).join('')
        : '';

      const histHtml = qHist.length > 1
        ? `<details class="t-details"><summary>Вся история попыток теста (${qHist.length})</summary>` +
          qHist.map((h) => `<div class="t-q-ans"><span>${fmtDate(h.created_at)}</span><span>${h.status === 'skipped' ? 'Пропущен' : `${h.score}/${h.total_questions}`}</span></div>`).join('') +
          `</details>`
        : '';

      bodyHtml += `
        <div class="t-mission-box">
          <div class="t-mission-top">
            <strong>Мини-тест ${escapeHtml(mod.code)}</strong>
            ${badgeHtml}
          </div>
          ${ansHtml}
          ${histHtml}
        </div>
      `;
    }

    // Практические миссии
    for (const m of mod.missions) {
      const row = state.progressByKey[`${s.id}::${m.id}`];
      const attempts = state.attemptsByKey[`${s.id}::${m.id}`] || [];
      const eff = getEffectiveScore(row);

      if (!row) {
        bodyHtml += `
          <div class="t-mission-box">
            <div class="t-mission-top">
              <strong>${escapeHtml(pick(m.title, 'ru'))}</strong>
              <span class="t-score-pill lvl-empty">Не сдано</span>
            </div>
            <p class="brand-sub" style="margin:0">Ученик ещё не приступал к задаче — ручная оценка станет доступна после первой попытки или сохранения черновика.</p>
          </div>
        `;
        continue;
      }

      const bd = row.score_breakdown || {};
      const critHtml = row.score_breakdown ? `
        <div class="t-mini-criteria">
          <div class="t-mini-crit">Запуск: <strong>${bd.run ?? '—'}/2</strong></div>
          <div class="t-mini-crit">Способ: <strong>${bd.method ?? '—'}/2</strong></div>
          <div class="t-mini-crit">Логика: <strong>${bd.logic ?? '—'}/4</strong></div>
          <div class="t-mini-crit">Формат: <strong>${bd.format ?? '—'}/2</strong></div>
        </div>
      ` : '';

      const optsHtml = `<option value="">Авто (${row.auto_score ?? '—'})</option>` +
        Array.from({ length: 10 }, (_, i) => i + 1)
          .map((n) => `<option value="${n}" ${Number(row.manual_score) === n ? 'selected' : ''}>${n} / 10</option>`)
          .join('');

      const attemptsHtml = attempts.length
        ? `<details class="t-details"><summary>История проверок (${attempts.length})</summary>` +
          attempts.map((a) => `
            <div class="t-attempt-row">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px">
                <strong>${fmtDate(a.created_at)}</strong>
                <span>Оценка: <strong>${a.attempt_score ?? '—'}/10</strong> ${a.error_type ? `· ${escapeHtml(a.error_type)}${a.error_line ? ` (стр. ${a.error_line})` : ''}` : '· без ошибок'}</span>
              </div>
              <pre class="t-code-preview">${escapeHtml(a.submitted_code)}</pre>
            </div>
          `).join('') + `</details>`
        : '';

      bodyHtml += `
        <div class="t-mission-box">
          <div class="t-mission-top">
            <div>
              <strong>${escapeHtml(pick(m.title, 'ru'))}</strong>
              <div class="t-student-meta">
                Попыток: ${row.attempts_count || 0}
                ${row.used_hint ? ' · 💡 подсказка' : ''}
                ${row.used_scratch_bridge ? ' · 🧩 Scratch' : ''}
                · обновлено: ${fmtDate(row.updated_at)}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              ${row.auto_score != null ? `<span class="badge badge-neutral">Авто: ${row.auto_score}/10</span>` : ''}
              <span class="t-score-pill lvl-${getLevel(eff)}">${eff != null ? `${eff}/10` : '—'}</span>
            </div>
          </div>

          ${critHtml}

          <details class="t-details">
            <summary>Показать текущий сохранённый код</summary>
            <pre class="t-code-preview">${escapeHtml(row.saved_code || '')}</pre>
          </details>

          ${attemptsHtml}

          <form class="t-override-form" data-override-mission="${escapeHtml(m.id)}">
            <label style="font-size:12px;font-weight:700">Ручная оценка:</label>
            <select name="manual_score">${optsHtml}</select>
            <input name="teacher_comment" type="text" placeholder="Комментарий учителя..." value="${escapeHtml(row.teacher_comment || '')}">
            <button type="submit" class="btn btn-primary btn-sm">Сохранить</button>
          </form>
        </div>
      `;
    }
  }

  $('tStudentModalBody').innerHTML = bodyHtml;

  $('tStudentModalBody').querySelectorAll('[data-override-mission]').forEach((form) => {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const missionId = form.dataset.overrideMission;
      const rawScore = form.manual_score.value;
      const manualScore = rawScore === '' ? null : Number(rawScore);
      const comment = form.teacher_comment.value.trim() || null;

      const { data, error } = await state.sb
        .from('mission_progress')
        .update({ manual_score: manualScore, teacher_comment: comment })
        .eq('student_id', s.id)
        .eq('mission_id', missionId)
        .select()
        .single();

      if (error || !data) {
        showToast(error?.message || 'Не удалось обновить оценку', true);
        return;
      }

      state.progressByKey[`${s.id}::${missionId}`] = data;
      renderAll();
      showToast('Оценка и комментарий сохранены');
    };
  });
}

function csvEscape(val) {
  let str = String(val ?? '');
  if (/^[=+@]/.test(str)) str = `'${str}`;
  if (/[;"\r\n]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function exportCsv() {
  const students = getFilteredStudents({ withSearch: true });
  if (!students.length) {
    showToast('Нет данных для экспорта', true);
    return;
  }

  const headers = ['ФИО', 'Логин', 'Класс', 'XP'];
  for (const mod of MODULES) {
    headers.push(`${mod.code} Тест`);
    for (const m of mod.missions) headers.push(`${mod.code} Миссия ${m.codeNum}`);
    headers.push(`Средний ${mod.code}`);
  }
  headers.push('Итоговый средний балл');

  const lines = [headers.map(csvEscape).join(';')];
  for (const s of students) {
    const row = [s.full_name, s.login, s.class_name, Number(s.xp || 0)];
    const allScores = [];

    for (const mod of MODULES) {
      const qHist = state.quizHistoryByKey[`${s.id}::${mod.quizId}`] || [];
      if (!qHist.length) row.push('—');
      else if (qHist[0].status === 'skipped') row.push('Пропущен');
      else {
        const hadSkip = qHist.some((x) => x.status === 'skipped');
        row.push(`${qHist[0].score}/${qHist[0].total_questions}${hadSkip ? ' (ранее пропуск)' : ''}`);
      }

      const modScores = [];
      for (const m of mod.missions) {
        const eff = getEffectiveScore(state.progressByKey[`${s.id}::${m.id}`]);
        if (eff != null) {
          modScores.push(eff);
          allScores.push(eff);
          row.push(eff);
        } else {
          row.push('—');
        }
      }
      const modAvg = avgOf(modScores);
      row.push(modAvg != null ? Math.round(modAvg) : '—');
    }

    const totalAvg = avgOf(allScores);
    row.push(totalAvg != null ? Math.round(totalAvg) : '—');
    lines.push(row.map(csvEscape).join(';'));
  }

  // BOM + разделитель ; для корректного открытия кириллицы в Excel
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const clsTag = state.selectedClass === 'all' ? 'all' : state.selectedClass;
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `PyQuest6_journal_${clsTag}_${dateTag}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('CSV-файл выгружен');
}

function wireEvents() {
  $('teacherLoginForm').onsubmit = async (e) => {
    e.preventDefault();
    $('tLoginErr').classList.add('is-hidden');
    const login = $('tLogin').value.trim().toLowerCase();
    const password = $('tPassword').value;
    const { error } = await state.sb.auth.signInWithPassword({
      email: `${login}@${CONFIG.AUTH_EMAIL_DOMAIN}`,
      password
    });
    if (error) {
      $('tLoginErr').textContent = error.message;
      $('tLoginErr').classList.remove('is-hidden');
      return;
    }
    await bootSession();
  };

  const doLogout = async () => {
    await state.sb.auth.signOut();
    state.profile = null;
    state.openStudentId = null;
    showView('login');
  };
  $('tLogoutBtn').onclick = doLogout;
  $('tDeniedLogout').onclick = doLogout;

  $('tRefreshBtn').onclick = async () => {
    await loadDashboardData();
    showToast('Данные обновлены');
  };

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  $('tClassFilter').onchange = (e) => {
    state.selectedClass = e.target.value;
    renderAll();
  };
  $('tSearchInput').oninput = (e) => {
    state.searchQuery = e.target.value;
    renderMatrix();
  };
  $('tExportCsvBtn').onclick = exportCsv;

  $('tCloseStudentModal').onclick = () => {
    state.openStudentId = null;
    $('tStudentModal').classList.add('is-hidden');
  };

  $('tCodeForm').onsubmit = async (e) => {
    e.preventDefault();
    $('tCodeErr').classList.add('is-hidden');
    const code = $('tNewCode').value.trim().toUpperCase();
    const className = $('tNewClassName').value.trim();

    if (!/^[A-Z0-9_-]{4,24}$/.test(code)) {
      $('tCodeErr').textContent = 'Код: 4–24 символа (латиница, цифры, _ или -).';
      $('tCodeErr').classList.remove('is-hidden');
      return;
    }
    if (!className) {
      $('tCodeErr').textContent = 'Укажите название класса.';
      $('tCodeErr').classList.remove('is-hidden');
      return;
    }

    const { error } = await state.sb
      .from('class_codes')
      .insert({ code, class_name: className, is_active: true });

    if (error) {
      $('tCodeErr').textContent = error.message;
      $('tCodeErr').classList.remove('is-hidden');
      return;
    }

    $('tNewCode').value = '';
    $('tNewClassName').value = '';
    await loadDashboardData();
    showToast(`Добавлен код ${code} для класса ${className}`);
  };
}

async function bootSession() {
  const profile = await fetchCurrentProfile();
  if (!profile) {
    showView('login');
    return;
  }
  state.profile = profile;
  if (profile.role !== 'teacher') {
    $('tDeniedText').textContent = `Вы вошли как «${profile.full_name}» (роль: ученик). Панель доступна только учителю.`;
    showView('denied');
    return;
  }
  $('tUserBadge').textContent = `${profile.full_name} · Учитель`;
  showView('app');
  await loadDashboardData();
}

async function init() {
  try {
    initSupabase();
    wireEvents();
    await bootSession();
  } catch (err) {
    showView('login');
    $('tLoginErr').textContent = err.message;
    $('tLoginErr').classList.remove('is-hidden');
  }
}

init();
