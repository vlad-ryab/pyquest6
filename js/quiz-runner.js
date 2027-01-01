import { escapeHtml, pick, t } from './i18n.js';

export function createQuizRunner(containerEl, { onComplete, onSkip, onGoPractice, onProgress, onReset }) {
  let quizData = null;
  let lang = 'ru';
  let answers = {};
  let prevRecord = null;
  let savedCurrent = false;

  function sanitizeAnswers(quiz, raw) {
    const clean = {};
    if (!quiz || !raw || typeof raw !== 'object') return clean;
    for (const q of quiz.questions) {
      const val = raw[q.id];
      if (Number.isInteger(val) && val >= 0 && val < q.options.length) {
        clean[q.id] = val;
      }
    }
    return clean;
  }

  function render() {
    if (!quizData) return;
    const total = quizData.questions.length;
    const answeredCount = Object.keys(answers).length;
    const score = quizData.questions.reduce((acc, q) => acc + (answers[q.id] === q.correct ? 1 : 0), 0);

    let prevBanner = '';
    if (prevRecord && answeredCount === 0) {
      if (prevRecord.status === 'skipped') {
        prevBanner = `<div class="banner banner-info">${escapeHtml(t(lang, 'quizPrevSkipped'))}</div>`;
      } else if (prevRecord.status === 'completed') {
        prevBanner = `<div class="banner banner-info">${escapeHtml(t(lang, 'quizPrevCompleted', { score: prevRecord.score, total: prevRecord.total_questions }))}</div>`;
      }
    }

    const partialBadge = (answeredCount > 0 && answeredCount < total)
      ? `<span class="badge badge-amber">${escapeHtml(t(lang, 'quizDraftHint'))}</span>`
      : '';

    const topSkipBtn = answeredCount < total
      ? `<button type="button" class="btn btn-skip btn-sm" id="btnSkipQuizTop">${escapeHtml(t(lang, 'quizSkipBtn'))}</button>`
      : '';

    containerEl.innerHTML = `
      <div class="card quiz-shell">
        <div class="quiz-head">
          <div>
            <span class="badge badge-sky">${escapeHtml(t(lang, 'quizBadge'))}</span>
            <h2>${escapeHtml(pick(quizData.title, lang))}</h2>
            <p class="brand-sub">${escapeHtml(pick(quizData.desc, lang))}</p>
          </div>
          ${topSkipBtn}
        </div>

        ${prevBanner}

        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">
          <div class="badge badge-neutral">${escapeHtml(t(lang, 'quizProgress', { answered: answeredCount, total, score }))}</div>
          ${partialBadge}
        </div>

        <div class="quiz-list">
          ${quizData.questions.map((item) => {
            const chosen = answers[item.id];
            const isAnswered = chosen !== undefined;
            return `
              <div class="quiz-item">
                <div class="quiz-q">${escapeHtml(pick(item.q, lang))}</div>
                ${item.code ? `<pre class="quiz-code">${escapeHtml(item.code)}</pre>` : ''}
                <div class="quiz-options">
                  ${item.options.map((opt, idx) => {
                    let cls = '';
                    if (isAnswered) {
                      if (idx === item.correct) cls = 'is-correct';
                      else if (idx === chosen) cls = 'is-wrong';
                    }
                    return `<button type="button" class="quiz-opt ${cls}" data-qid="${item.id}" data-opt="${idx}" ${isAnswered ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
                  }).join('')}
                </div>
                ${isAnswered ? `<div class="quiz-explain">${escapeHtml(pick(item.explanation, lang))}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div class="quiz-footer">
          ${answeredCount === total
            ? `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                 <span class="badge badge-emerald">${escapeHtml(t(lang, 'quizDoneMsg', { score, total }))}</span>
                 <button type="button" class="btn btn-ghost btn-sm" id="btnRetryQuiz">${escapeHtml(t(lang, 'quizRetryBtn'))}</button>
               </div>`
            : `<button type="button" class="btn btn-skip btn-sm" id="btnSkipQuizBottom">${escapeHtml(t(lang, 'quizSkipBtn'))}</button>`}
          <button type="button" class="btn btn-primary" id="btnQuizGoPractice">${escapeHtml(t(lang, 'quizToPracticeBtn'))}</button>
        </div>
      </div>
    `;

    containerEl.querySelectorAll('[data-qid]').forEach((btn) => {
      btn.onclick = () => {
        const qid = btn.dataset.qid;
        if (answers[qid] !== undefined) return;
        answers[qid] = Number(btn.dataset.opt);
        const nowAnswered = Object.keys(answers).length;
        onProgress?.(quizData.id, { ...answers });
        render();

        if (nowAnswered === total && !savedCurrent) {
          savedCurrent = true;
          const finalScore = quizData.questions.reduce((acc, q) => acc + (answers[q.id] === q.correct ? 1 : 0), 0);
          const answersJson = quizData.questions.map((q) => ({
            id: q.id,
            chosen: answers[q.id],
            correct: q.correct,
            is_correct: answers[q.id] === q.correct
          }));
          onComplete?.({
            status: 'completed',
            score: finalScore,
            total_questions: total,
            answers_json: answersJson
          });
        }
      };
    });

    const handleSkip = () => {
      onSkip?.({ status: 'skipped', total_questions: total });
    };
    const skipTop = containerEl.querySelector('#btnSkipQuizTop');
    const skipBottom = containerEl.querySelector('#btnSkipQuizBottom');
    const retryBtn = containerEl.querySelector('#btnRetryQuiz');
    const toPractice = containerEl.querySelector('#btnQuizGoPractice');
    if (skipTop) skipTop.onclick = handleSkip;
    if (skipBottom) skipBottom.onclick = handleSkip;
    if (retryBtn) {
      retryBtn.onclick = () => {
        answers = {};
        savedCurrent = false;
        onReset?.(quizData.id);
        render();
      };
    }
    if (toPractice) toPractice.onclick = () => onGoPractice?.();
  }

  return {
    setData: (quiz, record, currentLang, initialAnswers = null) => {
      quizData = quiz;
      prevRecord = record || null;
      lang = currentLang;
      answers = sanitizeAnswers(quiz, initialAnswers);
      savedCurrent = Boolean(quiz && quiz.questions.length > 0 && Object.keys(answers).length === quiz.questions.length);
      render();
    },
    setRecord: (record) => {
      prevRecord = record || null;
      if (quizData) render();
    },
    setLang: (newLang) => {
      lang = newLang;
      if (quizData) render();
    }
  };
}
