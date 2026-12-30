/**
 * Test za osnovni nivo (20 zadataka) — modalni ispitni radni list (Faza 3).
 * Isključivo bezbedne DOM operacije (createElement, textContent, replaceChildren).
 * Nula innerHTML / outerHTML / insertAdjacentHTML.
 */

import { DOMAINS } from '../../data/curriculum.js';
import { UI_STRINGS } from '../../data/ui-strings.js';
import { t } from './transliterate.js';
import { getExamStats } from './state.js';
import { createLevelStepsIcon, createUiIcon } from './icons.js';
import {
  generateFullLevelExam,
  gradeExam,
  checkTaskAnswer,
  formatScaledExamPoints,
  isFullLevelExamReady,
  normalizeExamSeed,
  generateFriendlyExamCode
} from './tasks/registry.js';
import {
  SI_AND_SYMBOL_UNITS,
  renderPracticeRichText,
  shouldAppendUnit,
  buildTaskVisualNode
} from './practice-ui.js';

const DEFAULT_EXAM_LEVEL_ID = 'basic';
const LOW_TIME_THRESHOLD_SECONDS = 10 * 60; // 10 min

const MC_LETTERS_LATN = ['A', 'B', 'V', 'G'];
const MC_LETTERS_CYRL = ['А', 'Б', 'В', 'Г'];

const DOMAIN_MAP = new Map(DOMAINS.map((d) => [d.id, d]));

function isMultiLevelExam(levelId) {
  return levelId === 'final' || levelId === 'mini';
}

function getExamCopy(levelId = DEFAULT_EXAM_LEVEL_ID) {
  return UI_STRINGS.exam.byLevel?.[levelId] || UI_STRINGS.exam.byLevel?.basic || UI_STRINGS.exam;
}

function getCountdownSeconds(levelId = DEFAULT_EXAM_LEVEL_ID) {
  const copy = getExamCopy(levelId);
  const fallbackMins =
    levelId === 'mini'
      ? 30
      : levelId === 'advanced' || levelId === 'final'
        ? 120
        : levelId === 'intermediate'
          ? 90
          : 60;
  const mins = Number(copy.countdownMinutes) || fallbackMins;
  return mins * 60;
}

function getLevelSteps(levelId = DEFAULT_EXAM_LEVEL_ID) {
  if (levelId === 'intermediate') return 2;
  if (levelId === 'advanced' || levelId === 'final' || levelId === 'mini') return 3;
  return 1;
}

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

function getDomainFromTask(task) {
  if (!task || typeof task.topicId !== 'string') return null;
  const domainId = task.topicId.split(':')[0];
  return DOMAIN_MAP.get(domainId) || null;
}

function getTaskLevelId(task) {
  if (!task || typeof task.topicId !== 'string') return '';
  const parts = task.topicId.split(':');
  return parts.length >= 2 ? parts[1] : '';
}

