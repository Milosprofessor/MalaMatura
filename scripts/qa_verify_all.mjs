#!/usr/bin/env node
/**
 * MalaMatura — Potpuna automatska QA verifikacija (0 spoljnih zavisnosti, čist Node.js ESM).
 * Pokretanje: node scripts/qa_verify_all.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let totalChecks = 0;
let passedChecks = 0;
const failures = [];

function check(label, condition, detail = '') {
  totalChecks += 1;
  if (condition) {
    passedChecks += 1;
    console.log(`  [PASS] ${label}`);
  } else {
    const msg = detail ? `${label} — ${detail}` : label;
    failures.push(msg);
    console.error(`  [FAIL] ${msg}`);
  }
}

function section(title) {
  console.log(`\n=== ${title} ===`);
}

function rel(absPath) {
  return path.relative(ROOT, absPath).split(path.sep).join('/');
}

function existsFile(relPath) {
  const full = path.join(ROOT, relPath);
  return fs.existsSync(full) && fs.statSync(full).isFile();
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function walkFiles(dirRel, extFilter = null) {
  const start = path.join(ROOT, dirRel);
  if (!fs.existsSync(start)) return [];
  const results = [];

  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        if (!extFilter || extFilter.some((ext) => entry.name.endsWith(ext))) {
          results.push(rel(full));
        }
      }
    }
  }

  walk(start);
  return results.sort();
}

function collectDisplayStrings(obj, pathPrefix = '', skipKeys = new Set()) {
  const items = [];
  if (typeof obj === 'string') {
    items.push({ path: pathPrefix, value: obj });
    return items;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      items.push(...collectDisplayStrings(item, `${pathPrefix}[${index}]`, skipKeys));
    });
    return items;
  }
  if (obj && typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj)) {
      if (skipKeys.has(key)) continue;
      const nextPath = pathPrefix ? `${pathPrefix}.${key}` : key;
      items.push(...collectDisplayStrings(val, nextPath, skipKeys));
    }
  }
  return items;
}

function stripJsComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
}

// ============================================================================
// 1. STRUKTURA I GITHUB PAGES KOMPATIBILNOST
// ============================================================================
section('1. Struktura i GitHub Pages kompatibilnost');

const REQUIRED_FILES = [
  '.nojekyll',
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  '.github/workflows/deploy-pages.yml',
  'assets/icon.svg',
  'assets/css/tokens.css',
  'assets/css/base.css',
  'assets/css/components.css',
  'assets/js/app.js',
  'assets/js/icons.js',
  'assets/js/practice-ui.js',
  'assets/js/state.js',
  'assets/js/transliterate.js',
  'assets/js/ui-render.js',
  'assets/js/tasks/registry.js',
  'assets/js/tasks/brojevi-basic.js',
  'data/curriculum.js',
  'data/ui-strings.js'
];

const missingRequired = REQUIRED_FILES.filter((f) => !existsFile(f));
check(
  `Svi obavezni fajlovi postoje (${REQUIRED_FILES.length} fajlova)`,
  missingRequired.length === 0,
  missingRequired.length ? `Nedostaju: ${missingRequired.join(', ')}` : ''
);

// Provera CI workflow-a
const workflowText = existsFile('.github/workflows/deploy-pages.yml')
  ? readText('.github/workflows/deploy-pages.yml')
  : '';
check(
  'CI workflow (.github/workflows/deploy-pages.yml) pokreće node scripts/qa_verify_all.mjs',
  /node\s+scripts\/qa_verify_all\.mjs/.test(workflowText)
);

// Provera manifest.webmanifest
let manifest = null;
let manifestJsonOk = false;
try {
  manifest = JSON.parse(readText('manifest.webmanifest'));
  manifestJsonOk = Boolean(manifest && typeof manifest === 'object');
} catch {
  manifestJsonOk = false;
}
check('manifest.webmanifest je validan JSON', manifestJsonOk);
check(
  'manifest.webmanifest ima start_url: "./" i scope: "./"',
  Boolean(manifest && manifest.start_url === './' && manifest.scope === './'),
  manifest ? `start_url=${JSON.stringify(manifest.start_url)}, scope=${JSON.stringify(manifest.scope)}` : ''
);

if (manifest && Array.isArray(manifest.icons)) {
  const brokenIcons = manifest.icons.filter((ic) => {
    if (!ic || typeof ic.src !== 'string') return true;
    if (ic.src.startsWith('/')) return true;
    const normalized = ic.src.replace(/^\.\//, '');
    return !existsFile(normalized);
  });
  check(
    'Sve ikonice iz manifest.webmanifest koriste relativnu putanju i postoje na disku',
    manifest.icons.length > 0 && brokenIcons.length === 0,
    brokenIcons.length ? `Neispravne ikonice: ${JSON.stringify(brokenIcons)}` : ''
  );
} else {
  check('manifest.webmanifest definiše niz icons', false, 'Polje icons nedostaje ili nije niz');
}

// Provera lokalnih resursa u index.html
const indexHtml = readText('index.html');
const localAttrRegex = /\b(?:href|src)="(\.\/[^"]+)"/g;
const missingHtmlAssets = [];
let attrMatch;
while ((attrMatch = localAttrRegex.exec(indexHtml)) !== null) {
  const target = attrMatch[1].replace(/^\.\//, '').split('#')[0].split('?')[0];
  if (target && !existsFile(target)) {
    missingHtmlAssets.push(attrMatch[1]);
  }
}
check(
  'Svi lokalni href/src fajlovi u index.html postoje na disku',
  missingHtmlAssets.length === 0,
  missingHtmlAssets.length ? `Nedostaju: ${missingHtmlAssets.join(', ')}` : ''
);

// Provera apsolutnih root putanja u HTML, manifest, sw.js, CSS i JS fajlovima
const jsFiles = [...walkFiles('assets/js', ['.js']), ...walkFiles('data', ['.js'])];
const cssFiles = walkFiles('assets/css', ['.css']);
const rootPathTargets = ['index.html', 'manifest.webmanifest', 'sw.js', ...cssFiles, ...jsFiles];

const ROOT_PATH_PATTERNS = [
  { name: 'href="/', regex: /\bhref\s*=\s*["']\/(?!\/)/ },
  { name: 'src="/', regex: /\bsrc\s*=\s*["']\/(?!\/)/ },
  { name: 'url("/', regex: /\burl\(\s*["']?\/(?!\/)/ },
  { name: '"/assets/ ili \'/assets/', regex: /["']\/assets\// },
  { name: '"/data/ ili \'/data/', regex: /["']\/data\// },
  { name: '"/index.html ili "/sw.js', regex: /["']\/(?:index\.html|sw\.js|manifest\.webmanifest)/ },
  { name: 'register(\'/', regex: /register\(\s*["']\// }
];

const rootPathViolations = [];
for (const file of rootPathTargets) {
  const content = readText(file);
  for (const { name, regex } of ROOT_PATH_PATTERNS) {
    if (regex.test(content)) {
      rootPathViolations.push(`${file} (${name})`);
    }
  }
}
check(
  'Nema apsolutnih root putanja (href="/, src="/, \'/assets/...) u HTML/manifest/SW/CSS/JS',
  rootPathViolations.length === 0,
  rootPathViolations.join('; ')
);

// Provera sw.js keš liste (CORE_ASSETS ili APP_SHELL_ASSETS)
const swContent = readText('sw.js');
const cacheArrayMatch = swContent.match(
  /const\s+(?:CORE_ASSETS|APP_SHELL_ASSETS|[A-Z0-9_]*ASSETS)\s*=\s*\[([\s\S]*?)\];/
);
check('sw.js definiše keš listu lokalnih resursa', Boolean(cacheArrayMatch));

if (cacheArrayMatch) {
  const cachedItems = [...cacheArrayMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
  check('sw.js keš lista nije prazna', cachedItems.length > 0);

  const nonRelativeCache = cachedItems.filter((item) => !item.startsWith('./'));
  check(
    'Sve stavke u sw.js keš listi koriste relativne "./" putanje',
    nonRelativeCache.length === 0,
    nonRelativeCache.join(', ')
  );

  const missingCachedFiles = cachedItems.filter((item) => {
    if (item === './') return false;
    const normalized = item.replace(/^\.\//, '');
    return !existsFile(normalized);
  });
  check(
    `Svaki fajl naveden u sw.js keš listi postoji na disku (${cachedItems.length} stavki)`,
    missingCachedFiles.length === 0,
    missingCachedFiles.length ? `Ne postoje: ${missingCachedFiles.join(', ')}` : ''
  );

  const expectedCoreAssets = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/icon.svg',
    ...cssFiles.map((f) => `./${f}`),
    ...jsFiles.map((f) => `./${f}`)
  ];
  const cachedSet = new Set(cachedItems);
  const uncachedCore = expectedCoreAssets.filter((asset) => !cachedSet.has(asset));
  check(
    'Svi ključni lokalni fajlovi (HTML, manifest, SVG, CSS, JS, data, uključujući brojevi-basic.js i practice-ui.js) uključeni su u sw.js keš',
    uncachedCore.length === 0 &&
      cachedSet.has('./assets/js/tasks/brojevi-basic.js') &&
      cachedSet.has('./assets/js/practice-ui.js'),
    uncachedCore.length ? `Nedostaju u sw.js: ${uncachedCore.join(', ')}` : ''
  );
}

// Provera ES modul import/export putanja u assets/js/ i data/
const importRegex = /(?:^|\n)\s*(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
const badImports = [];
let totalImportsChecked = 0;

for (const file of jsFiles) {
  const content = readText(file);
  const fileDir = path.dirname(path.join(ROOT, file));
  let m;
  while ((m = importRegex.exec(content)) !== null) {
    totalImportsChecked += 1;
    const spec = m[1];
    if (!spec.startsWith('./') && !spec.startsWith('../')) {
      badImports.push(`${file} -> ${spec} (nije relativna putanja)`);
      continue;
    }
    if (!spec.endsWith('.js')) {
      badImports.push(`${file} -> ${spec} (nema .js ekstenziju)`);
      continue;
    }
    const resolved = path.resolve(fileDir, spec);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      badImports.push(`${file} -> ${spec} (fajl ne postoji: ${rel(resolved)})`);
    }
  }
}
check(
  `Svi ES modul importi u assets/js/ i data/ koriste validne relativne .js putanje (${totalImportsChecked} importa)`,
  badImports.length === 0,
  badImports.join('; ')
);

// ============================================================================
// 2. SINTAKSA, BEZBEDNOST KODA I PRISTUPAČNOST
// ============================================================================
section('2. Sintaksa, bezbednost koda i pristupačnost');

const allScriptFiles = ['sw.js', ...jsFiles, ...walkFiles('scripts', ['.js', '.mjs'])];
const syntaxErrors = [];
for (const file of allScriptFiles) {
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, file)], { stdio: 'pipe' });
  } catch (err) {
    syntaxErrors.push(`${file}: ${err.stderr ? err.stderr.toString().trim() : err.message}`);
  }
}
check(
  `Svi .js i .mjs fajlovi prolaze node --check (${allScriptFiles.length} fajlova)`,
  syntaxErrors.length === 0,
  syntaxErrors.join(' | ')
);

// Bezbednost: zabranjene DOM injekcije i dinamičko izvršavanje koda
const FORBIDDEN_SECURITY_PATTERNS = [
  { name: 'innerHTML', regex: /\binnerHTML\b/ },
  { name: 'outerHTML', regex: /\bouterHTML\b/ },
  { name: 'insertAdjacentHTML', regex: /\binsertAdjacentHTML\b/ },
  { name: 'document.write(', regex: /\bdocument\.write\s*\(/ },
  { name: 'eval(', regex: /\beval\s*\(/ },
  { name: 'new Function(', regex: /\bnew\s+Function\s*\(/ }
];

const securityViolations = [];
for (const file of ['sw.js', ...jsFiles]) {
  const executableCode = stripJsComments(readText(file));
  for (const { name, regex } of FORBIDDEN_SECURITY_PATTERNS) {
    if (regex.test(executableCode)) {
      securityViolations.push(`${file} sadrži ${name}`);
    }
  }
}
check(
  'Nula innerHTML, outerHTML, insertAdjacentHTML, document.write, eval(, new Function( u izvršnom kodu sw.js, assets/js/ i data/',
  securityViolations.length === 0,
  securityViolations.join('; ')
);

// Nula spoljnih <script src="http..."> (dozvoljen samo Google Fonts CSS <link>)
const externalScripts = [...indexHtml.matchAll(/<script\b[^>]*\bsrc\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map(
  (m) => m[1]
);
check(
  'Nula spoljnih <script src="http..."> u index.html',
  externalScripts.length === 0,
  externalScripts.join(', ')
);

const externalLinks = [...indexHtml.matchAll(/<link\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map(
  (m) => m[1]
);
const disallowedExternalLinks = externalLinks.filter(
  (url) => !url.startsWith('https://fonts.googleapis.com') && !url.startsWith('https://fonts.gstatic.com')
);
check(
  'Svi spoljni <link> resursi u index.html su isključivo Google Fonts',
  disallowedExternalLinks.length === 0,
  disallowedExternalLinks.join(', ')
);

// Osnovna pristupačnost i responzivnost u HTML/CSS
const allCssContent = cssFiles.map((f) => readText(f)).join('\n');
check(
  'HTML ima lang, viewport, skip-link, <main id="main-content">, #practice-modal-root, aria-live i Lat/Ћир dugmad',
  /<html\b[^>]*lang="sr-Latn"/.test(indexHtml) &&
    /<meta\b[^>]*name="viewport"/.test(indexHtml) &&
    /class="skip-link"[^>]*href="#main-content"/.test(indexHtml) &&
    /<main\b[^>]*id="main-content"/.test(indexHtml) &&
    /id="practice-modal-root"/.test(indexHtml) &&
    /id="a11y-live"[^>]*aria-live="polite"/.test(indexHtml) &&
    /id="btn-script-latn"/.test(indexHtml) &&
    /id="btn-script-cyrl"/.test(indexHtml)
);
check(
  'CSS sadrži :focus-visible, prefers-reduced-motion, responzivne prelome i @media print',
  /:focus-visible\b/.test(allCssContent) &&
    /@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(allCssContent) &&
    /@media\s*\(max-width:/.test(allCssContent) &&
    /@media\s+print\b/.test(allCssContent)
);

// ============================================================================
// 3. KURIKULUM, FAZA 2 INTEGRITET, STANJE I PRAVOPIS
// ============================================================================
section('3. Kurikulum, metodika, Faza 2 i pravopis');

const curriculumMod = await import(pathToFileURL(path.join(ROOT, 'data/curriculum.js')).href);
const uiStringsMod = await import(pathToFileURL(path.join(ROOT, 'data/ui-strings.js')).href);
const registryMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/registry.js')).href);
const brojeviBasicMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/brojevi-basic.js')).href);
const stateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/state.js')).href);
const translitMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/transliterate.js')).href);

const { DOMAINS, LEVELS, EXAM_INFO, ALL_TOPICS } = curriculumMod;
const { UI_STRINGS } = uiStringsMod;
const {
  TASKS_PHASE,
  getReadyTopicCount,
  isTasksPhaseReady,
  hasTasksForTopic,
  hasTasksForDomainLevel,
  generateTopicSession,
  generateLevelSession,
  checkTaskAnswer
} = registryMod;
const {
  BROJEVI_BASIC_GENERATORS,
  ALL_BROJEVI_BASIC_GENERATORS,
  registerBrojeviBasicTasks,
  numberToSerbianWords
} = brojeviBasicMod;
const {
  createDefaultState,
  setTopicStatus,
  cycleTopicStatus,
  recordPracticeResult,
  getTopicPracticeStats,
  resetProgress,
  computeStats,
  getTopicStatus
} = stateMod;
const { t, parseRichSegments, normalizeForSearch } = translitMod;

const EXPECTED_DOMAIN_IDS = [
  'brojevi-operacije',
  'algebra-funkcije',
  'geometrija',
  'merenje',
  'obrada-podataka'
];
const EXPECTED_LEVEL_IDS = ['basic', 'intermediate', 'advanced'];

const actualDomainIds = DOMAINS.map((d) => d.id);
check(
  'Tačno 5 zvaničnih ZVKOV oblasti u ispravnom skupu i redosledu',
  DOMAINS.length === 5 &&
    EXPECTED_DOMAIN_IDS.every((id, idx) => actualDomainIds[idx] === id),
  `Dobijeno: ${actualDomainIds.join(', ')}`
);

check(
  'Tačno 3 nivoa težine (basic, intermediate, advanced)',
  LEVELS.length === 3 &&
    EXPECTED_LEVEL_IDS.every((id, idx) => LEVELS[idx].id === id),
  `Dobijeno: ${LEVELS.map((l) => l.id).join(', ')}`
);

const seenTopicIds = new Set();
const curriculumIssues = [];
const phase2StatusIssues = [];
const FORBIDDEN_TASK_KEYS = ['tasks', 'questions', 'exercises', 'problems', 'answers', 'solution', 'options'];
let topicCount = 0;
let readyStatusCount = 0;
let comingSoonStatusCount = 0;

DOMAINS.forEach((domain, dIdx) => {
  const domainNum = dIdx + 1;
  if (!domain.levels || typeof domain.levels !== 'object') {
    curriculumIssues.push(`Oblast ${domain.id} nema polje levels`);
    return;
  }

  EXPECTED_LEVEL_IDS.forEach((lvlId, lIdx) => {
    const levelNum = lIdx + 1;
    const lvlData = domain.levels[lvlId];
    if (!lvlData) {
      curriculumIssues.push(`Oblast ${domain.id} nema nivo ${lvlId}`);
      return;
    }

    const expectedCode = `MA.${levelNum}.${domainNum}`;
    if (!/^MA\.[1-3]\.[1-5]$/.test(lvlData.code) || lvlData.code !== expectedCode) {
      curriculumIssues.push(
        `Oblast ${domain.id} (${lvlId}) ima šifru "${lvlData.code}", očekivano "${expectedCode}"`
      );
    }

    if (typeof lvlData.tip !== 'string' || lvlData.tip.trim().length < 10) {
      curriculumIssues.push(`Oblast ${domain.id} (${lvlId}) nema validan savet nastavnice (tip)`);
    }

    if (!Array.isArray(lvlData.topics) || lvlData.topics.length !== 5) {
      curriculumIssues.push(
        `Oblast ${domain.id} (${lvlId}) ima ${lvlData.topics?.length ?? 0} tema umesto 5`
      );
      return;
    }

    lvlData.topics.forEach((topic, tIdx) => {
      topicCount += 1;
      const expectedId = `${domain.id}:${lvlId}:${tIdx + 1}`;
      if (topic.id !== expectedId) {
        curriculumIssues.push(`Tema ima ID "${topic.id}", očekivano "${expectedId}"`);
      }
      if (seenTopicIds.has(topic.id)) {
        curriculumIssues.push(`Dupliran topic ID: ${topic.id}`);
      }
      seenTopicIds.add(topic.id);

      if (typeof topic.title !== 'string' || topic.title.trim().length === 0) {
        curriculumIssues.push(`Tema ${topic.id} ima prazan naslov`);
      }
      if (typeof topic.grade !== 'string' || topic.grade.trim().length === 0) {
        curriculumIssues.push(`Tema ${topic.id} ima prazan razred`);
      }

      const shouldBeReady = domain.id === 'brojevi-operacije' && lvlId === 'basic';
      if (shouldBeReady) {
        if (topic.taskStatus === 'ready') {
          readyStatusCount += 1;
        } else {
          phase2StatusIssues.push(
            `Tema ${topic.id} ima taskStatus=${JSON.stringify(topic.taskStatus)} (mora "ready")`
          );
        }
      } else {
        if (topic.taskStatus === 'coming_soon') {
          comingSoonStatusCount += 1;
        } else {
          phase2StatusIssues.push(
            `Tema ${topic.id} ima taskStatus=${JSON.stringify(topic.taskStatus)} (mora "coming_soon")`
          );
        }
      }

      for (const badKey of FORBIDDEN_TASK_KEYS) {
        if (badKey in topic) {
          phase2StatusIssues.push(`Tema ${topic.id} u curriculum.js sadrži zabranjeno polje "${badKey}"`);
        }
      }
    });
  });
});

check(
  'Svaka od 5 oblasti ima sva 3 nivoa, po 5 tema (ukupno 75), jedinstvene ID-jeve, naslove, razrede, savete i šifre MA.[1-3].[1-5]',
  topicCount === 75 && seenTopicIds.size === 75 && ALL_TOPICS.length === 75 && curriculumIssues.length === 0,
  curriculumIssues.slice(0, 8).join('; ')
);

check(
  'Faza 2 kurikulum: tačno 5 tema (brojevi-operacije:basic:1..5) ima taskStatus="ready", ostalih 70 ima "coming_soon"',
  readyStatusCount === 5 && comingSoonStatusCount === 70 && phase2StatusIssues.length === 0,
  phase2StatusIssues.slice(0, 8).join('; ')
);

// Faza 2 registracija generatora (idempotentna provera)
registerBrojeviBasicTasks();
registerBrojeviBasicTasks();

const READY_TOPIC_IDS = [
  'brojevi-operacije:basic:1',
  'brojevi-operacije:basic:2',
  'brojevi-operacije:basic:3',
  'brojevi-operacije:basic:4',
  'brojevi-operacije:basic:5'
];
const readyTopicSet = new Set(READY_TOPIC_IDS);

const domainLevelChecksOk = DOMAINS.every((d) =>
  EXPECTED_LEVEL_IDS.every((lvl) => {
    const expected = d.id === 'brojevi-operacije' && lvl === 'basic';
    return hasTasksForDomainLevel(d.id, lvl) === expected;
  })
);
const perTopicHasTasksOk = ALL_TOPICS.every(
  (topic) => hasTasksForTopic(topic.id) === readyTopicSet.has(topic.id)
);

check(
  'Faza 2 registar: registerBrojeviBasicTasks() registruje svih 5 tema, isTasksPhaseReady()===true, hasTasksForDomainLevel tačno za svih 15 kombinacija',
  TASKS_PHASE.currentPhase === 2 &&
    TASKS_PHASE.tasksAvailable === true &&
    getReadyTopicCount() === 5 &&
    isTasksPhaseReady() === true &&
    domainLevelChecksOk &&
    perTopicHasTasksOk,
  `readyCount=${getReadyTopicCount()}, isReady=${isTasksPhaseReady()}, dlOk=${domainLevelChecksOk}, topicOk=${perTopicHasTasksOk}`
);

// Unit testovi za state.js (setTopicStatus, cycleTopicStatus, recordPracticeResult, getTopicPracticeStats, resetProgress)
{
  let st = createDefaultState();
  const s0 = computeStats(st, DOMAINS, LEVELS);
  const sampleId = ALL_TOPICS[0].id;
  const secondId = ALL_TOPICS[1].id;

  const after1 = cycleTopicStatus(st, sampleId);
  const after2 = cycleTopicStatus(after1, sampleId);
  const after3 = cycleTopicStatus(after2, sampleId);
  const sMastered = computeStats(after2, DOMAINS, LEVELS);

  const directMastered = setTopicStatus(st, secondId, 'mastered');
  const directTodo = setTopicStatus(directMastered, secondId, 'todo');
  const invalidIgnored = setTopicStatus(directMastered, secondId, 'invalid_status');

  // Statistika vežbanja
  const emptyStats = getTopicPracticeStats(st, sampleId);
  let withStats = recordPracticeResult(after2, sampleId, 3, 5);
  const stats1 = getTopicPracticeStats(withStats, sampleId);
  withStats = recordPracticeResult(withStats, sampleId, 5, 5);
  const stats2 = getTopicPracticeStats(withStats, sampleId);
  withStats = recordPracticeResult(withStats, sampleId, 2, 5);
  const stats3 = getTopicPracticeStats(withStats, sampleId);

  const afterReset = resetProgress(withStats);
  const sReset = computeStats(afterReset, DOMAINS, LEVELS);
  const statsAfterReset = getTopicPracticeStats(afterReset, sampleId);

  check(
    'state.js: setTopicStatus, cycleTopicStatus, recordPracticeResult, getTopicPracticeStats i resetProgress rade tačno',
    s0.overall.total === 75 &&
      s0.overall.todo === 75 &&
      s0.overall.mastered === 0 &&
      getTopicStatus(after1, sampleId) === 'practicing' &&
      getTopicStatus(after2, sampleId) === 'mastered' &&
      getTopicStatus(after3, sampleId) === 'todo' &&
      !(sampleId in after3.progress) &&
      getTopicStatus(directMastered, secondId) === 'mastered' &&
      getTopicStatus(directTodo, secondId) === 'todo' &&
      !(secondId in directTodo.progress) &&
      invalidIgnored === directMastered &&
      sMastered.overall.mastered === 1 &&
      sMastered.overall.todo === 74 &&
      emptyStats.attempted === 0 &&
      emptyStats.sessionsCompleted === 0 &&
      stats1.attempted === 5 &&
      stats1.correct === 3 &&
      stats1.sessionsCompleted === 1 &&
      stats1.bestCorrect === 3 &&
      stats1.bestTotal === 5 &&
      stats2.attempted === 10 &&
      stats2.correct === 8 &&
      stats2.sessionsCompleted === 2 &&
      stats2.bestCorrect === 5 &&
      stats2.bestTotal === 5 &&
      stats2.lastCorrect === 5 &&
      stats3.attempted === 15 &&
      stats3.correct === 10 &&
      stats3.sessionsCompleted === 3 &&
      stats3.bestCorrect === 5 &&
      stats3.bestTotal === 5 &&
      stats3.lastCorrect === 2 &&
      stats3.lastTotal === 5 &&
      sReset.overall.mastered === 0 &&
      Object.keys(afterReset.progress).length === 0 &&
      Object.keys(afterReset.taskStats).length === 0 &&
      statsAfterReset.attempted === 0 &&
      statsAfterReset.sessionsCompleted === 0
  );
}

// Pravopis i terminologija
const SKIP_META_KEYS = new Set(['id', 'domainId', 'levelId', 'colorKey', 'icon', 'state', 'number', 'taskStatus']);
const allCurriculumStrings = [
  ...collectDisplayStrings(EXAM_INFO, 'EXAM_INFO', SKIP_META_KEYS),
  ...collectDisplayStrings(LEVELS, 'LEVELS', SKIP_META_KEYS),
  ...collectDisplayStrings(DOMAINS, 'DOMAINS', SKIP_META_KEYS)
];
const allUiStrings = collectDisplayStrings(UI_STRINGS, 'UI_STRINGS', SKIP_META_KEYS);
const allTextEntries = [...allCurriculumStrings, ...allUiStrings];
const combinedText = allTextEntries.map((e) => e.value).join('\n');

const decimalDotViolations = [];
for (const entry of allTextEntries) {
  // Ukloni ZVKOV šifre (MA.1.1) i eventualne URL-ove pre provere decimalne tačke
  const cleaned = entry.value
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\bMA\.(?:\d+|x)(?:\.\d+)?\b/g, '');
  const dotMatch = cleaned.match(/\b\d+\.\d+\b/g);
  if (dotMatch) {
    decimalDotViolations.push(`${entry.path}: ${dotMatch.join(', ')}`);
  }
}
check(
  'Pravopis: koristi se decimalni zarez (0,7 i 3,14), bez engleske decimalne tačke u brojevima',
  decimalDotViolations.length === 0 && combinedText.includes('0,7') && combinedText.includes('3,14'),
  decimalDotViolations.join('; ')
);

const hasStubicasti = /stubi[čc]ast/i.test(combinedText);
const hasStupicasti = /stupi[čc]ast/i.test(combinedText) || /stupi[čc]ast/i.test(indexHtml);
check(
  'Terminologija: koristi se „stubičasti“ (nula pojava „stupičasti“)',
  hasStubicasti && !hasStupicasti
);

const EMOJI_REGEX = /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u;
const emojiViolations = [];
for (const entry of allTextEntries) {
  const m = entry.value.match(EMOJI_REGEX);
  if (m) emojiViolations.push(`${entry.path} (${m[0]})`);
}
const htmlVisibleText = indexHtml.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
if (EMOJI_REGEX.test(htmlVisibleText)) {
  emojiViolations.push('index.html');
}
check(
  'Nula emodžija u kurikulumu, UI tekstovima i index.html',
  emojiViolations.length === 0,
  emojiViolations.join('; ')
);

// ============================================================================
// 4. TRANSLITERACIJA (assets/js/transliterate.js)
// ============================================================================
section('4. Transliteracija (Lat <-> Ћир) i zaštita matematičkih simbola');

// 4a. ZVKOV šifre ostaju latinicom
check(
  'Šifre MA.1.1, MA.3.5, MA.x.1, MA.2 ostaju latinicom u ćiriličnom tekstu',
  t('Standard MA.1.1 i napredni MA.3.5 (oblast MA.x.1, nivo MA.2).', 'cyrl') ===
    'Стандард MA.1.1 и напредни MA.3.5 (област MA.x.1, ниво MA.2).'
);

// 4b. Zaštićeni matematički izrazi u [[...]]
const PROTECTED_TOKENS = [
  'y = kx + n',
  '1 dm³ = 1 l',
  '90°',
  '100%',
  'H',
  'h',
  'k',
  'k²',
  'k³',
  'r',
  '2r',
  'π',
  '3,14',
  '×100',
  '×1000',
  'x',
  'y'
];

const tokenFailures = [];
for (const token of PROTECTED_TOKENS) {
  const sample = `Test formula [[${token}]] u zadatku.`;
  const cyr = t(sample, 'cyrl');
  const lat = t(sample, 'latn');
  const expectedCyr = `Тест формула ${token} у задатку.`;
  const expectedLat = `Test formula ${token} u zadatku.`;
  if (cyr !== expectedCyr || lat !== expectedLat || cyr.includes('[[') || cyr.includes(']]')) {
    tokenFailures.push(`[[${token}]] => cyr="${cyr}", lat="${lat}"`);
  }
}
check(
  `Svi matematički tokeni u [[...]] ostaju zaštićeni bez [[ i ]] (${PROTECTED_TOKENS.length} tokena)`,
  tokenFailures.length === 0,
  tokenFailures.join('; ')
);

// 4c. NZD -> НЗД, NZS -> НЗС, digrafi i izuzeci
check(
  'NZD -> НЗД, NZS -> НЗС, ZVKOV -> ЗВКОВ',
  t('Deljivost, NZD i NZS po ZVKOV planu', 'cyrl') === 'Дељивост, НЗД и НЗС по ЗВКОВ плану'
);

check(
  'Digrafi (lj/nj/dž, Lj/Nj/Dž, LJ/NJ/DŽ) i izuzeci (injekcija, konjugovan)',
  t('Ljiljana i Njegoš jedu džem, LJUBAV NJIVA DŽAK, injekcija i konjugovan.', 'cyrl') ===
    'Љиљана и Његош једу џем, ЉУБАВ ЊИВА ЏАК, инјекција и конјугован.'
);

// 4d. SI jedinice sa kvadratom i kubom (regresioni test za m² i dm³)
check(
  'SI jedinice uz broj (10 m², 5 dm³, 2,5 cm², 12 km, 500 ml) ostaju latinicom',
  t('Površina je 10 m², zapremina 5 dm³, list 2,5 cm², put 12 km i boca 500 ml.', 'cyrl') ===
    'Површина је 10 m², запремина 5 dm³, лист 2,5 cm², пут 12 km и боца 500 ml.'
);

// 4e. Normalizacija za pretragu (latinica, ćirilica, ošišana latinica)
check(
  'normalizeForSearch izjednačava latinicu, ćirilicu i ošišanu latinicu',
  normalizeForSearch('Četvorougao') === normalizeForSearch('Четвороугао') &&
    normalizeForSearch('Četvorougao') === normalizeForSearch('cetvorougao') &&
    normalizeForSearch('Đak i džak') === normalizeForSearch('Ђак и џак') &&
    normalizeForSearch('[[y = kx + n]]') === 'y = kx + n'
);

// 4f. Svi tekstovi iz data/curriculum.js i data/ui-strings.js posle konverzije u ćirilicu
const bracketViolations = [];
const unconvertedLatinViolations = [];

for (const entry of allTextEntries) {
  const cyr = t(entry.value, 'cyrl');
  const lat = t(entry.value, 'latn');

  if (cyr.includes('[[') || cyr.includes(']]') || lat.includes('[[') || lat.includes(']]')) {
    bracketViolations.push(`${entry.path}: zaostale [[ ili ]]`);
  }

  // Proveri segmente: za tekstualne (ne-math) segmente ukloni MA.* šifre i URL-ove,
  // pa proveri da nijedno latinično slovo nije ostalo nekonvertovano!
  const segments = parseRichSegments(entry.value);
  for (const seg of segments) {
    if (seg.value.includes('[[') || seg.value.includes(']]')) {
      bracketViolations.push(`${entry.path}: neuparene [[ ili ]] u segmentu`);
    }
    if (seg.type === 'math') continue;

    const convertedSeg = t(seg.value, 'cyrl');
    const withoutAllowed = convertedSeg
      .replace(/https?:\/\/[^\s]+/g, '')
      .replace(/\bMA\.(?:\d+|x)(?:\.\d+)?\b/g, '');

    if (/[A-Za-zČčĆćĐđŠšŽž]/.test(withoutAllowed)) {
      unconvertedLatinViolations.push(`${entry.path} => ${JSON.stringify(convertedSeg)}`);
    }
  }
}

check(
  `Nijedan od ${allTextEntries.length} tekstova iz curriculum.js i ui-strings.js nema zaostale [[ ili ]] zagrade`,
  bracketViolations.length === 0,
  bracketViolations.slice(0, 8).join('; ')
);

check(
  `Svih ${allTextEntries.length} tekstova iz curriculum.js i ui-strings.js potpuno se preslovljava u ćirilicu (0 nekonvertovanih srpskih reči)`,
  unconvertedLatinViolations.length === 0,
  unconvertedLatinViolations.slice(0, 8).join('; ')
);

// ============================================================================
// 5. FAZA 2 STRES-TEST: 1 800 GENERISANIH ZADATAKA, SESIJE I ĆIRILICA
// ============================================================================
section('5. Faza 2 stres-test: 1 800 zadataka (18 arhetipova × 100), matematika i ćirilica');

function intGcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x === 0 ? 1 : x;
}

function isPrimeInt(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d += 1) {
    if (n % d === 0) return false;
  }
  return true;
}

function parseOptionCanonicalKey(label, archetype) {
  const plain = label.replace(/\[\[|\]\]/g, '').trim();

  // Za rastavljanje na proste činioce (3B varijanta 2): poredi kanonsku listu činilaca
  if (archetype === '3B' && plain.includes('·')) {
    return `factors:${plain.replace(/\s+/g, '')}`;
  }

  // Izvuci brojčani/razlomački deo (ukloni jedinice: °C, %, dinara, minuta, sekundi, dana)
  const cleaned = plain
    .replace(/°C$/i, '')
    .replace(/%$/, '')
    .replace(/\s+(?:dinara|minuta|sekundi|dana)$/i, '')
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, '')
    .trim();

  // Razlomak a/b
  const fracM = /^(-?)(\d+)\/(\d+)$/.exec(cleaned);
  if (fracM) {
    const sign = fracM[1] === '-' ? -1 : 1;
    const num = Number(fracM[2]);
    const den = Number(fracM[3]);
    if (den === 0) return `invalid:${plain}`;
    if (num === 0) return 'rat:0/1';
    const g = intGcd(num, den);
    return `rat:${sign < 0 ? '-' : ''}${num / g}/${den / g}`;
  }

  // Ceo ili decimalni broj
  const decM = /^(-?)(\d+)(?:,(\d+))?$/.exec(cleaned);
  if (decM) {
    const sign = decM[1] === '-' ? -1n : 1n;
    const iPart = BigInt(decM[2]);
    const fStr = decM[3] || '';
    const scale = 10n ** BigInt(fStr.length);
    const fPart = fStr ? BigInt(fStr) : 0n;
    let num = sign * (iPart * scale + fPart);
    if (num === 0n) return 'rat:0/1';
    let a = num < 0n ? -num : num;
    let b = scale;
    while (b !== 0n) {
      const r = a % b;
      a = b;
      b = r;
    }
    return `rat:${(num / a).toString()}/${(scale / a).toString()}`;
  }

  return `raw:${plain}`;
}

function hasUnbalancedBrackets(str) {
  if (typeof str !== 'string') return false;
  const openCount = (str.match(/\[\[/g) || []).length;
  const closeCount = (str.match(/\]\]/g) || []).length;
  if (openCount !== closeCount) return true;
  const stripped = str.replace(/\[\[[\s\S]+?\]\]/g, '');
  return stripped.includes('[[') || stripped.includes(']]');
}

// 5a. Provera da brojevi-basic.js ne koristi toFixed() u kodu i ima tačno 18 generatora u 5 tema
const brojeviCodeNoComments = stripJsComments(readText('assets/js/tasks/brojevi-basic.js'));
check(
  'brojevi-basic.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(brojeviCodeNoComments),
  'Pronađeno .toFixed( u assets/js/tasks/brojevi-basic.js'
);

check(
  'BROJEVI_BASIC_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (1A..5C)',
  Object.keys(BROJEVI_BASIC_GENERATORS).length === 5 && ALL_BROJEVI_BASIC_GENERATORS.length === 18,
  `Teme: ${Object.keys(BROJEVI_BASIC_GENERATORS).length}, arhetipovi: ${ALL_BROJEVI_BASIC_GENERATORS.length}`
);

// Brza provera srpskog pretvarača brojeva u reči za rubne slučajeve
check(
  'numberToSerbianWords gramatički tačno ispisuje rubne primere (hiljada/hiljade, ženski rod)',
  numberToSerbianWords(21005) === 'dvadeset jedna hiljada pet' &&
    numberToSerbianWords(22014) === 'dvadeset dve hiljade četrnaest' &&
    numberToSerbianWords(11009) === 'jedanaest hiljada devet' &&
    numberToSerbianWords(305064) === 'trista pet hiljada šezdeset četiri' &&
    numberToSerbianWords(101001) === 'sto jedna hiljada jedan'
);

// 5b. Stres-test: po 100 zadataka iz svakog od 18 arhetipova = 1 800 zadataka
const SAMPLES_PER_ARCHETYPE = 100;
const generatedTasks = [];

const hygieneViolations = [];
const mc4Violations = [];
const numViolations = [];
const archetype1CViolations = [];
const archetype2CViolations = [];
const archetype4CViolations = [];
const mathLogicViolations = [];
const taskCyrillicViolations = [];

for (const gen of ALL_BROJEVI_BASIC_GENERATORS) {
  for (let i = 0; i < SAMPLES_PER_ARCHETYPE; i += 1) {
    const task = gen.generate();
    generatedTasks.push(task);

    // Zbir svih tekstualnih polja zadatka za higijenu i ćiriličnu proveru
    const textFields = [
      { field: 'prompt', value: task.prompt },
      { field: 'hint', value: task.hint },
      { field: 'answer.display', value: task.answer?.display }
    ];
    if (task.inputPlaceholder) {
      textFields.push({ field: 'inputPlaceholder', value: task.inputPlaceholder });
    }
    if (Array.isArray(task.steps)) {
      task.steps.forEach((s, idx) => textFields.push({ field: `steps[${idx}]`, value: s }));
    }
    if (Array.isArray(task.options)) {
      task.options.forEach((opt, idx) => {
        textFields.push({ field: `options[${idx}].label`, value: opt.label });
        if (opt.mistakeNote) {
          textFields.push({ field: `options[${idx}].mistakeNote`, value: opt.mistakeNote });
        }
      });
    }

    // Provera obaveznih polja: hint i steps ne smeju biti prazni
    if (typeof task.prompt !== 'string' || task.prompt.trim().length === 0) {
      hygieneViolations.push(`${task.id}: prazan prompt`);
    }
    if (typeof task.hint !== 'string' || task.hint.trim().length < 5) {
      hygieneViolations.push(`${task.id}: prazan ili prekratak hint`);
    }
    if (!Array.isArray(task.steps) || task.steps.length === 0 || task.steps.some((s) => typeof s !== 'string' || s.trim().length === 0)) {
      hygieneViolations.push(`${task.id}: prazni ili neispravni steps`);
    }

    // Higijena teksta i ćirilična transliteracija
    for (const { field, value } of textFields) {
      if (typeof value !== 'string') {
        hygieneViolations.push(`${task.id}.${field}: nije string (${typeof value})`);
        continue;
      }
      if (/\b(?:NaN|undefined|Infinity)\b/.test(value)) {
        hygieneViolations.push(`${task.id}.${field}: sadrži NaN/undefined/Infinity (${value})`);
      }
      if (/[−-]0(?![,\d])/.test(value)) {
        hygieneViolations.push(`${task.id}.${field}: sadrži −0 (${value})`);
      }
      if (/\b\d+\.\d+\b/.test(value)) {
        hygieneViolations.push(`${task.id}.${field}: engleska decimalna tačka (${value})`);
      }
      if (hasUnbalancedBrackets(value)) {
        hygieneViolations.push(`${task.id}.${field}: neuravnotežene [[ ili ]] (${value})`);
      }
      if (EMOJI_REGEX.test(value)) {
        hygieneViolations.push(`${task.id}.${field}: sadrži emodži (${value})`);
      }

      // Ćirilična transliteracija
      const cyr = t(value, 'cyrl');
      const lat = t(value, 'latn');
      if (cyr.includes('[[') || cyr.includes(']]') || lat.includes('[[') || lat.includes(']]')) {
        taskCyrillicViolations.push(`${task.id}.${field}: zaostale [[ ili ]] posle t()`);
      }
      if (/°Ц/.test(cyr)) {
        taskCyrillicViolations.push(`${task.id}.${field}: pokvareno °Ц u ćirilici (${cyr})`);
      }

      const segs = parseRichSegments(value);
      for (const seg of segs) {
        if (seg.type === 'math') continue;
        const convertedSeg = t(seg.value, 'cyrl');
        if (/[A-Za-zČčĆćĐđŠšŽž]/.test(convertedSeg)) {
          taskCyrillicViolations.push(`${task.id}.${field}: nekonvertovano latinično slovo u "${convertedSeg}"`);
        }
      }
    }

    // Provera mc4
    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema tačno 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        const valueKeys = new Set(task.options.map((o) => parseOptionCanonicalKey(o.label, task.archetype)));
        if (labels.size !== 4) {
          mc4Violations.push(`${task.id}: duplirane labele opcija (${task.options.map((o) => o.label).join(', ')})`);
        }
        if (valueKeys.size !== 4) {
          mc4Violations.push(
            `${task.id}: duplirane matematičke vrednosti opcija (${task.options.map((o) => o.label).join(', ')})`
          );
        }

        const correctRes = checkTaskAnswer(task, task.correctOptionId);
        if (!correctRes.isCorrect) {
          mc4Violations.push(`${task.id}: checkTaskAnswer(correctOptionId) vratio isCorrect=false`);
        }

        const wrongOpts = task.options.filter((o) => o.id !== task.correctOptionId);
        if (wrongOpts.length !== 3) {
          mc4Violations.push(`${task.id}: broj netačnih opcija je ${wrongOpts.length} umesto 3`);
        }
        for (const wOpt of wrongOpts) {
          const wRes = checkTaskAnswer(task, wOpt.id);
          if (wRes.isCorrect !== false) {
            mc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} ocenjena kao tačna`);
          }
          if (typeof wRes.feedback !== 'string' || wRes.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} nema nepraznu povratnu poruku`);
          }
        }
      }
    }

    // Provera num
    if (task.kind === 'num') {
      const disp = task.answer?.display;
      const numVal = task.answer?.numericValue;
      const unit = task.answer?.unit || '';

      if (!Number.isFinite(numVal) || Object.is(numVal, -0)) {
        numViolations.push(`${task.id}: neispravan numericValue (${numVal})`);
      }

      const exactRes = checkTaskAnswer(task, disp);
      if (!exactRes.isCorrect) {
        numViolations.push(`${task.id}: checkTaskAnswer(display="${disp}") vratio false`);
      }

      // Prihvata tačku umesto zareza, ASCII minus, bez razmaka u hiljadama
      const dotVariant = disp.replace(/,/g, '.');
      const asciiMinusVariant = disp.replace(/−/g, '-');
      const noSpaceVariant = disp.replace(/\s+/g, '');
      const combinedVariant = disp.replace(/,/g, '.').replace(/−/g, '-').replace(/\s+/g, '');

      for (const variant of [dotVariant, asciiMinusVariant, noSpaceVariant, combinedVariant]) {
        if (!checkTaskAnswer(task, variant).isCorrect) {
          numViolations.push(`${task.id}: odbijena validna varijanta unosa "${variant}" za "${disp}"`);
        }
      }

      // Ako ima mernu jedinicu, prihvata unos i sa jedinicom (latinica i ćirilica)
      if (unit) {
        const withUnitLat = `${combinedVariant} ${unit}`;
        const withUnitCyr = `${combinedVariant} ${t(unit, 'cyrl')}`;
        if (!checkTaskAnswer(task, withUnitLat).isCorrect || !checkTaskAnswer(task, withUnitCyr).isCorrect) {
          numViolations.push(`${task.id}: odbijen unos sa jedinicom ("${withUnitLat}" / "${withUnitCyr}")`);
        }
      }

      // Odbija pogrešne brojeve i prazan/nevalidan unos
      const wrong1 = String(numVal + 1).replace('.', ',');
      const wrong2 = String(numVal - 2).replace('.', ',');
      for (const badInput of [wrong1, wrong2, '', '   ', 'abc']) {
        if (checkTaskAnswer(task, badInput).isCorrect) {
          numViolations.push(`${task.id}: prihvaćen pogrešan unos "${badInput}" za "${disp}"`);
        }
      }
    }

    // Specifične provere po arhetipovima
    if (task.archetype === '1C') {
      const v = task.visual;
      if (!v || v.type !== 'number-line') {
        archetype1CViolations.push(`${task.id}: nedostaje visual.type === 'number-line'`);
      } else {
        const inRange = v.pointValue > v.min && v.pointValue < v.max;
        const scaled = v.pointValue * v.subdivisions;
        const exactMultiple = Math.abs(scaled - Math.round(scaled)) < 1e-12;
        if (!inRange) {
          archetype1CViolations.push(`${task.id}: pointValue=${v.pointValue} nije strogo unutar (${v.min}, ${v.max})`);
        }
        if (!exactMultiple) {
          archetype1CViolations.push(
            `${task.id}: pointValue=${v.pointValue} nije tačan umnožak 1/${v.subdivisions}`
          );
        }
      }
    }

    if (task.archetype === '2C') {
      const nv = task.answer?.numericValue;
      if (!nv || typeof nv !== 'object' || !Number.isInteger(nv.num) || !Number.isInteger(nv.den)) {
        archetype2CViolations.push(`${task.id}: numericValue nije racionalni objekat {num, den}`);
      } else {
        if (nv.num <= 0 || nv.den < 1) {
          archetype2CViolations.push(`${task.id}: nepozitivan razlomak ${nv.num}/${nv.den}`);
        }
        if (intGcd(nv.num, nv.den) !== 1) {
          archetype2CViolations.push(`${task.id}: razlomak ${nv.num}/${nv.den} nije skraćen (NZD != 1)`);
        }
      }
    }

    if (task.archetype === '4C') {
      const hasApprox = Array.isArray(task.steps) && task.steps.some((s) => s.includes('≈'));
      if (!hasApprox) {
        archetype4CViolations.push(`${task.id}: koraci ne sadrže znak ≈`);
      }
      // Nezavisna provera zaokrugljivanja iz prompta
      const m = /Zaokrugli broj \[\[(\d+),(\d)(\d)(\d)\]\] na (jednu|dve) decimal/.exec(task.prompt);
      if (!m) {
        archetype4CViolations.push(`${task.id}: neočekivan format prompta (${task.prompt})`);
      } else {
        const w = Number(m[1]);
        const d1 = Number(m[2]);
        const d2 = Number(m[3]);
        const d3 = Number(m[4]);
        const decs = m[5] === 'jednu' ? 1 : 2;
        let expectedDisplay;
        if (decs === 1) {
          const totalTenths = w * 10 + d1 + (d2 >= 5 ? 1 : 0);
          expectedDisplay = `[[${Math.floor(totalTenths / 10)},${totalTenths % 10}]]`;
        } else {
          const totalHund = w * 100 + d1 * 10 + d2 + (d3 >= 5 ? 1 : 0);
          expectedDisplay = `[[${Math.floor(totalHund / 100)},${String(totalHund % 100).padStart(2, '0')}]]`;
        }
        if (task.answer.display !== expectedDisplay) {
          archetype4CViolations.push(
            `${task.id}: pogrešno zaokrugljivanje — dobijeno ${task.answer.display}, očekivano ${expectedDisplay}`
          );
        }
      }
    }

    // Dodatne nezavisne matematičke provere za 1D, 3A, 3B, 3C, 3D, 5A, 5B, 5C
    if (task.archetype === '1D') {
      const m = /veći od \[\[(\d+,\d+)\]\]\, a manji od \[\[(\d+,\d+)\]\]/.exec(task.prompt);
      if (m) {
        const low = Number(m[1].replace(',', '.'));
        const high = Number(m[2].replace(',', '.'));
        for (const opt of task.options) {
          const val = Number(opt.label.replace(/\[\[|\]\]/g, '').replace(',', '.'));
          const inInterval = val > low && val < high;
          const isCorrectOpt = opt.id === task.correctOptionId;
          if (inInterval !== isCorrectOpt) {
            mathLogicViolations.push(`${task.id}: opcija ${opt.label} ima inInterval=${inInterval}, expected=${isCorrectOpt}`);
          }
        }
      }
    }

    if (task.archetype === '3A') {
      const mPair = /deljiv i sa \[\[(\d+)\]\] i sa \[\[(\d+)\]\]/.exec(task.prompt);
      const mStar9 = /u broju \[\[(\d)\*(\d)\]\] .* deljiv sa \[\[9\]\]/.exec(task.prompt);
      const mStar3 = /u broju \[\[(\d)\*(\d)\]\] .* deljiv sa \[\[3\]\]/.exec(task.prompt);
      const mStar6 = /u broju \[\[(\d)(\d)\*\]\] .* deljiv i sa \[\[2\]\] i sa \[\[3\]\]/.exec(task.prompt);

      if (mPair && !mStar6) {
        const d1 = Number(mPair[1]);
        const d2 = Number(mPair[2]);
        for (const opt of task.options) {
          const n = Number(opt.label.replace(/\[\[|\]\]/g, ''));
          const ok = n % d1 === 0 && n % d2 === 0;
          if (ok !== (opt.id === task.correctOptionId)) {
            mathLogicViolations.push(`${task.id}: 3A deljivost (${n} za ${d1},${d2})`);
          }
        }
      } else if (mStar9) {
        const h = Number(mStar9[1]);
        const u = Number(mStar9[2]);
        for (const opt of task.options) {
          const d = Number(opt.label.replace(/\[\[|\]\]/g, ''));
          const ok = (h * 100 + d * 10 + u) % 9 === 0;
          if (ok !== (opt.id === task.correctOptionId)) {
            mathLogicViolations.push(`${task.id}: 3A*9 pogrešna opcija ${d}`);
          }
        }
      } else if (mStar3) {
        const h = Number(mStar3[1]);
        const u = Number(mStar3[2]);
        for (const opt of task.options) {
          const d = Number(opt.label.replace(/\[\[|\]\]/g, ''));
          const ok = (h * 100 + d * 10 + u) % 3 === 0;
          if (ok !== (opt.id === task.correctOptionId)) {
            mathLogicViolations.push(`${task.id}: 3A*3 pogrešna opcija ${d}`);
          }
        }
      } else if (mStar6) {
        const h = Number(mStar6[1]);
        const te = Number(mStar6[2]);
        for (const opt of task.options) {
          const d = Number(opt.label.replace(/\[\[|\]\]/g, ''));
          const full = h * 100 + te * 10 + d;
          const ok = full % 2 === 0 && full % 3 === 0;
          if (ok !== (opt.id === task.correctOptionId)) {
            mathLogicViolations.push(`${task.id}: 3A*6 pogrešna opcija ${d}`);
          }
        }
      }
    }

    if (task.archetype === '3B') {
      const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
      const plain = correctOpt.label.replace(/\[\[|\]\]/g, '').trim();
      if (plain.includes('·')) {
        const parts = plain.split('·').map((x) => Number(x.trim()));
        const prod = parts.reduce((acc, x) => acc * x, 1);
        if (prod !== task.answer.numericValue || !parts.every(isPrimeInt)) {
          mathLogicViolations.push(`${task.id}: neispravno rastavljanje na proste činioce (${plain})`);
        }
      } else {
        const num = Number(plain);
        if (!isPrimeInt(num)) {
          mathLogicViolations.push(`${task.id}: tačan odgovor ${num} nije prost broj`);
        }
        for (const opt of task.options) {
          if (opt.id === task.correctOptionId) continue;
          const wrongN = Number(opt.label.replace(/\[\[|\]\]/g, '').trim());
          if (isPrimeInt(wrongN)) {
            mathLogicViolations.push(`${task.id}: distraktor ${wrongN} je takođe prost broj!`);
          }
        }
      }
    }

    if (task.archetype === '3C') {
      const m = /NZD\(\[\[(\d+)\]\], \[\[(\d+)\]\]\)/.exec(task.prompt);
      if (!m || intGcd(Number(m[1]), Number(m[2])) !== task.answer.numericValue) {
        mathLogicViolations.push(`${task.id}: pogrešan NZD (${task.prompt} -> ${task.answer.numericValue})`);
      }
    }

    if (task.archetype === '3D') {
      const nums = [...task.prompt.matchAll(/\[\[(\d+)\]\]/g)].map((x) => Number(x[1]));
      if (nums.length >= 2) {
        const expectedLcm = (nums[0] / intGcd(nums[0], nums[1])) * nums[1];
        if (expectedLcm !== task.answer.numericValue) {
          mathLogicViolations.push(
            `${task.id}: pogrešan NZS(${nums[0]}, ${nums[1]}) — dobijeno ${task.answer.numericValue}, očekivano ${expectedLcm}`
          );
        }
      }
    }

    if (task.archetype === '5A') {
      const baseM = /\[\[([\d\s]+)\]\]/.exec(task.prompt);
      const pctM = /\[\[(\d+)%\]\]/.exec(task.prompt);
      if (baseM && pctM) {
        const base = Number(baseM[1].replace(/\s+/g, ''));
        const pct = Number(pctM[1]);
        if ((base * pct) / 100 !== task.answer.numericValue) {
          mathLogicViolations.push(`${task.id}: pogrešan 5A procenat (${pct}% od ${base} != ${task.answer.numericValue})`);
        }
      }
    }

    if (task.archetype === '5B') {
      const priceM = /\[\[([\d\s]+)\]\] dinara/.exec(task.prompt);
      const pctM = /\[\[(\d+)%\]\]/.exec(task.prompt);
      if (priceM && pctM) {
        const price = Number(priceM[1].replace(/\s+/g, ''));
        const pct = Number(pctM[1]);
        const disc = (price * pct) / 100;
        const expected = task.prompt.includes('NOVA cena') ? price - disc : disc;
        if (expected !== task.answer.numericValue) {
          mathLogicViolations.push(`${task.id}: pogrešan 5B popust (${expected} != ${task.answer.numericValue})`);
        }
      }
    }

    if (task.archetype === '5C') {
      const nums = [...task.prompt.matchAll(/\[\[(\d+)\]\]/g)].map((x) => Number(x[1]));
      if (nums.length >= 2) {
        const expectedPct = (nums[1] * 100) / nums[0];
        if (expectedPct !== task.answer.numericValue || expectedPct === 50) {
          mathLogicViolations.push(`${task.id}: pogrešan 5C (${nums[1]}/${nums[0]} -> ${task.answer.numericValue}%)`);
        }
      }
    }
  }
}

check(
  `Stres-test generisao tačno ${ALL_BROJEVI_BASIC_GENERATORS.length * SAMPLES_PER_ARCHETYPE} zadataka (18 arhetipova × 100)`,
  generatedTasks.length === 1800
);

check(
  'Higijena svih 1 800 zadataka: nula NaN/undefined/Infinity/−0, engleskih decimalnih tačaka, neuravnoteženih [[ ]], emodžija i praznih nagoveštaja/koraka',
  hygieneViolations.length === 0,
  hygieneViolations.slice(0, 8).join('; ')
);

check(
  'Svi mc4 zadaci u 1 800 primeraka imaju 4 jedinstvene opcije (labela i matematička vrednost), tačnu proveru i neprazan feedback za 3 netačne opcije',
  mc4Violations.length === 0,
  mc4Violations.slice(0, 8).join('; ')
);

check(
  'Svi num zadaci u 1 800 primeraka prihvataju display, tačku umesto zareza, ASCII -, bez razmaka (i jedinicu) i odbijaju pogrešne brojeve',
  numViolations.length === 0,
  numViolations.slice(0, 8).join('; ')
);

check(
  'Arhetip 1C (100/100): visual.type==="number-line", pointValue strogo u (min, max) i tačan umnožak 1/subdivisions',
  archetype1CViolations.length === 0,
  archetype1CViolations.slice(0, 8).join('; ')
);

check(
  'Arhetip 2C (100/100): rezultat je pozitivan skraćen razlomak (NZD === 1)',
  archetype2CViolations.length === 0,
  archetype2CViolations.slice(0, 8).join('; ')
);

check(
  'Arhetip 4C (100/100): koristi znak ≈ i matematički tačno zaokrugljuje (nezavisna provera)',
  archetype4CViolations.length === 0,
  archetype4CViolations.slice(0, 8).join('; ')
);

check(
  'Nezavisna matematička verifikacija arhetipova (1D, 3A, 3B, 3C, 3D, 5A, 5B, 5C)',
  mathLogicViolations.length === 0,
  mathLogicViolations.slice(0, 8).join('; ')
);

check(
  'Ćirilična transliteracija svih 1 800 zadataka (prompt, hint, steps, options, answer.display): nula zaostalih [[ ]], nula °Ц, nula nekonvertovanih reči',
  taskCyrillicViolations.length === 0,
  taskCyrillicViolations.slice(0, 8).join('; ')
);

// 5c. Provera generateTopicSession(topicId, 5) za svih 5 tema i generateLevelSession('brojevi-operacije', 'basic', 10)
const sessionIssues = [];
for (const topicId of READY_TOPIC_IDS) {
  const sess = generateTopicSession(topicId, 5);
  if (sess.length !== 5) {
    sessionIssues.push(`generateTopicSession(${topicId}, 5) vratio ${sess.length} zadataka`);
  }
  if (sess.some((task) => task.topicId !== topicId)) {
    sessionIssues.push(`generateTopicSession(${topicId}, 5) sadrži zadatak druge teme`);
  }
  const uniqueTasks = new Set(
    sess.map((task) => {
      const visualKey = task.visual ? JSON.stringify(task.visual) : '';
      const optionsKey = Array.isArray(task.options)
        ? task.options.map((o) => o.label).sort().join('||')
        : '';
      return `${task.prompt.trim()}|${visualKey}|${task.answer?.display || ''}|${optionsKey}`;
    })
  );
  if (uniqueTasks.size !== 5) {
    sessionIssues.push(`generateTopicSession(${topicId}, 5) ima ponovljen zadatak (${uniqueTasks.size}/5)`);
  }
}

const levelSession = generateLevelSession('brojevi-operacije', 'basic', 10);
const topicHistogram = new Map();
for (const task of levelSession) {
  topicHistogram.set(task.topicId, (topicHistogram.get(task.topicId) || 0) + 1);
}
const levelDistributionOk =
  levelSession.length === 10 &&
  topicHistogram.size === 5 &&
  READY_TOPIC_IDS.every((id) => topicHistogram.get(id) === 2);

check(
  'Sesije: generateTopicSession(topicId, 5) za svih 5 tema i generateLevelSession("brojevi-operacije", "basic", 10) (tačno po 2 iz svake teme)',
  sessionIssues.length === 0 && levelDistributionOk,
  sessionIssues.length
    ? sessionIssues.join('; ')
    : `levelLen=${levelSession.length}, hist=${JSON.stringify(Object.fromEntries(topicHistogram))}`
);

// ============================================================================
// ZAVRŠNI IZVEŠTAJ
// ============================================================================
console.log('\n============================================================');
console.log(`QA REZULTAT: ${passedChecks}/${totalChecks} provera prošlo.`);
if (failures.length > 0) {
  console.error(`BROJ GREŠAKA: ${failures.length}`);
  failures.forEach((f, i) => console.error(`  ${i + 1}. ${f}`));
  console.log('============================================================\n');
  process.exit(1);
}
console.log('SVE QA PROVERE USPEŠNO PROŠLE (exit code 0).');
console.log('============================================================\n');
process.exit(0);
