/**
 * Upravljanje stanjem aplikacije i lokalnim čuvanjem (localStorage: malamatura_v1_state).
 */

export const STORAGE_KEY = 'malamatura_v1_state';

export const STATUS_ORDER = ['todo', 'practicing', 'mastered'];

const VALID_SCRIPTS = new Set(['latn', 'cyrl']);
const VALID_VIEW_MODES = new Set(['domains', 'levels']);
const VALID_LEVELS = new Set(['basic', 'intermediate', 'advanced']);
const VALID_EXAM_IDS = new Set(['basic', 'intermediate', 'advanced', 'final', 'mini']);
const VALID_FILTERS = new Set(['all', 'todo', 'practicing', 'mastered']);
const VALID_STATUSES = new Set(STATUS_ORDER);
export const DAILY_GOAL_OPTIONS = [5, 10, 20];
const VALID_DAILY_GOALS = new Set(DAILY_GOAL_OPTIONS);
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function createEmptyDailyActivityEntry() {
  return {
    tasks: 0,
    correct: 0,
    seconds: 0,
    sessions: 0,
    exams: 0,
    domains: {}
  };
}

export function getLocalDateKey(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY_REGEX.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function addDaysToDateKey(dateKey, deltaDays) {
  const dt = parseDateKey(dateKey);
  if (!dt) return getLocalDateKey();
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

function createEmptyPracticeStats() {
  return {
    attempted: 0,
    correct: 0,
    sessionsCompleted: 0,
    bestCorrect: 0,
    bestTotal: 0,
    lastCorrect: 0,
    lastTotal: 0
  };
}

function createEmptyExamStats() {
  return {
    attempts: 0,
    bestCorrect: 0,
    bestTotal: 20,
    lastCorrect: 0,
    lastTotal: 20,
    lastScaledPoints: '0',
    lastDurationSec: 0
  };
}

function formatFallbackScaledPoints(correctCount) {
  const safe = sanitizeNonNegInt(correctCount);
  const tenths = safe * 7;
  const whole = Math.floor(tenths / 10);
  const rem = tenths % 10;
  return rem === 0 ? String(whole) : `${whole},${rem}`;
}

function sanitizeScaledPoints(value, fallbackCorrect) {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d+(?:,\d+)?$/.test(trimmed)) {
      return trimmed;
    }
  }
  return formatFallbackScaledPoints(fallbackCorrect);
}

function sanitizeNonNegInt(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.floor(num);
}

function sanitizeDailyActivityEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const tasks = sanitizeNonNegInt(entry.tasks);
  const correct = Math.min(tasks, sanitizeNonNegInt(entry.correct));
  // Cap single-day active time at 16h (57 600 s) to guard against malformed storage
  const seconds = Math.min(57600, sanitizeNonNegInt(entry.seconds));
  const sessions = sanitizeNonNegInt(entry.sessions);
  const exams = sanitizeNonNegInt(entry.exams);

  const domains = {};
  if (entry.domains && typeof entry.domains === 'object') {
    for (const [domId, count] of Object.entries(entry.domains)) {
      const safeCount = sanitizeNonNegInt(count);
      if (typeof domId === 'string' && domId && safeCount > 0) {
        domains[domId] = safeCount;
      }
    }
  }

  if (tasks === 0 && seconds === 0 && sessions === 0 && exams === 0) return null;

  return {
    tasks,
    correct,
    seconds,
    sessions,
    exams,
    domains
  };
}

function sanitizePracticeEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const attempted = sanitizeNonNegInt(entry.attempted);
  const correct = Math.min(attempted, sanitizeNonNegInt(entry.correct));
  const sessionsCompleted = sanitizeNonNegInt(entry.sessionsCompleted);
  const bestTotal = sanitizeNonNegInt(entry.bestTotal);
  const bestCorrect = Math.min(bestTotal, sanitizeNonNegInt(entry.bestCorrect));
  const lastTotal = sanitizeNonNegInt(entry.lastTotal);
  const lastCorrect = Math.min(lastTotal, sanitizeNonNegInt(entry.lastCorrect));

  if (attempted === 0 && sessionsCompleted === 0) return null;

  return {
    attempted,
    correct,
    sessionsCompleted,
    bestCorrect,
    bestTotal,
    lastCorrect,
    lastTotal
  };
}

function sanitizeExamEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const attempts = sanitizeNonNegInt(entry.attempts);
  if (attempts === 0) return null;

  const bestTotal = sanitizeNonNegInt(entry.bestTotal) || 20;
  const bestCorrect = Math.min(bestTotal, sanitizeNonNegInt(entry.bestCorrect));
  const lastTotal = sanitizeNonNegInt(entry.lastTotal) || 20;
  const lastCorrect = Math.min(lastTotal, sanitizeNonNegInt(entry.lastCorrect));
  const lastDurationSec = sanitizeNonNegInt(entry.lastDurationSec);
  const lastScaledPoints = sanitizeScaledPoints(entry.lastScaledPoints, lastCorrect);

  return {
    attempts,
    bestCorrect,
    bestTotal,
    lastCorrect,
    lastTotal,
    lastScaledPoints,
    lastDurationSec
  };
}

export function createDefaultState() {
  return {
    version: 1,
    script: 'latn',
    viewMode: 'domains',
    activeDomain: 'brojevi-operacije',
    showAllDomains: false,
    activeLevel: 'basic',
    mobileLevelTab: 'basic',
    statusFilter: 'all',
    searchQuery: '',
    progress: {},
    taskStats: {},
    examStats: {},
    dailyGoal: 10,
    dailyActivity: {}
  };
}

export function loadState(validDomainIds = []) {
  const fallback = createDefaultState();
  const domainSet = new Set(validDomainIds);

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const next = { ...fallback };
    if (VALID_SCRIPTS.has(parsed.script)) next.script = parsed.script;
    if (VALID_VIEW_MODES.has(parsed.viewMode)) next.viewMode = parsed.viewMode;
    if (typeof parsed.activeDomain === 'string' && (domainSet.size === 0 || domainSet.has(parsed.activeDomain))) {
      next.activeDomain = parsed.activeDomain;
    }
    if (typeof parsed.showAllDomains === 'boolean') next.showAllDomains = parsed.showAllDomains;
    if (VALID_LEVELS.has(parsed.activeLevel)) next.activeLevel = parsed.activeLevel;
    if (VALID_LEVELS.has(parsed.mobileLevelTab)) next.mobileLevelTab = parsed.mobileLevelTab;
    if (VALID_FILTERS.has(parsed.statusFilter)) next.statusFilter = parsed.statusFilter;
    if (VALID_DAILY_GOALS.has(Number(parsed.dailyGoal))) {
      next.dailyGoal = Number(parsed.dailyGoal);
    }

    if (parsed.progress && typeof parsed.progress === 'object') {
      const cleanProgress = {};
      for (const [topicId, status] of Object.entries(parsed.progress)) {
        if (VALID_STATUSES.has(status) && status !== 'todo') {
          cleanProgress[topicId] = status;
        }
      }
      next.progress = cleanProgress;
    }

    if (parsed.taskStats && typeof parsed.taskStats === 'object') {
      const cleanStats = {};
      for (const [topicId, entry] of Object.entries(parsed.taskStats)) {
        const sanitized = sanitizePracticeEntry(entry);
        if (sanitized) {
          cleanStats[topicId] = sanitized;
        }
      }
      next.taskStats = cleanStats;
    }

    if (parsed.examStats && typeof parsed.examStats === 'object') {
      const cleanExamStats = {};
      for (const [levelId, entry] of Object.entries(parsed.examStats)) {
        if (!VALID_EXAM_IDS.has(levelId)) continue;
        const sanitized = sanitizeExamEntry(entry);
        if (sanitized) {
          cleanExamStats[levelId] = sanitized;
        }
      }
      next.examStats = cleanExamStats;
    }

    if (parsed.dailyActivity && typeof parsed.dailyActivity === 'object') {
      const cleanDaily = {};
      for (const [dateKey, entry] of Object.entries(parsed.dailyActivity)) {
        if (!parseDateKey(dateKey)) continue;
        const sanitized = sanitizeDailyActivityEntry(entry);
        if (sanitized) {
          cleanDaily[dateKey] = sanitized;
        }
      }
      next.dailyActivity = cleanDaily;
    }

    return next;
  } catch {
    return fallback;
  }
}

