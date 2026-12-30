/**
 * Kalendar vežbanja („Dnevnik vežbanja“) za MalaMatura.
 * Interaktivni mesečni kalendar (Pon–Ned), 7-dnevni SVG grafikon ritma,
 * detaljan dnevni pregled po oblastima, izbor dnevnog cilja i 6 školskih pečata.
 * Isključivo bezbedne DOM/SVG operacije (createElement, createElementNS, textContent).
 * Nula innerHTML / outerHTML / insertAdjacentHTML.
 */

import { DOMAINS } from '../../data/curriculum.js';
import { UI_STRINGS } from '../../data/ui-strings.js';
import { t } from './transliterate.js';
import { createUiIcon } from './icons.js';
import {
  DAILY_GOAL_OPTIONS,
  getLocalDateKey,
  parseDateKey,
  getDayActivity,
  isDayActive,
  computeActivitySummary,
  formatDurationShort
} from './state.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const BADGE_ICONS = {
  'first-task': 'pencil',
  'goal-day': 'star',
  'streak-3': 'flame',
  'streak-7': 'trophy',
  'tasks-100': 'check',
  'first-exam': 'compass'
};

const BADGE_ACCENTS = {
  'first-task': 'd1',
  'goal-day': 'd4',
  'streak-3': 'd2',
  'streak-7': 'd3',
  'tasks-100': 'd5',
  'first-exam': 'd1'
};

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

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  if (text !== null) {
    node.textContent = String(text);
  }
  return node;
}

function getFocusableElements(container) {
  if (!container) return [];
  const selector = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll(selector)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

function formatDayShortMinutes(seconds, script = 'latn') {
  if (!seconds || seconds < 60) return '';
  const mins = Math.floor(seconds / 60);
  if (mins >= 60) {
    const hVal = Math.floor(mins / 60);
    return script === 'cyrl' ? `${hVal}ч` : `${hVal}h`;
  }
  return script === 'cyrl' ? `${mins}м` : `${mins}m`;
}

function formatFullDateLabel(dateKey, script) {
  const dt = parseDateKey(dateKey);
  if (!dt) return dateKey;
  const monthName = UI_STRINGS.calendar.months[dt.getMonth()] || '';
  return t(`${dt.getDate()}. ${monthName.toLowerCase()} ${dt.getFullYear()}.`, script);
}

function getHeatLevel(entry, dailyGoal) {
  if (!isDayActive(entry)) return 0;
  if (entry.tasks >= dailyGoal) return 3;
  if (entry.tasks >= Math.max(1, Math.ceil(dailyGoal / 2))) return 2;
  return 1;
}

function formatSerbianCount(count, one, few, many, script) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const mod100 = n % 100;
  const mod10 = n % 10;
  let form = many;
  if (mod10 === 1 && mod100 !== 11) {
    form = one;
  } else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    form = few;
  }
  return t(`${n} ${form}`, script);
}

function formatSerbianDays(count, script) {
  return formatSerbianCount(count, 'dan', 'dana', 'dana', script);
}

/**
 * Gradi čitak inline SVG stubičasti grafik za poslednjih 7 dana sa linijom dnevnog cilja.
 */
