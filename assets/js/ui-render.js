/**
 * Bezbedan DOM renderer za MalaMatura (isključivo createElement / textContent / createElementNS).
 * Nula sirove HTML injekcije radi potpune zaštite od XSS-a.
 */

import { DOMAINS, LEVELS, EXAM_INFO } from '../../data/curriculum.js';
import { UI_STRINGS } from '../../data/ui-strings.js';
import { t, renderRichText, normalizeForSearch } from './transliterate.js';
import {
  getTopicStatus,
  getTopicPracticeStats,
  getExamStats,
  computeActivitySummary,
  formatDurationShort
} from './state.js';
import {
  createDomainIllustration,
  createLevelStepsIcon,
  createStatusIcon,
  createUiIcon
} from './icons.js';
import {
  hasTasksForTopic,
  hasTasksForDomainLevel,
  isFullLevelExamReady,
  formatScaledExamPoints
} from './tasks/registry.js';

function h(tag, className = '', attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  return node;
}

function getStatusLabel(status, script) {
  return t(UI_STRINGS.status[status] || UI_STRINGS.status.todo, script);
}

const SEARCH_STEM_ALIASES = {
  pitagora: 'pitagor',
  procenat: 'procen',
  procenti: 'procen',
  razlomak: 'razlom',
  razlomci: 'razlom',
  ugao: 'ugl',
  trougao: 'trougl',
  cetvorougao: 'cetvorougl',
  mnogougao: 'mnogougl',
  krug: 'krug',
  kruznica: 'kruznic'
};

function matchesSearchToken(haystack, token) {
  if (haystack.includes(token)) return true;
  if (SEARCH_STEM_ALIASES[token] && haystack.includes(SEARCH_STEM_ALIASES[token])) {
    return true;
  }
  if (token.length >= 6 && /[aeiou]$/.test(token)) {
    return haystack.includes(token.slice(0, -1));
  }
  return false;
}

function topicMatchesFilters(topic, domain, level, state) {
  const status = getTopicStatus(state, topic.id);
  if (state.statusFilter !== 'all' && status !== state.statusFilter) {
    return false;
  }

  const query = normalizeForSearch(state.searchQuery);
  if (!query) return true;

  const haystack = normalizeForSearch(
    `${topic.title} ${topic.grade} ${domain.title} ${level.name} ${domain.levels[level.id].code}`
  );
  const tokens = query.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => matchesSearchToken(haystack, tok));
}

function pickReadinessNote(overall) {
  const notes = UI_STRINGS.readiness.notes;
  if (overall.mastered === 0 && overall.practicing === 0) return notes.empty;
  if (overall.mastered === overall.total) return notes.complete;
  if (overall.percent <= 30) return notes.early;
  if (overall.percent <= 70) return notes.mid;
  return notes.high;
}

/**
 * Renderuje statična zaglavlja, topbar, hero i kontrole na izabranom pismu.
 */
export function renderChromeAndHero(state, stats) {
  const script = state.script;
  const activity = computeActivitySummary(state);

  document.documentElement.lang = script === 'cyrl' ? 'sr-Cyrl' : 'sr-Latn';
  document.documentElement.dataset.script = script;
  document.title = t('MalaMatura — Matematika | Priprema za završni ispit', script);

  // Skip link i topbar
  document.getElementById('skip-link').textContent = t(UI_STRINGS.skipToContent, script);

  const brandIconSlot = document.getElementById('brand-icon-slot');
  if (!brandIconSlot.hasChildNodes()) {
    brandIconSlot.appendChild(createUiIcon('brand', 'brand-icon'));
  }
  document.getElementById('brand-name').textContent = t(UI_STRINGS.brandName, script);
  document.getElementById('brand-sub').textContent = t(UI_STRINGS.brandSub, script);

  const portalIconSlot = document.getElementById('portal-back-icon');
  if (!portalIconSlot.hasChildNodes()) {
    portalIconSlot.appendChild(createUiIcon('arrow-left', 'ui-svg'));
  }
  document.getElementById('portal-back-text').textContent = t(UI_STRINGS.portalLink, script);

  const calendarBtn = document.getElementById('btn-open-calendar');
  if (calendarBtn) {
    calendarBtn.setAttribute('aria-label', t(UI_STRINGS.calendar.topbarAria, script));
    const cIcon = document.getElementById('topbar-calendar-icon');
    if (cIcon && !cIcon.hasChildNodes()) {
      cIcon.appendChild(createUiIcon('calendar', 'ui-svg'));
    }
    const cTxt = document.getElementById('topbar-calendar-text');
    if (cTxt) cTxt.textContent = t(UI_STRINGS.calendar.topbarBtn, script);

    const streakPill = document.getElementById('topbar-streak-pill');
    if (streakPill) {
      if (activity.currentStreak > 0) {
        streakPill.hidden = false;
        streakPill.replaceChildren(
          createUiIcon('flame', 'topbar-streak-svg'),
          document.createTextNode(String(activity.currentStreak))
        );
      } else {
        streakPill.hidden = true;
        streakPill.replaceChildren();
      }
    }
  }

  const formulasBtn = document.getElementById('btn-open-formulas');
  if (formulasBtn) {
    formulasBtn.setAttribute('aria-label', t(UI_STRINGS.formulas.topbarAria, script));
    const fIcon = document.getElementById('topbar-formulas-icon');
    if (fIcon && !fIcon.hasChildNodes()) {
      fIcon.appendChild(createUiIcon('compass', 'ui-svg'));
    }
    const fTxt = document.getElementById('topbar-formulas-text');
    if (fTxt) fTxt.textContent = t(UI_STRINGS.formulas.topbarBtn, script);
  }

  // Topbar live brojač spremnosti
  document.getElementById('topbar-progress-fill').style.width = `${stats.overall.percent}%`;
  document.getElementById('topbar-progress-text').textContent =
    `${stats.overall.mastered}/${stats.overall.total} ${t(UI_STRINGS.progressCounterSuffix, script)}`;

  // Prekidač pisma
  document.getElementById('script-switch').setAttribute('aria-label', t(UI_STRINGS.scriptSwitchLabel, script));
  document.getElementById('btn-script-latn').setAttribute('aria-pressed', String(script === 'latn'));
  document.getElementById('btn-script-cyrl').setAttribute('aria-pressed', String(script === 'cyrl'));

  // Hero leva kolona
  document.getElementById('hero-eyebrow').textContent = t(UI_STRINGS.hero.eyebrow, script);

  const heroHeading = document.getElementById('hero-heading');
  heroHeading.replaceChildren();
  heroHeading.appendChild(document.createTextNode(t(UI_STRINGS.hero.titleStart, script)));
  const hl = h('span', 'hero-highlight');
  hl.textContent = t(UI_STRINGS.hero.titleHighlight, script);
  heroHeading.appendChild(hl);

  document.getElementById('hero-lead').textContent = t(UI_STRINGS.hero.lead, script);

  // 3 brze činjenice o ispitu
  const factsEl = document.getElementById('hero-facts');
  factsEl.replaceChildren();
  const facts = [
    { value: String(EXAM_INFO.totalTasks), label: UI_STRINGS.hero.factTasksLabel },
    { value: `${EXAM_INFO.durationMinutes} min`, label: UI_STRINGS.hero.factTimeLabel },
    { value: String(EXAM_INFO.maxPoints), label: UI_STRINGS.hero.factPointsLabel }
  ];
  for (const fact of facts) {
    const card = h('div', 'fact-stamp');
    const val = h('span', 'fact-value');
    val.textContent = t(fact.value, script);
    const lbl = h('span', 'fact-label');
    lbl.textContent = t(fact.label, script);
    card.append(val, lbl);
    factsEl.appendChild(card);
  }

  // Hero CTA dugmad
  const ctaExplore = document.getElementById('hero-cta-explore');
  ctaExplore.replaceChildren(
    document.createTextNode(t(UI_STRINGS.hero.ctaExplore, script)),
    createUiIcon('arrow-down', 'ui-svg')
  );

  const ctaReminder = document.getElementById('hero-cta-reminder');
  ctaReminder.replaceChildren(
    createUiIcon('note', 'ui-svg'),
    document.createTextNode(t(UI_STRINGS.hero.ctaReminder, script))
  );

  // Desna Hero „Kartica tvoje spremnosti“
  renderReadinessCard(state, stats, activity);
}

