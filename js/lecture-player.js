import { escapeHtml, pick, t } from './i18n.js';

function renderConcatSvg(step) {
  const showBox = step >= 0;
  const showPlus = step >= 1;
  const showParens = step >= 2;
  const showClones = step >= 3;

  return `
    <svg class="anim-svg" viewBox="0 0 720 190" xmlns="http://www.w3.org/2000/svg">
      ${showBox ? `
        <g opacity="1">
          <rect x="40" y="24" width="110" height="44" rx="10" fill="#312e81" stroke="#818cf8" stroke-width="2"/>
          <text x="95" y="42" text-anchor="middle" fill="#a5b4fc" font-size="11" font-family="monospace">a (str)</text>
          <text x="95" y="59" text-anchor="middle" fill="#f8fafc" font-size="15" font-weight="bold" font-family="monospace">"Kaz"</text>

          <rect x="190" y="24" width="90" height="44" rx="10" fill="#78350f" stroke="#fbbf24" stroke-width="2"/>
          <text x="235" y="42" text-anchor="middle" fill="#fde68a" font-size="11" font-family="monospace">b (str)</text>
          <text x="235" y="59" text-anchor="middle" fill="#f8fafc" font-size="15" font-weight="bold" font-family="monospace">"-"</text>

          <rect x="320" y="24" width="110" height="44" rx="10" fill="#064e3b" stroke="#34d399" stroke-width="2"/>
          <text x="375" y="42" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="monospace">c (str)</text>
          <text x="375" y="59" text-anchor="middle" fill="#f8fafc" font-size="15" font-weight="bold" font-family="monospace">"Lab"</text>
        </g>` : ''}

      ${showPlus ? `
        <g>
          <text x="170" y="52" text-anchor="middle" fill="#f472b6" font-size="22" font-weight="bold" font-family="monospace">+</text>
          <text x="300" y="52" text-anchor="middle" fill="#f472b6" font-size="22" font-weight="bold" font-family="monospace">+</text>
          <line x1="235" y1="74" x2="235" y2="96" stroke="#94a3b8" stroke-width="2"/>
          <rect x="135" y="98" width="200" height="36" rx="9" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
          <text x="235" y="121" text-anchor="middle" fill="#38bdf8" font-size="16" font-weight="bold" font-family="monospace">"Kaz-Lab"</text>
        </g>` : ''}

      ${showParens ? `
        <g>
          <rect x="26" y="14" width="420" height="64" rx="14" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-dasharray="6 4"/>
          <text x="480" y="53" fill="#c084fc" font-size="18" font-weight="bold" font-family="monospace">* 3</text>
          <text x="530" y="53" fill="#94a3b8" font-size="12" font-family="sans-serif">(a + b + c) * 3</text>
        </g>` : ''}

      ${showClones ? `
        <g>
          <rect x="40" y="146" width="190" height="34" rx="8" fill="#065f46" stroke="#34d399" stroke-width="1.5"/>
          <text x="135" y="168" text-anchor="middle" fill="#ecfdf5" font-size="15" font-weight="bold" font-family="monospace">Kaz-Lab</text>
          <rect x="238" y="146" width="190" height="34" rx="8" fill="#065f46" stroke="#34d399" stroke-width="1.5"/>
          <text x="333" y="168" text-anchor="middle" fill="#ecfdf5" font-size="15" font-weight="bold" font-family="monospace">Kaz-Lab</text>
          <rect x="436" y="146" width="190" height="34" rx="8" fill="#065f46" stroke="#34d399" stroke-width="1.5"/>
          <text x="531" y="168" text-anchor="middle" fill="#ecfdf5" font-size="15" font-weight="bold" font-family="monospace">Kaz-Lab</text>
        </g>` : ''}
    </svg>
  `;
}