export function buildWeeklyActivityChartSvg(summary, script = 'latn') {
  const width = 460;
  const height = 184;
  const padLeft = 32;
  const padRight = 18;
  const padTop = 46;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const days = summary.last7Days || [];
  const goal = summary.dailyGoal || 10;
  const maxVal = Math.max(goal, ...days.map((d) => d.tasks), 5);
  const yMax = Math.ceil(maxVal / 5) * 5;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'calendar-week-svg',
    role: 'img',
    'aria-label': t(UI_STRINGS.calendar.weekChartTitle, script)
  });

  // Pozadinski papirni okvir
  svg.appendChild(
    svgEl('rect', {
      x: 1,
      y: 1,
      width: width - 2,
      height: height - 2,
      rx: 10,
      fill: '#FFFDF8',
      stroke: '#DDD4C3',
      'stroke-width': 1.5
    })
  );

  // Horizontalne mrežne linije (0, pola, max)
  const ticks = [0, Math.round(yMax / 2), yMax];
  for (const val of ticks) {
    const y = padTop + plotH - (val / yMax) * plotH;
    svg.appendChild(
      svgEl('line', {
        x1: padLeft,
        y1: y.toFixed(1),
        x2: width - padRight,
        y2: y.toFixed(1),
        stroke: val === 0 ? '#182026' : '#E5DEC9',
        'stroke-width': val === 0 ? 1.6 : 1
      })
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: padLeft - 6,
          y: y.toFixed(1),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
          fill: '#5E6873',
          'font-family': "'IBM Plex Mono', monospace",
          'font-size': 10,
          'font-weight': 600
        },
        String(val)
      )
    );
  }

  // Isprekidana linija dnevnog cilja
  const goalY = padTop + plotH - (goal / yMax) * plotH;
  svg.appendChild(
    svgEl('line', {
      x1: padLeft,
      y1: goalY.toFixed(1),
      x2: width - padRight,
      y2: goalY.toFixed(1),
      stroke: '#D98218',
      'stroke-width': 1.6,
      'stroke-dasharray': '5 4'
    })
  );

  // Legenda dnevnog cilja u namenskom gornjem pojasu (iznad svih stubića, 0 preklapanja)
  const goalLabelText = `${t(UI_STRINGS.calendar.weekGoalLineLabel, script)}: ${goal}`;
  const legendPillW = Math.max(114, goalLabelText.length * 6.5 + 32);
  const legendPillX = width - padRight - legendPillW;
  svg.appendChild(
    svgEl('rect', {
      x: legendPillX.toFixed(1),
      y: 7,
      width: legendPillW.toFixed(1),
      height: 18,
      rx: 9,
      fill: '#FFF6E6',
      stroke: '#E8C690',
      'stroke-width': 1
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: (legendPillX + 8).toFixed(1),
      y1: 16,
      x2: (legendPillX + 22).toFixed(1),
      y2: 16,
      stroke: '#D98218',
      'stroke-width': 1.8,
      'stroke-dasharray': '4 2.5'
    })
  );
  svg.appendChild(
    svgEl(
      'text',
      {
        x: (width - padRight - 8).toFixed(1),
        y: 16,
        'text-anchor': 'end',
        'dominant-baseline': 'central',
        fill: '#8A4E08',
        'font-family': "'IBM Plex Mono', monospace",
        'font-size': 10,
        'font-weight': 700
      },
      goalLabelText
    )
  );

  // Stubići za 7 dana
  const slotW = plotW / Math.max(1, days.length);
  const barW = Math.min(34, slotW * 0.56);

  days.forEach((d, idx) => {
    const cx = padLeft + slotW * idx + slotW / 2;
    const x = cx - barW / 2;
    const hVal = d.tasks > 0 ? Math.max(6, (d.tasks / yMax) * plotH) : 3;
    const y = padTop + plotH - hVal;
    const isToday = d.dateKey === summary.todayKey;

    const fill = d.goalMet
      ? '#1A7557'
      : d.tasks > 0
        ? '#1D56B8'
        : '#E5DEC9';

    svg.appendChild(
      svgEl('rect', {
        x: x.toFixed(1),
        y: y.toFixed(1),
        width: barW.toFixed(1),
        height: hVal.toFixed(1),
        rx: 4,
        fill,
        stroke: d.tasks > 0 ? '#182026' : 'none',
        'stroke-width': d.tasks > 0 ? 1.5 : 0
      })
    );

    if (d.tasks > 0) {
      svg.appendChild(
        svgEl(
          'text',
          {
            x: cx.toFixed(1),
            y: Math.max(14, y - 7).toFixed(1),
            'text-anchor': 'middle',
            fill: '#182026',
            'font-family': "'IBM Plex Mono', monospace",
            'font-size': 10.5,
            'font-weight': 700
          },
          String(d.tasks)
        )
      );
    }

    // Skraćeni dan u nedelji (Pon..Ned)
    const dowIdx = d.date ? (d.date.getDay() + 6) % 7 : idx % 7;
    const dowLabel = t(UI_STRINGS.calendar.weekdaysShort[dowIdx] || '', script);
    svg.appendChild(
      svgEl(
        'text',
        {
          x: cx.toFixed(1),
          y: (height - 13).toFixed(1),
          'text-anchor': 'middle',
          fill: isToday ? '#182026' : '#5E6873',
          'font-family': "'IBM Plex Mono', monospace",
          'font-size': 10.5,
          'font-weight': isToday ? 800 : 600
        },
        dowLabel
      )
    );
  });

  return svg;
}

/**
 * Kreira kontroler za modal „Kalendar vežbanja“.
 */