function renderReadinessCard(state, stats, activity = computeActivitySummary(state)) {
  const script = state.script;
  const card = document.getElementById('readiness-card');
  card.replaceChildren();

  const handTag = h('p', 'readiness-hand-tag');
  handTag.textContent = t(UI_STRINGS.readiness.handwrittenTag, script);

  const head = h('div', 'readiness-header');
  const title = h('h2', 'readiness-title', { id: 'readiness-heading' });
  title.textContent = t(UI_STRINGS.readiness.title, script);
  const bigCount = h('span', 'readiness-big-count');
  bigCount.textContent = `${stats.overall.mastered} / ${stats.overall.total}`;
  head.append(title, bigCount);

  const pills = h('div', 'readiness-pills');
  const pMastered = h('span', 'readiness-pill readiness-pill--mastered');
  pMastered.textContent = `${stats.overall.mastered} ${t(UI_STRINGS.readiness.masteredLabel, script)}`;
  const pPracticing = h('span', 'readiness-pill readiness-pill--practicing');
  pPracticing.textContent = `${stats.overall.practicing} ${t(UI_STRINGS.readiness.practicingLabel, script)}`;
  const pTodo = h('span', 'readiness-pill');
  pTodo.textContent = `${stats.overall.todo} ${t(UI_STRINGS.readiness.todoLabel, script)}`;
  pills.append(pMastered, pPracticing, pTodo);

  const bars = h('div', 'readiness-bars');
  for (const domain of DOMAINS) {
    const dStat = stats.byDomain[domain.id];
    const masteredPct = dStat.total > 0 ? (dStat.mastered / dStat.total) * 100 : 0;
    const practicingPct = dStat.total > 0 ? (dStat.practicing / dStat.total) * 100 : 0;

    const btn = h('button', 'readiness-row-btn', {
      type: 'button',
      'data-jump-domain': domain.id,
      'data-domain-color': domain.colorKey
    });

    const rowTop = h('span', 'readiness-row-top');
    const nameWrap = h('span', 'readiness-row-name');
    const dot = h('span', 'readiness-row-dot', { 'aria-hidden': 'true' });
    const nameText = document.createTextNode(`${domain.number} · ${t(domain.shortTitle, script)}`);
    nameWrap.append(dot, nameText);

    const countSpan = h('span', 'readiness-row-count');
    countSpan.textContent = `${dStat.mastered}/${dStat.total}`;
    rowTop.append(nameWrap, countSpan);

    const track = h('span', 'readiness-track', { 'aria-hidden': 'true' });
    const fillM = h('span', 'readiness-fill-mastered');
    fillM.style.width = `${masteredPct}%`;
    const fillP = h('span', 'readiness-fill-practicing');
    fillP.style.width = `${practicingPct}%`;
    track.append(fillM, fillP);

    btn.append(rowTop, track);
    bars.appendChild(btn);
  }

  const note = h('p', 'readiness-note');
  note.textContent = t(pickReadinessNote(stats.overall), script);

  // Dnevni ritam i prečica ka Kalendaru vežbanja
  const dailyStrip = h('div', 'readiness-daily-strip');
  const dailyInfo = h('div', 'readiness-daily-info');
  const dayMetric = h('span', 'readiness-daily-metric', { 'data-readiness-day-metric': 'true' });
  dayMetric.append(
    createUiIcon(activity.today.goalMet ? 'star' : 'clock', 'ui-svg'),
    document.createTextNode(
      `${t(UI_STRINGS.calendar.readinessTodayPrefix, script)} ${activity.today.tasks}/${activity.dailyGoal} ${t('zad.', script)} · ${formatDurationShort(activity.today.seconds, script)}`
    )
  );
  const streakMetric = h('span', 'readiness-daily-streak', { 'data-readiness-streak-metric': 'true' });
  const streakWord = activity.currentStreak % 10 === 1 && activity.currentStreak % 100 !== 11 ? 'dan' : 'dana';
  streakMetric.append(
    createUiIcon('flame', 'ui-svg'),
    document.createTextNode(`${t(UI_STRINGS.calendar.readinessStreakPrefix, script)} ${activity.currentStreak} ${t(streakWord, script)}`)
  );
  dailyInfo.append(dayMetric, streakMetric);

  const calOpenBtn = h('button', 'readiness-calendar-btn', {
    type: 'button',
    'data-open-calendar': 'true'
  });
  calOpenBtn.append(
    createUiIcon('calendar', 'ui-svg'),
    document.createTextNode(t(UI_STRINGS.calendar.readinessOpenBtn, script)),
    createUiIcon('arrow-right', 'ui-svg')
  );
  dailyStrip.append(dailyInfo, calOpenBtn);

  const hint = h('p', 'readiness-hint');
  hint.textContent = t(UI_STRINGS.readiness.clickHint, script);

  card.append(handTag, head, pills, bars, note, dailyStrip, hint);
}

/**
 * Lagano osvežavanje dnevne trake i plamena serije bez brisanja DOM-a ili gubitka fokusa.
 */
