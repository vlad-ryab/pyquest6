import { escapeHtml } from './i18n.js';

const TOKEN_RE = /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:and|as|assert|break|class|continue|def|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield)\b|\b(?:print|input|int|float|str|bool|len|range|round|abs|min|max|sum|type|pow|chr|ord)\b|\b\d+(?:\.\d+)?\b|[+\-*/%=<>!]+|[(),:\[\]{}])/g;
const KEYWORDS = new Set(['and', 'as', 'assert', 'break', 'class', 'continue', 'def', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'True', 'try', 'while', 'with', 'yield']);
const BUILTINS = new Set(['print', 'input', 'int', 'float', 'str', 'bool', 'len', 'range', 'round', 'abs', 'min', 'max', 'sum', 'type', 'pow', 'chr', 'ord']);
const LINE_HEIGHT = 24;

function highlightPython(code) {
  let out = '';
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let m;
  while ((m = TOKEN_RE.exec(code)) !== null) {
    if (m.index > lastIndex) {
      out += escapeHtml(code.slice(lastIndex, m.index));
    }
    const tok = m[0];
    let cls = '';
    if (tok.startsWith('#')) cls = 'tok-comment';
    else if (tok.startsWith('"') || tok.startsWith("'")) cls = 'tok-str';
    else if (KEYWORDS.has(tok)) cls = 'tok-kw';
    else if (BUILTINS.has(tok)) cls = 'tok-builtin';
    else if (/^\d/.test(tok)) cls = 'tok-num';
    else if (/^[+\-*/%=<>!]+$/.test(tok)) cls = 'tok-op';
    else cls = 'tok-punct';

    out += `<span class="${cls}">${escapeHtml(tok)}</span>`;
    lastIndex = TOKEN_RE.lastIndex;
  }
  if (lastIndex < code.length) {
    out += escapeHtml(code.slice(lastIndex));
  }
  if (code.endsWith('\n')) out += ' ';
  return out;
}

export function createCodeEditor(mountEl, { onChange, onRunShortcut } = {}) {
  mountEl.innerHTML = `
    <div class="code-editor-shell">
      <div class="editor-gutter" aria-hidden="true"></div>
      <div class="editor-stage">
        <div class="editor-highlights" aria-hidden="true"></div>
        <pre class="editor-syntax" aria-hidden="true"></pre>
        <textarea class="editor-input" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
      </div>
    </div>
  `;

  const gutter = mountEl.querySelector('.editor-gutter');
  const highlights = mountEl.querySelector('.editor-highlights');
  const syntax = mountEl.querySelector('.editor-syntax');
  const input = mountEl.querySelector('.editor-input');

  let errorLine = null;
  let activeLine = null;

  function renderMarkers() {
    const lineCount = Math.max(1, input.value.split('\n').length);
    let gutterHtml = '';
    for (let i = 1; i <= lineCount; i++) {
      const cls = i === errorLine ? 'is-error' : (i === activeLine ? 'is-active' : '');
      gutterHtml += `<div class="gutter-line ${cls}"><span class="gutter-dot"></span><span>${i}</span></div>`;
    }
    gutter.innerHTML = gutterHtml;

    let hlHtml = '';
    const padTop = 12;
    if (activeLine && activeLine >= 1 && activeLine <= lineCount) {
      hlHtml += `<div class="line-hl is-active" style="top:${padTop + (activeLine - 1) * LINE_HEIGHT}px"></div>`;
    }
    if (errorLine && errorLine >= 1 && errorLine <= lineCount) {
      hlHtml += `<div class="line-hl is-error" style="top:${padTop + (errorLine - 1) * LINE_HEIGHT}px"></div>`;
    }
    highlights.innerHTML = hlHtml;
  }

  function renderCode() {
    syntax.innerHTML = highlightPython(input.value);
    renderMarkers();
  }

  function syncScroll() {
    gutter.scrollTop = input.scrollTop;
    syntax.scrollTop = input.scrollTop;
    syntax.scrollLeft = input.scrollLeft;
    highlights.scrollTop = input.scrollTop;
    highlights.scrollLeft = input.scrollLeft;
  }

  input.addEventListener('input', () => {
    errorLine = null;
    activeLine = null;
    renderCode();
    syncScroll();
    onChange?.(input.value);
  });

  input.addEventListener('scroll', syncScroll);

  input.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunShortcut?.();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const val = input.value;
      if (e.shiftKey) {
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        const m = val.slice(lineStart, lineStart + 4).match(/^ {1,4}/);
        if (m) {
          const len = m[0].length;
          input.value = val.slice(0, lineStart) + val.slice(lineStart + len);
          input.selectionStart = input.selectionEnd = Math.max(lineStart, start - len);
        }
      } else {
        input.value = val.slice(0, start) + '    ' + val.slice(end);
        input.selectionStart = input.selectionEnd = start + 4;
      }
      errorLine = null;
      activeLine = null;
      renderCode();
      onChange?.(input.value);
      return;
    }
    if (e.key === 'Enter' && input.selectionStart === input.selectionEnd) {
      const start = input.selectionStart;
      const val = input.value;
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      const before = val.slice(lineStart, start);
      let indent = (before.match(/^ */) || [''])[0];
      if (before.trimEnd().endsWith(':')) indent += '    ';
      if (indent.length > 0) {
        e.preventDefault();
        input.value = val.slice(0, start) + '\n' + indent + val.slice(start);
        input.selectionStart = input.selectionEnd = start + 1 + indent.length;
        renderCode();
        onChange?.(input.value);
      }
    }
  });

  renderCode();

  return {
    getValue: () => input.value,
    setValue: (code) => {
      input.value = String(code ?? '');
      errorLine = null;
      activeLine = null;
      renderCode();
      syncScroll();
    },
    setErrorLine: (line) => {
      errorLine = line ? Number(line) : null;
      renderMarkers();
      if (errorLine) {
        input.scrollTop = Math.max(0, (errorLine - 3) * LINE_HEIGHT);
        syncScroll();
      }
    },
    setActiveLine: (line) => {
      activeLine = line ? Number(line) : null;
      renderMarkers();
    },
    clearLineMarkers: () => {
      errorLine = null;
      activeLine = null;
      renderMarkers();
    },
    focus: () => input.focus()
  };
}
