/**
 * Studio za vežbanje (Faza 2) — taktilni radni list za rešavanje zadataka.
 * Isključivo bezbedne DOM operacije (createElement, createElementNS, textContent).
 * Nula innerHTML / outerHTML / insertAdjacentHTML.
 */

import { DOMAINS, LEVELS } from '../../data/curriculum.js';
import { UI_STRINGS } from '../../data/ui-strings.js';
import { t, parseRichSegments } from './transliterate.js';
import { getTopicStatus } from './state.js';
import { createLevelStepsIcon, createUiIcon } from './icons.js';
import {
  generateTopicSession,
  generateLevelSession,
  checkTaskAnswer
} from './tasks/registry.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const TOPIC_SESSION_COUNT = 5;
const LEVEL_SESSION_COUNT = 10;

const MC_LETTERS_LATN = ['A', 'B', 'V', 'G'];
const MC_LETTERS_CYRL = ['А', 'Б', 'В', 'Г'];

const PURE_FRACTION_REGEX = /^(−|-)?(\d+)\/(\d+)$/;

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

/**
 * Renderuje bogat tekst sa [[...]] matematičkim tokenima.
 * Čiste razlomke (npr. 3/4 ili −2/5) prikazuje kao lep štampani razlomak
 * uz pristupačnu `/` oznaku za čitače ekrana i čist textContent.
 */
function renderPracticeRichText(container, text, script = 'latn') {
  container.replaceChildren();
  const segments = parseRichSegments(typeof text === 'string' ? text : '');

  for (const seg of segments) {
    if (seg.type === 'math') {
      const trimmed = seg.value.trim();
      const fracMatch = PURE_FRACTION_REGEX.exec(trimmed);

      if (fracMatch) {
        const wrapper = h('span', 'math-token math-token--frac', { translate: 'no' });
        if (fracMatch[1]) {
          const sign = h('span', 'math-frac-sign');
          sign.textContent = '−';
          wrapper.appendChild(sign);
        }
        const frac = h('span', 'math-frac');
        const num = h('span', 'math-frac-num');
        num.textContent = fracMatch[2];
        const srSlash = h('span', 'sr-only');
        srSlash.textContent = '/';
        const den = h('span', 'math-frac-den');
        den.textContent = fracMatch[3];
        frac.append(num, srSlash, den);
        wrapper.appendChild(frac);
        container.appendChild(wrapper);
      } else {
        const span = h('span', 'math-token', { translate: 'no' });
        span.textContent = seg.value;
        container.appendChild(span);
      }
    } else {
      const converted = t(seg.value, script);
      container.appendChild(document.createTextNode(converted));
    }
  }
}

/**
 * Formatira ceo broj na brojevnoj pravoj sa pravim minusom (−).
 */
function formatAxisInteger(n) {
  if (n === 0) return '0';
  return n < 0 ? `−${Math.abs(n)}` : String(n);
}

/**
 * Ručno stilizovana SVG brojevna prava za vizuelne zadatke (createElementNS).
 */