export function updateReadinessDailyStrip(state) {
  const script = state.script;
  const activity = computeActivitySummary(state);

  const dayMetric = document.querySelector('#readiness-card [data-readiness-day-metric]');
  if (dayMetric) {
    dayMetric.replaceChildren(
      createUiIcon(activity.today.goalMet ? 'star' : 'clock', 'ui-svg'),
      document.createTextNode(
        `${t(UI_STRINGS.calendar.readinessTodayPrefix, script)} ${activity.today.tasks}/${activity.dailyGoal} ${t('zad.', script)} · ${formatDurationShort(activity.today.seconds, script)}`
      )
    );
  }

  const streakMetric = document.querySelector('#readiness-card [data-readiness-streak-metric]');
  if (streakMetric) {
    const streakWord = activity.currentStreak % 10 === 1 && activity.currentStreak % 100 !== 11 ? 'dan' : 'dana';
    streakMetric.replaceChildren(
      createUiIcon('flame', 'ui-svg'),
      document.createTextNode(`${t(UI_STRINGS.calendar.readinessStreakPrefix, script)} ${activity.currentStreak} ${t(streakWord, script)}`)
    );
  }

  const streakPill = document.getElementById('topbar-streak-pill');
  if (streakPill) {
    if (activity.currentStreak > 0) {
      streakPill.hidden = false;
      streakPill.replaceChildren(
        createUiIcon('flame', 'topbar-streak-svg'),
        document.createTextNode(String(activity.currentStreak))
      );
    } else {
      streakPill.hidden = true;
      streakPill.replaceChildren();
    }
  }
}

/**
 * Renderuje kontrolnu traku istraživača bez diranja fokusa <input id="search-input">.
 */
export function renderExplorerControls(state, stats) {
  const script = state.script;

  document.getElementById('explorer-heading').textContent = t(UI_STRINGS.explorer.sectionTitle, script);

  const modeSwitch = document.getElementById('mode-switch');
  modeSwitch.setAttribute('aria-label', t(UI_STRINGS.explorer.viewModeLabel, script));

  const btnDomains = document.getElementById('mode-btn-domains');
  btnDomains.setAttribute('aria-pressed', String(state.viewMode === 'domains'));
  btnDomains.setAttribute(
    'aria-label',
    `${t(UI_STRINGS.explorer.modeDomains, script)} — ${t(UI_STRINGS.explorer.modeDomainsSub, script)}`
  );
  btnDomains.replaceChildren();
  btnDomains.appendChild(createUiIcon('grid', 'ui-svg'));
  const dCopy = h('span', 'mode-btn-copy');
  const dTitle = h('span', 'mode-btn-title');
  dTitle.textContent = t(UI_STRINGS.explorer.modeDomains, script);
  const dSub = h('span', 'mode-btn-sub');
  dSub.textContent = t(UI_STRINGS.explorer.modeDomainsSub, script);
  dCopy.append(dTitle, dSub);
  btnDomains.appendChild(dCopy);

  const btnLevels = document.getElementById('mode-btn-levels');
  btnLevels.setAttribute('aria-pressed', String(state.viewMode === 'levels'));
  btnLevels.setAttribute(
    'aria-label',
    `${t(UI_STRINGS.explorer.modeLevels, script)} — ${t(UI_STRINGS.explorer.modeLevelsSub, script)}`
  );
  btnLevels.replaceChildren();
  btnLevels.appendChild(createUiIcon('layers', 'ui-svg'));
  const lCopy = h('span', 'mode-btn-copy');
  const lTitle = h('span', 'mode-btn-title');
  lTitle.textContent = t(UI_STRINGS.explorer.modeLevels, script);
  const lSub = h('span', 'mode-btn-sub');
  lSub.textContent = t(UI_STRINGS.explorer.modeLevelsSub, script);
  lCopy.append(lTitle, lSub);
  btnLevels.appendChild(lCopy);

  // Filter čipovi
  const filterWrap = document.getElementById('filter-chips');
  filterWrap.setAttribute('aria-label', t(UI_STRINGS.explorer.filterGroupLabel, script));
  filterWrap.replaceChildren();

  const filters = [
    { id: 'all', label: UI_STRINGS.explorer.filterAll, count: stats.overall.total },
    { id: 'todo', label: UI_STRINGS.explorer.filterTodo, count: stats.overall.todo },
    { id: 'practicing', label: UI_STRINGS.explorer.filterPracticing, count: stats.overall.practicing },
    { id: 'mastered', label: UI_STRINGS.explorer.filterMastered, count: stats.overall.mastered }
  ];

  for (const f of filters) {
    const btn = h('button', 'filter-chip', {
      type: 'button',
      'data-filter': f.id,
      'aria-pressed': String(state.statusFilter === f.id)
    });
    const labelSpan = document.createTextNode(t(f.label, script));
    const countSpan = h('span', 'filter-chip-count');
    countSpan.textContent = `(${f.count})`;
    btn.append(labelSpan, countSpan);
    filterWrap.appendChild(btn);
  }

  // Polje pretrage (samo ažuriramo atribute, NE pravimo novi input element)
  const searchIconSlot = document.getElementById('search-icon-slot');
  if (!searchIconSlot.hasChildNodes()) {
    searchIconSlot.appendChild(createUiIcon('search', 'ui-svg'));
  }
  document.getElementById('search-label').textContent = t(UI_STRINGS.explorer.searchLabel, script);
  const searchInput = document.getElementById('search-input');
  searchInput.placeholder = t(UI_STRINGS.explorer.searchPlaceholder, script);
  if (searchInput.value !== state.searchQuery) {
    searchInput.value = state.searchQuery;
  }

  const clearBtn = document.getElementById('search-clear-btn');
  clearBtn.setAttribute('aria-label', t(UI_STRINGS.explorer.clearSearch, script));
  if (!clearBtn.hasChildNodes()) {
    clearBtn.appendChild(createUiIcon('close', 'ui-svg'));
  }
  clearBtn.hidden = state.searchQuery.trim().length === 0;
}

/**
 * Gradi karticu jedne teme sa cikličnim dugmetom spremnosti.
 */
function buildTopicCard(topic, indexNumber, state) {
  const script = state.script;
  const status = getTopicStatus(state, topic.id);
  const statusText = getStatusLabel(status, script);
  const hasTasks = hasTasksForTopic(topic.id);
  const practiceStats = hasTasks ? getTopicPracticeStats(state, topic.id) : null;

  const li = h('li', 'topic-card', { 'data-status': status });

  const top = h('div', 'topic-top');
  const num = h('span', 'topic-num');
  num.textContent = `0${indexNumber}`;
  const titleEl = h('p', 'topic-title');
  renderRichText(titleEl, topic.title, script);
  top.append(num, titleEl);

  const foot = h('div', 'topic-footer');

  const meta = h('div', 'topic-meta');
  const grade = h('span', 'topic-grade');
  grade.textContent = t(topic.grade, script);
  meta.appendChild(grade);

  if (practiceStats && practiceStats.bestTotal > 0) {
    const bestBadge = h('span', 'topic-best-badge');
    bestBadge.textContent = `${t(UI_STRINGS.explorer.bestScorePrefix, script)} ${practiceStats.bestCorrect}/${practiceStats.bestTotal}`;
    meta.appendChild(bestBadge);
  }

  const actions = h('div', 'topic-actions');

  if (hasTasks) {
    const practiceBtn = h('button', 'practice-topic-btn', {
      type: 'button',
      'data-practice-topic': topic.id,
      'aria-label': `${t(UI_STRINGS.explorer.practiceTopicAriaPrefix, script)} ${t(topic.title, script)}`
    });
    practiceBtn.append(createUiIcon('play', 'practice-svg'));
    const pText = h('span');
    pText.textContent = t(UI_STRINGS.explorer.practiceBtn, script);
    practiceBtn.appendChild(pText);
    actions.appendChild(practiceBtn);
  }

  const statusBtn = h('button', 'status-btn', {
    type: 'button',
    'data-topic-id': topic.id,
    'data-status': status,
    'aria-label': `${t(topic.title, script)} — ${t(UI_STRINGS.status.cycleHintPrefix, script)} ${statusText}. ${t(UI_STRINGS.status.cycleHintAction, script)}.`
  });
  statusBtn.append(createStatusIcon(status, 'status-svg'));
  const btnText = h('span');
  btnText.textContent = statusText;
  statusBtn.appendChild(btnText);
  actions.appendChild(statusBtn);

  foot.append(meta, actions);
  li.append(top, foot);
  return li;
}

