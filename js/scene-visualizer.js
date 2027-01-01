import { escapeHtml, t } from './i18n.js';

export function renderMemoryInspector(containerEl, vars, { changed = [], oldValues = {} } = {}, lang = 'ru', isInitial = false) {
  const keys = Object.keys(vars || {});
  if (keys.length === 0) {
    containerEl.innerHTML = `<span class="mem-empty">${escapeHtml(t(lang, isInitial ? 'memoryEmpty' : 'memoryNone'))}</span>`;
    return;
  }

  const changedSet = new Set(changed || []);
  containerEl.innerHTML = keys.map((name) => {
    const item = vars[name];
    const isChanged = changedSet.has(name);
    const valStr = item.type === 'str' ? `"${item.value}"` : item.value;
    const oldStr = oldValues[name] !== undefined ? String(oldValues[name]) : null;
    return `
      <div class="mem-cell t-${escapeHtml(item.type)} ${isChanged ? 'is-changed' : ''}">
        <div class="mem-top">
          <strong>${escapeHtml(name)}</strong>
          <span>${escapeHtml(item.type)}</span>
        </div>
        ${oldStr !== null && isChanged ? `<div class="mem-old">${escapeHtml(oldStr)}</div>` : ''}
        <div class="mem-val">${escapeHtml(valStr)}</div>
      </div>
    `;
  }).join('');
}

export function renderSceneVisualizer(containerEl, visualizerType, outputText = '', lang = 'ru') {
  const out = String(outputText || '').trim();

  if (visualizerType === 'signal') {
    const active = out.length > 0;
    containerEl.innerHTML = `
      <div class="scene-box">
        <svg class="scene-svg" viewBox="0 0 320 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="0" width="320" height="92" rx="8" fill="#0f172a"/>
          <line x1="20" y1="78" x2="300" y2="78" stroke="#334155" stroke-width="2"/>
          <polygon points="56,78 72,38 88,78" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
          <circle cx="72" cy="34" r="6" fill="${active ? '#34d399' : '#475569'}"/>
          ${active ? `
            <circle class="wave-ring" cx="72" cy="34" r="14" fill="none" stroke="#34d399" stroke-width="2"/>
            <circle class="wave-ring d2" cx="72" cy="34" r="14" fill="none" stroke="#38bdf8" stroke-width="1.5"/>
            <circle class="wave-ring d3" cx="72" cy="34" r="14" fill="none" stroke="#a5b4fc" stroke-width="1"/>
          ` : ''}
          <text x="116" y="42" fill="${active ? '#6ee7b7' : '#64748b'}" font-size="11" font-family="monospace">${active ? 'TX: ON' : 'TX: STANDBY'}</text>
          <text x="116" y="60" fill="#e2e8f0" font-size="11" font-family="monospace">${escapeHtml((out || '...').slice(0, 28))}${out.length > 28 ? '…' : ''}</text>
        </svg>
        <div class="scene-caption">${escapeHtml(active ? out : (lang === 'kz' ? 'Сигнал күтілуде...' : 'Ожидание сигнала...'))}</div>
      </div>
    `;
    return;
  }

  if (visualizerType === 'radar') {
    const lines = out ? out.split('\n').slice(0, 8) : [];
    const bars = lines.map((line, idx) => {
      const len = Math.min(20, line.trim().length);
      const y = 14 + idx * 17;
      return `
        <rect x="20" y="${y}" width="${Math.max(8, len * 18)}" height="11" rx="4" fill="#fbbf24" opacity="${0.55 + idx * 0.1}"/>
        <text x="${28 + Math.max(8, len * 18)}" y="${y + 9}" fill="#94a3b8" font-size="10" font-family="monospace">${len}</text>
      `;
    }).join('');
    containerEl.innerHTML = `
      <div class="scene-box">
        <svg class="scene-svg" viewBox="0 0 320 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="0" width="320" height="92" rx="8" fill="#0f172a"/>
          ${lines.length ? bars : `<text x="160" y="50" text-anchor="middle" fill="#64748b" font-size="12" font-family="monospace">RADAR IDLE</text>`}
        </svg>
      </div>
    `;
    return;
  }

  const lineCount = out ? out.split('\n').length : 0;
  containerEl.innerHTML = `
    <div class="scene-box" style="color:#e2e8f0">
      <div>${lang === 'kz' ? 'Шығарылған жолдар саны' : 'Выведено строк'}: <strong>${lineCount}</strong></div>
      <div class="scene-caption">${escapeHtml(out ? out.slice(0, 48) : '—')}</div>
    </div>
  `;
}
