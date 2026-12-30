/**
 * Glavni ulazni kontroler aplikacije MalaMatura.
 * Povezuje stanje, DOM događaje, transliteraciju i Service Worker.
 */

import { DOMAINS, LEVELS } from '../../data/curriculum.js';
import { UI_STRINGS } from '../../data/ui-strings.js';
import {
  loadState,
  saveState,
  setTopicStatus,
  cycleTopicStatus,
  recordPracticeResult,
  recordExamResult,
  resetProgress,
  computeStats,
  getTopicStatus
} from './state.js';
import { t } from './transliterate.js';
import { registerBrojeviBasicTasks } from './tasks/brojevi-basic.js';
import { registerAlgebraBasicTasks } from './tasks/algebra-basic.js';
import { registerGeometrijaBasicTasks } from './tasks/geometrija-basic.js';
import { registerMerenjeBasicTasks } from './tasks/merenje-basic.js';
import { registerObradaBasicTasks } from './tasks/obrada-basic.js';
import { registerBrojeviIntermediateTasks } from './tasks/brojevi-intermediate.js';
import { registerAlgebraIntermediateTasks } from './tasks/algebra-intermediate.js';
import { registerGeometrijaIntermediateTasks } from './tasks/geometrija-intermediate.js';
import { registerMerenjeIntermediateTasks } from './tasks/merenje-intermediate.js';
import { registerObradaIntermediateTasks } from './tasks/obrada-intermediate.js';
import { registerBrojeviAdvancedTasks } from './tasks/brojevi-advanced.js';
import { registerAlgebraAdvancedTasks } from './tasks/algebra-advanced.js';
import { registerGeometrijaAdvancedTasks } from './tasks/geometrija-advanced.js';
import { registerMerenjeAdvancedTasks } from './tasks/merenje-advanced.js';
import { registerObradaAdvancedTasks } from './tasks/obrada-advanced.js';
import { createPracticeController } from './practice-ui.js';
import { createExamController } from './exam-ui.js';
import { createFormulasController } from './formulas-ui.js';
import { normalizeExamSeed } from './tasks/registry.js';
import {
  renderChromeAndHero,
  renderExplorerControls,
  renderCurriculumStage,
  renderRoadmapSection,
  renderReminderSection,
  renderUtilityAndFooter,
  renderPrintSheet
} from './ui-render.js';

const validDomainIds = DOMAINS.map((d) => d.id);

let state = loadState(validDomainIds);
let resetConfirmOpen = false;
let practiceController = null;
let examController = null;
let formulasController = null;

function announce(message) {
  const live = document.getElementById('a11y-live');
  if (!live) return;
  live.textContent = '';
  window.requestAnimationFrame(() => {
    live.textContent = message;
  });
}

function renderAll({ skipStaticSections = false } = {}) {
  const stats = computeStats(state, DOMAINS, LEVELS);

  renderChromeAndHero(state, stats);
  renderExplorerControls(state, stats);
  renderCurriculumStage(state, stats);

  if (!skipStaticSections) {
    renderRoadmapSection(state);
    renderReminderSection(state);
  }

  renderUtilityAndFooter(state, resetConfirmOpen);
  renderPrintSheet(state, stats);
}

function updateState(patch, { persist = true, skipStaticSections = false } = {}) {
  state = { ...state, ...patch };
  if (persist) {
    saveState(state);
  }
  renderAll({ skipStaticSections });
}