/**
 * Gradi „Savet nastavnice“ + dugme za mešovitu vežbu nivoa (ako postoje zadaci) ili diskretnu Faza 2 oznaku.
 */
function buildLevelColumnFooter(tipText, script, domainId, levelId) {
  const foot = h('div', 'level-column-foot');

  const tipBox = h('div', 'teacher-tip');
  const tipLabel = h('p', 'teacher-tip-label');
  tipLabel.textContent = t(UI_STRINGS.explorer.teacherTipTitle, script);
  const tipP = h('p', 'teacher-tip-text');
  renderRichText(tipP, tipText, script);
  tipBox.append(tipLabel, tipP);

  foot.appendChild(tipBox);

  if (hasTasksForDomainLevel(domainId, levelId)) {
    const levelLabel =
      UI_STRINGS.explorer.practiceLevelLabels[levelId] ||
      UI_STRINGS.explorer.practiceLevelLabels.basic;

    const levelPracticeBtn = h('button', 'btn practice-level-btn', {
      type: 'button',
      'data-practice-level': `${domainId}:${levelId}`
    });
    levelPracticeBtn.append(
      createUiIcon('play', 'ui-svg'),
      document.createTextNode(t(levelLabel, script))
    );
    foot.appendChild(levelPracticeBtn);
  } else {
    const stub = h('div', 'phase2-stub');
    const left = h('span', 'phase2-stub-left');
    left.append(
      createUiIcon('soon', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.explorer.phase2Badge, script))
    );
    stub.appendChild(left);
    foot.appendChild(stub);
  }

  return foot;
}

/**
 * Gradi prazno stanje kada filter ili pretraga nemaju rezultata.
 */
function buildEmptyState(script) {
  const box = h('div', 'empty-state');
  const title = h('h3', 'empty-state-title');
  title.textContent = t(UI_STRINGS.explorer.emptyTitle, script);
  const text = h('p', 'empty-state-text');
  text.textContent = t(UI_STRINGS.explorer.emptyText, script);
  const resetBtn = h('button', 'btn btn-secondary', {
    type: 'button',
    'data-reset-filters': 'true'
  });
  resetBtn.textContent = t(UI_STRINGS.explorer.resetFilters, script);
  box.append(title, text, resetBtn);
  return box;
}

/**
 * Glavni render za #curriculum-stage (oba režima: Po oblastima / Po nivoima).
 */
export function renderCurriculumStage(state, stats) {
  const stage = document.getElementById('curriculum-stage');
  stage.replaceChildren();

  let shownTopicsCount = 0;

  if (state.viewMode === 'domains') {
    shownTopicsCount = renderByDomains(stage, state, stats);
  } else {
    shownTopicsCount = renderByLevels(stage, state, stats);
  }

  const counterEl = document.getElementById('shown-counter');
  counterEl.textContent = `${t(UI_STRINGS.explorer.shownCountPrefix, state.script)} ${shownTopicsCount} / ${stats.overall.total}`;
}

/**
 * Gradi kompaktnu, taktilnu ispitni-list karticu za pun test (20 zadataka) zadatog nivoa.
 */
function buildLevelExamBanner(state, levelId = 'basic') {
  if (!isFullLevelExamReady(levelId)) return null;

  const script = state.script;
  const copy = UI_STRINGS.exam.byLevel?.[levelId] || UI_STRINGS.exam;
  const examStats = getExamStats(state, levelId);
  const hasAttempts = examStats.attempts > 0;
  const isFinal = levelId === 'final';
  const isMini = levelId === 'mini';
  const levelSteps = levelId === 'intermediate' ? 2 : levelId === 'advanced' ? 3 : 1;

  const card = h(
    'aside',
    `exam-banner-card${isFinal ? ' exam-banner-card--featured' : isMini ? ' exam-banner-card--mini' : ''}`,
    {
      'data-level': levelId,
      'aria-label': t(copy.bannerTitle || UI_STRINGS.exam.bannerTitle, script)
    }
  );

  const copyWrap = h('div', 'exam-banner-copy');

  const topMeta = h('div', 'exam-banner-meta');
  const codeBadge = h('span', 'exam-banner-code');
  codeBadge.append(
    isFinal
      ? createUiIcon('layers', 'level-steps-svg')
      : isMini
        ? createUiIcon('clock', 'level-steps-svg')
        : createLevelStepsIcon(levelSteps, 'level-steps-svg'),
    document.createTextNode(t(copy.codeBadge || UI_STRINGS.exam.codeBadge, script))
  );

  const passCutoff = Math.ceil((examStats.bestTotal || 20) * 0.8);
  const stamp = h(
    'span',
    `exam-banner-stamp${hasAttempts && examStats.bestCorrect >= passCutoff ? ' exam-banner-stamp--passed' : ''}`
  );
  if (hasAttempts) {
    const bestPts = formatScaledExamPoints(examStats.bestCorrect);
    const maxPts = formatScaledExamPoints(examStats.bestTotal);
    stamp.textContent = `${t(UI_STRINGS.exam.bannerBestPrefix, script)} ${examStats.bestCorrect} / ${examStats.bestTotal} (${bestPts}/${maxPts})`;
  } else {
    stamp.textContent = t(copy.bannerNewStamp || UI_STRINGS.exam.bannerNewStamp, script);
  }
  topMeta.append(codeBadge, stamp);

  const title = h('h3', 'exam-banner-title');
  title.textContent = t(copy.bannerTitle || UI_STRINGS.exam.bannerTitle, script);

  const desc = h('p', 'exam-banner-desc');
  desc.textContent = t(copy.bannerDesc || UI_STRINGS.exam.bannerDesc, script);

  copyWrap.append(topMeta, title, desc);

  const ctaWrap = h('div', 'exam-banner-cta');
  const btnAttrs = {
    type: 'button',
    'data-open-exam': levelId
  };
  if (levelId === 'basic') {
    btnAttrs['data-open-basic-exam'] = 'true';
  } else if (levelId === 'intermediate') {
    btnAttrs['data-open-intermediate-exam'] = 'true';
  } else if (levelId === 'advanced') {
    btnAttrs['data-open-advanced-exam'] = 'true';
  } else if (levelId === 'final') {
    btnAttrs['data-open-final-exam'] = 'true';
  } else if (levelId === 'mini') {
    btnAttrs['data-open-mini-exam'] = 'true';
  }
  const openBtn = h(
    'button',
    `btn ${isFinal ? 'btn-primary exam-banner-btn--featured' : 'btn-primary'} exam-banner-btn`,
    btnAttrs
  );
  const ctaText = hasAttempts
    ? copy.bannerCtaRetry || UI_STRINGS.exam.bannerCtaRetry
    : copy.bannerCta || UI_STRINGS.exam.bannerCta;
  openBtn.append(
    createUiIcon('play', 'ui-svg'),
    document.createTextNode(t(ctaText, script))
  );
  ctaWrap.appendChild(openBtn);

  card.append(copyWrap, ctaWrap);
  return card;
}

