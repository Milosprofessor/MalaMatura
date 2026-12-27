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
  'assets/js/state.js',
  'assets/js/transliterate.js',
  'assets/js/ui-render.js',
  'assets/js/tasks/registry.js',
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
    'Svi ključni lokalni fajlovi (HTML, manifest, SVG, CSS, JS, data) uključeni su u sw.js keš',
    uncachedCore.length === 0,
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
for (const file of jsFiles) {
  const content = readText(file);
  for (const { name, regex } of FORBIDDEN_SECURITY_PATTERNS) {
    if (regex.test(content)) {
      securityViolations.push(`${file} sadrži ${name}`);
    }
  }
}
check(
  'Nula innerHTML, outerHTML, insertAdjacentHTML, document.write, eval(, new Function( u assets/js/ i data/',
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
  'HTML ima lang, viewport, skip-link, <main id="main-content">, aria-live i Lat/Ћир dugmad',
  /<html\b[^>]*lang="sr-Latn"/.test(indexHtml) &&
    /<meta\b[^>]*name="viewport"/.test(indexHtml) &&
    /class="skip-link"[^>]*href="#main-content"/.test(indexHtml) &&
    /<main\b[^>]*id="main-content"/.test(indexHtml) &&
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
// 3. KURIKULUM, FAZA 1 INTEGRITET, STANJE I PRAVOPIS
// ============================================================================
section('3. Kurikulum, metodika, Faza 1 i pravopis');

const curriculumMod = await import(pathToFileURL(path.join(ROOT, 'data/curriculum.js')).href);
const uiStringsMod = await import(pathToFileURL(path.join(ROOT, 'data/ui-strings.js')).href);
const registryMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/registry.js')).href);
const stateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/state.js')).href);
const translitMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/transliterate.js')).href);

const { DOMAINS, LEVELS, EXAM_INFO, ALL_TOPICS } = curriculumMod;
const { UI_STRINGS } = uiStringsMod;
const { TASKS_PHASE, getTasksForTopic, getTaskCountForDomain, isTasksPhaseReady } = registryMod;
const { createDefaultState, cycleTopicStatus, resetProgress, computeStats, getTopicStatus } = stateMod;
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
const phase1Issues = [];
const FORBIDDEN_TASK_KEYS = ['tasks', 'questions', 'exercises', 'problems', 'answers', 'solution', 'options'];
let topicCount = 0;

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
      if (topic.taskStatus !== 'coming_soon') {
        phase1Issues.push(`Tema ${topic.id} ima taskStatus=${JSON.stringify(topic.taskStatus)} (mora 'coming_soon')`);
      }
      for (const badKey of FORBIDDEN_TASK_KEYS) {
        if (badKey in topic) {
          phase1Issues.push(`Tema ${topic.id} sadrži zabranjeno Faza 2 polje "${badKey}"`);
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

// Faza 1 provera (bez zadataka)
const allTopicsHaveEmptyRegistry = ALL_TOPICS.every((topic) => getTasksForTopic(topic.id).length === 0);
const allDomainsZeroTasks = DOMAINS.every((d) => getTaskCountForDomain(d.id) === 0);
const dataAndRegistryFiles = ['assets/js/tasks/registry.js', ...walkFiles('data', ['.js'])];
const registerCalls = dataAndRegistryFiles.filter((f) => /\bregisterTaskPack\s*\(/.test(readText(f)) && f !== 'assets/js/tasks/registry.js');
const registryHasStaticRegistration = /\bregisterTaskPack\s*\(\s*['"]/.test(readText('assets/js/tasks/registry.js'));

check(
  'Faza 1 provera: svih 75 tema ima taskStatus === "coming_soon" i nema polja sa zadacima',
  phase1Issues.length === 0,
  phase1Issues.slice(0, 8).join('; ')
);

check(
  'Faza 1 provera: registry.js nema registrovanih generatora/paketa i isTasksPhaseReady() === false',
  TASKS_PHASE.currentPhase === 1 &&
    TASKS_PHASE.tasksAvailable === false &&
    isTasksPhaseReady() === false &&
    allTopicsHaveEmptyRegistry &&
    allDomainsZeroTasks &&
    registerCalls.length === 0 &&
    !registryHasStaticRegistration
);

// Unit testovi za state.js (ciklus statusa i statistika)
{
  let st = createDefaultState();
  const s0 = computeStats(st, DOMAINS, LEVELS);
  const sampleId = ALL_TOPICS[0].id;

  const after1 = cycleTopicStatus(st, sampleId);
  const after2 = cycleTopicStatus(after1, sampleId);
  const after3 = cycleTopicStatus(after2, sampleId);
  const sMastered = computeStats(after2, DOMAINS, LEVELS);
  const afterReset = resetProgress(after2);
  const sReset = computeStats(afterReset, DOMAINS, LEVELS);

  check(
    'state.js ciklus statusa (todo -> practicing -> mastered -> todo), statistika i reset rade tačno',
    s0.overall.total === 75 &&
      s0.overall.todo === 75 &&
      s0.overall.mastered === 0 &&
      getTopicStatus(after1, sampleId) === 'practicing' &&
      getTopicStatus(after2, sampleId) === 'mastered' &&
      getTopicStatus(after3, sampleId) === 'todo' &&
      !(sampleId in after3.progress) &&
      sMastered.overall.mastered === 1 &&
      sMastered.overall.todo === 74 &&
      sReset.overall.mastered === 0 &&
      Object.keys(afterReset.progress).length === 0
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
