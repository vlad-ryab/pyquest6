import { CONFIG } from './config.js';

let skulptLoaded = false;
let loadPromise = null;
let loadedSourceLabel = null;

function injectScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });
}

export function ensureSkulptLoaded() {
  if (skulptLoaded && typeof window.Sk !== 'undefined' && window.Sk.builtinFiles) {
    return Promise.resolve({ ready: true, source: loadedSourceLabel });
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    for (const mirror of CONFIG.SKULPT_SOURCES) {
      try {
        await injectScript(mirror.core);
        await injectScript(mirror.stdlib);
        if (typeof window.Sk !== 'undefined' && window.Sk.builtinFiles) {
          skulptLoaded = true;
          loadedSourceLabel = mirror.label;
          return { ready: true, source: mirror.label };
        }
      } catch {
        // Пробуем следующее зеркало
      }
    }
    loadPromise = null;
    return { ready: false, source: null };
  })();

  return loadPromise;
}

export function isSkulptReady() {
  return skulptLoaded && typeof window.Sk !== 'undefined' && Boolean(window.Sk.builtinFiles);
}

function normalizeStdin(stdinText) {
  if (!stdinText) return [];
  return String(stdinText).replace(/\r\n/g, '\n').split('\n');
}

function extractError(err) {
  const raw = String(err);
  let type = 'Error';
  let message = raw;
  let line = null;

  if (err && err.tp$name) {
    type = err.tp$name;
  } else {
    const m = raw.match(/^([A-Za-z]+Error):/);
    if (m) type = m[1];
  }

  if (err && err.args && err.args.v && err.args.v.length > 0) {
    const firstArg = err.args.v[0];
    message = (firstArg && typeof firstArg.v !== 'undefined') ? String(firstArg.v) : raw;
  }

  if (err && Array.isArray(err.traceback) && err.traceback.length > 0) {
    line = err.traceback[0].lineno ?? null;
  }
  if (line == null) {
    const lm = raw.match(/on line (\d+)/i);
    if (lm) line = parseInt(lm[1], 10);
  }

  if (type === 'TimeLimitError') {
    type = 'TimeoutError';
    message = 'Execution time limit exceeded (possible infinite loop)';
  }

  return { type, message: String(message), line, raw };
}

function extractFinalGlobals() {
  const vars = {};
  const Sk = window.Sk;
  if (!Sk || !Sk.globals) return vars;

  const allowed = new Set(['int', 'lng', 'float', 'str', 'bool', 'list', 'tuple', 'dict']);
  for (const key of Object.keys(Sk.globals)) {
    if (key.startsWith('__') || key.startsWith('__pq_')) continue;
    const obj = Sk.globals[key];
    if (!obj || typeof obj !== 'object') continue;
    let typeName = obj.tp$name || '';
    if (!allowed.has(typeName)) continue;
    if (typeName === 'lng') typeName = 'int';

    let valueStr = '';
    try {
      const pyStr = Sk.builtin.str(obj);
      valueStr = String(pyStr.v);
    } catch {
      try {
        valueStr = String(Sk.ffi.remapToJs(obj));
      } catch {
        valueStr = '?';
      }
    }
    vars[key] = { type: typeName, value: valueStr };
  }
  return vars;
}

function runRawSkulpt(code, stdinLines, allowPrompt, recordedStdin) {
  const Sk = window.Sk;
  return new Promise((resolve) => {
    let output = '';
    let idx = 0;

    Sk.configure({
      output: (text) => { output += text; },
      read: (x) => {
        if (!Sk.builtinFiles || !Sk.builtinFiles.files[x]) {
          throw new Error(`File not found: '${x}'`);
        }
        return Sk.builtinFiles.files[x];
      },
      inputfun: (promptText) => new Promise((resIn, rejIn) => {
        if (idx < stdinLines.length) {
          const val = stdinLines[idx++];
          if (recordedStdin) recordedStdin.push(val);
          resIn(val);
          return;
        }
        if (allowPrompt) {
          const label = promptText ? String(promptText) : 'input():';
          const userVal = window.prompt(label);
          if (userVal !== null) {
            if (recordedStdin) recordedStdin.push(userVal);
            resIn(userVal);
            return;
          }
        }
        rejIn(new Sk.builtin.EOFError('EOF when reading a line'));
      }),
      inputfunTakesPrompt: true,
      python3: true,
      __future__: Sk.python3,
      execLimit: CONFIG.EXEC_LIMIT_MS
    });

    Sk.misceval.asyncToPromise(() =>
      Sk.importMainWithBody('<stdin>', false, code, true)
    ).then(
      () => resolve({ output, error: null, vars: extractFinalGlobals() }),
      (err) => resolve({ output, error: extractError(err), vars: extractFinalGlobals() })
    );
  });
}

