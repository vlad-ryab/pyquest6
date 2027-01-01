const LANG_KEY = 'pyquest6_lang';

export function getSavedLang() {
  try {
    const lang = localStorage.getItem(LANG_KEY);
    return lang === 'kz' ? 'kz' : 'ru';
  } catch {
    return 'ru';
  }
}

export function setSavedLang(lang) {
  try {
    localStorage.setItem(LANG_KEY, lang === 'kz' ? 'kz' : 'ru');
  } catch {}
}

function draftsKey(userId) {
  return `pyquest6_drafts_${userId || 'guest'}`;
}

export function loadDrafts(userId) {
  try {
    const raw = localStorage.getItem(draftsKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveDraft(userId, missionId, code) {
  try {
    const drafts = loadDrafts(userId);
    drafts[missionId] = code;
    localStorage.setItem(draftsKey(userId), JSON.stringify(drafts));
  } catch {}
}

export function deleteDraft(userId, missionId) {
  try {
    const drafts = loadDrafts(userId);
    delete drafts[missionId];
    localStorage.setItem(draftsKey(userId), JSON.stringify(drafts));
  } catch {}
}

export function downloadPyFile(code, fileName) {
  const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function readPyFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      // Удаляем BOM (\uFEFF), если файл сохраняли через Блокнот Windows
      const clean = String(e.target.result || '')
        .replace(/^\uFEFF/, '')
        .replace(/\r\n/g, '\n');
      resolve(clean);
    };
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsText(file, 'UTF-8');
  });
}

function quizDraftsKey(userId) {
  return `pyquest6_quiz_drafts_${userId || 'guest'}`;
}

export function loadQuizDrafts(userId) {
  try {
    const raw = localStorage.getItem(quizDraftsKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveQuizDraft(userId, quizId, answers) {
  try {
    const drafts = loadQuizDrafts(userId);
    drafts[quizId] = answers;
    localStorage.setItem(quizDraftsKey(userId), JSON.stringify(drafts));
  } catch {}
}

export function deleteQuizDraft(userId, quizId) {
  try {
    const drafts = loadQuizDrafts(userId);
    delete drafts[quizId];
    localStorage.setItem(quizDraftsKey(userId), JSON.stringify(drafts));
  } catch {}
}