function buildNumberLineSvg(visual, script) {
  const min = Number(visual.min);
  const max = Number(visual.max);
  const subdivisions = Math.max(1, Math.floor(Number(visual.subdivisions) || 1));
  const pointValue = Number(visual.pointValue);
  const pointLabel = typeof visual.pointLabel === 'string' && visual.pointLabel ? visual.pointLabel : 'A';

  const width = 640;
  const height = 132;
  const padLeft = 44;
  const padRight = 64;
  const trackWidth = width - padLeft - padRight;
  const axisY = 76;
  const span = max - min || 1;

  const xFor = (val) => padLeft + ((val - min) / span) * trackWidth;

  const ariaLabel = `${t(UI_STRINGS.practice.numberLineAriaPrefix, script)} ${formatAxisInteger(min)} ${t(UI_STRINGS.practice.numberLineAriaTo, script)} ${formatAxisInteger(max)} ${t(UI_STRINGS.practice.numberLineAriaPoint, script)} ${pointLabel}.`;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-number-line-svg',
    role: 'img',
    'aria-label': ariaLabel
  });

  // Suptilna papir-podloga unutar SVG-a
  svg.appendChild(
    svgEl('rect', {
      x: 2,
      y: 2,
      width: width - 4,
      height: height - 4,
      rx: 10,
      fill: '#FFFDF8',
      stroke: '#DDD4C3',
      'stroke-width': 1.5
    })
  );

  // Horizontalna tuš-linija ose sa strelicom na desnom kraju
  const lineStartX = padLeft - 22;
  const lineEndX = width - padRight + 32;
  svg.appendChild(
    svgEl('line', {
      x1: lineStartX,
      y1: axisY,
      x2: lineEndX,
      y2: axisY,
      stroke: '#182026',
      'stroke-width': 2.2,
      'stroke-linecap': 'round'
    })
  );

  // Strelica na desnom kraju
  svg.appendChild(
    svgEl('polyline', {
      points: `${lineEndX - 10},${axisY - 6} ${lineEndX},${axisY} ${lineEndX - 10},${axisY + 6}`,
      fill: 'none',
      stroke: '#182026',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );

  // Manji ravnomerni podeoci (polovine / četvrtine)
  if (subdivisions > 1) {
    for (let i = min; i < max; i += 1) {
      for (let s = 1; s < subdivisions; s += 1) {
        const sx = xFor(i + s / subdivisions);
        svg.appendChild(
          svgEl('line', {
            x1: sx.toFixed(2),
            y1: axisY - 6,
            x2: sx.toFixed(2),
            y2: axisY + 6,
            stroke: '#636F7A',
            'stroke-width': 1.6,
            'stroke-linecap': 'round'
          })
        );
      }
    }
  }

  // Glavni podeoci za cele brojeve od min do max
  for (let i = min; i <= max; i += 1) {
    const x = xFor(i);
    const isZero = i === 0;

    if (isZero) {
      // Blago istaknuta nula
      svg.appendChild(
        svgEl('rect', {
          x: (x - 14).toFixed(2),
          y: axisY + 15,
          width: 28,
          height: 24,
          rx: 5,
          fill: '#E6F0FF',
          stroke: '#1D56B8',
          'stroke-width': 1.4
        })
      );
    }

    svg.appendChild(
      svgEl('line', {
        x1: x.toFixed(2),
        y1: isZero ? axisY - 14 : axisY - 10,
        x2: x.toFixed(2),
        y2: isZero ? axisY + 14 : axisY + 10,
        stroke: isZero ? '#1D56B8' : '#182026',
        'stroke-width': isZero ? 2.8 : 2.2,
        'stroke-linecap': 'round'
      })
    );

    svg.appendChild(
      svgEl(
        'text',
        {
          x: x.toFixed(2),
          y: axisY + 32,
          'text-anchor': 'middle',
          fill: isZero ? '#174391' : '#182026',
          'font-family': 'IBM Plex Mono, monospace',
          'font-size': isZero ? 16 : 15,
          'font-weight': 700
        },
        formatAxisInteger(i)
      )
    );
  }

  // Precizno pozicionirana tačka A (pointValue)
  const px = xFor(pointValue);

  // Kratka vodilja od oznake do tačke
  svg.appendChild(
    svgEl('line', {
      x1: px.toFixed(2),
      y1: axisY - 22,
      x2: px.toFixed(2),
      y2: axisY - 9,
      stroke: '#C8432E',
      'stroke-width': 1.8,
      'stroke-dasharray': '2.5 2.5',
      'stroke-linecap': 'round'
    })
  );

  // Oznaka tačke u malom papir-pečatu iznad tačke
  svg.appendChild(
    svgEl('rect', {
      x: (px - 15).toFixed(2),
      y: axisY - 52,
      width: 30,
      height: 27,
      rx: 6,
      fill: '#FCEAE6',
      stroke: '#182026',
      'stroke-width': 2
    })
  );

  svg.appendChild(
    svgEl(
      'text',
      {
        x: px.toFixed(2),
        y: axisY - 33,
        'text-anchor': 'middle',
        fill: '#9E3120',
        'font-family': 'Bitter, Georgia, serif',
        'font-size': 16,
        'font-weight': 800
      },
      pointLabel
    )
  );

  // Jarki tuš-kružić sa tamnim okvirom i belim centrom
  svg.appendChild(
    svgEl('circle', {
      cx: px.toFixed(2),
      cy: axisY,
      r: 8,
      fill: '#C8432E',
      stroke: '#182026',
      'stroke-width': 2.2
    })
  );

  svg.appendChild(
    svgEl('circle', {
      cx: px.toFixed(2),
      cy: axisY,
      r: 2.7,
      fill: '#FFFDF8'
    })
  );

  return svg;
}

/**
 * Pronalazi metapodatke (oblast, nivo, tema, indeks teme) za zadati topicId.
 */
function findTopicMeta(topicId) {
  for (const domain of DOMAINS) {
    for (const level of LEVELS) {
      const levelData = domain.levels[level.id];
      const idx = levelData.topics.findIndex((item) => item.id === topicId);
      if (idx !== -1) {
        return {
          domain,
          level,
          levelCode: levelData.code,
          topic: levelData.topics[idx],
          topicIndex: idx + 1
        };
      }
    }
  }
  return null;
}

function findDomainLevelMeta(domainId, levelId) {
  const domain = DOMAINS.find((d) => d.id === domainId);
  const level = LEVELS.find((l) => l.id === levelId);
  if (!domain || !level) return null;
  const levelData = domain.levels[level.id];
  if (!levelData) return null;
  return {
    domain,
    level,
    levelCode: levelData.code
  };
}

/**
 * Proverava da li expectedDisplay već sadrži mernu jedinicu da izbegnemo dupliranje (npr. "25% %").
 */
function shouldAppendUnit(expectedDisplay, unit) {
  if (!unit || typeof unit !== 'string') return false;
  const cleanUnit = unit.trim().toLowerCase();
  if (!cleanUnit) return false;
  const plainDisplay = String(expectedDisplay || '')
    .replace(/\[\[|\]\]/g, '')
    .trim()
    .toLowerCase();
  return !plainDisplay.endsWith(cleanUnit);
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

/**
 * Kreira kontroler za modalni Studio za vežbanje.
 */
export function createPracticeController(callbacks) {
  const {
    getState,
    onScriptChange,
    onRecordPractice,
    onSetTopicStatus,
    onAnnounce
  } = callbacks;

  let session = null;
  let triggerEl = null;
  let triggerSelector = null;
  let keydownBound = false;

  function getRoot() {
    return document.getElementById('practice-modal-root');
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

  function isOpen() {
    return session !== null;
  }

  function getCurrentTask() {
    if (!session || session.finished) return null;
    return session.tasks[session.currentIndex] || null;
  }

  function countCorrectSoFar() {
    if (!session) return 0;
    return session.results.reduce((acc, item) => acc + (item.isCorrect ? 1 : 0), 0);
  }

  function canCheckCurrentTask() {
    const task = getCurrentTask();
    if (!task || session.checkedResult) return false;
    if (task.kind === 'mc4') {
      return Boolean(session.selectedOptionId);
    }
    if (task.kind === 'num') {
      return session.inputValue.trim().length > 0;
    }
    return false;
  }

  function startSession(config) {
    const tasks =
      config.mode === 'topic'
        ? generateTopicSession(config.topic.id, TOPIC_SESSION_COUNT)
        : generateLevelSession(config.domain.id, config.level.id, LEVEL_SESSION_COUNT);

    if (!tasks || tasks.length === 0) return;

    session = {
      mode: config.mode,
      domain: config.domain,
      level: config.level,
      levelCode: config.levelCode,
      topic: config.topic || null,
      topicIndex: config.topicIndex || null,
      tasks,
      currentIndex: 0,
      selectedOptionId: null,
      inputValue: '',
      hintOpen: false,
      checkedResult: null,
      results: [],
      finished: false,
      recorded: false,
      statusApplied: null
    };

    document.body.classList.add('practice-modal-open');
    setBackgroundInert(true);

    if (!keydownBound) {
      document.addEventListener('keydown', handleKeydown);
      keydownBound = true;
    }

    render({ focusTarget: 'auto' });

    const script = getState().script;
    const titleText =
      session.mode === 'topic'
        ? t(session.topic.title, script)
        : `${t(UI_STRINGS.practice.mixedTitlePrefix, script)} · ${t(session.level.name, script)}`;
    onAnnounce(`${t(UI_STRINGS.practice.dialogLabel, script)}: ${titleText}`);
  }

  function openTopicSession(topicId, sourceEl = null) {
    const meta = findTopicMeta(topicId);
    if (!meta) return;
    triggerEl = sourceEl || document.activeElement;
    triggerSelector = `[data-practice-topic="${CSS.escape(topicId)}"]`;
    startSession({
      mode: 'topic',
      domain: meta.domain,
      level: meta.level,
      levelCode: meta.levelCode,
      topic: meta.topic,
      topicIndex: meta.topicIndex
    });
  }

  function openLevelSession(domainId, levelId, sourceEl = null) {
    const meta = findDomainLevelMeta(domainId, levelId);
    if (!meta) return;
    triggerEl = sourceEl || document.activeElement;
    triggerSelector = `[data-practice-level="${CSS.escape(`${domainId}:${levelId}`)}"]`;
    startSession({
      mode: 'level',
      domain: meta.domain,
      level: meta.level,
      levelCode: meta.levelCode,
      topic: null,
      topicIndex: null
    });
  }

  function close() {
    if (!session) return;
    session = null;

    const root = getRoot();
    if (root) {
      root.replaceChildren();
    }

    document.body.classList.remove('practice-modal-open');
    setBackgroundInert(false);

    if (keydownBound) {
      document.removeEventListener('keydown', handleKeydown);
      keydownBound = false;
    }

    // Vrati fokus na dugme koje je otvorilo vežbu (ili sveže re-renderovano dugme ako se DOM menjao)
    const fallbackEl = triggerSelector ? document.querySelector(triggerSelector) : null;
    const targetToFocus = triggerEl && triggerEl.isConnected ? triggerEl : fallbackEl;
    triggerEl = null;
    triggerSelector = null;

    if (targetToFocus && typeof targetToFocus.focus === 'function') {
      targetToFocus.focus({ preventScroll: true });
    }
  }

  function checkCurrentAnswer() {
    const task = getCurrentTask();
    if (!task || session.checkedResult) return;

    const rawAnswer = task.kind === 'mc4' ? session.selectedOptionId : session.inputValue;
    if (task.kind === 'mc4' && !rawAnswer) return;
    if (task.kind === 'num' && String(rawAnswer).trim() === '') return;

    const result = checkTaskAnswer(task, rawAnswer);
    session.checkedResult = result;
    session.results.push({
      taskId: task.id,
      topicId: task.topicId,
      isCorrect: result.isCorrect
    });

    render({ focusTarget: 'next-btn' });

    const script = getState().script;
    const praise = UI_STRINGS.practice.correctPraises[session.currentIndex % UI_STRINGS.practice.correctPraises.length];
    onAnnounce(
      result.isCorrect
        ? t(praise, script)
        : `${t(UI_STRINGS.practice.wrongTitlePrefix, script)} ${t(result.expectedDisplay, script)}`
    );
  }

  function finishSession() {
    session.finished = true;

    if (!session.recorded) {
      session.recorded = true;
      const entries = [];

      if (session.mode === 'topic' && session.topic) {
        entries.push({
          topicId: session.topic.id,
          correct: countCorrectSoFar(),
          total: session.tasks.length
        });
      } else {
        // Grupisanje rezultata po pojedinačnim temama za mešovitu sesiju
        const grouped = new Map();
        for (const r of session.results) {
          const prev = grouped.get(r.topicId) || { topicId: r.topicId, correct: 0, total: 0 };
          prev.total += 1;
          if (r.isCorrect) prev.correct += 1;
          grouped.set(r.topicId, prev);
        }
        for (const entry of grouped.values()) {
          entries.push(entry);
        }
      }

      if (entries.length > 0 && typeof onRecordPractice === 'function') {
        onRecordPractice(entries);
      }
    }

    render({ focusTarget: 'summary' });

    const script = getState().script;
    onAnnounce(
      `${t(UI_STRINGS.practice.summaryTitle, script)} ${countCorrectSoFar()} / ${session.tasks.length}`
    );
  }

  function goToNextTask() {
    if (!session || !session.checkedResult) return;
    if (session.currentIndex + 1 >= session.tasks.length) {
      finishSession();
      return;
    }

    session.currentIndex += 1;
    session.selectedOptionId = null;
    session.inputValue = '';
    session.hintOpen = false;
    session.checkedResult = null;
    render({ focusTarget: 'auto' });
  }

  function restartRound() {
    if (!session) return;
    startSession({
      mode: session.mode,
      domain: session.domain,
      level: session.level,
      levelCode: session.levelCode,
      topic: session.topic,
      topicIndex: session.topicIndex
    });
  }

  function selectMcOption(optionId) {
    const task = getCurrentTask();
    if (!task || task.kind !== 'mc4' || session.checkedResult) return;
    session.selectedOptionId = optionId;

    // Ažuriraj selekciju i stanje dugmeta „Proveri“ bez punog rušenja DOM-a
    const root = getRoot();
    if (!root) return;
    const buttons = root.querySelectorAll('[data-practice-option]');
    for (const btn of buttons) {
      const isSelected = btn.getAttribute('data-practice-option') === optionId;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.classList.toggle('is-selected', isSelected);
    }

    const checkBtn = root.querySelector('[data-practice-check]');
    if (checkBtn) {
      checkBtn.disabled = false;
    }
  }

  function handleKeydown(event) {
    if (!session) return;

    const root = getRoot();
    const dialog = root?.querySelector('.practice-sheet');

    // Escape zatvara modal
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    // Focus trap (Tab / Shift+Tab ostaje unutar modala)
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

    if (session.finished) return;
    const task = getCurrentTask();
    if (!task) return;

    const activeTag = document.activeElement?.tagName;
    const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

    // Tasteri 1–4 biraju opciju u mc4 dok odgovor nije proveren
    if (
      task.kind === 'mc4' &&
      !session.checkedResult &&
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
        const optBtn = root?.querySelector(`[data-practice-option="${CSS.escape(optId)}"]`);
        if (optBtn) optBtn.focus({ preventScroll: true });
        return;
      }
    }

    // Enter proverava odgovor ili prelazi na sledeći zadatak
    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
      // Ne presreći Enter ako je fokus na pomoćnom dugmetu (Zatvori, Nagoveštaj, Pismo)
      if (
        document.activeElement &&
        document.activeElement.matches(
          '[data-practice-close], [data-practice-hint], [data-practice-script], [data-practice-mark-status]'
        )
      ) {
        return;
      }

      if (!session.checkedResult) {
        if (canCheckCurrentTask()) {
          event.preventDefault();
          checkCurrentAnswer();
        }
      } else {
        event.preventDefault();
        goToNextTask();
      }
    }
  }

  /**
   * Gradi zaglavlje sesije (oznaka oblasti/nivoa, naslov, pismo, zatvori, progres-traka).
   */
  function buildHeader(script) {
    const header = h('header', 'practice-header');

    const topRow = h('div', 'practice-header-top');

    const metaWrap = h('div', 'practice-header-meta');
    const codeBadge = h('span', 'practice-code-badge');
    codeBadge.append(
      createLevelStepsIcon(session.level.steps, 'level-steps-svg'),
      document.createTextNode(`${session.levelCode} · ${t(session.level.name, script)}`)
    );

    const title = h('h2', 'practice-title', { id: 'practice-dialog-title' });
    if (session.mode === 'topic' && session.topic) {
      renderPracticeRichText(title, session.topic.title, script);
    } else {
      title.textContent = `${t(UI_STRINGS.practice.mixedTitlePrefix, script)} · ${t(session.level.name, script)}`;
    }
    metaWrap.append(codeBadge, title);

    const rightControls = h('div', 'practice-header-controls');

    // Sinhronizovani prekidač pisma Lat | Ћир
    const scriptGroup = h('div', 'script-switch practice-script-switch', {
      role: 'group',
      'aria-label': t(UI_STRINGS.scriptSwitchLabel, script)
    });

    const latnBtn = h('button', 'script-btn', {
      type: 'button',
      'data-practice-script': 'latn',
      'aria-pressed': String(script === 'latn'),
      lang: 'sr-Latn'
    });
    latnBtn.textContent = 'Lat';
    latnBtn.addEventListener('click', () => {
      if (getState().script !== 'latn') {
        onScriptChange('latn');
        render({ focusTarget: 'script-latn' });
      }
    });

    const cyrlBtn = h('button', 'script-btn', {
      type: 'button',
      'data-practice-script': 'cyrl',
      'aria-pressed': String(script === 'cyrl'),
      lang: 'sr-Cyrl'
    });
    cyrlBtn.textContent = 'Ћир';
    cyrlBtn.addEventListener('click', () => {
      if (getState().script !== 'cyrl') {
        onScriptChange('cyrl');
        render({ focusTarget: 'script-cyrl' });
      }
    });

    scriptGroup.append(latnBtn, cyrlBtn);

    const closeBtn = h('button', 'practice-close-btn', {
      type: 'button',
      'data-practice-close': 'true',
      'aria-label': t(UI_STRINGS.practice.closeAria, script)
    });
    closeBtn.append(
      createUiIcon('close', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.practice.closeBtn, script))
    );
    closeBtn.addEventListener('click', () => close());

    rightControls.append(scriptGroup, closeBtn);
    topRow.append(metaWrap, rightControls);

    // Live progres-traka + brojač tačnih
    const total = session.tasks.length;
    const completedCount = session.finished
      ? total
      : session.checkedResult
        ? session.currentIndex + 1
        : session.currentIndex;
    const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    const correctSoFar = countCorrectSoFar();

    const statusBar = h('div', 'practice-status-bar');
    const counterText = h('span', 'practice-task-counter');
    counterText.textContent = session.finished
      ? `${t(UI_STRINGS.practice.summaryTitle, script)} (${total} / ${total})`
      : `${t(UI_STRINGS.practice.taskCounterWord, script)} ${session.currentIndex + 1} / ${total}`;

    const correctBadge = h('span', 'practice-correct-badge');
    correctBadge.textContent = `${t(UI_STRINGS.practice.correctCounterPrefix, script)} ${correctSoFar}`;

    const barTrack = h('div', 'practice-progress-track', {
      role: 'progressbar',
      'aria-valuemin': '0',
      'aria-valuemax': String(total),
      'aria-valuenow': String(completedCount)
    });
    const barFill = h('div', 'practice-progress-fill');
    barFill.style.width = `${progressPct}%`;
    barTrack.appendChild(barFill);

    statusBar.append(counterText, barTrack, correctBadge);

    header.append(topRow, statusBar);
    return header;
  }

  /**
   * Gradi telo aktivnog zadatka (prompt, opciona brojevna prava, mc4/num unos, nagoveštaj, povratna informacija i koraci).
   */
  function buildTaskBody(task, script) {
    const body = h('div', 'practice-body');

    // U mešovitom režimu prikaži kratku oznaku teme zadatka
    if (session.mode === 'level') {
      const tMeta = findTopicMeta(task.topicId);
      if (tMeta) {
        const topicTag = h('p', 'practice-mixed-topic-tag');
        topicTag.textContent = `${t(UI_STRINGS.practice.topicTagPrefix, script)} 0${tMeta.topicIndex} · ${t(tMeta.topic.title, script)}`;
        body.appendChild(topicTag);
      }
    }

    // Tekst zadatka
    const promptBox = h('div', 'practice-prompt-box');
    const promptEl = h('p', 'practice-prompt');
    renderPracticeRichText(promptEl, task.prompt, script);
    promptBox.appendChild(promptEl);
    body.appendChild(promptBox);

    // Vizuelni prikaz: SVG Brojevna prava
    if (task.visual && task.visual.type === 'number-line') {
      const visualWrap = h('div', 'practice-visual-box');
      visualWrap.appendChild(buildNumberLineSvg(task.visual, script));
      body.appendChild(visualWrap);
    }

    // Prostor za odgovor (mc4 ili num)
    if (task.kind === 'mc4') {
      body.appendChild(buildMc4Input(task, script));
    } else {
      body.appendChild(buildNumInput(task, script));
    }

    // Kartica sa nagoveštajem (pre provere, ako je otvorena)
    if (session.hintOpen && task.hint && !session.checkedResult) {
      const hintCard = h('aside', 'practice-hint-card', { 'aria-live': 'polite' });
      const hintHead = h('p', 'practice-hint-title');
      hintHead.textContent = t(UI_STRINGS.practice.hintCardTitle, script);
      const hintBody = h('p', 'practice-hint-text');
      renderPracticeRichText(hintBody, task.hint, script);
      hintCard.append(hintHead, hintBody);
      body.appendChild(hintCard);
    }

    // Akciona traka (pre provere: Nagoveštaj + Proveri odgovor)
    if (!session.checkedResult) {
      const actionRow = h('div', 'practice-action-row');

      if (task.hint) {
        const hintBtn = h('button', 'btn btn-secondary practice-hint-btn', {
          type: 'button',
          'data-practice-hint': 'true',
          'aria-expanded': String(session.hintOpen)
        });
        hintBtn.append(
          createUiIcon('hint', 'ui-svg'),
          document.createTextNode(
            t(session.hintOpen ? UI_STRINGS.practice.hintHideBtn : UI_STRINGS.practice.hintShowBtn, script)
          )
        );
        hintBtn.addEventListener('click', () => {
          session.hintOpen = !session.hintOpen;
          render({ focusTarget: 'hint-btn' });
        });
        actionRow.appendChild(hintBtn);
      }

      const checkBtn = h('button', 'btn btn-primary practice-check-btn', {
        type: 'button',
        'data-practice-check': 'true'
      });
      checkBtn.disabled = !canCheckCurrentTask();
      checkBtn.append(
        createUiIcon('check', 'ui-svg'),
        document.createTextNode(t(UI_STRINGS.practice.checkBtn, script))
      );
      checkBtn.addEventListener('click', () => checkCurrentAnswer());

      actionRow.appendChild(checkBtn);
      body.appendChild(actionRow);

      // Diskretan savet za prečice na tastaturi (na desktopu)
      const kbTip = h('p', 'practice-kb-tip');
      kbTip.textContent = t(
        task.kind === 'mc4' ? UI_STRINGS.practice.keyboardTipMc : UI_STRINGS.practice.keyboardTipNum,
        script
      );
      body.appendChild(kbTip);
    } else {
      // Povratna traka + koraci rešenja + dugme „Sledeći zadatak →“
      body.appendChild(buildFeedbackAndSteps(task, session.checkedResult, script));
    }

    return body;
  }

  function buildMc4Input(task, script) {
    const letters = script === 'cyrl' ? MC_LETTERS_CYRL : MC_LETTERS_LATN;
    const grid = h('div', 'practice-mc-grid', {
      role: 'group',
      'aria-label': t(UI_STRINGS.practice.mcGroupLabel, script)
    });

    const isChecked = Boolean(session.checkedResult);
    const options = Array.isArray(task.options) ? task.options : [];

    options.forEach((opt, idx) => {
      const isSelected = session.selectedOptionId === opt.id;
      const isCorrectOpt = opt.id === task.correctOptionId;

      let stateClass = '';
      let stateSymbol = '';
      if (isChecked) {
        if (isCorrectOpt) {
          stateClass = 'is-correct';
          stateSymbol = '✓';
        } else if (isSelected && !isCorrectOpt) {
          stateClass = 'is-wrong';
          stateSymbol = '✕';
        } else {
          stateClass = 'is-muted';
        }
      } else if (isSelected) {
        stateClass = 'is-selected';
      }

      const btn = h('button', `practice-mc-btn ${stateClass}`.trim(), {
        type: 'button',
        'data-practice-option': opt.id,
        'aria-pressed': String(isSelected)
      });
      if (isChecked) {
        btn.disabled = true;
      }

      const badge = h('span', 'practice-mc-letter', { 'aria-hidden': 'true' });
      badge.textContent = letters[idx] || String(idx + 1);

      const content = h('span', 'practice-mc-label');
      renderPracticeRichText(content, opt.label, script);

      btn.append(badge, content);

      if (stateSymbol) {
        const mark = h('span', 'practice-mc-mark', { 'aria-hidden': 'true' });
        mark.textContent = stateSymbol;
        btn.appendChild(mark);
      }

      if (!isChecked) {
        btn.addEventListener('click', () => selectMcOption(opt.id));
      }

      grid.appendChild(btn);
    });

    return grid;
  }

  function buildNumInput(task, script) {
    const isChecked = Boolean(session.checkedResult);
    const wrap = h('div', 'practice-num-block');

    const label = h('label', 'practice-num-label', { for: 'practice-num-input' });
    label.textContent = t(UI_STRINGS.practice.inputLabel, script);

    const row = h('div', 'practice-num-row');

    const inputWrap = h(
      'div',
      `practice-num-input-wrap${
        isChecked ? (session.checkedResult.isCorrect ? ' is-correct' : ' is-wrong') : ''
      }`
    );

    const input = h('input', 'practice-num-input', {
      id: 'practice-num-input',
      type: 'text',
      inputmode: 'decimal',
      autocomplete: 'off',
      spellcheck: 'false',
      placeholder: t(task.inputPlaceholder || UI_STRINGS.practice.inputPlaceholderFallback, script)
    });
    input.value = session.inputValue;
    if (isChecked) {
      input.readOnly = true;
      input.setAttribute('aria-readonly', 'true');
    }

    input.addEventListener('input', (event) => {
      if (session.checkedResult) return;
      session.inputValue = event.target.value;
      const checkBtn = getRoot()?.querySelector('[data-practice-check]');
      if (checkBtn) {
        checkBtn.disabled = session.inputValue.trim().length === 0;
      }
    });

    inputWrap.appendChild(input);

    if (isChecked) {
      const mark = h('span', 'practice-num-mark', { 'aria-hidden': 'true' });
      mark.textContent = session.checkedResult.isCorrect ? '✓' : '✕';
      inputWrap.appendChild(mark);
    }

    row.appendChild(inputWrap);

    if (task.answer?.unit) {
      const unitBadge = h('span', 'practice-num-unit');
      unitBadge.textContent = t(task.answer.unit, script);
      row.appendChild(unitBadge);
    }

    wrap.append(label, row);
    return wrap;
  }

  function buildFeedbackAndSteps(task, result, script) {
    const frag = document.createDocumentFragment();
    const isCorrect = result.isCorrect;

    // 1. Povratna kartica (zelena za tačno / terakota za netačno)
    const fbCard = h(
      'div',
      `practice-feedback-card ${isCorrect ? 'practice-feedback-card--correct' : 'practice-feedback-card--wrong'}`,
      { role: 'status', 'aria-live': 'polite' }
    );

    const fbHead = h('div', 'practice-feedback-head');
    const fbIcon = h('span', 'practice-feedback-icon', { 'aria-hidden': 'true' });
    fbIcon.textContent = isCorrect ? '✓' : '✕';

    const fbHeading = h('p', 'practice-feedback-title');
    if (isCorrect) {
      const praises = UI_STRINGS.practice.correctPraises;
      const praiseText = praises[session.currentIndex % praises.length];
      fbHeading.textContent = t(praiseText, script);
    } else {
      fbHeading.appendChild(document.createTextNode(`${t(UI_STRINGS.practice.wrongTitlePrefix, script)} `));
      const ansSpan = h('span', 'practice-feedback-expected');
      renderPracticeRichText(ansSpan, result.expectedDisplay, script);
      fbHeading.appendChild(ansSpan);
      if (shouldAppendUnit(result.expectedDisplay, task.answer?.unit)) {
        fbHeading.appendChild(document.createTextNode(` ${t(task.answer.unit, script)}`));
      }
      fbHeading.appendChild(document.createTextNode('.'));
    }

    fbHead.append(fbIcon, fbHeading);
    fbCard.appendChild(fbHead);

    if (isCorrect) {
      const ansLine = h('p', 'practice-feedback-detail');
      ansLine.appendChild(document.createTextNode(`${t(UI_STRINGS.practice.correctAnswerLabel, script)} `));
      const ansVal = h('span');
      renderPracticeRichText(ansVal, result.expectedDisplay, script);
      ansLine.appendChild(ansVal);
      if (shouldAppendUnit(result.expectedDisplay, task.answer?.unit)) {
        ansLine.appendChild(document.createTextNode(` ${t(task.answer.unit, script)}`));
      }
      fbCard.appendChild(ansLine);
    } else if (result.feedback) {
      const noteLine = h('p', 'practice-feedback-detail');
      renderPracticeRichText(noteLine, result.feedback, script);
      fbCard.appendChild(noteLine);
    }

    frag.appendChild(fbCard);

    // 2. Korak-po-korak objašnjenje
    if (Array.isArray(task.steps) && task.steps.length > 0) {
      const stepsCard = h('section', 'practice-steps-card');
      const stepsTitle = h('h3', 'practice-steps-title');
      stepsTitle.textContent = t(UI_STRINGS.practice.stepsTitle, script);

      const ol = h('ol', 'practice-steps-list');
      task.steps.forEach((stepText, idx) => {
        const li = h('li', 'practice-step-item');
        const num = h('span', 'practice-step-num', { 'aria-hidden': 'true' });
        num.textContent = String(idx + 1);
        const textSpan = h('span', 'practice-step-text');
        renderPracticeRichText(textSpan, stepText, script);
        li.append(num, textSpan);
        ol.appendChild(li);
      });

      stepsCard.append(stepsTitle, ol);
      frag.appendChild(stepsCard);
    }

    // 3. Dugme „Sledeći zadatak →“ ili „Pogledaj rezultat“
    const nextRow = h('div', 'practice-action-row practice-action-row--end');
    const isLast = session.currentIndex + 1 >= session.tasks.length;

    const nextBtn = h('button', 'btn btn-primary practice-next-btn', {
      type: 'button',
      'data-practice-next': 'true'
    });
    nextBtn.append(
      document.createTextNode(
        t(isLast ? UI_STRINGS.practice.finishBtn : UI_STRINGS.practice.nextBtn, script)
      ),
      createUiIcon('arrow-right', 'ui-svg')
    );
    nextBtn.addEventListener('click', () => goToNextTask());

    nextRow.appendChild(nextBtn);
    frag.appendChild(nextRow);

    return frag;
  }

  /**
   * Gradi završni ekran rezultata sesije.
   */
  function buildSummaryBody(script) {
    const body = h('div', 'practice-body practice-summary');

    const total = session.tasks.length;
    const correct = countCorrectSoFar();
    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;

    let msgKey = 'keepGoing';
    let tone = 'keep';
    if (percent === 100) {
      msgKey = 'perfect';
      tone = 'high';
    } else if (percent >= 80) {
      msgKey = 'great';
      tone = 'high';
    } else if (percent >= 60) {
      msgKey = 'good';
      tone = 'mid';
    }

    const stamp = h('div', `practice-stamp practice-stamp--${tone}`);
    const stampScore = h('div', 'practice-stamp-score');
    stampScore.textContent = `${correct} / ${total}`;
    const stampPct = h('div', 'practice-stamp-pct');
    stampPct.textContent = `${percent}% ${t(UI_STRINGS.practice.accuracyLabel, script)}`;
    stamp.append(stampScore, stampPct);

    const heading = h('h3', 'practice-summary-title', { tabindex: '-1' });
    heading.textContent = t(UI_STRINGS.practice.summaryTitle, script);

    const msg = h('p', 'practice-summary-msg');
    msg.textContent = t(UI_STRINGS.practice.summaryMessages[msgKey], script);

    const sub = h('p', 'practice-summary-sub');
    sub.textContent = t(
      session.mode === 'topic'
        ? UI_STRINGS.practice.summarySubtitleTopic
        : UI_STRINGS.practice.summarySubtitleLevel,
      script
    );

    // Vizuelna traka rezultata po zadacima (1 ✓, 2 ✕, ...)
    const dotsRow = h('div', 'practice-summary-dots', {
      'aria-label': `${correct} / ${total}`
    });
    session.results.forEach((res, idx) => {
      const chip = h(
        'span',
        `practice-result-chip ${res.isCorrect ? 'practice-result-chip--ok' : 'practice-result-chip--no'}`
      );
      chip.textContent = `${idx + 1} ${res.isCorrect ? '✓' : '✕'}`;
      dotsRow.appendChild(chip);
    });

    body.append(stamp, heading, msg, sub, dotsRow);

    // Ponuda za ažuriranje statusa teme u ček-listi (samo kod vežbe pojedinačne teme)
    if (session.mode === 'topic' && session.topic) {
      const currentStatus = getTopicStatus(getState(), session.topic.id);

      if (session.statusApplied === 'mastered') {
        const donePill = h('p', 'practice-status-applied practice-status-applied--mastered');
        donePill.textContent = t(UI_STRINGS.practice.markMasteredDone, script);
        body.appendChild(donePill);
      } else if (session.statusApplied === 'practicing') {
        const donePill = h('p', 'practice-status-applied practice-status-applied--practicing');
        donePill.textContent = t(UI_STRINGS.practice.markPracticingDone, script);
        body.appendChild(donePill);
      } else if (percent >= 80 && currentStatus !== 'mastered') {
        const markBtn = h('button', 'btn practice-mark-status-btn practice-mark-status-btn--mastered', {
          type: 'button',
          'data-practice-mark-status': 'mastered'
        });
        markBtn.textContent = t(UI_STRINGS.practice.markMasteredBtn, script);
        markBtn.addEventListener('click', () => {
          session.statusApplied = 'mastered';
          onSetTopicStatus(session.topic.id, 'mastered');
          render({ focusTarget: 'new-round' });
        });
        body.appendChild(markBtn);
      } else if (percent < 80 && currentStatus === 'todo') {
        const markBtn = h('button', 'btn practice-mark-status-btn practice-mark-status-btn--practicing', {
          type: 'button',
          'data-practice-mark-status': 'practicing'
        });
        markBtn.textContent = t(UI_STRINGS.practice.markPracticingBtn, script);
        markBtn.addEventListener('click', () => {
          session.statusApplied = 'practicing';
          onSetTopicStatus(session.topic.id, 'practicing');
          render({ focusTarget: 'new-round' });
        });
        body.appendChild(markBtn);
      }
    }

    // Glavna dugmad na kraju sesije
    const actions = h('div', 'practice-summary-actions');

    const newRoundBtn = h('button', 'btn btn-primary', {
      type: 'button',
      'data-practice-new-round': 'true'
    });
    newRoundBtn.append(
      createUiIcon('reset', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.practice.newRoundBtn, script))
    );
    newRoundBtn.addEventListener('click', () => restartRound());

    const backBtn = h('button', 'btn btn-secondary', {
      type: 'button',
      'data-practice-back': 'true'
    });
    backBtn.append(
      createUiIcon('arrow-left', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.practice.backToMapBtn, script))
    );
    backBtn.addEventListener('click', () => close());

    actions.append(newRoundBtn, backBtn);
    body.appendChild(actions);

    return body;
  }

  function applyFocus(focusTarget) {
    const root = getRoot();
    if (!root) return;

    if (focusTarget === 'next-btn') {
      const nextBtn = root.querySelector('[data-practice-next]');
      if (nextBtn) {
        nextBtn.focus({ preventScroll: false });
        return;
      }
    }

    if (focusTarget === 'hint-btn') {
      const hintBtn = root.querySelector('[data-practice-hint]');
      if (hintBtn) {
        hintBtn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'script-latn') {
      const btn = root.querySelector('[data-practice-script="latn"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'script-cyrl') {
      const btn = root.querySelector('[data-practice-script="cyrl"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'new-round') {
      const btn = root.querySelector('[data-practice-new-round]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'summary') {
      const heading = root.querySelector('.practice-summary-title');
      if (heading) {
        heading.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'auto') {
      const numInput = root.querySelector('#practice-num-input');
      if (numInput && !numInput.readOnly) {
        numInput.focus({ preventScroll: true });
        return;
      }
      const dialog = root.querySelector('.practice-sheet');
      if (dialog) {
        dialog.focus({ preventScroll: true });
      }
    }
  }

  function render({ focusTarget = null } = {}) {
    const root = getRoot();
    if (!root) return;

    if (!session) {
      root.replaceChildren();
      return;
    }

    const script = getState().script;
    root.replaceChildren();

    const backdrop = h('div', 'practice-backdrop');
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        close();
      }
    });

    const dialog = h('section', 'practice-sheet', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'practice-dialog-title',
      tabindex: '-1',
      'data-domain-color': session.domain.colorKey,
      'data-level': session.level.id
    });

    dialog.appendChild(buildHeader(script));

    if (session.finished) {
      dialog.appendChild(buildSummaryBody(script));
    } else {
      const task = getCurrentTask();
      if (task) {
        dialog.appendChild(buildTaskBody(task, script));
      }
    }

    backdrop.appendChild(dialog);
    root.appendChild(backdrop);

    if (focusTarget) {
      applyFocus(focusTarget);
    }
  }

  function syncScript() {
    if (!session) return;
    render({ focusTarget: null });
  }

  return {
    openTopicSession,
    openLevelSession,
    close,
    isOpen,
    syncScript
  };
}