function renderPrioritySvg(step) {
  return `
    <svg class="anim-svg" viewBox="0 0 720 185" xmlns="http://www.w3.org/2000/svg">
      <rect x="24" y="20" width="320" height="145" rx="14" fill="${step === 1 ? '#4c0519' : '#1e293b'}" stroke="${step === 1 ? '#f43f5e' : '#334155'}" stroke-width="2"/>
      <text x="184" y="48" text-anchor="middle" fill="#fda4af" font-size="14" font-weight="bold" font-family="monospace">"A" + "B" * 3</text>
      ${step >= 1 ? `
        <text x="184" y="82" text-anchor="middle" fill="#cbd5e1" font-size="13" font-family="monospace">1) "B" * 3 → "BBB"</text>
        <text x="184" y="108" text-anchor="middle" fill="#cbd5e1" font-size="13" font-family="monospace">2) "A" + "BBB"</text>
        <rect x="94" y="120" width="180" height="30" rx="8" fill="#881337"/>
        <text x="184" y="140" text-anchor="middle" fill="#ffe4e6" font-size="16" font-weight="bold" font-family="monospace">→ ABBB</text>
      ` : `<text x="184" y="102" text-anchor="middle" fill="#64748b" font-size="13" font-family="sans-serif">?</text>`}

      <rect x="376" y="20" width="320" height="145" rx="14" fill="${step === 2 ? '#064e3b' : '#1e293b'}" stroke="${step === 2 ? '#10b981' : '#334155'}" stroke-width="2"/>
      <text x="536" y="48" text-anchor="middle" fill="#6ee7b7" font-size="14" font-weight="bold" font-family="monospace">("A" + "B") * 3</text>
      ${step >= 2 ? `
        <text x="536" y="82" text-anchor="middle" fill="#cbd5e1" font-size="13" font-family="monospace">1) "A" + "B" → "AB"</text>
        <text x="536" y="108" text-anchor="middle" fill="#cbd5e1" font-size="13" font-family="monospace">2) "AB" * 3</text>
        <rect x="446" y="120" width="180" height="30" rx="8" fill="#065f46"/>
        <text x="536" y="140" text-anchor="middle" fill="#ecfdf5" font-size="16" font-weight="bold" font-family="monospace">→ ABABAB</text>
      ` : `<text x="536" y="102" text-anchor="middle" fill="#64748b" font-size="13" font-family="sans-serif">?</text>`}
    </svg>
  `;
}