function buildExamBannersSection(state) {
  const featuredLevels = ['final', 'mini'].filter((lvl) => isFullLevelExamReady(lvl));
  const tierLevels = ['basic', 'intermediate', 'advanced'].filter((lvl) =>
    isFullLevelExamReady(lvl)
  );
  if (featuredLevels.length === 0 && tierLevels.length === 0) return null;

  const wrapper = h('div', 'exam-banners-wrapper');

  if (featuredLevels.length > 0) {
    const featRow = h('div', 'exam-featured-row');
    for (const lvl of featuredLevels) {
      const card = buildLevelExamBanner(state, lvl);
      if (card) featRow.appendChild(card);
    }
    wrapper.appendChild(featRow);
  }

  if (tierLevels.length > 0) {
    const grid = h('div', 'exam-banners-grid');
    for (const lvl of tierLevels) {
      const card = buildLevelExamBanner(state, lvl);
      if (card) grid.appendChild(card);
    }
    wrapper.appendChild(grid);
  }

  return wrapper;
}

function renderByDomains(stage, state, stats) {
  const script = state.script;
  const hasSearchQuery = state.searchQuery.trim().length > 0;
  const hasActiveFilter = state.statusFilter !== 'all' || hasSearchQuery;

  // Ispitni-list kartice (Osnovni i Srednji test od po 20 zadataka) na vrhu scene
  const examBanners = buildExamBannersSection(state);
  if (examBanners) {
    stage.appendChild(examBanners);
  }

  // 5 indeks-kartica oblasti na vrhu
  const tabsWrap = h('div', 'domain-tabs-wrap');
  const tabsGrid = h('div', 'domain-tabs-grid', {
    role: 'group',
    'aria-label': t(UI_STRINGS.explorer.domainSelectLabel, script)
  });

  for (const domain of DOMAINS) {
    const dStat = stats.byDomain[domain.id];
    const isActive = !state.showAllDomains && !hasSearchQuery && state.activeDomain === domain.id;

    // Izračunaj koliko tema u ovoj oblasti prolazi trenutni filter/pretragu
    let matchingInDomain = 0;
    for (const lvl of LEVELS) {
      for (const topic of domain.levels[lvl.id].topics) {
        if (topicMatchesFilters(topic, domain, lvl, state)) matchingInDomain += 1;
      }
    }

    const tab = h('button', 'domain-tab', {
      type: 'button',
      'data-select-domain': domain.id,
      'data-domain-color': domain.colorKey,
      'aria-pressed': String(isActive)
    });

    const top = h('span', 'domain-tab-top');
    const num = h('span', 'domain-tab-num');
    num.textContent = domain.number;
    const svg = createDomainIllustration(domain.icon, 'domain-tab-svg');
    top.append(num, svg);

    const title = h('span', 'domain-tab-title');
    title.textContent = t(domain.shortTitle, script);

    const stat = h('span', 'domain-tab-stat');
    if (hasActiveFilter) {
      const m100 = matchingInDomain % 100;
      const m10 = matchingInDomain % 10;
      const topicWord = m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'teme' : 'tema';
      stat.textContent = `${matchingInDomain} ${t(topicWord, script)} · ${dStat.mastered}/${dStat.total}`;
    } else {
      stat.textContent = `${dStat.mastered}/${dStat.total} ${t(UI_STRINGS.progressCounterSuffix, script)}`;
    }

    tab.append(top, title, stat);
    tabsGrid.appendChild(tab);
  }

  const toggleRow = h('div', 'domain-view-toggle-row');
  const toggleAllBtn = h('button', 'toggle-all-btn', {
    type: 'button',
    'data-toggle-all-domains': 'true',
    'aria-pressed': String(state.showAllDomains)
  });
  toggleAllBtn.textContent = t(
    state.showAllDomains ? UI_STRINGS.explorer.showSingleDomain : UI_STRINGS.explorer.showAllDomains,
    script
  );
  toggleRow.appendChild(toggleAllBtn);

  tabsWrap.append(tabsGrid, toggleRow);
  stage.appendChild(tabsWrap);

  // Koje oblasti prikazujemo ispod (aktivna pretraga uvek obuhvata svih 5 oblasti)
  const visibleDomains = state.showAllDomains || hasSearchQuery
    ? DOMAINS
    : DOMAINS.filter((d) => d.id === state.activeDomain);

  const stack = h('div', 'domains-stack');
  let totalShown = 0;

  for (const domain of visibleDomains) {
    // Pripremi filtrirane teme po nivou
    const levelMatches = {};
    let domainMatchTotal = 0;

    for (const lvl of LEVELS) {
      const matched = domain.levels[lvl.id].topics
        .map((topic, idx) => ({ topic, idx: idx + 1 }))
        .filter(({ topic }) => topicMatchesFilters(topic, domain, lvl, state));
      levelMatches[lvl.id] = matched;
      domainMatchTotal += matched.length;
    }

    if (hasActiveFilter && domainMatchTotal === 0) {
      continue;
    }

    totalShown += domainMatchTotal;

    const sheet = h('article', 'domain-sheet', {
      'data-domain-color': domain.colorKey,
      'aria-labelledby': `domain-heading-${domain.id}`
    });

    // Zaglavlje oblasti
    const dStat = stats.byDomain[domain.id];
    const header = h('div', 'domain-sheet-header');
    header.appendChild(createDomainIllustration(domain.icon, 'domain-sheet-icon'));

    const info = h('div');
    const meta = h('div', 'domain-sheet-meta');
    const numBadge = h('span', 'domain-code-badge');
    numBadge.textContent = `${domain.number} · ${domain.codePattern}`;
    meta.appendChild(numBadge);

    const h3 = h('h3', 'domain-sheet-title', { id: `domain-heading-${domain.id}` });
    h3.textContent = t(domain.title, script);

    const desc = h('p', 'domain-sheet-desc');
    desc.textContent = t(domain.description, script);
    info.append(meta, h3, desc);

    const prog = h('div', 'domain-sheet-progress');
    const score = h('span', 'domain-sheet-score');
    score.textContent = `${dStat.mastered}/${dStat.total} ${t(UI_STRINGS.progressCounterSuffix, script)} (${dStat.percent}%)`;
    const bar = h('div', 'domain-sheet-bar', { 'aria-hidden': 'true' });
    const barFill = h('div', 'domain-sheet-bar-fill');
    barFill.style.width = `${dStat.percent}%`;
    bar.appendChild(barFill);
    prog.append(score, bar);

    header.append(info, prog);
    sheet.appendChild(header);

    // Mobilni tabovi za 3 nivoa (samo kad nema aktivnog filtera; uz filter prikazujemo sve nivoe sa pogocima)
    if (!hasActiveFilter) {
      const mobTabs = h('div', 'mobile-level-tabs', {
        role: 'tablist',
        'aria-label': t(UI_STRINGS.explorer.levelSelectLabel, script)
      });

      for (const lvl of LEVELS) {
        const isSelected = state.mobileLevelTab === lvl.id;
        const mBtn = h('button', 'mobile-level-tab', {
          type: 'button',
          role: 'tab',
          'data-level': lvl.id,
          'data-mobile-level-tab': lvl.id,
          'aria-selected': String(isSelected)
        });
        mBtn.append(
          createLevelStepsIcon(lvl.steps, 'level-steps-svg'),
          document.createTextNode(t(lvl.shortName, script))
        );
        mobTabs.appendChild(mBtn);
      }
      sheet.appendChild(mobTabs);
    }

    // 3 kolone nivoa
    const cols = h('div', 'levels-columns');
    for (const lvl of LEVELS) {
      const items = levelMatches[lvl.id];
      if (hasActiveFilter && items.length === 0) {
        continue;
      }

      const hideOnMobile = !hasActiveFilter && state.mobileLevelTab !== lvl.id;
      const col = h('section', 'level-column', {
        'data-level': lvl.id,
        'data-mobile-hidden': String(hideOnMobile)
      });

      const colHead = h('div', 'level-column-head');
      const headLeft = h('div', 'level-head-left');
      headLeft.appendChild(createLevelStepsIcon(lvl.steps, 'level-steps-svg'));
      const colName = h('h4', 'level-col-name');
      colName.textContent = t(lvl.shortName, script);
      headLeft.appendChild(colName);

      const codeSpan = h('span', 'level-col-code');
      codeSpan.textContent = domain.levels[lvl.id].code;
      colHead.append(headLeft, codeSpan);

      const list = h('ul', 'topics-list');
      for (const { topic, idx } of items) {
        list.appendChild(buildTopicCard(topic, idx, state));
      }

      col.append(colHead, list, buildLevelColumnFooter(domain.levels[lvl.id].tip, script, domain.id, lvl.id));
      cols.appendChild(col);
    }

    sheet.appendChild(cols);
    stack.appendChild(sheet);
  }

  if (totalShown === 0) {
    stage.appendChild(buildEmptyState(script));
  } else {
    stage.appendChild(stack);
  }

  return totalShown;
}

