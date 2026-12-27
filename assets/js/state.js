/**
 * Upravljanje stanjem aplikacije i lokalnim čuvanjem (localStorage: malamatura_v1_state).
 */

export const STORAGE_KEY = 'malamatura_v1_state';

export const STATUS_ORDER = ['todo', 'practicing', 'mastered'];

const VALID_SCRIPTS = new Set(['latn', 'cyrl']);
const VALID_VIEW_MODES = new Set(['domains', 'levels']);
const VALID_LEVELS = new Set(['basic', 'intermediate', 'advanced']);
const VALID_FILTERS = new Set(['all', 'todo', 'practicing', 'mastered']);
const VALID_STATUSES = new Set(STATUS_ORDER);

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

function sanitizeNonNegInt(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.floor(num);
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
    taskStats: {}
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
      taskStats: state.taskStats || {}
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

export function resetProgress(state) {
  return {
    ...state,
    progress: {},
    taskStats: {}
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