export function createLecturePlayer(containerEl, { onGoQuiz, onTryCode }) {
  let moduleData = null;
  let lang = 'ru';
  let slideIdx = 0;
  let animStep = 0;
  let animTimer = null;

  function stopAnim() {
    if (animTimer) {
      clearInterval(animTimer);
      animTimer = null;
    }
  }

  function render() {
    if (!moduleData) return;
    const slides = moduleData.lecture;
    const slide = slides[slideIdx];

    let bodyHtml = '';
    if (slide.type === 'text') {
      bodyHtml = `
        <div class="prose">${pick(slide.body, lang)}</div>
        ${slide.sampleCode ? `<pre class="code-sample">${escapeHtml(slide.sampleCode)}</pre>` : ''}
        ${slide.tryCode ? `<button type="button" class="btn btn-soft btn-sm" data-try="${escapeHtml(slide.tryCode)}">${escapeHtml(t(lang, 'tryCodeBtn'))}</button>` : ''}
      `;
    } else if (slide.type === 'bad_vs_good') {
      bodyHtml = `
        <div class="prose"><p>${escapeHtml(pick(slide.intro, lang))}</p></div>
        <div class="compare-grid">
          ${slide.pairs.map((p) => `
            <div class="compare-card is-bad">
              <div class="compare-label">${escapeHtml(pick(p.badTitle, lang))}</div>
              <pre class="compare-code">${escapeHtml(p.badCode)}</pre>
              <button type="button" class="btn btn-ghost btn-sm" data-try="${escapeHtml(p.badCode)}">${escapeHtml(t(lang, 'tryCodeBtn'))}</button>
            </div>
            <div class="compare-card is-good">
              <div class="compare-label">${escapeHtml(pick(p.goodTitle, lang))}</div>
              <pre class="compare-code">${escapeHtml(p.goodCode)}</pre>
              <div class="prose"><p style="font-size:12px">${escapeHtml(pick(p.note, lang))}</p></div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (slide.type === 'scratch_bridge') {
      bodyHtml = `
        <div class="prose"><p>${escapeHtml(pick(slide.intro, lang))}</p></div>
        <div class="scratch-grid" style="margin-top:12px">
          <div class="scratch-card">
            ${slide.scratchBlocks.map((b) => `<div class="scratch-block ${b.cls}">${b.html}</div>`).join('')}
          </div>
          <div class="scratch-py-card">
            ${slide.pyLines.map((l) => `<div>${escapeHtml(l.code)} <span style="color:#94a3b8">${escapeHtml(pick(l.note, lang))}</span></div>`).join('')}
          </div>
        </div>
        <div class="prose" style="margin-top:10px"><p><em>${escapeHtml(pick(slide.note, lang))}</em></p></div>
      `;
    } else if (slide.type === 'animation') {
      const total = slide.steps.length;
      const safeStep = Math.min(animStep, total - 1);
      const svgHtml = slide.animType === 'priority_trap'
        ? renderPrioritySvg(safeStep)
        : renderConcatSvg(safeStep);
      bodyHtml = `
        <div class="anim-stage">
          ${svgHtml}
          <div class="anim-caption">${escapeHtml(pick(slide.steps[safeStep].caption, lang))}</div>
          <div class="anim-controls">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn-step" data-anim="prev" ${safeStep === 0 ? 'disabled' : ''}>◀</button>
              <button type="button" class="btn-step btn-step-accent" data-anim="auto">${escapeHtml(animTimer ? t(lang, 'animStop') : t(lang, 'animAuto'))}</button>
              <button type="button" class="btn-step" data-anim="next" ${safeStep >= total - 1 ? 'disabled' : ''}>▶</button>
            </div>
            <span class="badge badge-neutral">${escapeHtml(t(lang, 'animStepLabel', { cur: safeStep + 1, total }))}</span>
          </div>
        </div>
        ${slide.tryCode ? `<div style="margin-top:12px"><button type="button" class="btn btn-soft btn-sm" data-try="${escapeHtml(slide.tryCode)}">${escapeHtml(t(lang, 'tryCodeBtn'))}</button></div>` : ''}
      `;
    }

    containerEl.innerHTML = `
      <div class="card lecture-shell">
        <div class="lecture-head">
          <div>
            <span class="badge badge-indigo">${escapeHtml(pick(moduleData.textbookRef, lang))}</span>
            <h2>${escapeHtml(pick(moduleData.title, lang))}</h2>
          </div>
          <div class="slide-dots">
            ${slides.map((_, idx) => `
              <button type="button" class="slide-dot ${idx === slideIdx ? 'is-active' : ''}" data-slide="${idx}">${idx + 1}/${slides.length}</button>
            `).join('')}
          </div>
        </div>

        <div class="lecture-slide-card">
          <h3>${escapeHtml(pick(slide.title, lang))}</h3>
          ${bodyHtml}
        </div>

        <div class="lecture-nav">
          <button type="button" class="btn btn-ghost" data-nav="prev" ${slideIdx === 0 ? 'disabled' : ''}>${escapeHtml(t(lang, 'slidePrev'))}</button>
          ${slideIdx < slides.length - 1
            ? `<button type="button" class="btn btn-primary" data-nav="next">${escapeHtml(t(lang, 'slideNext'))}</button>`
            : `<button type="button" class="btn btn-success" data-nav="quiz">${escapeHtml(t(lang, 'toQuizBtn'))}</button>`}
        </div>
      </div>
    `;

    containerEl.querySelectorAll('[data-slide]').forEach((btn) => {
      btn.onclick = () => {
        stopAnim();
        slideIdx = Number(btn.dataset.slide);
        animStep = 0;
        render();
      };
    });

    containerEl.querySelectorAll('[data-try]').forEach((btn) => {
      btn.onclick = () => {
        stopAnim();
        onTryCode?.(btn.dataset.try, '');
      };
    });

    const prevBtn = containerEl.querySelector('[data-nav="prev"]');
    const nextBtn = containerEl.querySelector('[data-nav="next"]');
    const quizBtn = containerEl.querySelector('[data-nav="quiz"]');
    if (prevBtn) prevBtn.onclick = () => { stopAnim(); slideIdx--; animStep = 0; render(); };
    if (nextBtn) nextBtn.onclick = () => { stopAnim(); slideIdx++; animStep = 0; render(); };
    if (quizBtn) quizBtn.onclick = () => { stopAnim(); onGoQuiz?.(); };

    const aPrev = containerEl.querySelector('[data-anim="prev"]');
    const aNext = containerEl.querySelector('[data-anim="next"]');
    const aAuto = containerEl.querySelector('[data-anim="auto"]');
    if (aPrev) aPrev.onclick = () => { stopAnim(); animStep = Math.max(0, animStep - 1); render(); };
    if (aNext) aNext.onclick = () => { stopAnim(); animStep = Math.min(slide.steps.length - 1, animStep + 1); render(); };
    if (aAuto) aAuto.onclick = () => {
      if (animTimer) {
        stopAnim();
        render();
        return;
      }
      if (animStep >= slide.steps.length - 1) animStep = 0;
      animTimer = setInterval(() => {
        if (animStep < slide.steps.length - 1) {
          animStep++;
          render();
        } else {
          stopAnim();
          render();
        }
      }, 1700);
      render();
    };
  }

  return {
    setData: (mod, currentLang) => {
      stopAnim();
      moduleData = mod;
      lang = currentLang;
      slideIdx = 0;
      animStep = 0;
      render();
    },
    setLang: (newLang) => {
      lang = newLang;
      if (moduleData) render();
    },
    stop: stopAnim
  };
}