export function saveState(state) {
  try {
    const payload = {
      version: 1,
      script: state.script,
      viewMode: state.viewMode,
      activeDomain: state.activeDomain,
      showAllDomains: state.showAllDomains,
      activeLevel: state.activeLevel,
      mobileLevelTab: state.mobileLevelTab,
      statusFilter: state.statusFilter,
      progress: state.progress,
      taskStats: state.taskStats || {},
      examStats: state.examStats || {},
      dailyGoal: VALID_DAILY_GOALS.has(Number(state.dailyGoal)) ? Number(state.dailyGoal) : 10,
      dailyActivity: state.dailyActivity || {}
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Tiho ignoriši ako je localStorage nedostupan (npr. privatni režim).
  }
}

export function getTopicStatus(state, topicId) {
  const status = state.progress[topicId];
  return VALID_STATUSES.has(status) ? status : 'todo';
}

export function getNextStatus(currentStatus) {
  const idx = STATUS_ORDER.indexOf(currentStatus);
  return STATUS_ORDER[(idx + 1) % STATUS_ORDER.length];
}

export function setTopicStatus(state, topicId, status) {
  if (typeof topicId !== 'string' || !VALID_STATUSES.has(status)) {
    return state;
  }

  const nextProgress = { ...state.progress };
  if (status === 'todo') {
    delete nextProgress[topicId];
  } else {
    nextProgress[topicId] = status;
  }

  return {
    ...state,
    progress: nextProgress
  };
}

export function cycleTopicStatus(state, topicId) {
  const current = getTopicStatus(state, topicId);
  const next = getNextStatus(current);
  return setTopicStatus(state, topicId, next);
}

export function getTopicPracticeStats(state, topicId) {
  const entry = state?.taskStats?.[topicId];
  return entry ? { ...createEmptyPracticeStats(), ...entry } : createEmptyPracticeStats();
}

export function recordPracticeResult(state, topicId, correctCount, totalCount) {
  if (typeof topicId !== 'string' || !topicId) {
    return state;
  }

  const total = sanitizeNonNegInt(totalCount);
  const correct = Math.min(total, sanitizeNonNegInt(correctCount));
  const prev = getTopicPracticeStats(state, topicId);

  const prevRatio = prev.bestTotal > 0 ? prev.bestCorrect / prev.bestTotal : -1;
  const newRatio = total > 0 ? correct / total : -1;
  const isNewBest =
    total > 0 &&
    (newRatio > prevRatio || (newRatio === prevRatio && correct > prev.bestCorrect));

  const nextEntry = {
    attempted: prev.attempted + total,
    correct: prev.correct + correct,
    sessionsCompleted: prev.sessionsCompleted + 1,
    bestCorrect: isNewBest ? correct : prev.bestCorrect,
    bestTotal: isNewBest ? total : prev.bestTotal,
    lastCorrect: correct,
    lastTotal: total
  };

  return {
    ...state,
    taskStats: {
      ...(state.taskStats || {}),
      [topicId]: nextEntry
    }
  };
}

export function getExamStats(state, levelId) {
  if (!VALID_EXAM_IDS.has(levelId)) {
    return createEmptyExamStats();
  }
  const entry = state?.examStats?.[levelId];
  return entry ? { ...createEmptyExamStats(), ...entry } : createEmptyExamStats();
}

export function recordExamResult(state, levelId, { correct, total, scaledPoints, durationSec } = {}) {
  if (!VALID_EXAM_IDS.has(levelId)) {
    return state;
  }

  const safeTotal = sanitizeNonNegInt(total) || 20;
  const safeCorrect = Math.min(safeTotal, sanitizeNonNegInt(correct));
  const safeDuration = sanitizeNonNegInt(durationSec);
  const safeScaledPoints = sanitizeScaledPoints(scaledPoints, safeCorrect);
  const prev = getExamStats(state, levelId);

  const prevRatio = prev.attempts > 0 && prev.bestTotal > 0 ? prev.bestCorrect / prev.bestTotal : -1;
  const newRatio = safeTotal > 0 ? safeCorrect / safeTotal : -1;
  const isNewBest =
    prev.attempts === 0 ||
    newRatio > prevRatio ||
    (newRatio === prevRatio && safeCorrect > prev.bestCorrect);

  const nextEntry = {
    attempts: prev.attempts + 1,
    bestCorrect: isNewBest ? safeCorrect : prev.bestCorrect,
    bestTotal: isNewBest ? safeTotal : prev.bestTotal,
    lastCorrect: safeCorrect,
    lastTotal: safeTotal,
    lastScaledPoints: safeScaledPoints,
    lastDurationSec: safeDuration
  };

  return {
    ...state,
    examStats: {
      ...(state.examStats || {}),
      [levelId]: nextEntry
    }
  };
}

export function getDayActivity(state, dateKey) {
  const entry = state?.dailyActivity?.[dateKey];
  if (!entry) return createEmptyDailyActivityEntry();
  return {
    ...createEmptyDailyActivityEntry(),
    ...entry,
    domains: { ...(entry.domains || {}) }
  };
}

export function isDayActive(entry) {
  if (!entry) return false;
  return entry.tasks > 0 || entry.seconds >= 60 || entry.sessions > 0 || entry.exams > 0;
}

export function recordDailyActivity(
  state,
  dateKey,
  { tasks = 0, correct = 0, seconds = 0, sessions = 0, exams = 0, domainId = null, domainCounts = null } = {}
) {
  const safeKey = parseDateKey(dateKey) ? dateKey : getLocalDateKey();
  const addTasks = sanitizeNonNegInt(tasks);
  const addCorrect = Math.min(addTasks, sanitizeNonNegInt(correct));
  const addSeconds = sanitizeNonNegInt(seconds);
  const addSessions = sanitizeNonNegInt(sessions);
  const addExams = sanitizeNonNegInt(exams);

  const hasDomainMap = domainCounts && typeof domainCounts === 'object' && Object.keys(domainCounts).length > 0;
  if (
    addTasks === 0 &&
    addSeconds === 0 &&
    addSessions === 0 &&
    addExams === 0 &&
    !domainId &&
    !hasDomainMap
  ) {
    return state;
  }

  const prev = getDayActivity(state, safeKey);
  const nextDomains = { ...(prev.domains || {}) };
  if (typeof domainId === 'string' && domainId && addTasks > 0) {
    nextDomains[domainId] = (nextDomains[domainId] || 0) + addTasks;
  }
  if (hasDomainMap) {
    for (const [domKey, cnt] of Object.entries(domainCounts)) {
      const safeCnt = sanitizeNonNegInt(cnt);
      if (typeof domKey === 'string' && domKey && safeCnt > 0) {
        nextDomains[domKey] = (nextDomains[domKey] || 0) + safeCnt;
      }
    }
  }

  const nextEntry = sanitizeDailyActivityEntry({
    tasks: prev.tasks + addTasks,
    correct: prev.correct + addCorrect,
    seconds: prev.seconds + addSeconds,
    sessions: prev.sessions + addSessions,
    exams: prev.exams + addExams,
    domains: nextDomains
  });

  if (!nextEntry) return state;

  return {
    ...state,
    dailyActivity: {
      ...(state.dailyActivity || {}),
      [safeKey]: nextEntry
    }
  };
}

export function setDailyGoal(state, goal) {
  const numeric = Number(goal);
  if (!VALID_DAILY_GOALS.has(numeric)) return state;
  return {
    ...state,
    dailyGoal: numeric
  };
}

export function formatDurationShort(totalSeconds, script = 'latn') {
  const sec = sanitizeNonNegInt(totalSeconds);
  const minUnit = script === 'cyrl' ? 'мин' : 'min';
  const hourUnit = script === 'cyrl' ? 'ч' : 'h';
  if (sec === 0) return `0 ${minUnit}`;
  if (sec < 60) return `< 1 ${minUnit}`;
  const totalMin = Math.floor(sec / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours === 0) return `${mins} ${minUnit}`;
  if (mins === 0) return `${hours} ${hourUnit}`;
  return `${hours} ${hourUnit} ${mins} ${minUnit}`;
}

export function computeActivitySummary(state, todayDate = new Date()) {
  const goal = VALID_DAILY_GOALS.has(Number(state?.dailyGoal)) ? Number(state.dailyGoal) : 10;
  const activity = state?.dailyActivity || {};
  const todayKey = getLocalDateKey(todayDate);
  const todayEntry = getDayActivity(state, todayKey);

  const activeKeys = [];
  let totalTasks = 0;
  let totalCorrect = 0;
  let totalSeconds = 0;
  let totalSessions = 0;
  let totalExams = 0;
  let goalDaysCount = 0;

  for (const [key, entry] of Object.entries(activity)) {
    if (!parseDateKey(key) || !entry) continue;
    const tTasks = sanitizeNonNegInt(entry.tasks);
    const tCorrect = Math.min(tTasks, sanitizeNonNegInt(entry.correct));
    const tSec = sanitizeNonNegInt(entry.seconds);
    const tSess = sanitizeNonNegInt(entry.sessions);
    const tExams = sanitizeNonNegInt(entry.exams);

    totalTasks += tTasks;
    totalCorrect += tCorrect;
    totalSeconds += tSec;
    totalSessions += tSess;
    totalExams += tExams;
    if (tTasks >= goal) goalDaysCount += 1;
    if (isDayActive({ tasks: tTasks, seconds: tSec, sessions: tSess, exams: tExams })) {
      activeKeys.push(key);
    }
  }

  activeKeys.sort();
  const activeSet = new Set(activeKeys);

  // Najduža serija ikada
  let bestStreak = 0;
  let run = 0;
  let prevKey = null;
  for (const key of activeKeys) {
    if (prevKey && addDaysToDateKey(prevKey, 1) === key) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevKey = key;
  }

  // Trenutna aktivna serija (uključuje danas, ili do juče ako danas još nije počeo)
  let currentStreak = 0;
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  let cursor = activeSet.has(todayKey) ? todayKey : activeSet.has(yesterdayKey) ? yesterdayKey : null;
  while (cursor && activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  // Poslednjih 7 dana (od najstarijeg ka današnjem)
  const last7Days = [];
  let weekTasks = 0;
  let weekSeconds = 0;
  let weekActiveDays = 0;
  for (let offset = -6; offset <= 0; offset += 1) {
    const k = addDaysToDateKey(todayKey, offset);
    const e = getDayActivity(state, k);
    const active = isDayActive(e);
    weekTasks += e.tasks;
    weekSeconds += e.seconds;
    if (active) weekActiveDays += 1;
    last7Days.push({
      dateKey: k,
      date: parseDateKey(k),
      tasks: e.tasks,
      correct: e.correct,
      seconds: e.seconds,
      active,
      goalMet: e.tasks >= goal
    });
  }

  const accuracyPercent = totalTasks > 0 ? Math.round((totalCorrect / totalTasks) * 100) : 0;

  // Bedževi motivacije
  const unlockedBadgeIds = [];
  if (totalTasks >= 1) unlockedBadgeIds.push('first-task');
  if (goalDaysCount >= 1) unlockedBadgeIds.push('goal-day');
  if (bestStreak >= 3) unlockedBadgeIds.push('streak-3');
  if (bestStreak >= 7) unlockedBadgeIds.push('streak-7');
  if (totalTasks >= 100) unlockedBadgeIds.push('tasks-100');
  if (totalExams >= 1) unlockedBadgeIds.push('first-exam');

  return {
    todayKey,
    dailyGoal: goal,
    today: {
      ...todayEntry,
      goalMet: todayEntry.tasks >= goal,
      goalPercent: Math.min(100, Math.round((todayEntry.tasks / goal) * 100))
    },
    currentStreak,
    bestStreak,
    activeDaysTotal: activeKeys.length,
    goalDaysCount,
    totalTasks,
    totalCorrect,
    accuracyPercent,
    totalSeconds,
    totalSessions,
    totalExams,
    weekTasks,
    weekSeconds,
    weekActiveDays,
    last7Days,
    unlockedBadgeIds
  };
}

export function resetProgress(state) {
  return {
    ...state,
    progress: {},
    taskStats: {},
    examStats: {},
    dailyActivity: {}
  };
}

export function computeStats(state, domains, levels) {
  const overall = { total: 0, todo: 0, practicing: 0, mastered: 0, percent: 0 };
  const byDomain = {};
  const byLevel = {};

  for (const level of levels) {
    byLevel[level.id] = { total: 0, todo: 0, practicing: 0, mastered: 0, percent: 0 };
  }

  for (const domain of domains) {
    const dStat = { total: 0, todo: 0, practicing: 0, mastered: 0, percent: 0, levels: {} };

    for (const level of levels) {
      const topics = domain.levels[level.id].topics;
      const dlStat = { total: topics.length, todo: 0, practicing: 0, mastered: 0 };

      for (const topic of topics) {
        const st = getTopicStatus(state, topic.id);
        dlStat[st] += 1;
        dStat[st] += 1;
        byLevel[level.id][st] += 1;
        overall[st] += 1;
      }

      dStat.total += topics.length;
      byLevel[level.id].total += topics.length;
      overall.total += topics.length;
      dStat.levels[level.id] = dlStat;
    }

    dStat.percent = dStat.total > 0 ? Math.round((dStat.mastered / dStat.total) * 100) : 0;
    byDomain[domain.id] = dStat;
  }

  for (const level of levels) {
    const ls = byLevel[level.id];
    ls.percent = ls.total > 0 ? Math.round((ls.mastered / ls.total) * 100) : 0;
  }

  overall.percent = overall.total > 0 ? Math.round((overall.mastered / overall.total) * 100) : 0;

  return { overall, byDomain, byLevel };
}