function renderByLevels(stage, state, stats) {
  const script = state.script;
  const activeLevelObj = LEVELS.find((l) => l.id === state.activeLevel) || LEVELS[0];
  const hasActiveFilter = state.statusFilter !== 'all' || state.searchQuery.trim().length > 0;

  // 3 nivo-taba na vrhu
  const picker = h('div', 'level-picker-grid', {
    role: 'group',
    'aria-label': t(UI_STRINGS.explorer.levelSelectLabel, script)
  });

  for (const lvl of LEVELS) {
    const lStat = stats.byLevel[lvl.id];
    const isPressed = state.activeLevel === lvl.id;
    const btn = h('button', 'level-picker-btn', {
      type: 'button',
      'data-level': lvl.id,
      'data-select-level': lvl.id,
      'aria-pressed': String(isPressed)
    });

    const top = h('span', 'level-picker-top');
    top.appendChild(createLevelStepsIcon(lvl.steps, 'level-steps-svg'));
    const code = h('span', 'level-picker-code');
    code.textContent = lvl.code;
    top.appendChild(code);

    const name = h('span', 'level-picker-name');
    name.textContent = t(lvl.name, script);

    const meta = h('span', 'level-picker-meta');
    const examCnt = h('span');
    examCnt.textContent = `${t(lvl.examCount, script)} (${lvl.examShare})`;
    const masteredCnt = h('span');
    masteredCnt.textContent = `${lStat.mastered}/${lStat.total}`;
    meta.append(examCnt, masteredCnt);

    btn.append(top, name, meta);
    picker.appendChild(btn);
  }
  stage.appendChild(picker);

  // Metodički opis izabranog nivoa
  const activeStat = stats.byLevel[activeLevelObj.id];
  const banner = h('div', 'level-banner', { 'data-level': activeLevelObj.id });
  const bannerCopy = h('div', 'level-banner-copy');
  const bTitle = h('h3', 'level-banner-title');
  bTitle.append(
    createLevelStepsIcon(activeLevelObj.steps, 'level-steps-svg'),
    document.createTextNode(`${t(activeLevelObj.name, script)} (${activeLevelObj.code}) · ${t(activeLevelObj.examCount, script)}`)
  );
  const bText = h('p', 'level-banner-text');
  bText.textContent = t(activeLevelObj.methodicDescription, script);
  bannerCopy.append(bTitle, bText);

  const bStat = h('div', 'level-banner-stat');
  bStat.textContent = `${activeStat.mastered}/${activeStat.total} ${t(UI_STRINGS.progressCounterSuffix, script)} (${activeStat.percent}%)`;
  banner.append(bannerCopy, bStat);
  stage.appendChild(banner);

  // Ispitni-list kartica iznad oblasti kada je izabrani nivo spreman i konfigurisan za pun test
  if (UI_STRINGS.exam.byLevel?.[activeLevelObj.id] && isFullLevelExamReady(activeLevelObj.id)) {
    const examBanner = buildLevelExamBanner(state, activeLevelObj.id);
    if (examBanner) {
      stage.appendChild(examBanner);
    }
  }

  // 5 grupa po bojama oblasti za izabrani nivo
  const grid = h('div', 'level-domains-grid');
  let totalShown = 0;

  for (const domain of DOMAINS) {
    const levelData = domain.levels[activeLevelObj.id];
    const matched = levelData.topics
      .map((topic, idx) => ({ topic, idx: idx + 1 }))
      .filter(({ topic }) => topicMatchesFilters(topic, domain, activeLevelObj, state));

    if (hasActiveFilter && matched.length === 0) {
      continue;
    }

    totalShown += matched.length;

    const card = h('article', 'level-domain-card', {
      'data-domain-color': domain.colorKey,
      'data-level': activeLevelObj.id
    });

    const head = h('div', 'level-domain-head');
    head.appendChild(createDomainIllustration(domain.icon, 'domain-svg'));

    const headCopy = h('div', 'level-domain-head-copy');
    const codeLine = h('p', 'level-domain-code');
    codeLine.textContent = `${domain.number} · ${levelData.code}`;
    const dTitle = h('h4', 'level-domain-title');
    dTitle.textContent = t(domain.title, script);
    headCopy.append(codeLine, dTitle);
    head.appendChild(headCopy);

    const list = h('ul', 'topics-list');
    for (const { topic, idx } of matched) {
      list.appendChild(buildTopicCard(topic, idx, state));
    }

    card.append(head, list, buildLevelColumnFooter(levelData.tip, script, domain.id, activeLevelObj.id));
    grid.appendChild(card);
  }

  if (totalShown === 0) {
    stage.appendChild(buildEmptyState(script));
  } else {
    stage.appendChild(grid);
  }

  return totalShown;
}