function bindEvents() {
  // 0. Dugme „Formule“ u gornjoj traci
  const topFormulasBtn = document.getElementById('btn-open-formulas');
  if (topFormulasBtn) {
    topFormulasBtn.addEventListener('click', () => {
      if (formulasController) {
        formulasController.openFormulas(null, topFormulasBtn);
      }
    });
  }

  // 1. Prekidač pisma Lat | Ћир
  document.getElementById('script-switch').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-script-target]');
    if (!btn) return;
    const nextScript = btn.getAttribute('data-script-target');
    if (nextScript === state.script) return;
    updateState({ script: nextScript }, { persist: true, skipStaticSections: false });
    if (practiceController) {
      practiceController.syncScript();
    }
    if (examController) {
      examController.syncScript();
    }
    if (formulasController) {
      formulasController.syncScript();
    }
    announce(nextScript === 'cyrl' ? 'Писмо промењено на ћирилицу.' : 'Pismo promenjeno na latinicu.');
  });

  // 2. Klik na oblast iz Hero „Kartice tvoje spremnosti“
  document.getElementById('readiness-card').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-jump-domain]');
    if (!btn) return;
    const domainId = btn.getAttribute('data-jump-domain');
    updateState(
      {
        viewMode: 'domains',
        activeDomain: domainId,
        showAllDomains: false
      },
      { persist: true, skipStaticSections: true }
    );
    const explorer = document.getElementById('oblasti');
    if (explorer) {
      explorer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // 3. Prekidač pogleda (Po oblastima / Po nivoima)
  document.getElementById('mode-switch').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-view-mode]');
    if (!btn) return;
    const nextMode = btn.getAttribute('data-view-mode');
    if (nextMode === state.viewMode) return;
    updateState({ viewMode: nextMode }, { persist: true, skipStaticSections: true });
  });

  // 4. Filter čipovi spremnosti
  document.getElementById('filter-chips').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-filter]');
    if (!btn) return;
    const nextFilter = btn.getAttribute('data-filter');
    if (nextFilter === state.statusFilter) return;
    updateState({ statusFilter: nextFilter }, { persist: true, skipStaticSections: true });
  });

  // 5. Brza pretraga (bez čuvanja u localStorage, bez gubitka fokusa)
  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('input', (event) => {
    state = { ...state, searchQuery: event.target.value };
    const stats = computeStats(state, DOMAINS, LEVELS);
    renderExplorerControls(state, stats);
    renderCurriculumStage(state, stats);
  });

  document.getElementById('search-clear-btn').addEventListener('click', () => {
    state = { ...state, searchQuery: '' };
    const stats = computeStats(state, DOMAINS, LEVELS);
    renderExplorerControls(state, stats);
    renderCurriculumStage(state, stats);
    searchInput.focus();
  });

  // 6. Delegirani klikovi unutar #curriculum-stage
  document.getElementById('curriculum-stage').addEventListener('click', (event) => {
    // 6-0. Otvaranje punog testa (Probna mala matura / Mini-test / Osnovni / Srednji / Napredni)
    const openExamBtn = event.target.closest(
      '[data-open-exam], [data-open-basic-exam], [data-open-intermediate-exam], [data-open-advanced-exam], [data-open-final-exam], [data-open-mini-exam]'
    );
    if (openExamBtn && examController) {
      const levelId =
        openExamBtn.getAttribute('data-open-exam') ||
        (openExamBtn.hasAttribute('data-open-final-exam')
          ? 'final'
          : openExamBtn.hasAttribute('data-open-mini-exam')
            ? 'mini'
            : openExamBtn.hasAttribute('data-open-advanced-exam')
              ? 'advanced'
              : openExamBtn.hasAttribute('data-open-intermediate-exam')
                ? 'intermediate'
                : 'basic');
      examController.openExam(levelId, openExamBtn);
      return;
    }

    // 6a. Izbor oblasti u gornjim indeks-karticama
    const domainTab = event.target.closest('[data-select-domain]');
    if (domainTab) {
      const domainId = domainTab.getAttribute('data-select-domain');
      updateState(
        { activeDomain: domainId, showAllDomains: false },
        { persist: true, skipStaticSections: true }
      );
      return;
    }

    // 6b. Prikaz svih 5 oblasti odjednom / vrati na jednu
    const toggleAll = event.target.closest('[data-toggle-all-domains]');
    if (toggleAll) {
      updateState(
        { showAllDomains: !state.showAllDomains },
        { persist: true, skipStaticSections: true }
      );
      return;
    }

    // 6c. Mobilni tabovi nivoa unutar oblasti
    const mobTab = event.target.closest('[data-mobile-level-tab]');
    if (mobTab) {
      const lvlId = mobTab.getAttribute('data-mobile-level-tab');
      if (lvlId !== state.mobileLevelTab) {
        updateState({ mobileLevelTab: lvlId }, { persist: true, skipStaticSections: true });
      }
      return;
    }

    // 6d. Izbor nivoa u režimu „Po nivoima“
    const levelBtn = event.target.closest('[data-select-level]');
    if (levelBtn) {
      const lvlId = levelBtn.getAttribute('data-select-level');
      if (lvlId !== state.activeLevel) {
        updateState({ activeLevel: lvlId }, { persist: true, skipStaticSections: true });
      }
      return;
    }

    // 6e-1. Otvaranje vežbanja jedne teme (5 zadataka)
    const practiceTopicBtn = event.target.closest('[data-practice-topic]');
    if (practiceTopicBtn && practiceController) {
      const topicId = practiceTopicBtn.getAttribute('data-practice-topic');
      practiceController.openTopicSession(topicId, practiceTopicBtn);
      return;
    }

    // 6e-2. Otvaranje mešovitog vežbanja celog nivoa (10 zadataka)
    const practiceLevelBtn = event.target.closest('[data-practice-level]');
    if (practiceLevelBtn && practiceController) {
      const spec = practiceLevelBtn.getAttribute('data-practice-level') || '';
      const [domainId, levelId] = spec.split(':');
      if (domainId && levelId) {
        practiceController.openLevelSession(domainId, levelId, practiceLevelBtn);
      }
      return;
    }

    // 6e. Ciklično dugme statusa teme (Još nisam -> Vežbam -> Znam)
    const statusBtn = event.target.closest('[data-topic-id]');
    if (statusBtn) {
      const topicId = statusBtn.getAttribute('data-topic-id');
      state = cycleTopicStatus(state, topicId);
      saveState(state);
      const nextStatus = getTopicStatus(state, topicId);
      renderAll({ skipStaticSections: true });

      // Vrati fokus na isto dugme posle re-rendera radi pristupačnosti tastaturom
      const updatedBtn = document.querySelector(`[data-topic-id="${CSS.escape(topicId)}"]`);
      if (updatedBtn) {
        updatedBtn.focus({ preventScroll: true });
      }

      announce(`${t(UI_STRINGS.status[nextStatus], state.script)}`);
      return;
    }

    // 6f. Poništavanje filtera iz praznog stanja
    const resetFiltersBtn = event.target.closest('[data-reset-filters]');
    if (resetFiltersBtn) {
      updateState(
        { statusFilter: 'all', searchQuery: '' },
        { persist: true, skipStaticSections: true }
      );
    }
  });

  // 7. Akciona traka: Štampa + Dvokorak Reset napretka
  document.getElementById('utility-bar-container').addEventListener('click', (event) => {
    if (event.target.closest('[data-action-print]')) {
      window.print();
      return;
    }

    if (event.target.closest('[data-action-reset-ask]')) {
      resetConfirmOpen = true;
      renderUtilityAndFooter(state, resetConfirmOpen);
      return;
    }

    if (event.target.closest('[data-action-reset-cancel]')) {
      resetConfirmOpen = false;
      renderUtilityAndFooter(state, resetConfirmOpen);
      return;
    }

    if (event.target.closest('[data-action-reset-confirm]')) {
      resetConfirmOpen = false;
      state = resetProgress(state);
      saveState(state);
      renderAll({ skipStaticSections: false });
      announce(t(UI_STRINGS.actions.resetDoneLive, state.script));
    }
  });

  // 8. Klik na dugmad testova u Putokazu (Faza 3)
  document.getElementById('plan-razvoja').addEventListener('click', (event) => {
    const openExamBtn = event.target.closest(
      '[data-open-exam], [data-open-basic-exam], [data-open-intermediate-exam], [data-open-advanced-exam], [data-open-final-exam], [data-open-mini-exam]'
    );
    if (openExamBtn && examController) {
      const levelId =
        openExamBtn.getAttribute('data-open-exam') ||
        (openExamBtn.hasAttribute('data-open-final-exam')
          ? 'final'
          : openExamBtn.hasAttribute('data-open-mini-exam')
            ? 'mini'
            : openExamBtn.hasAttribute('data-open-advanced-exam')
              ? 'advanced'
              : openExamBtn.hasAttribute('data-open-intermediate-exam')
                ? 'intermediate'
                : 'basic');
      examController.openExam(levelId, openExamBtn);
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Tiho ignoriši ako okruženje ne dozvoljava SW
      });
    });
  }
}

function openSharedExamFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawTest = (params.get('test') || params.get('exam') || '').trim().toLowerCase();
    const rawSeed = normalizeExamSeed(params.get('kod') || params.get('seed') || '');
    const validExams = new Set(['basic', 'intermediate', 'advanced', 'final', 'mini']);
    if (rawTest && validExams.has(rawTest) && examController) {
      examController.openExam(rawTest, null, rawSeed ? { seed: rawSeed } : {});
    }
  } catch {
    // Tiho ignoriši ako URL parametri nisu dostupni
  }
}

function init() {
  registerBrojeviBasicTasks();
  registerAlgebraBasicTasks();
  registerGeometrijaBasicTasks();
  registerMerenjeBasicTasks();
  registerObradaBasicTasks();
  registerBrojeviIntermediateTasks();
  registerAlgebraIntermediateTasks();
  registerGeometrijaIntermediateTasks();
  registerMerenjeIntermediateTasks();
  registerObradaIntermediateTasks();
  registerBrojeviAdvancedTasks();
  registerAlgebraAdvancedTasks();
  registerGeometrijaAdvancedTasks();
  registerMerenjeAdvancedTasks();
  registerObradaAdvancedTasks();

  formulasController = createFormulasController({
    getState: () => state,
    onScriptChange: (nextScript) => {
      if (nextScript === state.script) return;
      updateState({ script: nextScript }, { persist: true, skipStaticSections: false });
      if (practiceController) practiceController.syncScript();
      if (examController) examController.syncScript();
      if (formulasController) formulasController.syncScript();
      announce(nextScript === 'cyrl' ? 'Писмо промењено на ћирилицу.' : 'Pismo promenjeno na latinicu.');
    },
    onAnnounce: (msg) => announce(msg)
  });

  practiceController = createPracticeController({
    getState: () => state,
    onScriptChange: (nextScript) => {
      if (nextScript === state.script) return;
      updateState({ script: nextScript }, { persist: true, skipStaticSections: false });
      if (examController) {
        examController.syncScript();
      }
      if (formulasController) {
        formulasController.syncScript();
      }
      announce(nextScript === 'cyrl' ? 'Писмо промењено на ћирилицу.' : 'Pismo promenjeno na latinicu.');
    },
    onRecordPractice: (entries) => {
      let nextState = state;
      for (const entry of entries) {
        nextState = recordPracticeResult(nextState, entry.topicId, entry.correct, entry.total);
      }
      state = nextState;
      saveState(state);
      renderAll({ skipStaticSections: true });
    },
    onSetTopicStatus: (topicId, status) => {
      state = setTopicStatus(state, topicId, status);
      saveState(state);
      renderAll({ skipStaticSections: true });
      announce(`${t(UI_STRINGS.status[status], state.script)}`);
    },
    onOpenFormulas: (defaultTab, sourceEl) => {
      if (formulasController) {
        formulasController.openFormulas(defaultTab, sourceEl);
      }
    },
    onAnnounce: (msg) => announce(msg)
  });

  const validCurriculumLevels = new Set(['basic', 'intermediate', 'advanced']);

  examController = createExamController({
    getState: () => state,
    onScriptChange: (nextScript) => {
      if (nextScript === state.script) return;
      updateState({ script: nextScript }, { persist: true, skipStaticSections: false });
      if (practiceController) {
        practiceController.syncScript();
      }
      if (formulasController) {
        formulasController.syncScript();
      }
      announce(nextScript === 'cyrl' ? 'Писмо промењено на ћирилицу.' : 'Pismo promenjeno na latinicu.');
    },
    onRecordExam: ({ levelId, correct, total, scaledPoints, durationSec }) => {
      state = recordExamResult(state, levelId, { correct, total, scaledPoints, durationSec });
      saveState(state);
      renderAll({ skipStaticSections: false });
    },
    onJumpToDomain: (domainId, levelId = null) => {
      if (!domainId || !validDomainIds.includes(domainId)) return;
      const safeLevel = validCurriculumLevels.has(levelId) ? levelId : null;
      updateState(
        {
          viewMode: 'domains',
          activeDomain: domainId,
          ...(safeLevel ? { activeLevel: safeLevel } : {}),
          showAllDomains: false,
          statusFilter: 'all',
          searchQuery: ''
        },
        { persist: true, skipStaticSections: true }
      );
      const explorer = document.getElementById('oblasti');
      if (explorer) {
        explorer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    onAnnounce: (msg) => announce(msg)
  });

  bindEvents();
  renderAll({ skipStaticSections: false });
  openSharedExamFromUrl();
  registerServiceWorker();
}

init();