// Инструментация строк для пошаговой трассировки (только для trace-прогона)
function instrumentCodeForTrace(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inTriple = null;
  let bracketDepth = 0;

  const headerRe = /^(if|elif|else|for|while|def|class|try|except|finally|with)\b/;
  const beforeHeaderRe = /^(if|for|while)\b/;
  const jumpRe = /^(return|break|continue|raise)\b/;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const lineNum = i + 1;
    const expanded = rawLine.replace(/^\t+/, (tabs) => '    '.repeat(tabs.length));
    const indent = (expanded.match(/^ */) || [''])[0];

    // Сканируем строку, учитывая строки/комментарии/скобки
    let clean = '';
    let inQ = inTriple;
    let j = 0;
    while (j < expanded.length) {
      const ch = expanded[j];
      const next3 = expanded.slice(j, j + 3);
      if (inQ === '"""' || inQ === "'''") {
        if (next3 === inQ) {
          inQ = null;
          j += 3;
          continue;
        }
        j++;
        continue;
      }
      if (inQ === '"' || inQ === "'") {
        if (ch === '\\') { j += 2; continue; }
        if (ch === inQ) inQ = null;
        j++;
        continue;
      }
      if (next3 === '"""' || next3 === "'''") {
        inQ = next3;
        clean += '""';
        j += 3;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQ = ch;
        clean += '"';
        j++;
        continue;
      }
      if (ch === '#') break;
      if (ch === '(' || ch === '[' || ch === '{') bracketDepth++;
      if (ch === ')' || ch === ']' || ch === '}') bracketDepth = Math.max(0, bracketDepth - 1);
      clean += ch;
      j++;
    }
    inTriple = (inQ === '"""' || inQ === "'''") ? inQ : null;

    const trimmed = clean.trim();
    const isContinuation = trimmed.endsWith('\\') || bracketDepth > 0 || inTriple !== null;
    const isBlankOrComment = trimmed === '';
    const isCompoundHeader = headerRe.test(trimmed) && trimmed.endsWith(':');

    if (!isBlankOrComment && !isContinuation && beforeHeaderRe.test(trimmed) && isCompoundHeader) {
      out.push(`${indent}__pq_t__(${lineNum})`);
    }

    out.push(expanded);

    if (!isBlankOrComment && !isContinuation && !isCompoundHeader && !jumpRe.test(trimmed) && !headerRe.test(trimmed)) {
      out.push(`${indent}__pq_t__(${lineNum})`);
    }
  }

  const prelude = [
    '__pq_log__ = []',
    '__pq_out__ = []',
    '__pq_len__ = len',
    '__pq_list__ = list',
    '__pq_type__ = type',
    '__pq_str__ = str',
    '__pq_globals__ = globals',
    'def __pq_print__(*args, **kwargs):',
    '    sep = kwargs.get("sep", " ")',
    '    end = kwargs.get("end", "\\n")',
    '    if sep is None: sep = " "',
    '    if end is None: end = "\\n"',
    '    __pq_out__.append(__pq_str__(sep).join([__pq_str__(a) for a in args]) + __pq_str__(end))',
    'print = __pq_print__',
    'def __pq_t__(ln):',
    `    if __pq_len__(__pq_log__) >= ${CONFIG.MAX_TRACE_STEPS}:`,
    '        return',
    '    snap = {}',
    '    for k, v in __pq_list__(__pq_globals__().items()):',
    '        if k.startswith("__pq_") or k.startswith("__"):',
    '            continue',
    '        tn = __pq_type__(v).__name__',
    '        if tn in ("int", "float", "str", "bool", "list", "tuple", "dict"):',
    '            snap[k] = (tn, __pq_str__(v))',
    '    __pq_log__.append((ln, snap, "".join(__pq_out__)))',
    ''
  ].join('\n');

  return prelude + out.join('\n');
}