/**
 * Renderuje sekciju „Gde su zadaci?“ (Faza 1 → Faza 2 → Faza 3).
 */
export function renderRoadmapSection(state) {
  const script = state.script;
  const container = document.getElementById('roadmap-container');
  container.replaceChildren();

  const eyebrow = h('p', 'section-eyebrow');
  eyebrow.textContent = t(UI_STRINGS.roadmap.eyebrow, script);

  const heading = h('h2', 'section-heading', { id: 'roadmap-heading' });
  heading.textContent = t(UI_STRINGS.roadmap.title, script);

  const intro = h('p', 'roadmap-intro');
  intro.textContent = t(UI_STRINGS.roadmap.intro, script);

  const readyExamLevels = ['final', 'mini', 'basic', 'intermediate', 'advanced'].filter((lvl) =>
    isFullLevelExamReady(lvl)
  );

  const grid = h('div', 'roadmap-grid');
  for (const phase of UI_STRINGS.roadmap.phases) {
    const card = h('article', `phase-card phase-card--${phase.state}`);
    const top = h('div', 'phase-card-top');
    const code = h('span', 'phase-code');
    code.textContent = t(phase.code, script);
    const badge = h('span', 'phase-badge');
    badge.textContent = t(phase.badge, script);
    top.append(code, badge);

    const title = h('h3', 'phase-title');
    title.textContent = t(phase.title, script);
    const text = h('p', 'phase-text');
    text.textContent = t(phase.text, script);

    card.append(top, title, text);

    if (phase.code === 'FAZA 3' && readyExamLevels.length > 0) {
      const footer = h('div', 'phase-card-footer');

      for (const lvlId of readyExamLevels) {
        const lvlStats = getExamStats(state, lvlId);
        if (lvlStats.attempts > 0) {
          const isPassed = lvlStats.bestCorrect >= Math.ceil((lvlStats.bestTotal || 20) * 0.8);
          const stamp = h(
            'span',
            `phase-exam-stamp${isPassed ? ' phase-exam-stamp--passed' : ''}`
          );
          const lvlTag =
            lvlId === 'final'
              ? t('MATURA', script)
              : lvlId === 'mini'
                ? t('MINI', script)
                : lvlId === 'advanced'
                  ? t('MA.3', script)
                  : lvlId === 'intermediate'
                    ? t('MA.2', script)
                    : t('MA.1', script);
          const prefix = isPassed
            ? UI_STRINGS.exam.roadmapPassedPrefix
            : UI_STRINGS.exam.roadmapBestPrefix;
          stamp.textContent = `${lvlTag} · ${t(prefix, script)} ${lvlStats.bestCorrect} / ${lvlStats.bestTotal}${isPassed ? ' ✓' : ''}`;
          footer.appendChild(stamp);
        }
      }

      const actionsWrap = h('div', 'phase-exam-actions');
      for (const lvlId of readyExamLevels) {
        const copy = UI_STRINGS.exam.byLevel?.[lvlId] || UI_STRINGS.exam;
        const btnAttrs = {
          type: 'button',
          'data-open-exam': lvlId
        };
        if (lvlId === 'basic') btnAttrs['data-open-basic-exam'] = 'true';
        if (lvlId === 'intermediate') btnAttrs['data-open-intermediate-exam'] = 'true';
        if (lvlId === 'advanced') btnAttrs['data-open-advanced-exam'] = 'true';
        if (lvlId === 'final') btnAttrs['data-open-final-exam'] = 'true';
        if (lvlId === 'mini') btnAttrs['data-open-mini-exam'] = 'true';
        const examBtn = h(
          'button',
          `btn ${lvlId === 'final' ? 'btn-primary' : 'btn-secondary'} phase-exam-btn`,
          btnAttrs
        );
        examBtn.append(
          createUiIcon('play', 'ui-svg'),
          document.createTextNode(t(copy.roadmapCta || UI_STRINGS.exam.roadmapCta, script))
        );
        actionsWrap.appendChild(examBtn);
      }
      footer.appendChild(actionsWrap);

      card.appendChild(footer);
    }

    grid.appendChild(card);
  }

  container.append(eyebrow, heading, intro, grid);
}

/**
 * Renderuje sekciju „Podsetnik za dan ispita“.
 */