export function createCalendarController(callbacks) {
  const { getState, onScriptChange, onSetDailyGoal, onStartPractice, onAnnounce } = callbacks;

  let open = false;
  let triggerEl = null;
  let keydownBound = false;

  const nowInit = new Date();
  let viewYear = nowInit.getFullYear();
  let viewMonth = nowInit.getMonth(); // 0..11
  let selectedDateKey = getLocalDateKey(nowInit);

  const domainMap = new Map(DOMAINS.map((d) => [d.id, d]));

  function getRoot() {
    return document.getElementById('calendar-modal-root');
  }

  function isOpen() {
    return open;
  }

  function openCalendar(sourceEl = null) {
    const today = new Date();
    viewYear = today.getFullYear();
    viewMonth = today.getMonth();
    selectedDateKey = getLocalDateKey(today);
    triggerEl = sourceEl || document.activeElement;
    open = true;

    document.documentElement.classList.add('calendar-modal-open');
    document.body.classList.add('calendar-modal-open');

    if (!keydownBound) {
      document.addEventListener('keydown', handleKeydown);
      keydownBound = true;
    }

    render({ focusTarget: 'close-btn' });
    if (typeof onAnnounce === 'function') {
      onAnnounce(t(UI_STRINGS.calendar.dialogTitle, getState().script));
    }
  }

  function close() {
    if (!open) return;
    open = false;

    const root = getRoot();
    if (root) root.replaceChildren();

    document.documentElement.classList.remove('calendar-modal-open');
    document.body.classList.remove('calendar-modal-open');

    if (keydownBound) {
      document.removeEventListener('keydown', handleKeydown);
      keydownBound = false;
    }

    const toFocus = triggerEl && triggerEl.isConnected ? triggerEl : document.getElementById('btn-open-calendar');
    triggerEl = null;
    if (toFocus && typeof toFocus.focus === 'function') {
      toFocus.focus({ preventScroll: true });
    }
  }

  function handleKeydown(event) {
    if (!open) return;
    const dialog = getRoot()?.querySelector('.calendar-sheet');
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    if (event.key === 'Tab' && dialog) {
      const focusables = getFocusableElements(dialog);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    }
  }

  function shiftMonth(delta) {
    const dt = new Date(viewYear, viewMonth + delta, 1, 12, 0, 0);
    viewYear = dt.getFullYear();
    viewMonth = dt.getMonth();
    const todayKey = getLocalDateKey();
    const todayDt = parseDateKey(todayKey);
    if (todayDt && todayDt.getFullYear() === viewYear && todayDt.getMonth() === viewMonth) {
      selectedDateKey = todayKey;
    } else {
      selectedDateKey = getLocalDateKey(dt);
    }
    render({ focusTarget: delta < 0 ? 'prev-month' : 'next-month' });
  }

  function jumpToToday() {
    const today = new Date();
    viewYear = today.getFullYear();
    viewMonth = today.getMonth();
    selectedDateKey = getLocalDateKey(today);
    render({ focusTarget: `day-${selectedDateKey}` });
  }

  function render({ focusTarget = null } = {}) {
    const root = getRoot();
    if (!root) return;
    if (!open) {
      root.replaceChildren();
      return;
    }

    const prevBackdrop = root.querySelector('.calendar-backdrop');
    const prevScrollTop = prevBackdrop ? prevBackdrop.scrollTop : 0;

    const state = getState();
    const script = state.script;
    const copy = UI_STRINGS.calendar;
    const summary = computeActivitySummary(state);

    root.replaceChildren();

    const backdrop = h('div', 'practice-backdrop calendar-backdrop');
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });

    const dialog = h('section', 'practice-sheet calendar-sheet', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'calendar-dialog-title',
      tabindex: '-1'
    });

    // 1. Zaglavlje
    const header = h('header', 'practice-header calendar-header');
    const topRow = h('div', 'practice-header-top');

    const meta = h('div', 'practice-header-meta');
    const badge = h('span', 'practice-code-badge calendar-code-badge');
    badge.append(
      createUiIcon('calendar', 'ui-svg'),
      document.createTextNode(t(copy.eyebrow, script))
    );
    const title = h('h2', 'practice-title', { id: 'calendar-dialog-title' });
    title.textContent = t(copy.dialogTitle, script);
    meta.append(badge, title);

    const controls = h('div', 'practice-header-controls');
    const scriptGroup = h('div', 'script-switch practice-script-switch', {
      role: 'group',
      'aria-label': t(UI_STRINGS.scriptSwitchLabel, script)
    });
    const latBtn = h('button', 'script-btn', {
      type: 'button',
      'data-calendar-script': 'latn',
      'aria-pressed': String(script === 'latn'),
      lang: 'sr-Latn'
    });
    latBtn.textContent = 'Lat';
    latBtn.addEventListener('click', () => {
      if (getState().script !== 'latn') onScriptChange('latn');
    });
    const cyrBtn = h('button', 'script-btn', {
      type: 'button',
      'data-calendar-script': 'cyrl',
      'aria-pressed': String(script === 'cyrl'),
      lang: 'sr-Cyrl'
    });
    cyrBtn.textContent = 'Ћир';
    cyrBtn.addEventListener('click', () => {
      if (getState().script !== 'cyrl') onScriptChange('cyrl');
    });
    scriptGroup.append(latBtn, cyrBtn);

    const closeBtn = h('button', 'practice-close-btn', {
      type: 'button',
      'data-calendar-close': 'true',
      'aria-label': t(copy.closeAria, script)
    });
    closeBtn.append(
      createUiIcon('close', 'ui-svg'),
      document.createTextNode(t(copy.closeBtn, script))
    );
    closeBtn.addEventListener('click', () => close());

    controls.append(scriptGroup, closeBtn);
    topRow.append(meta, controls);
    header.appendChild(topRow);

    // 2. Telo modala
    const body = h('div', 'practice-body calendar-body');

    // 2a. 4 glavne stat kartice
    const statsGrid = h('div', 'calendar-stats-grid');

    // Kartica 1: Danas (zadaci + progress bar cilja)
    const todayCard = h('div', `calendar-stat-card calendar-stat-card--today${summary.today.goalMet ? ' is-goal-met' : ''}`);
    const todayHead = h('div', 'calendar-stat-head');
    todayHead.append(createUiIcon('star', 'ui-svg'), document.createTextNode(t(copy.statTodayLabel, script)));
    const todayVal = h('div', 'calendar-stat-val');
    todayVal.textContent = `${summary.today.tasks} / ${summary.dailyGoal}`;
    const todayBarTrack = h('div', 'calendar-goal-track', { 'aria-hidden': 'true' });
    const todayBarFill = h('div', 'calendar-goal-fill');
    todayBarFill.style.width = `${summary.today.goalPercent}%`;
    todayBarTrack.appendChild(todayBarFill);
    const todaySub = h('div', 'calendar-stat-sub', { 'data-cal-today-time': 'true' });
    todaySub.textContent = formatDurationShort(summary.today.seconds, script);
    todayCard.append(todayHead, todayVal, todayBarTrack, todaySub);

    // Kartica 2: Serija dana
    const streakCard = h('div', 'calendar-stat-card calendar-stat-card--streak');
    const streakHead = h('div', 'calendar-stat-head');
    streakHead.append(createUiIcon('flame', 'ui-svg'), document.createTextNode(t(copy.statStreakLabel, script)));
    const streakVal = h('div', 'calendar-stat-val');
    streakVal.textContent = formatSerbianDays(summary.currentStreak, script);
    const streakSub = h('div', 'calendar-stat-sub');
    streakSub.textContent = `${t(copy.statBestStreakPrefix, script)} ${formatSerbianDays(summary.bestStreak, script)}`;
    streakCard.append(streakHead, streakVal, streakSub);

    // Kartica 3: Ukupno zadataka
    const tasksCard = h('div', 'calendar-stat-card calendar-stat-card--tasks');
    const tasksHead = h('div', 'calendar-stat-head');
    tasksHead.append(createUiIcon('check', 'ui-svg'), document.createTextNode(t(copy.statTotalTasksLabel, script)));
    const tasksVal = h('div', 'calendar-stat-val');
    tasksVal.textContent = String(summary.totalTasks);
    const tasksSub = h('div', 'calendar-stat-sub');
    tasksSub.textContent =
      summary.totalTasks > 0
        ? `${t(copy.statAccuracyPrefix, script)} ${summary.accuracyPercent}%`
        : t('Prvi zadatak te čeka!', script);
    tasksCard.append(tasksHead, tasksVal, tasksSub);

    // Kartica 4: Ukupno vreme učenja
    const timeCard = h('div', 'calendar-stat-card calendar-stat-card--time');
    const timeHead = h('div', 'calendar-stat-head');
    timeHead.append(createUiIcon('clock', 'ui-svg'), document.createTextNode(t(copy.statTotalTimeLabel, script)));
    const timeVal = h('div', 'calendar-stat-val', { 'data-cal-total-time': 'true' });
    timeVal.textContent = formatDurationShort(summary.totalSeconds, script);
    const timeSub = h('div', 'calendar-stat-sub');
    timeSub.textContent = formatSerbianCount(
      summary.activeDaysTotal,
      'aktivan dan',
      'aktivna dana',
      'aktivnih dana',
      script
    );
    timeCard.append(timeHead, timeVal, timeSub);

    statsGrid.append(todayCard, streakCard, tasksCard, timeCard);
    body.appendChild(statsGrid);

    // 2b. Izbor dnevnog cilja
    const goalBar = h('div', 'calendar-goal-bar');
    const goalLabel = h('span', 'calendar-goal-label');
    goalLabel.textContent = t(copy.goalHeading, script);
    const goalBtns = h('div', 'calendar-goal-btns', { role: 'group', 'aria-label': t(copy.goalHeading, script) });
    for (const gVal of DAILY_GOAL_OPTIONS) {
      const isSelected = summary.dailyGoal === gVal;
      const gBtn = h('button', `calendar-goal-btn${isSelected ? ' is-active' : ''}`, {
        type: 'button',
        'data-daily-goal': String(gVal),
        'aria-pressed': String(isSelected)
      });
      gBtn.textContent = t(copy.goalOptions[gVal], script);
      gBtn.addEventListener('click', () => {
        if (typeof onSetDailyGoal === 'function') {
          onSetDailyGoal(gVal);
          render({ focusTarget: `goal-${gVal}` });
        }
      });
      goalBtns.appendChild(gBtn);
    }
    goalBar.append(goalLabel, goalBtns);
    body.appendChild(goalBar);

    // 2c. Glavna 2-kolonska zona: Levo mesečni kalendar, Desno detalj izabranog dana
    const mainGrid = h('div', 'calendar-main-grid');

    // Mesečna mreža
    const monthPanel = h('div', 'calendar-month-panel');
    const monthNav = h('div', 'calendar-month-nav');

    const prevBtn = h('button', 'calendar-nav-btn', {
      type: 'button',
      'data-calendar-prev': 'true',
      'aria-label': t(copy.prevMonthAria, script)
    });
    prevBtn.appendChild(createUiIcon('chevron-left', 'ui-svg'));
    prevBtn.addEventListener('click', () => shiftMonth(-1));

    const monthTitle = h('h3', 'calendar-month-title');
    monthTitle.textContent = `${t(copy.months[viewMonth], script)} ${viewYear}.`;

    const navRight = h('div', 'calendar-month-nav-right');
    const todayDt = parseDateKey(summary.todayKey);
    const isViewingCurrentMonth =
      todayDt && todayDt.getFullYear() === viewYear && todayDt.getMonth() === viewMonth;

    if (!isViewingCurrentMonth) {
      const todayJumpBtn = h('button', 'calendar-today-btn', {
        type: 'button',
        'data-calendar-today': 'true'
      });
      todayJumpBtn.textContent = t(copy.todayBtn, script);
      todayJumpBtn.addEventListener('click', () => jumpToToday());
      navRight.appendChild(todayJumpBtn);
    }

    const nextBtn = h('button', 'calendar-nav-btn', {
      type: 'button',
      'data-calendar-next': 'true',
      'aria-label': t(copy.nextMonthAria, script)
    });
    nextBtn.appendChild(createUiIcon('chevron-right', 'ui-svg'));
    nextBtn.addEventListener('click', () => shiftMonth(1));
    navRight.appendChild(nextBtn);

    monthNav.append(prevBtn, monthTitle, navRight);
    monthPanel.appendChild(monthNav);

    // Dani u nedelji (Pon–Ned)
    const dowRow = h('div', 'calendar-dow-row', { 'aria-hidden': 'true' });
    for (const wd of copy.weekdaysShort) {
      const cell = h('span', 'calendar-dow-cell');
      cell.textContent = t(wd, script);
      dowRow.appendChild(cell);
    }
    monthPanel.appendChild(dowRow);

    // Polja dana u mesecu
    const daysGrid = h('div', 'calendar-days-grid', {
      role: 'grid',
      'aria-label': `${t(copy.months[viewMonth], script)} ${viewYear}`
    });

    const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0, 12, 0, 0).getDate();

    for (let b = 0; b < leadingBlanks; b += 1) {
      daysGrid.appendChild(h('span', 'calendar-day-blank', { 'aria-hidden': 'true' }));
    }

    let monthTasks = 0;
    let monthSeconds = 0;
    let monthActiveDays = 0;
    let monthGoalsMet = 0;

    for (let dNum = 1; dNum <= daysInMonth; dNum += 1) {
      const dt = new Date(viewYear, viewMonth, dNum, 12, 0, 0);
      const dKey = getLocalDateKey(dt);
      const entry = getDayActivity(state, dKey);
      const heat = getHeatLevel(entry, summary.dailyGoal);
      const isToday = dKey === summary.todayKey;
      const isSelected = dKey === selectedDateKey;
      const isFuture = dKey > summary.todayKey;

      if (isDayActive(entry)) {
        monthActiveDays += 1;
        monthTasks += entry.tasks;
        monthSeconds += entry.seconds;
        if (entry.tasks >= summary.dailyGoal) monthGoalsMet += 1;
      }

      const cls = ['calendar-day-btn', `calendar-heat-${heat}`];
      if (isToday) cls.push('is-today');
      if (isSelected) cls.push('is-selected');
      if (isFuture) cls.push('is-future');

      const ariaDesc =
        entry.tasks > 0 || entry.seconds >= 60
          ? `${formatFullDateLabel(dKey, script)}: ${formatSerbianCount(entry.tasks, 'zadatak', 'zadatka', 'zadataka', script)}, ${formatDurationShort(entry.seconds, script)}`
          : `${formatFullDateLabel(dKey, script)}: ${t(copy.legendNone, script)}`;

      const dayBtn = h('button', cls.join(' '), {
        type: 'button',
        'data-calendar-day': dKey,
        'aria-pressed': String(isSelected),
        'aria-label': ariaDesc
      });

      const numSpan = h('span', 'calendar-day-num');
      numSpan.textContent = String(dNum);
      dayBtn.appendChild(numSpan);

      if (heat === 3) {
        const starSlot = h('span', 'calendar-day-star', { 'aria-hidden': 'true' });
        starSlot.appendChild(createUiIcon('star', 'calendar-star-svg'));
        dayBtn.appendChild(starSlot);
      }

      if (entry.tasks > 0 || entry.seconds >= 60) {
        const miniMeta = h('span', 'calendar-day-meta', { 'aria-hidden': 'true' });
        const minsShort = formatDayShortMinutes(entry.seconds, script);
        miniMeta.textContent = entry.tasks > 0
          ? (minsShort ? `${entry.tasks}·${minsShort}` : `${entry.tasks}`)
          : minsShort;
        dayBtn.appendChild(miniMeta);
      }

      dayBtn.addEventListener('click', () => {
        selectedDateKey = dKey;
        render({ focusTarget: `day-${dKey}` });
      });

      daysGrid.appendChild(dayBtn);
    }

    monthPanel.appendChild(daysGrid);

    // Legenda + mesečni zbir
    const legendRow = h('div', 'calendar-legend-row');
    const legendItems = [
      { cls: 'calendar-heat-0', label: copy.legendNone },
      { cls: 'calendar-heat-1', label: copy.legendLight },
      { cls: 'calendar-heat-2', label: copy.legendGood },
      { cls: 'calendar-heat-3', label: copy.legendGoal, star: true }
    ];
    for (const item of legendItems) {
      const chip = h('span', 'calendar-legend-item');
      const sw = h('span', `calendar-legend-swatch ${item.cls}`, { 'aria-hidden': 'true' });
      if (item.star) sw.appendChild(createUiIcon('star', 'calendar-legend-star'));
      chip.append(sw, document.createTextNode(t(item.label, script)));
      legendRow.appendChild(chip);
    }
    monthPanel.appendChild(legendRow);

    const monthSummaryBar = h('p', 'calendar-month-summary');
    monthSummaryBar.textContent = `${t(copy.monthSummaryPrefix, script)} ${formatSerbianCount(
      monthTasks,
      'zadatak',
      'zadatka',
      'zadataka',
      script
    )} · ${formatDurationShort(monthSeconds, script)} · ${formatSerbianCount(
      monthActiveDays,
      'dan rada',
      'dana rada',
      'dana rada',
      script
    )} · ${formatSerbianCount(
      monthGoalsMet,
      'ispunjen cilj',
      'ispunjena cilja',
      'ispunjenih ciljeva',
      script
    )}`;
    monthPanel.appendChild(monthSummaryBar);

    // Desno: Detalj izabranog dana
    const detailPanel = h('aside', 'calendar-detail-panel', { 'aria-live': 'polite' });
    const selEntry = getDayActivity(state, selectedDateKey);
    const selActive = isDayActive(selEntry);
    const selIsToday = selectedDateKey === summary.todayKey;
    const selIsFuture = selectedDateKey > summary.todayKey;
    const selGoalMet = selEntry.tasks >= summary.dailyGoal;

    const detailHead = h('div', 'calendar-detail-head');
    const detailTitle = h('h3', 'calendar-detail-title');
    detailTitle.textContent = `${t(copy.dayDetailHeading, script)} ${formatFullDateLabel(selectedDateKey, script)}`;
    detailHead.appendChild(detailTitle);

    const detailBadges = h('div', 'calendar-detail-badges');
    if (selIsToday) {
      const tb = h('span', 'calendar-pill calendar-pill--today');
      tb.textContent = t(copy.dayTodayBadge, script);
      detailBadges.appendChild(tb);
    }
    if (selGoalMet) {
      const gb = h('span', 'calendar-pill calendar-pill--goal');
      gb.append(createUiIcon('star', 'ui-svg'), document.createTextNode(t(copy.dayGoalBadge, script)));
      detailBadges.appendChild(gb);
    }
    if (detailBadges.childNodes.length > 0) {
      detailHead.appendChild(detailBadges);
    }
    detailPanel.appendChild(detailHead);

    if (selActive) {
      const detailStats = h('div', 'calendar-detail-stats');
      const dayAcc = selEntry.tasks > 0 ? Math.round((selEntry.correct / selEntry.tasks) * 100) : 0;

      const makeMini = (lbl, val, extraAttrs = {}) => {
        const box = h('div', 'calendar-detail-mini');
        const l = h('span', 'calendar-detail-mini-lbl');
        l.textContent = t(lbl, script);
        const v = h('strong', 'calendar-detail-mini-val', extraAttrs);
        v.textContent = val;
        box.append(l, v);
        return box;
      };

      detailStats.append(
        makeMini(copy.dayTasksLabel, String(selEntry.tasks)),
        makeMini(copy.dayCorrectLabel, selEntry.tasks > 0 ? `${selEntry.correct}/${selEntry.tasks} (${dayAcc}%)` : '—'),
        makeMini(copy.dayTimeLabel, formatDurationShort(selEntry.seconds, script), {
          'data-cal-detail-time': selectedDateKey
        }),
        makeMini(copy.daySessionsLabel, `${selEntry.sessions} / ${selEntry.exams}`)
      );
      detailPanel.appendChild(detailStats);

      const domEntries = Object.entries(selEntry.domains || {})
        .filter(([, cnt]) => cnt > 0)
        .sort((a, b) => b[1] - a[1]);

      if (domEntries.length > 0) {
        const domWrap = h('div', 'calendar-detail-domains');
        const domTitle = h('h4', 'calendar-detail-subhead');
        domTitle.textContent = t(copy.dayDomainsTitle, script);
        domWrap.appendChild(domTitle);

        const maxDom = domEntries[0][1];
        for (const [domId, cnt] of domEntries) {
          const domObj = domainMap.get(domId);
          const row = h('div', 'calendar-dom-row', {
            'data-domain-color': domObj ? domObj.colorKey : 'd1'
          });
          const labelLine = h('div', 'calendar-dom-label-line');
          const nameSpan = h('span', 'calendar-dom-name');
          nameSpan.textContent = t(domObj ? domObj.shortTitle : domId, script);
          const cntSpan = h('span', 'calendar-dom-cnt');
          cntSpan.textContent = `${cnt} ${t('zad.', script)}`;
          labelLine.append(nameSpan, cntSpan);

          const track = h('div', 'calendar-dom-track');
          const fill = h('div', 'calendar-dom-fill');
          fill.style.width = `${Math.max(10, Math.round((cnt / maxDom) * 100))}%`;
          track.appendChild(fill);

          row.append(labelLine, track);
          domWrap.appendChild(row);
        }
        detailPanel.appendChild(domWrap);
      }
    } else {
      const emptyBox = h('div', 'calendar-detail-empty');
      const emptyText = h('p', 'calendar-detail-empty-text');
      emptyText.textContent = t(
        selIsToday ? copy.dayEmptyToday : selIsFuture ? copy.dayEmptyFuture : copy.dayEmptyPast,
        script
      );
      emptyBox.appendChild(emptyText);

      if (selIsToday && typeof onStartPractice === 'function') {
        const ctaBtn = h('button', 'btn btn-primary calendar-start-btn', { type: 'button' });
        ctaBtn.append(
          createUiIcon('play', 'ui-svg'),
          document.createTextNode(t(copy.startPracticeCta, script))
        );
        ctaBtn.addEventListener('click', () => {
          close();
          onStartPractice();
        });
        emptyBox.appendChild(ctaBtn);
      }
      detailPanel.appendChild(emptyBox);
    }

    mainGrid.append(monthPanel, detailPanel);
    body.appendChild(mainGrid);

    // 2d. 7-dnevni SVG grafikon ritma
    const weekSection = h('section', 'calendar-week-section');
    const weekHead = h('div', 'calendar-section-head');
    const weekTitle = h('h3', 'calendar-section-title');
    weekTitle.textContent = t(copy.weekChartTitle, script);
    const weekMeta = h('span', 'calendar-section-meta', { 'data-cal-week-meta': 'true' });
    weekMeta.textContent = `${formatSerbianCount(summary.weekTasks, 'zadatak', 'zadatka', 'zadataka', script)} · ${formatDurationShort(summary.weekSeconds, script)}`;
    weekHead.append(weekTitle, weekMeta);
    weekSection.append(weekHead, buildWeeklyActivityChartSvg(summary, script));
    body.appendChild(weekSection);

    // 2e. Polica sa 6 školskih pečata (bedževi)
    const badgesSection = h('section', 'calendar-badges-section');
    const badgesHead = h('div', 'calendar-section-head');
    const badgesTitle = h('h3', 'calendar-section-title');
    badgesTitle.textContent = t(copy.badgesTitle, script);
    const unlockedSet = new Set(summary.unlockedBadgeIds);
    const badgesCount = h('span', 'calendar-section-meta');
    badgesCount.textContent = `${unlockedSet.size}/${copy.badges.length} ${t(copy.badgesUnlockedCount, script)}`;
    badgesHead.append(badgesTitle, badgesCount);

    const badgesGrid = h('div', 'calendar-badges-grid');
    for (const bDef of copy.badges) {
      const unlocked = unlockedSet.has(bDef.id);
      const card = h('div', `calendar-badge-card${unlocked ? ' is-unlocked' : ' is-locked'}`, {
        'data-domain-color': BADGE_ACCENTS[bDef.id] || 'd1'
      });
      const iconWrap = h('span', 'calendar-badge-stamp', { 'aria-hidden': 'true' });
      iconWrap.appendChild(createUiIcon(BADGE_ICONS[bDef.id] || 'star', 'ui-svg'));

      const copyWrap = h('div', 'calendar-badge-copy');
      const bTitle = h('strong', 'calendar-badge-title');
      bTitle.textContent = t(bDef.title, script);
      const bDesc = h('span', 'calendar-badge-desc');
      bDesc.textContent = t(bDef.desc, script);
      copyWrap.append(bTitle, bDesc);

      card.append(iconWrap, copyWrap);
      badgesGrid.appendChild(card);
    }
    badgesSection.append(badgesHead, badgesGrid);
    body.appendChild(badgesSection);

    const footNote = h('p', 'calendar-privacy-note');
    footNote.textContent = t(copy.footerPrivacyNote, script);
    body.appendChild(footNote);

    dialog.append(header, body);
    backdrop.appendChild(dialog);
    root.appendChild(backdrop);

    if (prevScrollTop > 0) {
      backdrop.scrollTop = prevScrollTop;
    }

    if (focusTarget === 'close-btn') {
      closeBtn.focus({ preventScroll: true });
    } else if (focusTarget === 'prev-month') {
      prevBtn.focus({ preventScroll: true });
    } else if (focusTarget === 'next-month') {
      nextBtn.focus({ preventScroll: true });
    } else if (focusTarget && focusTarget.startsWith('day-')) {
      const targetDay = root.querySelector(`[data-calendar-day="${CSS.escape(focusTarget.slice(4))}"]`);
      if (targetDay) targetDay.focus({ preventScroll: true });
    } else if (focusTarget && focusTarget.startsWith('goal-')) {
      const targetGoal = root.querySelector(`[data-daily-goal="${CSS.escape(focusTarget.slice(5))}"]`);
      if (targetGoal) targetGoal.focus({ preventScroll: true });
    }
  }

  function syncScript() {
    if (!open) return;
    render();
  }

  function refreshIfOpen() {
    if (!open) return;
    render();
  }

  /**
   * Lagano ažuriranje aktivnog vremena u otvorenom kalendaru bez ponovnog
   * iscrtavanja DOM-a (čuva poziciju skrola i fokus tastature na svakih 15 s).
   */
  function refreshTimeOnly() {
    if (!open) return;
    const root = getRoot();
    if (!root) return;
    const state = getState();
    const script = state.script;
    const summary = computeActivitySummary(state);

    const todayEl = root.querySelector('[data-cal-today-time]');
    if (todayEl) todayEl.textContent = formatDurationShort(summary.today.seconds, script);

    const totalEl = root.querySelector('[data-cal-total-time]');
    if (totalEl) totalEl.textContent = formatDurationShort(summary.totalSeconds, script);

    const weekEl = root.querySelector('[data-cal-week-meta]');
    if (weekEl) {
      weekEl.textContent = `${formatSerbianCount(summary.weekTasks, 'zadatak', 'zadatka', 'zadataka', script)} · ${formatDurationShort(summary.weekSeconds, script)}`;
    }

    const detailEl = root.querySelector('[data-cal-detail-time]');
    if (detailEl && detailEl.getAttribute('data-cal-detail-time') === summary.todayKey) {
      detailEl.textContent = formatDurationShort(summary.today.seconds, script);
    }
  }

  return {
    openCalendar,
    close,
    isOpen,
    syncScript,
    refreshIfOpen,
    refreshTimeOnly
  };
}