function buildTaskLevelBadge(levelId, script) {
  const labels = UI_STRINGS.exam.levelCompactLabels || {};
  const label = labels[levelId];
  if (!label) return null;
  const badge = h('span', 'exam-task-level-badge', { 'data-task-level': levelId });
  badge.append(
    createLevelStepsIcon(getLevelSteps(levelId), 'level-steps-svg'),
    document.createTextNode(t(label, script))
  );
  return badge;
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getFocusableElements(container) {
  if (!container) return [];
  const selector = [
    'button:not([disabled])',
    'input:not([disabled])',
    'a[href]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');
  return Array.from(container.querySelectorAll(selector)).filter((el) => {
    return el.offsetParent !== null || el === document.activeElement;
  });
}

function hasAnswerValue(raw) {
  return raw != null && String(raw).trim() !== '';
}

function hasInvalidNumFormat(task, rawValue) {
  if (!task || task.kind !== 'num') return false;
  const trimmed = rawValue == null ? '' : String(rawValue).trim();
  if (!trimmed) return false;
  if (/^[-−+]+$/.test(trimmed)) return true;
  const checked = checkTaskAnswer(task, trimmed);
  return Boolean(checked.invalidFormat);
}

function appendProtectedUnit(parent, unit, script) {
  if (!unit || typeof unit !== 'string') return;
  const rawUnit = unit.trim();
  if (!rawUnit) return;
  parent.appendChild(document.createTextNode(' '));
  const keepRaw = SI_AND_SYMBOL_UNITS.has(rawUnit);
  const unitSpan = h('span', 'exam-unit-inline', keepRaw ? { translate: 'no' } : {});
  unitSpan.textContent = keepRaw ? rawUnit : t(rawUnit, script);
  parent.appendChild(unitSpan);
}

/**
 * Kreira kontroler za modalne testove od 20 zadataka (osnovni i srednji nivo).
 */
export function createExamController(callbacks) {
  const {
    getState,
    onScriptChange,
    onRecordExam,
    onJumpToDomain,
    onAnnounce
  } = callbacks;

  let session = null;
  let triggerEl = null;
  let triggerSelector = null;
  let keydownBound = false;
  let timerIntervalId = null;
  let renderVersion = 0;

  function getRoot() {
    return document.getElementById('exam-modal-root');
  }

  function setBackgroundInert(hidden) {
    const regions = document.querySelectorAll('header.topbar, main#main-content, footer.site-footer');
    for (const region of regions) {
      if (hidden) {
        region.setAttribute('aria-hidden', 'true');
      } else {
        region.removeAttribute('aria-hidden');
      }
    }
  }

  function stopTimer() {
    if (timerIntervalId !== null) {
      window.clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
  }

  function getDisplayedSeconds() {
    if (!session) return 0;
    if (session.timerMode === 'countdown') {
      return Math.max(0, getCountdownSeconds(session.levelId) - session.elapsedSec);
    }
    return session.elapsedSec;
  }

  function isLowTime() {
    if (!session || session.timerMode !== 'countdown' || session.timeExpired) return false;
    const rem = getCountdownSeconds(session.levelId) - session.elapsedSec;
    return rem > 0 && rem < LOW_TIME_THRESHOLD_SECONDS;
  }

  function updateTimerDisplayInPlace() {
    const root = getRoot();
    if (!root || !session) return;
    const displayEl = root.querySelector('[data-exam-timer-display]');
    if (displayEl) {
      displayEl.textContent = formatClock(getDisplayedSeconds());
    }
    const pillEl = root.querySelector('[data-exam-timer-pill]');
    if (pillEl) {
      pillEl.classList.toggle('is-low-time', isLowTime());
      pillEl.classList.toggle('is-expired', session.timeExpired);
      pillEl.classList.toggle('is-paused', session.paused);
    }
  }

  function startTimer() {
    stopTimer();
    if (!session || session.phase !== 'active' || session.paused || session.timeExpired) return;

    timerIntervalId = window.setInterval(() => {
      if (!session || session.phase !== 'active' || session.paused || session.timeExpired) {
        stopTimer();
        return;
      }

      session.elapsedSec += 1;
      const limitSec = getCountdownSeconds(session.levelId);

      if (session.timerMode === 'countdown' && session.elapsedSec >= limitSec) {
        session.elapsedSec = limitSec;
        session.timeExpired = true;
        stopTimer();
        render({ preserveScroll: true });
        const levelCopy = getExamCopy(session.levelId);
        onAnnounce(t(levelCopy.timeUpNotice || UI_STRINGS.exam.timeUpNotice, getState().script));
        return;
      }

      updateTimerDisplayInPlace();
    }, 1000);
  }

  function isOpen() {
    return session !== null;
  }

  function countAnswered() {
    if (!session) return 0;
    let count = 0;
    for (let i = 0; i < session.tasks.length; i += 1) {
      if (hasAnswerValue(session.answers[i])) count += 1;
    }
    return count;
  }

  function getNavButtonAriaLabel(idx, script) {
    const answered = hasAnswerValue(session.answers[idx]);
    const flagged = session.flagged.has(idx);
    const parts = [
      `${t(UI_STRINGS.exam.navItemTaskWord, script)} ${idx + 1}`,
      t(answered ? UI_STRINGS.exam.navItemAnswered : UI_STRINGS.exam.navItemUnanswered, script)
    ];
    if (flagged) {
      parts.push(t(UI_STRINGS.exam.navItemFlagged, script));
    }
    return parts.join(' — ');
  }

  function syncNavStatusInPlace(idx) {
    const root = getRoot();
    if (!root || !session) return;
    const script = getState().script;

    const answeredCount = countAnswered();
    const answeredCounter = root.querySelector('[data-exam-answered-counter]');
    if (answeredCounter) {
      answeredCounter.textContent = `${t(UI_STRINGS.exam.answeredPrefix, script)} ${answeredCount} / ${session.tasks.length}`;
    }

    const flaggedCounter = root.querySelector('[data-exam-flagged-counter]');
    if (flaggedCounter) {
      const fCount = session.flagged.size;
      flaggedCounter.hidden = fCount === 0;
      flaggedCounter.textContent = `${t(UI_STRINGS.exam.flaggedPrefix, script)} ${fCount}`;
    }

    const navBtn = root.querySelector(`[data-exam-nav="${idx}"]`);
    if (navBtn) {
      const answered = hasAnswerValue(session.answers[idx]);
      const flagged = session.flagged.has(idx);
      navBtn.classList.toggle('is-answered', answered);
      navBtn.classList.toggle('is-flagged', flagged);
      navBtn.setAttribute('aria-label', getNavButtonAriaLabel(idx, script));

      let dot = navBtn.querySelector('.exam-flag-dot');
      if (flagged && !dot) {
        dot = h('span', 'exam-flag-dot', { 'aria-hidden': 'true' });
        navBtn.appendChild(dot);
      } else if (!flagged && dot) {
        dot.remove();
      }
    }
  }

  function buildShareUrl(levelId, seedCode) {
    const cleanSeed = normalizeExamSeed(seedCode);
    const base = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    params.set('test', levelId);
    if (cleanSeed) params.set('kod', cleanSeed);
    return `${base}?${params.toString()}`;
  }

  function copyShareLink() {
    if (!session) return;
    let code = normalizeExamSeed(session.seed);
    if (!code) {
      code = generateFriendlyExamCode();
      session.seed = code;
    }
    const url = buildShareUrl(session.levelId, code);
    const finishCopy = () => {
      session.seedCopied = true;
      render({ preserveScroll: true });
      const script = getState().script;
      onAnnounce(t(UI_STRINGS.exam.seedCopiedMsg, script));
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).then(finishCopy).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
        } catch {
          // Tiho ignoriši
        }
        ta.remove();
        finishCopy();
      });
    } else {
      finishCopy();
    }
  }

  function buildPrintableExamSheet(tasks, levelId, seedCode, includeKey, script) {
    const printRoot = document.getElementById('exam-print-sheet');
    if (!printRoot || !Array.isArray(tasks) || tasks.length === 0) return false;

    const levelCopy = getExamCopy(levelId);
    const letters = script === 'cyrl' ? MC_LETTERS_CYRL : MC_LETTERS_LATN;
    const maxPts = formatScaledExamPoints(tasks.length);
    const cleanSeed = normalizeExamSeed(seedCode);

    printRoot.replaceChildren();

    // 1. Zaglavlje A4 radnog lista
    const header = h('header', 'exam-print-header');
    const titleRow = h('div', 'exam-print-title-row');
    const brandP = h('p', 'exam-print-brand');
    brandP.textContent = `${t(UI_STRINGS.brandName, script)} · ${t(UI_STRINGS.exam.printSheetSubtitle, script)}`;
    const mainTitle = h('p', 'exam-print-title');
    mainTitle.textContent = t(levelCopy.title || UI_STRINGS.exam.title, script);
    titleRow.append(brandP, mainTitle);

    const metaRow = h('div', 'exam-print-meta-row');
    const countSpan = h('span', 'exam-print-meta-pill');
    countSpan.textContent = `${tasks.length} ${t('zadataka', script)} · ${levelCopy.countdownMinutes || 60} ${t('min', script)}`;
    metaRow.appendChild(countSpan);
    if (cleanSeed) {
      const codeSpan = h('span', 'exam-print-meta-pill exam-print-meta-pill--code');
      codeSpan.textContent = `${t(UI_STRINGS.exam.seedActiveBadge, script)} ${cleanSeed}`;
      metaRow.appendChild(codeSpan);
    }

    const fieldsGrid = h('div', 'exam-print-student-fields');
    const fieldSpecs = [
      UI_STRINGS.exam.printStudentName,
      UI_STRINGS.exam.printStudentClass,
      UI_STRINGS.exam.printStudentDate,
      `${UI_STRINGS.exam.printStudentScore} _____ / ${maxPts}`
    ];
    fieldSpecs.forEach((lbl, fIdx) => {
      const fBox = h('div', 'exam-print-field');
      fBox.textContent = fIdx < 3 ? `${t(lbl, script)} _____________________` : t(lbl, script);
      fieldsGrid.appendChild(fBox);
    });

    header.append(titleRow, metaRow, fieldsGrid);
    printRoot.appendChild(header);

    // 2. Lista svih zadataka (sa SVG skicama, tabelama i vertikalnim razlomcima)
    const tasksList = h('ol', 'exam-print-tasks');
    tasks.forEach((task, idx) => {
      const li = h('li', 'exam-print-task');
      const domain = getDomainFromTask(task);
      const taskLvl = getTaskLevelId(task);

      const tHead = h('div', 'exam-print-task-head');
      const numEl = h('span', 'exam-print-task-num');
      numEl.textContent = `${idx + 1}.`;
      tHead.appendChild(numEl);

      const metaParts = [];
      if (isMultiLevelExam(levelId) && UI_STRINGS.exam.levelCompactLabels?.[taskLvl]) {
        metaParts.push(t(UI_STRINGS.exam.levelCompactLabels[taskLvl], script));
      }
      if (domain) {
        metaParts.push(t(domain.shortTitle, script));
      }
      if (metaParts.length > 0) {
        const metaTag = h('span', 'exam-print-task-meta');
        metaTag.textContent = metaParts.join(' · ');
        tHead.appendChild(metaTag);
      }
      li.appendChild(tHead);

      const promptP = h('p', 'exam-print-task-prompt');
      renderPracticeRichText(promptP, task.prompt, script);
      li.appendChild(promptP);

      if (task.visual) {
        const visualNode = buildTaskVisualNode(task, script, false);
        if (visualNode) {
          const vWrap = h('div', 'exam-print-task-visual');
          vWrap.appendChild(visualNode);
          li.appendChild(vWrap);
        }
      }

      if (task.kind === 'mc4' && Array.isArray(task.options)) {
        const optsGrid = h('div', 'exam-print-mc-grid');
        task.options.forEach((opt, optIdx) => {
          const optBox = h('div', 'exam-print-mc-item');
          const circle = h('span', 'exam-print-mc-letter');
          circle.textContent = letters[optIdx] || String(optIdx + 1);
          const lbl = h('span', 'exam-print-mc-text');
          renderPracticeRichText(lbl, opt.label, script);
          optBox.append(circle, lbl);
          optsGrid.appendChild(optBox);
        });
        li.appendChild(optsGrid);
      } else {
        const ansLine = h('div', 'exam-print-answer-line');
        const ansLbl = h('span', 'exam-print-answer-label');
        ansLbl.textContent = `${t(UI_STRINGS.exam.printAnswerLineLabel, script)} ______________________`;
        ansLine.appendChild(ansLbl);
        if (task.answer?.unit) {
          appendProtectedUnit(ansLine, task.answer.unit, script);
        }
        li.appendChild(ansLine);
      }

      tasksList.appendChild(li);
    });
    printRoot.appendChild(tasksList);

    // 3. Opcioni poseban list: Ključ rešenja za nastavnika
    if (includeKey) {
      const keySec = h('section', 'exam-print-key');
      const keyHead = h('div', 'exam-print-key-head');
      const keyTitle = h('p', 'exam-print-key-title');
      keyTitle.textContent = `${t(UI_STRINGS.exam.printKeyHeading, script)} — ${t(levelCopy.title || UI_STRINGS.exam.title, script)}`;
      keyHead.appendChild(keyTitle);
      if (cleanSeed) {
        const keySeed = h('span', 'exam-print-meta-pill exam-print-meta-pill--code');
        keySeed.textContent = `${t(UI_STRINGS.exam.seedActiveBadge, script)} ${cleanSeed}`;
        keyHead.appendChild(keySeed);
      }
      keySec.appendChild(keyHead);

      const keyTable = h('table', 'exam-print-key-table');
      const thead = h('thead');
      const hRow = h('tr');
      [
        UI_STRINGS.exam.printKeyColTask,
        UI_STRINGS.exam.printKeyColMeta,
        UI_STRINGS.exam.printKeyColAnswer,
        UI_STRINGS.exam.printKeyColSteps
      ].forEach((colLabel) => {
        const th = h('th');
        th.textContent = t(colLabel, script);
        hRow.appendChild(th);
      });
      thead.appendChild(hRow);

      const tbody = h('tbody');
      tasks.forEach((task, idx) => {
        const tr = h('tr');
        const tdNum = h('td', 'exam-print-key-num');
        tdNum.textContent = `${idx + 1}.`;

        const domain = getDomainFromTask(task);
        const taskLvl = getTaskLevelId(task);
        const tdMeta = h('td', 'exam-print-key-meta');
        const lvlTxt = UI_STRINGS.exam.levelCompactLabels?.[taskLvl]
          ? t(UI_STRINGS.exam.levelCompactLabels[taskLvl], script)
          : '';
        tdMeta.textContent = [domain ? t(domain.shortTitle, script) : '', lvlTxt].filter(Boolean).join(' · ');

        const tdAns = h('td', 'exam-print-key-ans');
        if (task.kind === 'mc4') {
          const optIdx = (task.options || []).findIndex((o) => o.id === task.correctOptionId);
          const corrOpt = optIdx >= 0 ? task.options[optIdx] : null;
          if (optIdx >= 0 && letters[optIdx]) {
            const bLetter = h('strong');
            bLetter.textContent = `${letters[optIdx]}) `;
            tdAns.appendChild(bLetter);
          }
          const ansSpan = h('span');
          renderPracticeRichText(ansSpan, corrOpt?.label || task.answer?.display || '', script, { autoWrapMath: true });
          tdAns.appendChild(ansSpan);
        } else {
          const disp = task.answer?.display || '';
          const ansSpan = h('span');
          renderPracticeRichText(ansSpan, disp, script, { autoWrapMath: true });
          tdAns.appendChild(ansSpan);
          if (task.answer?.unit && shouldAppendUnit(disp, task.answer.unit)) {
            appendProtectedUnit(tdAns, task.answer.unit, script);
          }
        }

        const tdSteps = h('td', 'exam-print-key-steps');
        const stepsArr = Array.isArray(task.steps) ? task.steps : [];
        stepsArr.forEach((stepTxt, sIdx) => {
          const p = h('div', 'exam-print-key-step');
          renderPracticeRichText(p, `${sIdx + 1}) ${stepTxt}`, script);
          tdSteps.appendChild(p);
        });

        tr.append(tdNum, tdMeta, tdAns, tdSteps);
        tbody.appendChild(tr);
      });
      keyTable.append(thead, tbody);
      keySec.appendChild(keyTable);
      printRoot.appendChild(keySec);
    }

    return true;
  }

  function printCurrentExam({ includeKey = false } = {}) {
    if (!session) return;
    const script = getState().script;
    let tasksToPrint = session.tasks;

    // Ako se štampa sa start ekrana, osiguraj deterministički kod tako da
    // "Štampaj test" i "Štampaj + ključ" uvek izbace IDENTIČAN test!
    if (!Array.isArray(tasksToPrint) || tasksToPrint.length === 0) {
      let code = normalizeExamSeed(session.seed);
      if (!code) {
        code = generateFriendlyExamCode();
        session.seed = code;
        render({ preserveScroll: true });
      }
      tasksToPrint = generateFullLevelExam(session.levelId, { seed: code });
    }

    const ok = buildPrintableExamSheet(tasksToPrint, session.levelId, session.seed, includeKey, script);
    if (!ok) return;

    const cleanup = () => {
      document.body.classList.remove('exam-print-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    document.body.classList.add('exam-print-mode');
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  }

  function openExam(levelId = DEFAULT_EXAM_LEVEL_ID, sourceEl = null, options = {}) {
    const targetLevel = typeof levelId === 'string' && levelId ? levelId : DEFAULT_EXAM_LEVEL_ID;
    if (!isFullLevelExamReady(targetLevel)) return;

    stopTimer();

    triggerEl = sourceEl || document.activeElement;
    triggerSelector = `[data-open-exam="${targetLevel}"]`;

    session = {
      levelId: targetLevel,
      phase: 'intro',
      timerMode: 'countdown',
      seed: normalizeExamSeed(options?.seed || ''),
      seedCopied: false,
      tasks: [],
      answers: {},
      flagged: new Set(),
      currentIndex: 0,
      elapsedSec: 0,
      paused: false,
      timeExpired: false,
      exitConfirmOpen: false,
      submitConfirmOpen: false,
      graded: null,
      recorded: false,
      reviewFilter: 'all',
      reviewIndex: 0
    };

    document.documentElement.classList.add('practice-modal-open');
    document.body.classList.add('practice-modal-open');
    setBackgroundInert(true);

    if (!keydownBound) {
      document.addEventListener('keydown', handleKeydown);
      keydownBound = true;
    }

    render({ focusTarget: 'start-btn' });
    const levelCopy = getExamCopy(targetLevel);
    onAnnounce(t(levelCopy.dialogLabel || UI_STRINGS.exam.dialogLabel, getState().script));
  }

  function openBasicExam(sourceEl = null, options = {}) {
    openExam('basic', sourceEl, options);
  }

  function openIntermediateExam(sourceEl = null, options = {}) {
    openExam('intermediate', sourceEl, options);
  }

  function openAdvancedExam(sourceEl = null, options = {}) {
    openExam('advanced', sourceEl, options);
  }

  function openFinalExam(sourceEl = null, options = {}) {
    openExam('final', sourceEl, options);
  }

  function openMiniExam(sourceEl = null, options = {}) {
    openExam('mini', sourceEl, options);
  }

  function startActiveExam(timerModeOverride = null, { clearSeed = false } = {}) {
    if (!session) return;
    if (clearSeed) {
      session.seed = '';
      session.seedCopied = false;
    }
    const cleanSeed = normalizeExamSeed(session.seed);
    session.seed = cleanSeed;
    const tasks = generateFullLevelExam(session.levelId, cleanSeed ? { seed: cleanSeed } : {});
    if (!tasks || tasks.length === 0) return;

    stopTimer();

    const chosenMode = timerModeOverride || session.timerMode || 'countdown';
    session.phase = 'active';
    session.timerMode = chosenMode;
    session.tasks = tasks;
    session.answers = {};
    session.flagged = new Set();
    session.currentIndex = 0;
    session.elapsedSec = 0;
    session.paused = false;
    session.timeExpired = false;
    session.exitConfirmOpen = false;
    session.submitConfirmOpen = false;
    session.graded = null;
    session.recorded = false;
    session.reviewFilter = 'all';
    session.reviewIndex = 0;

    render({ focusTarget: 'auto' });
    startTimer();

    const script = getState().script;
    onAnnounce(`${t(UI_STRINGS.exam.taskCounterWord, script)} 1 / ${tasks.length}`);
  }

  function submitExam() {
    if (!session || session.phase !== 'active') return;

    stopTimer();
    session.exitConfirmOpen = false;
    session.submitConfirmOpen = false;

    const graded = gradeExam(session.tasks, session.answers);
    session.graded = graded;
    session.phase = 'results';
    session.reviewFilter = 'all';

    const firstWrongIdx = graded.items.findIndex((it) => !it.isCorrect);
    session.reviewIndex = firstWrongIdx !== -1 ? firstWrongIdx : 0;

    if (!session.recorded) {
      session.recorded = true;
      if (typeof onRecordExam === 'function') {
        const answeredItems = graded.items.filter((it) => it.isAnswered);
        const domainCounts = {};
        for (const it of answeredItems) {
          if (it.domainId) {
            domainCounts[it.domainId] = (domainCounts[it.domainId] || 0) + 1;
          }
        }
        onRecordExam({
          levelId: session.levelId,
          correct: graded.correct,
          total: graded.total,
          answeredCount: answeredItems.length,
          domainCounts,
          scaledPoints: graded.scaledPoints,
          durationSec: session.elapsedSec
        });
      }
    }

    render({ focusTarget: 'results-title' });

    const script = getState().script;
    const examCopy = getExamCopy(session.levelId);
    onAnnounce(
      `${t(examCopy.resultsTitle || UI_STRINGS.exam.resultsTitle, script)}: ${graded.correct} / ${graded.total} (${graded.percent}%).`
    );
  }

  function close({ restoreFocus = true } = {}) {
    if (!session) return;
    stopTimer();
    session = null;

    const root = getRoot();
    if (root) {
      root.replaceChildren();
    }

    document.documentElement.classList.remove('practice-modal-open');
    document.body.classList.remove('practice-modal-open');
    setBackgroundInert(false);

    if (keydownBound) {
      document.removeEventListener('keydown', handleKeydown);
      keydownBound = false;
    }

    const fallbackEl = triggerSelector ? document.querySelector(triggerSelector) : null;
    const targetToFocus = triggerEl && triggerEl.isConnected ? triggerEl : fallbackEl;
    triggerEl = null;
    triggerSelector = null;

    if (restoreFocus && targetToFocus && typeof targetToFocus.focus === 'function') {
      targetToFocus.focus({ preventScroll: true });
    }
  }

  function requestClose() {
    if (!session) return;
    if (session.phase === 'active') {
      session.submitConfirmOpen = false;
      session.exitConfirmOpen = true;
      render({ focusTarget: 'exit-cancel', preserveScroll: true });
      return;
    }
    close();
  }

  function goToTask(index) {
    if (!session || session.phase !== 'active') return;
    const clamped = Math.max(0, Math.min(session.tasks.length - 1, index));
    if (clamped === session.currentIndex && !session.submitConfirmOpen && !session.exitConfirmOpen) {
      return;
    }
    session.currentIndex = clamped;
    session.submitConfirmOpen = false;
    session.exitConfirmOpen = false;
    render({ focusTarget: 'task-heading' });
  }

  function selectMcOption(optionId) {
    if (!session || session.phase !== 'active') return;
    const idx = session.currentIndex;
    const task = session.tasks[idx];
    if (!task || task.kind !== 'mc4') return;

    session.answers[idx] = optionId;

    const root = getRoot();
    if (!root) return;
    const buttons = root.querySelectorAll('[data-exam-option]');
    for (const btn of buttons) {
      const isSelected = btn.getAttribute('data-exam-option') === optionId;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.classList.toggle('is-selected', isSelected);
    }

    syncNavStatusInPlace(idx);
  }

  function toggleFlagCurrent() {
    if (!session || session.phase !== 'active') return;
    const idx = session.currentIndex;
    if (session.flagged.has(idx)) {
      session.flagged.delete(idx);
    } else {
      session.flagged.add(idx);
    }

    const isFlagged = session.flagged.has(idx);
    const script = getState().script;
    const flagBtn = getRoot()?.querySelector('[data-exam-flag]');
    if (flagBtn) {
      flagBtn.setAttribute('aria-pressed', String(isFlagged));
      flagBtn.classList.toggle('is-flagged', isFlagged);
      const labelSpan = flagBtn.querySelector('[data-exam-flag-label]');
      if (labelSpan) {
        labelSpan.textContent = t(
          isFlagged ? UI_STRINGS.exam.flaggedBtn : UI_STRINGS.exam.flagBtn,
          script
        );
      }
    }

    syncNavStatusInPlace(idx);
  }

  function togglePause() {
    if (!session || session.phase !== 'active' || session.timeExpired) return;
    session.paused = !session.paused;
    if (session.paused) {
      stopTimer();
    } else {
      startTimer();
    }
    render({ focusTarget: 'pause-btn', preserveScroll: true });
  }

  function handleKeydown(event) {
    if (!session) return;

    const root = getRoot();
    const dialog = root?.querySelector('.exam-sheet');

    if (event.key === 'Escape') {
      event.preventDefault();
      if (session.phase === 'active') {
        if (session.submitConfirmOpen) {
          session.submitConfirmOpen = false;
          render({ focusTarget: 'submit-ask', preserveScroll: true });
          return;
        }
        if (session.exitConfirmOpen) {
          session.exitConfirmOpen = false;
          render({ focusTarget: 'close-btn', preserveScroll: true });
          return;
        }
        requestClose();
        return;
      }
      close();
      return;
    }

    // Focus trap unutar modala
    if (event.key === 'Tab' && dialog) {
      const focusables = getFocusableElements(dialog);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
          return;
        }
        if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
          return;
        }
      }
      return;
    }

    if (session.phase !== 'active' || session.exitConfirmOpen || session.submitConfirmOpen) {
      return;
    }

    const task = session.tasks[session.currentIndex];
    if (!task) return;

    const activeTag = document.activeElement?.tagName;
    const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

    // Tasteri 1–4 biraju opciju u MC4 zadatku
    if (
      task.kind === 'mc4' &&
      !isTypingInInput &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const keyIdx = ['1', '2', '3', '4'].indexOf(event.key);
      if (keyIdx !== -1 && task.options?.[keyIdx]) {
        event.preventDefault();
        const optId = task.options[keyIdx].id;
        selectMcOption(optId);
        const optBtn = root?.querySelector(`[data-exam-option="${CSS.escape(optId)}"]`);
        if (optBtn) optBtn.focus({ preventScroll: true });
      }
    }
  }

  /**
   * Gradi zaglavlje modala (sticky u aktivnoj fazi).
   */
  function buildHeader(script) {
    const isSticky = session.phase === 'active';
    const levelCopy = getExamCopy(session.levelId);
    const header = h('header', `practice-header exam-header${isSticky ? ' exam-header--sticky' : ''}`);
    const topRow = h('div', 'practice-header-top exam-header-top');

    const metaWrap = h('div', 'practice-header-meta');
    const codeBadge = h('span', 'practice-code-badge');
    codeBadge.append(
      isMultiLevelExam(session.levelId)
        ? createUiIcon('layers', 'level-steps-svg')
        : createLevelStepsIcon(getLevelSteps(session.levelId), 'level-steps-svg'),
      document.createTextNode(t(levelCopy.codeBadge || UI_STRINGS.exam.codeBadge, script))
    );

    const title = h('h2', 'practice-title', { id: 'exam-dialog-title' });
    title.textContent = t(levelCopy.title || UI_STRINGS.exam.title, script);
    metaWrap.append(codeBadge, title);
    if (session.seed && session.phase !== 'intro') {
      const seedPill = h('span', 'exam-header-seed-pill');
      seedPill.textContent = `${t(UI_STRINGS.exam.seedActiveBadge, script)} ${session.seed}`;
      metaWrap.appendChild(seedPill);
    }

    const rightControls = h('div', 'practice-header-controls exam-header-controls');

    // Tajmer + Pauza u aktivnoj fazi
    if (session.phase === 'active') {
      const timerWrap = h('div', 'exam-timer-group');

      const pillClasses = ['exam-timer-pill'];
      if (isLowTime()) pillClasses.push('is-low-time');
      if (session.timeExpired) pillClasses.push('is-expired');
      if (session.paused) pillClasses.push('is-paused');

      const timerPill = h('div', pillClasses.join(' '), {
        'data-exam-timer-pill': 'true',
        'aria-label': `${t(
          session.timerMode === 'countdown'
            ? UI_STRINGS.exam.timerAriaCountdown
            : UI_STRINGS.exam.timerAriaStopwatch,
          script
        )}: ${formatClock(getDisplayedSeconds())}`
      });
      timerPill.appendChild(createUiIcon('clock', 'ui-svg'));
      const clockText = h('span', 'exam-timer-value', { 'data-exam-timer-display': 'true' });
      clockText.textContent = formatClock(getDisplayedSeconds());
      timerPill.appendChild(clockText);
      timerWrap.appendChild(timerPill);

      if (!session.timeExpired) {
        const pauseBtn = h('button', 'exam-pause-btn', {
          type: 'button',
          'data-exam-pause': 'true',
          'aria-pressed': String(session.paused)
        });
        pauseBtn.append(
          createUiIcon(session.paused ? 'play' : 'pause', 'ui-svg'),
          document.createTextNode(
            t(session.paused ? UI_STRINGS.exam.resumeBtn : UI_STRINGS.exam.pauseBtn, script)
          )
        );
        pauseBtn.addEventListener('click', () => togglePause());
        timerWrap.appendChild(pauseBtn);
      }

      rightControls.appendChild(timerWrap);
    }

    // Sinhronizovani prekidač pisma Lat | Ћир
    const scriptGroup = h('div', 'script-switch practice-script-switch', {
      role: 'group',
      'aria-label': t(UI_STRINGS.scriptSwitchLabel, script)
    });

    const latnBtn = h('button', 'script-btn', {
      type: 'button',
      'data-exam-script': 'latn',
      'aria-pressed': String(script === 'latn'),
      lang: 'sr-Latn'
    });
    latnBtn.textContent = 'Lat';
    latnBtn.addEventListener('click', () => {
      if (getState().script !== 'latn') {
        const beforeVersion = renderVersion;
        onScriptChange('latn');
        if (renderVersion === beforeVersion) {
          render({ focusTarget: 'script-latn', preserveScroll: true });
        }
      }
    });

    const cyrlBtn = h('button', 'script-btn', {
      type: 'button',
      'data-exam-script': 'cyrl',
      'aria-pressed': String(script === 'cyrl'),
      lang: 'sr-Cyrl'
    });
    cyrlBtn.textContent = 'Ћир';
    cyrlBtn.addEventListener('click', () => {
      if (getState().script !== 'cyrl') {
        const beforeVersion = renderVersion;
        onScriptChange('cyrl');
        if (renderVersion === beforeVersion) {
          render({ focusTarget: 'script-cyrl', preserveScroll: true });
        }
      }
    });

    scriptGroup.append(latnBtn, cyrlBtn);

    const closeBtn = h('button', 'practice-close-btn', {
      type: 'button',
      'data-exam-close': 'true',
      'aria-label': t(levelCopy.closeAria || UI_STRINGS.exam.closeAria, script)
    });
    closeBtn.append(
      createUiIcon('close', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.closeBtn, script))
    );
    closeBtn.addEventListener('click', () => requestClose());

    rightControls.append(scriptGroup, closeBtn);
    topRow.append(metaWrap, rightControls);
    header.appendChild(topRow);

    // Inline potvrda prekida aktivnog testa
    if (session.phase === 'active' && session.exitConfirmOpen) {
      const exitBox = h('div', 'exam-inline-confirm exam-inline-confirm--exit', {
        role: 'alertdialog',
        'aria-live': 'polite'
      });
      const exitTxt = h('p', 'exam-inline-confirm-text');
      exitTxt.textContent = t(UI_STRINGS.exam.exitConfirmText, script);

      const exitBtns = h('div', 'exam-inline-confirm-actions');
      const yesBtn = h('button', 'btn btn-danger btn-inline-sm', {
        type: 'button',
        'data-exam-exit-confirm': 'true'
      });
      yesBtn.textContent = t(UI_STRINGS.exam.exitConfirmYes, script);
      yesBtn.addEventListener('click', () => close());

      const stayBtn = h('button', 'btn btn-secondary btn-inline-sm', {
        type: 'button',
        'data-exam-exit-cancel': 'true'
      });
      stayBtn.textContent = t(UI_STRINGS.exam.exitConfirmCancel, script);
      stayBtn.addEventListener('click', () => {
        session.exitConfirmOpen = false;
        render({ focusTarget: 'close-btn', preserveScroll: true });
      });

      exitBtns.append(yesBtn, stayBtn);
      exitBox.append(exitTxt, exitBtns);
      header.appendChild(exitBox);
    }

    // Tiha napomena ako je vreme isteklo
    if (session.phase === 'active' && session.timeExpired) {
      const timeUpBar = h('div', 'exam-timeup-banner', { role: 'status', 'aria-live': 'polite' });
      timeUpBar.textContent = t(levelCopy.timeUpNotice || UI_STRINGS.exam.timeUpNotice, script);
      header.appendChild(timeUpBar);
    } else if (session.phase === 'active' && session.paused) {
      const pauseBar = h('div', 'exam-paused-banner', { role: 'status', 'aria-live': 'polite' });
      pauseBar.textContent = t(UI_STRINGS.exam.pausedNotice, script);
      header.appendChild(pauseBar);
    }

    return header;
  }

  /**
   * FAZA 1 — Start ekran (intro).
   */
  function buildIntroBody(script) {
    const body = h('div', 'practice-body exam-intro-body');
    const examStats = getExamStats(getState(), session.levelId);
    const levelCopy = getExamCopy(session.levelId);

    // Pregled strukture + najbolji rezultat
    const summaryStrip = h('div', 'exam-intro-overview');
    const structPill = h('div', 'exam-intro-struct-pill');
    structPill.append(
      createUiIcon('layers', 'ui-svg'),
      document.createTextNode(t(levelCopy.introStructure || UI_STRINGS.exam.introStructure, script))
    );
    summaryStrip.appendChild(structPill);

    if (examStats.attempts > 0) {
      const bestBox = h('div', 'exam-intro-best');
      const bestMain = h('span', 'exam-intro-best-main');
      const bestPts = formatScaledExamPoints(examStats.bestCorrect);
      const maxPts = formatScaledExamPoints(examStats.bestTotal);
      bestMain.textContent = `${t(UI_STRINGS.exam.introBestLabel, script)} ${examStats.bestCorrect} / ${examStats.bestTotal} (${bestPts} / ${maxPts})`;
      const bestSub = h('span', 'exam-intro-best-sub');
      bestSub.textContent = `${t(UI_STRINGS.exam.introAttemptsLabel, script)} ${examStats.attempts}`;
      bestBox.append(bestMain, bestSub);
      summaryStrip.appendChild(bestBox);
    }
    body.appendChild(summaryStrip);

    // Izbor tajmera (2 taktilne pločice)
    const timerSec = h('div', 'exam-intro-timer-section');
    const timerLabel = h('p', 'exam-intro-section-label', { id: 'exam-timer-choice-label' });
    timerLabel.textContent = t(UI_STRINGS.exam.timerChoiceLabel, script);

    const tilesGrid = h('div', 'exam-timer-tiles', {
      role: 'group',
      'aria-labelledby': 'exam-timer-choice-label'
    });

    const modes = [
      {
        id: 'countdown',
        title: levelCopy.timerTitle || UI_STRINGS.exam.timer60Title,
        desc: levelCopy.timerDesc || UI_STRINGS.exam.timer60Desc
      },
      {
        id: 'stopwatch',
        title: UI_STRINGS.exam.timerNoneTitle,
        desc: UI_STRINGS.exam.timerNoneDesc
      }
    ];

    for (const mode of modes) {
      const isSelected = session.timerMode === mode.id;
      const tile = h('button', `exam-timer-tile${isSelected ? ' is-selected' : ''}`, {
        type: 'button',
        'data-exam-timer-mode': mode.id,
        'aria-pressed': String(isSelected)
      });
      const tileHead = h('span', 'exam-timer-tile-head');
      tileHead.appendChild(createUiIcon('clock', 'ui-svg'));
      const tileTitle = h('span', 'exam-timer-tile-title');
      tileTitle.textContent = t(mode.title, script);
      tileHead.appendChild(tileTitle);

      const tileDesc = h('span', 'exam-timer-tile-desc');
      tileDesc.textContent = t(mode.desc, script);

      tile.append(tileHead, tileDesc);
      tile.addEventListener('click', () => {
        if (session.timerMode === mode.id) return;
        session.timerMode = mode.id;
        const buttons = tilesGrid.querySelectorAll('[data-exam-timer-mode]');
        for (const btn of buttons) {
          const active = btn.getAttribute('data-exam-timer-mode') === mode.id;
          btn.setAttribute('aria-pressed', String(active));
          btn.classList.toggle('is-selected', active);
        }
      });

      tilesGrid.appendChild(tile);
    }

    timerSec.append(timerLabel, tilesGrid);
    body.appendChild(timerSec);

    // Alati za nastavnike i rad na papiru: Odeljenski kod (seed) + A4 štampa testa i ključa
    const teacherBox = h('section', 'exam-teacher-box');
    const teacherHead = h('p', 'exam-intro-section-label');
    teacherHead.textContent = t(UI_STRINGS.exam.teacherToolsTitle, script);

    const seedRow = h('div', 'exam-seed-row');
    const seedLabel = h('label', 'exam-seed-label', { for: 'exam-seed-input' });
    seedLabel.textContent = t(UI_STRINGS.exam.seedLabel, script);

    const seedControls = h('div', 'exam-seed-controls');
    const seedInput = h('input', 'exam-seed-input', {
      id: 'exam-seed-input',
      type: 'text',
      autocomplete: 'off',
      spellcheck: 'false',
      maxlength: '24',
      placeholder: t(UI_STRINGS.exam.seedPlaceholder, script)
    });
    seedInput.value = session.seed || '';
    seedInput.addEventListener('input', (event) => {
      session.seed = normalizeExamSeed(event.target.value);
      session.seedCopied = false;
    });

    const genSeedBtn = h('button', 'btn btn-secondary btn-inline-sm', {
      type: 'button',
      'data-exam-gen-seed': 'true'
    });
    genSeedBtn.textContent = t(UI_STRINGS.exam.seedGenerateBtn, script);
    genSeedBtn.addEventListener('click', () => {
      session.seed = generateFriendlyExamCode();
      session.seedCopied = false;
      seedInput.value = session.seed;
      const copiedNote = teacherBox.querySelector('.exam-seed-copied');
      if (copiedNote) copiedNote.hidden = true;
    });

    const copyLinkBtn = h('button', 'btn btn-secondary btn-inline-sm', {
      type: 'button',
      'data-exam-copy-link': 'true'
    });
    copyLinkBtn.textContent = t(UI_STRINGS.exam.seedCopyLinkBtn, script);
    copyLinkBtn.addEventListener('click', () => copyShareLink());

    seedControls.append(seedInput, genSeedBtn, copyLinkBtn);
    seedRow.append(seedLabel, seedControls);

    const copiedNote = h('p', 'exam-seed-copied', { role: 'status', 'aria-live': 'polite' });
    copiedNote.textContent = t(UI_STRINGS.exam.seedCopiedMsg, script);
    copiedNote.hidden = !session.seedCopied;

    const printRow = h('div', 'exam-print-actions');
    const printStudentBtn = h('button', 'btn btn-secondary btn-inline-sm', {
      type: 'button',
      'data-exam-print-sheet': 'student'
    });
    printStudentBtn.append(
      createUiIcon('print', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.printStudentBtn, script))
    );
    printStudentBtn.addEventListener('click', () => printCurrentExam({ includeKey: false }));

    const printKeyBtn = h('button', 'btn btn-secondary btn-inline-sm', {
      type: 'button',
      'data-exam-print-sheet': 'key'
    });
    printKeyBtn.append(
      createUiIcon('print', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.printWithKeyBtn, script))
    );
    printKeyBtn.addEventListener('click', () => printCurrentExam({ includeKey: true }));

    printRow.append(printStudentBtn, printKeyBtn);
    teacherBox.append(teacherHead, seedRow, copiedNote, printRow);
    body.appendChild(teacherBox);

    // Ispitna napomena
    const noteBox = h('aside', 'exam-intro-note');
    noteBox.appendChild(createUiIcon('note', 'ui-svg'));
    const noteText = h('p', 'exam-intro-note-text');
    noteText.textContent = t(UI_STRINGS.exam.introNote, script);
    noteBox.appendChild(noteText);
    body.appendChild(noteBox);

    // Akciona dugmad: Započni test + Nazad
    const actions = h('div', 'exam-intro-actions');
    const startBtn = h('button', 'btn btn-primary exam-start-btn', {
      type: 'button',
      'data-exam-start': 'true'
    });
    startBtn.append(
      createUiIcon('play', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.startBtn, script))
    );
    startBtn.addEventListener('click', () => startActiveExam());

    const backBtn = h('button', 'btn btn-secondary', {
      type: 'button',
      'data-exam-intro-back': 'true'
    });
    backBtn.append(
      createUiIcon('arrow-left', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.backBtn, script))
    );
    backBtn.addEventListener('click', () => close());

    actions.append(startBtn, backBtn);
    body.appendChild(actions);

    return body;
  }

  /**
   * FAZA 2 — Rešavanje testa (1–20 ili 1–10 za mini-test).
   */
  function buildActiveBody(script) {
    const body = h('div', 'practice-body exam-active-body');
    const total = session.tasks.length;
    const idx = session.currentIndex;
    const task = session.tasks[idx];
    const domain = getDomainFromTask(task);

    // 1. Navigacija 1–N + brojači
    const navPanel = h('section', 'exam-nav-panel', {
      'aria-label': t(`Navigacija kroz ${total} zadataka testa`, script)
    });

    const navStats = h('div', 'exam-nav-stats');
    const answeredEl = h('span', 'exam-nav-stat-pill', { 'data-exam-answered-counter': 'true' });
    answeredEl.textContent = `${t(UI_STRINGS.exam.answeredPrefix, script)} ${countAnswered()} / ${total}`;
    navStats.appendChild(answeredEl);

    const flaggedEl = h('span', 'exam-nav-stat-pill exam-nav-stat-pill--flagged', {
      'data-exam-flagged-counter': 'true'
    });
    flaggedEl.hidden = session.flagged.size === 0;
    flaggedEl.textContent = `${t(UI_STRINGS.exam.flaggedPrefix, script)} ${session.flagged.size}`;
    navStats.appendChild(flaggedEl);

    const navGrid = h('div', `exam-nav-grid${total <= 10 ? ' exam-nav-grid--10' : ''}`, {
      role: 'group',
      'aria-label': t(`Navigacija kroz ${total} zadataka testa`, script)
    });
    for (let i = 0; i < total; i += 1) {
      const answered = hasAnswerValue(session.answers[i]);
      const isCurrent = i === idx;
      const flagged = session.flagged.has(i);

      const classes = ['exam-nav-btn'];
      if (answered) classes.push('is-answered');
      if (isCurrent) classes.push('is-current');
      if (flagged) classes.push('is-flagged');

      const attrs = {
        type: 'button',
        'data-exam-nav': String(i),
        'aria-label': getNavButtonAriaLabel(i, script)
      };
      if (isMultiLevelExam(session.levelId)) {
        const navTaskLevel = getTaskLevelId(session.tasks[i]);
        if (navTaskLevel) attrs['data-task-level'] = navTaskLevel;
      }
      if (isCurrent) {
        attrs['aria-current'] = 'step';
      }

      const btn = h('button', classes.join(' '), attrs);
      btn.textContent = String(i + 1);

      if (flagged) {
        btn.appendChild(h('span', 'exam-flag-dot', { 'aria-hidden': 'true' }));
      }

      btn.addEventListener('click', () => goToTask(i));
      navGrid.appendChild(btn);
    }

    navPanel.append(navStats, navGrid);
    body.appendChild(navPanel);

    // 2. Telo aktivnog zadatka
    if (task) {
      const taskCard = h('section', 'exam-task-card', domain ? { 'data-domain-color': domain.colorKey } : {});

      const taskHead = h('div', 'exam-task-head');
      const taskHeading = h('h3', 'exam-task-heading', { tabindex: '-1' });
      taskHeading.textContent = `${t(UI_STRINGS.exam.taskCounterWord, script)} ${idx + 1} / ${total}`;
      taskHead.appendChild(taskHeading);

      const badgesWrap = h('div', 'exam-task-badges');
      if (isMultiLevelExam(session.levelId)) {
        const lvlBadge = buildTaskLevelBadge(getTaskLevelId(task), script);
        if (lvlBadge) badgesWrap.appendChild(lvlBadge);
      }
      if (domain) {
        const domainTag = h('span', 'exam-domain-badge');
        domainTag.textContent = `${domain.number} · ${t(domain.title, script)}`;
        badgesWrap.appendChild(domainTag);
      }
      if (badgesWrap.childNodes.length > 0) {
        taskHead.appendChild(badgesWrap);
      }
      taskCard.appendChild(taskHead);

      // Tekst zadatka
      const promptBox = h('div', 'practice-prompt-box');
      const promptEl = h('p', 'practice-prompt');
      renderPracticeRichText(promptEl, task.prompt, script);
      promptBox.appendChild(promptEl);
      taskCard.appendChild(promptBox);

      // Vizuelni prikaz zadatka — NIKAD showSolution = true tokom testa, BEZ nagoveštaja
      if (task.visual) {
        const visualNode = buildTaskVisualNode(task, script, false);
        if (visualNode) {
          const visualWrap = h('div', 'practice-visual-box');
          visualWrap.appendChild(visualNode);
          taskCard.appendChild(visualWrap);
        }
      }

      // Unos odgovora (MC4 ili NUM)
      if (task.kind === 'mc4') {
        taskCard.appendChild(buildExamMc4Input(task, idx, script));
        const kbTip = h('p', 'practice-kb-tip');
        kbTip.textContent = t(UI_STRINGS.exam.keyboardTipMc, script);
        taskCard.appendChild(kbTip);
      } else {
        taskCard.appendChild(buildExamNumInput(task, idx, script));
      }

      body.appendChild(taskCard);
    }

    // 3. Inline potvrda predaje testa (ako je zatražena)
    if (session.submitConfirmOpen) {
      body.appendChild(buildSubmitConfirmCard(script));
    }

    // 4. Donja navigaciona traka
    const footerNav = h('div', 'exam-footer-nav');

    const prevBtn = h('button', 'btn btn-secondary exam-nav-step-btn', {
      type: 'button',
      'data-exam-prev': 'true'
    });
    prevBtn.disabled = idx === 0;
    prevBtn.append(
      createUiIcon('arrow-left', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.prevBtn, script))
    );
    prevBtn.addEventListener('click', () => goToTask(idx - 1));

    const isFlagged = session.flagged.has(idx);
    const flagBtn = h('button', `btn btn-secondary exam-flag-toggle${isFlagged ? ' is-flagged' : ''}`, {
      type: 'button',
      'data-exam-flag': 'true',
      'aria-pressed': String(isFlagged)
    });
    flagBtn.appendChild(createUiIcon('flag', 'ui-svg'));
    const flagLabel = h('span', '', { 'data-exam-flag-label': 'true' });
    flagLabel.textContent = t(isFlagged ? UI_STRINGS.exam.flaggedBtn : UI_STRINGS.exam.flagBtn, script);
    flagBtn.appendChild(flagLabel);
    flagBtn.addEventListener('click', () => toggleFlagCurrent());

    const nextBtn = h('button', 'btn btn-secondary exam-nav-step-btn', {
      type: 'button',
      'data-exam-next': 'true'
    });
    nextBtn.disabled = idx >= total - 1;
    nextBtn.append(
      document.createTextNode(t(UI_STRINGS.exam.nextBtn, script)),
      createUiIcon('arrow-right', 'ui-svg')
    );
    nextBtn.addEventListener('click', () => goToTask(idx + 1));

    const submitAskBtn = h('button', 'btn btn-primary exam-submit-ask-btn', {
      type: 'button',
      'data-exam-submit-ask': 'true'
    });
    submitAskBtn.append(
      createUiIcon('check', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.submitBtn, script))
    );
    submitAskBtn.addEventListener('click', () => {
      session.exitConfirmOpen = false;
      session.submitConfirmOpen = true;
      render({ focusTarget: 'submit-confirm-card', preserveScroll: true });
    });

    footerNav.append(prevBtn, flagBtn, nextBtn, submitAskBtn);
    body.appendChild(footerNav);

    return body;
  }

  function buildExamMc4Input(task, idx, script) {
    const letters = script === 'cyrl' ? MC_LETTERS_CYRL : MC_LETTERS_LATN;
    const grid = h('div', 'practice-mc-grid', {
      role: 'group',
      'aria-label': t(UI_STRINGS.practice.mcGroupLabel, script)
    });

    const selectedId = session.answers[idx] || null;
    const options = Array.isArray(task.options) ? task.options : [];

    options.forEach((opt, optIdx) => {
      const isSelected = selectedId === opt.id;
      const btn = h('button', `practice-mc-btn${isSelected ? ' is-selected' : ''}`, {
        type: 'button',
        'data-exam-option': opt.id,
        'aria-pressed': String(isSelected)
      });

      const badge = h('span', 'practice-mc-letter', { 'aria-hidden': 'true' });
      badge.textContent = letters[optIdx] || String(optIdx + 1);

      const content = h('span', 'practice-mc-label');
      renderPracticeRichText(content, opt.label, script);

      btn.append(badge, content);
      btn.addEventListener('click', () => selectMcOption(opt.id));
      grid.appendChild(btn);
    });

    return grid;
  }

  function buildExamNumInput(task, idx, script) {
    const currentValue = session.answers[idx] != null ? String(session.answers[idx]) : '';
    const initialWarn = hasInvalidNumFormat(task, currentValue);

    const wrap = h('div', 'practice-num-block');

    const label = h('label', 'practice-num-label', { for: 'exam-num-input' });
    label.textContent = t(UI_STRINGS.practice.inputLabel, script);

    const row = h('div', 'practice-num-row');

    const inputWrap = h('div', `practice-num-input-wrap${initialWarn ? ' is-warn' : ''}`);
    const inputAttrs = {
      id: 'exam-num-input',
      type: 'text',
      inputmode: 'text',
      autocomplete: 'off',
      autocapitalize: 'off',
      autocorrect: 'off',
      enterkeyhint: 'done',
      spellcheck: 'false',
      placeholder: t(task.inputPlaceholder || UI_STRINGS.exam.numPlaceholder, script)
    };
    if (initialWarn) {
      inputAttrs['aria-describedby'] = 'exam-num-warning';
    }

    const input = h('input', 'practice-num-input', inputAttrs);
    input.value = currentValue;

    const warnEl = h('p', 'exam-num-warning', {
      id: 'exam-num-warning',
      role: 'status',
      'aria-live': 'polite'
    });
    warnEl.textContent = t(UI_STRINGS.exam.numFormatWarning, script);
    warnEl.hidden = !initialWarn;

    const updateNumValue = (nextVal) => {
      if (nextVal === '') {
        delete session.answers[idx];
      } else {
        session.answers[idx] = nextVal;
      }

      const showWarn = hasInvalidNumFormat(task, nextVal);
      inputWrap.classList.toggle('is-warn', showWarn);
      warnEl.hidden = !showWarn;
      if (showWarn) {
        input.setAttribute('aria-describedby', 'exam-num-warning');
      } else {
        input.removeAttribute('aria-describedby');
      }

      syncNavStatusInPlace(idx);
    };

    const focusInputAtEnd = () => {
      input.focus({ preventScroll: true });
      const endPos = input.value.length;
      if (typeof input.setSelectionRange === 'function') {
        input.setSelectionRange(endPos, endPos);
      }
    };

    input.addEventListener('input', (event) => {
      updateNumValue(event.target.value);
    });

    inputWrap.appendChild(input);
    row.appendChild(inputWrap);

    if (task.answer?.unit) {
      const rawUnit = String(task.answer.unit);
      const keepRaw = SI_AND_SYMBOL_UNITS.has(rawUnit);
      const unitBadge = h('span', 'practice-num-unit', keepRaw ? { translate: 'no' } : {});
      unitBadge.textContent = keepRaw ? rawUnit : t(rawUnit, script);
      row.appendChild(unitBadge);
    }

    const quickbar = h('div', 'practice-num-quickbar', {
      role: 'group',
      'aria-label': t(UI_STRINGS.practice.quickInputHint, script)
    });

    const signBtn = h('button', 'practice-sign-btn', {
      type: 'button',
      'data-exam-toggle-sign': 'true',
      'aria-label': t(UI_STRINGS.practice.toggleSignAria, script)
    });
    signBtn.textContent = t(UI_STRINGS.practice.toggleSignLabel, script);
    signBtn.addEventListener('click', () => {
      const raw = input.value;
      const nextValue = /^\s*[-−]/.test(raw)
        ? raw.replace(/^\s*[-−]/, '')
        : `-${raw.trimStart()}`;
      input.value = nextValue;
      updateNumValue(nextValue);
      focusInputAtEnd();
    });

    const commaBtn = h('button', 'practice-sign-btn practice-comma-btn', {
      type: 'button',
      'data-exam-insert-comma': 'true',
      'aria-label': t(UI_STRINGS.practice.commaBtnAria, script)
    });
    commaBtn.textContent = ',';
    commaBtn.addEventListener('click', () => {
      if (!input.value.includes(',') && !input.value.includes('.')) {
        const nextValue = `${input.value},`;
        input.value = nextValue;
        updateNumValue(nextValue);
      }
      focusInputAtEnd();
    });

    quickbar.append(signBtn, commaBtn);
    row.appendChild(quickbar);

    wrap.append(label, row, warnEl);
    return wrap;
  }

  function buildSubmitConfirmCard(script) {
    const total = session.tasks.length;
    const answered = countAnswered();
    const unanswered = total - answered;
    const flagged = session.flagged.size;

    const card = h('section', 'exam-inline-confirm exam-inline-confirm--submit', {
      role: 'alertdialog',
      'aria-labelledby': 'exam-submit-confirm-title',
      tabindex: '-1'
    });

    const title = h('h4', 'exam-submit-confirm-title', { id: 'exam-submit-confirm-title' });
    const levelCopy = getExamCopy(session.levelId);
    title.textContent = t(levelCopy.submitConfirmTitle || UI_STRINGS.exam.submitConfirmTitle, script);

    const pills = h('div', 'exam-submit-summary-pills');

    const pAns = h('span', 'exam-submit-pill exam-submit-pill--answered');
    pAns.textContent = `${t(UI_STRINGS.exam.submitAnsweredLabel, script)} ${answered} / ${total}`;
    pills.appendChild(pAns);

    const pUnans = h('span', `exam-submit-pill${unanswered > 0 ? ' exam-submit-pill--warn' : ''}`);
    pUnans.textContent = `${t(UI_STRINGS.exam.submitUnansweredLabel, script)} ${unanswered}`;
    pills.appendChild(pUnans);

    const pFlag = h('span', `exam-submit-pill${flagged > 0 ? ' exam-submit-pill--flagged' : ''}`);
    pFlag.textContent = `${t(UI_STRINGS.exam.submitFlaggedLabel, script)} ${flagged}`;
    pills.appendChild(pFlag);

    card.append(title, pills);

    if (unanswered > 0) {
      const hint = h('p', 'exam-submit-hint');
      hint.textContent = t(UI_STRINGS.exam.submitUnansweredHint, script);
      card.appendChild(hint);
    }

    const actions = h('div', 'exam-inline-confirm-actions');

    const confirmBtn = h('button', 'btn btn-primary', {
      type: 'button',
      'data-exam-submit-confirm': 'true'
    });
    confirmBtn.append(
      createUiIcon('check', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.submitConfirmYes, script))
    );
    confirmBtn.addEventListener('click', () => submitExam());

    const cancelBtn = h('button', 'btn btn-secondary', {
      type: 'button',
      'data-exam-submit-cancel': 'true'
    });
    cancelBtn.textContent = t(UI_STRINGS.exam.submitConfirmCancel, script);
    cancelBtn.addEventListener('click', () => {
      session.submitConfirmOpen = false;
      render({ focusTarget: 'submit-ask', preserveScroll: true });
    });

    actions.append(confirmBtn, cancelBtn);
    card.appendChild(actions);

    return card;
  }

  /**
   * FAZA 3 — Rezultat i detaljan pregled svih 20 zadataka.
   */
  function buildResultsBody(script) {
    const body = h('div', 'practice-body exam-results-body');
    const graded = session.graded;
    if (!graded) return body;
    const levelCopy = getExamCopy(session.levelId);

    const tone =
      graded.readinessTier === 'mastered' || graded.readinessTier === 'good'
        ? 'high'
        : graded.readinessTier === 'partial'
          ? 'mid'
          : 'keep';

    // 1. Veliki pečat rezultata
    const hero = h('section', 'exam-results-hero');

    const stamp = h('div', `practice-stamp exam-results-stamp practice-stamp--${tone}`);
    const stampScore = h('div', 'practice-stamp-score');
    stampScore.textContent = `${graded.correct} / ${graded.total}`;
    const stampPct = h('div', 'practice-stamp-pct');
    stampPct.textContent = `${graded.percent}% ${t(UI_STRINGS.exam.accuracyLabel, script)}`;
    const stampPts = h('div', 'exam-stamp-points');
    stampPts.textContent = `${graded.scaledPoints} / ${graded.maxScaledPoints} ${t(UI_STRINGS.exam.pointsUnit, script)}`;
    stamp.append(stampScore, stampPct, stampPts);

    const copy = h('div', 'exam-results-copy');
    const title = h('h3', 'exam-results-title', { tabindex: '-1' });
    title.textContent = t(levelCopy.resultsTitle || UI_STRINGS.exam.resultsTitle, script);

    const elapsed = h('p', 'exam-results-elapsed');
    elapsed.append(
      createUiIcon('clock', 'ui-svg'),
      document.createTextNode(`${t(UI_STRINGS.exam.elapsedLabel, script)} ${formatClock(session.elapsedSec)}`)
    );

    const msgMap = levelCopy.readinessMessages || UI_STRINGS.exam.readinessMessages;
    const msg = h('p', 'exam-results-msg');
    msg.textContent = t(
      msgMap[graded.readinessTier] || msgMap.needs_work,
      script
    );

    const scalingNote = h('p', 'exam-scaling-note');
    scalingNote.textContent = t(levelCopy.scalingNote || UI_STRINGS.exam.scalingNote, script);

    copy.append(title, elapsed, msg, scalingNote);
    hero.append(stamp, copy);
    body.appendChild(hero);

    // 1b. Analiza po nivoima težine (za Probnu malu maturu gde su prisutna sva 3 nivoa)
    if (Array.isArray(graded.byLevel) && graded.byLevel.length > 1) {
      const levelSection = h('section', 'exam-level-analysis');
      const levelHead = h('div', 'exam-section-head');
      const levelTitle = h('h4', 'exam-section-title');
      levelTitle.textContent = t(UI_STRINGS.exam.levelAnalysisTitle, script);
      levelHead.appendChild(levelTitle);

      const levelCards = h('div', 'exam-level-cards');
      const levelLabels = UI_STRINGS.exam.levelShortLabels || {};

      for (const lEntry of graded.byLevel) {
        const card = h('div', 'exam-level-card', { 'data-task-level': lEntry.levelId });
        const cardTop = h('div', 'exam-level-card-top');
        const nameSpan = h('span', 'exam-level-card-name');
        nameSpan.append(
          createLevelStepsIcon(getLevelSteps(lEntry.levelId), 'level-steps-svg'),
          document.createTextNode(t(levelLabels[lEntry.levelId] || lEntry.levelId, script))
        );
        const scoreSpan = h('span', 'exam-level-card-score');
        scoreSpan.textContent = `${lEntry.correct} / ${lEntry.total}`;
        cardTop.append(nameSpan, scoreSpan);

        const track = h('div', 'exam-level-bar-track', { 'aria-hidden': 'true' });
        const fill = h('div', 'exam-level-bar-fill');
        fill.style.width = `${lEntry.percent}%`;
        track.appendChild(fill);

        const pctSpan = h('span', 'exam-level-card-pct');
        pctSpan.textContent = `${lEntry.percent}% ${t(UI_STRINGS.exam.accuracyLabel, script)}`;

        card.append(cardTop, track, pctSpan);
        levelCards.appendChild(card);
      }

      levelSection.append(levelHead, levelCards);
      body.appendChild(levelSection);
    }

    // 2. Analiza po 5 oblasti
    const domainSection = h('section', 'exam-domain-analysis');
    const domainHead = h('div', 'exam-section-head');
    const domainTitle = h('h4', 'exam-section-title');
    domainTitle.textContent = t(UI_STRINGS.exam.domainAnalysisTitle, script);
    domainHead.appendChild(domainTitle);

    if (graded.weakestDomainId) {
      const weakestDomain = DOMAIN_MAP.get(graded.weakestDomainId);
      const jumpBtn = h('button', 'btn btn-secondary exam-weakest-btn', {
        type: 'button',
        'data-exam-jump-weakest': graded.weakestDomainId
      });
      const labelText = weakestDomain
        ? `${t(UI_STRINGS.exam.practiceWeakestBtn, script)}: ${t(weakestDomain.shortTitle, script)}`
        : t(UI_STRINGS.exam.practiceWeakestBtn, script);
      jumpBtn.append(
        document.createTextNode(labelText),
        createUiIcon('arrow-right', 'ui-svg')
      );
      jumpBtn.addEventListener('click', () => {
        const targetId = graded.weakestDomainId;
        const targetLevelId = isMultiLevelExam(session.levelId)
          ? graded.weakestLevelId || null
          : session.levelId;
        close({ restoreFocus: false });
        if (typeof onJumpToDomain === 'function') {
          onJumpToDomain(targetId, targetLevelId);
        }
      });
      domainHead.appendChild(jumpBtn);
    }

    const barsList = h('div', 'exam-domain-bars');
    for (const dEntry of graded.byDomain) {
      const domain = DOMAIN_MAP.get(dEntry.domainId);
      if (!domain) continue;
      const isWeakest = graded.weakestDomainId === dEntry.domainId;

      const row = h('div', `exam-domain-bar-row${isWeakest ? ' is-weakest' : ''}`, {
        'data-domain-color': domain.colorKey
      });

      const rowTop = h('div', 'exam-domain-bar-top');
      const nameWrap = h('span', 'exam-domain-bar-name');
      const dot = h('span', 'exam-domain-bar-dot', { 'aria-hidden': 'true' });
      nameWrap.append(dot, document.createTextNode(`${domain.number} · ${t(domain.shortTitle, script)}`));

      const scoreSpan = h('span', 'exam-domain-bar-score');
      scoreSpan.textContent = `${dEntry.correct} / ${dEntry.total}`;
      rowTop.append(nameWrap, scoreSpan);

      const track = h('div', 'exam-domain-bar-track', { 'aria-hidden': 'true' });
      const fill = h('div', 'exam-domain-bar-fill');
      fill.style.width = `${dEntry.percent}%`;
      track.appendChild(fill);

      row.append(rowTop, track);
      barsList.appendChild(row);
    }

    domainSection.append(domainHead, barsList);
    body.appendChild(domainSection);

    // 3. Pregled svih 20 zadataka
    body.appendChild(buildReviewPanel(graded, script));

    // 4. Završna dugmad
    const actions = h('div', 'practice-summary-actions exam-results-actions');

    const restartBtn = h('button', 'btn btn-primary', {
      type: 'button',
      'data-exam-restart': 'true'
    });
    restartBtn.append(
      createUiIcon('reset', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.newExamBtn, script))
    );
    restartBtn.addEventListener('click', () => startActiveExam(session.timerMode, { clearSeed: true }));

    const printResBtn = h('button', 'btn btn-secondary', {
      type: 'button',
      'data-exam-print-results': 'true'
    });
    printResBtn.append(
      createUiIcon('print', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.printResultsBtn, script))
    );
    printResBtn.addEventListener('click', () => printCurrentExam({ includeKey: true }));

    const backBtn = h('button', 'btn btn-secondary', {
      type: 'button',
      'data-exam-back-map': 'true'
    });
    backBtn.append(
      createUiIcon('arrow-left', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.exam.backToMapBtn, script))
    );
    backBtn.addEventListener('click', () => close());

    actions.append(restartBtn, printResBtn, backBtn);
    body.appendChild(actions);

    return body;
  }

  function buildReviewPanel(graded, script) {
    const panel = h('section', 'exam-review-panel');
    const wrongItems = graded.items.filter((it) => !it.isCorrect);
    const wrongCount = wrongItems.length;

    const head = h('div', 'exam-section-head');
    const title = h('h4', 'exam-section-title');
    title.textContent = t(UI_STRINGS.exam.reviewTitle, script);

    const filterGroup = h('div', 'exam-review-filters', { role: 'group' });

    const allBtn = h('button', 'filter-chip exam-filter-chip', {
      type: 'button',
      'data-exam-review-filter': 'all',
      'aria-pressed': String(session.reviewFilter === 'all')
    });
    allBtn.textContent = `${t(UI_STRINGS.exam.filterAllLabel, script)} (${graded.total})`;
    allBtn.addEventListener('click', () => {
      if (session.reviewFilter === 'all') return;
      session.reviewFilter = 'all';
      render({ focusTarget: 'review-filter-all', preserveScroll: true });
    });

    const wrongBtn = h('button', 'filter-chip exam-filter-chip', {
      type: 'button',
      'data-exam-review-filter': 'wrong',
      'aria-pressed': String(session.reviewFilter === 'wrong')
    });
    wrongBtn.textContent = `${t(UI_STRINGS.exam.filterWrongLabel, script)} (${wrongCount})`;
    wrongBtn.addEventListener('click', () => {
      if (session.reviewFilter === 'wrong') return;
      session.reviewFilter = 'wrong';
      if (wrongCount > 0 && graded.items[session.reviewIndex]?.isCorrect) {
        session.reviewIndex = wrongItems[0].index;
      }
      render({ focusTarget: 'review-filter-wrong', preserveScroll: true });
    });

    filterGroup.append(allBtn, wrongBtn);
    head.append(title, filterGroup);
    panel.appendChild(head);

    const shownItems = session.reviewFilter === 'wrong' ? wrongItems : graded.items;

    if (shownItems.length === 0) {
      const perfectNote = h('p', 'exam-review-perfect-note');
      perfectNote.textContent = t(UI_STRINGS.exam.allCorrectNote, script);
      panel.appendChild(perfectNote);
      return panel;
    }

    // Mreža brojeva 1–20 (ili 1–10 za mini-test) sa ✓ / ✕
    const reviewGrid = h('div', `exam-nav-grid exam-review-grid${session.tasks.length <= 10 ? ' exam-nav-grid--10' : ''}`, {
      role: 'group',
      'aria-label': t(UI_STRINGS.exam.reviewTitle, script)
    });

    for (const item of shownItems) {
      const isSelected = item.index === session.reviewIndex;
      const classes = [
        'exam-nav-btn',
        'exam-review-nav-btn',
        item.isCorrect ? 'is-review-correct' : 'is-review-wrong'
      ];
      if (isSelected) classes.push('is-current');

      const btn = h('button', classes.join(' '), {
        type: 'button',
        'data-exam-review-nav': String(item.index),
        'aria-pressed': String(isSelected),
        'aria-label': `${t(UI_STRINGS.exam.navItemTaskWord, script)} ${item.index + 1} — ${t(
          item.isCorrect
            ? UI_STRINGS.exam.statusCorrect
            : item.isAnswered
              ? UI_STRINGS.exam.statusWrong
              : UI_STRINGS.exam.statusUnanswered,
          script
        )}`
      });

      const numSpan = h('span', 'exam-review-num');
      numSpan.textContent = String(item.index + 1);
      const markSpan = h('span', 'exam-review-mark', { 'aria-hidden': 'true' });
      markSpan.textContent = item.isCorrect ? '✓' : '✕';
      btn.append(numSpan, markSpan);

      btn.addEventListener('click', () => {
        if (session.reviewIndex === item.index) return;
        session.reviewIndex = item.index;
        render({ focusTarget: `review-nav-${item.index}`, preserveScroll: true });
      });

      reviewGrid.appendChild(btn);
    }
    panel.appendChild(reviewGrid);

    // Pun pregled izabranog zadatka
    const selectedItem =
      shownItems.find((it) => it.index === session.reviewIndex) || shownItems[0];
    if (selectedItem) {
      panel.appendChild(buildReviewDetailCard(selectedItem, graded.total, script));
    }

    return panel;
  }

  function buildReviewDetailCard(item, total, script) {
    const task = item.task;
    const domain = DOMAIN_MAP.get(item.domainId) || getDomainFromTask(task);
    const detail = h(
      'article',
      'exam-review-detail',
      domain ? { 'data-domain-color': domain.colorKey } : {}
    );

    const head = h('div', 'exam-review-detail-head');
    const leftMeta = h('div', 'exam-review-detail-meta');

    const numLabel = h('span', 'exam-review-detail-num');
    numLabel.textContent = `${t(UI_STRINGS.exam.taskCounterWord, script)} ${item.index + 1} / ${total}`;
    leftMeta.appendChild(numLabel);

    if (isMultiLevelExam(session.levelId)) {
      const lvlBadge = buildTaskLevelBadge(item.levelId || getTaskLevelId(task), script);
      if (lvlBadge) leftMeta.appendChild(lvlBadge);
    }

    if (domain) {
      const domBadge = h('span', 'exam-domain-badge');
      domBadge.textContent = `${domain.number} · ${t(domain.title, script)}`;
      leftMeta.appendChild(domBadge);
    }

    const statusBadge = h(
      'span',
      `exam-review-status ${item.isCorrect ? 'exam-review-status--ok' : 'exam-review-status--no'}`
    );
    statusBadge.textContent = item.isCorrect
      ? `${t(UI_STRINGS.exam.statusCorrect, script)} ✓`
      : item.isAnswered
        ? `${t(UI_STRINGS.exam.statusWrong, script)} ✕`
        : `${t(UI_STRINGS.exam.statusUnanswered, script)} ✕`;

    head.append(leftMeta, statusBadge);
    detail.appendChild(head);

    // Tekst zadatka
    const promptBox = h('div', 'practice-prompt-box');
    const promptEl = h('p', 'practice-prompt');
    renderPracticeRichText(promptEl, task.prompt, script);
    promptBox.appendChild(promptEl);
    detail.appendChild(promptBox);

    // Vizuelni prikaz sa showSolution = true!
    if (task.visual) {
      const visualNode = buildTaskVisualNode(task, script, true);
      if (visualNode) {
        const visualWrap = h('div', 'practice-visual-box');
        visualWrap.appendChild(visualNode);
        detail.appendChild(visualWrap);
      }
    }

    // Poređenje: Tvoj odgovor vs Tačan odgovor
    const compare = h('div', 'exam-review-compare');
    const unit = task.answer?.unit || '';

    const userBox = h(
      'div',
      `exam-compare-box ${item.isCorrect ? 'exam-compare-box--ok' : 'exam-compare-box--no'}`
    );
    const userLabel = h('span', 'exam-compare-label');
    userLabel.textContent = t(UI_STRINGS.exam.yourAnswerLabel, script);
    const userVal = h('div', 'exam-compare-value');

    if (!item.isAnswered) {
      userVal.textContent = t(UI_STRINGS.exam.unansweredValue, script);
    } else if (task.kind === 'mc4') {
      const optIdx = Array.isArray(task.options)
        ? task.options.findIndex((o) => o.id === item.rawAnswer)
        : -1;
      const letters = script === 'cyrl' ? MC_LETTERS_CYRL : MC_LETTERS_LATN;
      if (optIdx !== -1 && letters[optIdx]) {
        const letterSpan = h('span', 'exam-compare-letter');
        letterSpan.textContent = `${letters[optIdx]} · `;
        userVal.appendChild(letterSpan);
      }
      const txtWrap = h('span');
      renderPracticeRichText(txtWrap, item.normalizedUser || String(item.rawAnswer || ''), script, {
        autoWrapMath: true
      });
      userVal.appendChild(txtWrap);
    } else {
      const shownUser = item.normalizedUser || String(item.rawAnswer || '').trim();
      const txtWrap = h('span');
      renderPracticeRichText(txtWrap, shownUser, script, { autoWrapMath: true });
      userVal.appendChild(txtWrap);
      if (!item.invalidFormat && shouldAppendUnit(shownUser, unit)) {
        appendProtectedUnit(userVal, unit, script);
      }
    }
    userBox.append(userLabel, userVal);

    const expectedBox = h('div', 'exam-compare-box exam-compare-box--expected');
    const expectedLabel = h('span', 'exam-compare-label');
    expectedLabel.textContent = t(UI_STRINGS.exam.correctAnswerLabel, script);
    const expectedVal = h('div', 'exam-compare-value');
    const expWrap = h('span');
    renderPracticeRichText(expWrap, item.expectedDisplay, script, { autoWrapMath: true });
    expectedVal.appendChild(expWrap);
    if (shouldAppendUnit(item.expectedDisplay, unit)) {
      appendProtectedUnit(expectedVal, unit, script);
    }
    expectedBox.append(expectedLabel, expectedVal);

    compare.append(userBox, expectedBox);
    detail.appendChild(compare);

    // Povratna poruka
    if (item.feedback) {
      const fbCard = h(
        'div',
        `practice-feedback-card ${item.isCorrect ? 'practice-feedback-card--correct' : 'practice-feedback-card--wrong'}`
      );
      const fbText = h('p', 'exam-review-feedback-text');
      renderPracticeRichText(fbText, item.feedback, script);
      fbCard.appendChild(fbText);
      detail.appendChild(fbCard);
    }

    // Postupak korak po korak
    if (Array.isArray(task.steps) && task.steps.length > 0) {
      const stepsCard = h('section', 'practice-steps-card');
      const stepsTitle = h('h5', 'practice-steps-title');
      stepsTitle.textContent = t(UI_STRINGS.practice.stepsTitle, script);

      const ol = h('ol', 'practice-steps-list');
      task.steps.forEach((stepText, stepIdx) => {
        const li = h('li', 'practice-step-item');
        const num = h('span', 'practice-step-num', { 'aria-hidden': 'true' });
        num.textContent = String(stepIdx + 1);
        const textSpan = h('span', 'practice-step-text');
        renderPracticeRichText(textSpan, stepText, script);
        li.append(num, textSpan);
        ol.appendChild(li);
      });

      stepsCard.append(stepsTitle, ol);
      detail.appendChild(stepsCard);
    }

    return detail;
  }

  function applyFocus(focusTarget) {
    const root = getRoot();
    if (!root || !focusTarget) return;

    if (focusTarget === 'start-btn') {
      const btn = root.querySelector('[data-exam-start]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'task-heading') {
      const numInput = root.querySelector('#exam-num-input');
      if (numInput) {
        numInput.focus({ preventScroll: true });
        return;
      }
      const heading = root.querySelector('.exam-task-heading');
      if (heading) {
        heading.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'auto') {
      const numInput = root.querySelector('#exam-num-input');
      if (numInput) {
        numInput.focus({ preventScroll: true });
        return;
      }
      const dialog = root.querySelector('.exam-sheet');
      if (dialog) {
        dialog.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'exit-cancel') {
      const btn = root.querySelector('[data-exam-exit-cancel]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'close-btn') {
      const btn = root.querySelector('[data-exam-close]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'pause-btn') {
      const btn = root.querySelector('[data-exam-pause]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'submit-confirm-card') {
      const card = root.querySelector('.exam-inline-confirm--submit');
      if (card) {
        card.focus({ preventScroll: true });
        if (typeof card.scrollIntoView === 'function') {
          card.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
    }

    if (focusTarget === 'submit-ask') {
      const btn = root.querySelector('[data-exam-submit-ask]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'results-title') {
      const heading = root.querySelector('.exam-results-title');
      if (heading) {
        heading.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'script-latn') {
      const btn = root.querySelector('[data-exam-script="latn"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'script-cyrl') {
      const btn = root.querySelector('[data-exam-script="cyrl"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'review-filter-all') {
      const btn = root.querySelector('[data-exam-review-filter="all"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'review-filter-wrong') {
      const btn = root.querySelector('[data-exam-review-filter="wrong"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget.startsWith('review-nav-')) {
      const targetIdx = focusTarget.slice('review-nav-'.length);
      const btn = root.querySelector(`[data-exam-review-nav="${CSS.escape(targetIdx)}"]`);
      if (btn) {
        btn.focus({ preventScroll: true });
      }
    }
  }

  function render({ focusTarget = null, preserveScroll = false } = {}) {
    const root = getRoot();
    if (!root) return;

    renderVersion += 1;

    if (!session) {
      root.replaceChildren();
      return;
    }

    const prevScrollTop = preserveScroll
      ? root.querySelector('.practice-backdrop')?.scrollTop || 0
      : 0;

    const script = getState().script;
    root.replaceChildren();

    const backdrop = h('div', 'practice-backdrop exam-backdrop');
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop && session && session.phase !== 'active') {
        close();
      }
    });

    const dialog = h('section', `practice-sheet exam-sheet exam-sheet--${session.phase}`, {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'exam-dialog-title',
      tabindex: '-1',
      'data-level': session.levelId
    });

    dialog.appendChild(buildHeader(script));

    if (session.phase === 'intro') {
      dialog.appendChild(buildIntroBody(script));
    } else if (session.phase === 'active') {
      dialog.appendChild(buildActiveBody(script));
    } else {
      dialog.appendChild(buildResultsBody(script));
    }

    backdrop.appendChild(dialog);
    root.appendChild(backdrop);

    if (preserveScroll && prevScrollTop > 0) {
      backdrop.scrollTop = prevScrollTop;
    }

    if (focusTarget) {
      applyFocus(focusTarget);
    }
  }

  function syncScript() {
    if (!session) return;
    const activeScriptBtn = document.activeElement?.getAttribute?.('data-exam-script');
    const focusTarget =
      activeScriptBtn === 'latn'
        ? 'script-latn'
        : activeScriptBtn === 'cyrl'
          ? 'script-cyrl'
          : null;
    render({ focusTarget, preserveScroll: true });
  }

  return {
    openExam,
    openBasicExam,
    openIntermediateExam,
    openAdvancedExam,
    openFinalExam,
    openMiniExam,
    close,
    isOpen,
    syncScript
  };
}