export function renderReminderSection(state) {
  const script = state.script;
  const container = document.getElementById('reminder-container');
  container.replaceChildren();

  const eyebrow = h('p', 'section-eyebrow');
  eyebrow.textContent = t(UI_STRINGS.reminder.eyebrow, script);

  const heading = h('h2', 'section-heading', { id: 'reminder-heading' });
  heading.textContent = t(UI_STRINGS.reminder.title, script);

  const grid = h('div', 'reminder-grid');

  // 1. Struktura testa
  const card1 = h('article', 'reminder-card');
  const head1 = h('div', 'reminder-card-head');
  head1.appendChild(createUiIcon('clock', 'ui-svg'));
  const t1 = h('h3', 'reminder-card-title');
  t1.textContent = t(UI_STRINGS.reminder.structureTitle, script);
  head1.appendChild(t1);

  const list1 = h('ul', 'reminder-list');
  for (const item of UI_STRINGS.reminder.structureItems) {
    const li = h('li');
    li.textContent = t(item, script);
    list1.appendChild(li);
  }
  card1.append(head1, list1);

  // 2. Raspodela po nivoima
  const card2 = h('article', 'reminder-card');
  const head2 = h('div', 'reminder-card-head');
  head2.appendChild(createUiIcon('layers', 'ui-svg'));
  const t2 = h('h3', 'reminder-card-title');
  t2.textContent = t(UI_STRINGS.reminder.levelsTitle, script);
  head2.appendChild(t2);

  const rows2 = h('div', 'reminder-level-rows');
  for (const lvl of LEVELS) {
    const row = h('div', 'reminder-level-row', { 'data-level': lvl.id });
    const left = h('span', 'reminder-level-left');
    left.append(
      createLevelStepsIcon(lvl.steps, 'level-steps-svg'),
      document.createTextNode(`${t(lvl.name, script)} (${lvl.code})`)
    );
    const right = h('span', 'reminder-level-right');
    right.textContent = `${t(lvl.examCount, script)} · ${lvl.examShare}`;
    row.append(left, right);
    rows2.appendChild(row);
  }
  card2.append(head2, rows2);

  // 3. Pribor
  const card3 = h('article', 'reminder-card');
  const head3 = h('div', 'reminder-card-head');
  head3.appendChild(createUiIcon('compass', 'ui-svg'));
  const t3 = h('h3', 'reminder-card-title');
  t3.textContent = t(UI_STRINGS.reminder.toolsTitle, script);
  head3.appendChild(t3);

  const list3 = h('ul', 'reminder-list');
  for (const tool of EXAM_INFO.allowedTools) {
    const li = h('li');
    li.textContent = t(tool, script);
    list3.appendChild(li);
  }
  const warn = h('p', 'reminder-warning');
  warn.textContent = t(EXAM_INFO.forbiddenTools, script);
  card3.append(head3, list3, warn);

  // 4. Taktika
  const card4 = h('article', 'reminder-card');
  const head4 = h('div', 'reminder-card-head');
  head4.appendChild(createUiIcon('pencil', 'ui-svg'));
  const t4 = h('h3', 'reminder-card-title');
  t4.textContent = t(UI_STRINGS.reminder.tacticsTitle, script);
  head4.appendChild(t4);

  const list4 = h('ul', 'reminder-list');
  for (const tip of EXAM_INFO.examTips) {
    const li = h('li');
    li.textContent = t(tip, script);
    list4.appendChild(li);
  }
  card4.append(head4, list4);

  grid.append(card1, card2, card3, card4);
  container.append(eyebrow, heading, grid);
}

/**
 * Renderuje akcionu traku (Štampa ček-liste + dvokorak Reset napretka) i Footer.
 */
export function renderUtilityAndFooter(state, resetConfirmOpen) {
  const script = state.script;

  const util = document.getElementById('utility-bar-container');
  util.replaceChildren();

  const actionsWrap = h('div', 'utility-actions');

  const printBtn = h('button', 'btn btn-secondary', {
    type: 'button',
    'data-action-print': 'true'
  });
  printBtn.append(
    createUiIcon('print', 'ui-svg'),
    document.createTextNode(t(UI_STRINGS.actions.printBtn, script))
  );
  actionsWrap.appendChild(printBtn);

  if (!resetConfirmOpen) {
    const resetBtn = h('button', 'btn btn-secondary', {
      type: 'button',
      'data-action-reset-ask': 'true'
    });
    resetBtn.append(
      createUiIcon('reset', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.actions.resetBtn, script))
    );
    actionsWrap.appendChild(resetBtn);
  } else {
    const confirmBox = h('div', 'reset-confirm-box', { role: 'alertdialog', 'aria-live': 'polite' });
    const txt = h('span', 'reset-confirm-text');
    txt.textContent = t(UI_STRINGS.actions.resetConfirmText, script);

    const yesBtn = h('button', 'btn btn-danger btn-inline-sm', {
      type: 'button',
      'data-action-reset-confirm': 'true'
    });
    yesBtn.textContent = t(UI_STRINGS.actions.resetConfirmYes, script);

    const cancelBtn = h('button', 'btn btn-secondary btn-inline-sm', {
      type: 'button',
      'data-action-reset-cancel': 'true'
    });
    cancelBtn.textContent = t(UI_STRINGS.actions.resetConfirmCancel, script);

    confirmBox.append(txt, yesBtn, cancelBtn);
    actionsWrap.appendChild(confirmBox);
  }

  const noteRight = h('p', 'hand-note');
  noteRight.textContent = t('Korak po korak — do sigurnog rezultata.', script);

  util.append(actionsWrap, noteRight);

  // Footer
  const footer = document.getElementById('footer-container');
  footer.replaceChildren();

  const copy = h('div', 'footer-copy');
  const p1 = h('p');
  p1.textContent = t(UI_STRINGS.footer.note, script);
  const p2 = h('p');
  p2.textContent = t(UI_STRINGS.footer.madeFor, script);
  copy.append(p1, p2);

  const link = h('a', 'footer-portal-link', { href: 'https://milosprofessor.github.io/' });
  link.textContent = `${t(UI_STRINGS.footer.portalCta, script)} →`;

  footer.append(copy, link);
}

/**
 * Renderuje čistu listu svih 5 oblasti × 3 nivoa × 5 tema za @media print.
 */
export function renderPrintSheet(state, stats) {
  const script = state.script;
  const sheet = document.getElementById('print-sheet');
  sheet.replaceChildren();

  const header = h('div', 'print-header');
  const title = h('p', 'print-title');
  title.textContent = t(UI_STRINGS.print.title, script);
  const meta = h('p', 'print-meta');
  meta.textContent = `${t(UI_STRINGS.print.subtitle, script)} · ${stats.overall.mastered}/${stats.overall.total} ${t(UI_STRINGS.progressCounterSuffix, script)} · ${t(UI_STRINGS.print.legend, script)}`;
  header.append(title, meta);
  sheet.appendChild(header);

  const boxSymbol = {
    todo: '[ ]',
    practicing: '[~]',
    mastered: '[✓]'
  };

  for (const domain of DOMAINS) {
    const dSec = h('section', 'print-domain');
    const dTitle = h('h2', 'print-domain-title');
    dTitle.textContent = `${domain.number}. ${t(domain.title, script)} (${domain.codePattern})`;
    dSec.appendChild(dTitle);

    for (const lvl of LEVELS) {
      const lSec = h('div', 'print-level');
      const lTitle = h('h3', 'print-level-title');
      lTitle.textContent = `${t(lvl.name, script)} (${domain.levels[lvl.id].code})`;
      lSec.appendChild(lTitle);

      const ul = h('ul', 'print-topic-list');
      for (const topic of domain.levels[lvl.id].topics) {
        const st = getTopicStatus(state, topic.id);
        const li = h('li', 'print-topic-item');
        const box = h('span', 'print-box');
        box.textContent = boxSymbol[st] || '[ ]';

        const textWrap = h('span');
        renderRichText(textWrap, `${topic.title} `, script);
        const gradeSpan = h('span', 'print-grade');
        gradeSpan.textContent = `(${t(topic.grade, script)})`;
        textWrap.appendChild(gradeSpan);

        li.append(box, textWrap);
        ul.appendChild(li);
      }

      lSec.appendChild(ul);
      dSec.appendChild(lSec);
    }

    sheet.appendChild(dSec);
  }
}