function buildTraceSteps(rawLog) {
  const steps = [];
  let prevVars = {};

  for (const entry of rawLog) {
    if (!Array.isArray(entry) || entry.length < 3) continue;
    const [line, snapObj, output] = entry;
    const vars = {};
    const changed = [];
    const oldValues = {};

    if (snapObj && typeof snapObj === 'object') {
      for (const [k, pair] of Object.entries(snapObj)) {
        const type = Array.isArray(pair) ? String(pair[0]) : 'str';
        const value = Array.isArray(pair) ? String(pair[1]) : String(pair);
        vars[k] = { type, value };
        if (!prevVars[k]) {
          changed.push(k);
        } else if (prevVars[k].value !== value || prevVars[k].type !== type) {
          changed.push(k);
          oldValues[k] = prevVars[k].value;
        }
      }
    }

    steps.push({ line: Number(line), vars, changed, oldValues, output: String(output || '') });
    prevVars = vars;
  }

  return steps;
}

async function runTraceSkulpt(code, stdinLines) {
  const Sk = window.Sk;
  const wrapped = instrumentCodeForTrace(code);

  return new Promise((resolve) => {
    let idx = 0;
    Sk.configure({
      output: () => {},
      read: (x) => {
        if (!Sk.builtinFiles || !Sk.builtinFiles.files[x]) {
          throw new Error(`File not found: '${x}'`);
        }
        return Sk.builtinFiles.files[x];
      },
      inputfun: () => new Promise((resIn, rejIn) => {
        if (idx < stdinLines.length) {
          resIn(stdinLines[idx++]);
          return;
        }
        rejIn(new Sk.builtin.EOFError('EOF'));
      }),
      inputfunTakesPrompt: true,
      python3: true,
      __future__: Sk.python3,
      execLimit: CONFIG.EXEC_LIMIT_MS
    });

    const finalize = () => {
      try {
        const logObj = Sk.globals && Sk.globals.__pq_log__;
        if (!logObj) return [];
        const jsLog = Sk.ffi.remapToJs(logObj);
        return Array.isArray(jsLog) ? buildTraceSteps(jsLog) : [];
      } catch {
        return [];
      }
    };

    Sk.misceval.asyncToPromise(() =>
      Sk.importMainWithBody('<stdin>', false, wrapped, true)
    ).then(
      () => resolve(finalize()),
      () => resolve(finalize()) // даже при ошибке сохраняем шаги, успевшие выполниться
    );
  });
}

export async function runPython(code, stdinText = '', options = {}) {
  const { allowPrompt = false, trace = false } = options;
  const status = await ensureSkulptLoaded();
  if (!status.ready) {
    return {
      output: '',
      vars: {},
      trace: [],
      error: {
        type: 'EngineError',
        message: 'Skulpt failed to load',
        line: null,
        raw: 'Skulpt is not loaded. Check internet connection or add local vendor/skulpt files.'
      }
    };
  }

  const stdinLines = normalizeStdin(stdinText);
  const recordedStdin = [];
  const mainResult = await runRawSkulpt(code, stdinLines, allowPrompt, recordedStdin);

  let traceSteps = [];
  if (trace && (!mainResult.error || !['SyntaxError', 'IndentationError'].includes(mainResult.error.type))) {
    const traceStdin = recordedStdin.length > 0 ? recordedStdin : stdinLines;
    traceSteps = await runTraceSkulpt(code, traceStdin);
  }

  return {
    output: mainResult.output,
    vars: mainResult.vars,
    error: mainResult.error,
    trace: traceSteps
  };
}
