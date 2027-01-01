import { runPython } from './python-engine.js';

function normalizeCode(code) {
  return String(code || '').replace(/\r\n/g, '\n').trim();
}

function normalizeStrict(str) {
  return String(str || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .trim();
}

function normalizeLoose(str) {
  return normalizeStrict(str)
    .toLowerCase()
    .replace(/[.,:;!?'"«»]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractNumbers(str) {
  return String(str || '').match(/-?\d+(?:\.\d+)?/g) || [];
}

// Отделяет строковые литералы от кода (игнорируя комментарии)
export function analyzeCodeSource(code) {
  const literals = [];
  let codeOnly = '';
  let i = 0;
  const s = String(code || '');

  while (i < s.length) {
    const ch = s[i];
    const next3 = s.slice(i, i + 3);

    if (ch === '#') {
      while (i < s.length && s[i] !== '\n') i++;
      continue;
    }

    if (next3 === '"""' || next3 === "'''") {
      const q = next3;
      i += 3;
      let val = '';
      while (i < s.length && s.slice(i, i + 3) !== q) {
        val += s[i++];
      }
      i += 3;
      literals.push(val);
      codeOnly += '""';
      continue;
    }

    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      let val = '';
      while (i < s.length && s[i] !== q) {
        if (s[i] === '\\' && i + 1 < s.length) {
          val += s[i] + s[i + 1];
          i += 2;
        } else {
          val += s[i++];
        }
      }
      i++;
      literals.push(val);
      codeOnly += '""';
      continue;
    }

    codeOnly += ch;
    i++;
  }

  return { codeOnly, literals };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function checkOperator(codeOnly, op) {
  if (op === '+') return codeOnly.includes('+');
  if (op === '-') return codeOnly.includes('-');
  if (op === '*') return /(^|[^*])\*([^*]|$)/.test(codeOnly);
  if (op === '**') return codeOnly.includes('**');
  if (op === '//') return codeOnly.includes('//');
  if (op === '/') return /(^|[^/])\/([^/]|$)/.test(codeOnly);
  if (op === '%') return codeOnly.includes('%');
  return new RegExp(`\\b${escapeRegex(op)}\\s*\\(`).test(codeOnly);
}

function evaluateRules(code, rules, lang) {
  if (!rules) return { score: 2, hardcodeViolated: false, issues: [] };

  const { codeOnly, literals } = analyzeCodeSource(code);
  const pick = (obj) => (typeof obj === 'string' ? obj : (obj?.[lang] || obj?.ru || ''));
  let checksTotal = 0;
  let checksPassed = 0;
  let hardcodeViolated = false;
  const issues = [];

  for (const rule of rules.forbidLiterals || []) {
    checksTotal++;
    const re = new RegExp(escapeRegex(rule.value), rule.caseInsensitive ? 'i' : '');
    const hit = literals.some((lit) => re.test(lit));
    if (hit) {
      if (rule.hardcode !== false) hardcodeViolated = true;
      issues.push(pick(rule.msg));
    } else {
      checksPassed++;
    }
  }

  for (const opRule of rules.mustUseOperators || []) {
    const op = typeof opRule === 'string' ? opRule : opRule.op;
    const msg = typeof opRule === 'string' ? null : pick(opRule.msg);
    checksTotal++;
    if (checkOperator(codeOnly, op)) {
      checksPassed++;
    } else if (msg) {
      issues.push(msg);
    }
  }

  for (const vr of rules.mustUseVars || []) {
    checksTotal++;
    const minCount = vr.minCount || 2;
    const matches = codeOnly.match(new RegExp(`\\b${escapeRegex(vr.name)}\\b`, 'g')) || [];
    if (matches.length >= minCount) {
      checksPassed++;
    } else {
      issues.push(pick(vr.msg));
    }
  }

  for (const rr of rules.mustMatchRegex || []) {
    checksTotal++;
    const re = new RegExp(rr.pattern, rr.flags || '');
    if (re.test(codeOnly)) {
      checksPassed++;
    } else {
      issues.push(pick(rr.msg));
    }
  }

  if (checksTotal === 0) return { score: 2, hardcodeViolated: false, issues: [] };

  let score = 0;
  if (checksPassed === checksTotal && !hardcodeViolated) score = 2;
  else if (checksPassed > 0 && !hardcodeViolated) score = 1;
  else score = 0;

  return { score, hardcodeViolated, issues };
}

function getLevel(score) {
  if (score >= 8) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}

export async function gradeMission(mission, code, lang = 'ru') {
  const cleanCode = normalizeCode(code);
  const cleanStarter = normalizeCode(mission.starterCode);

  // Не приступал к изменению шаблона -> оценка не ставится (NULL)
  if (cleanCode === '' || cleanCode === cleanStarter) {
    return {
      status: 'not_started',
      totalScore: null,
      level: null,
      passedAll: false,
      criteria: null,
      testResults: [],
      firstError: null,
      methodIssues: [],
      hardcodeViolated: false,
      cappedTo5: false,
      passedCount: 0,
      totalCount: mission.tests.length,
      firstVars: {}
    };
  }

  const testResults = [];
  let errorCount = 0;
  let firstError = null;
  let firstVars = {};
  let strictPassCount = 0;
  let loosePassCount = 0;
  let logicUnits = 0;
  let anyNonEmptyOutput = false;

  for (let i = 0; i < mission.tests.length; i++) {
    const t = mission.tests[i];
    const res = await runPython(code, t.input || '', { allowPrompt: false, trace: false });
    if (i === 0) firstVars = res.vars || {};

    const expectedStr = typeof t.expected === 'string'
      ? t.expected
      : (t.expected[lang] || t.expected.ru);

    if (res.error) {
      errorCount++;
      if (!firstError) firstError = res.error;
      testResults.push({
        num: i + 1,
        input: t.input || '',
        expected: expectedStr,
        actual: `Ошибка: ${res.error.type}`,
        passed: false,
        loosePassed: false,
        hasError: true
      });
      continue;
    }

    const actualRaw = String(res.output || '').replace(/\n$/, '');
    const normExp = normalizeStrict(expectedStr);
    const normAct = normalizeStrict(res.output);
    if (normAct.length > 0) anyNonEmptyOutput = true;

    const strictOk = normExp === normAct;
    const looseExp = normalizeLoose(expectedStr);
    const looseAct = normalizeLoose(res.output);
    const looseOk = strictOk || (looseExp.length > 0 && looseExp === looseAct);

    const expNums = extractNumbers(normExp);
    const actNums = extractNumbers(normAct);
    const numbersMatch = expNums.length > 0 && expNums.join('|') === actNums.join('|');

    if (strictOk) {
      strictPassCount++;
      loosePassCount++;
      logicUnits += 1;
    } else if (looseOk || numbersMatch) {
      loosePassCount++;
      logicUnits += 1; // логика и числа верны, но мелкий дефект формата
    } else {
      // Частичный балл за совпавшие строки (не более 0.5 на проваленный тест)
      const expLines = normExp.split('\n').filter(Boolean);
      const actLinesSet = new Set(normAct.split('\n').map(normalizeLoose));
      const matched = expLines.filter((l) => actLinesSet.has(normalizeLoose(l))).length;
      if (expLines.length > 0 && matched > 0) {
        logicUnits += 0.5 * (matched / expLines.length);
      }
    }

    testResults.push({
      num: i + 1,
      input: t.input || '',
      expected: expectedStr,
      actual: normAct === '' ? '' : actualRaw,
      passed: strictOk,
      loosePassed: looseOk || numbersMatch,
      hasError: false
    });
  }

  const totalTests = mission.tests.length;

  // 1. Запуск без ошибок (0–2)
  let runScore = 0;
  if (errorCount === 0) runScore = 2;
  else if (errorCount < totalTests) runScore = 1;

  // 2. Способ решения (0–2)
  const methodRes = evaluateRules(code, mission.rules, lang);

  // 3. Логика и тесты (0–4)
  let logicScore = totalTests > 0 ? Math.round((logicUnits / totalTests) * 4) : 0;
  if (strictPassCount < totalTests && loosePassCount < totalTests && logicScore > 2 && logicUnits < totalTests * 0.65) {
    logicScore = 2;
  }
  logicScore = Math.max(0, Math.min(4, logicScore));

  // 4. Формат вывода (0–2)
  let formatScore = 0;
  if (strictPassCount === totalTests && errorCount === 0) formatScore = 2;
  else if (strictPassCount > 0 || loosePassCount > 0) formatScore = 1;
  else if (anyNonEmptyOutput) formatScore = 0;

  let totalScore = runScore + methodRes.score + logicScore + formatScore;
  let cappedTo5 = false;
  if (methodRes.hardcodeViolated && totalScore > 5) {
    totalScore = 5;
    cappedTo5 = true;
  }
  totalScore = Math.max(1, Math.min(10, totalScore));

  const passedAll = strictPassCount === totalTests && errorCount === 0 && methodRes.score === 2;

  return {
    status: passedAll ? 'completed' : 'in_progress',
    totalScore,
    level: getLevel(totalScore),
    passedAll,
    criteria: {
      run: runScore,
      method: methodRes.score,
      logic: logicScore,
      format: formatScore
    },
    testResults,
    firstError,
    methodIssues: methodRes.issues,
    hardcodeViolated: methodRes.hardcodeViolated,
    cappedTo5,
    passedCount: strictPassCount,
    totalCount: totalTests,
    firstVars
  };
}
