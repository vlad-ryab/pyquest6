import { CONFIG } from './config.js';

let client = null;

function getClient() {
  if (client) return client;
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    throw new Error('Supabase SDK not loaded');
  }
  client = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
  return client;
}

export function normalizeLogin(login) {
  return String(login || '').trim().toLowerCase();
}

export function loginToEmail(login) {
  return `${normalizeLogin(login)}@${CONFIG.AUTH_EMAIL_DOMAIN}`;
}

export async function signUpStudent({ login, password, fullName, classCode }) {
  const sb = getClient();
  const norm = normalizeLogin(login);
  const { data, error } = await sb.auth.signUp({
    email: loginToEmail(norm),
    password,
    options: {
      data: {
        login: norm,
        full_name: String(fullName || '').trim(),
        class_code: String(classCode || '').trim().toUpperCase()
      }
    }
  });
  if (error) return { ok: false, error: error.message };
  if (!data.session) return { ok: false, error: 'Confirm email must be disabled in Supabase Auth settings.' };
  const profile = await fetchMyProfile();
  return { ok: true, user: data.user, profile };
}

export async function signInStudent({ login, password }) {
  const sb = getClient();
  const { data, error } = await sb.auth.signInWithPassword({
    email: loginToEmail(login),
    password
  });
  if (error) return { ok: false, error: error.message };
  const profile = await fetchMyProfile();
  return { ok: true, user: data.user, profile };
}

export async function signOut() {
  const sb = getClient();
  await sb.auth.signOut();
}

export async function fetchMyProfile() {
  const sb = getClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData?.user) return null;
  const { data, error } = await sb
    .from('profiles')
    .select('id, login, full_name, class_name, role, xp')
    .eq('id', userData.user.id)
    .single();
  if (error) return null;
  return data;
}

export async function loadSessionBundle() {
  try {
    const profile = await fetchMyProfile();
    if (!profile) return null;
    const sb = getClient();

    const [{ data: progressRows }, { data: quizRows }] = await Promise.all([
      sb.from('mission_progress')
        .select('mission_id, status, saved_code, auto_score, last_score, score_breakdown, attempts_count, used_hint, used_scratch_bridge, manual_score, teacher_comment')
        .eq('student_id', profile.id),
      sb.from('quiz_results')
        .select('quiz_id, status, score, total_questions, created_at')
        .eq('student_id', profile.id)
        .order('created_at', { ascending: false })
    ]);

    const progressMap = {};
    for (const row of progressRows || []) {
      progressMap[row.mission_id] = row;
    }

    // Последняя запись по каждому тесту
    const quizMap = {};
    for (const row of quizRows || []) {
      if (!quizMap[row.quiz_id]) quizMap[row.quiz_id] = row;
    }

    return { profile, progressMap, quizMap };
  } catch {
    return null;
  }
}

export async function saveMissionProgress(studentId, missionId, payload) {
  const sb = getClient();
  // ВАЖНО: никогда не отправляем manual_score / teacher_comment со стороны ученика
  const row = {
    student_id: studentId,
    mission_id: missionId,
    status: payload.status || 'in_progress',
    saved_code: String(payload.saved_code ?? ''),
    attempts_count: Number(payload.attempts_count || 0),
    used_hint: Boolean(payload.used_hint),
    used_scratch_bridge: Boolean(payload.used_scratch_bridge)
  };
  if (payload.auto_score != null) row.auto_score = payload.auto_score;
  if (payload.last_score != null) row.last_score = payload.last_score;
  if (payload.score_breakdown != null) row.score_breakdown = payload.score_breakdown;

  const { error } = await sb
    .from('mission_progress')
    .upsert(row, { onConflict: 'student_id,mission_id' });

  return { ok: !error, error: error?.message || null };
}

export async function logAttempt(studentId, missionId, attempt) {
  const sb = getClient();
  const { error } = await sb.from('attempts_log').insert({
    student_id: studentId,
    mission_id: missionId,
    is_success: Boolean(attempt.is_success),
    attempt_score: attempt.attempt_score ?? null,
    score_breakdown: attempt.score_breakdown ?? null,
    error_type: attempt.error_type ?? null,
    error_line: attempt.error_line ?? null,
    error_message: attempt.error_message ?? null,
    submitted_code: String(attempt.submitted_code ?? '')
  });
  return { ok: !error, error: error?.message || null };
}

export async function saveQuizResult(studentId, quizId, result) {
  const sb = getClient();
  const isSkipped = result.status === 'skipped';
  const { error } = await sb.from('quiz_results').insert({
    student_id: studentId,
    quiz_id: quizId,
    status: isSkipped ? 'skipped' : 'completed',
    score: isSkipped ? null : Number(result.score),
    total_questions: Number(result.total_questions),
    answers_json: isSkipped ? null : (result.answers_json || null)
  });
  return { ok: !error, error: error?.message || null };
}

export async function updateStudentXp(studentId, xp) {
  const sb = getClient();
  const { error } = await sb
    .from('profiles')
    .update({ xp: Math.max(0, Math.round(xp)) })
    .eq('id', studentId);
  return { ok: !error, error: error?.message || null };
}
