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
  'assets/js/geometry-svg.js',
  'assets/js/measurement-svg.js',
  'assets/js/calendar-ui.js',
  'assets/js/data-visuals.js',
  'assets/js/exam-ui.js',
  'assets/js/formulas-ui.js',
  'assets/js/icons.js',
  'assets/js/practice-ui.js',
  'assets/js/state.js',
  'assets/js/transliterate.js',
  'assets/js/ui-render.js',
  'assets/js/tasks/registry.js',
  'assets/js/tasks/brojevi-basic.js',
  'assets/js/tasks/algebra-basic.js',
  'assets/js/tasks/geometrija-basic.js',
  'assets/js/tasks/merenje-basic.js',
  'assets/js/tasks/obrada-basic.js',
  'assets/js/tasks/brojevi-intermediate.js',
  'assets/js/tasks/algebra-intermediate.js',
  'assets/js/tasks/geometrija-intermediate.js',
  'assets/js/tasks/merenje-intermediate.js',
  'assets/js/tasks/obrada-intermediate.js',
  'assets/js/tasks/brojevi-advanced.js',
  'assets/js/tasks/algebra-advanced.js',
  'assets/js/tasks/geometrija-advanced.js',
  'assets/js/tasks/merenje-advanced.js',
  'assets/js/tasks/obrada-advanced.js',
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
    'Svi ključni lokalni fajlovi (HTML, manifest, SVG, CSS, JS, data, uključujući sve MA.1.1–MA.1.5 i MA.2.1–MA.2.5 module, SVG/data vizuale, practice-ui.js i exam-ui.js) uključeni su u sw.js keš',
    uncachedCore.length === 0 &&
      cachedSet.has('./assets/js/tasks/brojevi-basic.js') &&
      cachedSet.has('./assets/js/tasks/algebra-basic.js') &&
      cachedSet.has('./assets/js/tasks/geometrija-basic.js') &&
      cachedSet.has('./assets/js/tasks/merenje-basic.js') &&
      cachedSet.has('./assets/js/tasks/obrada-basic.js') &&
      cachedSet.has('./assets/js/tasks/brojevi-intermediate.js') &&
      cachedSet.has('./assets/js/tasks/algebra-intermediate.js') &&
      cachedSet.has('./assets/js/tasks/geometrija-intermediate.js') &&
      cachedSet.has('./assets/js/tasks/merenje-intermediate.js') &&
      cachedSet.has('./assets/js/tasks/obrada-intermediate.js') &&
      cachedSet.has('./assets/js/tasks/brojevi-advanced.js') &&
      cachedSet.has('./assets/js/tasks/algebra-advanced.js') &&
      cachedSet.has('./assets/js/tasks/geometrija-advanced.js') &&
      cachedSet.has('./assets/js/tasks/merenje-advanced.js') &&
      cachedSet.has('./assets/js/tasks/obrada-advanced.js') &&
      cachedSet.has('./assets/js/geometry-svg.js') &&
      cachedSet.has('./assets/js/measurement-svg.js') &&
      cachedSet.has('./assets/js/data-visuals.js') &&
      cachedSet.has('./assets/js/practice-ui.js') &&
      cachedSet.has('./assets/js/exam-ui.js'),
    uncachedCore.length ? `Nedostaju u sw.js: ${uncachedCore.join(', ')}` : ''
  );
}

const swCacheHeaderMatch = swContent.match(/const\s+CACHE_NAME\s*=\s*['"]malamatura-v(\d+)['"]/);
const swCacheHeaderVersion = swCacheHeaderMatch ? Number(swCacheHeaderMatch[1]) : 0;
check(
  'sw.js: CACHE_NAME je >= 26 (malamatura-v26 ili novija verzija) i koristi network-first strategiju sa keš fallback-om',
  Boolean(swCacheHeaderMatch) &&
    swCacheHeaderVersion >= 26 &&
    /event\.respondWith\(\s*fetch\(request\)/.test(swContent),
  swCacheHeaderMatch
    ? `Verzija: malamatura-v${swCacheHeaderVersion}, network-first=${/event\.respondWith\(\s*fetch\(request\)/.test(swContent)}`
    : 'CACHE_NAME nije pronađen u očekivanom formatu'
);

// Provera CSS custom varijabli (0 nedefinisanih var(--...) tokena)
{
  const cssFiles = ['assets/css/tokens.css', 'assets/css/base.css', 'assets/css/components.css'];
  const definedCssVars = new Set();
  const undefinedCssVars = [];
  for (const cf of cssFiles) {
    const cssText = readText(cf).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of cssText.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
      definedCssVars.add(m[1]);
    }
  }
  for (const cf of cssFiles) {
    const cssText = readText(cf).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of cssText.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) {
      if (!definedCssVars.has(m[1])) {
        undefinedCssVars.push(`${cf}: ${m[1]}`);
      }
    }
  }
  check(
    `CSS integritet (tokens.css, base.css, components.css): 0 nedefinisanih var(--...) promenljivih (${definedCssVars.size} definisanih tokena)`,
    undefinedCssVars.length === 0,
    undefinedCssVars.slice(0, 8).join('; ')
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

const externalLinks = [...indexHtml.matchAll(/<link\b([^>]*)>/gi)]
  .map((m) => m[1])
  .filter((attrs) => !/\brel\s*=\s*["']canonical["']/i.test(attrs))
  .map((attrs) => {
    const hrefM = attrs.match(/\bhref\s*=\s*["'](https?:\/\/[^"']+)["']/i);
    return hrefM ? hrefM[1] : null;
  })
  .filter(Boolean);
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
  'HTML ima lang, viewport, skip-link, <main id="main-content">, #practice-modal-root, #exam-modal-root, aria-live i Lat/Ћир dugmad',
  /<html\b[^>]*lang="sr-Latn"/.test(indexHtml) &&
    /<meta\b[^>]*name="viewport"/.test(indexHtml) &&
    /class="skip-link"[^>]*href="#main-content"/.test(indexHtml) &&
    /<main\b[^>]*id="main-content"/.test(indexHtml) &&
    /id="practice-modal-root"/.test(indexHtml) &&
    /id="exam-modal-root"/.test(indexHtml) &&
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
const algebraBasicMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/algebra-basic.js')).href);
const geometrijaBasicMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/geometrija-basic.js')).href);
const merenjeBasicMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/merenje-basic.js')).href);
const obradaBasicMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/obrada-basic.js')).href);
const brojeviIntermediateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/brojevi-intermediate.js')).href);
const algebraIntermediateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/algebra-intermediate.js')).href);
const geometrijaIntermediateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/geometrija-intermediate.js')).href);
const merenjeIntermediateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/merenje-intermediate.js')).href);
const obradaIntermediateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/obrada-intermediate.js')).href);
const brojeviAdvancedMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/brojevi-advanced.js')).href);
const algebraAdvancedMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/algebra-advanced.js')).href);
const geometrijaAdvancedMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/geometrija-advanced.js')).href);
const merenjeAdvancedMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/merenje-advanced.js')).href);
const obradaAdvancedMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/tasks/obrada-advanced.js')).href);
const geometrySvgMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/geometry-svg.js')).href);
const measurementSvgMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/measurement-svg.js')).href);
const dataVisualsMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/data-visuals.js')).href);
const stateMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/state.js')).href);
const translitMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/transliterate.js')).href);

const { DOMAINS, LEVELS, EXAM_INFO, ALL_TOPICS } = curriculumMod;
const { UI_STRINGS } = uiStringsMod;
const {
  TASKS_PHASE,
  BASIC_EXAM_DOMAIN_ORDER,
  getReadyTopicCount,
  isTasksPhaseReady,
  hasTasksForTopic,
  hasTasksForDomainLevel,
  generateTopicSession,
  generateLevelSession,
  checkTaskAnswer,
  isFullLevelExamReady,
  generateFullLevelExam,
  formatScaledExamPoints,
  gradeExam
} = registryMod;
const {
  BROJEVI_BASIC_GENERATORS,
  ALL_BROJEVI_BASIC_GENERATORS,
  registerBrojeviBasicTasks,
  numberToSerbianWords
} = brojeviBasicMod;
const {
  ALGEBRA_BASIC_GENERATORS,
  ALL_ALGEBRA_BASIC_GENERATORS,
  registerAlgebraBasicTasks
} = algebraBasicMod;
const {
  GEOMETRIJA_BASIC_GENERATORS,
  ALL_GEOMETRIJA_BASIC_GENERATORS,
  registerGeometrijaBasicTasks
} = geometrijaBasicMod;
const {
  MERENJE_BASIC_GENERATORS,
  ALL_MERENJE_BASIC_GENERATORS,
  registerMerenjeBasicTasks
} = merenjeBasicMod;
const {
  OBRADA_BASIC_GENERATORS,
  ALL_OBRADA_BASIC_GENERATORS,
  registerObradaBasicTasks
} = obradaBasicMod;
const {
  BROJEVI_INTERMEDIATE_GENERATORS,
  ALL_BROJEVI_INTERMEDIATE_GENERATORS,
  registerBrojeviIntermediateTasks
} = brojeviIntermediateMod;
const {
  ALGEBRA_INTERMEDIATE_GENERATORS,
  ALL_ALGEBRA_INTERMEDIATE_GENERATORS,
  registerAlgebraIntermediateTasks
} = algebraIntermediateMod;
const {
  GEOMETRIJA_INTERMEDIATE_GENERATORS,
  ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS,
  registerGeometrijaIntermediateTasks
} = geometrijaIntermediateMod;
const {
  MERENJE_INTERMEDIATE_GENERATORS,
  ALL_MERENJE_INTERMEDIATE_GENERATORS,
  registerMerenjeIntermediateTasks
} = merenjeIntermediateMod;
const {
  OBRADA_INTERMEDIATE_GENERATORS,
  ALL_OBRADA_INTERMEDIATE_GENERATORS,
  registerObradaIntermediateTasks
} = obradaIntermediateMod;
const {
  BROJEVI_ADVANCED_GENERATORS,
  ALL_BROJEVI_ADVANCED_GENERATORS,
  registerBrojeviAdvancedTasks
} = brojeviAdvancedMod;
const {
  ALGEBRA_ADVANCED_GENERATORS,
  ALL_ALGEBRA_ADVANCED_GENERATORS,
  registerAlgebraAdvancedTasks
} = algebraAdvancedMod;
const {
  GEOMETRIJA_ADVANCED_GENERATORS,
  ALL_GEOMETRIJA_ADVANCED_GENERATORS,
  registerGeometrijaAdvancedTasks
} = geometrijaAdvancedMod;
const {
  MERENJE_ADVANCED_GENERATORS,
  ALL_MERENJE_ADVANCED_GENERATORS,
  registerMerenjeAdvancedTasks
} = merenjeAdvancedMod;
const {
  OBRADA_ADVANCED_GENERATORS,
  ALL_OBRADA_ADVANCED_GENERATORS,
  registerObradaAdvancedTasks
} = obradaAdvancedMod;
const { buildGeometryVisualSvg } = geometrySvgMod;
const { buildMeasurementVisualSvg } = measurementSvgMod;
const { buildDataVisualElement } = dataVisualsMod;
const {
  createDefaultState,
  setTopicStatus,
  cycleTopicStatus,
  recordPracticeResult,
  getTopicPracticeStats,
  getExamStats,
  recordExamResult,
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

      const shouldBeReady =
        lvlId === 'basic' ||
        lvlId === 'intermediate' ||
        lvlId === 'advanced';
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
  'Faza 2 kurikulum: svih 75/75 tema (MA.1.1–MA.1.5 + MA.2.1–MA.2.5 + MA.3.1–MA.3.5) ima taskStatus="ready", 0 "coming_soon"',
  readyStatusCount === 75 && comingSoonStatusCount === 0 && phase2StatusIssues.length === 0,
  phase2StatusIssues.slice(0, 8).join('; ')
);

// Faza 2 registracija generatora svih 15 aktivnih modula (idempotentna provera)
registerBrojeviBasicTasks();
registerBrojeviBasicTasks();
registerAlgebraBasicTasks();
registerAlgebraBasicTasks();
registerGeometrijaBasicTasks();
registerGeometrijaBasicTasks();
registerMerenjeBasicTasks();
registerMerenjeBasicTasks();
registerObradaBasicTasks();
registerObradaBasicTasks();
registerBrojeviIntermediateTasks();
registerBrojeviIntermediateTasks();
registerAlgebraIntermediateTasks();
registerAlgebraIntermediateTasks();
registerGeometrijaIntermediateTasks();
registerGeometrijaIntermediateTasks();
registerMerenjeIntermediateTasks();
registerMerenjeIntermediateTasks();
registerObradaIntermediateTasks();
registerObradaIntermediateTasks();
registerBrojeviAdvancedTasks();
registerBrojeviAdvancedTasks();
registerAlgebraAdvancedTasks();
registerAlgebraAdvancedTasks();
registerGeometrijaAdvancedTasks();
registerGeometrijaAdvancedTasks();
registerMerenjeAdvancedTasks();
registerMerenjeAdvancedTasks();
registerObradaAdvancedTasks();
registerObradaAdvancedTasks();

const READY_BROJEVI_TOPIC_IDS = [
  'brojevi-operacije:basic:1',
  'brojevi-operacije:basic:2',
  'brojevi-operacije:basic:3',
  'brojevi-operacije:basic:4',
  'brojevi-operacije:basic:5'
];
const READY_ALGEBRA_TOPIC_IDS = [
  'algebra-funkcije:basic:1',
  'algebra-funkcije:basic:2',
  'algebra-funkcije:basic:3',
  'algebra-funkcije:basic:4',
  'algebra-funkcije:basic:5'
];
const READY_GEOMETRIJA_TOPIC_IDS = [
  'geometrija:basic:1',
  'geometrija:basic:2',
  'geometrija:basic:3',
  'geometrija:basic:4',
  'geometrija:basic:5'
];
const READY_MERENJE_TOPIC_IDS = [
  'merenje:basic:1',
  'merenje:basic:2',
  'merenje:basic:3',
  'merenje:basic:4',
  'merenje:basic:5'
];
const READY_OBRADA_TOPIC_IDS = [
  'obrada-podataka:basic:1',
  'obrada-podataka:basic:2',
  'obrada-podataka:basic:3',
  'obrada-podataka:basic:4',
  'obrada-podataka:basic:5'
];
const READY_BROJEVI_INT_TOPIC_IDS = [
  'brojevi-operacije:intermediate:1',
  'brojevi-operacije:intermediate:2',
  'brojevi-operacije:intermediate:3',
  'brojevi-operacije:intermediate:4',
  'brojevi-operacije:intermediate:5'
];
const READY_ALGEBRA_INT_TOPIC_IDS = [
  'algebra-funkcije:intermediate:1',
  'algebra-funkcije:intermediate:2',
  'algebra-funkcije:intermediate:3',
  'algebra-funkcije:intermediate:4',
  'algebra-funkcije:intermediate:5'
];
const READY_GEOMETRIJA_INT_TOPIC_IDS = [
  'geometrija:intermediate:1',
  'geometrija:intermediate:2',
  'geometrija:intermediate:3',
  'geometrija:intermediate:4',
  'geometrija:intermediate:5'
];
const READY_MERENJE_INT_TOPIC_IDS = [
  'merenje:intermediate:1',
  'merenje:intermediate:2',
  'merenje:intermediate:3',
  'merenje:intermediate:4',
  'merenje:intermediate:5'
];
const READY_OBRADA_INT_TOPIC_IDS = [
  'obrada-podataka:intermediate:1',
  'obrada-podataka:intermediate:2',
  'obrada-podataka:intermediate:3',
  'obrada-podataka:intermediate:4',
  'obrada-podataka:intermediate:5'
];
const READY_BROJEVI_ADV_TOPIC_IDS = [
  'brojevi-operacije:advanced:1',
  'brojevi-operacije:advanced:2',
  'brojevi-operacije:advanced:3',
  'brojevi-operacije:advanced:4',
  'brojevi-operacije:advanced:5'
];
const READY_ALGEBRA_ADV_TOPIC_IDS = [
  'algebra-funkcije:advanced:1',
  'algebra-funkcije:advanced:2',
  'algebra-funkcije:advanced:3',
  'algebra-funkcije:advanced:4',
  'algebra-funkcije:advanced:5'
];
const READY_GEOMETRIJA_ADV_TOPIC_IDS = [
  'geometrija:advanced:1',
  'geometrija:advanced:2',
  'geometrija:advanced:3',
  'geometrija:advanced:4',
  'geometrija:advanced:5'
];
const READY_MERENJE_ADV_TOPIC_IDS = [
  'merenje:advanced:1',
  'merenje:advanced:2',
  'merenje:advanced:3',
  'merenje:advanced:4',
  'merenje:advanced:5'
];
const READY_OBRADA_ADV_TOPIC_IDS = [
  'obrada-podataka:advanced:1',
  'obrada-podataka:advanced:2',
  'obrada-podataka:advanced:3',
  'obrada-podataka:advanced:4',
  'obrada-podataka:advanced:5'
];
const READY_TOPIC_IDS = [
  ...READY_BROJEVI_TOPIC_IDS,
  ...READY_ALGEBRA_TOPIC_IDS,
  ...READY_GEOMETRIJA_TOPIC_IDS,
  ...READY_MERENJE_TOPIC_IDS,
  ...READY_OBRADA_TOPIC_IDS,
  ...READY_BROJEVI_INT_TOPIC_IDS,
  ...READY_ALGEBRA_INT_TOPIC_IDS,
  ...READY_GEOMETRIJA_INT_TOPIC_IDS,
  ...READY_MERENJE_INT_TOPIC_IDS,
  ...READY_OBRADA_INT_TOPIC_IDS,
  ...READY_BROJEVI_ADV_TOPIC_IDS,
  ...READY_ALGEBRA_ADV_TOPIC_IDS,
  ...READY_GEOMETRIJA_ADV_TOPIC_IDS,
  ...READY_MERENJE_ADV_TOPIC_IDS,
  ...READY_OBRADA_ADV_TOPIC_IDS
];
const readyTopicSet = new Set(READY_TOPIC_IDS);

let trueDomainLevelCount = 0;
let falseDomainLevelCount = 0;
const domainLevelChecksOk = DOMAINS.every((d) =>
  EXPECTED_LEVEL_IDS.every((lvl) => {
    const expected = lvl === 'basic' || lvl === 'intermediate' || lvl === 'advanced';
    const actual = hasTasksForDomainLevel(d.id, lvl);
    if (actual) trueDomainLevelCount += 1;
    else falseDomainLevelCount += 1;
    return actual === expected;
  })
);
const perTopicHasTasksOk = ALL_TOPICS.every(
  (topic) => hasTasksForTopic(topic.id) === readyTopicSet.has(topic.id)
);

check(
  'Faza 2 registar: idempotentna registracija svih 15/15 modula (MA.1.1–MA.3.5) -> getReadyTopicCount()===75, hasTasksForDomainLevel true za svih 15 kombinacija',
  TASKS_PHASE.currentPhase === 2 &&
    TASKS_PHASE.tasksAvailable === true &&
    Array.isArray(TASKS_PHASE.activeModules) &&
    TASKS_PHASE.activeModules.length === 15 &&
    getReadyTopicCount() === 75 &&
    isTasksPhaseReady() === true &&
    trueDomainLevelCount === 15 &&
    falseDomainLevelCount === 0 &&
    domainLevelChecksOk &&
    perTopicHasTasksOk,
  `readyCount=${getReadyTopicCount()}, isReady=${isTasksPhaseReady()}, trueDL=${trueDomainLevelCount}, falseDL=${falseDomainLevelCount}, dlOk=${domainLevelChecksOk}, topicOk=${perTopicHasTasksOk}`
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

// 4d. SI jedinice sa kvadratom i kubom + °C i rimski brojevi kvadranata
check(
  'SI jedinice uz broj (10 m², 5 dm³, 2,5 cm², 12 km, 500 ml) i °C ostaju latinicom',
  t('Površina je 10 m², zapremina 5 dm³, list 2,5 cm², put 12 km, boca 500 ml i 18 °C.', 'cyrl') ===
    'Површина је 10 m², запремина 5 dm³, лист 2,5 cm², пут 12 km, боца 500 ml и 18 °C.' &&
    t('°C', 'cyrl') === '°C',
  `Dobijeno za °C: "${t('°C', 'cyrl')}"`
);

check(
  'Rimski brojevi kvadranata u [[...]] (I, II, III, IV) ostaju zaštićeni od ćirilice',
  t('U [[I]], [[II]], [[III]] i [[IV]] kvadrantu.', 'cyrl') === 'У I, II, III и IV квадранту.'
);

check(
  'Rimski brojevi razreda, odeljenja i tromesečja (VII razred, VIII razred, VIII-1, I–IV trom.) ostaju latinicom u ćirilici',
  t('VII razred, VIII razred, VIII-1, V-2, I trom., IV trom. i u školi.', 'cyrl') ===
    'VII разред, VIII разред, VIII-1, V-2, I тром., IV тром. и у школи.',
  `Dobijeno: "${t('VII razred, VIII razred, VIII-1, V-2, I trom., IV trom. i u školi.', 'cyrl')}"`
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

  // Izvuci brojčani/razlomački deo (ukloni jedinice: °C, %, dinara, minut/a, sekundu/e/i, dan/a)
  const cleaned = plain
    .replace(/°C$/i, '')
    .replace(/%$/, '')
    .replace(/\s+(?:dinara|minuta?|sekund[aeiu]?|dana?)$/i, '')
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

// ============================================================================
// 6. FAZA 2 STRES-TEST (MA.1.2): 1 800 ZADATAKA ZA ALGEBRA-BASIC.JS
// ============================================================================
section('6. Faza 2 stres-test (MA.1.2): 1 800 zadataka za algebra-basic.js (18 arhetipova × 100)');

const algebraCodeNoComments = stripJsComments(readText('assets/js/tasks/algebra-basic.js'));
check(
  'algebra-basic.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(algebraCodeNoComments),
  'Pronađeno .toFixed( u assets/js/tasks/algebra-basic.js'
);

check(
  'ALGEBRA_BASIC_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (AF-B1-1..AF-B5-4)',
  Object.keys(ALGEBRA_BASIC_GENERATORS).length === 5 && ALL_ALGEBRA_BASIC_GENERATORS.length === 18,
  `Teme: ${Object.keys(ALGEBRA_BASIC_GENERATORS).length}, arhetipovi: ${ALL_ALGEBRA_BASIC_GENERATORS.length}`
);

// Nezavisni parser polinoma u kanonsku mapu koeficijenata { x4, x3, x2, xy, x, y, c }
const CANON_POLY_KEYS = ['x4', 'x3', 'x2', 'xy', 'x', 'y', 'c'];

function parseIntSr(str) {
  const cleaned = String(str).replace(/[−–—]/g, '-').replace(/[\s\u00A0\u202F]+/g, '');
  if (!/^[+-]?\d+$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

function parsePolynomialCanonical(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.replace(/\[\[|\]\]/g, '').replace(/[−–—]/g, '-').replace(/\s+/g, '');
  if (!s) return null;

  const map = { x4: 0, x3: 0, x2: 0, xy: 0, x: 0, y: 0, c: 0 };
  if (s === '0') return map;

  let idx = 0;
  let termCount = 0;
  while (idx < s.length) {
    let sign = 1;
    if (s[idx] === '+') {
      sign = 1;
      idx += 1;
    } else if (s[idx] === '-') {
      sign = -1;
      idx += 1;
    } else if (termCount > 0) {
      return null;
    }

    const rest = s.slice(idx);
    const m = /^(\d*)(x⁴|x³|x²|xy|x|y)?/.exec(rest);
    if (!m || m[0].length === 0) return null;

    const digits = m[1];
    const sym = m[2] || '';
    const mag = digits ? Number(digits) : 1;
    if (!Number.isFinite(mag)) return null;

    const key =
      sym === 'x⁴'
        ? 'x4'
        : sym === 'x³'
          ? 'x3'
          : sym === 'x²'
            ? 'x2'
            : sym === 'xy'
              ? 'xy'
              : sym === 'x'
                ? 'x'
                : sym === 'y'
                  ? 'y'
                  : 'c';

    map[key] += sign * mag;
    idx += m[0].length;
    termCount += 1;
  }

  return map;
}

function canonicalPolyKey(map) {
  if (!map) return null;
  const parts = [];
  for (const k of CANON_POLY_KEYS) {
    const v = map[k] || 0;
    if (v !== 0) parts.push(`${k}:${v}`);
  }
  return parts.length ? parts.join('|') : '0';
}

function evalPolyMap(map, xVal = 0, yVal = 0) {
  return (
    (map.x4 || 0) * xVal ** 4 +
    (map.x3 || 0) * xVal ** 3 +
    (map.x2 || 0) * xVal ** 2 +
    (map.xy || 0) * xVal * yVal +
    (map.x || 0) * xVal +
    (map.y || 0) * yVal +
    (map.c || 0)
  );
}

function evalEquationSide(sideStr, xVal) {
  const s = sideStr.replace(/\[\[|\]\]/g, '').trim();
  // Oblik a · (x + b) ili a · (x − b)
  const parenM = /^([−-]?\d+)\s*·\s*\(([^()]+)\)$/.exec(s);
  if (parenM) {
    const a = parseIntSr(parenM[1]);
    const inner = parsePolynomialCanonical(parenM[2]);
    if (!Number.isFinite(a) || !inner) return NaN;
    return a * evalPolyMap(inner, xVal, 0);
  }
  const poly = parsePolynomialCanonical(s);
  if (!poly) return NaN;
  return evalPolyMap(poly, xVal, 0);
}

function parsePointTuple(str) {
  const plain = String(str).replace(/\[\[|\]\]/g, '').trim();
  const m = /\(\s*([−-]?\d+)\s*,\s*([−-]?\d+)\s*\)/.exec(plain);
  if (!m) return null;
  return { x: parseIntSr(m[1]), y: parseIntSr(m[2]) };
}

function parseAlgebraOptionSemanticKey(label, archetype) {
  const plain = label.replace(/\[\[|\]\]/g, '').trim();

  if (archetype === 'AF-B2-1' || archetype === 'AF-B2-2' || archetype === 'AF-B2-3') {
    const poly = parsePolynomialCanonical(plain);
    return poly ? `poly:${canonicalPolyKey(poly)}` : `invalid-poly:${plain}`;
  }

  // Oblik x = broj
  const eqValM = /^x\s*=\s*([−-]?\d+)$/.exec(plain);
  if (eqValM) {
    return `x:${parseIntSr(eqValM[1])}`;
  }

  // Tačka (x, y)
  const pt = parsePointTuple(plain);
  if (pt) {
    return `pt:${pt.x},${pt.y}`;
  }

  return parseOptionCanonicalKey(label, archetype);
}

function findForbiddenAlgebraPatterns(mathValue) {
  const found = [];
  if (/(?:^|[^\d])1[xy]/.test(mathValue)) found.push('1x/1y');
  if (/[−-]1[xy]/.test(mathValue)) found.push('−1x/−1y');
  if (/(?:^|[^\d])0[xy]/.test(mathValue)) found.push('0x/0y');
  if (/[+−]\s*0(?![,\d])/.test(mathValue)) found.push('+ 0 / − 0');
  if (/\+\s*−|−\s*−/.test(mathValue)) found.push('+ − / − −');
  if (/-/.test(mathValue)) found.push('ASCII -');
  if (/\*/.test(mathValue)) found.push('ASCII *');
  if (/\^/.test(mathValue)) found.push('ASCII ^');
  return found;
}

const algebraTasks = [];
const algHygieneViolations = [];
const algMc4Violations = [];
const algNumViolations = [];
const algOracleB1Violations = [];
const algOracleB2Violations = [];
const algOracleB3Violations = [];
const algOracleB4Violations = [];
const algOracleB5LineViolations = [];
const algOracleB5ChartViolations = [];
const algCyrillicViolations = [];

for (const gen of ALL_ALGEBRA_BASIC_GENERATORS) {
  for (let i = 0; i < SAMPLES_PER_ARCHETYPE; i += 1) {
    const task = gen.generate();
    algebraTasks.push(task);

    // Zbir svih tekstualnih polja (uključujući answer.unit i visual labele)
    const textFields = [
      { field: 'prompt', value: task.prompt },
      { field: 'hint', value: task.hint },
      { field: 'answer.display', value: task.answer?.display }
    ];
    if (task.answer?.unit) {
      textFields.push({ field: 'answer.unit', value: task.answer.unit });
    }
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
    if (task.visual && typeof task.visual === 'object') {
      if (typeof task.visual.xLabel === 'string') {
        textFields.push({ field: 'visual.xLabel', value: task.visual.xLabel });
      }
      if (typeof task.visual.yLabel === 'string') {
        textFields.push({ field: 'visual.yLabel', value: task.visual.yLabel });
      }
    }

    if (typeof task.prompt !== 'string' || task.prompt.trim().length === 0) {
      algHygieneViolations.push(`${task.id}: prazan prompt`);
    }
    if (typeof task.hint !== 'string' || task.hint.trim().length < 5) {
      algHygieneViolations.push(`${task.id}: prazan ili prekratak hint`);
    }
    if (
      !Array.isArray(task.steps) ||
      task.steps.length === 0 ||
      task.steps.some((s) => typeof s !== 'string' || s.trim().length === 0)
    ) {
      algHygieneViolations.push(`${task.id}: prazni ili neispravni steps`);
    }

    for (const { field, value } of textFields) {
      if (typeof value !== 'string') {
        algHygieneViolations.push(`${task.id}.${field}: nije string (${typeof value})`);
        continue;
      }
      if (/\b(?:NaN|undefined|Infinity)\b/.test(value)) {
        algHygieneViolations.push(`${task.id}.${field}: sadrži NaN/undefined/Infinity (${value})`);
      }
      if (/[−-]0(?![,\d])/.test(value)) {
        algHygieneViolations.push(`${task.id}.${field}: sadrži −0 (${value})`);
      }
      if (/\b\d+\.\d+\b/.test(value)) {
        algHygieneViolations.push(`${task.id}.${field}: engleska decimalna tačka (${value})`);
      }
      if (hasUnbalancedBrackets(value)) {
        algHygieneViolations.push(`${task.id}.${field}: neuravnotežene [[ ili ]] (${value})`);
      }
      if (EMOJI_REGEX.test(value)) {
        algHygieneViolations.push(`${task.id}.${field}: sadrži emodži (${value})`);
      }

      // Zabranjeni algebarski obrasci u math tokenima
      const segs = parseRichSegments(value);
      for (const seg of segs) {
        if (seg.type === 'math') {
          const badPats = findForbiddenAlgebraPatterns(seg.value);
          if (badPats.length > 0) {
            algHygieneViolations.push(
              `${task.id}.${field}: zabranjeni algebarski obrazac [${badPats.join(', ')}] u [[${seg.value}]]`
            );
          }
        } else {
          const convertedSeg = t(seg.value, 'cyrl');
          const withoutAllowedUnits = convertedSeg.replace(/°[CFK]\b/g, '');
          if (/[A-Za-zČčĆćĐđŠšŽž]/.test(withoutAllowedUnits)) {
            algCyrillicViolations.push(`${task.id}.${field}: nekonvertovano latinično slovo u "${convertedSeg}"`);
          }
        }
      }

      // Ćirilična transliteracija celog polja
      const cyr = t(value, 'cyrl');
      const lat = t(value, 'latn');
      if (cyr.includes('[[') || cyr.includes(']]') || lat.includes('[[') || lat.includes(']]')) {
        algCyrillicViolations.push(`${task.id}.${field}: zaostale [[ ili ]] posle t()`);
      }
      if (/°Ц/.test(cyr)) {
        algCyrillicViolations.push(`${task.id}.${field}: pokvareno °Ц u ćirilici (${cyr})`);
      }
      if (/\bИВ\b|У\s+(?:И|ИИ|ИИИ|ИВ)\s+квадранту|(?:И|ИИ|ИИИ|ИВ)\s+квадранту/i.test(cyr)) {
        algCyrillicViolations.push(`${task.id}.${field}: rimski broj kvadranta preslovljen u ćirilicu (${cyr})`);
      }
    }

    // Provera MC4 zadataka
    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        algMc4Violations.push(`${task.id}: nema tačno 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        const semKeys = new Set(task.options.map((o) => parseAlgebraOptionSemanticKey(o.label, task.archetype)));

        if (labels.size !== 4) {
          algMc4Violations.push(`${task.id}: duplirane tekstualne labele (${task.options.map((o) => o.label).join(', ')})`);
        }
        if (semKeys.size !== 4) {
          algMc4Violations.push(
            `${task.id}: duplirane semantičke vrednosti (${task.options.map((o) => o.label).join(', ')})`
          );
        }
        if (
          (task.archetype === 'AF-B2-1' || task.archetype === 'AF-B2-2' || task.archetype === 'AF-B2-3') &&
          [...semKeys].some((k) => k.startsWith('invalid-poly:'))
        ) {
          algMc4Violations.push(`${task.id}: neparsabilan polinom u opcijama (${[...semKeys].join(', ')})`);
        }

        const correctRes = checkTaskAnswer(task, task.correctOptionId);
        if (!correctRes.isCorrect) {
          algMc4Violations.push(`${task.id}: checkTaskAnswer(correctOptionId) vratio isCorrect=false`);
        }

        const wrongOpts = task.options.filter((o) => o.id !== task.correctOptionId);
        if (wrongOpts.length !== 3) {
          algMc4Violations.push(`${task.id}: broj netačnih opcija je ${wrongOpts.length} umesto 3`);
        }
        for (const wOpt of wrongOpts) {
          const wRes = checkTaskAnswer(task, wOpt.id);
          if (wRes.isCorrect !== false) {
            algMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} ocenjena kao tačna`);
          }
          if (typeof wRes.feedback !== 'string' || wRes.feedback.trim().length < 5) {
            algMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} nema neprazan feedback`);
          }
        }
      }
    }

    // Provera NUM zadataka
    if (task.kind === 'num') {
      const disp = task.answer?.display;
      const numVal = task.answer?.numericValue;
      const unit = task.answer?.unit || '';

      if (!Number.isFinite(numVal) || Object.is(numVal, -0) || !Number.isInteger(numVal)) {
        algNumViolations.push(`${task.id}: neispravan numericValue (${numVal})`);
      }

      if (!checkTaskAnswer(task, disp).isCorrect) {
        algNumViolations.push(`${task.id}: checkTaskAnswer(answer.display="${disp}") vratio false`);
      }

      const asciiMinus = String(numVal);
      const withSpaces = `  ${asciiMinus}  `;
      const unicodeMinus = asciiMinus.replace('-', '−');

      for (const variant of [asciiMinus, withSpaces, unicodeMinus]) {
        if (!checkTaskAnswer(task, variant).isCorrect) {
          algNumViolations.push(`${task.id}: odbijena validna varijanta "${variant}" za numVal=${numVal}`);
        }
      }

      if (unit) {
        const withUnitLat = `${asciiMinus} ${unit}`;
        const withUnitCompact = `${asciiMinus}${unit}`;
        const withUnitCyr = `${asciiMinus} ${t(unit, 'cyrl')}`;
        if (
          !checkTaskAnswer(task, withUnitLat).isCorrect ||
          !checkTaskAnswer(task, withUnitCompact).isCorrect ||
          !checkTaskAnswer(task, withUnitCyr).isCorrect
        ) {
          algNumViolations.push(
            `${task.id}: odbijen unos sa jedinicom ("${withUnitLat}" / "${withUnitCompact}" / "${withUnitCyr}")`
          );
        }
      }

      for (const badInput of [String(numVal + 1), String(numVal - 2), '', '   ', 'abc']) {
        if (checkTaskAnswer(task, badInput).isCorrect) {
          algNumViolations.push(`${task.id}: prihvaćen pogrešan unos "${badInput}" za numVal=${numVal}`);
        }
      }
    }

    // ------------------------------------------------------------------------
    // NEZAVISNI MATEMATIČKI ORAKLI ZA SVIH 18 ARHETIPOVA (AF-B1-1 .. AF-B5-4)
    // ------------------------------------------------------------------------

    // Orakl 1: AF-B1-1..3 (vrednost izraza + odsustvo golog dvosmislenog −x²)
    if (task.archetype === 'AF-B1-1' || task.archetype === 'AF-B1-2' || task.archetype === 'AF-B1-3') {
      const allExprTexts = [task.prompt, task.hint, ...(task.steps || [])].join(' ');
      if (/(?:^|[^(\d])−x²/.test(allExprTexts)) {
        algOracleB1Violations.push(`${task.id}: sadrži golo dvosmisleno −x²`);
      }

      if (task.archetype === 'AF-B1-1' || task.archetype === 'AF-B1-3') {
        const m = /izraza \[\[([^\]]+)\]\] za \[\[x = ([−-]?\d+)\]\]/.exec(task.prompt);
        if (!m) {
          algOracleB1Violations.push(`${task.id}: neprepoznat format prompta (${task.prompt})`);
        } else {
          const poly = parsePolynomialCanonical(m[1]);
          const x0 = parseIntSr(m[2]);
          const expected = poly ? evalPolyMap(poly, x0, 0) : NaN;
          if (!Number.isInteger(expected) || expected !== task.answer.numericValue) {
            algOracleB1Violations.push(
              `${task.id}: nezavisna evaluacija ${m[1]} za x=${x0} dala ${expected}, a zadatak ${task.answer.numericValue}`
            );
          }
          if (task.archetype === 'AF-B1-3') {
            const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
            if (!correctOpt || parseIntSr(correctOpt.label.replace(/\[\[|\]\]/g, '')) !== expected) {
              algOracleB1Violations.push(`${task.id}: tačna opcija ne odgovara vrednosti ${expected}`);
            }
          }
        }
      } else if (task.archetype === 'AF-B1-2') {
        const m = /izraza \[\[([^\]]+)\]\] ako je \[\[x = ([−-]?\d+)\]\] i \[\[y = ([−-]?\d+)\]\]/.exec(task.prompt);
        if (!m) {
          algOracleB1Violations.push(`${task.id}: neprepoznat format prompta (${task.prompt})`);
        } else {
          const poly = parsePolynomialCanonical(m[1]);
          const x0 = parseIntSr(m[2]);
          const y0 = parseIntSr(m[3]);
          const expected = poly ? evalPolyMap(poly, x0, y0) : NaN;
          const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
          if (
            y0 >= 0 ||
            !Number.isInteger(expected) ||
            expected !== task.answer.numericValue ||
            !correctOpt ||
            parseIntSr(correctOpt.label.replace(/\[\[|\]\]/g, '')) !== expected
          ) {
            algOracleB1Violations.push(
              `${task.id}: AF-B1-2 evaluacija ${m[1]} za (${x0},${y0}) dala ${expected}, a zadatak ${task.answer.numericValue}`
            );
          }
        }
      }
    }

    // Orakl 2: AF-B2-1..3 (kanonska polinomska ekvivalencija tačne opcije)
    if (task.archetype === 'AF-B2-1') {
      const m = /monoma: \[\[([^\]]+)\]\]/.exec(task.prompt);
      const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
      const expectedMap = m ? parsePolynomialCanonical(m[1]) : null;
      const optMap = correctOpt ? parsePolynomialCanonical(correctOpt.label) : null;
      if (!expectedMap || !optMap || canonicalPolyKey(expectedMap) !== canonicalPolyKey(optMap)) {
        algOracleB2Violations.push(
          `${task.id}: AF-B2-1 očekivano ${canonicalPolyKey(expectedMap)}, dobijeno ${canonicalPolyKey(optMap)}`
        );
      }
    }

    if (task.archetype === 'AF-B2-2') {
      const m = /izraz: \[\[\(([^()]+)\) − \(([^()]+)\)\]\]/.exec(task.prompt);
      const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
      const p1 = m ? parsePolynomialCanonical(m[1]) : null;
      const p2 = m ? parsePolynomialCanonical(m[2]) : null;
      const optMap = correctOpt ? parsePolynomialCanonical(correctOpt.label) : null;
      if (!p1 || !p2 || !optMap) {
        algOracleB2Violations.push(`${task.id}: AF-B2-2 neuspešno parsiranje (${task.prompt})`);
      } else {
        const diffMap = {};
        for (const k of CANON_POLY_KEYS) diffMap[k] = (p1[k] || 0) - (p2[k] || 0);
        if (canonicalPolyKey(diffMap) !== canonicalPolyKey(optMap)) {
          algOracleB2Violations.push(
            `${task.id}: AF-B2-2 očekivano ${canonicalPolyKey(diffMap)}, dobijeno ${canonicalPolyKey(optMap)}`
          );
        }
      }
    }

    if (task.archetype === 'AF-B2-3') {
      const m = /monome: \[\[([^\]]+) · ([^\]]+)\]\]/.exec(task.prompt);
      const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
      const optMap = correctOpt ? parsePolynomialCanonical(correctOpt.label) : null;
      if (!m || !optMap) {
        algOracleB2Violations.push(`${task.id}: AF-B2-3 neuspešno parsiranje (${task.prompt})`);
      } else {
        const p1 = parsePolynomialCanonical(m[1].replace(/[()]/g, ''));
        const p2 = parsePolynomialCanonical(m[2].replace(/[()]/g, ''));
        if (!p1 || !p2) {
          algOracleB2Violations.push(`${task.id}: AF-B2-3 neispravni monomi (${m[1]}, ${m[2]})`);
        } else {
          // Izračunaj proizvod monoma preko evaluacije u x=2 i x=3 (jedinstveno za stepene <= 4)
          const prod2 = evalPolyMap(p1, 2, 0) * evalPolyMap(p2, 2, 0);
          const prod3 = evalPolyMap(p1, 3, 0) * evalPolyMap(p2, 3, 0);
          const opt2 = evalPolyMap(optMap, 2, 0);
          const opt3 = evalPolyMap(optMap, 3, 0);
          if (prod2 !== opt2 || prod3 !== opt3) {
            algOracleB2Violations.push(
              `${task.id}: AF-B2-3 pogrešan proizvod monoma (${m[1]} · ${m[2]} != ${correctOpt.label})`
            );
          }
        }
      }
    }

    // Orakl 3: AF-B3-1..4 (LHS(x₀) === RHS(x₀) i LHS(x₀ + 1) !== RHS(x₀ + 1))
    if (task.archetype === 'AF-B3-1' || task.archetype === 'AF-B3-2' || task.archetype === 'AF-B3-3') {
      const eqM = /\[\[([^\]]+?) = ([^\]]+?)\]\]/.exec(task.prompt);
      if (!eqM) {
        algOracleB3Violations.push(`${task.id}: nije pronađena jednačina u promptu (${task.prompt})`);
      } else {
        const lhsStr = eqM[1];
        const rhsStr = eqM[2];
        const x0 = task.answer.numericValue;
        const lhs0 = evalEquationSide(lhsStr, x0);
        const rhs0 = evalEquationSide(rhsStr, x0);
        const lhs1 = evalEquationSide(lhsStr, x0 + 1);
        const rhs1 = evalEquationSide(rhsStr, x0 + 1);

        if (!Number.isFinite(lhs0) || !Number.isFinite(rhs0) || lhs0 !== rhs0) {
          algOracleB3Violations.push(
            `${task.id}: LHS(${x0})=${lhs0} !== RHS(${x0})=${rhs0} za "${lhsStr} = ${rhsStr}"`
          );
        }
        if (lhs1 === rhs1) {
          algOracleB3Violations.push(
            `${task.id}: jednačina nema jedinstveno rešenje (LHS(${x0 + 1}) === RHS(${x0 + 1}))`
          );
        }
        if (task.archetype === 'AF-B3-3') {
          for (const opt of task.options) {
            const valM = /x\s*=\s*([−-]?\d+)/.exec(opt.label.replace(/\[\[|\]\]/g, ''));
            const candX = valM ? parseIntSr(valM[1]) : NaN;
            const satisfies = evalEquationSide(lhsStr, candX) === evalEquationSide(rhsStr, candX);
            const isCorrectOpt = opt.id === task.correctOptionId;
            if (satisfies !== isCorrectOpt) {
              algOracleB3Violations.push(`${task.id}: opcija ${opt.label} ima satisfies=${satisfies}, expected=${isCorrectOpt}`);
            }
          }
        }
      }
    }

    if (task.archetype === 'AF-B3-4') {
      const x0 = task.answer.numericValue;
      const thoughtM =
        /pomnožim sa \[\[(\d+)\]\] i (?:dobijenom proizvodu dodam|od dobijenog proizvoda oduzmem) \[\[(\d+)\]\], dobijem \[\[(\d+)\]\]/.exec(
          task.prompt
        );
      const shopM =
        /kupila \[\[(\d+)\]\] .* olovku od \[\[([\d\s]+)\]\] dinara\. Ukupno je platila \[\[([\d\s]+)\]\] dinara/.exec(
          task.prompt
        );

      if (thoughtM) {
        const a = Number(thoughtM[1]);
        const b = Number(thoughtM[2]);
        const c = Number(thoughtM[3]);
        const isAdd = task.prompt.includes('dodam');
        const lhs = (x) => (isAdd ? a * x + b : a * x - b);
        if (lhs(x0) !== c || lhs(x0 + 1) === c) {
          algOracleB3Violations.push(`${task.id}: AF-B3-4 (thought) ne zadovoljava jednačinu za x=${x0}`);
        }
      } else if (shopM) {
        const a = Number(shopM[1]);
        const b = parseIntSr(shopM[2]);
        const total = parseIntSr(shopM[3]);
        const lhs = (x) => a * x + b;
        if (lhs(x0) !== total || lhs(x0 + 1) === total) {
          algOracleB3Violations.push(`${task.id}: AF-B3-4 (shopping) ne zadovoljava jednačinu za x=${x0}`);
        }
      } else {
        algOracleB3Violations.push(`${task.id}: AF-B3-4 neprepoznat tekstualni scenario (${task.prompt})`);
      }
    }

    // Orakl 4: AF-B4-1..4 (koordinatni sistem i kvadranti)
    if (
      task.archetype === 'AF-B4-1' ||
      task.archetype === 'AF-B4-2' ||
      task.archetype === 'AF-B4-3' ||
      task.archetype === 'AF-B4-4'
    ) {
      const v = task.visual;
      if (!v || v.type !== 'coordinate-plane') {
        algOracleB4Violations.push(`${task.id}: nedostaje visual.type==='coordinate-plane'`);
      } else {
        const allPts = [...(v.points || [])];
        if (v.solutionProjection) allPts.push(v.solutionProjection);
        for (const p of allPts) {
          const ok =
            Number.isInteger(p.x) &&
            Number.isInteger(p.y) &&
            p.x >= v.minX &&
            p.x <= v.maxX &&
            p.y >= v.minY &&
            p.y <= v.maxY;
          if (!ok) {
            algOracleB4Violations.push(
              `${task.id}: tačka (${p.x}, ${p.y}) nije celobrojna unutar [${v.minX},${v.maxX}]×[${v.minY},${v.maxY}]`
            );
          }
        }

        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);

        if (task.archetype === 'AF-B4-1') {
          const p0 = v.points?.[0];
          const optPt = correctOpt ? parsePointTuple(correctOpt.label) : null;
          if (!p0 || !optPt || p0.x !== optPt.x || p0.y !== optPt.y) {
            algOracleB4Violations.push(`${task.id}: AF-B4-1 tačna opcija ne odgovara tački A`);
          }
        } else if (task.archetype === 'AF-B4-2') {
          const promptPt = parsePointTuple(task.prompt);
          const uniquePos = new Set((v.points || []).map((p) => `${p.x},${p.y}`));
          const matched = (v.points || []).find((p) => promptPt && p.x === promptPt.x && p.y === promptPt.y);
          if (uniquePos.size !== 4 || !matched || !correctOpt || !correctOpt.label.includes(`[[${matched.label}]]`)) {
            algOracleB4Violations.push(`${task.id}: AF-B4-2 neispravne 4 tačke ili tačna opcija`);
          }
        } else if (task.archetype === 'AF-B4-3') {
          const p0 = v.points?.[0];
          const optPt = correctOpt ? parsePointTuple(correctOpt.label) : null;
          const strictlyOnOneAxis = p0 && ((p0.x === 0 && p0.y !== 0) || (p0.x !== 0 && p0.y === 0));
          if (!strictlyOnOneAxis || !optPt || p0.x !== optPt.x || p0.y !== optPt.y) {
            algOracleB4Violations.push(`${task.id}: AF-B4-3 tačka M nije strogo na osi ili se opcija ne poklapa`);
          }
        } else if (task.archetype === 'AF-B4-4') {
          const pt = parsePointTuple(task.prompt);
          if (!pt || pt.x === 0 || pt.y === 0) {
            algOracleB4Violations.push(`${task.id}: AF-B4-4 tačka mora imati strogo x≠0 && y≠0 (${task.prompt})`);
          } else {
            const expectedQ =
              pt.x > 0 && pt.y > 0 ? 'I' : pt.x < 0 && pt.y > 0 ? 'II' : pt.x < 0 && pt.y < 0 ? 'III' : 'IV';
            if (!correctOpt || correctOpt.label !== `U [[${expectedQ}]] kvadrantu`) {
              algOracleB4Violations.push(
                `${task.id}: AF-B4-4 za (${pt.x},${pt.y}) očekivan ${expectedQ}, dobijeno ${correctOpt?.label}`
              );
            }
            // Proveri zaštitu svih rimskih brojeva u ćirilici
            for (const opt of task.options) {
              const cyrOpt = t(opt.label, 'cyrl');
              if (!/^У (?:I|II|III|IV) квадранту$/.test(cyrOpt)) {
                algOracleB4Violations.push(`${task.id}: AF-B4-4 rimski broj pokvaren u ćirilici ("${cyrOpt}")`);
              }
            }
          }
        }
      }
    }

    // Orakl 5: AF-B5-1..2 (coordinate-plane sa pravom)
    if (task.archetype === 'AF-B5-1' || task.archetype === 'AF-B5-2') {
      const v = task.visual;
      if (!v || v.type !== 'coordinate-plane' || !v.line) {
        algOracleB5LineViolations.push(`${task.id}: nedostaje coordinate-plane sa visual.line`);
      } else {
        const { x1, y1, x2, y2 } = v.line;
        const eps = 1e-5;
        const inBox = (x, y) => x >= v.minX - eps && x <= v.maxX + eps && y >= v.minY - eps && y <= v.maxY + eps;
        const onBorder = (x, y) =>
          Math.abs(x - v.minX) < eps ||
          Math.abs(x - v.maxX) < eps ||
          Math.abs(y - v.minY) < eps ||
          Math.abs(y - v.maxY) < eps;
        const isCollinear = (px, py) => Math.abs((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)) < 1e-4;

        if (!inBox(x1, y1) || !inBox(x2, y2) || !onBorder(x1, y1) || !onBorder(x2, y2) || Math.hypot(x2 - x1, y2 - y1) < 1e-2) {
          algOracleB5LineViolations.push(
            `${task.id}: visual.line (${x1},${y1})-(${x2},${y2}) nema krajnje tačke na granici okvira`
          );
        }

        if (!Array.isArray(v.linePoints) || v.linePoints.length < 2) {
          algOracleB5LineViolations.push(`${task.id}: visual.linePoints je prazan ili ima manje od 2 tačke`);
        } else {
          for (const lp of v.linePoints) {
            if (!Number.isInteger(lp.x) || !Number.isInteger(lp.y) || !inBox(lp.x, lp.y) || !isCollinear(lp.x, lp.y)) {
              algOracleB5LineViolations.push(`${task.id}: linePoint (${lp.x},${lp.y}) nije celobrojan ili nije kolinearan`);
            }
          }
        }

        if (task.archetype === 'AF-B5-1') {
          const askYM = /vrednost \[\[y\]\] kada je \[\[x = ([−-]?\d+)\]\]/.exec(task.prompt);
          const askXM = /vrednost \[\[x\]\] je \[\[y = ([−-]?\d+)\]\]/.exec(task.prompt);
          if (askYM) {
            const x0 = parseIntSr(askYM[1]);
            const y0 = task.answer.numericValue;
            if (!isCollinear(x0, y0)) {
              algOracleB5LineViolations.push(`${task.id}: tačka (${x0},${y0}) ne leži na nacrtanoj pravoj`);
            }
          } else if (askXM) {
            const y0 = parseIntSr(askXM[1]);
            const x0 = task.answer.numericValue;
            if (!isCollinear(x0, y0)) {
              algOracleB5LineViolations.push(`${task.id}: tačka (${x0},${y0}) ne leži na nacrtanoj pravoj`);
            }
          } else {
            algOracleB5LineViolations.push(`${task.id}: AF-B5-1 neprepoznat prompt (${task.prompt})`);
          }
        } else if (task.archetype === 'AF-B5-2') {
          const askX = task.prompt.includes('[[x]]-osu');
          const askY = task.prompt.includes('[[y]]-osu');
          const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
          const optPt = correctOpt ? parsePointTuple(correctOpt.label) : null;
          if ((!askX && !askY) || !optPt) {
            algOracleB5LineViolations.push(`${task.id}: AF-B5-2 neprepoznata osa ili tačka preseka`);
          } else {
            const onRequestedAxis = askX ? optPt.y === 0 && optPt.x !== 0 : optPt.x === 0 && optPt.y !== 0;
            if (!onRequestedAxis || !isCollinear(optPt.x, optPt.y)) {
              algOracleB5LineViolations.push(
                `${task.id}: AF-B5-2 tačna opcija (${optPt.x},${optPt.y}) nije tačan presek sa traženom osom`
              );
            }
          }
        }
      }
    }

    // Orakl 6: AF-B5-3..4 (line-chart — temperature i intervali)
    if (task.archetype === 'AF-B5-3' || task.archetype === 'AF-B5-4') {
      const v = task.visual;
      if (!v || v.type !== 'line-chart' || !Array.isArray(v.points) || v.points.length < 5) {
        algOracleB5ChartViolations.push(`${task.id}: nedostaje validan visual.type==='line-chart'`);
      } else {
        for (const p of v.points) {
          if (!Number.isInteger(p.y) || p.y < 4 || p.y > 22 || p.y % 2 !== 0) {
            algOracleB5ChartViolations.push(`${task.id}: tačka (${p.x},${p.y}) nema parnu y vrednost u [4, 22]`);
          }
        }

        if (task.archetype === 'AF-B5-3') {
          const ys = v.points.map((p) => p.y);
          const maxY = Math.max(...ys);
          const minY = Math.min(...ys);
          const maxCount = ys.filter((y) => y === maxY).length;
          const minCount = ys.filter((y) => y === minY).length;
          if (maxCount !== 1 || minCount !== 1) {
            algOracleB5ChartViolations.push(`${task.id}: maxCount=${maxCount}, minCount=${minCount} (mora biti 1 i 1)`);
          }

          let targetPt = null;
          if (task.prompt.includes('NAJVIŠA')) {
            targetPt = v.points.find((p) => p.y === maxY);
          } else if (task.prompt.includes('NAJNIŽA')) {
            targetPt = v.points.find((p) => p.y === minY);
          } else {
            const hourM = /temperatura u \[\[(\d+)\]\] časova/.exec(task.prompt);
            if (hourM) {
              const targetHour = Number(hourM[1]);
              targetPt = v.points.find((p) => p.x === targetHour);
            }
          }

          if (!targetPt || targetPt.y !== task.answer.numericValue || targetPt.y === targetPt.x) {
            algOracleB5ChartViolations.push(
              `${task.id}: AF-B5-3 neispravan targetPt=${JSON.stringify(targetPt)} za ans=${task.answer.numericValue}`
            );
          }
        } else if (task.archetype === 'AF-B5-4') {
          const mode = task.prompt.includes('RASLA')
            ? 'rising'
            : task.prompt.includes('OPADALA')
              ? 'falling'
              : task.prompt.includes('OSTALA NEPROMENJENA')
                ? 'constant'
                : null;
          if (!mode) {
            algOracleB5ChartViolations.push(`${task.id}: AF-B5-4 neprepoznat mod promene`);
          } else {
            const matchingIndices = [];
            for (let k = 0; k < v.points.length - 1; k += 1) {
              const d = v.points[k + 1].y - v.points[k].y;
              if (
                (mode === 'rising' && d > 0) ||
                (mode === 'falling' && d < 0) ||
                (mode === 'constant' && d === 0)
              ) {
                matchingIndices.push(k);
              }
            }
            if (matchingIndices.length !== 1) {
              algOracleB5ChartViolations.push(
                `${task.id}: AF-B5-4 broj intervala tipa "${mode}" je ${matchingIndices.length} (mora strogo 1)`
              );
            } else {
              const idx = matchingIndices[0];
              const expectedLabel = `Od ${v.points[idx].x} do ${v.points[idx + 1].x} časova`;
              const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
              const seg = v.highlightSegmentOnSolution;
              if (
                !correctOpt ||
                correctOpt.label !== expectedLabel ||
                !seg ||
                seg.fromIndex !== idx ||
                seg.toIndex !== idx + 1
              ) {
                algOracleB5ChartViolations.push(
                  `${task.id}: AF-B5-4 očekivano "${expectedLabel}" (idx ${idx}), dobijeno "${correctOpt?.label}"`
                );
              }
            }
          }
        }
      }
    }
  }
}

check(
  `Stres-test generisao tačno ${ALL_ALGEBRA_BASIC_GENERATORS.length * SAMPLES_PER_ARCHETYPE} zadataka za algebra-basic.js (ukupno ${generatedTasks.length + algebraTasks.length} zadataka za MA.1.1 + MA.1.2)`,
  algebraTasks.length === 1800 && generatedTasks.length + algebraTasks.length === 3600
);

check(
  'Higijena svih 1 800 algebra-basic zadataka: nula NaN/undefined/Infinity/−0, zabranjenih algebarskih obrazaca (1x, −1x, 0x, + 0, − 0, + −, − −, ASCII -, *, ^), neuravnoteženih [[ ]], emodžija i praznih nagoveštaja/koraka',
  algHygieneViolations.length === 0,
  algHygieneViolations.slice(0, 8).join('; ')
);

check(
  'Svi MC4 zadaci u algebra-basic (1 200 primeraka): 4 tekstualno i semantički jedinstvene opcije (kanonski polinomi za AF-B2-1..3), tačna provera i neprazan feedback za 3 netačne',
  algMc4Violations.length === 0,
  algMc4Violations.slice(0, 8).join('; ')
);

check(
  'Svi NUM zadaci u algebra-basic (600 primeraka): prihvataju answer.display, ASCII -, razmake, jedinicu (°C, dinara) i odbijaju pogrešne vrednosti',
  algNumViolations.length === 0,
  algNumViolations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl AF-B1-1..3 (300/300): tačna celobrojna evaluacija i odsustvo golog dvosmislenog −x²',
  algOracleB1Violations.length === 0,
  algOracleB1Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl AF-B2-1..3 (300/300): kanonska ekvivalencija polinoma/monoma',
  algOracleB2Violations.length === 0,
  algOracleB2Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl AF-B3-1..4 (400/400): LHS(x₀) === RHS(x₀) i LHS(x₀+1) !== RHS(x₀+1) (jedinstveno rešenje)',
  algOracleB3Violations.length === 0,
  algOracleB3Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl AF-B4-1..4 (400/400): cele tačke unutar okvira, AF-B4-4 strogo x≠0 && y≠0 i rimski brojevi I..IV zaštićeni od ćirilice',
  algOracleB4Violations.length === 0,
  algOracleB4Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl AF-B5-1..2 (200/200): visual.line na granici okvira, kolinearne linePoints i tačna vrednost/presek',
  algOracleB5LineViolations.length === 0,
  algOracleB5LineViolations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl AF-B5-3..4 (200/200): line-chart parne tačke u [4, 22], AF-B5-3 jedinstven max/min i T≠t, AF-B5-4 strogo 1 interval traženog tipa',
  algOracleB5ChartViolations.length === 0,
  algOracleB5ChartViolations.slice(0, 8).join('; ')
);

check(
  'Ćirilična transliteracija svih 1 800 algebra-basic zadataka: nula zaostalih [[ ]], nula °Ц, nula ИВ umesto IV, nula nekonvertovanih srpskih reči',
  algCyrillicViolations.length === 0,
  algCyrillicViolations.slice(0, 8).join('; ')
);

// ============================================================================
// 7. FAZA 2 STRES-TEST (MA.1.3): 1 800 ZADATAKA ZA GEOMETRIJA-BASIC.JS
// ============================================================================
section('7. Faza 2 stres-test (MA.1.3): 1 800 zadataka za geometrija-basic.js (18 arhetipova × 100)');

const geometrijaCodeNoComments = stripJsComments(readText('assets/js/tasks/geometrija-basic.js'));
check(
  'geometrija-basic.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(geometrijaCodeNoComments),
  'Pronađeno .toFixed( u assets/js/tasks/geometrija-basic.js'
);

check(
  'GEOMETRIJA_BASIC_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (GEO-B1-1..GEO-B5-4: 12 mc4 + 6 num)',
  Object.keys(GEOMETRIJA_BASIC_GENERATORS).length === 5 &&
    ALL_GEOMETRIJA_BASIC_GENERATORS.length === 18 &&
    ALL_GEOMETRIJA_BASIC_GENERATORS.filter((g) => g.kind === 'mc4').length === 12 &&
    ALL_GEOMETRIJA_BASIC_GENERATORS.filter((g) => g.kind === 'num').length === 6,
  `Teme: ${Object.keys(GEOMETRIJA_BASIC_GENERATORS).length}, arhetipovi: ${ALL_GEOMETRIJA_BASIC_GENERATORS.length}`
);

// Nezavisne referentne tabele za geometrijske orakle
const EXPECTED_SYMMETRY_AXES = {
  rectangle: '[[2]]',
  square: '[[4]]',
  'equilateral-triangle': '[[3]]',
  'isosceles-triangle': '[[1]]',
  parallelogram: '[[0]]',
  rhombus: '[[2]]',
  'isosceles-trapezoid': '[[1]]',
  circle: 'Beskonačno mnogo'
};

const EXPECTED_CIRCLE_ELEMENTS = {
  radius: 'Poluprečnik',
  diameter: 'Prečnik',
  chord: 'Tetiva',
  tangent: 'Tangenta',
  secant: 'Sečica'
};

const EXPECTED_SOLIDS_B5_1 = {
  cube: 'Kocka',
  cuboid: 'Kvadar',
  'prism-3': 'Trostrana prizma',
  'pyramid-4': 'Četvorostrana piramida',
  cylinder: 'Valjak',
  cone: 'Kupa',
  sphere: 'Lopta'
};

const EXPECTED_POLYHEDRA_B5_2 = {
  cube: { V: 8, E: 12, F: 6 },
  cuboid: { V: 8, E: 12, F: 6 },
  'prism-3': { V: 6, E: 9, F: 5 },
  'prism-4': { V: 8, E: 12, F: 6 },
  'prism-5': { V: 10, E: 15, F: 7 },
  'prism-6': { V: 12, E: 18, F: 8 },
  'pyramid-3': { V: 4, E: 6, F: 4 },
  'pyramid-4': { V: 5, E: 8, F: 5 },
  'pyramid-5': { V: 6, E: 10, F: 6 },
  'pyramid-6': { V: 7, E: 12, F: 7 }
};

const EXPECTED_NETS_B5_3 = {
  cube: 'Kocka',
  cuboid: 'Kvadar',
  'prism-3': 'Trostrana prizma',
  'pyramid-4': 'Četvorostrana piramida',
  cylinder: 'Valjak',
  cone: 'Kupa'
};

const EXPECTED_REVOLVE_B5_4 = {
  rectangle: 'Valjak',
  'right-triangle': 'Kupa',
  semicircle: 'Lopta'
};

const FALSE_HIERARCHY_REGEXES = [
  /kvadrat\s+nije\s+(?:pravougaonik|romb|paralelogram)/i,
  /romb\s+nije\s+paralelogram/i,
  /pravougaonik\s+nije\s+paralelogram/i,
  /kocka\s+nije\s+kvadar/i,
  /prečnik\s+nije\s+tetiva/i
];

function parseDecSr(str) {
  const cleaned = String(str).replace(/[−–—]/g, '-').replace(/,/g, '.').replace(/[\s\u00A0\u202F]+/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function isGridInteriorPt(pt) {
  return (
    pt &&
    Number.isInteger(pt.x) &&
    Number.isInteger(pt.y) &&
    pt.x >= 1 &&
    pt.x <= 9 &&
    pt.y >= 1 &&
    pt.y <= 7
  );
}

// Lagani bezbedni SVG DOM mock za smoke-test buildGeometryVisualSvg u Node.js (0 spoljnih zavisnosti)
function createMockSvgDocument() {
  function makeNode(ns, tag) {
    return {
      namespaceURI: ns,
      tagName: tag,
      attrs: Object.create(null),
      children: [],
      textContent: '',
      setAttribute(k, v) {
        this.attrs[k] = String(v);
      },
      appendChild(child) {
        this.children.push(child);
        return child;
      }
    };
  }
  return {
    createElementNS(ns, tag) {
      return makeNode(ns, tag);
    }
  };
}

function inspectSvgTree(node, issues, ctx) {
  for (const [k, v] of Object.entries(node.attrs || {})) {
    if (/\b(?:NaN|undefined|Infinity)\b/.test(v)) {
      issues.push(`${ctx}: neispravan atribut ${k}="${v}" u <${node.tagName}>`);
    }
    if (v.includes('[[') || v.includes(']]')) {
      issues.push(`${ctx}: zaostale [[ ili ]] u atributu ${k}="${v}"`);
    }
  }
  if (typeof node.textContent === 'string' && node.textContent.length > 0) {
    if (/\b(?:NaN|undefined|Infinity)\b/.test(node.textContent)) {
      issues.push(`${ctx}: neispravan textContent="${node.textContent}" u <${node.tagName}>`);
    }
    if (node.textContent.includes('[[') || node.textContent.includes(']]')) {
      issues.push(`${ctx}: zaostale [[ ili ]] u textContent="${node.textContent}"`);
    }
    if (/цм/i.test(node.textContent)) {
      issues.push(`${ctx}: pokvareno цм u SVG tekstu "${node.textContent}"`);
    }
    if (/\d\s+°/.test(node.textContent)) {
      issues.push(`${ctx}: razmak ispred ° u SVG tekstu "${node.textContent}"`);
    }
  }
  for (const child of node.children || []) {
    inspectSvgTree(child, issues, ctx);
  }
}

const geoTasks = [];
const geoHygieneViolations = [];
const geoMc4Violations = [];
const geoNumViolations = [];
const geoOracleB1Violations = [];
const geoOracleB2Violations = [];
const geoOracleB3Violations = [];
const geoOracleB4Violations = [];
const geoOracleB5Violations = [];
const geoCyrillicViolations = [];
const geoSvgViolations = [];

const seenSymmetryShapes = new Set();
const seenPolyhedraB5_2 = new Set();
const seenCubeVariants = new Set();
const seenGeoVisualTypes = new Set();

const prevGlobalDocument = globalThis.document;
globalThis.document = createMockSvgDocument();

try {
  for (const gen of ALL_GEOMETRIJA_BASIC_GENERATORS) {
    for (let i = 0; i < SAMPLES_PER_ARCHETYPE; i += 1) {
      const task = gen.generate();
      geoTasks.push(task);

      // Sakupi sva korisnička tekstualna polja zadatka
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
      if (task.visual && typeof task.visual === 'object') {
        for (const labelKey of ['rLabel', 'dLabel', 'r1Label', 'r2Label']) {
          if (typeof task.visual[labelKey] === 'string') {
            textFields.push({ field: `visual.${labelKey}`, value: task.visual[labelKey] });
          }
        }
      }

      if (typeof task.prompt !== 'string' || task.prompt.trim().length === 0) {
        geoHygieneViolations.push(`${task.id}: prazan prompt`);
      }
      if (typeof task.hint !== 'string' || task.hint.trim().length < 5) {
        geoHygieneViolations.push(`${task.id}: prazan ili prekratak hint`);
      }
      if (
        !Array.isArray(task.steps) ||
        task.steps.length === 0 ||
        task.steps.some((s) => typeof s !== 'string' || s.trim().length === 0)
      ) {
        geoHygieneViolations.push(`${task.id}: prazni ili neispravni steps`);
      }

      // Higijena teksta i ćirilična transliteracija
      for (const { field, value } of textFields) {
        if (typeof value !== 'string') {
          geoHygieneViolations.push(`${task.id}.${field}: nije string (${typeof value})`);
          continue;
        }
        if (/\b(?:NaN|undefined|Infinity)\b/.test(value)) {
          geoHygieneViolations.push(`${task.id}.${field}: sadrži NaN/undefined/Infinity (${value})`);
        }
        if (/[−-]0(?![,\d])/.test(value)) {
          geoHygieneViolations.push(`${task.id}.${field}: sadrži −0 (${value})`);
        }
        if (/\d\s+°/.test(value)) {
          geoHygieneViolations.push(`${task.id}.${field}: razmak ispred ° (${value})`);
        }
        if (/\b\d+\.\d+\b/.test(value)) {
          geoHygieneViolations.push(`${task.id}.${field}: engleska decimalna tačka (${value})`);
        }
        if (hasUnbalancedBrackets(value)) {
          geoHygieneViolations.push(`${task.id}.${field}: neuravnotežene [[ ili ]] (${value})`);
        }
        if (EMOJI_REGEX.test(value)) {
          geoHygieneViolations.push(`${task.id}.${field}: sadrži emodži (${value})`);
        }

        // Provera math tokena (0 ASCII '-') i non-math transliteracije
        const segs = parseRichSegments(value);
        for (const seg of segs) {
          if (seg.type === 'math') {
            if (/-/.test(seg.value)) {
              geoHygieneViolations.push(`${task.id}.${field}: ASCII '-' u math tokenu [[${seg.value}]]`);
            }
            if (/\d\s+°/.test(seg.value)) {
              geoHygieneViolations.push(`${task.id}.${field}: razmak ispred ° u math tokenu [[${seg.value}]]`);
            }
          } else {
            // visual.r1Label može biti čista matematička oznaka 'r₁' bez [[...]] u SVG objektu
            if (field.startsWith('visual.')) continue;
            const convertedSeg = t(seg.value, 'cyrl');
            const withoutAllowedSi = convertedSeg.replace(
              /\b\d+(?:,\d+)?\s?(?:(?:mm|cm|dm|m)[²³]|(?:mm|cm|dm|km|mg|kg|ml|dl|hl|ha|m|g|l)\b)/g,
              ''
            );
            if (/[A-Za-zČčĆćĐđŠšŽž]/.test(withoutAllowedSi)) {
              geoCyrillicViolations.push(
                `${task.id}.${field}: nekonvertovano latinično slovo u "${convertedSeg}"`
              );
            }
          }
        }

        const cyr = t(value, 'cyrl');
        const lat = t(value, 'latn');
        if (cyr.includes('[[') || cyr.includes(']]') || lat.includes('[[') || lat.includes(']]')) {
          geoCyrillicViolations.push(`${task.id}.${field}: zaostale [[ ili ]] posle t()`);
        }
        if (!field.startsWith('visual.') && /цм/i.test(cyr)) {
          geoCyrillicViolations.push(`${task.id}.${field}: pokvareno цм u ćirilici (${cyr})`);
        }
      }

      // Smoke-test SVG rendera za svaki zadatak sa visual !== null
      if (task.visual !== null) {
        seenGeoVisualTypes.add(task.visual.type);
        try {
          const svgLat = buildGeometryVisualSvg(task.visual, 'latn', false);
          const svgCyrSol = buildGeometryVisualSvg(task.visual, 'cyrl', true);
          if (!svgLat || svgLat.tagName !== 'svg' || !svgLat.attrs.viewBox || svgLat.children.length === 0) {
            geoSvgViolations.push(`${task.id}: neispravan SVG (latn, showSolution=false)`);
          } else {
            inspectSvgTree(svgLat, geoSvgViolations, `${task.id}[latn]`);
          }
          if (!svgCyrSol || svgCyrSol.tagName !== 'svg' || !svgCyrSol.attrs.viewBox || svgCyrSol.children.length === 0) {
            geoSvgViolations.push(`${task.id}: neispravan SVG (cyrl, showSolution=true)`);
          } else {
            inspectSvgTree(svgCyrSol, geoSvgViolations, `${task.id}[cyrl-sol]`);
          }
        } catch (err) {
          geoSvgViolations.push(`${task.id}: izuzetak u buildGeometryVisualSvg: ${err.message}`);
        }
      }

      // Provera MC4 zadataka
      if (task.kind === 'mc4') {
        if (!Array.isArray(task.options) || task.options.length !== 4) {
          geoMc4Violations.push(`${task.id}: nema tačno 4 opcije`);
        } else {
          const labels = new Set(task.options.map((o) => o.label));
          const canonLabels = new Set(
            task.options.map((o) => o.label.replace(/\[\[|\]\]/g, '').trim().toLowerCase())
          );
          if (labels.size !== 4 || canonLabels.size !== 4) {
            geoMc4Violations.push(
              `${task.id}: duplirane opcije (${task.options.map((o) => o.label).join(', ')})`
            );
          }

          const correctRes = checkTaskAnswer(task, task.correctOptionId);
          if (!correctRes.isCorrect || correctRes.invalidFormat !== false) {
            geoMc4Violations.push(`${task.id}: checkTaskAnswer(correctOptionId) vratio neočekivan rezultat`);
          }

          const wrongOpts = task.options.filter((o) => o.id !== task.correctOptionId);
          if (wrongOpts.length !== 3) {
            geoMc4Violations.push(`${task.id}: broj netačnih opcija je ${wrongOpts.length} umesto 3`);
          }
          for (const wOpt of wrongOpts) {
            const wRes = checkTaskAnswer(task, wOpt.id);
            if (wRes.isCorrect !== false || wRes.invalidFormat !== false) {
              geoMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} neispravno ocenjena`);
            }
            if (typeof wRes.feedback !== 'string' || wRes.feedback.trim().length < 5) {
              geoMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} nema neprazan feedback`);
            }
          }
        }
      }

      // Provera NUM zadataka
      if (task.kind === 'num') {
        const disp = task.answer?.display;
        const numVal = task.answer?.numericValue;
        const unit = task.answer?.unit || '';

        if (task.inputPlaceholder !== 'Upiši broj...') {
          geoHygieneViolations.push(
            `${task.id}: inputPlaceholder=${JSON.stringify(task.inputPlaceholder)} (mora "Upiši broj...")`
          );
        }
        if (!Number.isFinite(numVal) || Object.is(numVal, -0)) {
          geoNumViolations.push(`${task.id}: neispravan numericValue (${numVal})`);
        }
        if (!['', '°', 'cm'].includes(unit)) {
          geoNumViolations.push(`${task.id}: neočekivan unit=${JSON.stringify(unit)}`);
        }

        const dispRes = checkTaskAnswer(task, disp);
        if (!dispRes.isCorrect || dispRes.invalidFormat !== false) {
          geoNumViolations.push(`${task.id}: checkTaskAnswer(display="${disp}") vratio false`);
        }

        const plainDot = String(numVal);
        const plainComma = plainDot.replace('.', ',');
        const validInputs = [plainDot, plainComma, `  ${plainComma}  `];

        if (unit === '°') {
          validInputs.push(`${plainComma}°`, `${plainComma} °`, `${plainComma} stepeni`, `${plainComma} степени`);
        } else if (unit === 'cm') {
          validInputs.push(
            `${plainComma} cm`,
            `${plainComma}cm`,
            `${plainComma} centimetara`,
            `${plainComma} центиметара`,
            `${plainComma} цм`,
            `${plainComma}цм`
          );
        }

        for (const variant of validInputs) {
          const r = checkTaskAnswer(task, variant);
          if (!r.isCorrect || r.invalidFormat !== false) {
            geoNumViolations.push(`${task.id}: odbijena validna varijanta "${variant}" za numVal=${numVal}`);
          }
        }

        // Odbija pogrešne brojeve sa invalidFormat: false
        for (const wrongNum of [String(numVal + 1).replace('.', ','), String(numVal + 5).replace('.', ',')]) {
          const wr = checkTaskAnswer(task, wrongNum);
          if (wr.isCorrect !== false || wr.invalidFormat !== false) {
            geoNumViolations.push(
              `${task.id}: pogrešan broj "${wrongNum}" dao {isCorrect:${wr.isCorrect}, invalidFormat:${wr.invalidFormat}}`
            );
          }
        }

        // Za "", "-", "abc" (i samu jedinicu) mora vratiti invalidFormat: true
        const invalidInputs = ['', '   ', '-', '−', 'abc'];
        if (unit) invalidInputs.push(unit);
        for (const inv of invalidInputs) {
          const ir = checkTaskAnswer(task, inv);
          if (
            ir.isCorrect !== false ||
            ir.invalidFormat !== true ||
            typeof ir.feedback !== 'string' ||
            ir.feedback.trim().length === 0
          ) {
            geoNumViolations.push(
              `${task.id}: nevalidan unos ${JSON.stringify(inv)} dao {isCorrect:${ir.isCorrect}, invalidFormat:${ir.invalidFormat}}`
            );
          }
        }
      }

      // ----------------------------------------------------------------------
      // NEZAVISNI GEOMETRIJSKI ORAKLI ZA SVIH 18 ARHETIPOVA (GEO-B1-1..B5-4)
      // ----------------------------------------------------------------------

      // Orakl 1: GEO-B1-1..4 (uglovi)
      if (task.archetype === 'GEO-B1-1') {
        const v = task.visual;
        if (!v || v.type !== 'geo-angle' || v.mode !== 'single') {
          geoOracleB1Violations.push(`${task.id}: neispravan visual za GEO-B1-1`);
        } else {
          const deg = v.angleDeg;
          const inRange = deg > 0 && deg < 360;
          const expectedKind =
            deg < 90 ? 'Oštar' : deg === 90 ? 'Prav' : deg < 180 ? 'Tup' : deg === 180 ? 'Opružen' : null;
          const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
          if (!inRange || !expectedKind || task.answer.display !== expectedKind || correctOpt?.label !== expectedKind) {
            geoOracleB1Violations.push(
              `${task.id}: GEO-B1-1 za ${deg}° očekivano "${expectedKind}", dobijeno "${task.answer.display}"`
            );
          }
        }
      }

      if (task.archetype === 'GEO-B1-2') {
        const v = task.visual;
        const a = v?.angleDeg;
        const b = task.answer.numericValue;
        if (
          !v ||
          v.type !== 'geo-angle' ||
          v.mode !== 'supplementary' ||
          !(a > 0 && a < 180 && b > 0 && b < 180) ||
          a + b !== 180
        ) {
          geoOracleB1Violations.push(`${task.id}: GEO-B1-2 uporedni uglovi a=${a}, b=${b} (a+b !== 180)`);
        }
      }

      if (task.archetype === 'GEO-B1-3') {
        const v = task.visual;
        const a = v?.angleDeg;
        const b = task.answer.numericValue;
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (
          !v ||
          v.type !== 'geo-angle' ||
          v.mode !== 'vertical' ||
          !(a > 0 && a < 180) ||
          a !== b ||
          correctOpt?.label !== `[[${a}°]]`
        ) {
          geoOracleB1Violations.push(`${task.id}: GEO-B1-3 unakrsni uglovi a=${a}, b=${b}`);
        }
      }

      if (task.archetype === 'GEO-B1-4') {
        const v = task.visual;
        const a = v?.angleDeg;
        const b = task.answer.numericValue;
        const expectedB = v?.variant === 'cointerior' ? 180 - a : a;
        if (
          !v ||
          v.type !== 'geo-angle' ||
          v.mode !== 'parallel' ||
          !['corresponding', 'alternate', 'cointerior'].includes(v.variant) ||
          !(a > 0 && a < 180 && b > 0 && b < 180) ||
          b !== expectedB
        ) {
          geoOracleB1Violations.push(
            `${task.id}: GEO-B1-4 paralelni (${v?.variant}) a=${a}, b=${b}, očekivano=${expectedB}`
          );
        }
      }

      // Orakl 2: GEO-B2-1..4 (trouglovi i četvorouglovi)
      if (task.archetype === 'GEO-B2-1') {
        const v = task.visual;
        const ang = v?.angles;
        if (!v || v.type !== 'geo-polygon' || !ang) {
          geoOracleB2Violations.push(`${task.id}: nedostaje geo-polygon sa angles`);
        } else {
          const { a, b, c } = ang;
          const sumOk = a > 0 && b > 0 && c > 0 && a + b + c === 180;
          const ansOk = ang[v.unknownKey] === task.answer.numericValue;
          const rightOk = v.shape !== 'triangle-right' || c === 90;
          const isoOk = v.shape !== 'triangle-isosceles' || a === b;
          if (!sumOk || !ansOk || !rightOk || !isoOk) {
            geoOracleB2Violations.push(
              `${task.id}: GEO-B2-1 (${v.shape}) uglovi (${a},${b},${c}), unk=${v.unknownKey}, ans=${task.answer.numericValue}`
            );
          }
        }
      }

      if (task.archetype === 'GEO-B2-2') {
        const v = task.visual;
        if (v !== null) {
          if (v.type !== 'geo-polygon' || v.shape !== 'triangle-sides' || !Array.isArray(v.sides) || v.sides.length !== 3) {
            geoOracleB2Violations.push(`${task.id}: GEO-B2-2 neispravan visual za triangle-sides`);
          } else {
            const sorted = v.sides.slice().sort((x, y) => x - y);
            const [s1, s2, s3] = sorted;
            const triIneq = s1 > 0 && s1 + s2 > s3;
            const notPyth = s1 * s1 + s2 * s2 !== s3 * s3;
            const expectedLabel =
              s1 === s3 ? 'Jednakostranični' : s1 === s2 || s2 === s3 ? 'Jednakokraki' : 'Raznostranični';
            const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
            if (!triIneq || !notPyth || task.answer.display !== expectedLabel || correctOpt?.label !== expectedLabel) {
              geoOracleB2Violations.push(
                `${task.id}: GEO-B2-2 triangle-sides [${v.sides.join(',')}] triIneq=${triIneq} notPyth=${notPyth} ans="${task.answer.display}"`
              );
            }
          }
        } else {
          const m = /iznose \[\[(\d+)°\]\] i \[\[(\d+)°\]\]/.exec(task.prompt);
          if (!m) {
            geoOracleB2Violations.push(`${task.id}: GEO-B2-2 uglovi — neprepoznat prompt (${task.prompt})`);
          } else {
            const g1 = Number(m[1]);
            const g2 = Number(m[2]);
            const g3 = 180 - g1 - g2;
            const maxG = Math.max(g1, g2, g3);
            const expectedLabel = maxG < 90 ? 'Oštrougli' : maxG === 90 ? 'Pravougli' : 'Tupougli';
            const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
            if (
              !(g1 > 0 && g2 > 0 && g3 > 0 && g1 + g2 + g3 === 180) ||
              (g1 === 60 && g2 === 60) ||
              task.answer.display !== expectedLabel ||
              correctOpt?.label !== expectedLabel
            ) {
              geoOracleB2Violations.push(
                `${task.id}: GEO-B2-2 uglovi (${g1},${g2},${g3}) očekivano "${expectedLabel}", dobijeno "${task.answer.display}"`
              );
            }
          }
        }
      }

      if (task.archetype === 'GEO-B2-3') {
        const fullText = [
          task.prompt,
          task.hint,
          ...(task.steps || []),
          ...(task.options || []).flatMap((o) => [o.label, o.mistakeNote || ''])
        ].join(' | ');
        for (const rx of FALSE_HIERARCHY_REGEXES) {
          if (rx.test(fullText)) {
            geoOracleB2Violations.push(`${task.id}: GEO-B2-3 sadrži lažnu hijerarhijsku tvrdnju (${rx})`);
          }
        }
        const optLabels = (task.options || []).map((o) => o.label);
        if (task.answer.display === 'Kvadrat' && optLabels.includes('Paralelogram')) {
          geoOracleB2Violations.push(`${task.id}: GEO-B2-3 Kvadrat ima dvosmislen distraktor Paralelogram`);
        }
        if (task.answer.display === 'Romb' && optLabels.includes('Paralelogram')) {
          geoOracleB2Violations.push(`${task.id}: GEO-B2-3 Romb ima dvosmislen distraktor Paralelogram`);
        }
        if (task.answer.display === 'Pravougaonik' && optLabels.includes('Paralelogram')) {
          geoOracleB2Violations.push(`${task.id}: GEO-B2-3 Pravougaonik ima dvosmislen distraktor Paralelogram`);
        }
      }

      if (task.archetype === 'GEO-B2-4') {
        const v = task.visual;
        const ang = v?.angles;
        if (!v || v.type !== 'geo-polygon' || !ang) {
          geoOracleB2Violations.push(`${task.id}: GEO-B2-4 nedostaje visual`);
        } else if (v.shape === 'quad-general') {
          const { a, b, c, d } = ang;
          if (
            !(a > 0 && b > 0 && c > 0 && d > 0 && a < 180 && b < 180 && c < 180 && d < 180) ||
            a + b + c + d !== 360 ||
            d !== task.answer.numericValue
          ) {
            geoOracleB2Violations.push(
              `${task.id}: GEO-B2-4 quad-general (${a},${b},${c},${d}) ans=${task.answer.numericValue}`
            );
          }
        } else if (v.shape === 'parallelogram') {
          const { a, b, c, d } = ang;
          if (
            !(a > 0 && b > 0 && a < 180 && b < 180) ||
            a + b !== 180 ||
            c !== a ||
            d !== b ||
            b !== task.answer.numericValue
          ) {
            geoOracleB2Violations.push(
              `${task.id}: GEO-B2-4 parallelogram (${a},${b},${c},${d}) ans=${task.answer.numericValue}`
            );
          }
        } else {
          geoOracleB2Violations.push(`${task.id}: GEO-B2-4 nepoznat shape="${v.shape}"`);
        }
      }

      // Orakl 3: GEO-B3-1..3 (simetrija i translacija)
      if (task.archetype === 'GEO-B3-1') {
        const v = task.visual;
        const expected = v ? EXPECTED_SYMMETRY_AXES[v.shape] : undefined;
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (v?.shape) seenSymmetryShapes.add(v.shape);
        if (!v || v.type !== 'geo-symmetry-shape' || !expected || task.answer.display !== expected || correctOpt?.label !== expected) {
          geoOracleB3Violations.push(
            `${task.id}: GEO-B3-1 za shape="${v?.shape}" očekivano "${expected}", dobijeno "${task.answer.display}"`
          );
        }
      }

      if (task.archetype === 'GEO-B3-2' || task.archetype === 'GEO-B3-3') {
        const v = task.visual;
        if (!v || v.type !== 'geo-grid') {
          geoOracleB3Violations.push(`${task.id}: nedostaje visual.type === 'geo-grid'`);
        } else {
          const pointsToCheck = [];
          if (v.pointA) pointsToCheck.push({ name: 'pointA', pt: v.pointA });
          if (v.centerO) pointsToCheck.push({ name: 'centerO', pt: v.centerO });
          if (v.vector?.from) pointsToCheck.push({ name: 'vector.from', pt: v.vector.from });
          if (v.vector?.to) pointsToCheck.push({ name: 'vector.to', pt: v.vector.to });
          if (Array.isArray(v.candidates)) {
            v.candidates.forEach((c, idx) => pointsToCheck.push({ name: `candidates[${idx}]`, pt: c }));
          }
          if (Array.isArray(v.shapeF)) {
            v.shapeF.forEach((p, idx) => pointsToCheck.push({ name: `shapeF[${idx}]`, pt: p }));
          }
          if (Array.isArray(v.shapeFPrime)) {
            v.shapeFPrime.forEach((p, idx) => pointsToCheck.push({ name: `shapeFPrime[${idx}]`, pt: p }));
          }

          for (const { name, pt } of pointsToCheck) {
            if (!isGridInteriorPt(pt)) {
              geoOracleB3Violations.push(`${task.id}: ${name}=(${pt?.x},${pt?.y}) nije strogo u [1..9]×[1..7]`);
            }
          }

          if (v.mode === 'axial' || v.mode === 'central' || v.mode === 'translation') {
            if (!Array.isArray(v.candidates) || v.candidates.length !== 4) {
              geoOracleB3Violations.push(`${task.id}: geo-grid nema tačno 4 kandidata`);
            } else {
              const candKeys = new Set(v.candidates.map((c) => `${c.x},${c.y}`));
              const aKey = `${v.pointA.x},${v.pointA.y}`;
              const oKey = v.centerO ? `${v.centerO.x},${v.centerO.y}` : null;
              if (candKeys.size !== 4) {
                geoOracleB3Violations.push(`${task.id}: preklapanje među kandidatima`);
              }
              if (candKeys.has(aKey)) {
                geoOracleB3Violations.push(`${task.id}: kandidat se preklapa sa tačkom A (${aKey})`);
              }
              if (oKey && candKeys.has(oKey)) {
                geoOracleB3Violations.push(`${task.id}: kandidat se preklapa sa centrom O (${oKey})`);
              }

              let expectedPt;
              if (v.mode === 'axial') {
                expectedPt =
                  v.axis.orientation === 'v'
                    ? { x: 2 * v.axis.pos - v.pointA.x, y: v.pointA.y }
                    : { x: v.pointA.x, y: 2 * v.axis.pos - v.pointA.y };
              } else if (v.mode === 'central') {
                expectedPt = {
                  x: 2 * v.centerO.x - v.pointA.x,
                  y: 2 * v.centerO.y - v.pointA.y
                };
              } else {
                expectedPt = { x: v.pointA.x + v.vector.dx, y: v.pointA.y + v.vector.dy };
                if (
                  v.vector.to.x - v.vector.from.x !== v.vector.dx ||
                  v.vector.to.y - v.vector.from.y !== v.vector.dy
                ) {
                  geoOracleB3Violations.push(`${task.id}: vektor strelice se ne poklapa sa (dx, dy)`);
                }
              }

              const correctCand = v.candidates.find((c) => c.label === v.correctLabel);
              const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
              if (
                !correctCand ||
                correctCand.x !== expectedPt.x ||
                correctCand.y !== expectedPt.y ||
                correctOpt?.label !== `Tačka [[${v.correctLabel}]]`
              ) {
                geoOracleB3Violations.push(
                  `${task.id}: geo-grid tačan kandidat (${correctCand?.x},${correctCand?.y}) !== očekivano (${expectedPt.x},${expectedPt.y})`
                );
              }
            }
          } else if (v.mode === 'identify-transform') {
            if (!Array.isArray(v.shapeF) || !Array.isArray(v.shapeFPrime) || v.shapeF.length !== v.shapeFPrime.length) {
              geoOracleB3Violations.push(`${task.id}: identify-transform neispravni poligoni`);
            } else {
              const mapPt = (p) => {
                if (v.transformType === 'translation') {
                  return { x: p.x + v.translationVector.dx, y: p.y + v.translationVector.dy };
                }
                if (v.transformType === 'axial') {
                  return v.axis.orientation === 'v'
                    ? { x: 2 * v.axis.pos - p.x, y: p.y }
                    : { x: p.x, y: 2 * v.axis.pos - p.y };
                }
                return { x: 2 * v.centerO.x - p.x, y: 2 * v.centerO.y - p.y };
              };
              const allMatch = v.shapeF.every((p, idx) => {
                const mp = mapPt(p);
                return mp.x === v.shapeFPrime[idx].x && mp.y === v.shapeFPrime[idx].y;
              });
              const expectedMap = {
                translation: 'Translacija',
                axial: 'Osna simetrija',
                central: 'Centralna simetrija'
              };
              const expectedAns = expectedMap[v.transformType];
              if (!allMatch || task.answer.display !== expectedAns) {
                geoOracleB3Violations.push(
                  `${task.id}: identify-transform (${v.transformType}) allMatch=${allMatch}, ans="${task.answer.display}"`
                );
              }
            }
          }
        }
      }

      // Orakl 4: GEO-B4-1..3 (krug i kružnica)
      if (task.archetype === 'GEO-B4-1') {
        const v = task.visual;
        const expected = v ? EXPECTED_CIRCLE_ELEMENTS[v.element] : undefined;
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        const optLabels = (task.options || []).map((o) => o.label);
        if (!v || v.type !== 'geo-circle' || !expected || task.answer.display !== expected || correctOpt?.label !== expected) {
          geoOracleB4Violations.push(`${task.id}: GEO-B4-1 neispravan element "${v?.element}" -> "${task.answer.display}"`);
        }
        if (expected === 'Prečnik' && optLabels.includes('Tetiva')) {
          geoOracleB4Violations.push(`${task.id}: GEO-B4-1 sadrži opciju "Tetiva" kada je tačno "Prečnik"!`);
        }
      }

      if (task.archetype === 'GEO-B4-2') {
        const v = task.visual;
        if (!v || v.type !== 'geo-circle') {
          geoOracleB4Violations.push(`${task.id}: GEO-B4-2 nedostaje geo-circle`);
        } else if (v.mode === 'radius') {
          const m = /\[\[r = ([\d,]+) cm\]\]/.exec(task.prompt);
          const r = m ? parseDecSr(m[1]) : NaN;
          if (!Number.isFinite(r) || Math.abs(2 * r - task.answer.numericValue) > 1e-9) {
            geoOracleB4Violations.push(`${task.id}: GEO-B4-2 d=2r nevažeće (r=${r}, ans=${task.answer.numericValue})`);
          }
        } else if (v.mode === 'diameter') {
          const m = /\[\[d = ([\d,]+) cm\]\]/.exec(task.prompt);
          const d = m ? parseDecSr(m[1]) : NaN;
          if (!Number.isFinite(d) || Math.abs(d / 2 - task.answer.numericValue) > 1e-9) {
            geoOracleB4Violations.push(`${task.id}: GEO-B4-2 r=d/2 nevažeće (d=${d}, ans=${task.answer.numericValue})`);
          }
        } else if (v.mode === 'tangent-circles') {
          const mRR = /\[\[r₁ = (\d+) cm\]\] i \[\[r₂ = (\d+) cm\]\]/.exec(task.prompt);
          const mDR = /\[\[d₁ = (\d+) cm\]\].*\[\[r₂ = (\d+) cm\]\]/.exec(task.prompt);
          if (mRR) {
            const expected = Number(mRR[1]) + Number(mRR[2]);
            if (expected !== task.answer.numericValue) {
              geoOracleB4Violations.push(`${task.id}: GEO-B4-2 r1+r2=${expected} !== ${task.answer.numericValue}`);
            }
          } else if (mDR) {
            const expected = Number(mDR[1]) / 2 + Number(mDR[2]);
            if (expected !== task.answer.numericValue) {
              geoOracleB4Violations.push(`${task.id}: GEO-B4-2 d1/2+r2=${expected} !== ${task.answer.numericValue}`);
            }
          } else {
            geoOracleB4Violations.push(`${task.id}: GEO-B4-2 tangent-circles neprepoznat prompt`);
          }
        } else {
          geoOracleB4Violations.push(`${task.id}: GEO-B4-2 nepoznat mode="${v.mode}"`);
        }
      }

      if (task.archetype === 'GEO-B4-3') {
        const allB43Texts = [
          task.prompt,
          task.hint,
          ...(task.steps || []),
          ...(task.options || []).flatMap((o) => [o.label, o.mistakeNote || ''])
        ].join(' | ');

        if (!task.prompt.includes('d(O, p)')) {
          geoOracleB4Violations.push(`${task.id}: GEO-B4-3 ne koristi zapis d(O, p) u promptu`);
        }
        if (/(?<![A-Za-z])d\s*=/.test(allB43Texts)) {
          geoOracleB4Violations.push(`${task.id}: GEO-B4-3 sadrži golo "d =" umesto "d(O, p) ="`);
        }

        const rM = /Poluprečnik kružnice sa centrom \[\[O\]\] iznosi \[\[r = (\d+) cm\]\]/.exec(task.prompt);
        const dM = /Prečnik kružnice sa centrom \[\[O\]\] iznosi \[\[(\d+) cm\]\]/.exec(task.prompt);
        const distM = /\[\[d\(O, p\) = (\d+) cm\]\]/.exec(task.prompt);

        const r = rM ? Number(rM[1]) : dM ? Number(dM[1]) / 2 : NaN;
        const dist = distM ? Number(distM[1]) : NaN;

        if (!Number.isFinite(r) || r <= 0 || !Number.isFinite(dist) || dist < 1) {
          geoOracleB4Violations.push(`${task.id}: GEO-B4-3 neispravni parametri r=${r}, dist=${dist} (mora dist>=1)`);
        } else {
          const isCountQ = task.prompt.includes('Koliko zajedničkih tačaka');
          let expectedDisplay;
          if (isCountQ) {
            expectedDisplay = dist < r ? '[[2]]' : dist === r ? '[[1]]' : '[[0]]';
          } else {
            expectedDisplay =
              dist < r
                ? 'Prava [[p]] seče kružnicu (sečica)'
                : dist === r
                  ? 'Prava [[p]] dodiruje kružnicu (tangenta)'
                  : 'Prava [[p]] i kružnica nemaju zajedničkih tačaka';
          }
          const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
          if (task.answer.display !== expectedDisplay || correctOpt?.label !== expectedDisplay) {
            geoOracleB4Violations.push(
              `${task.id}: GEO-B4-3 za r=${r}, d(O,p)=${dist} očekivano "${expectedDisplay}", dobijeno "${task.answer.display}"`
            );
          }
        }
      }

      // Orakl 5: GEO-B5-1..4 (geometrijska tela, elementi i mreže)
      if (task.archetype === 'GEO-B5-1') {
        const v = task.visual;
        const expected = v ? EXPECTED_SOLIDS_B5_1[v.solid] : undefined;
        const optLabels = (task.options || []).map((o) => o.label);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!v || v.type !== 'geo-solid' || !expected || task.answer.display !== expected || correctOpt?.label !== expected) {
          geoOracleB5Violations.push(`${task.id}: GEO-B5-1 neispravno telo "${v?.solid}" -> "${task.answer.display}"`);
        }
        if (expected === 'Kocka' && optLabels.includes('Kvadar')) {
          geoOracleB5Violations.push(`${task.id}: GEO-B5-1 sadrži opciju "Kvadar" kada je tačno "Kocka"!`);
        }
      }

      if (task.archetype === 'GEO-B5-2') {
        const v = task.visual;
        const ref = v ? EXPECTED_POLYHEDRA_B5_2[v.solid] : undefined;
        if (!v || v.type !== 'geo-solid' || !ref) {
          geoOracleB5Violations.push(`${task.id}: GEO-B5-2 sadrži nevalidno ili oblo telo "${v?.solid}"`);
        } else {
          seenPolyhedraB5_2.add(v.solid);
          if (ref.V - ref.E + ref.F !== 2) {
            geoOracleB5Violations.push(`${task.id}: Ojlerova formula ne važi za ${v.solid}`);
          }
          const askKey = task.prompt.includes('temena')
            ? 'V'
            : task.prompt.includes('ivica')
              ? 'E'
              : task.prompt.includes('strana')
                ? 'F'
                : null;
          if (!askKey || task.answer.numericValue !== ref[askKey]) {
            geoOracleB5Violations.push(
              `${task.id}: GEO-B5-2 za ${v.solid} (${askKey}) očekivano ${askKey ? ref[askKey] : '?'}, dobijeno ${task.answer.numericValue}`
            );
          }
          const plainB52 = [task.hint, ...(task.steps || [])].join(' | ').replace(/\[\[|\]\]/g, '');
          const badDecl = /\b[34]\s+(?:ivica|bočnih)\b/i.exec(plainB52);
          if (badDecl) {
            geoOracleB5Violations.push(`${task.id}: GEO-B5-2 neispravan padež "${badDecl[0]}"`);
          }
        }
      }

      if (task.archetype === 'GEO-B5-3') {
        const v = task.visual;
        const expected = v ? EXPECTED_NETS_B5_3[v.net] : undefined;
        const optLabels = (task.options || []).map((o) => o.label);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!v || v.type !== 'geo-net' || !expected || task.answer.display !== expected || correctOpt?.label !== expected) {
          geoOracleB5Violations.push(`${task.id}: GEO-B5-3 neispravna mreža "${v?.net}" -> "${task.answer.display}"`);
        }
        if (v?.net === 'cube') {
          if (optLabels.includes('Kvadar')) {
            geoOracleB5Violations.push(`${task.id}: GEO-B5-3 sadrži opciju "Kvadar" kada je tačno "Kocka"!`);
          }
          if (![0, 1, 2].includes(v.cubeVariant)) {
            geoOracleB5Violations.push(`${task.id}: GEO-B5-3 cubeVariant=${JSON.stringify(v.cubeVariant)} nije u {0, 1, 2}`);
          } else {
            seenCubeVariants.add(v.cubeVariant);
          }
        }
      }

      if (task.archetype === 'GEO-B5-4') {
        const v = task.visual;
        if (v !== null) {
          const expected = EXPECTED_REVOLVE_B5_4[v.profile];
          const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
          if (!expected || v.type !== 'geo-revolve' || task.answer.display !== expected || correctOpt?.label !== expected) {
            geoOracleB5Violations.push(`${task.id}: GEO-B5-4 revolve "${v.profile}" -> "${task.answer.display}"`);
          }
        } else {
          const expectedConcept = task.prompt.includes('prave prizme')
            ? 'Pravougaonici'
            : task.prompt.includes('svake piramide')
              ? 'Trouglovi'
              : task.prompt.includes('nema nijednu ravnu stranu')
                ? 'Lopta'
                : null;
          const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
          if (!expectedConcept || task.answer.display !== expectedConcept || correctOpt?.label !== expectedConcept) {
            geoOracleB5Violations.push(
              `${task.id}: GEO-B5-4 konceptualno očekivano "${expectedConcept}", dobijeno "${task.answer.display}"`
            );
          }
        }
      }
    }
  }

  // Dopunsko uzorkovanje ako neki retki oblik nije pao u prvih 100 slučajnih uzoraka (0% rizika od flaky testa)
  const genB3_1 = ALL_GEOMETRIJA_BASIC_GENERATORS.find((g) => g.archetype === 'GEO-B3-1');
  for (let tries = 0; tries < 400 && seenSymmetryShapes.size < 8; tries += 1) {
    const extra = genB3_1.generate();
    if (extra.visual?.shape && EXPECTED_SYMMETRY_AXES[extra.visual.shape] === extra.answer.display) {
      seenSymmetryShapes.add(extra.visual.shape);
    }
  }
  const genB5_2 = ALL_GEOMETRIJA_BASIC_GENERATORS.find((g) => g.archetype === 'GEO-B5-2');
  for (let tries = 0; tries < 400 && seenPolyhedraB5_2.size < 10; tries += 1) {
    const extra = genB5_2.generate();
    const ref = extra.visual?.solid ? EXPECTED_POLYHEDRA_B5_2[extra.visual.solid] : null;
    if (ref && ref.V - ref.E + ref.F === 2) {
      seenPolyhedraB5_2.add(extra.visual.solid);
    }
  }
  const genB5_3 = ALL_GEOMETRIJA_BASIC_GENERATORS.find((g) => g.archetype === 'GEO-B5-3');
  for (let tries = 0; tries < 400 && seenCubeVariants.size < 3; tries += 1) {
    const extra = genB5_3.generate();
    if (extra.visual?.net === 'cube' && [0, 1, 2].includes(extra.visual.cubeVariant)) {
      seenCubeVariants.add(extra.visual.cubeVariant);
    }
  }
} finally {
  if (prevGlobalDocument === undefined) {
    delete globalThis.document;
  } else {
    globalThis.document = prevGlobalDocument;
  }
}

// Proveri Ojlerovu invarijantu za svih 10 definisanih poliedara u tabeli
const all10PolyhedraEulerOk =
  Object.keys(EXPECTED_POLYHEDRA_B5_2).length === 10 &&
  seenPolyhedraB5_2.size === 10 &&
  seenCubeVariants.size === 3 &&
  Object.values(EXPECTED_POLYHEDRA_B5_2).every(({ V, E, F }) => V - E + F === 2);

check(
  `Stres-test generisao tačno ${ALL_GEOMETRIJA_BASIC_GENERATORS.length * SAMPLES_PER_ARCHETYPE} zadataka za geometrija-basic.js (ukupno ${generatedTasks.length + algebraTasks.length + geoTasks.length} zadataka za MA.1.1 + MA.1.2 + MA.1.3)`,
  geoTasks.length === 1800 && generatedTasks.length + algebraTasks.length + geoTasks.length === 5400
);

check(
  'Higijena svih 1 800 geometrija-basic zadataka: nula NaN/undefined/Infinity/−0, razmaka ispred °, ASCII "-" u math tokenima, neuravnoteženih [[ ]], emodžija i praznih nagoveštaja/koraka; svi num imaju "Upiši broj..."',
  geoHygieneViolations.length === 0,
  geoHygieneViolations.slice(0, 8).join('; ')
);

check(
  'Svi MC4 zadaci u geometrija-basic (1 200 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
  geoMc4Violations.length === 0,
  geoMc4Violations.slice(0, 8).join('; ')
);

check(
  'Svi NUM zadaci u geometrija-basic (600 primeraka): prihvataju čist broj, jedinicu (°, stepeni, cm, centimetara, цм), odbijaju pogrešne brojeve (invalidFormat:false), a za "", "-", "abc" vraćaju invalidFormat:true',
  geoNumViolations.length === 0,
  geoNumViolations.slice(0, 8).join('; ')
);

check(
  'Nezavisni geometrijski orakl GEO-B1-1..4 (400/400): uglovi u (0°, 360°), uporedni a+b===180, unakrsni a===b, paralelni a ili 180−a',
  geoOracleB1Violations.length === 0,
  geoOracleB1Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni geometrijski orakl GEO-B2-1..4 (400/400): zbir uglova trougla 180°, nejednakost trougla bez Pitagorinih trojki, četvorougao 360° / paralelogram 180°, 0 lažnih hijerarhijskih tvrdnji',
  geoOracleB2Violations.length === 0,
  geoOracleB2Violations.slice(0, 8).join('; ')
);

check(
  `Nezavisni geometrijski orakl GEO-B3-1..3 (300/300): tačan broj osa simetrije za svih 8 figura (viđeno ${seenSymmetryShapes.size}/8), sve geo-grid tačke i poligoni u [1..9]×[1..7] bez preklapanja sa A/O`,
  geoOracleB3Violations.length === 0 && seenSymmetryShapes.size === 8,
  geoOracleB3Violations.length
    ? geoOracleB3Violations.slice(0, 8).join('; ')
    : `Viđeno figura simetrije: ${seenSymmetryShapes.size}/8`
);

check(
  'Nezavisni geometrijski orakl GEO-B4-1..3 (300/300): bez "Tetiva" kad je tačno "Prečnik", tačno d=2r, GEO-B4-3 strogo d(O, p) (nikad golo d=) i dist >= 1',
  geoOracleB4Violations.length === 0,
  geoOracleB4Violations.slice(0, 8).join('; ')
);

check(
  `Nezavisni geometrijski orakl GEO-B5-1..4 (400/400): bez "Kvadar" kad je tačno "Kocka", Ojlerova invarijanta V−E+F===2 za svih 10 poliedara (0 oblih tela, viđeno ${seenPolyhedraB5_2.size}/10), cubeVariant ∈ {0,1,2}`,
  geoOracleB5Violations.length === 0 && all10PolyhedraEulerOk && seenCubeVariants.size >= 1,
  geoOracleB5Violations.slice(0, 8).join('; ')
);

check(
  'Ćirilična transliteracija svih 1 800 geometrija-basic zadataka: 0 zaostalih [[ ]], 0 цм u generisanim tekstovima, 0 nekonvertovanih srpskih reči',
  geoCyrillicViolations.length === 0,
  geoCyrillicViolations.slice(0, 8).join('; ')
);

check(
  `SVG render smoke-test (geometry-svg.js) za sve geometrijske vizuale (${seenGeoVisualTypes.size}/8 tipova, Lat + Ћир sa rešenjem): 0 izuzetaka, 0 NaN/undefined, 0 цм`,
  geoSvgViolations.length === 0 && seenGeoVisualTypes.size === 8,
  geoSvgViolations.length
    ? geoSvgViolations.slice(0, 8).join('; ')
    : `Viđeno geo-* visual tipova: ${[...seenGeoVisualTypes].join(', ')}`
);

// ============================================================================
// 8. FAZA 2 STRES-TEST (MA.1.4): 1 800 ZADATAKA ZA MERENJE-BASIC.JS
// ============================================================================
section('8. Faza 2 stres-test (MA.1.4): 1 800 zadataka za merenje-basic.js (18 arhetipova × 100)');

const merenjeCodeNoComments = stripJsComments(readText('assets/js/tasks/merenje-basic.js'));
check(
  'merenje-basic.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(merenjeCodeNoComments),
  'Pronađeno .toFixed( u assets/js/tasks/merenje-basic.js'
);

check(
  'MERENJE_BASIC_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (MER-B1-1..MER-B5-3: 12 mc4 + 6 num)',
  Object.keys(MERENJE_BASIC_GENERATORS).length === 5 &&
    ALL_MERENJE_BASIC_GENERATORS.length === 18 &&
    ALL_MERENJE_BASIC_GENERATORS.filter((g) => g.kind === 'mc4').length === 12 &&
    ALL_MERENJE_BASIC_GENERATORS.filter((g) => g.kind === 'num').length === 6,
  `Teme: ${Object.keys(MERENJE_BASIC_GENERATORS).length}, arhetipovi: ${ALL_MERENJE_BASIC_GENERATORS.length}`
);

const ALLOWED_PROTRACTOR_ANGLES = new Set([
  25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75,
  105, 110, 115, 120, 125, 130, 135, 140, 145, 150, 155
]);

const ALLOWED_MAP_SCALES = new Set([
  '1 : 100 000',
  '1 : 200 000',
  '1 : 300 000',
  '1 : 400 000',
  '1 : 500 000',
  '1 : 1 000 000'
]);
const ALLOWED_PLAN_SCALES = new Set(['1 : 50', '1 : 100', '1 : 200']);
const EXPECTED_MER_NUM_UNITS = ['g', 'kg', 'dinara', "'", 'cm²', 'm²', 'a', 'm'];

const CYR_SI_UNIT_REGEX =
  /(?<![А-Яа-яЂђЈјЉљЊњЋћЏџ])(?:цм|мм|дм|км|кг|м[²³]|л|мл|ха|мин)(?![А-Яа-яЂђЈјЉљЊњЋћЏџ])/iu;

function fmtIntQa(n) {
  const clean = Object.is(n, -0) || n === 0 ? 0 : Math.trunc(n);
  const neg = clean < 0;
  const digits = String(Math.abs(clean));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

function collectSvgNodes(node, out = []) {
  out.push(node);
  for (const child of node.children || []) {
    collectSvgNodes(child, out);
  }
  return out;
}

function inspectMeasurementSvgTree(svg, visual, script, showSolution, issues, ctx) {
  inspectSvgTree(svg, issues, ctx);

  const nodes = collectSvgNodes(svg);
  const textNodes = nodes.filter((n) => n.tagName === 'text');
  const allTexts = textNodes.map((n) => n.textContent || '');

  // Dodatne provere za sve merne SVG-ove: 0 preslovljenih SI jedinica, 0 razmaka ispred '
  for (const n of nodes) {
    if (typeof n.textContent === 'string' && n.textContent.length > 0) {
      if (CYR_SI_UNIT_REGEX.test(n.textContent)) {
        issues.push(`${ctx}: preslovljena SI jedinica u SVG tekstu "${n.textContent}"`);
      }
      if (/\d\s+[°'′]/.test(n.textContent)) {
        issues.push(`${ctx}: razmak ispred °/' u SVG tekstu "${n.textContent}"`);
      }
    }
    const aria = n.attrs?.['aria-label'];
    if (typeof aria === 'string' && CYR_SI_UNIT_REGEX.test(aria)) {
      issues.push(`${ctx}: preslovljena SI jedinica u aria-label="${aria}"`);
    }
  }

  if (visual.type === 'meas-protractor') {
    const cx = 190;
    const cy = 186;
    const outerR = 148;
    const rayLen = outerR + 18;
    const angleDeg = Number(visual.angleDeg);

    // Provera trigonometrije krakova OA (0°) i OB (angleDeg)
    const redRays = nodes.filter(
      (n) =>
        n.tagName === 'line' &&
        n.attrs.stroke === '#C8432E' &&
        Math.abs(Number(n.attrs.x1) - cx) < 0.05 &&
        Math.abs(Number(n.attrs.y1) - cy) < 0.05
    );
    if (redRays.length !== 2) {
      issues.push(`${ctx}: očekivana 2 crvena kraka iz centra uglomera, pronađeno ${redRays.length}`);
    } else {
      const rayAngles = redRays.map((r) => {
        const dx = Number(r.attrs.x2) - cx;
        const dy = cy - Number(r.attrs.y2);
        const len = Math.hypot(dx, dy);
        if (Math.abs(len - rayLen) > 0.1) {
          issues.push(`${ctx}: dužina kraka uglomera je ${len.toFixed(2)}, očekivano ${rayLen}`);
        }
        return (Math.atan2(dy, dx) * 180) / Math.PI;
      });
      const hasZeroRay = rayAngles.some((deg) => Math.abs(deg) < 0.05);
      const hasTargetRay = rayAngles.some((deg) => Math.abs(deg - angleDeg) < 0.05);
      if (!hasZeroRay || !hasTargetRay) {
        issues.push(
          `${ctx}: trigonometrija uglomera netačna — očekivano 0° i ${angleDeg}°, dobijeno [${rayAngles.map((a) => a.toFixed(2)).join(', ')}]`
        );
      }
    }

    // Provera tačke preseka kraka OB sa spoljnom skalom uglomera
    const rad = (angleDeg * Math.PI) / 180;
    const expHitX = cx + outerR * Math.cos(rad);
    const expHitY = cy - outerR * Math.sin(rad);
    const scaleHit = nodes.find(
      (n) => n.tagName === 'circle' && n.attrs.fill === '#C8432E' && Math.abs(Number(n.attrs.r) - 3.4) < 0.05
    );
    if (
      !scaleHit ||
      Math.abs(Number(scaleHit.attrs.cx) - expHitX) > 0.05 ||
      Math.abs(Number(scaleHit.attrs.cy) - expHitY) > 0.05
    ) {
      issues.push(
        `${ctx}: tačka preseka na uglomeru (${scaleHit?.attrs.cx},${scaleHit?.attrs.cy}) !== (${expHitX.toFixed(2)},${expHitY.toFixed(2)})`
      );
    }

    // Pečat rešenja sme da postoji samo kad je showSolution === true
    const hasSolBadge = allTexts.some((txt) => txt === `α = ${angleDeg}°`);
    if (showSolution && !hasSolBadge) {
      issues.push(`${ctx}: nedostaje pečat rešenja "α = ${angleDeg}°" pri showSolution=true`);
    }
    if (!showSolution && allTexts.some((txt) => txt.includes('α ='))) {
      issues.push(`${ctx}: pečat rešenja curi pri showSolution=false`);
    }
  } else if (visual.type === 'meas-figure') {
    // Obavezni srpski znak pravog ugla: kružni luk (path sa 'A ') + tačka (circle r=2.6, fill=#1A7557), NIKADA kvadratić!
    const hasRightAngleArc = nodes.some(
      (n) => n.tagName === 'path' && n.attrs.stroke === '#1A7557' && /\bA\s+[\d.]+\s+[\d.]+/.test(n.attrs.d || '')
    );
    const hasRightAngleDot = nodes.some(
      (n) => n.tagName === 'circle' && n.attrs.fill === '#1A7557' && Math.abs(Number(n.attrs.r) - 2.6) < 0.05
    );
    const hasForbiddenSquareMarker = nodes.some((n) => {
      if (n.tagName !== 'rect') return false;
      const w = Number(n.attrs.width);
      const h = Number(n.attrs.height);
      return Number.isFinite(w) && Number.isFinite(h) && w <= 30 && h <= 30;
    });

    if (!hasRightAngleArc || !hasRightAngleDot) {
      issues.push(
        `${ctx}: nedostaje srpski znak pravog ugla (luk+tačka) za shape=${visual.shape} (arc=${hasRightAngleArc}, dot=${hasRightAngleDot})`
      );
    }
    if (hasForbiddenSquareMarker) {
      issues.push(`${ctx}: pronađen zabranjeni kvadratić pravog ugla u meas-figure (${visual.shape})`);
    }

    // Za opšti trougao: obavezna isprekidana vertikalna visina h unutar osnovice + oznaka h = ...
    if (visual.shape === 'triangle-height') {
      const poly = nodes.find((n) => n.tagName === 'polygon');
      const dashedHeight = nodes.find(
        (n) =>
          n.tagName === 'line' &&
          typeof n.attrs['stroke-dasharray'] === 'string' &&
          n.attrs['stroke-dasharray'].trim().length > 0 &&
          Math.abs(Number(n.attrs.x1) - Number(n.attrs.x2)) < 0.05 &&
          Number(n.attrs.y1) < Number(n.attrs.y2)
      );
      if (!dashedHeight) {
        issues.push(`${ctx}: nedostaje isprekidana vertikalna visina h za triangle-height`);
      } else if (poly && typeof poly.attrs.points === 'string') {
        const xs = poly.attrs.points
          .trim()
          .split(/\s+/)
          .map((pair) => Number(pair.split(',')[0]));
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const hx = Number(dashedHeight.attrs.x1);
        if (!(hx > minX && hx < maxX)) {
          issues.push(`${ctx}: visina h (x=${hx}) nije strogo unutar osnovice (${minX}, ${maxX})`);
        }
      }
      const expectedHLabel = `h = ${visual.h} ${visual.unit || 'cm'}`;
      if (!allTexts.includes(expectedHLabel)) {
        issues.push(`${ctx}: nedostaje oznaka visine "${expectedHLabel}"`);
      }
    }
  } else if (visual.type === 'meas-map') {
    const hasCheckBadge = allTexts.some((txt) => txt === `✓ ${visual.answerText}`);
    if (showSolution && !hasCheckBadge) {
      issues.push(`${ctx}: nedostaje pečat rešenja "✓ ${visual.answerText}" na karti`);
    }
    if (!showSolution && allTexts.some((txt) => txt.includes('✓'))) {
      issues.push(`${ctx}: pečat rešenja na karti curi pri showSolution=false`);
    }
    const expectedNorth = script === 'cyrl' ? 'С' : 'S';
    if (!allTexts.includes(expectedNorth)) {
      issues.push(`${ctx}: nedostaje oznaka severa "${expectedNorth}" na karti`);
    }
    const expectedScalePrefix = script === 'cyrl' ? 'Размера' : 'Razmera';
    if (!allTexts.some((txt) => txt === `${expectedScalePrefix} ${visual.scaleText}`)) {
      issues.push(`${ctx}: nedostaje traka razmere "${expectedScalePrefix} ${visual.scaleText}"`);
    }
  } else if (visual.type === 'meas-floorplan') {
    const solPrefix = script === 'cyrl' ? 'Стварно:' : 'Stvarno:';
    const expectedSol = `${solPrefix} ${visual.answerText}`;
    const hasSol = allTexts.includes(expectedSol);
    if (showSolution && !hasSol) {
      issues.push(`${ctx}: nedostaje pečat rešenja "${expectedSol}" na planu`);
    }
    if (!showSolution && allTexts.some((txt) => txt.startsWith('Stvarno:') || txt.startsWith('Стварно:'))) {
      issues.push(`${ctx}: pečat rešenja na planu curi pri showSolution=false`);
    }
    const expectedRoomTitle = t(visual.roomTitle || 'Plan sobe', script);
    if (!allTexts.includes(expectedRoomTitle)) {
      issues.push(`${ctx}: nedostaje prevedeni naslov prostorije "${expectedRoomTitle}"`);
    }
  }
}

function parseNormalizedAngleLabel(label) {
  const plain = String(label || '').replace(/\[\[|\]\]/g, '').trim();
  const fullM = /^(\d+)°\s(\d+)'$/.exec(plain);
  if (fullM) {
    return { deg: Number(fullM[1]), min: Number(fullM[2]), hadMin: true };
  }
  const degOnlyM = /^(\d+)°$/.exec(plain);
  if (degOnlyM) {
    return { deg: Number(degOnlyM[1]), min: 0, hadMin: false };
  }
  return null;
}

const merTasks = [];
const merHygieneViolations = [];
const merMc4Violations = [];
const merNumViolations = [];
const merOracleB1Violations = [];
const merOracleB2Violations = [];
const merOracleB3Violations = [];
const merOracleB4Violations = [];
const merOracleB5Violations = [];
const merCyrillicViolations = [];
const merSvgViolations = [];

const seenMerNumUnits = new Set();
const seenMerVisualTypes = new Set();
const seenMeasFigureShapes = new Set();
const seenMeasMapTargets = new Set();

const prevGlobalDocMer = globalThis.document;
globalThis.document = createMockSvgDocument();

try {
  for (const gen of ALL_MERENJE_BASIC_GENERATORS) {
    for (let i = 0; i < SAMPLES_PER_ARCHETYPE; i += 1) {
      const task = gen.generate();
      merTasks.push(task);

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
      if (task.visual && typeof task.visual === 'object') {
        for (const vKey of ['mapLabel', 'realLabel', 'scaleText', 'answerText', 'roomTitle', 'wallLabel']) {
          if (typeof task.visual[vKey] === 'string') {
            textFields.push({ field: `visual.${vKey}`, value: task.visual[vKey] });
          }
        }
      }

      if (typeof task.prompt !== 'string' || task.prompt.trim().length === 0) {
        merHygieneViolations.push(`${task.id}: prazan prompt`);
      }
      if (typeof task.hint !== 'string' || task.hint.trim().length < 5) {
        merHygieneViolations.push(`${task.id}: prazan ili prekratak hint`);
      }
      if (
        !Array.isArray(task.steps) ||
        task.steps.length === 0 ||
        task.steps.some((s) => typeof s !== 'string' || s.trim().length === 0)
      ) {
        merHygieneViolations.push(`${task.id}: prazni ili neispravni steps`);
      }

      // Higijena teksta i ćirilična transliteracija
      for (const { field, value } of textFields) {
        if (typeof value !== 'string') {
          merHygieneViolations.push(`${task.id}.${field}: nije string (${typeof value})`);
          continue;
        }
        if (/\b(?:NaN|undefined|Infinity)\b/.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: sadrži NaN/undefined/Infinity (${value})`);
        }
        if (/[−-]0(?![,\d])/.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: sadrži −0 (${value})`);
        }
        if (/\b\d+\.\d+\b/.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: engleska decimalna tačka (${value})`);
        }
        if (/\d+,\d*0(?!\d)/.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: suvišna nula posle zareza (${value})`);
        }
        if (/\d\s+[°'′]/.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: razmak ispred °/' (${value})`);
        }
        if (/(?<!\d)0['′]/.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: zabranjeni 0' rep (${value})`);
        }
        if (/\b\d{5,}\b/.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: spojen broj sa 5+ cifara bez razmaka (${value})`);
        }
        if (hasUnbalancedBrackets(value)) {
          merHygieneViolations.push(`${task.id}.${field}: neuravnotežene [[ ili ]] (${value})`);
        }
        if (EMOJI_REGEX.test(value)) {
          merHygieneViolations.push(`${task.id}.${field}: sadrži emodži (${value})`);
        }

        const segs = parseRichSegments(value);
        for (const seg of segs) {
          if (seg.type === 'math') {
            if (/-/.test(seg.value)) {
              merHygieneViolations.push(`${task.id}.${field}: ASCII '-' u math tokenu [[${seg.value}]]`);
            }
            if (/\d\s+[°'′]/.test(seg.value)) {
              merHygieneViolations.push(`${task.id}.${field}: razmak ispred °/' u math tokenu [[${seg.value}]]`);
            }
          } else {
            if (field.startsWith('visual.')) continue;
            const convertedSeg = t(seg.value, 'cyrl');
            const withoutAllowedSi = convertedSeg.replace(
              /\b\d+(?:,\d+)?\s?(?:(?:mm|cm|dm|m)[²³]|(?:mm|cm|dm|km|mg|kg|ml|dl|hl|ha|m|g|l)\b)/g,
              ''
            );
            if (/[A-Za-zČčĆćĐđŠšŽž]/.test(withoutAllowedSi)) {
              merCyrillicViolations.push(
                `${task.id}.${field}: nekonvertovano latinično slovo u "${convertedSeg}"`
              );
            }
          }
        }

        const cyr = t(value, 'cyrl');
        const lat = t(value, 'latn');
        if (cyr.includes('[[') || cyr.includes(']]') || lat.includes('[[') || lat.includes(']]')) {
          merCyrillicViolations.push(`${task.id}.${field}: zaostale [[ ili ]] posle t()`);
        }
        if (!field.startsWith('visual.') && CYR_SI_UNIT_REGEX.test(cyr)) {
          const hit = cyr.match(CYR_SI_UNIT_REGEX);
          merCyrillicViolations.push(`${task.id}.${field}: preslovljena SI jedinica "${hit?.[0]}" u "${cyr}"`);
        }
      }

      // SVG DOM smoke-test za sve vizuelne zadatke iz merenje-basic (oba pisma × oba režima)
      if (task.visual !== null) {
        seenMerVisualTypes.add(task.visual.type);
        if (task.visual.type === 'meas-figure' && task.visual.shape) {
          seenMeasFigureShapes.add(task.visual.shape);
        }
        if (task.visual.type === 'meas-map' && task.visual.unknownTarget) {
          seenMeasMapTargets.add(task.visual.unknownTarget);
        }
        for (const script of ['latn', 'cyrl']) {
          for (const showSolution of [false, true]) {
            const ctx = `${task.id}[${script},sol=${showSolution}]`;
            try {
              const svg = buildMeasurementVisualSvg(task.visual, script, showSolution);
              if (!svg || svg.tagName !== 'svg' || !svg.attrs.viewBox || svg.children.length === 0) {
                merSvgViolations.push(`${ctx}: neispravan SVG`);
              } else {
                inspectMeasurementSvgTree(svg, task.visual, script, showSolution, merSvgViolations, ctx);
              }
            } catch (err) {
              merSvgViolations.push(`${ctx}: izuzetak u buildMeasurementVisualSvg: ${err.message}`);
            }
          }
        }
      }

      // Provera MC4 zadataka (1 200 primeraka)
      if (task.kind === 'mc4') {
        if (!Array.isArray(task.options) || task.options.length !== 4) {
          merMc4Violations.push(`${task.id}: nema tačno 4 opcije`);
        } else {
          const labels = new Set(task.options.map((o) => o.label));
          const canonLabels = new Set(
            task.options.map((o) => o.label.replace(/\[\[|\]\]/g, '').trim().toLowerCase())
          );
          if (labels.size !== 4 || canonLabels.size !== 4) {
            merMc4Violations.push(
              `${task.id}: duplirane opcije (${task.options.map((o) => o.label).join(', ')})`
            );
          }

          const correctRes = checkTaskAnswer(task, task.correctOptionId);
          if (!correctRes.isCorrect || correctRes.invalidFormat !== false) {
            merMc4Violations.push(`${task.id}: checkTaskAnswer(correctOptionId) vratio neočekivan rezultat`);
          }

          const wrongOpts = task.options.filter((o) => o.id !== task.correctOptionId);
          if (wrongOpts.length !== 3) {
            merMc4Violations.push(`${task.id}: broj netačnih opcija je ${wrongOpts.length} umesto 3`);
          }
          for (const wOpt of wrongOpts) {
            const wRes = checkTaskAnswer(task, wOpt.id);
            if (wRes.isCorrect !== false || wRes.invalidFormat !== false) {
              merMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} neispravno ocenjena`);
            }
            if (typeof wRes.feedback !== 'string' || wRes.feedback.trim().length < 5) {
              merMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} nema neprazan feedback`);
            }
          }
        }
      }

      // Provera NUM zadataka (600 primeraka) i svih 8 mernih jedinica
      if (task.kind === 'num') {
        const disp = task.answer?.display;
        const numVal = task.answer?.numericValue;
        const unit = task.answer?.unit || '';

        if (task.inputPlaceholder !== 'Upiši broj...') {
          merHygieneViolations.push(
            `${task.id}: inputPlaceholder=${JSON.stringify(task.inputPlaceholder)} (mora "Upiši broj...")`
          );
        }
        if (!Number.isFinite(numVal) || Object.is(numVal, -0)) {
          merNumViolations.push(`${task.id}: neispravan numericValue (${numVal})`);
        }
        if (!EXPECTED_MER_NUM_UNITS.includes(unit)) {
          merNumViolations.push(`${task.id}: neočekivan unit=${JSON.stringify(unit)}`);
        } else {
          seenMerNumUnits.add(unit);
        }

        const dispRes = checkTaskAnswer(task, disp);
        if (!dispRes.isCorrect || dispRes.invalidFormat !== false) {
          merNumViolations.push(`${task.id}: checkTaskAnswer(display="${disp}") vratio false`);
        }

        const plainStr = String(numVal);
        const groupedStr = fmtIntQa(numVal);
        const validInputs = [plainStr, groupedStr, `  ${plainStr}  `];

        if (unit === 'g') {
          validInputs.push(`${plainStr} g`, `${plainStr}g`, `${groupedStr} g`, `${plainStr} grama`, `${plainStr} г`, `${plainStr} грама`);
        } else if (unit === 'kg') {
          validInputs.push(`${plainStr} kg`, `${plainStr}kg`, `${groupedStr} kg`, `${plainStr} kilograma`, `${plainStr} кг`, `${plainStr} килограма`);
        } else if (unit === 'dinara') {
          validInputs.push(`${plainStr} dinara`, `${plainStr} din`, `${plainStr} din.`, `${plainStr} rsd`, `${plainStr} динара`, `${plainStr} дин`);
        } else if (unit === "'") {
          validInputs.push(`${plainStr}'`, `${plainStr}′`, `${plainStr}’`, `${plainStr} min`, `${plainStr} minuta`, `${plainStr} мин`, `${plainStr} минута`);
        } else if (unit === 'cm²') {
          validInputs.push(
            `${plainStr} cm²`,
            `${plainStr}cm²`,
            `${plainStr} cm2`,
            `${plainStr}cm2`,
            `${plainStr} cm^2`,
            `${plainStr} цм²`,
            `${plainStr} цм2`,
            `${plainStr} kvadratnih centimetara`,
            `${plainStr} квадратних центиметара`
          );
        } else if (unit === 'm²') {
          validInputs.push(
            `${plainStr} m²`,
            `${plainStr}m²`,
            `${plainStr} m2`,
            `${plainStr}m2`,
            `${plainStr} m^2`,
            `${plainStr} м²`,
            `${plainStr} м2`,
            `${plainStr} kvadratnih metara`,
            `${plainStr} квадратних метара`
          );
        } else if (unit === 'a') {
          validInputs.push(`${plainStr} a`, `${plainStr}a`, `${plainStr} ari`, `${plainStr} а`, `${plainStr} ари`);
        } else if (unit === 'm') {
          validInputs.push(`${plainStr} m`, `${plainStr}m`, `${plainStr} metara`, `${plainStr} м`, `${plainStr} метара`);
        }

        for (const variant of validInputs) {
          const r = checkTaskAnswer(task, variant);
          if (!r.isCorrect || r.invalidFormat !== false) {
            merNumViolations.push(`${task.id}: odbijena validna varijanta "${variant}" (unit=${unit}, val=${numVal})`);
          }
        }

        // Odbija pogrešne brojeve sa invalidFormat: false
        for (const wrongNum of [String(numVal + 1), String(numVal + 7)]) {
          const wr = checkTaskAnswer(task, wrongNum);
          if (wr.isCorrect !== false || wr.invalidFormat !== false) {
            merNumViolations.push(
              `${task.id}: pogrešan broj "${wrongNum}" dao {isCorrect:${wr.isCorrect}, invalidFormat:${wr.invalidFormat}}`
            );
          }
        }

        // Za "", "-", "abc" i samu jedinicu vraća invalidFormat: true
        const invalidInputs = ['', '   ', '-', '−', 'abc', unit];
        for (const inv of invalidInputs) {
          const ir = checkTaskAnswer(task, inv);
          if (
            ir.isCorrect !== false ||
            ir.invalidFormat !== true ||
            typeof ir.feedback !== 'string' ||
            ir.feedback.trim().length === 0
          ) {
            merNumViolations.push(
              `${task.id}: nevalidan unos ${JSON.stringify(inv)} dao {isCorrect:${ir.isCorrect}, invalidFormat:${ir.invalidFormat}}`
            );
          }
        }
      }

      // ----------------------------------------------------------------------
      // NEZAVISNI MATEMATIČKI ORAKLI ZA MA.1.4 (MER-B1-1..MER-B5-3)
      // ----------------------------------------------------------------------

      // Orakl 1: MER-B1-1..4 (dužina, masa, vreme, kusur)
      if (task.archetype === 'MER-B1-1') {
        const mMc = /\[\[(\d+)\s+m\s+(\d+)\s+cm\]\]/.exec(task.prompt);
        const mKm = /\[\[([\d,]+)\s+km\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (mMc) {
          const expected = 100 * Number(mMc[1]) + Number(mMc[2]);
          const expectedDisp = `[[${fmtIntQa(expected)} cm]]`;
          if (
            task.answer.numericValue !== expected ||
            task.answer.unit !== 'cm' ||
            task.answer.display !== expectedDisp ||
            correctOpt?.label !== expectedDisp
          ) {
            merOracleB1Violations.push(`${task.id}: MER-B1-1 m+cm=${expected} !== ${task.answer.numericValue}`);
          }
        } else if (mKm) {
          const expected = Math.round(parseDecSr(mKm[1]) * 1000);
          const expectedDisp = `[[${fmtIntQa(expected)} m]]`;
          if (
            task.answer.numericValue !== expected ||
            task.answer.unit !== 'm' ||
            task.answer.display !== expectedDisp ||
            correctOpt?.label !== expectedDisp
          ) {
            merOracleB1Violations.push(`${task.id}: MER-B1-1 km->m=${expected} !== ${task.answer.numericValue}`);
          }
        } else {
          merOracleB1Violations.push(`${task.id}: MER-B1-1 neprepoznat prompt "${task.prompt}"`);
        }
      }

      if (task.archetype === 'MER-B1-2') {
        const mKg = /\[\[(\d+)\s+kg\s+(\d+)\s+g\]\]/.exec(task.prompt);
        const mT = /\[\[(\d+)\s+t\s+(\d+)\s+kg\]\]/.exec(task.prompt);
        if (mKg) {
          const expected = 1000 * Number(mKg[1]) + Number(mKg[2]);
          if (task.answer.numericValue !== expected || task.answer.unit !== 'g') {
            merOracleB1Violations.push(`${task.id}: MER-B1-2 kg+g=${expected} !== ${task.answer.numericValue}`);
          }
        } else if (mT) {
          const expected = 1000 * Number(mT[1]) + Number(mT[2]);
          if (task.answer.numericValue !== expected || task.answer.unit !== 'kg') {
            merOracleB1Violations.push(`${task.id}: MER-B1-2 t+kg=${expected} !== ${task.answer.numericValue}`);
          }
        } else {
          merOracleB1Violations.push(`${task.id}: MER-B1-2 neprepoznat prompt "${task.prompt}"`);
        }
      }

      if (task.archetype === 'MER-B1-3') {
        const mTime = /\[\[(\d+)\s+h\s+(\d+)\s+min\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!mTime) {
          merOracleB1Violations.push(`${task.id}: MER-B1-3 neprepoznat prompt "${task.prompt}"`);
        } else {
          const h = Number(mTime[1]);
          const min = Number(mTime[2]);
          const expected = 60 * h + min;
          const wrongBase100 = 100 * h + min;
          const expectedDisp = `[[${fmtIntQa(expected)} min]]`;
          if (
            !(min > 0 && min < 60) ||
            task.answer.numericValue !== expected ||
            task.answer.numericValue === wrongBase100 ||
            task.answer.unit !== 'min' ||
            correctOpt?.label !== expectedDisp
          ) {
            merOracleB1Violations.push(`${task.id}: MER-B1-3 vreme ${h}h ${min}min -> ${task.answer.numericValue} !== ${expected}`);
          }
        }
      }

      if (task.archetype === 'MER-B1-4') {
        const mMoney = /kupio\s+\[\[(\d+)\]\]\s+istih\s+svezaka\s+po\s+ceni\s+od\s+\[\[(\d+)\]\]\s+dinara[\s\S]*?novčanicom\s+od\s+\[\[([\d\s]+)\]\]\s+dinara/.exec(
          task.prompt
        );
        if (!mMoney) {
          merOracleB1Violations.push(`${task.id}: MER-B1-4 neprepoznat prompt "${task.prompt}"`);
        } else {
          const k = Number(mMoney[1]);
          const c = Number(mMoney[2]);
          const paid = Number(mMoney[3].replace(/\s+/g, ''));
          const bill = k * c;
          const expected = paid - bill;
          if (!(paid > bill) || task.answer.numericValue !== expected || task.answer.unit !== 'dinara') {
            merOracleB1Violations.push(
              `${task.id}: MER-B1-4 paid=${paid}, bill=${bill}, expected=${expected}, actual=${task.answer.numericValue}`
            );
          }
        }
      }

      // Orakl 2: MER-B2-1..4 (uglomer i stepeni/minuti)
      if (task.archetype === 'MER-B2-1') {
        const v = task.visual;
        const deg = v?.angleDeg;
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (
          !v ||
          v.type !== 'meas-protractor' ||
          !ALLOWED_PROTRACTOR_ANGLES.has(deg) ||
          deg % 5 !== 0 ||
          task.answer.numericValue !== deg ||
          correctOpt?.label !== `[[${deg}°]]`
        ) {
          merOracleB2Violations.push(`${task.id}: MER-B2-1 nevažeći uglomer angleDeg=${deg}`);
        }
      }

      if (task.archetype === 'MER-B2-2') {
        const mAng = /\[\[(\d+)°\s(\d+)'\]\]/.exec(task.prompt);
        if (!mAng) {
          merOracleB2Violations.push(`${task.id}: MER-B2-2 neprepoznat prompt "${task.prompt}"`);
        } else {
          const a = Number(mAng[1]);
          const b = Number(mAng[2]);
          const expected = 60 * a + b;
          if (!(b > 0 && b <= 59) || task.answer.numericValue !== expected || task.answer.unit !== "'") {
            merOracleB2Violations.push(`${task.id}: MER-B2-2 ${a}° ${b}' -> ${task.answer.numericValue} !== ${expected}`);
          }
        }
      }

      if (task.archetype === 'MER-B2-3') {
        const mAdd = /\[\[(\d+)°\s(\d+)'\s\+\s(\d+)°\s(\d+)'\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!mAdd) {
          merOracleB2Violations.push(`${task.id}: MER-B2-3 neprepoznat prompt "${task.prompt}"`);
        } else {
          const a1 = Number(mAdd[1]);
          const b1 = Number(mAdd[2]);
          const a2 = Number(mAdd[3]);
          const b2 = Number(mAdd[4]);
          const totalMin = (a1 + a2) * 60 + b1 + b2;
          const expDeg = Math.floor(totalMin / 60);
          const expMin = totalMin % 60;
          const expectedLabel = expMin === 0 ? `[[${expDeg}°]]` : `[[${expDeg}° ${expMin}']]`;
          if (
            !(b1 + b2 >= 60) ||
            !(expMin >= 0 && expMin <= 59) ||
            task.answer.display !== expectedLabel ||
            correctOpt?.label !== expectedLabel
          ) {
            merOracleB2Violations.push(
              `${task.id}: MER-B2-3 očekivano "${expectedLabel}", dobijeno "${task.answer.display}"`
            );
          }
          for (const opt of task.options || []) {
            const parsed = parseNormalizedAngleLabel(opt.label);
            if (!parsed || parsed.min < 0 || parsed.min > 59 || (parsed.hadMin && parsed.min === 0)) {
              merOracleB2Violations.push(`${task.id}: MER-B2-3 nenormalizovana opcija "${opt.label}"`);
            }
          }
        }
      }

      if (task.archetype === 'MER-B2-4') {
        const mSub = /\[\[(\d+)°\s−\s(\d+)°\s(\d+)'\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!mSub) {
          merOracleB2Violations.push(`${task.id}: MER-B2-4 neprepoznat prompt "${task.prompt}"`);
        } else {
          const A = Number(mSub[1]);
          const a = Number(mSub[2]);
          const b = Number(mSub[3]);
          const diffMin = A * 60 - (a * 60 + b);
          const expDeg = Math.floor(diffMin / 60);
          const expMin = diffMin % 60;
          const expectedLabel = expMin === 0 ? `[[${expDeg}°]]` : `[[${expDeg}° ${expMin}']]`;
          if (
            b === 30 ||
            !(b > 0 && b <= 59) ||
            !(diffMin > 0) ||
            !(expMin >= 0 && expMin <= 59) ||
            task.answer.display !== expectedLabel ||
            correctOpt?.label !== expectedLabel
          ) {
            merOracleB2Violations.push(
              `${task.id}: MER-B2-4 (${A}° − ${a}° ${b}') b=${b}, diffMin=${diffMin}, expected="${expectedLabel}", actual="${task.answer.display}"`
            );
          }
          for (const opt of task.options || []) {
            const parsed = parseNormalizedAngleLabel(opt.label);
            if (!parsed || parsed.min < 0 || parsed.min > 59 || (parsed.hadMin && parsed.min === 0)) {
              merOracleB2Violations.push(`${task.id}: MER-B2-4 nenormalizovana opcija "${opt.label}"`);
            }
          }
        }
      }

      // Orakl 3: MER-B3-1..4 (kvadrat, pravougaonik, pravougli i opšti trougao)
      if (task.archetype === 'MER-B3-1') {
        const v = task.visual;
        const a = v?.a;
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!v || v.type !== 'meas-figure' || v.shape !== 'square' || a === 2 || a === 4 || !(a > 0)) {
          merOracleB3Violations.push(`${task.id}: MER-B3-1 neispravan kvadrat a=${a} (strogo bez 2 i 4)`);
        } else if (v.target === 'area') {
          const expected = a * a;
          const expectedLabel = `[[${fmtIntQa(expected)} cm²]]`;
          const allUnitsOk = (task.options || []).every((o) => o.label.endsWith(' cm²]]'));
          if (
            !task.prompt.includes('površinu') ||
            task.answer.numericValue !== expected ||
            task.answer.unit !== 'cm²' ||
            correctOpt?.label !== expectedLabel ||
            !allUnitsOk
          ) {
            merOracleB3Violations.push(`${task.id}: MER-B3-1 kvadrat P(${a})=${expected} !== ${task.answer.numericValue} (${task.answer.unit})`);
          }
        } else if (v.target === 'perimeter') {
          const expected = 4 * a;
          const expectedLabel = `[[${fmtIntQa(expected)} cm]]`;
          const allUnitsOk = (task.options || []).every((o) => o.label.endsWith(' cm]]'));
          if (
            !task.prompt.includes('obim') ||
            task.answer.numericValue !== expected ||
            task.answer.unit !== 'cm' ||
            correctOpt?.label !== expectedLabel ||
            !allUnitsOk
          ) {
            merOracleB3Violations.push(`${task.id}: MER-B3-1 kvadrat O(${a})=${expected} !== ${task.answer.numericValue} (${task.answer.unit})`);
          }
        } else {
          merOracleB3Violations.push(`${task.id}: MER-B3-1 nepoznat target="${v.target}"`);
        }
      }

      if (task.archetype === 'MER-B3-2') {
        const v = task.visual;
        const a = v?.a;
        const b = v?.b;
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (
          !v ||
          v.type !== 'meas-figure' ||
          v.shape !== 'rectangle' ||
          !(a > b && b > 0) ||
          (a === 6 && b === 3)
        ) {
          merOracleB3Violations.push(`${task.id}: MER-B3-2 neispravan pravougaonik (${a},${b})`);
        } else if (v.target === 'area') {
          const expected = a * b;
          const expectedLabel = `[[${fmtIntQa(expected)} cm²]]`;
          const allUnitsOk = (task.options || []).every((o) => o.label.endsWith(' cm²]]'));
          if (
            !task.prompt.includes('površinu') ||
            task.answer.numericValue !== expected ||
            task.answer.unit !== 'cm²' ||
            correctOpt?.label !== expectedLabel ||
            !allUnitsOk
          ) {
            merOracleB3Violations.push(`${task.id}: MER-B3-2 pravougaonik P(${a},${b})=${expected} !== ${task.answer.numericValue}`);
          }
        } else if (v.target === 'perimeter') {
          const expected = 2 * (a + b);
          const expectedLabel = `[[${fmtIntQa(expected)} cm]]`;
          const allUnitsOk = (task.options || []).every((o) => o.label.endsWith(' cm]]'));
          if (
            !task.prompt.includes('obim') ||
            task.answer.numericValue !== expected ||
            task.answer.unit !== 'cm' ||
            correctOpt?.label !== expectedLabel ||
            !allUnitsOk
          ) {
            merOracleB3Violations.push(`${task.id}: MER-B3-2 pravougaonik O(${a},${b})=${expected} !== ${task.answer.numericValue}`);
          }
        } else {
          merOracleB3Violations.push(`${task.id}: MER-B3-2 nepoznat target="${v.target}"`);
        }
      }

      if (task.archetype === 'MER-B3-3') {
        const v = task.visual;
        const a = v?.a;
        const b = v?.b;
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        const allUnitsOk = (task.options || []).every((o) => o.label.endsWith(' cm²]]'));
        if (
          !v ||
          v.type !== 'meas-figure' ||
          v.shape !== 'right-triangle' ||
          !(a > 0 && b > 0) ||
          (a * b) % 2 !== 0 ||
          task.answer.numericValue !== (a * b) / 2 ||
          task.answer.unit !== 'cm²' ||
          correctOpt?.label !== `[[${fmtIntQa((a * b) / 2)} cm²]]` ||
          !allUnitsOk
        ) {
          merOracleB3Violations.push(`${task.id}: MER-B3-3 pravougli trougao (${a},${b}) ans=${task.answer.numericValue}`);
        }
      }

      if (task.archetype === 'MER-B3-4') {
        const v = task.visual;
        const a = v?.a;
        const h = v?.h;
        if (
          !v ||
          v.type !== 'meas-figure' ||
          v.shape !== 'triangle-height' ||
          !(a > 0 && h > 0 && a > h) ||
          (a * h) % 2 !== 0 ||
          task.answer.numericValue !== (a * h) / 2 ||
          task.answer.unit !== 'cm²'
        ) {
          merOracleB3Violations.push(`${task.id}: MER-B3-4 trougao (a=${a}, h=${h}) ans=${task.answer.numericValue}`);
        }
      }

      // Orakl 4: MER-B4-1..3 (površina m²/dm²/cm², a/ha/m², zapremina dm³/m³/cm³/l)
      if (task.archetype === 'MER-B4-1') {
        const mArea = /\[\[([\d,]+)\s+(m²|dm²)\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!mArea) {
          merOracleB4Violations.push(`${task.id}: MER-B4-1 neprepoznat prompt "${task.prompt}"`);
        } else {
          const val = parseDecSr(mArea[1]);
          const fromUnit = mArea[2];
          const toUnit = fromUnit === 'm²' ? 'dm²' : 'cm²';
          const expected = Math.round(val * 100);
          const expectedDisp = `[[${fmtIntQa(expected)} ${toUnit}]]`;
          if (
            task.answer.numericValue !== expected ||
            task.answer.unit !== toUnit ||
            correctOpt?.label !== expectedDisp
          ) {
            merOracleB4Violations.push(
              `${task.id}: MER-B4-1 ${val} ${fromUnit} -> ${expected} ${toUnit}, dobijeno ${task.answer.numericValue} ${task.answer.unit}`
            );
          }
        }
      }

      if (task.archetype === 'MER-B4-2') {
        const mAri = /placa od \[\[(\d+)\]\] ari i \[\[(\d+)\]\] kvadratnih metara/.exec(task.prompt);
        const mHa = /\[\[([\d,]+)\s+ha\]\]/.exec(task.prompt);
        if (mAri) {
          const expected = 100 * Number(mAri[1]) + Number(mAri[2]);
          if (task.answer.numericValue !== expected || task.answer.unit !== 'm²') {
            merOracleB4Violations.push(`${task.id}: MER-B4-2 ari+m²=${expected} !== ${task.answer.numericValue}`);
          }
        } else if (mHa) {
          const expected = Math.round(parseDecSr(mHa[1]) * 100);
          if (task.answer.numericValue !== expected || task.answer.unit !== 'a') {
            merOracleB4Violations.push(`${task.id}: MER-B4-2 ha->a=${expected} !== ${task.answer.numericValue}`);
          }
        } else {
          merOracleB4Violations.push(`${task.id}: MER-B4-2 neprepoznat prompt "${task.prompt}"`);
        }
      }

      if (task.archetype === 'MER-B4-3') {
        const mDm3 = /\[\[([\d\s]+)\s+dm³\]\]/.exec(task.prompt);
        const mM3 = /\[\[([\d,]+)\s+m³\]\]/.exec(task.prompt);
        const mCm3 = /\[\[([\d\s]+)\s+cm³\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (mDm3) {
          const v = Number(mDm3[1].replace(/\s+/g, ''));
          if (
            task.answer.numericValue !== v ||
            task.answer.unit !== 'l' ||
            correctOpt?.label !== `[[${fmtIntQa(v)} l]]`
          ) {
            merOracleB4Violations.push(`${task.id}: MER-B4-3 dm³->l: ${v} !== ${task.answer.numericValue}`);
          }
        } else if (mM3) {
          const expected = Math.round(parseDecSr(mM3[1]) * 1000);
          if (
            task.answer.numericValue !== expected ||
            task.answer.unit !== 'l' ||
            correctOpt?.label !== `[[${fmtIntQa(expected)} l]]`
          ) {
            merOracleB4Violations.push(`${task.id}: MER-B4-3 m³->l: ${expected} !== ${task.answer.numericValue}`);
          }
        } else if (mCm3) {
          const v = Number(mCm3[1].replace(/\s+/g, ''));
          const rat = task.answer.numericValue;
          const okRat =
            rat &&
            typeof rat === 'object' &&
            Number.isInteger(rat.num) &&
            Number.isInteger(rat.den) &&
            rat.num * 1000 === v * rat.den;
          const optNumM = /^\[\[([\d,]+)\s+l\]\]$/.exec(correctOpt?.label || '');
          const optVal = optNumM ? parseDecSr(optNumM[1]) : NaN;
          if (!okRat || task.answer.unit !== 'l' || Math.abs(optVal - v / 1000) > 1e-9) {
            merOracleB4Violations.push(
              `${task.id}: MER-B4-3 cm³->l: v=${v}, rat=${JSON.stringify(rat)}, label=${correctOpt?.label}`
            );
          }
        } else {
          merOracleB4Violations.push(`${task.id}: MER-B4-3 neprepoznat prompt "${task.prompt}"`);
        }
      }

      // Orakl 5: MER-B5-1..3 (razmera na karti i planu)
      if (task.archetype === 'MER-B5-1') {
        const mScale = /razmere\s+\[\[(1\s:\s[\d\s]+)\]\]/.exec(task.prompt);
        const mDist = /iznosi\s+\[\[(\d+)\s+cm\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!mScale || !mDist || !task.visual || task.visual.type !== 'meas-map') {
          merOracleB5Violations.push(`${task.id}: MER-B5-1 neprepoznat prompt ili visual`);
        } else {
          const scaleText = mScale[1];
          const S = Number(scaleText.split(':')[1].replace(/\s+/g, ''));
          const d = Number(mDist[1]);
          const ans = task.answer.numericValue;
          if (
            !ALLOWED_MAP_SCALES.has(scaleText) ||
            task.visual.scaleText !== scaleText ||
            d * S !== ans * 100000 ||
            task.answer.unit !== 'km' ||
            correctOpt?.label !== `[[${fmtIntQa(ans)} km]]`
          ) {
            merOracleB5Violations.push(
              `${task.id}: MER-B5-1 scale="${scaleText}", d=${d}cm, ans=${ans}km (d*S=${d * S}, ans*100000=${ans * 100000})`
            );
          }
        }
      }

      if (task.archetype === 'MER-B5-2') {
        const mScale = /razmeri\s+\[\[(1\s:\s[\d\s]+)\]\]/.exec(task.prompt);
        const mDist = /iznosi\s+\[\[(\d+)\s+cm\]\]/.exec(task.prompt);
        if (!mScale || !mDist || !task.visual || task.visual.type !== 'meas-floorplan') {
          merOracleB5Violations.push(`${task.id}: MER-B5-2 neprepoznat prompt ili visual`);
        } else {
          const scaleText = mScale[1];
          const S = Number(scaleText.split(':')[1].replace(/\s+/g, ''));
          const d = Number(mDist[1]);
          const ans = task.answer.numericValue;
          if (
            !ALLOWED_PLAN_SCALES.has(scaleText) ||
            task.visual.scaleText !== scaleText ||
            d * S !== ans * 100 ||
            task.answer.unit !== 'm'
          ) {
            merOracleB5Violations.push(
              `${task.id}: MER-B5-2 scale="${scaleText}", d=${d}cm, ans=${ans}m (d*S=${d * S}, ans*100=${ans * 100})`
            );
          }
        }
      }

      if (task.archetype === 'MER-B5-3') {
        const mReal = /iznosi\s+\[\[([\d\s]+)\s+km\]\]/.exec(task.prompt);
        const mScale = /razmere\s+\[\[(1\s:\s[\d\s]+)\]\]/.exec(task.prompt);
        const correctOpt = task.options.find((o) => o.id === task.correctOptionId);
        if (!mReal || !mScale || !task.visual || task.visual.type !== 'meas-map') {
          merOracleB5Violations.push(`${task.id}: MER-B5-3 neprepoznat prompt ili visual`);
        } else {
          const D = Number(mReal[1].replace(/\s+/g, ''));
          const scaleText = mScale[1];
          const S = Number(scaleText.split(':')[1].replace(/\s+/g, ''));
          const ans = task.answer.numericValue;
          if (
            !ALLOWED_MAP_SCALES.has(scaleText) ||
            task.visual.scaleText !== scaleText ||
            ans * S !== D * 100000 ||
            task.answer.unit !== 'cm' ||
            correctOpt?.label !== `[[${fmtIntQa(ans)} cm]]`
          ) {
            merOracleB5Violations.push(
              `${task.id}: MER-B5-3 scale="${scaleText}", D=${D}km, ans=${ans}cm (ans*S=${ans * S}, D*100000=${D * 100000})`
            );
          }
        }
      }
    }
  }
} finally {
  if (prevGlobalDocMer === undefined) {
    delete globalThis.document;
  } else {
    globalThis.document = prevGlobalDocMer;
  }
}

check(
  `Stres-test generisao tačno ${ALL_MERENJE_BASIC_GENERATORS.length * SAMPLES_PER_ARCHETYPE} zadataka za merenje-basic.js (ukupno ${generatedTasks.length + algebraTasks.length + geoTasks.length + merTasks.length} zadataka za MA.1.1 + MA.1.2 + MA.1.3 + MA.1.4)`,
  merTasks.length === 1800 &&
    generatedTasks.length + algebraTasks.length + geoTasks.length + merTasks.length === 7200
);

check(
  'Higijena svih 1 800 merenje-basic zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 suvišnih nula (,0/,50), 0 razmaka ispred °/\', 0 0\' repova, 0 spojenih brojeva 5+ cifara, 0 emodžija; svi num imaju "Upiši broj..."',
  merHygieneViolations.length === 0,
  merHygieneViolations.slice(0, 8).join('; ')
);

check(
  'Svi MC4 zadaci u merenje-basic (1 200 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
  merMc4Violations.length === 0,
  merMc4Violations.slice(0, 8).join('; ')
);

check(
  `Svi NUM zadaci u merenje-basic (600 primeraka, viđeno ${seenMerNumUnits.size}/8 jedinica: ${[...seenMerNumUnits].join(', ')}): prihvataju čist broj i sve jedinice (uklj. ′, cm2, m2 i ćirilicu), odbijaju pogrešne brojeve (invalidFormat:false), a za "", "-", "abc" i samu jedinicu vraćaju invalidFormat:true`,
  merNumViolations.length === 0 && seenMerNumUnits.size === EXPECTED_MER_NUM_UNITS.length,
  merNumViolations.length
    ? merNumViolations.slice(0, 8).join('; ')
    : `Viđeno jedinica: ${[...seenMerNumUnits].join(', ')}`
);

check(
  'Nezavisni matematički orakl MER-B1-1..4 (400/400): tačna konverzija dužine, mase, vremena (1 h = 60 min, ne 100) i kusura (plaćeno > račun)',
  merOracleB1Violations.length === 0,
  merOracleB1Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl MER-B2-1..4 (400/400): angleDeg deljiv sa 5° u dozvoljenom skupu, normalizovani uglovi 0 ≤ min ≤ 59 bez 0\' repa, MER-B2-4 strogo bez b = 30 i pozitivan rezultat',
  merOracleB2Violations.length === 0,
  merOracleB2Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl MER-B3-1..4 (400/400): kvadrat bez a=2,4; pravougaonik a>b i bez (6,3); trouglovi (a·h)%2===0 i tačne O/P jedinice (cm vs cm²)',
  merOracleB3Violations.length === 0,
  merOracleB3Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl MER-B4-1..3 (300/300): tačne konverzije m²/dm²/cm², a/ha/m² i dm³/m³/cm³/l',
  merOracleB4Violations.length === 0,
  merOracleB4Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl MER-B5-1..3 (300/300): format razmere "1 : ..." u dozvoljenom skupu lepih razmera i tačna proporcionalnost cm ↔ m/km',
  merOracleB5Violations.length === 0,
  merOracleB5Violations.slice(0, 8).join('; ')
);

check(
  'Ćirilična transliteracija svih 1 800 merenje-basic zadataka: 0 zaostalih [[ ]], 0 preslovljenih SI jedinica (цм/мм/дм/км/кг/м²/м³/л/мл/ха/мин), 0 nekonvertovanih srpskih reči',
  merCyrillicViolations.length === 0,
  merCyrillicViolations.slice(0, 8).join('; ')
);

check(
  `SVG DOM smoke-test (measurement-svg.js) za sva ${seenMerVisualTypes.size}/4 meas-* tipa (${seenMeasFigureShapes.size}/4 figure, ${seenMeasMapTargets.size}/2 map režima, Lat+Ћир × showSolution false/true): 0 izuzetaka, 0 NaN, tačna trigonometrija uglomera, srpski znak pravog ugla (luk+tačka) i isprekidana visina h`,
  merSvgViolations.length === 0 &&
    seenMerVisualTypes.size === 4 &&
    seenMeasFigureShapes.size === 4 &&
    seenMeasMapTargets.size === 2,
  merSvgViolations.length
    ? merSvgViolations.slice(0, 8).join('; ')
    : `Tipovi: ${[...seenMerVisualTypes].join(', ')}; figure: ${[...seenMeasFigureShapes].join(', ')}; map: ${[...seenMeasMapTargets].join(', ')}`
);

// ============================================================================
// 9. FAZA 2 STRES-TEST (MA.1.5): 1 800 ZADATAKA ZA obrada-basic.js + data-visuals.js
// ============================================================================
section('9. Faza 2 stres-test (MA.1.5): 1 800 zadataka za obrada-basic.js (18 arhetipova × 100)');

const obradaCodeNoComments = stripJsComments(readText('assets/js/tasks/obrada-basic.js'));
check(
  'obrada-basic.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(obradaCodeNoComments),
  'Pronađeno .toFixed( u assets/js/tasks/obrada-basic.js'
);

check(
  'OBRADA_BASIC_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (OP-B1-1..OP-B5-3: 12 mc4 + 6 num)',
  Object.keys(OBRADA_BASIC_GENERATORS).length === 5 &&
    ALL_OBRADA_BASIC_GENERATORS.length === 18 &&
    ALL_OBRADA_BASIC_GENERATORS.filter((g) => g.kind === 'mc4').length === 12 &&
    ALL_OBRADA_BASIC_GENERATORS.filter((g) => g.kind === 'num').length === 6,
  `Teme: ${Object.keys(OBRADA_BASIC_GENERATORS).length}, arhetipovi: ${ALL_OBRADA_BASIC_GENERATORS.length}`
);

const FORBIDDEN_OBRADA_TERMS_REGEX =
  /(?:stupi[čc]ast|medijan|modus|ponderis|te[žz]insk|histogram|pita\s+dijagram)/i;
const OBRADA_BAD_CYR_REGEX =
  /(?:°Ц|(?<![А-Яа-яЂђЈјЉљЊњЋћЏџ])(?:кг|км|В-[1-4]|ВИ-[1-4]|ВИ{1,3})(?![А-Яа-яЂђЈјЉљЊњЋћЏџ])|\b\d+\s+х(?![А-Яа-яЂђЈјЉљЊњЋћЏџ]))/u;
const EXPECTED_OBRADA_KEY_UNITS = ['°C', 'knjiga', 'ulaznica', 'bodova', 'poena', 'učenika'];

// Prošireni bezbedni DOM + SVG mock za smoke-test buildDataVisualElement u Node.js (0 spoljnih zavisnosti)
function createMockDataDocument() {
  function makeNode(ns, tag) {
    const classes = new Set();
    const node = {
      namespaceURI: ns,
      tagName: tag,
      attrs: Object.create(null),
      children: [],
      textContent: '',
      get className() {
        return Array.from(classes).join(' ');
      },
      set className(val) {
        classes.clear();
        String(val || '')
          .split(/\s+/)
          .filter(Boolean)
          .forEach((c) => classes.add(c));
        this.attrs.class = Array.from(classes).join(' ');
      },
      classList: {
        add(...names) {
          for (const n of names) {
            if (n) classes.add(String(n));
          }
          node.attrs.class = Array.from(classes).join(' ');
        },
        contains(name) {
          return classes.has(String(name));
        }
      },
      setAttribute(k, v) {
        const sv = String(v);
        this.attrs[k] = sv;
        if (k === 'class') {
          classes.clear();
          sv.split(/\s+/)
            .filter(Boolean)
            .forEach((c) => classes.add(c));
        }
      },
      appendChild(child) {
        this.children.push(child);
        return child;
      },
      append(...items) {
        for (const item of items) {
          this.children.push(item);
        }
      }
    };
    return node;
  }

  return {
    createElement(tag) {
      return makeNode('http://www.w3.org/1999/xhtml', tag);
    },
    createElementNS(ns, tag) {
      return makeNode(ns, tag);
    }
  };
}

function collectVisualStrings(visual) {
  const out = [];
  if (!visual || typeof visual !== 'object') return out;
  const skip = new Set([
    'type',
    'variant',
    'colorIndex',
    'totalRowIndex',
    'totalColIndex',
    'highlightIndices',
    'highlightCells',
    'missingCell',
    'hiddenPercent',
    'minIndex',
    'maxIndex',
    'yMin',
    'yMax',
    'yStep',
    'value',
    'percent',
    'showValueLabelsOnSolution'
  ]);
  return collectDisplayStrings(visual, 'visual', skip);
}

function inspectDataVisualTree(root, visual, script, showSolution, issues, ctx) {
  const nodes = collectSvgNodes(root);
  const patternIds = [];
  const patternIdSet = new Set();

  for (const n of nodes) {
    for (const [k, v] of Object.entries(n.attrs || {})) {
      if (/\b(?:NaN|undefined|Infinity)\b/.test(v)) {
        issues.push(`${ctx}: neispravan atribut ${k}="${v}" u <${n.tagName}>`);
      }
      if (v.includes('[[') || v.includes(']]')) {
        issues.push(`${ctx}: zaostale [[ ili ]] u atributu ${k}="${v}"`);
      }
      if (script === 'cyrl' && k === 'aria-label' && OBRADA_BAD_CYR_REGEX.test(v)) {
        issues.push(`${ctx}: loše preslovljavanje u aria-label="${v}"`);
      }
    }
    if (typeof n.textContent === 'string' && n.textContent.length > 0) {
      if (/\b(?:NaN|undefined|Infinity)\b/.test(n.textContent)) {
        issues.push(`${ctx}: neispravan textContent="${n.textContent}" u <${n.tagName}>`);
      }
      if (n.textContent.includes('[[') || n.textContent.includes(']]')) {
        issues.push(`${ctx}: zaostale [[ ili ]] u textContent="${n.textContent}"`);
      }
      if (script === 'cyrl' && OBRADA_BAD_CYR_REGEX.test(n.textContent)) {
        issues.push(`${ctx}: loše preslovljavanje u textContent="${n.textContent}"`);
      }
    }
    if (n.tagName === 'pattern' && n.attrs?.id) {
      patternIds.push(n.attrs.id);
      patternIdSet.add(n.attrs.id);
    }
  }

  // Jedinstveni <pattern> ID-jevi i validne url(#...) reference
  if (patternIds.length !== patternIdSet.size) {
    issues.push(`${ctx}: duplirani <pattern> ID-jevi (${patternIds.length} ukupno, ${patternIdSet.size} jedinstvenih)`);
  }
  for (const n of nodes) {
    const fill = n.attrs?.fill || '';
    const mUrl = /^url\(#([^)]+)\)$/.exec(fill);
    if (mUrl && !patternIdSet.has(mUrl[1])) {
      issues.push(`${ctx}: <${n.tagName}> referencira nepostojeći pattern "${mUrl[1]}"`);
    }
  }

  // Helper za proveru '0' na y-osi i y-podeoka
  const getYAxisTicks = (svgNode, maxX) =>
    collectSvgNodes(svgNode)
      .filter(
        (n) =>
          n.tagName === 'text' &&
          n.attrs?.['text-anchor'] === 'end' &&
          Number(n.attrs?.x) <= maxX
      )
      .map((n) => n.textContent);

  if (visual.type === 'data-table') {
    const table = nodes.find((n) => n.tagName === 'table');
    if (!table) {
      issues.push(`${ctx}: nedostaje <table> u data-table`);
    }
    if (visual.missingCell) {
      const missingTd = nodes.find((n) => n.classList?.contains('is-missing'));
      const solvedTd = nodes.find((n) => n.classList?.contains('is-solved'));
      if (!showSolution) {
        if (!missingTd || missingTd.textContent !== '?') {
          issues.push(`${ctx}: nedostaje ćelija '?' (is-missing) pri showSolution=false`);
        }
        if (solvedTd) {
          issues.push(`${ctx}: rešenje (is-solved) curi pri showSolution=false`);
        }
      } else {
        const expectedSol = t(String(visual.solutionValue), script);
        if (!solvedTd || solvedTd.textContent !== expectedSol) {
          issues.push(`${ctx}: nedostaje rešena ćelija "${expectedSol}" pri showSolution=true`);
        }
      }
    }
  } else if (visual.type === 'data-bar') {
    const svg = nodes.find((n) => n.tagName === 'svg');
    if (!svg || !svg.attrs?.viewBox) {
      issues.push(`${ctx}: nedostaje <svg> u data-bar`);
    } else {
      const yTicks = getYAxisTicks(svg, 40);
      if (!yTicks.includes('0')) {
        issues.push(`${ctx}: data-bar nema "0" na y-osi (podeoci: ${yTicks.join(', ')})`);
      }
    }
    if (visual.companionTable) {
      const table = nodes.find((n) => n.tagName === 'table');
      if (!table) {
        issues.push(`${ctx}: data-bar sa companionTable nema <table>`);
      }
      if (visual.companionTable.missingCell) {
        const missingTd = nodes.find((n) => n.classList?.contains('is-missing'));
        const solvedTd = nodes.find((n) => n.classList?.contains('is-solved'));
        if (!showSolution && (!missingTd || missingTd.textContent !== '?')) {
          issues.push(`${ctx}: companionTable nema '?' pri showSolution=false`);
        }
        if (showSolution && (!solvedTd || solvedTd.textContent !== String(visual.companionTable.solutionValue))) {
          issues.push(`${ctx}: companionTable nema rešenje pri showSolution=true`);
        }
      }
    }
  } else if (visual.type === 'data-line') {
    const svg = nodes.find((n) => n.tagName === 'svg');
    if (!svg || !svg.attrs?.viewBox) {
      issues.push(`${ctx}: nedostaje <svg> u data-line`);
    } else {
      const yTicks = getYAxisTicks(svg, 38);
      if (!yTicks.includes('0')) {
        issues.push(`${ctx}: data-line nema "0" na y-osi (podeoci: ${yTicks.join(', ')})`);
      }
      const polyline = collectSvgNodes(svg).find((n) => n.tagName === 'polyline');
      if (!polyline || typeof polyline.attrs?.points !== 'string') {
        issues.push(`${ctx}: data-line nema <polyline>`);
      } else {
        const ptCount = polyline.attrs.points.trim().split(/\s+/).length;
        if (ptCount !== visual.points.length) {
          issues.push(`${ctx}: data-line polyline ima ${ptCount} tačaka umesto ${visual.points.length}`);
        }
      }
      if (visual.solutionSpan) {
        const texts = collectSvgNodes(svg)
          .filter((n) => n.tagName === 'text')
          .map((n) => n.textContent);
        const expectedPrefix = script === 'cyrl' ? 'Разлика:' : 'Razlika:';
        const hasDiffBadge = texts.some((txt) => txt.startsWith(expectedPrefix));
        if (showSolution && !hasDiffBadge) {
          issues.push(`${ctx}: data-line nema pečat razlike pri showSolution=true`);
        }
        if (!showSolution && texts.some((txt) => txt.startsWith('Razlika:') || txt.startsWith('Разлика:'))) {
          issues.push(`${ctx}: data-line pečat razlike curi pri showSolution=false`);
        }
      }
    }
  } else if (visual.type === 'data-pie') {
    const svg = nodes.find((n) => n.tagName === 'svg');
    if (!svg) {
      issues.push(`${ctx}: nedostaje <svg> u data-pie`);
    } else {
      if (patternIdSet.size !== 3) {
        issues.push(`${ctx}: data-pie očekuje 3 <pattern> definicije, dobijeno ${patternIdSet.size}`);
      }
      const slicePaths = collectSvgNodes(svg).filter(
        (n) => n.tagName === 'path' && n.attrs?.fill !== 'none' && typeof n.attrs?.d === 'string'
      );
      const expectedSlices = (visual.slices || []).filter((s) => s.percent > 0 && s.percent < 100);
      if (slicePaths.length !== expectedSlices.length) {
        issues.push(`${ctx}: data-pie broj <path> isečaka=${slicePaths.length} !== ${expectedSlices.length}`);
      } else {
        slicePaths.forEach((pNode, idx) => {
          const arcM = /\bA\s+[\d.]+\s+[\d.]+\s+0\s+([01])\s+1\b/.exec(pNode.attrs.d);
          const expectedFlag = expectedSlices[idx].percent > 50 ? '1' : '0';
          if (!arcM || arcM[1] !== expectedFlag) {
            issues.push(
              `${ctx}: data-pie isečak[${idx}] (${expectedSlices[idx].percent}%) ima large-arc-flag=${arcM?.[1]} umesto ${expectedFlag}`
            );
          }
        });
      }
      const hasHidden = (visual.slices || []).some((s) => s.hiddenPercent);
      if (hasHidden) {
        const texts = collectSvgNodes(svg)
          .filter((n) => n.tagName === 'text')
          .map((n) => n.textContent);
        if (!showSolution && !texts.includes('?%')) {
          issues.push(`${ctx}: data-pie skriveni sektor nema "?%" pri showSolution=false`);
        }
        if (showSolution && texts.includes('?%')) {
          issues.push(`${ctx}: data-pie i dalje prikazuje "?%" pri showSolution=true`);
        }
      }
    }
  } else if (visual.type === 'data-match-bars') {
    const svgs = nodes.filter((n) => n.tagName === 'svg');
    if (svgs.length !== 4) {
      issues.push(`${ctx}: data-match-bars očekuje 4 mini-SVG-a, dobijeno ${svgs.length}`);
    } else {
      const refTicks = getYAxisTicks(svgs[0], 26).join(',');
      svgs.forEach((svgNode, idx) => {
        const yTicks = getYAxisTicks(svgNode, 26);
        if (!yTicks.includes('0')) {
          issues.push(`${ctx}: data-match-bars mini-SVG[${idx}] nema "0" na y-osi`);
        }
        if (yTicks.join(',') !== refTicks) {
          issues.push(`${ctx}: data-match-bars mini-SVG[${idx}] nema identičnu y-skalu (${yTicks.join(',')} !== ${refTicks})`);
        }
      });
    }
    const badges = nodes.filter((n) => n.classList?.contains('practice-match-badge')).map((n) => n.textContent);
    const expectedBadges = script === 'cyrl' ? ['А', 'Б', 'В', 'Г'] : ['A', 'B', 'V', 'G'];
    if (badges.join(',') !== expectedBadges.join(',')) {
      issues.push(`${ctx}: data-match-bars bedževi=${badges.join(',')} !== ${expectedBadges.join(',')}`);
    }
    const checkMarks = nodes.filter((n) => n.classList?.contains('practice-match-check'));
    if (showSolution && checkMarks.length !== 1) {
      issues.push(`${ctx}: data-match-bars očekuje 1 oznaku ✓ pri showSolution=true, dobijeno ${checkMarks.length}`);
    }
    if (!showSolution && checkMarks.length !== 0) {
      issues.push(`${ctx}: data-match-bars oznaka ✓ curi pri showSolution=false`);
    }
  } else if (visual.type === 'data-match-pies') {
    const svgs = nodes.filter((n) => n.tagName === 'svg');
    if (svgs.length !== 4) {
      issues.push(`${ctx}: data-match-pies očekuje 4 mini-SVG-a, dobijeno ${svgs.length}`);
    }
    if (patternIds.length !== 12 || patternIdSet.size !== 12) {
      issues.push(
        `${ctx}: data-match-pies očekuje 12 jedinstvenih <pattern> ID-jeva u 2×2 mreži (ukupno=${patternIds.length}, jedinstvenih=${patternIdSet.size})`
      );
    }
    svgs.forEach((svgNode, cIdx) => {
      const chart = visual.charts?.[cIdx];
      const expectedSlices = (chart?.slices || []).filter((s) => s.percent > 0 && s.percent < 100);
      const slicePaths = collectSvgNodes(svgNode).filter(
        (n) => n.tagName === 'path' && n.attrs?.fill !== 'none' && typeof n.attrs?.d === 'string'
      );
      if (slicePaths.length !== expectedSlices.length) {
        issues.push(`${ctx}: data-match-pies mini-SVG[${cIdx}] broj <path>=${slicePaths.length} !== ${expectedSlices.length}`);
      } else {
        slicePaths.forEach((pNode, sIdx) => {
          const arcM = /\bA\s+[\d.]+\s+[\d.]+\s+0\s+([01])\s+1\b/.exec(pNode.attrs.d);
          const expectedFlag = expectedSlices[sIdx].percent > 50 ? '1' : '0';
          if (!arcM || arcM[1] !== expectedFlag) {
            issues.push(
              `${ctx}: data-match-pies[${cIdx}][${sIdx}] (${expectedSlices[sIdx].percent}%) large-arc-flag=${arcM?.[1]} !== ${expectedFlag}`
            );
          }
        });
      }
    });
    const badges = nodes.filter((n) => n.classList?.contains('practice-match-badge')).map((n) => n.textContent);
    const expectedBadges = script === 'cyrl' ? ['А', 'Б', 'В', 'Г'] : ['A', 'B', 'V', 'G'];
    if (badges.join(',') !== expectedBadges.join(',')) {
      issues.push(`${ctx}: data-match-pies bedževi=${badges.join(',')} !== ${expectedBadges.join(',')}`);
    }
    const checkMarks = nodes.filter((n) => n.classList?.contains('practice-match-check'));
    if (showSolution && checkMarks.length !== 1) {
      issues.push(`${ctx}: data-match-pies očekuje 1 oznaku ✓ pri showSolution=true, dobijeno ${checkMarks.length}`);
    }
    if (!showSolution && checkMarks.length !== 0) {
      issues.push(`${ctx}: data-match-pies oznaka ✓ curi pri showSolution=false`);
    }
  }
}

const obradaTasks = [];
const obradaHygieneViolations = [];
const obradaMc4Violations = [];
const obradaNumViolations = [];
const obradaOracleB1Violations = [];
const obradaOracleB2Violations = [];
const obradaOracleB3Violations = [];
const obradaOracleB4Violations = [];
const obradaOracleB5Violations = [];
const obradaCyrillicViolations = [];
const obradaDomViolations = [];

const seenObradaNumUnits = new Set();
const seenObradaVisualTypes = new Set();

const prevGlobalDocObrada = globalThis.document;
globalThis.document = createMockDataDocument();

try {
  for (const gen of ALL_OBRADA_BASIC_GENERATORS) {
    for (let i = 0; i < SAMPLES_PER_ARCHETYPE; i += 1) {
      const task = gen.generate();
      obradaTasks.push(task);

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
      if (task.visual && typeof task.visual === 'object') {
        for (const item of collectVisualStrings(task.visual)) {
          textFields.push({ field: item.path, value: item.value });
        }
      }

      if (typeof task.prompt !== 'string' || task.prompt.trim().length === 0) {
        obradaHygieneViolations.push(`${task.id}: prazan prompt`);
      }
      if (typeof task.hint !== 'string' || task.hint.trim().length < 5) {
        obradaHygieneViolations.push(`${task.id}: prazan ili prekratak hint`);
      }
      if (
        !Array.isArray(task.steps) ||
        task.steps.length === 0 ||
        task.steps.some((s) => typeof s !== 'string' || s.trim().length === 0)
      ) {
        obradaHygieneViolations.push(`${task.id}: prazni ili neispravni steps`);
      }

      // Higijena, terminologija i ćirilična transliteracija
      for (const { field, value } of textFields) {
        if (typeof value !== 'string') {
          obradaHygieneViolations.push(`${task.id}.${field}: nije string (${typeof value})`);
          continue;
        }
        if (/\b(?:NaN|undefined|Infinity)\b/.test(value)) {
          obradaHygieneViolations.push(`${task.id}.${field}: sadrži NaN/undefined/Infinity (${value})`);
        }
        if (/[−-]0(?![,\d])/.test(value)) {
          obradaHygieneViolations.push(`${task.id}.${field}: sadrži −0 (${value})`);
        }
        if (/\b\d+\.\d+\b/.test(value)) {
          obradaHygieneViolations.push(`${task.id}.${field}: engleska decimalna tačka (${value})`);
        }
        if (/\d+,\d*0(?!\d)/.test(value)) {
          obradaHygieneViolations.push(`${task.id}.${field}: suvišna nula posle zareza (${value})`);
        }
        if (hasUnbalancedBrackets(value)) {
          obradaHygieneViolations.push(`${task.id}.${field}: neuravnotežene [[ ili ]] (${value})`);
        }
        if (EMOJI_REGEX.test(value)) {
          obradaHygieneViolations.push(`${task.id}.${field}: sadrži emodži (${value})`);
        }
        if (FORBIDDEN_OBRADA_TERMS_REGEX.test(value)) {
          const hit = value.match(FORBIDDEN_OBRADA_TERMS_REGEX);
          obradaHygieneViolations.push(`${task.id}.${field}: zabranjen termin "${hit?.[0]}" (${value})`);
        }

        const segs = parseRichSegments(value);
        for (const seg of segs) {
          if (seg.type === 'math') {
            // Oznake odeljenja V-1..V-4, VI-1..VI-4 koriste crticu; svi ostali math tokeni ne smeju imati ASCII '-'
            if (/-/.test(seg.value) && !/^(?:V|VI|VII|VIII)-[1-8]$/.test(seg.value.trim())) {
              obradaHygieneViolations.push(`${task.id}.${field}: ASCII '-' u math tokenu [[${seg.value}]]`);
            }
          } else {
            if (field.startsWith('visual.')) continue;
            const convertedSeg = t(seg.value, 'cyrl');
            const withoutProtected = convertedSeg.replace(
              /(?:°[CFK]\b|\b\d+(?:,\d+)?\s?(?:(?:mm|cm|dm|m)[²³]|(?:mm|cm|dm|km|mg|kg|ml|dl|hl|ha|m|g|l)\b))/g,
              ''
            );
            if (/[A-Za-zČčĆćĐđŠšŽž]/.test(withoutProtected)) {
              obradaCyrillicViolations.push(
                `${task.id}.${field}: nekonvertovano latinično slovo u "${convertedSeg}"`
              );
            }
          }
        }

        const cyr = t(value, 'cyrl');
        const lat = t(value, 'latn');
        if (cyr.includes('[[') || cyr.includes(']]') || lat.includes('[[') || lat.includes(']]')) {
          obradaCyrillicViolations.push(`${task.id}.${field}: zaostale [[ ili ]] posle t()`);
        }
        if (OBRADA_BAD_CYR_REGEX.test(cyr)) {
          const hit = cyr.match(OBRADA_BAD_CYR_REGEX);
          obradaCyrillicViolations.push(`${task.id}.${field}: pokvareno preslovljavanje "${hit?.[0]}" u "${cyr}"`);
        }
      }

      // Eksplicitna provera: Dijagram A/B/V/G -> Дијаграм А/Б/В/Г
      if (task.archetype === 'OP-B5-1' || task.archetype === 'OP-B5-2') {
        const cyrOptLabels = (task.options || []).map((o) => t(o.label, 'cyrl'));
        const expectedCyrLabels = ['Дијаграм А', 'Дијаграм Б', 'Дијаграм В', 'Дијаграм Г'];
        if (cyrOptLabels.join('|') !== expectedCyrLabels.join('|')) {
          obradaCyrillicViolations.push(
            `${task.id}: opcije u ćirilici=${JSON.stringify(cyrOptLabels)} !== ${JSON.stringify(expectedCyrLabels)}`
          );
        }
      }

      // DOM/SVG smoke-test za data-visuals.js (svih 6 data-* tipova × Lat/Ћир × showSolution false/true)
      if (!task.visual || typeof task.visual.type !== 'string' || !task.visual.type.startsWith('data-')) {
        obradaDomViolations.push(`${task.id}: nedostaje data-* visual objekat`);
      } else {
        seenObradaVisualTypes.add(task.visual.type);
        for (const script of ['latn', 'cyrl']) {
          for (const showSolution of [false, true]) {
            const ctx = `${task.id}[${script},sol=${showSolution}]`;
            try {
              const el = buildDataVisualElement(task.visual, script, showSolution);
              if (!el || el.tagName !== 'div' || el.children.length === 0) {
                obradaDomViolations.push(`${ctx}: buildDataVisualElement vratio prazan ili neispravan element`);
              } else {
                inspectDataVisualTree(el, task.visual, script, showSolution, obradaDomViolations, ctx);
              }
            } catch (err) {
              obradaDomViolations.push(`${ctx}: izuzetak u buildDataVisualElement: ${err.message}`);
            }
          }
        }
      }

      // Provera MC4 zadataka (1 200 primeraka)
      if (task.kind === 'mc4') {
        if (!Array.isArray(task.options) || task.options.length !== 4) {
          obradaMc4Violations.push(`${task.id}: nema tačno 4 opcije`);
        } else {
          const labels = new Set(task.options.map((o) => o.label));
          const canonLabels = new Set(
            task.options.map((o) => o.label.replace(/\[\[|\]\]/g, '').trim().toLowerCase())
          );
          if (labels.size !== 4 || canonLabels.size !== 4) {
            obradaMc4Violations.push(
              `${task.id}: duplirane opcije (${task.options.map((o) => o.label).join(', ')})`
            );
          }

          const correctRes = checkTaskAnswer(task, task.correctOptionId);
          if (!correctRes.isCorrect || correctRes.invalidFormat !== false) {
            obradaMc4Violations.push(`${task.id}: checkTaskAnswer(correctOptionId) vratio neočekivan rezultat`);
          }

          const wrongOpts = task.options.filter((o) => o.id !== task.correctOptionId);
          if (wrongOpts.length !== 3) {
            obradaMc4Violations.push(`${task.id}: broj netačnih opcija je ${wrongOpts.length} umesto 3`);
          }
          for (const wOpt of wrongOpts) {
            const wRes = checkTaskAnswer(task, wOpt.id);
            if (wRes.isCorrect !== false || wRes.invalidFormat !== false) {
              obradaMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} neispravno ocenjena`);
            }
            if (typeof wRes.feedback !== 'string' || wRes.feedback.trim().length < 5) {
              obradaMc4Violations.push(`${task.id}: netačna opcija ${wOpt.id} nema neprazan feedback`);
            }
          }
        }
      }

      // Provera NUM zadataka (600 primeraka) + sve jedinice (°C, knjiga, ulaznica, bodova, poena, učenika)
      if (task.kind === 'num') {
        const disp = task.answer?.display;
        const numVal = task.answer?.numericValue;
        const unit = task.answer?.unit || '';
        const acceptedUnits = Array.isArray(task.answer?.acceptedUnits) ? task.answer.acceptedUnits : [];
        const activeUnits = unit ? [unit, ...acceptedUnits] : acceptedUnits;

        if (task.inputPlaceholder !== 'Upiši broj...') {
          obradaHygieneViolations.push(
            `${task.id}: inputPlaceholder=${JSON.stringify(task.inputPlaceholder)} (mora "Upiši broj...")`
          );
        }
        if (!Number.isFinite(numVal) || Object.is(numVal, -0)) {
          obradaNumViolations.push(`${task.id}: neispravan numericValue (${numVal})`);
        }

        const dispRes = checkTaskAnswer(task, disp);
        if (!dispRes.isCorrect || dispRes.invalidFormat !== false) {
          obradaNumViolations.push(`${task.id}: checkTaskAnswer(display="${disp}") vratio false`);
        }

        const plainStr = String(numVal);
        const groupedStr = fmtIntQa(numVal);
        const validInputs = [plainStr, groupedStr, `  ${plainStr}  `];

        for (const u of activeUnits) {
          seenObradaNumUnits.add(u);
          if (u === '°C') {
            validInputs.push(
              `${plainStr} °C`,
              `${plainStr}°C`,
              `${plainStr} C`,
              `${plainStr} °Ц`,
              `${plainStr} stepeni`,
              `${plainStr} степени`
            );
          } else if (u === 'knjiga') {
            validInputs.push(`${plainStr} knjiga`, `${plainStr} knjige`, `${plainStr} књига`);
          } else if (u === 'ulaznica') {
            validInputs.push(`${plainStr} ulaznica`, `${plainStr} ulaznice`, `${plainStr} улазница`);
          } else if (u === 'bodova') {
            validInputs.push(`${plainStr} bodova`, `${plainStr} poena`, `${plainStr} бодова`);
          } else if (u === 'poena') {
            validInputs.push(`${plainStr} poena`, `${plainStr} bodova`, `${plainStr} поена`);
          } else if (u === 'učenika') {
            validInputs.push(`${plainStr} učenika`, `${plainStr} ucenika`, `${plainStr} ученика`);
          } else {
            validInputs.push(`${plainStr} ${u}`, `${plainStr} ${t(u, 'cyrl')}`);
          }
        }

        for (const variant of validInputs) {
          const r = checkTaskAnswer(task, variant);
          if (!r.isCorrect || r.invalidFormat !== false) {
            obradaNumViolations.push(
              `${task.id}: odbijena validna varijanta "${variant}" (unit=${JSON.stringify(unit)}, accepted=${JSON.stringify(acceptedUnits)}, val=${numVal})`
            );
          }
        }

        // Pogrešni brojevi -> isCorrect: false, invalidFormat: false
        for (const wrongNum of [String(numVal + 1), String(numVal + 7)]) {
          const wr = checkTaskAnswer(task, wrongNum);
          if (wr.isCorrect !== false || wr.invalidFormat !== false) {
            obradaNumViolations.push(
              `${task.id}: pogrešan broj "${wrongNum}" dao {isCorrect:${wr.isCorrect}, invalidFormat:${wr.invalidFormat}}`
            );
          }
        }

        // Nevalidni formati ("", "-", "−", "abc" i sama jedinica) -> invalidFormat: true
        const invalidInputs = ['', '   ', '-', '−', 'abc', ...activeUnits];
        for (const inv of invalidInputs) {
          const ir = checkTaskAnswer(task, inv);
          if (
            ir.isCorrect !== false ||
            ir.invalidFormat !== true ||
            typeof ir.feedback !== 'string' ||
            ir.feedback.trim().length === 0
          ) {
            obradaNumViolations.push(
              `${task.id}: nevalidan unos ${JSON.stringify(inv)} dao {isCorrect:${ir.isCorrect}, invalidFormat:${ir.invalidFormat}}`
            );
          }
        }
      }

      // ----------------------------------------------------------------------
      // NEZAVISNI MATEMATIČKI ORAKLI ZA MA.1.5 (OP-B1-1..OP-B5-3)
      // ----------------------------------------------------------------------

      // Orakl 1: OP-B1-1..4 (tabele: jedinstvene ćelije, zbir === total, missing > 0 & missing === total - sum(known))
      if (task.archetype === 'OP-B1-1') {
        const v = task.visual;
        const rows = v?.rows || [];
        const allCells = [];
        for (const r of rows) {
          allCells.push(Number(r[1]), Number(r[2]));
        }
        const uniqueCells = new Set(allCells);
        const hc = v?.highlightCells?.[0];
        const expectedVal = hc ? Number(rows[hc.row]?.[hc.col]) : NaN;
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-table' ||
          rows.length !== 4 ||
          allCells.some((x) => !Number.isInteger(x) || x <= 0) ||
          uniqueCells.size !== 8 ||
          task.answer.numericValue !== expectedVal ||
          correctOpt?.label !== fmtIntQa(expectedVal)
        ) {
          obradaOracleB1Violations.push(
            `${task.id}: OP-B1-1 jedinstvene=${uniqueCells.size}/8, expected=${expectedVal}, actual=${task.answer.numericValue}`
          );
        }
      }

      if (task.archetype === 'OP-B1-2') {
        const v = task.visual;
        const rows = v?.rows || [];
        const vals = rows.map((r) => Number(r[1]));
        const sum = vals.reduce((a, b) => a + b, 0);
        if (
          v?.type !== 'data-table' ||
          rows.length !== 4 ||
          new Set(vals).size !== 4 ||
          vals.some((x) => !Number.isInteger(x) || x <= 0) ||
          sum > 120 ||
          task.answer.numericValue !== sum
        ) {
          obradaOracleB1Violations.push(`${task.id}: OP-B1-2 sum=${sum}, actual=${task.answer.numericValue}`);
        }
      }

      if (task.archetype === 'OP-B1-3') {
        const v = task.visual;
        const rows = v?.rows || [];
        const totalRow = rows[4];
        const total = Number(totalRow?.[1]);
        const dataRows = rows.slice(0, 4);
        const qIndices = dataRows.map((r, idx) => (r[1] === '?' ? idx : -1)).filter((idx) => idx >= 0);
        const knownVals = dataRows.filter((r) => r[1] !== '?').map((r) => Number(r[1]));
        const knownSum = knownVals.reduce((a, b) => a + b, 0);
        const expectedMissing = total - knownSum;
        const fullVals = [...knownVals, expectedMissing];
        if (
          v?.type !== 'data-table' ||
          rows.length !== 5 ||
          v.totalRowIndex !== 4 ||
          qIndices.length !== 1 ||
          v.missingCell?.row !== qIndices[0] ||
          v.missingCell?.col !== 1 ||
          !(expectedMissing > 0) ||
          knownSum + expectedMissing !== total ||
          new Set(fullVals).size !== 4 ||
          task.answer.numericValue !== expectedMissing ||
          v.solutionValue !== String(expectedMissing)
        ) {
          obradaOracleB1Violations.push(
            `${task.id}: OP-B1-3 total=${total}, knownSum=${knownSum}, missing=${expectedMissing}, ans=${task.answer.numericValue}`
          );
        }
      }

      if (task.archetype === 'OP-B1-4') {
        const v = task.visual;
        const rows = v?.rows || [];
        const qCells = [];
        const allVals = [];
        let expectedMissing = NaN;
        for (let r = 0; r < rows.length; r += 1) {
          const rowTot = Number(rows[r][3]);
          let known = NaN;
          let rowHasQ = false;
          for (let c = 1; c <= 2; c += 1) {
            if (rows[r][c] === '?') {
              qCells.push({ row: r, col: c });
              rowHasQ = true;
            } else {
              const val = Number(rows[r][c]);
              allVals.push(val);
              known = val;
            }
          }
          if (rowHasQ) {
            expectedMissing = rowTot - known;
            allVals.push(expectedMissing);
          } else {
            const c1 = Number(rows[r][1]);
            const c2 = Number(rows[r][2]);
            if (c1 + c2 !== rowTot) {
              obradaOracleB1Violations.push(`${task.id}: OP-B1-4 red ${r} ne zadovoljava ${c1}+${c2}=${rowTot}`);
            }
          }
        }
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-table' ||
          rows.length !== 2 ||
          qCells.length !== 1 ||
          v.missingCell?.row !== qCells[0].row ||
          v.missingCell?.col !== qCells[0].col ||
          !(expectedMissing > 0) ||
          new Set(allVals).size !== 4 ||
          Number(rows[0][3]) === Number(rows[1][3]) ||
          task.answer.numericValue !== expectedMissing ||
          v.solutionValue !== String(expectedMissing) ||
          correctOpt?.label !== fmtIntQa(expectedMissing)
        ) {
          obradaOracleB1Violations.push(
            `${task.id}: OP-B1-4 missing=${expectedMissing}, ans=${task.answer.numericValue}, unique=${new Set(allVals).size}`
          );
        }
      }

      // Orakl 2: OP-B2-1..4 (yMin===0, tačni višekratnici yStep; OP-B2-4 sum===100, min>=10, sva 4 različita)
      if (task.archetype === 'OP-B2-1') {
        const v = task.visual;
        const bars = v?.bars || [];
        const vals = bars.map((b) => b.value);
        const targetIdx = v?.highlightIndices?.[0];
        const expected = bars[targetIdx]?.value;
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-bar' ||
          v.yMin !== 0 ||
          ![2, 5, 10].includes(v.yStep) ||
          bars.length !== 5 ||
          new Set(vals).size !== 5 ||
          vals.some((val) => val <= 0 || val % v.yStep !== 0 || val > v.yMax) ||
          task.answer.numericValue !== expected ||
          correctOpt?.label !== fmtIntQa(expected)
        ) {
          obradaOracleB2Violations.push(`${task.id}: OP-B2-1 yMin=${v?.yMin}, yStep=${v?.yStep}, ans=${task.answer.numericValue}`);
        }
      }

      if (task.archetype === 'OP-B2-2') {
        const v = task.visual;
        const bars = v?.bars || [];
        const vals = bars.map((b) => b.value);
        const expected = bars[3]?.value + bars[4]?.value;
        if (
          v?.type !== 'data-bar' ||
          v.yMin !== 0 ||
          v.yStep !== 2 ||
          bars.length !== 5 ||
          new Set(vals).size !== 5 ||
          vals.some((val) => val <= 0 || val % 2 !== 0 || val > v.yMax) ||
          task.answer.numericValue !== expected
        ) {
          obradaOracleB2Violations.push(`${task.id}: OP-B2-2 expected=${expected}, ans=${task.answer.numericValue}`);
        }
      }

      if (task.archetype === 'OP-B2-3') {
        const v = task.visual;
        const pts = v?.points || [];
        const vals = pts.map((p) => p.value);
        const targetIdx = v?.highlightIndices?.[0];
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        const baseOk =
          v?.type === 'data-line' &&
          v.yMin === 0 &&
          v.yStep === 2 &&
          pts.length === 6 &&
          vals.every((val) => val >= 10 && val <= 26 && val % 2 === 0 && val <= v.yMax);

        const mFindTemp = /izmerena u \[\[(\d+) h\]\]/.exec(task.prompt);
        const mFindHour = /temperatura od \[\[(\d+) °C\]\]/.exec(task.prompt);
        if (!baseOk) {
          obradaOracleB2Violations.push(`${task.id}: OP-B2-3 neispravna osa ili tačke`);
        } else if (mFindTemp) {
          const hr = Number(mFindTemp[1]);
          const ptIdx = pts.findIndex((p) => p.label === `[[${hr} h]]`);
          const expected = pts[ptIdx]?.value;
          if (ptIdx !== targetIdx || task.answer.numericValue !== expected || correctOpt?.label !== `[[${expected} °C]]`) {
            obradaOracleB2Violations.push(`${task.id}: OP-B2-3 find_temp hr=${hr}, expected=${expected}, ans=${task.answer.numericValue}`);
          }
        } else if (mFindHour) {
          const temp = Number(mFindHour[1]);
          const matching = pts.filter((p) => p.value === temp);
          const expectedLabel = pts[targetIdx]?.label;
          if (matching.length !== 1 || pts[targetIdx]?.value !== temp || correctOpt?.label !== expectedLabel) {
            obradaOracleB2Violations.push(
              `${task.id}: OP-B2-3 find_hour temp=${temp}, matches=${matching.length}, expected=${expectedLabel}`
            );
          }
        } else {
          obradaOracleB2Violations.push(`${task.id}: OP-B2-3 neprepoznat prompt`);
        }
      }

      if (task.archetype === 'OP-B2-4') {
        const v = task.visual;
        const slices = v?.slices || [];
        const pcts = slices.map((s) => s.percent);
        const sumPct = pcts.reduce((a, b) => a + b, 0);
        const minPct = Math.min(...pcts);
        const hiddenSlices = slices.filter((s) => s.hiddenPercent);
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);

        let expectedAns = NaN;
        if (hiddenSlices.length === 1) {
          const visibleSum = slices.filter((s) => !s.hiddenPercent).reduce((a, s) => a + s.percent, 0);
          expectedAns = 100 - visibleSum;
        } else if (hiddenSlices.length === 0 && Array.isArray(v?.highlightIndices) && v.highlightIndices.length === 2) {
          expectedAns = pcts[v.highlightIndices[0]] + pcts[v.highlightIndices[1]];
        }

        if (
          v?.type !== 'data-pie' ||
          slices.length !== 4 ||
          sumPct !== 100 ||
          minPct < 10 ||
          new Set(pcts).size !== 4 ||
          pcts.some((p) => p % 5 !== 0) ||
          task.answer.numericValue !== expectedAns ||
          correctOpt?.label !== `[[${expectedAns}%]]`
        ) {
          obradaOracleB2Violations.push(
            `${task.id}: OP-B2-4 pcts=${JSON.stringify(pcts)}, sum=${sumPct}, expected=${expectedAns}, ans=${task.answer.numericValue}`
          );
        }
      }

      // Orakl 3: OP-B3-1..4 (jedinstven max/min, max-min>0, OP-B3-2 bar 1 ekstremum nije Pon/Pet, OP-B3-4 > vs >=)
      if (task.archetype === 'OP-B3-1') {
        const v = task.visual;
        const rows = v?.rows || [];
        const vals = rows.map((r) => Number(r[1]));
        const maxV = Math.max(...vals);
        const minV = Math.min(...vals);
        const maxCount = vals.filter((x) => x === maxV).length;
        const minCount = vals.filter((x) => x === minV).length;
        const isMax = task.prompt.includes('NAJVIŠE');
        const isMin = task.prompt.includes('NAJMANJE');
        const targetIdx = isMax ? vals.indexOf(maxV) : vals.indexOf(minV);
        const expectedLabel = rows[targetIdx]?.[0];
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-table' ||
          rows.length !== 4 ||
          !(isMax || isMin) ||
          maxCount !== 1 ||
          minCount !== 1 ||
          !(maxV - minV > 0) ||
          correctOpt?.label !== expectedLabel ||
          task.answer.display !== expectedLabel
        ) {
          obradaOracleB3Violations.push(`${task.id}: OP-B3-1 vals=${JSON.stringify(vals)}, expected=${expectedLabel}`);
        }
      }

      if (task.archetype === 'OP-B3-2') {
        const v = task.visual;
        const pts = v?.points || [];
        const vals = pts.map((p) => p.value);
        const maxV = Math.max(...vals);
        const minV = Math.min(...vals);
        const maxCount = vals.filter((x) => x === maxV).length;
        const minCount = vals.filter((x) => x === minV).length;
        const maxIdx = vals.indexOf(maxV);
        const minIdx = vals.indexOf(minV);
        const hasInteriorExtremum = (minIdx >= 1 && minIdx <= 3) || (maxIdx >= 1 && maxIdx <= 3);
        const diff = maxV - minV;
        if (
          v?.type !== 'data-line' ||
          v.yMin !== 0 ||
          v.yStep !== 2 ||
          pts.length !== 5 ||
          maxCount !== 1 ||
          minCount !== 1 ||
          !(diff > 0) ||
          !hasInteriorExtremum ||
          task.answer.numericValue !== diff ||
          task.answer.unit !== '°C'
        ) {
          obradaOracleB3Violations.push(
            `${task.id}: OP-B3-2 vals=${JSON.stringify(vals)}, minIdx=${minIdx}, maxIdx=${maxIdx}, diff=${diff}, ans=${task.answer.numericValue}`
          );
        }
      }

      if (task.archetype === 'OP-B3-3') {
        const v = task.visual;
        const bars = v?.bars || [];
        const vals = bars.map((b) => b.value);
        const maxV = Math.max(...vals);
        const minV = Math.min(...vals);
        const [hi, lo] = v?.highlightIndices || [];
        const diff = bars[hi]?.value - bars[lo]?.value;
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-bar' ||
          v.yMin !== 0 ||
          ![5, 10].includes(v.yStep) ||
          bars.length !== 4 ||
          vals.filter((x) => x === maxV).length !== 1 ||
          vals.filter((x) => x === minV).length !== 1 ||
          !(maxV - minV > 0) ||
          !(diff >= 2 * v.yStep) ||
          task.answer.numericValue !== diff ||
          correctOpt?.label !== fmtIntQa(diff)
        ) {
          obradaOracleB3Violations.push(`${task.id}: OP-B3-3 diff=${diff}, ans=${task.answer.numericValue}`);
        }
      }

      if (task.archetype === 'OP-B3-4') {
        const v = task.visual;
        const rows = v?.rows || [];
        const scores = [];
        for (const r of rows) {
          scores.push(Number(r[1]), Number(r[3]));
        }
        const mMore = /VIŠE OD \[\[(\d+)\]\]/.exec(task.prompt);
        const mAtLeast = /NAJMANJE \[\[(\d+)\]\]/.exec(task.prompt);
        const threshold = mMore ? Number(mMore[1]) : mAtLeast ? Number(mAtLeast[1]) : NaN;
        const eqCount = scores.filter((s) => s === threshold).length;
        const expected = mMore
          ? scores.filter((s) => s > threshold).length
          : mAtLeast
            ? scores.filter((s) => s >= threshold).length
            : NaN;
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-table' ||
          scores.length !== 8 ||
          !Number.isInteger(threshold) ||
          eqCount < 1 ||
          task.answer.numericValue !== expected ||
          correctOpt?.label !== fmtIntQa(expected)
        ) {
          obradaOracleB3Violations.push(
            `${task.id}: OP-B3-4 T=${threshold}, eq=${eqCount}, expected=${expected}, ans=${task.answer.numericValue}`
          );
        }
      }

      // Orakl 4: OP-B4-1..3 (tačna racionalna aritmetička sredina S/n, n∈{4,5}, ocene u {1..5}, koraci sadrže S i : n)
      if (task.archetype === 'OP-B4-1') {
        const v = task.visual;
        const vals = (v?.rows?.[0] || []).map((c) => Number(c));
        const n = vals.length;
        const S = vals.reduce((a, b) => a + b, 0);
        const isGrades = (v?.title || '').toLowerCase().includes('ocene');
        const gradesOk = !isGrades || (vals.every((g) => Number.isInteger(g) && g >= 1 && g <= 5) && new Set(vals).size >= 2);
        const stepsPlain = (task.steps || []).join(' | ').replace(/\[\[|\]\]/g, '');
        const hasSumAndDiv = stepsPlain.includes(`= ${S}`) && stepsPlain.includes(`${S} : ${n}`);
        if (
          v?.type !== 'data-table' ||
          !(n === 4 || n === 5) ||
          S % n !== 0 ||
          task.answer.numericValue !== S / n ||
          !gradesOk ||
          !hasSumAndDiv
        ) {
          obradaOracleB4Violations.push(
            `${task.id}: OP-B4-1 n=${n}, S=${S}, ans=${task.answer.numericValue}, gradesOk=${gradesOk}, stepsOk=${hasSumAndDiv}`
          );
        }
      }

      if (task.archetype === 'OP-B4-2') {
        const v = task.visual;
        const vals = (v?.rows?.[0] || []).map((c) => Number(String(c).replace(/\[\[|\]\]/g, '').replace(/°C/g, '').trim()));
        const n = vals.length;
        const S = vals.reduce((a, b) => a + b, 0);
        const rat = task.answer?.numericValue;
        const ratOk =
          rat &&
          typeof rat === 'object' &&
          Number.isInteger(rat.num) &&
          Number.isInteger(rat.den) &&
          rat.den > 0 &&
          rat.num * n === S * rat.den;
        const isGrades = (v?.title || '').toLowerCase().includes('ocene');
        const gradesOk = !isGrades || (vals.every((g) => Number.isInteger(g) && g >= 1 && g <= 5) && new Set(vals).size >= 2);
        const stepsPlain = (task.steps || []).join(' | ').replace(/\[\[|\]\]/g, '');
        const hasSumAndDiv = stepsPlain.includes(`= ${S}`) && stepsPlain.includes(`${S} : 4`);
        const expectedHalf = `${Math.floor(S / 4)},5`;
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-table' ||
          n !== 4 ||
          S % 4 !== 2 ||
          !ratOk ||
          !gradesOk ||
          !hasSumAndDiv ||
          !correctOpt?.label.includes(expectedHalf)
        ) {
          obradaOracleB4Violations.push(
            `${task.id}: OP-B4-2 S=${S}, rat=${JSON.stringify(rat)}, gradesOk=${gradesOk}, stepsOk=${hasSumAndDiv}`
          );
        }
      }

      if (task.archetype === 'OP-B4-3') {
        const v = task.visual;
        const bars = v?.bars || [];
        const vals = bars.map((b) => b.value);
        const n = vals.length;
        const S = vals.reduce((a, b) => a + b, 0);
        const stepsPlain = (task.steps || []).join(' | ').replace(/\[\[|\]\]/g, '');
        const hasSumAndDiv = stepsPlain.includes(`= ${S}`) && stepsPlain.includes(`${S} : 4`);
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-bar' ||
          v.yMin !== 0 ||
          v.yStep !== 5 ||
          n !== 4 ||
          ![40, 60, 80].includes(S) ||
          task.answer.numericValue !== S / 4 ||
          correctOpt?.label !== fmtIntQa(S / 4) ||
          !hasSumAndDiv
        ) {
          obradaOracleB4Violations.push(
            `${task.id}: OP-B4-3 S=${S}, ans=${task.answer.numericValue}, stepsOk=${hasSumAndDiv}`
          );
        }
      }

      // Orakl 5: OP-B5-1..3 (4 različita mini-dijagrama, tačno 1 se poklapa, maxDelta, identična y-skala, izmešan companionTable)
      if (task.archetype === 'OP-B5-1') {
        const v = task.visual;
        const tableVals = (v?.table?.rows || []).map((r) => Number(r[1]));
        const charts = v?.charts || [];
        const chartSigs = new Set(charts.map((c) => c.values.join(',')));
        const matchingCharts = charts.filter((c) => c.values.join(',') === tableVals.join(','));
        const distractors = charts.filter((c) => c.badge !== v.correctBadge);
        const maxDeltaOk = distractors.every((d) => {
          const maxD = Math.max(...d.values.map((val, idx) => Math.abs(val - tableVals[idx])));
          return maxD >= v.yStep;
        });
        const badgeOrderOk = charts.map((c) => c.badge).join(',') === 'A,B,V,G';
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-match-bars' ||
          v.yMin !== 0 ||
          v.yMax !== 30 ||
          v.yStep !== 5 ||
          charts.length !== 4 ||
          chartSigs.size !== 4 ||
          matchingCharts.length !== 1 ||
          matchingCharts[0].badge !== v.correctBadge ||
          !maxDeltaOk ||
          !badgeOrderOk ||
          correctOpt?.label !== `Dijagram ${v.correctBadge}`
        ) {
          obradaOracleB5Violations.push(
            `${task.id}: OP-B5-1 sigs=${chartSigs.size}, matches=${matchingCharts.length}, maxDeltaOk=${maxDeltaOk}`
          );
        }
      }

      if (task.archetype === 'OP-B5-2') {
        const v = task.visual;
        const tablePcts = (v?.table?.rows || []).map((r) =>
          Number(String(r.value).replace(/\[\[|\]\]/g, '').replace('%', '').trim())
        );
        const charts = v?.charts || [];
        const chartSigs = new Set(charts.map((c) => c.slices.map((s) => s.percent).join(',')));
        const matchingCharts = charts.filter(
          (c) => c.slices.map((s) => s.percent).join(',') === tablePcts.join(',')
        );
        const allSums100 =
          tablePcts.reduce((a, b) => a + b, 0) === 100 &&
          charts.every((c) => c.slices.reduce((a, s) => a + s.percent, 0) === 100);
        const distractors = charts.filter((c) => c.badge !== v.correctBadge);
        const maxDeltaOk = distractors.every((d) => {
          const maxD = Math.max(...d.slices.map((s, idx) => Math.abs(s.percent - tablePcts[idx])));
          return maxD >= 15;
        });
        const badgeOrderOk = charts.map((c) => c.badge).join(',') === 'A,B,V,G';
        const correctOpt = task.options?.find((o) => o.id === task.correctOptionId);
        if (
          v?.type !== 'data-match-pies' ||
          charts.length !== 4 ||
          chartSigs.size !== 4 ||
          matchingCharts.length !== 1 ||
          matchingCharts[0].badge !== v.correctBadge ||
          !allSums100 ||
          !maxDeltaOk ||
          !badgeOrderOk ||
          correctOpt?.label !== `Dijagram ${v.correctBadge}`
        ) {
          obradaOracleB5Violations.push(
            `${task.id}: OP-B5-2 sigs=${chartSigs.size}, matches=${matchingCharts.length}, sums100=${allSums100}, maxDeltaOk=${maxDeltaOk}`
          );
        }
      }

      if (task.archetype === 'OP-B5-3') {
        const v = task.visual;
        const bars = v?.bars || [];
        const ct = v?.companionTable;
        const barMap = new Map(bars.map((b) => [b.label, b.value]));
        const barNames = bars.map((b) => b.label);
        const tableRows = ct?.rows || [];
        const tableNames = tableRows.map((r) => r[0]);
        const orderShuffled = barNames.join('|') !== tableNames.join('|');
        const qRows = tableRows.map((r, idx) => (r[1] === '?' ? idx : -1)).filter((idx) => idx >= 0);
        const knownMatchOk = tableRows.every((r) => r[1] === '?' || Number(r[1]) === barMap.get(r[0]));
        const missingName = qRows.length === 1 ? tableRows[qRows[0]][0] : null;
        const expectedVal = missingName ? barMap.get(missingName) : NaN;
        if (
          v?.type !== 'data-bar' ||
          v.yMin !== 0 ||
          ![2, 5].includes(v.yStep) ||
          bars.length !== 4 ||
          !ct ||
          tableRows.length !== 4 ||
          !orderShuffled ||
          qRows.length !== 1 ||
          ct.missingCell?.row !== qRows[0] ||
          !knownMatchOk ||
          task.answer.numericValue !== expectedVal ||
          ct.solutionValue !== String(expectedVal)
        ) {
          obradaOracleB5Violations.push(
            `${task.id}: OP-B5-3 orderShuffled=${orderShuffled}, qRows=${qRows.length}, knownMatchOk=${knownMatchOk}, expected=${expectedVal}, ans=${task.answer.numericValue}`
          );
        }
      }
    }
  }
} finally {
  if (prevGlobalDocObrada === undefined) {
    delete globalThis.document;
  } else {
    globalThis.document = prevGlobalDocObrada;
  }
}

check(
  `Stres-test generisao tačno ${ALL_OBRADA_BASIC_GENERATORS.length * SAMPLES_PER_ARCHETYPE} zadataka za obrada-basic.js (ukupno ${generatedTasks.length + algebraTasks.length + geoTasks.length + merTasks.length + obradaTasks.length} zadataka za ceo Osnovni nivo MA.1.1–MA.1.5)`,
  obradaTasks.length === 1800 &&
    generatedTasks.length + algebraTasks.length + geoTasks.length + merTasks.length + obradaTasks.length === 9000
);

check(
  'Higijena i terminologija svih 1 800 obrada-basic zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 emodžija, 0 zabranjenih reči (stupičast/medijan/modus/ponderis/težinsk/histogram/pita dijagram); svi num imaju "Upiši broj..."',
  obradaHygieneViolations.length === 0 && !FORBIDDEN_OBRADA_TERMS_REGEX.test(obradaCodeNoComments),
  obradaHygieneViolations.length
    ? obradaHygieneViolations.slice(0, 8).join('; ')
    : 'Pronađen zabranjen termin u kodu obrada-basic.js'
);

check(
  'Svi MC4 zadaci u obrada-basic (1 200 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
  obradaMc4Violations.length === 0,
  obradaMc4Violations.slice(0, 8).join('; ')
);

const missingObradaKeyUnits = EXPECTED_OBRADA_KEY_UNITS.filter((u) => !seenObradaNumUnits.has(u));
check(
  `Svi NUM zadaci u obrada-basic (600 primeraka, viđene sve ključne jedinice: ${EXPECTED_OBRADA_KEY_UNITS.join(', ')}): prihvataju čist broj i jedinice (Lat+Ћир), odbijaju pogrešne brojeve (invalidFormat:false), a za "", "-", "abc" i samu jedinicu vraćaju invalidFormat:true`,
  obradaNumViolations.length === 0 && missingObradaKeyUnits.length === 0,
  obradaNumViolations.length
    ? obradaNumViolations.slice(0, 8).join('; ')
    : `Nedostaju jedinice: ${missingObradaKeyUnits.join(', ')}`
);

check(
  'Nezavisni matematički orakl OP-B1-1..4 (400/400): sum === total, missing > 0 i missing === total - sum(known), jedinstvene ćelije u svim tabelama',
  obradaOracleB1Violations.length === 0,
  obradaOracleB1Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl OP-B2-1..4 (400/400): yMin === 0, tačni višekratnici yStep; za OP-B2-4 sum(percent) === 100, min >= 10, sva 4 različita',
  obradaOracleB2Violations.length === 0,
  obradaOracleB2Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl OP-B3-1..4 (400/400): strogo jedinstven max/min, max - min > 0, kod OP-B3-2 bar jedan ekstremum nije u Pon/Pet, kod OP-B3-4 tačno prebrojavanje > vs ≥',
  obradaOracleB3Violations.length === 0,
  obradaOracleB3Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl OP-B4-1..3 (300/300): tačna racionalna aritmetička sredina S / n (n ∈ {4, 5}), ocene u {1..5}, koraci sadrže i zbir S i deljenje sa n',
  obradaOracleB4Violations.length === 0,
  obradaOracleB4Violations.slice(0, 8).join('; ')
);

check(
  'Nezavisni matematički orakl OP-B5-1..3 (300/300): 4 različita mini-dijagrama, tačno 1 se poklapa sa tabelom, maxDelta >= yStep / 15%, identična y-skala, izmešan redosled u companionTable',
  obradaOracleB5Violations.length === 0,
  obradaOracleB5Violations.slice(0, 8).join('; ')
);

check(
  'Ćirilična transliteracija svih 1 800 obrada-basic zadataka: 0 zaostalih [[ ]], 0 °Ц/кг/км/В-1/ВИ, a Dijagram A/B/V/G uredno prelazi u Дијаграм А/Б/В/Г',
  obradaCyrillicViolations.length === 0,
  obradaCyrillicViolations.slice(0, 8).join('; ')
);

check(
  `DOM/SVG smoke-test (data-visuals.js) za svih ${seenObradaVisualTypes.size}/6 data-* tipova (Lat+Ћир × showSolution false/true = 7 200 prikaza): 0 izuzetaka, 0 NaN, jedinstveni <pattern> ID-jevi u 2×2 mrežama, tačni kružni lukovi (large-arc-flag) i "0" na y-osi`,
  obradaDomViolations.length === 0 && seenObradaVisualTypes.size === 6,
  obradaDomViolations.length
    ? obradaDomViolations.slice(0, 8).join('; ')
    : `Viđeni tipovi: ${[...seenObradaVisualTypes].join(', ')}`
);

// ============================================================================
// 10. SESIJE ZA SVIH 25 TEMA I SVIH 5 OSNOVNIH MODULA (MA.1.1–MA.1.5)
// ============================================================================
section('10. Sesije: generateTopicSession (25 tema) i generateLevelSession (svih 5 osnovnih modula)');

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

function verifyLevelSession(domainId, levelId, expectedTopics) {
  const sess = generateLevelSession(domainId, levelId, 10);
  const hist = new Map();
  for (const task of sess) {
    hist.set(task.topicId, (hist.get(task.topicId) || 0) + 1);
  }
  const ok =
    sess.length === 10 &&
    hist.size === expectedTopics.length &&
    expectedTopics.every((id) => hist.get(id) === 2);
  return { ok, len: sess.length, hist: Object.fromEntries(hist) };
}

const brojeviLevelCheck = verifyLevelSession('brojevi-operacije', 'basic', READY_BROJEVI_TOPIC_IDS);
const algebraLevelCheck = verifyLevelSession('algebra-funkcije', 'basic', READY_ALGEBRA_TOPIC_IDS);
const geometrijaLevelCheck = verifyLevelSession('geometrija', 'basic', READY_GEOMETRIJA_TOPIC_IDS);
const merenjeLevelCheck = verifyLevelSession('merenje', 'basic', READY_MERENJE_TOPIC_IDS);
const obradaLevelCheck = verifyLevelSession('obrada-podataka', 'basic', READY_OBRADA_TOPIC_IDS);
const brojeviIntLevelCheck = verifyLevelSession('brojevi-operacije', 'intermediate', READY_BROJEVI_INT_TOPIC_IDS);
const algebraIntLevelCheck = verifyLevelSession('algebra-funkcije', 'intermediate', READY_ALGEBRA_INT_TOPIC_IDS);
const geometrijaIntLevelCheck = verifyLevelSession('geometrija', 'intermediate', READY_GEOMETRIJA_INT_TOPIC_IDS);
const merenjeIntLevelCheck = verifyLevelSession('merenje', 'intermediate', READY_MERENJE_INT_TOPIC_IDS);
const obradaIntLevelCheck = verifyLevelSession('obrada-podataka', 'intermediate', READY_OBRADA_INT_TOPIC_IDS);
const brojeviAdvLevelCheck = verifyLevelSession('brojevi-operacije', 'advanced', READY_BROJEVI_ADV_TOPIC_IDS);
const algebraAdvLevelCheck = verifyLevelSession('algebra-funkcije', 'advanced', READY_ALGEBRA_ADV_TOPIC_IDS);
const geometrijaAdvLevelCheck = verifyLevelSession('geometrija', 'advanced', READY_GEOMETRIJA_ADV_TOPIC_IDS);
const merenjeAdvLevelCheck = verifyLevelSession('merenje', 'advanced', READY_MERENJE_ADV_TOPIC_IDS);
const obradaAdvLevelCheck = verifyLevelSession('obrada-podataka', 'advanced', READY_OBRADA_ADV_TOPIC_IDS);

check(
  'Sesije: generateTopicSession(topicId, 5) za svih 75/75 tema i generateLevelSession za svih 15/15 aktivnih modula (MA.1.1–MA.3.5 — po 10 zadataka, tačno po 2 iz svake teme)',
  sessionIssues.length === 0 &&
    brojeviLevelCheck.ok &&
    algebraLevelCheck.ok &&
    geometrijaLevelCheck.ok &&
    merenjeLevelCheck.ok &&
    obradaLevelCheck.ok &&
    brojeviIntLevelCheck.ok &&
    algebraIntLevelCheck.ok &&
    geometrijaIntLevelCheck.ok &&
    merenjeIntLevelCheck.ok &&
    obradaIntLevelCheck.ok &&
    brojeviAdvLevelCheck.ok &&
    algebraAdvLevelCheck.ok &&
    geometrijaAdvLevelCheck.ok &&
    merenjeAdvLevelCheck.ok &&
    obradaAdvLevelCheck.ok,
  sessionIssues.length
    ? sessionIssues.join('; ')
    : `brojevi=${JSON.stringify(brojeviLevelCheck)}, algebra=${JSON.stringify(algebraLevelCheck)}, geometrija=${JSON.stringify(geometrijaLevelCheck)}, merenje=${JSON.stringify(merenjeLevelCheck)}, obrada=${JSON.stringify(obradaLevelCheck)}, brojeviInt=${JSON.stringify(brojeviIntLevelCheck)}, algebraInt=${JSON.stringify(algebraIntLevelCheck)}, geometrijaInt=${JSON.stringify(geometrijaIntLevelCheck)}, merenjeInt=${JSON.stringify(merenjeIntLevelCheck)}, obradaInt=${JSON.stringify(obradaIntLevelCheck)}, brojeviAdv=${JSON.stringify(brojeviAdvLevelCheck)}, algebraAdv=${JSON.stringify(algebraAdvLevelCheck)}, geometrijaAdv=${JSON.stringify(geometrijaAdvLevelCheck)}, merenjeAdv=${JSON.stringify(merenjeAdvLevelCheck)}, obradaAdv=${JSON.stringify(obradaAdvLevelCheck)}`
);

// ============================================================================
// 11. REGRESIONE PROVERE (MOBILNI UNOS, INVALIDFORMAT, PLACEHOLDERI, 2C, PADEŽI)
// ============================================================================
section('11. Regresione provere (mobilni unos, invalidFormat, placeholderi, 2C, padeži i nagoveštaji)');

// 11.1 practice-ui.js, CSS mobilna zaštita i sw.js verzija keša
{
  const practiceUiCode = stripJsComments(readText('assets/js/practice-ui.js'));
  const hasForbiddenDecimalInputMode = /inputmode\s*[:=]\s*['"]decimal['"]/i.test(practiceUiCode);
  const hasTextInputMode = /inputmode\s*:\s*['"]text['"]/.test(practiceUiCode);
  const hasToggleSignAttr = /['"]data-practice-toggle-sign['"]/.test(practiceUiCode);
  const hasToggleSignLabel = UI_STRINGS.practice?.toggleSignLabel === '+/−';

  const idxInvalidGuard = practiceUiCode.indexOf('result.invalidFormat');
  const idxLockResult = practiceUiCode.indexOf('session.checkedResult = result');
  const invalidGuardSlice =
    idxInvalidGuard !== -1 && idxLockResult !== -1 && idxInvalidGuard < idxLockResult
      ? practiceUiCode.slice(idxInvalidGuard, idxLockResult)
      : '';
  const invalidFormatNoLockOk =
    invalidGuardSlice.length > 0 &&
    /\breturn\s*;/.test(invalidGuardSlice) &&
    /session\.inputError\s*=/.test(invalidGuardSlice) &&
    !/session\.checkedResult\s*=/.test(invalidGuardSlice);

  check(
    'practice-ui.js mobilni unos: zabranjen inputmode:"decimal", koristi inputmode:"text", ima dugme data-practice-toggle-sign (+/−) i result.invalidFormat obradu bez zaključavanja zadatka',
    !hasForbiddenDecimalInputMode &&
      hasTextInputMode &&
      hasToggleSignAttr &&
      hasToggleSignLabel &&
      invalidFormatNoLockOk,
    `forbiddenDecimal=${hasForbiddenDecimalInputMode}, textMode=${hasTextInputMode}, toggleSign=${hasToggleSignAttr}, label=${JSON.stringify(UI_STRINGS.practice?.toggleSignLabel)}, invalidNoLock=${invalidFormatNoLockOk}`
  );

  const examUiCode = stripJsComments(readText('assets/js/exam-ui.js'));
  const examHasForbiddenDecimal = /inputmode\s*[:=]\s*['"]decimal['"]/i.test(examUiCode);
  const examHasTextInputMode = /inputmode\s*:\s*['"]text['"]/.test(examUiCode);
  const examHasToggleSignAttr = /['"]data-exam-toggle-sign['"]/.test(examUiCode);
  check(
    'exam-ui.js mobilni unos: zabranjen inputmode:"decimal", koristi inputmode:"text" i ima dugme data-exam-toggle-sign (+/−)',
    !examHasForbiddenDecimal && examHasTextInputMode && examHasToggleSignAttr && hasToggleSignLabel,
    `forbiddenDecimal=${examHasForbiddenDecimal}, textMode=${examHasTextInputMode}, toggleSign=${examHasToggleSignAttr}`
  );

  const componentsCss = readText('assets/css/components.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const searchInputBlocks = [...componentsCss.matchAll(/(?:^|[}\s,])\.search-input\s*\{([^}]*)\}/g)].map(
    (m) => m[1]
  );
  const searchFontSizes = searchInputBlocks.flatMap((blk) =>
    [...blk.matchAll(/font-size\s*:\s*([^;]+);/gi)].map((m) => m[1].trim())
  );
  const searchFontSizeAtLeast16px =
    searchFontSizes.length > 0 &&
    searchFontSizes.includes('1rem') &&
    searchFontSizes.every((val) => {
      const remM = /^([\d.]+)rem$/i.exec(val);
      if (remM) return Number(remM[1]) >= 1;
      const pxM = /^([\d.]+)px$/i.exec(val);
      if (pxM) return Number(pxM[1]) >= 16;
      return false;
    });
  const hasOverscrollContain = /overscroll-behavior\s*:\s*contain\b/.test(componentsCss);
  const hasHtmlModalOpen = /html\.practice-modal-open\b[\s\S]*?\{[^}]*overflow\s*:\s*hidden\b/.test(componentsCss);

  check(
    'components.css mobilna zaštita: .search-input ima font-size: 1rem (>= 16px), postoji overscroll-behavior: contain i html.practice-modal-open',
    searchFontSizeAtLeast16px && hasOverscrollContain && hasHtmlModalOpen,
    `searchFontSizes=${JSON.stringify(searchFontSizes)}, overscroll=${hasOverscrollContain}, htmlModalOpen=${hasHtmlModalOpen}`
  );

  const swCacheMatch = swContent.match(/const\s+CACHE_NAME\s*=\s*['"]malamatura-v(\d+)['"]/);
  const swCacheVersion = swCacheMatch ? Number(swCacheMatch[1]) : 0;
  check(
    'sw.js: CACHE_NAME je podignut na malamatura-v26 ili noviju verziju',
    Boolean(swCacheMatch) && swCacheVersion >= 26,
    swCacheMatch ? `Pronađeno: malamatura-v${swCacheVersion}` : 'CACHE_NAME nije pronađen u očekivanom formatu'
  );
}

// 11.2 checkTaskAnswer invalidFormat testovi za num zadatke (svih 5 osnovnih oblasti)
{
  const invalidInputs = ['', '-', '−', '--5', '8,,5', '3/0', 'abc', 'dinara'];
  const sampleNumPlain =
    generatedTasks.find((task) => task.kind === 'num' && !task.answer?.unit) ||
    algebraTasks.find((task) => task.kind === 'num' && !task.answer?.unit);
  const sampleNumDinara =
    merTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'dinara') ||
    generatedTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'dinara') ||
    algebraTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'dinara');
  const sampleNumDeg = geoTasks.find((task) => task.kind === 'num' && task.answer?.unit === '°');
  const sampleNumCm = geoTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'cm');
  const sampleNumG = merTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'g');
  const sampleNumKg = merTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'kg');
  const sampleNumMin = merTasks.find((task) => task.kind === 'num' && task.answer?.unit === "'");
  const sampleNumCm2 = merTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'cm²');
  const sampleNumM2 = merTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'm²');
  const sampleNumA = merTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'a');
  const sampleNumM = merTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'm');
  const sampleNumTempC = obradaTasks.find((task) => task.kind === 'num' && task.answer?.unit === '°C');
  const sampleNumUcenika = obradaTasks.find((task) => task.kind === 'num' && task.answer?.unit === 'učenika');
  const sampleNumKnjiga = obradaTasks.find(
    (task) => task.kind === 'num' && task.answer?.acceptedUnits?.includes('knjiga')
  );
  const sampleNumUlaznica = obradaTasks.find(
    (task) => task.kind === 'num' && task.answer?.acceptedUnits?.includes('ulaznica')
  );
  const sampleNumBodova = obradaTasks.find(
    (task) => task.kind === 'num' && task.answer?.acceptedUnits?.includes('bodova')
  );
  const sampleNumPoena = obradaTasks.find(
    (task) => task.kind === 'num' && task.answer?.acceptedUnits?.includes('poena')
  );

  const invalidFormatIssues = [];
  const testTargets = [
    { name: 'num-bez-jedinice', task: sampleNumPlain },
    { name: 'num-sa-dinara', task: sampleNumDinara },
    { name: 'num-sa-stepenom', task: sampleNumDeg },
    { name: 'num-sa-cm', task: sampleNumCm },
    { name: 'num-sa-g', task: sampleNumG },
    { name: 'num-sa-kg', task: sampleNumKg },
    { name: 'num-sa-minutom', task: sampleNumMin },
    { name: 'num-sa-cm2', task: sampleNumCm2 },
    { name: 'num-sa-m2', task: sampleNumM2 },
    { name: 'num-sa-a', task: sampleNumA },
    { name: 'num-sa-m', task: sampleNumM },
    { name: 'num-sa-°C', task: sampleNumTempC },
    { name: 'num-sa-učenika', task: sampleNumUcenika },
    { name: 'num-sa-knjiga', task: sampleNumKnjiga },
    { name: 'num-sa-ulaznica', task: sampleNumUlaznica },
    { name: 'num-sa-bodova', task: sampleNumBodova },
    { name: 'num-sa-poena', task: sampleNumPoena }
  ];

  for (const { name, task } of testTargets) {
    if (!task) {
      invalidFormatIssues.push(`${name}: nedostaje uzorak num zadatka`);
      continue;
    }
    const extraUnits = [
      ...(task.answer?.unit ? [task.answer.unit] : []),
      ...(Array.isArray(task.answer?.acceptedUnits) ? task.answer.acceptedUnits : [])
    ];
    const perTargetInvalid = [...invalidInputs, ...extraUnits];
    for (const bad of perTargetInvalid) {
      const res = checkTaskAnswer(task, bad);
      if (
        res.isCorrect !== false ||
        res.invalidFormat !== true ||
        typeof res.feedback !== 'string' ||
        res.feedback.trim().length === 0
      ) {
        invalidFormatIssues.push(
          `${name}(${JSON.stringify(bad)}) => {isCorrect:${res.isCorrect}, invalidFormat:${res.invalidFormat}, feedback:${JSON.stringify(res.feedback)}}`
        );
      }
    }

    const validCorrectRes = checkTaskAnswer(task, task.answer.display);
    if (validCorrectRes.isCorrect !== true || validCorrectRes.invalidFormat !== false) {
      invalidFormatIssues.push(
        `${name}(tačan=${JSON.stringify(task.answer.display)}) => {isCorrect:${validCorrectRes.isCorrect}, invalidFormat:${validCorrectRes.invalidFormat}}`
      );
    }

    const wrongNumStr = String(task.answer.numericValue + 7).replace('.', ',');
    const validWrongRes = checkTaskAnswer(task, wrongNumStr);
    if (validWrongRes.isCorrect !== false || validWrongRes.invalidFormat !== false) {
      invalidFormatIssues.push(
        `${name}(netačan=${JSON.stringify(wrongNumStr)}) => {isCorrect:${validWrongRes.isCorrect}, invalidFormat:${validWrongRes.invalidFormat}}`
      );
    }
  }

  check(
    'checkTaskAnswer invalidFormat (plain, dinara, °, cm, g, kg, \', cm², m², a, m, °C, učenika, knjiga, ulaznica, bodova, poena): "", "-", "−", "--5", "8,,5", "3/0", "abc", sama jedinica vraćaju {isCorrect:false, invalidFormat:true} uz neprazan feedback, a validan tačan/netačan broj vraća invalidFormat:false',
    invalidFormatIssues.length === 0,
    invalidFormatIssues.slice(0, 8).join('; ')
  );
}

// 11.3 Neutralan inputPlaceholder u svih 9 000 generisanih zadataka
{
  const all9000Tasks = [...generatedTasks, ...algebraTasks, ...geoTasks, ...merTasks, ...obradaTasks];
  const allNumTasks = all9000Tasks.filter((task) => task.kind === 'num');
  const placeholderViolations = [];

  for (const task of allNumTasks) {
    if (typeof task.inputPlaceholder !== 'string' || task.inputPlaceholder !== 'Upiši broj...' || /\d/.test(task.inputPlaceholder)) {
      placeholderViolations.push(`${task.id}: inputPlaceholder=${JSON.stringify(task.inputPlaceholder)}`);
    }
  }
  if (
    UI_STRINGS.practice?.inputPlaceholderFallback !== 'Upiši broj...' ||
    /\d/.test(UI_STRINGS.practice?.inputPlaceholderFallback || '')
  ) {
    placeholderViolations.push(
      `UI_STRINGS.practice.inputPlaceholderFallback=${JSON.stringify(UI_STRINGS.practice?.inputPlaceholderFallback)}`
    );
  }

  check(
    `Neutralan inputPlaceholder u svih 9 000 zadataka (${allNumTasks.length} num zadataka): svuda tačno "Upiši broj..." i bez cifara`,
    all9000Tasks.length === 9000 && allNumTasks.length > 0 && placeholderViolations.length === 0,
    placeholderViolations.slice(0, 8).join('; ')
  );
}

// 8.4 Svi razlomci u sve 4 opcije za 100 instanci 2C moraju biti skraćeni (gcd(a,b)===1 i b>1)
{
  const tasks2C = generatedTasks.filter((task) => task.archetype === '2C');
  const unreduced2COptionViolations = [];

  for (const task of tasks2C) {
    if (!Array.isArray(task.options) || task.options.length !== 4) {
      unreduced2COptionViolations.push(`${task.id}: nema 4 opcije`);
      continue;
    }
    for (const opt of task.options) {
      const clean = String(opt.label || '').replace(/\[\[|\]\]/g, '').trim();
      if (!clean.includes('/')) continue;
      const fracM = /^[−-]?(\d+)\/(\d+)$/.exec(clean);
      if (!fracM) {
        unreduced2COptionViolations.push(`${task.id}: neispravan format razlomka u opciji ${opt.label}`);
        continue;
      }
      const a = Number(fracM[1]);
      const b = Number(fracM[2]);
      if (b <= 1 || intGcd(a, b) !== 1) {
        unreduced2COptionViolations.push(`${task.id}: neskraćen razlomak u opciji ${opt.label} (gcd=${intGcd(a, b)}, b=${b})`);
      }
    }
  }

  check(
    `Arhetip 2C opcije (${tasks2C.length} instanci × 4 opcije): svaki razlomak a/b u opcijama je skraćen (gcd(a,b)===1 i b>1)`,
    tasks2C.length === 100 && unreduced2COptionViolations.length === 0,
    unreduced2COptionViolations.slice(0, 8).join('; ')
  );
}

// 8.5 Padeži u 3D, 5A, 5C i nagoveštaj u AF-B1-2
{
  const declensionTargets = generatedTasks.filter(
    (task) => task.archetype === '3D' || task.archetype === '5A' || task.archetype === '5C'
  );
  const declensionViolations = [];

  const EXPLICIT_BAD_PHRASES = [
    /\b24\s+sekundi\b/i,
    /\b42\s+sekundi\b/i,
    /\b24\s+strana\b/i,
    /\b32\s+stabala\b/i,
    /\bsu\s+1\s+plave\b/i,
    /\bsu\s+6\s+plave\b/i
  ];

  const isPaucal234 = (n) => {
    const abs = Math.abs(n);
    const last2 = abs % 100;
    const last1 = abs % 10;
    return !(last2 >= 11 && last2 <= 19) && last1 >= 2 && last1 <= 4;
  };
  const isSingular1 = (n) => {
    const abs = Math.abs(n);
    return abs % 100 !== 11 && abs % 10 === 1;
  };

  for (const task of declensionTargets) {
    const rawPieces = [
      task.prompt,
      task.hint,
      task.answer?.display,
      task.answer?.unit ? `${task.answer.display} ${task.answer.unit}` : '',
      ...(task.steps || []),
      ...((task.options || []).flatMap((o) => [o.label, o.mistakeNote || '']))
    ];
    const combinedPlain = rawPieces
      .filter((s) => typeof s === 'string' && s.length > 0)
      .map((s) => s.replace(/\[\[|\]\]/g, ''))
      .join(' | ');

    for (const rx of EXPLICIT_BAD_PHRASES) {
      const m = rx.exec(combinedPlain);
      if (m) {
        declensionViolations.push(`${task.id} (${task.archetype}): pronađena greška "${m[0]}"`);
      }
    }

    if (task.archetype === '3D') {
      for (const m of combinedPlain.matchAll(/\b(\d+)\s+sekundi\b/gi)) {
        const n = Number(m[1]);
        if (isSingular1(n) || isPaucal234(n)) {
          declensionViolations.push(`${task.id} (3D): neispravan padež "${m[0]}"`);
        }
      }
    }

    if (task.archetype === '5A') {
      for (const m of combinedPlain.matchAll(/\b(\d+)\s+(strana|stabala)\b/gi)) {
        const n = Number(m[1]);
        const word = m[2].toLowerCase();
        if (isPaucal234(n) || (word === 'stabala' && isSingular1(n))) {
          declensionViolations.push(`${task.id} (5A): neispravan padež "${m[0]}"`);
        }
      }
    }

    if (task.archetype === '5C') {
      for (const m of combinedPlain.matchAll(/\bsu\s+(\d+)\s+plave\b/gi)) {
        const n = Number(m[1]);
        if (!isPaucal234(n)) {
          declensionViolations.push(`${task.id} (5C): neispravan padež "${m[0]}"`);
        }
      }
    }
  }

  check(
    `Padeži u 3D, 5A i 5C (${declensionTargets.length} zadataka): nula grešaka tipa "24 sekundi", "42 sekundi", "24 strana", "32 stabala", "su 1 plave", "su 6 plave"`,
    declensionTargets.length === 300 && declensionViolations.length === 0,
    declensionViolations.slice(0, 8).join('; ')
  );

  const tasksAFB12 = algebraTasks.filter((task) => task.archetype === 'AF-B1-2');
  const afB12HintViolations = [];
  for (const task of tasksAFB12) {
    if (/oba\s+negativna/i.test(task.hint || '')) {
      afB12HintViolations.push(`${task.id}: hint sadrži "oba negativna" (${task.hint})`);
    }
  }

  check(
    `Nagoveštaj u AF-B1-2 (${tasksAFB12.length} instanci): hint nigde ne sadrži pogrešno „oba negativna“`,
    tasksAFB12.length === 100 && afB12HintViolations.length === 0,
    afB12HintViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 12. FAZA 3 — TEST ZA OSNOVNI NIVO (20 ZADATAKA, 5 OBLASTI × 4)
// ============================================================================
section('12. Faza 3 — Test za osnovni nivo (20 zadataka)');

// 12.1 Spremnost punog testa po nivoima i zvanični redosled oblasti
{
  const orderMatches =
    Array.isArray(BASIC_EXAM_DOMAIN_ORDER) &&
    BASIC_EXAM_DOMAIN_ORDER.length === 5 &&
    EXPECTED_DOMAIN_IDS.every((id, idx) => BASIC_EXAM_DOMAIN_ORDER[idx] === id);

  check(
    'isFullLevelExamReady: basic=true, intermediate=true, advanced=true, final=true (sva 4 puna testa spremna) i BASIC_EXAM_DOMAIN_ORDER prati 5 ZVKOV oblasti',
    orderMatches &&
      isFullLevelExamReady('basic') === true &&
      isFullLevelExamReady('intermediate') === true &&
      isFullLevelExamReady('advanced') === true &&
      isFullLevelExamReady('final') === true,
    `order=${JSON.stringify(BASIC_EXAM_DOMAIN_ORDER)}, basic=${isFullLevelExamReady('basic')}, intermediate=${isFullLevelExamReady('intermediate')}, advanced=${isFullLevelExamReady('advanced')}, final=${isFullLevelExamReady('final')}`
  );
}

// 12.2 Stres-test: 30 punih testova (600 zadataka)
{
  const EXAM_RUNS = 30;
  const examIssues = [];
  let totalExamTasks = 0;

  for (let run = 0; run < EXAM_RUNS; run += 1) {
    const examTasks = generateFullLevelExam('basic');
    totalExamTasks += examTasks.length;

    if (examTasks.length !== 20) {
      examIssues.push(`Test #${run + 1}: dužina=${examTasks.length} (očekivano 20)`);
      continue;
    }

    const domainCounts = new Map(BASIC_EXAM_DOMAIN_ORDER.map((id) => [id, 0]));
    const topicSet = new Set();
    const sigSet = new Set();
    let numCount = 0;
    let mc4Count = 0;
    let prevDomain = null;

    for (let i = 0; i < examTasks.length; i += 1) {
      const task = examTasks[i];
      const domainId = String(task.topicId || '').split(':')[0];
      if (!domainCounts.has(domainId)) {
        examIssues.push(`Test #${run + 1} zadatak #${i + 1}: nepoznata oblast "${domainId}"`);
      } else {
        domainCounts.set(domainId, domainCounts.get(domainId) + 1);
      }

      if (prevDomain && domainId === prevDomain) {
        examIssues.push(`Test #${run + 1}: dva uzastopna zadatka iz iste oblasti "${domainId}" na pozicijama ${i} i ${i + 1}`);
      }
      prevDomain = domainId;

      if (topicSet.has(task.topicId)) {
        examIssues.push(`Test #${run + 1}: ponovljena tema "${task.topicId}"`);
      }
      topicSet.add(task.topicId);

      const sig = `${task.topicId}|${task.prompt}|${task.answer?.display || ''}`;
      if (sigSet.has(sig)) {
        examIssues.push(`Test #${run + 1}: dupliran zadatak "${task.id}"`);
      }
      sigSet.add(sig);

      if (task.kind === 'num') numCount += 1;
      else if (task.kind === 'mc4') mc4Count += 1;
      else examIssues.push(`Test #${run + 1}: nepoznat kind="${task.kind}"`);

      const cyrlPrompt = t(task.prompt || '', 'cyrl');
      if (!task.prompt || cyrlPrompt.includes('[[') || cyrlPrompt.includes(']]')) {
        examIssues.push(`Test #${run + 1} (${task.id}): neispravan prompt/ćirilica`);
      }
    }

    for (const [dId, count] of domainCounts.entries()) {
      if (count !== 4) {
        examIssues.push(`Test #${run + 1}: oblast "${dId}" ima ${count} zadataka umesto 4`);
      }
    }

    if (numCount < 5 || numCount > 8 || mc4Count < 12 || mc4Count > 15 || numCount + mc4Count !== 20) {
      examIssues.push(`Test #${run + 1}: balans num=${numCount}, mc4=${mc4Count} van opsega (5–8 num, 12–15 mc4)`);
    }
  }

  check(
    `Stres-test generatora testa — Osnovni nivo (${EXAM_RUNS} punih testova = ${totalExamTasks} zadataka): uvek 20 jedinstvenih zadataka, 4 po oblasti (20 različitih tema), 0 uzastopnih iz iste oblasti, 5–8 num i 12–15 mc4`,
    totalExamTasks === EXAM_RUNS * 20 && examIssues.length === 0,
    examIssues.slice(0, 8).join('; ')
  );
}

// 12.2b Stres-test: 30 punih testova za SREDNJI nivo (600 zadataka)
{
  const EXAM_RUNS = 30;
  const intExamIssues = [];
  let totalIntExamTasks = 0;

  for (let run = 0; run < EXAM_RUNS; run += 1) {
    const examTasks = generateFullLevelExam('intermediate');
    totalIntExamTasks += examTasks.length;

    if (examTasks.length !== 20) {
      intExamIssues.push(`Srednji test #${run + 1}: dužina=${examTasks.length} (očekivano 20)`);
      continue;
    }

    const domainCounts = new Map(BASIC_EXAM_DOMAIN_ORDER.map((id) => [id, 0]));
    const topicSet = new Set();
    const sigSet = new Set();
    let numCount = 0;
    let mc4Count = 0;
    let prevDomain = null;

    for (let i = 0; i < examTasks.length; i += 1) {
      const task = examTasks[i];
      const parts = String(task.topicId || '').split(':');
      const domainId = parts[0];
      const levelId = parts[1];
      if (levelId !== 'intermediate') {
        intExamIssues.push(`Srednji test #${run + 1} zadatak #${i + 1}: pogrešan nivo "${levelId}"`);
      }
      if (!domainCounts.has(domainId)) {
        intExamIssues.push(`Srednji test #${run + 1} zadatak #${i + 1}: nepoznata oblast "${domainId}"`);
      } else {
        domainCounts.set(domainId, domainCounts.get(domainId) + 1);
      }

      if (prevDomain && domainId === prevDomain) {
        intExamIssues.push(`Srednji test #${run + 1}: dva uzastopna zadatka iz iste oblasti "${domainId}"`);
      }
      prevDomain = domainId;

      if (topicSet.has(task.topicId)) {
        intExamIssues.push(`Srednji test #${run + 1}: ponovljena tema "${task.topicId}"`);
      }
      topicSet.add(task.topicId);

      const sig = `${task.topicId}|${task.prompt}|${task.answer?.display || ''}`;
      if (sigSet.has(sig)) {
        intExamIssues.push(`Srednji test #${run + 1}: dupliran zadatak "${task.id}"`);
      }
      sigSet.add(sig);

      if (task.kind === 'num') numCount += 1;
      else if (task.kind === 'mc4') mc4Count += 1;
      else intExamIssues.push(`Srednji test #${run + 1}: nepoznat kind="${task.kind}"`);

      const cyrlPrompt = t(task.prompt || '', 'cyrl');
      if (!task.prompt || cyrlPrompt.includes('[[') || cyrlPrompt.includes(']]')) {
        intExamIssues.push(`Srednji test #${run + 1} (${task.id}): neispravan prompt/ćirilica`);
      }
    }

    for (const [dId, count] of domainCounts.entries()) {
      if (count !== 4) {
        intExamIssues.push(`Srednji test #${run + 1}: oblast "${dId}" ima ${count} zadataka umesto 4`);
      }
    }

    if (numCount < 5 || numCount > 9 || mc4Count < 11 || mc4Count > 15 || numCount + mc4Count !== 20) {
      intExamIssues.push(`Srednji test #${run + 1}: balans num=${numCount}, mc4=${mc4Count} van opsega (5–9 num, 11–15 mc4)`);
    }
  }

  // Provera gradeExam i nezavisnog čuvanja examStats.basic vs examStats.intermediate
  const sampleIntExam = generateFullLevelExam('intermediate');
  const fullAnswers = {};
  sampleIntExam.forEach((task, idx) => {
    fullAnswers[idx] = task.kind === 'mc4' ? task.correctOptionId : String(task.answer?.display ?? '').replace(/\s+/g, '');
  });
  const gradedInt = gradeExam(sampleIntExam, fullAnswers);
  let stDual = createDefaultState();
  stDual = recordExamResult(stDual, 'basic', { correct: 17, total: 20, scaledPoints: '11,9', durationSec: 1800 });
  stDual = recordExamResult(stDual, 'intermediate', { correct: 19, total: 20, scaledPoints: '13,3', durationSec: 2700 });
  const dualOk =
    gradedInt.correct === 20 &&
    gradedInt.scaledPoints === '14' &&
    gradedInt.readinessTier === 'mastered' &&
    getExamStats(stDual, 'basic').bestCorrect === 17 &&
    getExamStats(stDual, 'intermediate').bestCorrect === 19 &&
    getExamStats(stDual, 'basic').attempts === 1 &&
    getExamStats(stDual, 'intermediate').attempts === 1;

  check(
    `Stres-test generatora testa — Srednji nivo (${EXAM_RUNS} punih testova = ${totalIntExamTasks} zadataka): 20 jedinstvenih MA.2 zadataka (4 po oblasti, 0 uzastopnih), gradeExam 20/20 i nezavisna statistika basic/intermediate`,
    totalIntExamTasks === EXAM_RUNS * 20 && intExamIssues.length === 0 && dualOk,
    intExamIssues.length ? intExamIssues.slice(0, 8).join('; ') : `dualOk=${dualOk}, graded=${gradedInt.correct}/${gradedInt.total}`
  );
}

// 12.3 Skaliranje bodova (× 0,7 bez float grešaka)
{
  const expectedScaled = [
    '0', '0,7', '1,4', '2,1', '2,8',
    '3,5', '4,2', '4,9', '5,6', '6,3',
    '7', '7,7', '8,4', '9,1', '9,8',
    '10,5', '11,2', '11,9', '12,6', '13,3',
    '14'
  ];
  const scaleIssues = [];
  for (let c = 0; c <= 20; c += 1) {
    const got = formatScaledExamPoints(c);
    if (got !== expectedScaled[c] || got.includes('.')) {
      scaleIssues.push(`c=${c}: dobijeno ${JSON.stringify(got)}, očekivano ${JSON.stringify(expectedScaled[c])}`);
    }
  }
  if (formatScaledExamPoints(-3) !== '0' || formatScaledExamPoints(NaN) !== '0') {
    scaleIssues.push(`neispravna zaštita za negativne/NaN vrednosti`);
  }

  check(
    'formatScaledExamPoints(0..20): tačne srpske vrednosti 0..14 (×0,7) bez IEEE-754 grešaka i decimalne tačke',
    scaleIssues.length === 0,
    scaleIssues.slice(0, 6).join('; ')
  );
}

// 12.4 Ocenjivanje testa (gradeExam): 20/20, 0/20, mešovito + invalidFormat + najslabija oblast
{
  const sampleExam = generateFullLevelExam('basic');
  const getCorrectAnswer = (task) => (task.kind === 'mc4' ? task.correctOptionId : task.answer.display);
  const getWrongAnswer = (task) => {
    if (task.kind === 'mc4') {
      const wrongOpt = (task.options || []).find((o) => o.id !== task.correctOptionId);
      return wrongOpt ? wrongOpt.id : 'INVALID_OPT';
    }
    const baseNum = Number.isFinite(task.answer?.numericValue) ? task.answer.numericValue : 0;
    return String(baseNum + 999).replace('.', ',');
  };

  // A) Sve tačno (20/20)
  const allCorrectAnswers = {};
  sampleExam.forEach((task, i) => {
    allCorrectAnswers[i] = getCorrectAnswer(task);
  });
  const resAll = gradeExam(sampleExam, allCorrectAnswers);
  const allOk =
    resAll.total === 20 &&
    resAll.correct === 20 &&
    resAll.answeredCount === 20 &&
    resAll.unansweredCount === 0 &&
    resAll.invalidCount === 0 &&
    resAll.percent === 100 &&
    resAll.scaledPoints === '14' &&
    resAll.maxScaledPoints === '14' &&
    resAll.readinessTier === 'mastered' &&
    resAll.weakestDomainId === null &&
    resAll.byDomain.length === 5 &&
    resAll.byDomain.every((d) => d.correct === 4 && d.total === 4 && d.percent === 100);

  // B) Sve prazno (0/20)
  const resBlank = gradeExam(sampleExam, {});
  const blankOk =
    resBlank.total === 20 &&
    resBlank.correct === 0 &&
    resBlank.answeredCount === 0 &&
    resBlank.unansweredCount === 20 &&
    resBlank.invalidCount === 0 &&
    resBlank.percent === 0 &&
    resBlank.scaledPoints === '0' &&
    resBlank.readinessTier === 'needs_work' &&
    resBlank.weakestDomainId === 'brojevi-operacije';

  // C) Mešovito: invalidFormat na jednom num zadatku + tie-break najslabije oblasti
  // Cilj po oblastima: brojevi 4/4, algebra 1/4, geometrija 1/4, merenje 2/4, obrada 3/4 => ukupno 11/20 (partial, 7,7)
  const targetCorrectPerDomain = {
    'brojevi-operacije': 4,
    'algebra-funkcije': 1,
    geometrija: 1,
    merenje: 2,
    'obrada-podataka': 3
  };
  const domainIndices = new Map(BASIC_EXAM_DOMAIN_ORDER.map((id) => [id, []]));
  sampleExam.forEach((task, i) => {
    const dId = String(task.topicId || '').split(':')[0];
    if (domainIndices.has(dId)) domainIndices.get(dId).push(i);
  });

  const mixedAnswers = {};
  let placedInvalid = false;
  for (const dId of BASIC_EXAM_DOMAIN_ORDER) {
    const indices = domainIndices.get(dId);
    const wantedCorrect = targetCorrectPerDomain[dId];
    // Postavi num zadatak među netačne u oblasti koja ima bar 1 netačan zadatak, da testiramo invalidCount
    const ordered = indices.slice().sort((a, b) => {
      const aNum = sampleExam[a].kind === 'num' ? 1 : 0;
      const bNum = sampleExam[b].kind === 'num' ? 1 : 0;
      return aNum - bNum; // mc4 prvi (tačni), num na kraju (netačni)
    });
    ordered.forEach((taskIdx, pos) => {
      const task = sampleExam[taskIdx];
      if (pos < wantedCorrect) {
        mixedAnswers[taskIdx] = getCorrectAnswer(task);
      } else if (!placedInvalid && task.kind === 'num') {
        mixedAnswers[taskIdx] = '--abc';
        placedInvalid = true;
      } else {
        mixedAnswers[taskIdx] = getWrongAnswer(task);
      }
    });
  }

  const resMixed = gradeExam(sampleExam, mixedAnswers);
  const mixedOk =
    placedInvalid &&
    resMixed.total === 20 &&
    resMixed.correct === 11 &&
    resMixed.answeredCount === 20 &&
    resMixed.unansweredCount === 0 &&
    resMixed.invalidCount === 1 &&
    resMixed.percent === 55 &&
    resMixed.scaledPoints === '7,7' &&
    resMixed.readinessTier === 'partial' &&
    resMixed.weakestDomainId === 'algebra-funkcije';

  check(
    'gradeExam: tačno računa 20/20 (mastered, weakest=null), 0/20 (unanswered=20, needs_work) i mešoviti slučaj (invalidCount=1, tie-break najslabije oblasti)',
    allOk && blankOk && mixedOk,
    `allOk=${allOk}, blankOk=${blankOk}, mixedOk=${mixedOk} (mixed: correct=${resMixed.correct}, invalid=${resMixed.invalidCount}, tier=${resMixed.readinessTier}, weakest=${resMixed.weakestDomainId})`
  );
}

// 12.5 Čuvanje i resetovanje rezultata testa u state.js (examStats)
{
  let st = createDefaultState();
  const emptyStats = getExamStats(st, 'basic');
  const emptyOk =
    emptyStats.attempts === 0 &&
    emptyStats.bestCorrect === 0 &&
    emptyStats.bestTotal === 20;

  st = recordExamResult(st, 'basic', {
    correct: 14,
    total: 20,
    scaledPoints: '9,8',
    durationSec: 1234
  });
  const afterFirst = getExamStats(st, 'basic');
  const firstOk =
    afterFirst.attempts === 1 &&
    afterFirst.bestCorrect === 14 &&
    afterFirst.lastCorrect === 14 &&
    afterFirst.lastScaledPoints === '9,8' &&
    afterFirst.lastDurationSec === 1234;

  st = recordExamResult(st, 'basic', {
    correct: 17,
    total: 20,
    scaledPoints: '11,9',
    durationSec: 980
  });
  const afterSecond = getExamStats(st, 'basic');
  const secondOk =
    afterSecond.attempts === 2 &&
    afterSecond.bestCorrect === 17 &&
    afterSecond.lastCorrect === 17 &&
    afterSecond.lastScaledPoints === '11,9' &&
    afterSecond.lastDurationSec === 980;

  st = recordExamResult(st, 'basic', {
    correct: 12,
    total: 20,
    scaledPoints: '8,4',
    durationSec: 1100
  });
  const afterThird = getExamStats(st, 'basic');
  const thirdOk =
    afterThird.attempts === 3 &&
    afterThird.bestCorrect === 17 &&
    afterThird.lastCorrect === 12 &&
    afterThird.lastScaledPoints === '8,4';

  const afterReset = resetProgress(st);
  const resetStats = getExamStats(afterReset, 'basic');
  const resetOk =
    Object.keys(afterReset.examStats || {}).length === 0 &&
    resetStats.attempts === 0 &&
    resetStats.bestCorrect === 0;

  check(
    'state.js examStats: getExamStats, recordExamResult (čuva best i last kroz 3 pokušaja) i resetProgress čisti examStats',
    emptyOk && firstOk && secondOk && thirdOk && resetOk,
    `empty=${emptyOk}, first=${firstOk}, second=${secondOk}, third=${thirdOk}, reset=${resetOk}`
  );
}

// ============================================================================
// 13. FAZA 2 STRES-TEST (MA.2.1): 1 800 ZADATAKA ZA brojevi-intermediate.js
// ============================================================================
section('13. Faza 2 stres-test (MA.2.1): 1 800 zadataka za brojevi-intermediate.js (18 arhetipova × 100)');

const brojeviIntSource = stripJsComments(readText('assets/js/tasks/brojevi-intermediate.js'));
check(
  'brojevi-intermediate.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(brojeviIntSource)
);

const expectedBrojeviIntArchetypes = [
  'BR-S1-1', 'BR-S1-2', 'BR-S1-3', 'BR-S1-4',
  'BR-S2-1', 'BR-S2-2', 'BR-S2-3', 'BR-S2-4',
  'BR-S3-1', 'BR-S3-2', 'BR-S3-3', 'BR-S3-4',
  'BR-S4-1', 'BR-S4-2', 'BR-S4-3',
  'BR-S5-1', 'BR-S5-2', 'BR-S5-3'
];
const actualBrojeviIntArchetypes = ALL_BROJEVI_INTERMEDIATE_GENERATORS.map((g) => g.archetype);
const brojeviIntMc4Count = ALL_BROJEVI_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'mc4').length;
const brojeviIntNumCount = ALL_BROJEVI_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'num').length;

check(
  'BROJEVI_INTERMEDIATE_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (BR-S1-1..BR-S5-3: 12 mc4 + 6 num)',
  READY_BROJEVI_INT_TOPIC_IDS.every((id) => Array.isArray(BROJEVI_INTERMEDIATE_GENERATORS[id])) &&
    ALL_BROJEVI_INTERMEDIATE_GENERATORS.length === 18 &&
    brojeviIntMc4Count === 12 &&
    brojeviIntNumCount === 6 &&
    expectedBrojeviIntArchetypes.every((a) => actualBrojeviIntArchetypes.includes(a)),
  `ukupno=${ALL_BROJEVI_INTERMEDIATE_GENERATORS.length}, mc4=${brojeviIntMc4Count}, num=${brojeviIntNumCount}`
);

const brojeviIntTasks = [];
for (const gen of ALL_BROJEVI_INTERMEDIATE_GENERATORS) {
  for (let i = 0; i < 100; i += 1) {
    brojeviIntTasks.push(gen.generate());
  }
}

check(
  `Stres-test generisao tačno ${brojeviIntTasks.length} zadataka za brojevi-intermediate.js (ukupno ${9000 + brojeviIntTasks.length} zadataka kroz svih 6 aktivnih modula)`,
  brojeviIntTasks.length === 1800
);

{
  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleS1Violations = [];
  const oracleS2Violations = [];
  const oracleS3Violations = [];
  const oracleS4Violations = [];
  const oracleS5Violations = [];
  const cyrillicViolations = [];
  const seenNumUnits = new Set();

  const EMOJI_RX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

  for (const task of brojeviIntTasks) {
    const pieces = [
      task.prompt,
      task.hint,
      task.answer?.display,
      ...(task.steps || []),
      ...((task.options || []).flatMap((o) => [o.label, o.mistakeNote || '']))
    ].filter((s) => typeof s === 'string' && s.length > 0);

    for (const piece of pieces) {
      if (/\bNaN\b|\bundefined\b|\bInfinity\b|−0(?![,\d])/.test(piece)) {
        hygieneViolations.push(`${task.id}: neispravna vrednost u "${piece}"`);
      }
      if (/\d\.\d/.test(piece)) {
        hygieneViolations.push(`${task.id}: decimalna tačka umesto zareza u "${piece}"`);
      }
      if (/\s%/.test(piece)) {
        hygieneViolations.push(`${task.id}: razmak ispred % u "${piece}"`);
      }
      if (EMOJI_RX.test(piece)) {
        hygieneViolations.push(`${task.id}: pronađen emodži u "${piece}"`);
      }
      const cyrl = t(piece, 'cyrl');
      if (cyrl.includes('[[') || cyrl.includes(']]')) {
        cyrillicViolations.push(`${task.id}: zaostali [[ ]] u "${cyrl}"`);
      }
      if (/\b\d+\s*(?:цм|км|кг|м²|м³)\b/i.test(cyrl)) {
        cyrillicViolations.push(`${task.id}: preslovljena SI jedinica u "${cyrl}"`);
      }
    }

    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        if (labels.size !== 4) {
          mc4Violations.push(`${task.id}: duplirane opcije ${JSON.stringify(task.options.map((o) => o.label))}`);
        }
        const okRes = checkTaskAnswer(task, task.correctOptionId);
        if (!okRes.isCorrect || okRes.invalidFormat) {
          mc4Violations.push(`${task.id}: tačna opcija nije priznata`);
        }
        for (const opt of task.options) {
          if (opt.id === task.correctOptionId) continue;
          const badRes = checkTaskAnswer(task, opt.id);
          if (badRes.isCorrect || !badRes.feedback || badRes.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: netačna opcija ${opt.id} loš feedback`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: inputPlaceholder=${JSON.stringify(task.inputPlaceholder)}`);
      }
      if (task.answer?.unit) seenNumUnits.add(task.answer.unit);

      const okRes = checkTaskAnswer(task, task.answer.display);
      if (!okRes.isCorrect || okRes.invalidFormat) {
        numViolations.push(`${task.id}: answer.display=${JSON.stringify(task.answer.display)} odbijen`);
      }

      // Ako je racionalan objekat {num, den} sa den > 1, proveri da se prihvata i razlomak
      if (
        task.answer?.numericValue &&
        typeof task.answer.numericValue === 'object' &&
        task.answer.numericValue.den > 1
      ) {
        const fracInput = `${task.answer.numericValue.num}/${task.answer.numericValue.den}`;
        const fracRes = checkTaskAnswer(task, fracInput);
        if (!fracRes.isCorrect) {
          numViolations.push(`${task.id}: ekvivalentan razlomak ${fracInput} nije prihvaćen`);
        }
      }

      if (task.answer?.unit) {
        const withUnit = checkTaskAnswer(task, `${task.answer.display} ${task.answer.unit}`);
        if (!withUnit.isCorrect) {
          numViolations.push(`${task.id}: unos sa jedinicom ${task.answer.unit} odbijen`);
        }
        const bareUnit = checkTaskAnswer(task, task.answer.unit);
        if (bareUnit.isCorrect || !bareUnit.invalidFormat) {
          numViolations.push(`${task.id}: sama jedinica ${task.answer.unit} nije invalidFormat`);
        }
      }

      for (const bad of ['', '-', 'abc']) {
        const bRes = checkTaskAnswer(task, bad);
        if (bRes.isCorrect || !bRes.invalidFormat) {
          numViolations.push(`${task.id}: bad=${JSON.stringify(bad)} nije invalidFormat`);
        }
      }

      const wrongVal =
        typeof task.answer.numericValue === 'number'
          ? String(task.answer.numericValue + 13)
          : String(Math.round(task.answer.numericValue.num / task.answer.numericValue.den) + 13);
      const wRes = checkTaskAnswer(task, wrongVal);
      if (wRes.isCorrect || wRes.invalidFormat) {
        numViolations.push(`${task.id}: pogrešan broj ${wrongVal} dao isCorrect=${wRes.isCorrect}, invalidFormat=${wRes.invalidFormat}`);
      }
    }

    // Nezavisni matematički orakli
    const m = task.meta || {};
    if (task.archetype === 'BR-S1-1') {
      const expected =
        m.variant === 'parenSquareFirst'
          ? m.a * m.a - m.k * (m.b - m.c)
          : -(m.a * m.a) + m.b * m.b * (m.c - m.d);
      if (task.answer.numericValue !== expected) {
        oracleS1Violations.push(`${task.id}: dobijeno ${task.answer.numericValue}, očekivano ${expected}`);
      }
    } else if (task.archetype === 'BR-S1-3') {
      const expected10 = m.op2 === '+' ? m.q10 + m.g10 : m.q10 - m.g10;
      if (m.x100 - m.y100 !== m.q10 * m.d10 || m.ans10 !== expected10) {
        oracleS1Violations.push(`${task.id}: decimalni orakl pao`);
      }
    } else if (task.archetype === 'BR-S1-4') {
      const pow1 = m.n % 2 === 0 ? 1 : -1;
      const cube = m.baseCube ** 3;
      const expected =
        m.variant === 'formA' ? pow1 + cube - m.a * m.a : 16 - pow1 * m.a * m.a + cube;
      if (task.answer.numericValue !== expected) {
        oracleS1Violations.push(`${task.id}: stepeni orakl dobio ${task.answer.numericValue}, očekivano ${expected}`);
      }
    } else if (task.archetype === 'BR-S2-4') {
      const part1 = (m.v100 * m.fracSpec.p) / m.fracSpec.q;
      if (!Number.isInteger(part1) || m.rem100 <= 0 || m.v100 - part1 - m.u2_100 !== m.rem100) {
        oracleS2Violations.push(`${task.id}: BR-S2-4 neispravna ostatak-računica`);
      }
    } else if (task.archetype === 'BR-S3-1') {
      if (m.variant === 'sumUnderRoot') {
        const inner = m.ic.op === '+' ? m.ic.a + m.ic.b : m.ic.a - m.ic.b;
        const expected = Math.round(Math.sqrt(inner)) + m.k * Math.round(Math.sqrt(m.c)) - Math.round(Math.sqrt(m.d));
        if (m.ic.root * m.ic.root !== inner || task.answer.numericValue !== expected) {
          oracleS3Violations.push(`${task.id}: BR-S3-1 sumUnderRoot orakl pao`);
        }
      } else {
        const expected10 = m.op === '+' ? m.k * m.r1 + m.r2 : m.k * m.r1 - m.r2;
        if (m.ans10 !== expected10) {
          oracleS3Violations.push(`${task.id}: BR-S3-1 decimalRoots orakl pao`);
        }
      }
    } else if (task.archetype === 'BR-S3-2') {
      const lowSq = m.k * m.k;
      const highSq = (m.k + 1) * (m.k + 1);
      const boundsOk =
        m.n > lowSq &&
        m.n < highSq &&
        (m.isNeg ? m.left === -(m.k + 1) && m.right === -m.k : m.left === m.k && m.right === m.k + 1);
      if (!boundsOk) {
        oracleS3Violations.push(`${task.id}: BR-S3-2 granice korena neispravne`);
      }
    } else if (task.archetype === 'BR-S3-3') {
      const pv = task.visual?.pointValue;
      const mid = m.k + 0.5;
      const visualOk =
        task.visual?.type === 'number-line' &&
        Math.abs(pv - Math.sqrt(m.nCorrect)) < 1e-12 &&
        pv > task.visual.min &&
        pv < task.visual.max &&
        Math.abs(pv - mid) >= 0.14 &&
        (m.isLowerHalf ? pv < mid : pv > mid);
      if (!visualOk) {
        oracleS3Violations.push(`${task.id}: BR-S3-3 brojevna prava/odvajanje od polovine neispravno (pv=${pv}, mid=${mid})`);
      }
    } else if (task.archetype === 'BR-S3-4') {
      if (m.variant === 'mixedRoot') {
        if (m.mc.whole * m.mc.den + m.mc.rem !== m.mc.p * m.mc.p || m.mc.q * m.mc.q !== m.mc.den) {
          oracleS3Violations.push(`${task.id}: BR-S3-4 mešoviti koren orakl pao`);
        }
      } else if (m.variant === 'decimalRoot') {
        if (m.r * m.r !== m.sq100) {
          oracleS3Violations.push(`${task.id}: BR-S3-4 decimalni koren orakl pao`);
        }
      }
    } else if (task.archetype === 'BR-S4-1') {
      if (m.variant === 'integerProp' && m.a * m.d !== m.b * m.c) {
        oracleS4Violations.push(`${task.id}: proporcija ${m.a}:${m.b}=${m.c}:${m.d} ne važi`);
      }
    } else if (task.archetype === 'BR-S4-2') {
      if (!m.isThreeParts) {
        const expected =
          m.askType === 'larger' ? m.q * m.k : m.askType === 'smaller' ? m.p * m.k : (m.q - m.p) * m.k;
        if ((m.p + m.q) * m.k !== m.total || m.ans !== expected) {
          oracleS4Violations.push(`${task.id}: BR-S4-2 (2 dela) orakl pao`);
        }
      } else {
        const expected =
          m.askWhich === 'largest' ? m.r * m.k : m.askWhich === 'middle' ? m.q * m.k : m.p * m.k;
        if ((m.p + m.q + m.r) * m.k !== m.total || m.ans !== expected) {
          oracleS4Violations.push(`${task.id}: BR-S4-2 (3 dela) orakl pao`);
        }
      }
    } else if (task.archetype === 'BR-S4-3') {
      if (m.isInverse) {
        if (m.a1 * m.b1 !== m.a2 * m.b2) {
          oracleS4Violations.push(`${task.id}: obrnuta proporcionalnost ${m.a1}*${m.b1} !== ${m.a2}*${m.b2}`);
        }
      } else {
        if (m.b1 * m.a2 !== m.b2 * m.a1) {
          oracleS4Violations.push(`${task.id}: direktna proporcionalnost ${m.b1}*${m.a2} !== ${m.b2}*${m.a1}`);
        }
      }
    } else if (task.archetype === 'BR-S5-1') {
      const expected = m.isDiscount
        ? m.oldPrice - (m.oldPrice * m.p) / 100
        : m.oldPrice + (m.oldPrice * m.p) / 100;
      if (!Number.isInteger(expected) || task.answer.numericValue !== expected) {
        oracleS5Violations.push(`${task.id}: BR-S5-1 nova cena orakl pao`);
      }
    } else if (task.archetype === 'BR-S5-2') {
      if (m.variant === 'oldPriceAfterChange') {
        const factor = m.isDiscount ? 100 - m.p : 100 + m.p;
        if ((m.oldPrice * factor) / 100 !== m.newPrice || task.answer.numericValue !== m.oldPrice) {
          oracleS5Violations.push(`${task.id}: BR-S5-2 stara cena orakl pao`);
        }
      } else {
        if ((m.whole * m.p) / 100 !== m.part || task.answer.numericValue !== m.whole) {
          oracleS5Violations.push(`${task.id}: BR-S5-2 celina orakl pao`);
        }
      }
    } else if (task.archetype === 'BR-S5-3') {
      if (m.variant === 'percentChange') {
        const expectedDiff = (m.c1 * m.p) / 100;
        const expectedC2 = m.isIncrease ? m.c1 + expectedDiff : m.c1 - expectedDiff;
        if (expectedC2 !== m.c2 || task.answer.numericValue !== m.p) {
          oracleS5Violations.push(`${task.id}: BR-S5-3 promena % orakl pao`);
        }
      } else {
        if ((m.total * m.p) / 100 !== m.part || task.answer.numericValue !== m.p) {
          oracleS5Violations.push(`${task.id}: BR-S5-3 udeo % orakl pao`);
        }
      }
    }
  }

  check(
    'Higijena svih 1 800 brojevi-intermediate zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred %, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u brojevi-intermediate (1 200 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    `Svi NUM zadaci u brojevi-intermediate (600 primeraka, viđene jedinice: ${[...seenNumUnits].sort().join(', ')}): prihvataju čist broj, ekvivalentne razlomke i jedinice, odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu`,
    numViolations.length === 0 && seenNumUnits.has('dinara') && seenNumUnits.has('l') && seenNumUnits.has('m') && seenNumUnits.has('kg'),
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni matematički orakl MA.2.1 (BR-S1..BR-S5, 1 800/1 800): tačni stepeni i zagrade, mešoviti izrazi, koreni i odvajanje na brojevnoj pravoj (>= 0,14 od polovine), proporcije, razmere i obrnuti procentni račun',
    oracleS1Violations.length === 0 &&
      oracleS2Violations.length === 0 &&
      oracleS3Violations.length === 0 &&
      oracleS4Violations.length === 0 &&
      oracleS5Violations.length === 0,
    [...oracleS1Violations, ...oracleS2Violations, ...oracleS3Violations, ...oracleS4Violations, ...oracleS5Violations]
      .slice(0, 8)
      .join('; ')
  );

  const ma21DeclensionViolations = [];
  for (const task of brojeviIntTasks) {
    if (task.archetype !== 'BR-S4-2' && task.archetype !== 'BR-S5-2') continue;
    const combined = [
      task.prompt,
      ...(task.steps || []),
      ...((task.options || []).map((o) => o.label))
    ]
      .filter((s) => typeof s === 'string')
      .map((s) => s.replace(/\[\[|\]\]/g, ''))
      .join(' | ');
    if (/\b(?:[1-4])\s+delova\b/i.test(combined)) {
      ma21DeclensionViolations.push(`${task.id}: pogrešan padež "delova" u "${combined}"`);
    }
    if (/\b(?:\d*[234])\s+knjiga\b/i.test(combined) && !/\b1[234]\s+knjiga\b/i.test(combined)) {
      ma21DeclensionViolations.push(`${task.id}: pogrešan padež "knjiga" u "${combined}"`);
    }
    if (/\b(?:\d*[^1]|^)1\s+učenika\b/i.test(combined)) {
      ma21DeclensionViolations.push(`${task.id}: pogrešan padež "1 učenika" u "${combined}"`);
    }
  }

  check(
    'Padeži u MA.2.1 (BR-S4-2 i BR-S5-2): nula grešaka tipa "4 delova", "72 knjiga", "51 učenika"',
    ma21DeclensionViolations.length === 0,
    ma21DeclensionViolations.slice(0, 8).join('; ')
  );

  check(
    'Ćirilična transliteracija svih 1 800 brojevi-intermediate zadataka: 0 zaostalih [[ ]] i 0 preslovljenih SI jedinica',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 14. FAZA 2 STRES-TEST (MA.2.2): 1 800 ZADATAKA ZA algebra-intermediate.js
// ============================================================================
section('14. Faza 2 stres-test (MA.2.2): 1 800 zadataka za algebra-intermediate.js (18 arhetipova × 100)');

const algebraIntSource = stripJsComments(readText('assets/js/tasks/algebra-intermediate.js'));
check(
  'algebra-intermediate.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(algebraIntSource)
);

const expectedAlgebraIntArchetypes = [
  'AF-S1-1', 'AF-S1-2', 'AF-S1-3', 'AF-S1-4',
  'AF-S2-1', 'AF-S2-2', 'AF-S2-3',
  'AF-S3-1', 'AF-S3-2', 'AF-S3-3', 'AF-S3-4',
  'AF-S4-1', 'AF-S4-2', 'AF-S4-3',
  'AF-S5-1', 'AF-S5-2', 'AF-S5-3', 'AF-S5-4'
];
const actualAlgebraIntArchetypes = ALL_ALGEBRA_INTERMEDIATE_GENERATORS.map((g) => g.archetype);
const algebraIntMc4Count = ALL_ALGEBRA_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'mc4').length;
const algebraIntNumCount = ALL_ALGEBRA_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'num').length;

check(
  'ALGEBRA_INTERMEDIATE_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (AF-S1-1..AF-S5-4: 12 mc4 + 6 num)',
  READY_ALGEBRA_INT_TOPIC_IDS.every((id) => Array.isArray(ALGEBRA_INTERMEDIATE_GENERATORS[id])) &&
    ALL_ALGEBRA_INTERMEDIATE_GENERATORS.length === 18 &&
    algebraIntMc4Count === 12 &&
    algebraIntNumCount === 6 &&
    expectedAlgebraIntArchetypes.every((a) => actualAlgebraIntArchetypes.includes(a)),
  `ukupno=${ALL_ALGEBRA_INTERMEDIATE_GENERATORS.length}, mc4=${algebraIntMc4Count}, num=${algebraIntNumCount}`
);

const algebraIntTasks = [];
for (const gen of ALL_ALGEBRA_INTERMEDIATE_GENERATORS) {
  for (let i = 0; i < 100; i += 1) {
    algebraIntTasks.push(gen.generate());
  }
}

check(
  `Stres-test generisao tačno ${algebraIntTasks.length} zadataka za algebra-intermediate.js (ukupno ${10800 + algebraIntTasks.length} zadataka kroz svih 7 aktivnih modula)`,
  algebraIntTasks.length === 1800
);

{
  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const EMOJI_RX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

  for (const task of algebraIntTasks) {
    const pieces = [
      task.prompt,
      task.hint,
      task.answer?.display,
      ...(task.steps || []),
      ...((task.options || []).flatMap((o) => [o.label, o.mistakeNote || '']))
    ].filter((s) => typeof s === 'string' && s.length > 0);

    for (const piece of pieces) {
      if (/\bNaN\b|\bundefined\b|\bInfinity\b|−0(?![,\d])/.test(piece)) {
        hygieneViolations.push(`${task.id}: neispravna vrednost u "${piece}"`);
      }
      if (/\d\.\d/.test(piece)) {
        hygieneViolations.push(`${task.id}: decimalna tačka umesto zareza u "${piece}"`);
      }
      if (/\+\s*−|−\s*\+/.test(piece)) {
        hygieneViolations.push(`${task.id}: dupli znak u "${piece}"`);
      }
      if (EMOJI_RX.test(piece)) {
        hygieneViolations.push(`${task.id}: pronađen emodži u "${piece}"`);
      }
      const cyrl = t(piece, 'cyrl');
      if (cyrl.includes('[[') || cyrl.includes(']]')) {
        cyrillicViolations.push(`${task.id}: zaostali [[ ]] u "${cyrl}"`);
      }
      if (/\b\d+\s*цм\b/i.test(cyrl)) {
        cyrillicViolations.push(`${task.id}: preslovljena SI jedinica u "${cyrl}"`);
      }
    }

    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        if (labels.size !== 4) {
          mc4Violations.push(`${task.id}: duplirane opcije`);
        }
        const okRes = checkTaskAnswer(task, task.correctOptionId);
        if (!okRes.isCorrect || okRes.invalidFormat) {
          mc4Violations.push(`${task.id}: tačna opcija nije priznata`);
        }
        for (const opt of task.options) {
          if (opt.id === task.correctOptionId) continue;
          const badRes = checkTaskAnswer(task, opt.id);
          if (badRes.isCorrect || !badRes.feedback || badRes.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: loš feedback za opciju ${opt.id}`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: inputPlaceholder=${JSON.stringify(task.inputPlaceholder)}`);
      }
      const okRes = checkTaskAnswer(task, task.answer.display);
      if (!okRes.isCorrect || okRes.invalidFormat) {
        numViolations.push(`${task.id}: answer.display=${JSON.stringify(task.answer.display)} odbijen`);
      }
      if (
        task.answer?.numericValue &&
        typeof task.answer.numericValue === 'object' &&
        task.answer.numericValue.den > 1
      ) {
        const fracInput = `${task.answer.numericValue.num}/${task.answer.numericValue.den}`;
        const fracRes = checkTaskAnswer(task, fracInput);
        if (!fracRes.isCorrect) {
          numViolations.push(`${task.id}: ekvivalentan razlomak ${fracInput} odbijen`);
        }
      }
      for (const bad of ['', '-', 'abc']) {
        const bRes = checkTaskAnswer(task, bad);
        if (bRes.isCorrect || !bRes.invalidFormat) {
          numViolations.push(`${task.id}: bad=${JSON.stringify(bad)} nije invalidFormat`);
        }
      }
      const wrongVal =
        typeof task.answer.numericValue === 'number'
          ? String(task.answer.numericValue + 17)
          : String(Math.round(task.answer.numericValue.num / task.answer.numericValue.den) + 17);
      const wRes = checkTaskAnswer(task, wrongVal);
      if (wRes.isCorrect || wRes.invalidFormat) {
        numViolations.push(`${task.id}: pogrešan broj ${wrongVal} loše ocenjen`);
      }
    }

    // Nezavisni matematički orakli za svih 18 arhetipova MA.2.2
    const m = task.meta || {};
    if (task.archetype === 'AF-S1-1') {
      if (m.c2 !== m.a * m.a || m.c1 !== 2 * m.a * m.sign * m.b || m.c0 !== m.b * m.b) {
        oracleViolations.push(`${task.id}: kvadrat binoma orakl pao`);
      }
    } else if (task.archetype === 'AF-S1-4') {
      const exp = m.variant === 'numericDiffSq' ? m.a * m.a - m.b * m.b : 4 * m.a * m.xVal;
      if (task.answer.numericValue !== exp) {
        oracleViolations.push(`${task.id}: AF-S1-4 orakl dobio ${task.answer.numericValue}, očekivano ${exp}`);
      }
    } else if (task.archetype === 'AF-S2-1') {
      if (intGcd(m.u, m.v) !== 1 || m.A !== m.c * m.u || m.B !== m.c * m.v) {
        oracleViolations.push(`${task.id}: AF-S2-1 nepotpuno rastavljanje`);
      }
    } else if (task.archetype === 'AF-S3-1') {
      if (m.a * (m.xSol + m.b) - m.c * (m.xSol + m.d) !== m.rhs) {
        oracleViolations.push(`${task.id}: AF-S3-1 jednačina sa zagradama ne važi`);
      }
    } else if (task.archetype === 'AF-S3-2') {
      const lhsNum =
        m.op === '+'
          ? m.m1 * (m.xSol + m.p) + m.m2 * (m.xSol + m.q)
          : m.m1 * (m.xSol + m.p) - m.m2 * (m.xSol + m.q);
      if (lhsNum !== m.rhs * m.L) {
        oracleViolations.push(`${task.id}: AF-S3-2 jednačina sa razlomcima ne važi`);
      }
    } else if (task.archetype === 'AF-S3-3') {
      if (m.a - m.b * (m.x0 + m.c) !== m.rhs) {
        oracleViolations.push(`${task.id}: AF-S3-3 granica nejednačine ne važi`);
      }
      if (m.askIntExtreme) {
        const expInt =
          m.solvedOp === '<' ? m.x0 - 1 : m.solvedOp === '≤' ? m.x0 : m.solvedOp === '>' ? m.x0 + 1 : m.x0;
        if (task.answer.numericValue !== expInt) {
          oracleViolations.push(`${task.id}: AF-S3-3 ekstremno celobrojno rešenje pogrešno`);
        }
      }
    } else if (task.archetype === 'AF-S3-4') {
      const vis = task.visual;
      if (
        !vis ||
        vis.type !== 'inequality-line' ||
        !(vis.min < vis.boundary && vis.boundary < vis.max) ||
        (vis.direction !== 'left' && vis.direction !== 'right')
      ) {
        oracleViolations.push(`${task.id}: AF-S3-4 neispravan inequality-line vizual`);
      }
    } else if (task.archetype === 'AF-S4-1' || task.archetype === 'AF-S4-2') {
      const eq1Ok =
        m.method === 'opposite'
          ? m.a1 * m.x0 + m.b1 * m.y0 === m.c1
          : m.y0 === m.k * m.x0 + m.m;
      const eq2Ok = m.a2 * m.x0 + m.b2 * m.y0 === m.c2;
      if (!eq1Ok || !eq2Ok) {
        oracleViolations.push(`${task.id}: sistem jednačina ne zadovoljava (${m.x0}, ${m.y0})`);
      }
      if (task.archetype === 'AF-S4-2') {
        const exp =
          m.exprType === 'sum' ? m.x0 + m.y0 : m.exprType === 'diff' ? m.x0 - m.y0 : 2 * m.x0 + m.y0;
        if (task.answer.numericValue !== exp) {
          oracleViolations.push(`${task.id}: AF-S4-2 vrednost izraza pogrešna`);
        }
      }
    } else if (task.archetype === 'AF-S4-3') {
      if (m.variant === 'twoNumbers' && (m.large + m.small !== m.sum || m.large - m.small !== m.diff)) {
        oracleViolations.push(`${task.id}: AF-S4-3 twoNumbers orakl pao`);
      } else if (m.variant === 'rectangle' && (2 * (m.a + m.b) !== m.O || m.a - m.b !== m.d)) {
        oracleViolations.push(`${task.id}: AF-S4-3 rectangle orakl pao`);
      }
    } else if (task.archetype === 'AF-S5-1') {
      if (m.k * m.x0Doubled + 2 * m.n !== 0) {
        oracleViolations.push(`${task.id}: AF-S5-1 nula funkcije ne zadovoljava kx+n=0`);
      }
    } else if (task.archetype === 'AF-S5-2') {
      if (m.variant === 'pointOnGraph' && m.k * m.xPt + m.n !== m.yPt) {
        oracleViolations.push(`${task.id}: AF-S5-2 tačka nije na grafiku`);
      }
    } else if (task.archetype === 'AF-S5-3' || task.archetype === 'AF-S5-4') {
      const vis = task.visual;
      const clippedOk =
        vis &&
        vis.type === 'coordinate-plane' &&
        vis.line &&
        vis.line.x1 >= vis.minX - 1e-6 &&
        vis.line.x1 <= vis.maxX + 1e-6 &&
        vis.line.y1 >= vis.minY - 1e-6 &&
        vis.line.y1 <= vis.maxY + 1e-6 &&
        vis.line.x2 >= vis.minX - 1e-6 &&
        vis.line.x2 <= vis.maxX + 1e-6 &&
        vis.line.y2 >= vis.minY - 1e-6 &&
        vis.line.y2 <= vis.maxY + 1e-6 &&
        Array.isArray(vis.linePoints) &&
        vis.linePoints.length >= 2;
      const interceptOk = m.kNum * m.xInt + m.n * m.kDen === 0;
      const areaOk =
        task.archetype !== 'AF-S5-4' ||
        m.variant !== 'triangleArea' ||
        m.areaDoubled === Math.abs(m.xInt) * Math.abs(m.n);
      if (!clippedOk || !interceptOk || !areaOk) {
        oracleViolations.push(`${task.id}: grafik/presek/površina orakl pao`);
      }
    }
  }

  check(
    'Higijena svih 1 800 algebra-intermediate zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 duplih znakova (+ −), 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u algebra-intermediate (1 200 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    'Svi NUM zadaci u algebra-intermediate (600 primeraka): prihvataju tačan odgovor i ekvivalentne razlomke, odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc"',
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni matematički orakl MA.2.2 (AF-S1..AF-S5, 1 800/1 800): formule polinoma, potpuno rastavljanje, jednačine/nejednačine, sistemi, inequality-line i coordinate-plane grafici',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    'Ćirilična transliteracija svih 1 800 algebra-intermediate zadataka: 0 zaostalih [[ ]] i 0 preslovljenih SI jedinica',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 15. FAZA 2 STRES-TEST (MA.2.3): 1 800 ZADATAKA ZA geometrija-intermediate.js
// ============================================================================
section('15. Faza 2 stres-test (MA.2.3): 1 800 zadataka za geometrija-intermediate.js (18 arhetipova × 100)');

const geoIntSource = stripJsComments(readText('assets/js/tasks/geometrija-intermediate.js'));
check(
  'geometrija-intermediate.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(geoIntSource)
);

const expectedGeoIntArchetypes = [
  'GEO-S1-1', 'GEO-S1-2', 'GEO-S1-3', 'GEO-S1-4',
  'GEO-S2-1', 'GEO-S2-2', 'GEO-S2-3', 'GEO-S2-4',
  'GEO-S3-1', 'GEO-S3-2', 'GEO-S3-3',
  'GEO-S4-1', 'GEO-S4-2', 'GEO-S4-3',
  'GEO-S5-1', 'GEO-S5-2', 'GEO-S5-3', 'GEO-S5-4'
];
const actualGeoIntArchetypes = ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS.map((g) => g.archetype);
const geoIntMc4Count = ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'mc4').length;
const geoIntNumCount = ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'num').length;

check(
  'GEOMETRIJA_INTERMEDIATE_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (GEO-S1-1..GEO-S5-4: 11 mc4 + 7 num)',
  READY_GEOMETRIJA_INT_TOPIC_IDS.every((id) => Array.isArray(GEOMETRIJA_INTERMEDIATE_GENERATORS[id])) &&
    ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS.length === 18 &&
    geoIntMc4Count === 11 &&
    geoIntNumCount === 7 &&
    expectedGeoIntArchetypes.every((a) => actualGeoIntArchetypes.includes(a)),
  `ukupno=${ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS.length}, mc4=${geoIntMc4Count}, num=${geoIntNumCount}`
);

const geoIntTasks = [];
for (const gen of ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS) {
  for (let i = 0; i < 100; i += 1) {
    geoIntTasks.push(gen.generate());
  }
}

check(
  `Stres-test generisao tačno ${geoIntTasks.length} zadataka za geometrija-intermediate.js (ukupno ${12600 + geoIntTasks.length} zadataka kroz svih 8 aktivnih modula)`,
  geoIntTasks.length === 1800
);

{
  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const svgViolations = [];
  const seenNewGeoTypes = new Set();
  const EMOJI_RX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

  const inspectGeoMock = (node, ctx) => {
    if (!node || typeof node !== 'object') return;
    const attrs = node.attributes || node._attrs || node.attrs;
    if (attrs instanceof Map) {
      for (const [k, v] of attrs.entries()) {
        if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(String(v))) {
          svgViolations.push(`${ctx}: attr ${k}=${v}`);
        }
      }
    } else if (attrs && typeof attrs === 'object') {
      for (const [k, v] of Object.entries(attrs)) {
        if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(String(v))) {
          svgViolations.push(`${ctx}: attr ${k}=${v}`);
        }
      }
    }
    if (typeof node.textContent === 'string' && /\bNaN\b|\bundefined\b|\bInfinity\b/.test(node.textContent)) {
      svgViolations.push(`${ctx}: text=${node.textContent}`);
    }
    for (const ch of node.children || node.childNodes || []) {
      if (svgViolations.length >= 10) return;
      inspectGeoMock(ch, ctx);
    }
  };

  for (let tIdx = 0; tIdx < geoIntTasks.length; tIdx += 1) {
    const task = geoIntTasks[tIdx];
    const pieces = [
      task.prompt,
      task.hint,
      task.answer?.display,
      ...(task.steps || []),
      ...((task.options || []).flatMap((o) => [o.label, o.mistakeNote || '']))
    ].filter((s) => typeof s === 'string' && s.length > 0);

    for (const piece of pieces) {
      if (/\bNaN\b|\bundefined\b|\bInfinity\b|−0(?![,\d])/.test(piece)) {
        hygieneViolations.push(`${task.id}: loša vrednost u "${piece}"`);
      }
      if (/\d\.\d/.test(piece)) {
        hygieneViolations.push(`${task.id}: decimalna tačka u "${piece}"`);
      }
      if (/\s°/.test(piece)) {
        hygieneViolations.push(`${task.id}: razmak ispred ° u "${piece}"`);
      }
      if (EMOJI_RX.test(piece)) {
        hygieneViolations.push(`${task.id}: emodži u "${piece}"`);
      }
      const cyrl = t(piece, 'cyrl');
      if (cyrl.includes('[[') || cyrl.includes(']]')) {
        cyrillicViolations.push(`${task.id}: zaostali [[ ]] u "${cyrl}"`);
      }
      if (/\b\d+\s*(?:цм|м²)\b/i.test(cyrl)) {
        cyrillicViolations.push(`${task.id}: preslovljena SI jedinica u "${cyrl}"`);
      }
    }

    if (task.kind === 'mc4') {
      const labels = new Set((task.options || []).map((o) => o.label));
      if (!Array.isArray(task.options) || task.options.length !== 4 || labels.size !== 4) {
        mc4Violations.push(`${task.id}: nema 4 jedinstvene opcije`);
      } else {
        const okRes = checkTaskAnswer(task, task.correctOptionId);
        if (!okRes.isCorrect || okRes.invalidFormat) {
          mc4Violations.push(`${task.id}: tačna opcija odbijena`);
        }
        for (const opt of task.options) {
          if (opt.id === task.correctOptionId) continue;
          const badRes = checkTaskAnswer(task, opt.id);
          if (badRes.isCorrect || !badRes.feedback || badRes.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: loš feedback za opciju ${opt.id}`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: inputPlaceholder=${JSON.stringify(task.inputPlaceholder)}`);
      }
      const okRes = checkTaskAnswer(task, task.answer.display);
      if (!okRes.isCorrect || okRes.invalidFormat) {
        numViolations.push(`${task.id}: display=${JSON.stringify(task.answer.display)} odbijen`);
      }
      if (task.answer?.unit) {
        const withU = checkTaskAnswer(task, `${task.answer.numericValue} ${task.answer.unit}`);
        if (!withU.isCorrect) numViolations.push(`${task.id}: sa jedinicom odbijen`);
        const bareU = checkTaskAnswer(task, task.answer.unit);
        if (bareU.isCorrect || !bareU.invalidFormat) numViolations.push(`${task.id}: sama jedinica nije invalidFormat`);
      }
      for (const bad of ['', '-', 'abc']) {
        const bRes = checkTaskAnswer(task, bad);
        if (bRes.isCorrect || !bRes.invalidFormat) numViolations.push(`${task.id}: bad=${bad} nije invalidFormat`);
      }
      const wrongRes = checkTaskAnswer(task, String(task.answer.numericValue + 19));
      if (wrongRes.isCorrect || wrongRes.invalidFormat) numViolations.push(`${task.id}: pogrešan broj loše ocenjen`);
    }

    // Nezavisni geometrijski orakli
    const m = task.meta || {};
    if (task.archetype === 'GEO-S1-2') {
      if (m.variant === 'fromVertex' && 2 * m.alpha + m.gamma !== 180) oracleViolations.push(`${task.id}: uglovi`);
      if (m.variant === 'fromBase' && 2 * m.alpha + m.gamma !== 180) oracleViolations.push(`${task.id}: uglovi`);
      if (m.variant === 'fromExtVertex' && 2 * m.alpha !== m.extGamma) oracleViolations.push(`${task.id}: spoljašnji ugao`);
    } else if (task.archetype === 'GEO-S1-3') {
      if (m.variant === 'triangleInequality' && !(2 * m.p <= m.q && m.ans === 2 * m.q + m.p)) {
        oracleViolations.push(`${task.id}: nejednakost trougla`);
      }
      if (m.variant === 'perimeterRelation' && !(m.a + 2 * m.b === m.O && m.b === m.a + m.d)) {
        oracleViolations.push(`${task.id}: obim jednakokrakog`);
      }
    } else if (task.archetype === 'GEO-S2-1') {
      if (m.a * m.a + m.b * m.b !== m.c * m.c) oracleViolations.push(`${task.id}: Pitagora`);
    } else if (task.archetype === 'GEO-S2-2') {
      if (m.halfBase * m.halfBase + m.h * m.h !== m.leg * m.leg || m.base !== 2 * m.halfBase) {
        oracleViolations.push(`${task.id}: jednakokraki Pitagora`);
      }
    } else if (task.archetype === 'GEO-S2-3') {
      if (!m.isRhombus && m.a * m.a + m.b * m.b !== m.d * m.d) oracleViolations.push(`${task.id}: pravougaonik Pitagora`);
      if (m.isRhombus && (m.h1 * m.h1 + m.h2 * m.h2 !== m.side * m.side || m.d1 !== 2 * m.h1 || m.d2 !== 2 * m.h2)) {
        oracleViolations.push(`${task.id}: romb Pitagora`);
      }
    } else if (task.archetype === 'GEO-S3-1') {
      if ((m.n - 2) * 180 !== m.sum) oracleViolations.push(`${task.id}: zbir uglova mnogougla`);
    } else if (task.archetype === 'GEO-S3-2') {
      if ((m.n * (m.n - 3)) / 2 !== m.totalDiag) oracleViolations.push(`${task.id}: dijagonale`);
      const allS32Text = [task.prompt, ...(task.steps || [])].join(' ');
      if (/(?:^|[^\d])(?:2|3|4)\]\]\s+dijagonala\b/i.test(allS32Text)) {
        oracleViolations.push(`${task.id}: pogrešan padež za 2/3/4 dijagonale (${allS32Text})`);
      }
    } else if (task.archetype === 'GEO-S3-3') {
      if (m.n * m.ext !== 360 || m.intr + m.ext !== 180) oracleViolations.push(`${task.id}: pravilni mnogougao`);
    } else if (task.archetype === 'GEO-S4-1') {
      if (m.central !== 2 * m.periph) oracleViolations.push(`${task.id}: centralni/periferijski`);
    } else if (task.archetype === 'GEO-S4-2') {
      if (m.alpha + m.beta !== 90) oracleViolations.push(`${task.id}: polukrug 90°`);
    } else if (task.archetype === 'GEO-S4-3') {
      if (m.r * m.r + m.pt * m.pt !== m.op * m.op) oracleViolations.push(`${task.id}: tangenta Pitagora`);
    } else if (task.archetype === 'GEO-S5-1') {
      if (m.ab1 * m.ac2 !== m.ab2 * m.ac1) oracleViolations.push(`${task.id}: sličnost trouglova`);
    } else if (task.archetype === 'GEO-S5-2') {
      if (m.isArea && m.p1 * m.q * m.q !== m.p2 * m.p * m.p) oracleViolations.push(`${task.id}: odnos površina k²`);
      if (!m.isArea && m.o1 * m.q !== m.o2 * m.p) oracleViolations.push(`${task.id}: odnos obima k`);
    } else if (task.archetype === 'GEO-S5-3') {
      if (m.variant === 'sideSegments' && m.ad * m.ec !== m.db * m.ae) oracleViolations.push(`${task.id}: Tales odsečci`);
      if (m.variant === 'parallelBases' && m.ad * m.bc !== m.ab * m.de) oracleViolations.push(`${task.id}: Tales paralelne`);
    } else if (task.archetype === 'GEO-S5-4') {
      if (m.H * 10 * m.s1_10 !== m.h1_10 * m.s2_10) oracleViolations.push(`${task.id}: senka proporcija`);
    }

    // SVG DOM smoke-test za sva 4 nova geo-* tipa (prvih 10 instanci svakog arhetipa × Lat/Ћир × showSolution)
    if (task.visual && tIdx % 10 === 0) {
      seenNewGeoTypes.add(task.visual.type);
      const prevDoc = globalThis.document;
      globalThis.document = {
        createElementNS: (_ns, tag) => {
          const el = {
            tagName: tag,
            attrs: new Map(),
            children: [],
            textContent: '',
            setAttribute(k, v) { this.attrs.set(k, String(v)); },
            appendChild(c) { this.children.push(c); return c; }
          };
          return el;
        }
      };
      try {
        for (const scr of ['latn', 'cyrl']) {
          for (const showSol of [false, true]) {
            const svg = buildGeometryVisualSvg(task.visual, scr, showSol);
            if (!svg) svgViolations.push(`${task.id} (${task.visual.type}): vratio null`);
            else inspectGeoMock(svg, `${task.id}/${task.visual.type}/${scr}/sol=${showSol}`);
          }
        }
      } catch (err) {
        svgViolations.push(`${task.id} (${task.visual.type}): THROW ${err.message}`);
      } finally {
        globalThis.document = prevDoc;
      }
    }
  }

  check(
    'Higijena svih 1 800 geometrija-intermediate zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred °, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u geometrija-intermediate (1 100 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    'Svi NUM zadaci u geometrija-intermediate (700 primeraka): prihvataju čist broj i jedinice (°, cm), odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu',
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni geometrijski orakl MA.2.3 (GEO-S1..GEO-S5, 1 800/1 800): podudarnost, nejednakost trougla, Pitagora, mnogouglovi, kružnica/tangenta, odnos površina k² i Talesova teorema',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    'Ćirilična transliteracija svih 1 800 geometrija-intermediate zadataka: 0 zaostalih [[ ]] i 0 preslovljenih SI jedinica',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );

  check(
    `SVG DOM smoke-test (geometry-svg.js) za sva ${seenNewGeoTypes.size}/4 nova MA.2.3 tipa (geo-congruence, geo-pythagoras, geo-circle-angle, geo-thales; Lat+Ћир × showSolution): 0 izuzetaka, 0 NaN`,
    svgViolations.length === 0 && seenNewGeoTypes.size === 4,
    svgViolations.length ? svgViolations.slice(0, 8).join('; ') : `Viđeni tipovi: ${[...seenNewGeoTypes].join(', ')}`
  );
}

// ============================================================================
// 16. FAZA 2 STRES-TEST (MA.2.4): 1 800 ZADATAKA ZA merenje-intermediate.js
// ============================================================================
section('16. Faza 2 stres-test (MA.2.4): 1 800 zadataka za merenje-intermediate.js (18 arhetipova × 100)');

const merIntSource = stripJsComments(readText('assets/js/tasks/merenje-intermediate.js'));
check(
  'merenje-intermediate.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(merIntSource)
);

const expectedMerIntArchetypes = [
  'MER-S1-1', 'MER-S1-2', 'MER-S1-3', 'MER-S1-4',
  'MER-S2-1', 'MER-S2-2', 'MER-S2-3', 'MER-S2-4',
  'MER-S3-1', 'MER-S3-2', 'MER-S3-3', 'MER-S3-4',
  'MER-S4-1', 'MER-S4-2', 'MER-S4-3',
  'MER-S5-1', 'MER-S5-2', 'MER-S5-3'
];
const actualMerIntArchetypes = ALL_MERENJE_INTERMEDIATE_GENERATORS.map((g) => g.archetype);
const merIntMc4Count = ALL_MERENJE_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'mc4').length;
const merIntNumCount = ALL_MERENJE_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'num').length;
check(
  'MERENJE_INTERMEDIATE_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (MER-S1-1..MER-S5-3: 10 mc4 + 8 num)',
  Object.keys(MERENJE_INTERMEDIATE_GENERATORS).length === 5 &&
    ALL_MERENJE_INTERMEDIATE_GENERATORS.length === 18 &&
    merIntMc4Count === 10 &&
    merIntNumCount === 8 &&
    expectedMerIntArchetypes.every((a) => actualMerIntArchetypes.includes(a)),
  `count=${ALL_MERENJE_INTERMEDIATE_GENERATORS.length}, mc4=${merIntMc4Count}, num=${merIntNumCount}`
);

const merIntTasks = [];
for (const gen of ALL_MERENJE_INTERMEDIATE_GENERATORS) {
  for (let i = 0; i < 100; i += 1) {
    merIntTasks.push(gen.generate());
  }
}

check(
  `Stres-test generisao tačno ${merIntTasks.length} zadataka za merenje-intermediate.js (ukupno ${14400 + merIntTasks.length} zadataka kroz svih 9 aktivnih modula)`,
  merIntTasks.length === 1800
);

{
  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const svgViolations = [];
  const seenNewMeasTypes = new Set();

  const inspectMeasMock = (node, ctx) => {
    if (!node) return;
    if (node.attrs) {
      for (const [k, v] of node.attrs.entries()) {
        if (/NaN|undefined|Infinity/.test(v)) svgViolations.push(`${ctx}: attr ${k}="${v}"`);
      }
    }
    if (node.textContent && /NaN|undefined|Infinity|\[\[|\]\]/.test(node.textContent)) {
      svgViolations.push(`${ctx}: text "${node.textContent}"`);
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) inspectMeasMock(child, ctx);
    }
  };

  for (let tIdx = 0; tIdx < merIntTasks.length; tIdx += 1) {
    const task = merIntTasks[tIdx];
    const textFields = [
      task.prompt,
      task.hint,
      ...(task.steps || []),
      ...(task.options || []).flatMap((o) => [o.label, o.mistakeNote || ''])
    ].filter(Boolean);

    for (const txt of textFields) {
      if (/\b(?:NaN|undefined|Infinity)\b/.test(txt) || /(?:^|[^\d])−0(?:$|[^\d,])/.test(txt)) {
        hygieneViolations.push(`${task.id}: neispravan token u "${txt.slice(0, 60)}"`);
      }
      if (/\d\.\d/.test(txt)) {
        hygieneViolations.push(`${task.id}: decimalna tačka u "${txt.slice(0, 60)}"`);
      }
      if (/\d\s+°/.test(txt)) {
        hygieneViolations.push(`${task.id}: razmak ispred ° u "${txt.slice(0, 60)}"`);
      }
      if (/[\u{1F300}-\u{1FAFF}]/u.test(txt)) {
        hygieneViolations.push(`${task.id}: emodži u "${txt.slice(0, 60)}"`);
      }
      const cyr = t(txt, 'cyrl');
      if (/\[\[|\]\]/.test(cyr)) {
        cyrillicViolations.push(`${task.id}: zaostali [[ ]] u ćirilici`);
      }
      if (/\b(?:цм|цм²|цм³|дм|дм²|дм³|м²|м³)\b/i.test(cyr)) {
        cyrillicViolations.push(`${task.id}: preslovljena SI jedinica u "${cyr.slice(0, 70)}"`);
      }
    }

    if (task.kind === 'num' && task.inputPlaceholder !== 'Upiši broj...') {
      hygieneViolations.push(`${task.id}: placeholder="${task.inputPlaceholder}"`);
    }

    if (task.kind === 'mc4') {
      const opts = task.options || [];
      const uniq = new Set(opts.map((o) => o.label));
      if (opts.length !== 4 || uniq.size !== 4) {
        mc4Violations.push(`${task.id}: opcije=${opts.length}, uniq=${uniq.size}`);
      }
      const okRes = checkTaskAnswer(task, task.correctOptionId);
      if (!okRes.isCorrect) mc4Violations.push(`${task.id}: tačna opcija odbijena`);
      for (const opt of opts) {
        if (opt.id === task.correctOptionId) continue;
        const badRes = checkTaskAnswer(task, opt.id);
        if (badRes.isCorrect || !badRes.feedback || badRes.feedback.trim().length < 5) {
          mc4Violations.push(`${task.id}: netačna opcija ${opt.id} bez feedback-a`);
        }
      }
    } else if (task.kind === 'num') {
      const displayPlain = String(task.answer?.display ?? '').replace(/\s+/g, '');
      const unit = task.answer?.unit || '';
      const okPlain = checkTaskAnswer(task, displayPlain);
      if (!okPlain.isCorrect || okPlain.invalidFormat) {
        numViolations.push(`${task.id}: odbijen čist odgovor "${displayPlain}"`);
      }
      if (unit) {
        const okUnit = checkTaskAnswer(task, `${displayPlain} ${unit}`);
        if (!okUnit.isCorrect || okUnit.invalidFormat) {
          numViolations.push(`${task.id}: odbijen odgovor sa jedinicom "${displayPlain} ${unit}"`);
        }
        const onlyUnit = checkTaskAnswer(task, unit);
        if (onlyUnit.isCorrect || !onlyUnit.invalidFormat) {
          numViolations.push(`${task.id}: sama jedinica "${unit}" nije invalidFormat`);
        }
      }
      for (const inv of ['', '-', 'abc']) {
        const invRes = checkTaskAnswer(task, inv);
        if (invRes.isCorrect || !invRes.invalidFormat) {
          numViolations.push(`${task.id}: "${inv}" nije invalidFormat`);
        }
      }
      const wrongNum = String(Math.round(Number(task.answer.numericValue)) + 17);
      const wrongRes = checkTaskAnswer(task, wrongNum);
      if (wrongRes.isCorrect || wrongRes.invalidFormat) {
        numViolations.push(`${task.id}: pogrešan broj "${wrongNum}" loše ocenjen`);
      }
    }

    // Nezavisni matematički orakli za MA.2.4
    const m = task.meta || {};
    if (task.archetype === 'MER-S1-1') {
      if (m.variant === 'area' && m.a * m.ha !== m.area) oracleViolations.push(`${task.id}: paralelogram P`);
      if (m.variant === 'secondHeight' && m.a * m.ha !== m.b * m.hb) oracleViolations.push(`${task.id}: paralelogram hb`);
    } else if (task.archetype === 'MER-S1-2') {
      if (m.variant === 'rhombusPerim' && (4 * m.a !== m.O || m.a * m.h !== m.area)) oracleViolations.push(`${task.id}: romb O/P`);
      if (m.variant !== 'rhombusPerim' && m.d1 * m.d2 !== 2 * m.area) oracleViolations.push(`${task.id}: dijagonale P`);
    } else if (task.archetype === 'MER-S1-3') {
      if (m.variant === 'midlineArea' && m.m * m.h !== m.area) oracleViolations.push(`${task.id}: trapez m*h`);
      if (m.variant !== 'midlineArea' && (m.a + m.b) * m.h !== 2 * m.area) oracleViolations.push(`${task.id}: trapez P`);
    } else if (task.archetype === 'MER-S1-4') {
      if (m.proj * m.proj + m.h * m.h !== m.c * m.c || m.a !== m.b + 2 * m.proj || (m.a + m.b) * m.h !== 2 * m.area) {
        oracleViolations.push(`${task.id}: jednakokraki trapez Pitagora`);
      }
    } else if (task.archetype === 'MER-S2-1') {
      if (m.d !== 2 * m.r || m.correctCoeff !== (m.askArea ? m.r * m.r : 2 * m.r)) {
        oracleViolations.push(`${task.id}: krug O/P`);
      }
    } else if (task.archetype === 'MER-S2-2') {
      const expected100 = m.askArea ? m.r * m.r * 314 : 2 * m.r * 314;
      if (m.val100 !== expected100) oracleViolations.push(`${task.id}: krug 3,14`);
    } else if (task.archetype === 'MER-S2-3') {
      if (2 * m.r * m.alpha !== 360 * m.arcCoeff || m.r * m.r * m.alpha !== 360 * m.areaCoeff) {
        oracleViolations.push(`${task.id}: luk/isečak`);
      }
    } else if (task.archetype === 'MER-S2-4') {
      if (m.R <= m.r || m.R * m.R - m.r * m.r !== m.diffSq) oracleViolations.push(`${task.id}: prsten`);
    } else if (task.archetype === 'MER-S3-1') {
      if (m.variant === 'cubeFromArea' && (6 * m.a * m.a !== m.P || m.a * m.a * m.a !== m.V)) oracleViolations.push(`${task.id}: kocka`);
      if (m.variant === 'cuboidArea' && 2 * (m.a * m.b + m.b * m.c + m.a * m.c) !== m.P) oracleViolations.push(`${task.id}: kvadar P`);
      if (m.variant === 'aquariumLiters' && m.a * m.b * m.c !== m.liters * 1000) oracleViolations.push(`${task.id}: akvarijum l`);
    } else if (task.archetype === 'MER-S3-2') {
      if (m.a * m.a + m.b * m.b !== m.c * m.c || 2 * m.B !== m.a * m.b || m.V !== m.B * m.H || m.P !== 2 * m.B + (m.a + m.b + m.c) * m.H) {
        oracleViolations.push(`${task.id}: trostrana prizma`);
      }
    } else if (task.archetype === 'MER-S3-3') {
      if (m.askVolume && (2 * m.bCoeff !== 3 * m.a * m.a || m.vCoeff !== m.bCoeff * m.H)) oracleViolations.push(`${task.id}: šestostrana prizma V`);
      if (!m.askVolume && m.M !== 6 * m.a * m.H) oracleViolations.push(`${task.id}: šestostrana prizma M`);
    } else if (task.archetype === 'MER-S3-4') {
      const exp = m.askVolume ? m.r * m.r * m.H : 2 * m.r * m.r + 2 * m.r * m.H;
      if (m.d !== 2 * m.r || m.correctCoeff !== exp) oracleViolations.push(`${task.id}: valjak`);
    } else if (task.archetype === 'MER-S4-1') {
      if (m.askVolume && 3 * m.V !== m.a * m.a * m.H) oracleViolations.push(`${task.id}: piramida V`);
      if (!m.askVolume && m.P !== m.a * m.a + 2 * m.a * m.h) oracleViolations.push(`${task.id}: piramida P`);
    } else if (task.archetype === 'MER-S4-2') {
      if (m.r * m.r + m.H * m.H !== m.s * m.s) oracleViolations.push(`${task.id}: kupa Pitagora`);
      if (m.askVolume && 3 * m.vCoeff !== m.r * m.r * m.H) oracleViolations.push(`${task.id}: kupa V`);
      if (!m.askVolume && m.pCoeff !== m.r * m.r + m.r * m.s) oracleViolations.push(`${task.id}: kupa P`);
    } else if (task.archetype === 'MER-S4-3') {
      if (m.askVolume && 3 * m.correctCoeff !== 4 * m.r * m.r * m.r) oracleViolations.push(`${task.id}: lopta V`);
      if (!m.askVolume && m.correctCoeff !== 4 * m.r * m.r) oracleViolations.push(`${task.id}: lopta P`);
    } else if (task.archetype === 'MER-S5-1') {
      if (m.area !== m.W * m.H - m.cutW * m.cutH || m.perim !== 2 * (m.W + m.H)) oracleViolations.push(`${task.id}: L-figura`);
    } else if (task.archetype === 'MER-S5-2') {
      if (m.A !== m.a + 2 * m.d || m.B !== m.b + 2 * m.d || m.frameArea !== m.A * m.B - m.a * m.b) {
        oracleViolations.push(`${task.id}: staza okvir`);
      }
    } else if (task.archetype === 'MER-S5-3') {
      if (m.variant === 'squareMinusCircle' && (m.a !== 2 * m.r || m.sq !== m.a * m.a || m.circ !== m.r * m.r)) {
        oracleViolations.push(`${task.id}: kvadrat minus krug`);
      }
      if (m.variant === 'stadiumArea' && (m.h !== 2 * m.r || m.rectA !== m.a * m.h || m.circA !== m.r * m.r)) {
        oracleViolations.push(`${task.id}: stadion P`);
      }
      if (m.variant === 'stadiumPerimeter' && (m.straight !== 2 * m.a || m.arc !== 2 * m.r)) {
        oracleViolations.push(`${task.id}: stadion O`);
      }
    }

    // SVG DOM smoke-test za sva 4 nova meas-* tipa (prvih 10 instanci svakog arhetipa × Lat/Ћир × showSolution)
    if (task.visual && tIdx % 10 === 0) {
      seenNewMeasTypes.add(task.visual.type);
      const prevDoc = globalThis.document;
      globalThis.document = {
        createElementNS: (_ns, tag) => ({
          tagName: tag,
          attrs: new Map(),
          children: [],
          textContent: '',
          setAttribute(k, v) { this.attrs.set(k, String(v)); },
          appendChild(c) { this.children.push(c); return c; }
        })
      };
      try {
        for (const scr of ['latn', 'cyrl']) {
          for (const showSol of [false, true]) {
            const svg = buildMeasurementVisualSvg(task.visual, scr, showSol);
            if (!svg) svgViolations.push(`${task.id} (${task.visual.type}): vratio null`);
            else inspectMeasMock(svg, `${task.id}/${task.visual.type}/${scr}/sol=${showSol}`);
          }
        }
      } catch (err) {
        svgViolations.push(`${task.id} (${task.visual.type}): THROW ${err.message}`);
      } finally {
        globalThis.document = prevDoc;
      }
    }
  }

  check(
    'Higijena svih 1 800 merenje-intermediate zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred °, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u merenje-intermediate (1 000 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    'Svi NUM zadaci u merenje-intermediate (800 primeraka): prihvataju čist broj i jedinice (cm, cm², cm³, m², l), odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu',
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni matematički orakl MA.2.4 (MER-S1..MER-S5, 1 800/1 800): četvorouglovi, krug/luk/isečak/prsten, prizme/valjak, piramida/kupa/lopta i složene figure',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    'Ćirilična transliteracija svih 1 800 merenje-intermediate zadataka: 0 zaostalih [[ ]] i 0 preslovljenih SI jedinica',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );

  check(
    `SVG DOM smoke-test (measurement-svg.js) za sva ${seenNewMeasTypes.size}/4 nova MA.2.4 tipa (meas-quad, meas-circle, meas-solid, meas-composite; Lat+Ћир × showSolution): 0 izuzetaka, 0 NaN`,
    svgViolations.length === 0 && seenNewMeasTypes.size === 4,
    svgViolations.length ? svgViolations.slice(0, 8).join('; ') : `Viđeni tipovi: ${[...seenNewMeasTypes].join(', ')}`
  );
}

// ============================================================================
// 17. FAZA 2 STRES-TEST (MA.2.5): 1 800 ZADATAKA ZA obrada-intermediate.js
// ============================================================================
section('17. Faza 2 stres-test (MA.2.5): 1 800 zadataka za obrada-intermediate.js (18 arhetipova × 100)');

const opIntSource = stripJsComments(readText('assets/js/tasks/obrada-intermediate.js'));
check(
  'obrada-intermediate.js ne koristi .toFixed() u izvršnom kodu',
  !/\.toFixed\s*\(/.test(opIntSource)
);

const expectedOpIntArchetypes = [
  'OP-S1-1', 'OP-S1-2', 'OP-S1-3', 'OP-S1-4',
  'OP-S2-1', 'OP-S2-2', 'OP-S2-3', 'OP-S2-4',
  'OP-S3-1', 'OP-S3-2', 'OP-S3-3', 'OP-S3-4',
  'OP-S4-1', 'OP-S4-2', 'OP-S4-3',
  'OP-S5-1', 'OP-S5-2', 'OP-S5-3'
];
const actualOpIntArchetypes = ALL_OBRADA_INTERMEDIATE_GENERATORS.map((g) => g.archetype);
const opIntMc4Count = ALL_OBRADA_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'mc4').length;
const opIntNumCount = ALL_OBRADA_INTERMEDIATE_GENERATORS.filter((g) => g.kind === 'num').length;
check(
  'OBRADA_INTERMEDIATE_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (OP-S1-1..OP-S5-3: 9 mc4 + 9 num)',
  Object.keys(OBRADA_INTERMEDIATE_GENERATORS).length === 5 &&
    ALL_OBRADA_INTERMEDIATE_GENERATORS.length === 18 &&
    opIntMc4Count === 9 &&
    opIntNumCount === 9 &&
    expectedOpIntArchetypes.every((a) => actualOpIntArchetypes.includes(a)),
  `count=${ALL_OBRADA_INTERMEDIATE_GENERATORS.length}, mc4=${opIntMc4Count}, num=${opIntNumCount}`
);

const opIntTasks = [];
for (const gen of ALL_OBRADA_INTERMEDIATE_GENERATORS) {
  for (let i = 0; i < 100; i += 1) {
    opIntTasks.push(gen.generate());
  }
}

check(
  `Stres-test generisao tačno ${opIntTasks.length} zadataka za obrada-intermediate.js (ukupno ${16200 + opIntTasks.length} zadataka kroz svih 10 aktivnih modula)`,
  opIntTasks.length === 1800
);

{
  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const domViolations = [];
  const seenOpIntVisualTypes = new Set();

  const makeMockNode = (tag) => ({
    tagName: tag,
    className: '',
    classList: { add() {}, remove() {}, contains() { return false; } },
    attrs: new Map(),
    children: [],
    textContent: '',
    setAttribute(k, v) { this.attrs.set(k, String(v)); },
    appendChild(c) { this.children.push(c); return c; },
    append(...items) { for (const it of items) this.children.push(it); }
  });

  const inspectDomMock = (node, ctx) => {
    if (!node) return;
    if (node.attrs) {
      for (const [k, v] of node.attrs.entries()) {
        if (/NaN|undefined|Infinity/.test(v)) domViolations.push(`${ctx}: attr ${k}="${v}"`);
      }
    }
    if (node.textContent && /NaN|undefined|Infinity|\[\[|\]\]/.test(node.textContent)) {
      domViolations.push(`${ctx}: text "${node.textContent}"`);
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) inspectDomMock(child, ctx);
    }
  };

  for (let tIdx = 0; tIdx < opIntTasks.length; tIdx += 1) {
    const task = opIntTasks[tIdx];
    const textFields = [
      task.prompt,
      task.hint,
      ...(task.steps || []),
      ...(task.options || []).flatMap((o) => [o.label, o.mistakeNote || ''])
    ].filter(Boolean);

    for (const txt of textFields) {
      if (/\b(?:NaN|undefined|Infinity)\b/.test(txt) || /(?:^|[^\d])−0(?:$|[^\d,])/.test(txt)) {
        hygieneViolations.push(`${task.id}: neispravan token u "${txt.slice(0, 60)}"`);
      }
      if (/\d\.\d/.test(txt)) {
        hygieneViolations.push(`${task.id}: decimalna tačka u "${txt.slice(0, 60)}"`);
      }
      if (/\d\s+(?:°(?!C)|%)/.test(txt)) {
        hygieneViolations.push(`${task.id}: razmak ispred °/% u "${txt.slice(0, 60)}"`);
      }
      if (/[\u{1F300}-\u{1FAFF}]/u.test(txt)) {
        hygieneViolations.push(`${task.id}: emodži u "${txt.slice(0, 60)}"`);
      }
      const cyr = t(txt, 'cyrl');
      if (/\[\[|\]\]/.test(cyr)) {
        cyrillicViolations.push(`${task.id}: zaostali [[ ]] u ćirilici`);
      }
      if (/(?:°Ц|ВИИИ-|ВИИ-)/u.test(cyr)) {
        cyrillicViolations.push(`${task.id}: preslovljen zaštićen token u "${cyr.slice(0, 70)}"`);
      }
    }

    if (task.kind === 'num' && task.inputPlaceholder !== 'Upiši broj...') {
      hygieneViolations.push(`${task.id}: placeholder="${task.inputPlaceholder}"`);
    }

    if (task.kind === 'mc4') {
      const opts = task.options || [];
      const uniq = new Set(opts.map((o) => o.label));
      if (opts.length !== 4 || uniq.size !== 4) {
        mc4Violations.push(`${task.id}: opcije=${opts.length}, uniq=${uniq.size}`);
      }
      const okRes = checkTaskAnswer(task, task.correctOptionId);
      if (!okRes.isCorrect) mc4Violations.push(`${task.id}: tačna opcija odbijena`);
      for (const opt of opts) {
        if (opt.id === task.correctOptionId) continue;
        const badRes = checkTaskAnswer(task, opt.id);
        if (badRes.isCorrect || !badRes.feedback || badRes.feedback.trim().length < 5) {
          mc4Violations.push(`${task.id}: netačna opcija ${opt.id} bez feedback-a`);
        }
      }
    } else if (task.kind === 'num') {
      const displayPlain = String(task.answer?.display ?? '').replace(/\s+/g, '');
      const unit = task.answer?.unit || '';
      const okPlain = checkTaskAnswer(task, displayPlain);
      if (!okPlain.isCorrect || okPlain.invalidFormat) {
        numViolations.push(`${task.id}: odbijen čist odgovor "${displayPlain}"`);
      }
      if (unit) {
        const okUnit = checkTaskAnswer(task, `${displayPlain} ${unit}`);
        if (!okUnit.isCorrect || okUnit.invalidFormat) {
          numViolations.push(`${task.id}: odbijen odgovor sa jedinicom "${displayPlain} ${unit}"`);
        }
        const onlyUnit = checkTaskAnswer(task, unit);
        if (onlyUnit.isCorrect || !onlyUnit.invalidFormat) {
          numViolations.push(`${task.id}: sama jedinica "${unit}" nije invalidFormat`);
        }
      }
      for (const inv of ['', '-', 'abc']) {
        const invRes = checkTaskAnswer(task, inv);
        if (invRes.isCorrect || !invRes.invalidFormat) {
          numViolations.push(`${task.id}: "${inv}" nije invalidFormat`);
        }
      }
      const wrongNum = String(Math.round(Number(task.answer.numericValue)) + 19);
      const wrongRes = checkTaskAnswer(task, wrongNum);
      if (wrongRes.isCorrect || wrongRes.invalidFormat) {
        numViolations.push(`${task.id}: pogrešan broj "${wrongNum}" loše ocenjen`);
      }
    }

    // Nezavisni statistički orakli za MA.2.5
    const m = task.meta || {};
    if (task.archetype === 'OP-S1-1') {
      const sN = m.freqs.reduce((a, b) => a + b, 0);
      const sW = m.freqs.reduce((acc, f, i) => acc + (i + 1) * f, 0);
      if (sN !== m.N || sW !== m.weightedSum || m.mean100 * m.N !== m.weightedSum * 100) {
        oracleViolations.push(`${task.id}: težinski prosek ocena`);
      }
    } else if (task.archetype === 'OP-S1-2') {
      const sN = m.freqs.reduce((a, b) => a + b, 0);
      const sW = m.vals.reduce((acc, v, i) => acc + v * m.freqs[i], 0);
      if (sN !== m.N || sW !== m.weightedSum || m.mean10 * m.N !== m.weightedSum * 10) {
        oracleViolations.push(`${task.id}: težinski prosek tabele`);
      }
    } else if (task.archetype === 'OP-S1-3') {
      if (m.k * m.p1 + m.m * m.p2 !== (m.k + m.m) * m.avg) oracleViolations.push(`${task.id}: prosečna cena`);
    } else if (task.archetype === 'OP-S1-4') {
      const calcAbove = [1, 2, 3, 4, 5].reduce((acc, g, i) => (g * 100 > m.mean100 ? acc + m.freqs[i] : acc), 0);
      if (calcAbove !== m.aboveCount) oracleViolations.push(`${task.id}: iznad proseka`);
    } else if (task.archetype === 'OP-S2-1') {
      const s = m.raw.slice().sort((a, b) => a - b);
      if (s.length % 2 !== 1 || s[(s.length - 1) / 2] !== m.median) oracleViolations.push(`${task.id}: medijana neparan`);
    } else if (task.archetype === 'OP-S2-2') {
      const s = m.raw.slice().sort((a, b) => a - b);
      if (s.length % 2 !== 0 || (s[s.length / 2 - 1] + s[s.length / 2]) * 5 !== m.med10) oracleViolations.push(`${task.id}: medijana paran`);
    } else if (task.archetype === 'OP-S2-3') {
      const mx = Math.max(...m.freqs);
      const countMx = m.freqs.filter((f) => f === mx).length;
      if (countMx !== 1 || m.vals[m.freqs.indexOf(mx)] !== m.modeVal) oracleViolations.push(`${task.id}: jedinstveni mod`);
    } else if (task.archetype === 'OP-S2-4') {
      const expanded = [];
      m.freqs.forEach((f, i) => { for (let k = 0; k < f; k += 1) expanded.push(i + 1); });
      if (expanded.length !== m.N || expanded[(m.N - 1) / 2] !== m.med) oracleViolations.push(`${task.id}: medijana tabele`);
    } else if (task.archetype === 'OP-S3-1' || task.archetype === 'OP-S3-2') {
      const sumP = m.pcts.reduce((a, b) => a + b, 0);
      if (sumP !== 100 || m.pct * 360 !== m.deg * 100) oracleViolations.push(`${task.id}: krug procenat/ugao`);
    } else if (task.archetype === 'OP-S3-3') {
      if (m.pcts.reduce((a, b) => a + b, 0) !== 100 || m.N * m.pct !== m.count * 100) oracleViolations.push(`${task.id}: skriveni procenat`);
    } else if (task.archetype === 'OP-S3-4') {
      if (m.pcts.reduce((a, b) => a + b, 0) !== 100 || m.N * m.diffPct !== m.diffCount * 100) oracleViolations.push(`${task.id}: razlika na kružnom`);
    } else if (task.archetype === 'OP-S4-1') {
      if (Math.abs(m.sum1 - m.sum2) !== m.diffTotals) oracleViolations.push(`${task.id}: uporedni stubičasti zbir`);
      const cyrTexts = [
        task.prompt,
        ...(task.steps || []),
        ...(task.visual?.categories || []),
        ...((task.visual?.series || []).map((s) => s.name))
      ].map((s) => t(String(s || ''), 'cyrl'));
      for (const ct of cyrTexts) {
        if (/(?:ВИИИ|ВИИ|ИИИ\s+тром\.|ИИ\s+тром\.|ИВ\s+тром\.|(^|[^А-Яа-я])И\s+тром\.)/.test(ct)) {
          cyrillicViolations.push(`${task.id}: preslovljen rimski broj u "${ct}"`);
        }
      }
    } else if (task.archetype === 'OP-S4-2') {
      const mx = Math.max(...m.diffs);
      if (m.diffs.filter((d) => d === mx).length !== 1 || m.diffs[m.maxIdx] !== mx) oracleViolations.push(`${task.id}: jedinstveni max diff`);
    } else if (task.archetype === 'OP-S4-3') {
      const eqIndices = m.s1.map((v, i) => (v === m.s2[i] ? i : -1)).filter((i) => i !== -1);
      if (eqIndices.length !== 1 || eqIndices[0] !== m.eqIdx) oracleViolations.push(`${task.id}: jedinstveni presek linija`);
    } else if (task.archetype === 'OP-S5-1') {
      if (m.knownSum + m.missing !== m.n * m.mean) oracleViolations.push(`${task.id}: nedostajući podatak`);
    } else if (task.archetype === 'OP-S5-2') {
      if (m.n * m.m1 + m.lastScore !== (m.n + 1) * m.m2) oracleViolations.push(`${task.id}: poslednji test`);
    } else if (task.archetype === 'OP-S5-3') {
      if (m.n1 * m.m1 + m.n2 * m.m2 !== (m.n1 + m.n2) * m.M) oracleViolations.push(`${task.id}: prosek podgrupe`);
    }

    // DOM/SVG smoke-test za sve MA.2.5 vizuale (uključujući 2 nova: data-grouped-bar i data-multi-line)
    if (task.visual && tIdx % 10 === 0) {
      seenOpIntVisualTypes.add(task.visual.type);
      const prevDoc = globalThis.document;
      globalThis.document = {
        createElement: (tag) => makeMockNode(tag),
        createElementNS: (_ns, tag) => makeMockNode(tag)
      };
      try {
        for (const scr of ['latn', 'cyrl']) {
          for (const showSol of [false, true]) {
            const el = buildDataVisualElement(task.visual, scr, showSol);
            if (!el) domViolations.push(`${task.id} (${task.visual.type}): vratio null`);
            else inspectDomMock(el, `${task.id}/${task.visual.type}/${scr}/sol=${showSol}`);
          }
        }
      } catch (err) {
        domViolations.push(`${task.id} (${task.visual.type}): THROW ${err.message}`);
      } finally {
        globalThis.document = prevDoc;
      }
    }
  }

  check(
    'Higijena svih 1 800 obrada-intermediate zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred °/%, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u obrada-intermediate (900 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    'Svi NUM zadaci u obrada-intermediate (900 primeraka): prihvataju čist broj i jedinice (°, %, °C, dinara, poena), odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu',
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni statistički orakl MA.2.5 (OP-S1..OP-S5, 1 800/1 800): težinski prosek, medijana/mod, kružni dijagram (% ↔ °), uporedni/višestruki dijagrami i nedostajući podatak',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    'Ćirilična transliteracija svih 1 800 obrada-intermediate zadataka: 0 zaostalih [[ ]] i 0 preslovljenih zaštićenih tokena (°C, VIII-1/2)',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );

  check(
    `DOM/SVG smoke-test (data-visuals.js) za sve MA.2.5 vizuale (${seenOpIntVisualTypes.size}/4: data-table, data-pie, data-grouped-bar, data-multi-line; Lat+Ћир × showSolution): 0 izuzetaka, 0 NaN`,
    domViolations.length === 0 &&
      seenOpIntVisualTypes.has('data-table') &&
      seenOpIntVisualTypes.has('data-pie') &&
      seenOpIntVisualTypes.has('data-grouped-bar') &&
      seenOpIntVisualTypes.has('data-multi-line'),
    domViolations.length ? domViolations.slice(0, 8).join('; ') : `Viđeni tipovi: ${[...seenOpIntVisualTypes].join(', ')}`
  );
}

// ============================================================================
// 18. ŠTAMPANI RAZLOMCI (renderPracticeRichText — 0 linearnih 3/4 u matematici)
// ============================================================================
section('18. Štampani vertikalni razlomci (renderPracticeRichText) kroz svih 180 arhetipova');
{
  const { renderPracticeRichText } = await import(pathToFileURL(path.join(ROOT, 'assets/js/practice-ui.js')).href);
  const { ALL_BROJEVI_INTERMEDIATE_GENERATORS } = await import(
    pathToFileURL(path.join(ROOT, 'assets/js/tasks/brojevi-intermediate.js')).href
  );
  const { ALL_ALGEBRA_INTERMEDIATE_GENERATORS } = await import(
    pathToFileURL(path.join(ROOT, 'assets/js/tasks/algebra-intermediate.js')).href
  );
  const { ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS } = await import(
    pathToFileURL(path.join(ROOT, 'assets/js/tasks/geometrija-intermediate.js')).href
  );
  const { ALL_MERENJE_INTERMEDIATE_GENERATORS } = await import(
    pathToFileURL(path.join(ROOT, 'assets/js/tasks/merenje-intermediate.js')).href
  );
  const { ALL_OBRADA_INTERMEDIATE_GENERATORS } = await import(
    pathToFileURL(path.join(ROOT, 'assets/js/tasks/obrada-intermediate.js')).href
  );

  function makeRichMockNode(tag) {
    return {
      tagName: tag,
      className: '',
      attrs: {},
      children: [],
      _text: '',
      setAttribute(k, v) {
        this.attrs[k] = v;
      },
      appendChild(c) {
        this.children.push(c);
        return c;
      },
      append(...cs) {
        this.children.push(...cs);
      },
      replaceChildren(...cs) {
        this.children = [...cs];
      },
      set textContent(v) {
        this._text = String(v);
        this.children = [];
      },
      get textContent() {
        if (this.children.length === 0) return this._text;
        return this.children.map((c) => c.textContent).join('');
      }
    };
  }

  function countClass(node, cls) {
    if (!node || node.nodeType === 3) return 0;
    let total = node.className && node.className.split(/\s+/).includes(cls) ? 1 : 0;
    for (const c of node.children || []) total += countClass(c, cls);
    return total;
  }

  function collectVisibleMathSlashes(node, inMathToken = false) {
    if (!node) return [];
    if (node.nodeType === 3) {
      if (!inMathToken) return [];
      const cleaned = node.textContent.replace(
        /\b(?:km\/h|m\/s|cm\/s|m\/min|l\/min|km\/min|din\/kg|din\/l|din\/kom)\b/gi,
        ''
      );
      return cleaned.includes('/') ? [node.textContent] : [];
    }
    if (node.className === 'sr-only') return [];
    const nextInMath = inMathToken || (node.className && node.className.includes('math-token'));
    const out = [];
    if (nextInMath && node.children.length === 0 && node._text) {
      const cleaned = node._text.replace(
        /\b(?:km\/h|m\/s|cm\/s|m\/min|l\/min|km\/min|din\/kg|din\/l|din\/kom)\b/gi,
        ''
      );
      if (cleaned.includes('/')) out.push(node._text);
    }
    for (const c of node.children || []) out.push(...collectVisibleMathSlashes(c, nextInMath));
    return out;
  }

  function collectEmptyFracs(node) {
    if (!node || node.nodeType === 3) return [];
    const errs = [];
    if (node.className === 'math-frac') {
      const numTxt = node.children[0]?.textContent?.trim();
      const denTxt = node.children[2]?.textContent?.trim();
      if (!numTxt || !denTxt) errs.push(`prazan razlomak (${numTxt || ''}/${denTxt || ''})`);
    }
    if (node.className && node.className.split(/\s+/).includes('math-sqrt-radicand')) {
      if (!node.textContent || !node.textContent.trim()) errs.push('prazna potkorena veličina');
    }
    for (const c of node.children || []) errs.push(...collectEmptyFracs(c));
    return errs;
  }

  function collectVisibleRawSqrts(node, inMathToken = false) {
    if (!node) return [];
    if (node.nodeType === 3) {
      if (!inMathToken) return [];
      return node.textContent.includes('√') ? [node.textContent] : [];
    }
    if (node.className === 'sr-only') return [];
    const nextInMath = inMathToken || (node.className && node.className.includes('math-token'));
    const out = [];
    if (nextInMath && node.children.length === 0 && node._text && node._text.includes('√')) {
      out.push(node._text);
    }
    for (const c of node.children || []) out.push(...collectVisibleRawSqrts(c, nextInMath));
    return out;
  }

  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement: (tag) => makeRichMockNode(tag),
    createElementNS: (_ns, tag) => makeRichMockNode(tag),
    createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt) })
  };

  try {
    // 18a. Kanonski slučajevi (razlomci + prave potkorene veličine)
    const canonicalCases = [
      { input: '[[3/4]]', minFracs: 1, minSqrts: 0, minTallParens: 0, autoWrap: false },
      { input: '[[3/4 + 1/2]]', minFracs: 2, minSqrts: 0, minTallParens: 0, autoWrap: false },
      { input: '[[(5/8 − 1/4) : 3/4]]', minFracs: 3, minSqrts: 0, minTallParens: 1, autoWrap: false },
      { input: '[[√(9/16) + √(1/4)]]', minFracs: 2, minSqrts: 2, minTallParens: 0, autoWrap: false },
      { input: '[[√(1 15/49)]]', minFracs: 1, minSqrts: 1, minTallParens: 0, autoWrap: false },
      { input: '[[(x − 5)/4 + (x + 3)/6 = −2]]', minFracs: 2, minSqrts: 0, minTallParens: 0, autoWrap: false },
      { input: '[[c² = h² + ((a − b)/2)²]]', minFracs: 1, minSqrts: 0, minTallParens: 1, autoWrap: false },
      { input: '[[Dₙ = n(n − 3) / 2]]', minFracs: 1, minSqrts: 0, minTallParens: 0, autoWrap: false },
      { input: '[[V = (4/3)r³π]]', minFracs: 1, minSqrts: 0, minTallParens: 0, autoWrap: false },
      { input: '[[60 km/h]]', minFracs: 0, minSqrts: 0, minTallParens: 0, autoWrap: false },
      { input: '2/3', minFracs: 1, minSqrts: 0, minTallParens: 0, autoWrap: true },
      { input: 'y = −1/2·x + 2', minFracs: 1, minSqrts: 0, minTallParens: 0, autoWrap: true },
      { input: '[[√(a · b) = √a · √b]]', minFracs: 0, minSqrts: 3, minTallParens: 0, autoWrap: false },
      { input: '[[√(a²) = |a|]]', minFracs: 0, minSqrts: 1, minTallParens: 0, autoWrap: false },
      { input: '[[P = a²√3]]', minFracs: 0, minSqrts: 1, minTallParens: 0, autoWrap: false },
      { input: '[[V = (a³√2)/12]]', minFracs: 1, minSqrts: 1, minTallParens: 0, autoWrap: false },
      { input: '[[√0,25 + √(3² + 4²)]]', minFracs: 0, minSqrts: 2, minTallParens: 0, autoWrap: false },
      { input: '√17', minFracs: 0, minSqrts: 1, minTallParens: 0, autoWrap: true }
    ];

    const canonicalErrors = [];
    for (const tc of canonicalCases) {
      const box = makeRichMockNode('div');
      renderPracticeRichText(box, tc.input, 'latn', { autoWrapMath: tc.autoWrap });
      const fracs = countClass(box, 'math-frac');
      const sqrts = countClass(box, 'math-sqrt');
      const tallP = countClass(box, 'math-paren-group');
      const slashes = collectVisibleMathSlashes(box);
      const rawSqrts = collectVisibleRawSqrts(box);
      const empties = collectEmptyFracs(box);
      if (fracs < tc.minFracs || (tc.minFracs === 0 && fracs !== 0)) {
        canonicalErrors.push(`${tc.input}: očekivano fracs=${tc.minFracs}, dobijeno ${fracs}`);
      }
      if (sqrts < tc.minSqrts) canonicalErrors.push(`${tc.input}: očekivano sqrts>=${tc.minSqrts}, dobijeno ${sqrts}`);
      if (tallP < tc.minTallParens) canonicalErrors.push(`${tc.input}: očekivano tallParens>=${tc.minTallParens}, dobijeno ${tallP}`);
      if (slashes.length > 0) canonicalErrors.push(`${tc.input}: zaostala vidljiva kosa crta ${JSON.stringify(slashes)}`);
      if (rawSqrts.length > 0) canonicalErrors.push(`${tc.input}: zaostao neformatiran √ ${JSON.stringify(rawSqrts)}`);
      if (empties.length > 0) canonicalErrors.push(`${tc.input}: ${empties.join(', ')}`);
    }

    check(
      'renderPracticeRichText: svih 18 kanonskih primera (razlomci, prave potkorene veličine √(a · b) / √(a²) / a²√3 / √0,25, (a/2)², autoWrapMath i čuvanje km/h)',
      canonicalErrors.length === 0,
      canonicalErrors.slice(0, 6).join('; ')
    );

    // 18b. Provera kroz svih 270 arhetipova (270 × 20 = 5 400 zadataka)
    const ALL_270_GENS = [
      ...ALL_BROJEVI_BASIC_GENERATORS,
      ...ALL_ALGEBRA_BASIC_GENERATORS,
      ...ALL_GEOMETRIJA_BASIC_GENERATORS,
      ...ALL_MERENJE_BASIC_GENERATORS,
      ...ALL_OBRADA_BASIC_GENERATORS,
      ...ALL_BROJEVI_INTERMEDIATE_GENERATORS,
      ...ALL_ALGEBRA_INTERMEDIATE_GENERATORS,
      ...ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS,
      ...ALL_MERENJE_INTERMEDIATE_GENERATORS,
      ...ALL_OBRADA_INTERMEDIATE_GENERATORS,
      ...ALL_BROJEVI_ADVANCED_GENERATORS,
      ...ALL_ALGEBRA_ADVANCED_GENERATORS,
      ...ALL_GEOMETRIJA_ADVANCED_GENERATORS,
      ...ALL_MERENJE_ADVANCED_GENERATORS,
      ...ALL_OBRADA_ADVANCED_GENERATORS
    ];

    const sweepSlashLeaks = [];
    const sweepSqrtLeaks = [];
    const sweepEmptyFracs = [];
    let renderedFracsTotal = 0;
    let renderedSqrtsTotal = 0;

    for (const gen of ALL_270_GENS) {
      for (let i = 0; i < 20; i += 1) {
        const task = gen.generate();
        const fields = [
          ['prompt', task.prompt, false],
          ['hint', task.hint, false],
          ['answer.display', task.answer?.display, true],
          ...(task.steps || []).map((s, idx) => [`steps[${idx}]`, s, false]),
          ...(task.options || []).flatMap((o, idx) => [
            [`options[${idx}].label`, o.label, false],
            [`options[${idx}].mistakeNote`, o.mistakeNote || '', false]
          ])
        ];

        for (const [fname, val, autoWrap] of fields) {
          if (typeof val !== 'string' || (!val.includes('/') && !val.includes('√'))) continue;
          const box = makeRichMockNode('div');
          renderPracticeRichText(box, val, 'latn', { autoWrapMath: autoWrap });
          renderedFracsTotal += countClass(box, 'math-frac');
          renderedSqrtsTotal += countClass(box, 'math-sqrt');
          const leaks = collectVisibleMathSlashes(box);
          const sqrtLeaks = collectVisibleRawSqrts(box);
          const empties = collectEmptyFracs(box);
          if (leaks.length > 0) {
            sweepSlashLeaks.push(`${task.archetype}.${fname}: ${JSON.stringify(leaks)} (iz ${JSON.stringify(val)})`);
          }
          if (sqrtLeaks.length > 0) {
            sweepSqrtLeaks.push(`${task.archetype}.${fname}: ${JSON.stringify(sqrtLeaks)} (iz ${JSON.stringify(val)})`);
          }
          if (empties.length > 0) {
            sweepEmptyFracs.push(`${task.archetype}.${fname}: ${empties.join(', ')}`);
          }
        }
      }
    }

    check(
      `Štampani razlomci i koreni kroz svih 270 arhetipova (${renderedFracsTotal} .math-frac i ${renderedSqrtsTotal} .math-sqrt čvorova): 0 zaostalih "/" ili neformatiranih "√" i 0 praznih izraza`,
      sweepSlashLeaks.length === 0 && sweepSqrtLeaks.length === 0 && sweepEmptyFracs.length === 0 && renderedFracsTotal >= 2000 && renderedSqrtsTotal >= 1000,
      [...sweepSlashLeaks, ...sweepSqrtLeaks, ...sweepEmptyFracs].slice(0, 6).join('; ')
    );
  } finally {
    globalThis.document = prevDoc;
  }
}

// ============================================================================
// 19. FAZA 2 STRES-TEST (MA.3.1): 1 800 ZADATAKA ZA BROJEVI-ADVANCED.JS
// ============================================================================
section('19. Faza 2 stres-test (MA.3.1): 1 800 zadataka za brojevi-advanced.js (18 arhetipova × 100)');
{
  const brojeviAdvCodeNoComments = stripJsComments(readText('assets/js/tasks/brojevi-advanced.js'));
  check(
    'brojevi-advanced.js ne koristi .toFixed() u izvršnom kodu',
    !/\.toFixed\s*\(/.test(brojeviAdvCodeNoComments),
    'Pronađeno .toFixed( u assets/js/tasks/brojevi-advanced.js'
  );

  const expectedAdvArchs = [
    'BR-N1-1', 'BR-N1-2', 'BR-N1-3', 'BR-N1-4',
    'BR-N2-1', 'BR-N2-2', 'BR-N2-3', 'BR-N2-4',
    'BR-N3-1', 'BR-N3-2', 'BR-N3-3',
    'BR-N4-1', 'BR-N4-2', 'BR-N4-3', 'BR-N4-4',
    'BR-N5-1', 'BR-N5-2', 'BR-N5-3'
  ];
  const actualAdvArchs = ALL_BROJEVI_ADVANCED_GENERATORS.map((g) => g.archetype);
  const mc4Count = ALL_BROJEVI_ADVANCED_GENERATORS.filter((g) => g.kind === 'mc4').length;
  const numCount = ALL_BROJEVI_ADVANCED_GENERATORS.filter((g) => g.kind === 'num').length;
  check(
    'BROJEVI_ADVANCED_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (BR-N1-1..BR-N5-3: 9 mc4 + 9 num)',
    Object.keys(BROJEVI_ADVANCED_GENERATORS).length === 5 &&
      ALL_BROJEVI_ADVANCED_GENERATORS.length === 18 &&
      mc4Count === 9 &&
      numCount === 9 &&
      expectedAdvArchs.every((a) => actualAdvArchs.includes(a)),
    `Teme=${Object.keys(BROJEVI_ADVANCED_GENERATORS).length}, ukupno=${ALL_BROJEVI_ADVANCED_GENERATORS.length}, mc4=${mc4Count}, num=${numCount}`
  );

  const brojeviAdvTasks = [];
  for (const gen of ALL_BROJEVI_ADVANCED_GENERATORS) {
    for (let i = 0; i < 100; i += 1) {
      brojeviAdvTasks.push(gen.generate());
    }
  }

  check(
    `Stres-test generisao tačno ${brojeviAdvTasks.length} zadataka za brojevi-advanced.js (ukupno 19 800 zadataka kroz svih 11 aktivnih modula)`,
    brojeviAdvTasks.length === 1800
  );

  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const seenUnits = new Set();

  function advGcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const r = x % y;
      x = y;
      y = r;
    }
    return x || 1;
  }
  function advLcm(a, b) {
    return (a / advGcd(a, b)) * b;
  }

  for (const task of brojeviAdvTasks) {
    const texts = [
      ['prompt', task.prompt],
      ['hint', task.hint],
      ['answer.display', task.answer?.display],
      ...(task.steps || []).map((s, i) => [`steps[${i}]`, s]),
      ...(task.options || []).flatMap((o, i) => [
        [`options[${i}].label`, o.label],
        [`options[${i}].mistakeNote`, o.mistakeNote || '']
      ])
    ];

    for (const [fld, val] of texts) {
      if (typeof val !== 'string') {
        hygieneViolations.push(`${task.id}.${fld}: nije string`);
        continue;
      }
      if (/\b(?:NaN|undefined|Infinity)\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: NaN/undefined`);
      if (/[−-]0(?![,\d])/.test(val)) hygieneViolations.push(`${task.id}.${fld}: −0`);
      if (/\b\d+\.\d+\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: engleska tačka (${val})`);
      if (/\d\s+%/.test(val)) hygieneViolations.push(`${task.id}.${fld}: razmak ispred % (${val})`);
      if (hasUnbalancedBrackets(val)) hygieneViolations.push(`${task.id}.${fld}: neuravnotežene [[ ]]`);
      if (EMOJI_REGEX.test(val)) hygieneViolations.push(`${task.id}.${fld}: emodži`);

      const cyr = t(val, 'cyrl');
      if (cyr.includes('[[') || cyr.includes(']]')) {
        cyrillicViolations.push(`${task.id}.${fld}: zaostale [[ ]] posle t()`);
      }
    }

    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        if (labels.size !== 4) mc4Violations.push(`${task.id}: duplirane labele`);
        if (!checkTaskAnswer(task, task.correctOptionId).isCorrect) {
          mc4Violations.push(`${task.id}: tačna opcija nije prošla checkTaskAnswer`);
        }
        for (const o of task.options) {
          if (o.id === task.correctOptionId) continue;
          const res = checkTaskAnswer(task, o.id);
          if (res.isCorrect || !res.feedback || res.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: neispravan distraktor ${o.id}`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: placeholder="${task.inputPlaceholder}"`);
      }
      const disp = task.answer?.display;
      const unit = task.answer?.unit || '';
      if (unit) seenUnits.add(unit);
      if (!checkTaskAnswer(task, disp).isCorrect) {
        numViolations.push(`${task.id}: odbijen display "${disp}"`);
      }
      const asciiMinus = disp.replace(/−/g, '-').replace(/\s+/g, '');
      if (!checkTaskAnswer(task, asciiMinus).isCorrect) {
        numViolations.push(`${task.id}: odbijen ASCII "${asciiMinus}"`);
      }
      if (unit && !checkTaskAnswer(task, `${asciiMinus} ${unit}`).isCorrect) {
        numViolations.push(`${task.id}: odbijen unos sa jedinicom "${asciiMinus} ${unit}"`);
      }
      if (checkTaskAnswer(task, String(task.answer.numericValue + 1)).isCorrect) {
        numViolations.push(`${task.id}: prihvaćen pogrešan broj`);
      }
      for (const bad of ['', '-', 'abc', ...(unit ? [unit] : [])]) {
        const rBad = checkTaskAnswer(task, bad);
        if (rBad.isCorrect || !rBad.invalidFormat) {
          numViolations.push(`${task.id}: "${bad}" nije vratio invalidFormat`);
        }
      }
    }

    // Nezavisni matematički orakl za svih 18 arhetipova MA.3.1
    const m = task.meta || {};
    if (task.archetype === 'BR-N1-1') {
      const sum = m.terms.reduce((acc, tm) => acc + tm.sign * tm.c * tm.k, 0);
      if (sum !== m.netCoeff || m.netCoeff <= 0) oracleViolations.push(`${task.id}: delimično korenovanje`);
    } else if (task.archetype === 'BR-N1-2') {
      if (m.variant === 'diffSquares' && m.a * m.a - m.b * m.b * m.d !== m.ans) {
        oracleViolations.push(`${task.id}: razlika kvadrata`);
      }
      if (m.variant === 'sqCancel' && m.m + m.n !== m.ans) {
        oracleViolations.push(`${task.id}: kvadrat binoma potiranje`);
      }
    } else if (task.archetype === 'BR-N1-3') {
      if (m.variant === 'mono' && m.q * m.d !== m.A) oracleViolations.push(`${task.id}: racionalisanje mono`);
      if (m.variant === 'binom' && (m.p2 - m.q2 !== m.A || m.denomDiff !== m.A)) {
        oracleViolations.push(`${task.id}: racionalisanje binom`);
      }
    } else if (task.archetype === 'BR-N1-4') {
      if (m.variant === 'absRoot' && !(m.a * m.a < m.b)) oracleViolations.push(`${task.id}: |a − √b| mora biti a < √b`);
      if (m.variant === 'sqBinom' && (m.a * m.a + m.b !== m.ratPart || 2 * m.a !== m.radCoeff)) {
        oracleViolations.push(`${task.id}: kvadrat binoma sa korenom`);
      }
    } else if (task.archetype === 'BR-N2-1') {
      const c1 = (m.c0 * (100 + m.s1 * m.p1)) / 100;
      const c2 = (c1 * (100 + m.s2 * m.p2)) / 100;
      if (!Number.isInteger(c1) || !Number.isInteger(c2) || c2 !== m.c2) {
        oracleViolations.push(`${task.id}: uzastopni procenti`);
      }
    } else if (task.archetype === 'BR-N2-2') {
      const f = ((100 + m.s1 * m.p1) * (100 + m.s2 * m.p2)) / 100;
      if (!Number.isInteger(f) || f !== m.finalPct || f - 100 !== m.netDelta) {
        oracleViolations.push(`${task.id}: ukupna procentna promena`);
      }
    } else if (task.archetype === 'BR-N2-3') {
      if (m.variant === 'mixPct' && (m.m1 * m.p1 + m.m2 * m.p2) !== m.resPct * (m.m1 + m.m2)) {
        oracleViolations.push(`${task.id}: koncentracija smese`);
      }
      if (m.variant === 'addWater' && m.m1 * m.p1 !== (m.m1 + m.addedWater) * m.p2) {
        oracleViolations.push(`${task.id}: razblaživanje vodom`);
      }
    } else if (task.archetype === 'BR-N2-4') {
      if (m.variant === 'reverseDouble' && m.c0 * m.f1 * m.f2 !== m.cFinal * 10000) {
        oracleViolations.push(`${task.id}: obrnuta dvostruka promena`);
      }
      if (m.variant === 'compoundInterest' && m.principal * (100 + m.rate) * (100 + m.rate) !== m.y2 * 10000) {
        oracleViolations.push(`${task.id}: složena kamata`);
      }
    } else if (task.archetype === 'BR-N3-1') {
      if (m.variant === 'workersWork' && m.d1 * m.a1 * m.w2 !== m.d2 * m.a2 * m.w1) {
        oracleViolations.push(`${task.id}: složena proporcionalnost radnici`);
      }
      if (m.variant === 'machinesHours' && m.m1 * m.h1 * m.d1 !== m.m2 * m.h2 * m.d2) {
        oracleViolations.push(`${task.id}: mašina-sati`);
      }
    } else if (task.archetype === 'BR-N3-2') {
      if (m.variant === 'chainRatio' && (m.A0 + m.B0 + m.C0) * m.k !== m.total) {
        oracleViolations.push(`${task.id}: produžena razmera`);
      }
      if (m.variant === 'diffRatio' && ((m.r - m.p) * m.k !== m.diffVal || (m.p + m.q + m.r) * m.k !== m.totalSum)) {
        oracleViolations.push(`${task.id}: razlika u razmeri`);
      }
    } else if (task.archetype === 'BR-N3-3') {
      if (m.variant === 'together' && (m.t1 + m.t2) * m.T !== m.t1 * m.t2) {
        oracleViolations.push(`${task.id}: dve česme`);
      }
      if (m.variant === 'drain' && (m.t2 - m.t1) * m.T !== m.t1 * m.t2) {
        oracleViolations.push(`${task.id}: česma i odvod`);
      }
    } else if (task.archetype === 'BR-N4-1') {
      if (m.fullNum % m.D !== 0 || !m.validXs.includes(m.ansX)) {
        oracleViolations.push(`${task.id}: deljivost cifre`);
      }
    } else if (task.archetype === 'BR-N4-2') {
      const L = advLcm(advLcm(m.a, m.b), m.c);
      if (m.variant === 'sameRemainder' && (m.ans !== L + m.r || m.ans % m.a !== m.r || m.ans % m.b !== m.r || m.ans % m.c !== m.r)) {
        oracleViolations.push(`${task.id}: isti ostatak`);
      }
      if (m.variant === 'deficitOne' && (m.ans !== L - 1 || m.ans % m.a !== m.a - 1 || m.ans % m.b !== m.b - 1 || m.ans % m.c !== m.c - 1)) {
        oracleViolations.push(`${task.id}: deficit 1`);
      }
    } else if (task.archetype === 'BR-N4-3') {
      let mod10 = 1;
      for (let k = 0; k < m.exp; k += 1) mod10 = (mod10 * m.base) % 10;
      if (mod10 !== m.ansDigit) oracleViolations.push(`${task.id}: poslednja cifra ${m.base}^${m.exp}`);
    } else if (task.archetype === 'BR-N4-4') {
      if (m.N !== 10 * m.a + m.b || m.M !== 10 * m.b + m.a || Math.abs(m.M - m.N) !== m.diff || m.a + m.b !== m.S) {
        oracleViolations.push(`${task.id}: zamena cifara`);
      }
    } else if (task.archetype === 'BR-N5-1') {
      const sqs = m.items.map((x) => x.sq);
      const expectedSq = m.askMax ? Math.max(...sqs) : Math.min(...sqs);
      if (new Set(sqs).size !== 4 || expectedSq !== m.winnerSq) {
        oracleViolations.push(`${task.id}: poređenje korena`);
      }
    } else if (task.archetype === 'BR-N5-2') {
      if (m.variant === 'sameExp') {
        const vals = m.items.map((x) => BigInt(x.base) ** BigInt(x.exp));
        const targetVal = m.askMax
          ? vals.reduce((a, b) => (a > b ? a : b))
          : vals.reduce((a, b) => (a < b ? a : b));
        const winnerItem = m.items.find((x) => x.redBase === m.winnerRedBase);
        if (!winnerItem || BigInt(winnerItem.base) ** BigInt(winnerItem.exp) !== targetVal) {
          oracleViolations.push(`${task.id}: poređenje stepena (BigInt sameExp)`);
        }
      } else if (m.variant === 'sameBase') {
        const vals = m.items.map((x) => BigInt(x.base) ** BigInt(x.exp));
        const targetVal = m.askMax
          ? vals.reduce((a, b) => (a > b ? a : b))
          : vals.reduce((a, b) => (a < b ? a : b));
        const winnerItem = m.items.find((x) => x.redExp === m.winnerRedExp);
        if (!winnerItem || BigInt(winnerItem.base) ** BigInt(winnerItem.exp) !== targetVal) {
          oracleViolations.push(`${task.id}: poređenje stepena (BigInt sameBase)`);
        }
      }
    } else if (task.archetype === 'BR-N5-3') {
      if (m.variant === 'countIntegers') {
        let cnt = 0;
        for (let z = -20; z <= 20; z += 1) {
          if (z > -Math.sqrt(m.m) && z < Math.sqrt(m.n)) cnt += 1;
        }
        if (cnt !== m.count) oracleViolations.push(`${task.id}: prebrojavanje celih brojeva`);
      } else if (m.variant === 'shiftBound') {
        const val = m.a + m.sign * Math.sqrt(m.n);
        if (Math.floor(val) !== m.lower) oracleViolations.push(`${task.id}: ograničenje izraza a ± √n`);
      }
    }
  }

  check(
    'Higijena svih 1 800 brojevi-advanced zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred %, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u brojevi-advanced (900 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    `Svi NUM zadaci u brojevi-advanced (900 primeraka, viđene jedinice: ${[...seenUnits].sort().join(', ')}): prihvataju čist broj i jedinice, odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu`,
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni matematički orakl MA.3.1 (BR-N1..BR-N5, 1 800/1 800): koreni/racionalisanje/|a−√b|, uzastopni procenti/smese/kamata, složena proporcionalnost/česme, deljivost/NZS/poslednja cifra/cifre i BigInt poređenje stepena',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    'Ćirilična transliteracija svih 1 800 brojevi-advanced zadataka: 0 zaostalih [[ ]]',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 20. FAZA 2 STRES-TEST (MA.3.2): 1 800 ZADATAKA ZA ALGEBRA-ADVANCED.JS
// ============================================================================
section('20. Faza 2 stres-test (MA.3.2): 1 800 zadataka za algebra-advanced.js (18 arhetipova × 100)');
{
  const algebraAdvCodeNoComments = stripJsComments(readText('assets/js/tasks/algebra-advanced.js'));
  check(
    'algebra-advanced.js ne koristi .toFixed() u izvršnom kodu',
    !/\.toFixed\s*\(/.test(algebraAdvCodeNoComments),
    'Pronađeno .toFixed( u assets/js/tasks/algebra-advanced.js'
  );

  const expectedArchs = [
    'AF-N1-1', 'AF-N1-2', 'AF-N1-3', 'AF-N1-4',
    'AF-N2-1', 'AF-N2-2', 'AF-N2-3', 'AF-N2-4',
    'AF-N3-1', 'AF-N3-2', 'AF-N3-3',
    'AF-N4-1', 'AF-N4-2', 'AF-N4-3', 'AF-N4-4',
    'AF-N5-1', 'AF-N5-2', 'AF-N5-3'
  ];
  const actualArchs = ALL_ALGEBRA_ADVANCED_GENERATORS.map((g) => g.archetype);
  const mc4Count = ALL_ALGEBRA_ADVANCED_GENERATORS.filter((g) => g.kind === 'mc4').length;
  const numCount = ALL_ALGEBRA_ADVANCED_GENERATORS.filter((g) => g.kind === 'num').length;
  check(
    'ALGEBRA_ADVANCED_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (AF-N1-1..AF-N5-3: 8 mc4 + 10 num)',
    Object.keys(ALGEBRA_ADVANCED_GENERATORS).length === 5 &&
      ALL_ALGEBRA_ADVANCED_GENERATORS.length === 18 &&
      mc4Count === 8 &&
      numCount === 10 &&
      expectedArchs.every((a) => actualArchs.includes(a)),
    `Teme=${Object.keys(ALGEBRA_ADVANCED_GENERATORS).length}, ukupno=${ALL_ALGEBRA_ADVANCED_GENERATORS.length}, mc4=${mc4Count}, num=${numCount}`
  );

  const algebraAdvTasks = [];
  for (const gen of ALL_ALGEBRA_ADVANCED_GENERATORS) {
    for (let i = 0; i < 100; i += 1) {
      algebraAdvTasks.push(gen.generate());
    }
  }

  check(
    `Stres-test generisao tačno ${algebraAdvTasks.length} zadataka za algebra-advanced.js (ukupno 21 600 zadataka kroz svih 12 aktivnih modula)`,
    algebraAdvTasks.length === 1800
  );

  const { buildTaskVisualNode } = await import(pathToFileURL(path.join(ROOT, 'assets/js/practice-ui.js')).href);

  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const svgViolations = [];
  const seenUnits = new Set();
  let multiLineSvgChecked = 0;

  for (let tIdx = 0; tIdx < algebraAdvTasks.length; tIdx += 1) {
    const task = algebraAdvTasks[tIdx];
    const texts = [
      ['prompt', task.prompt],
      ['hint', task.hint],
      ['answer.display', task.answer?.display],
      ...(task.steps || []).map((s, i) => [`steps[${i}]`, s]),
      ...(task.options || []).flatMap((o, i) => [
        [`options[${i}].label`, o.label],
        [`options[${i}].mistakeNote`, o.mistakeNote || '']
      ])
    ];

    for (const [fld, val] of texts) {
      if (typeof val !== 'string') {
        hygieneViolations.push(`${task.id}.${fld}: nije string`);
        continue;
      }
      if (/\b(?:NaN|undefined|Infinity)\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: NaN/undefined`);
      if (/[−-]0(?![,\d])/.test(val)) hygieneViolations.push(`${task.id}.${fld}: −0`);
      if (/\b\d+\.\d+\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: engleska tačka (${val})`);
      if (/\+\s*−/.test(val)) hygieneViolations.push(`${task.id}.${fld}: dupli znak + − (${val})`);
      if (hasUnbalancedBrackets(val)) hygieneViolations.push(`${task.id}.${fld}: neuravnotežene [[ ]]`);
      if (EMOJI_REGEX.test(val)) hygieneViolations.push(`${task.id}.${fld}: emodži`);

      const cyr = t(val, 'cyrl');
      if (cyr.includes('[[') || cyr.includes(']]')) {
        cyrillicViolations.push(`${task.id}.${fld}: zaostale [[ ]] posle t()`);
      }
    }

    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        if (labels.size !== 4) mc4Violations.push(`${task.id}: duplirane labele`);
        if (!checkTaskAnswer(task, task.correctOptionId).isCorrect) {
          mc4Violations.push(`${task.id}: tačna opcija nije prošla checkTaskAnswer`);
        }
        for (const o of task.options) {
          if (o.id === task.correctOptionId) continue;
          const res = checkTaskAnswer(task, o.id);
          if (res.isCorrect || !res.feedback || res.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: neispravan distraktor ${o.id}`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: placeholder="${task.inputPlaceholder}"`);
      }
      const disp = task.answer?.display;
      const unit = task.answer?.unit || '';
      if (unit) seenUnits.add(unit);
      if (!checkTaskAnswer(task, disp).isCorrect) {
        numViolations.push(`${task.id}: odbijen display "${disp}"`);
      }
      const asciiMinus = disp.replace(/−/g, '-').replace(/\s+/g, '');
      if (!checkTaskAnswer(task, asciiMinus).isCorrect) {
        numViolations.push(`${task.id}: odbijen ASCII "${asciiMinus}"`);
      }
      if (unit && !checkTaskAnswer(task, `${asciiMinus} ${unit}`).isCorrect) {
        numViolations.push(`${task.id}: odbijen unos sa jedinicom "${asciiMinus} ${unit}"`);
      }
      if (checkTaskAnswer(task, String(task.answer.numericValue + 1)).isCorrect) {
        numViolations.push(`${task.id}: prihvaćen pogrešan broj`);
      }
      for (const bad of ['', '-', 'abc', ...(unit ? [unit] : [])]) {
        const rBad = checkTaskAnswer(task, bad);
        if (rBad.isCorrect || !rBad.invalidFormat) {
          numViolations.push(`${task.id}: "${bad}" nije vratio invalidFormat`);
        }
      }
    }

    // Nezavisni algebarski orakl za svih 18 arhetipova MA.3.2
    const m = task.meta || {};
    if (task.archetype === 'AF-N1-1') {
      const direct = (m.x0 + m.a) * (m.x0 + m.a) - (m.x0 - m.b) * (m.x0 + m.b);
      if (direct !== m.ans) oracleViolations.push(`${task.id}: uprošćavanje ${direct} != ${m.ans}`);
    } else if (task.archetype === 'AF-N1-4') {
      const expected = m.askSqDiff ? m.S * m.S - 4 * m.P : m.S * m.S - 2 * m.P;
      if (expected !== m.ans) oracleViolations.push(`${task.id}: identitet a²+b²/(a-b)²`);
    } else if (task.archetype === 'AF-N2-1') {
      if (m.variant === 'meetSpeed' && (m.v1 + m.v2) * m.t !== m.D) oracleViolations.push(`${task.id}: susret`);
      if (m.variant === 'catchUpTime' && m.v2 * m.T !== m.v1 * (m.T + m.t0)) oracleViolations.push(`${task.id}: sustizanje`);
    } else if (task.archetype === 'AF-N2-2') {
      if (m.dad !== m.m * m.son || m.dad + m.k !== m.n * (m.son + m.k)) oracleViolations.push(`${task.id}: godine`);
    } else if (task.archetype === 'AF-N2-3') {
      if (m.variant === 'tickets' && (m.x + m.y !== m.totalCount || m.p1 * m.x + m.p2 * m.y !== m.totalCost)) {
        oracleViolations.push(`${task.id}: ulaznice sistem`);
      }
      if (m.variant === 'quizPoints' && m.a * m.correct - m.b * (m.N - m.correct) !== m.score) {
        oracleViolations.push(`${task.id}: bodovi test`);
      }
    } else if (task.archetype === 'AF-N3-1') {
      if (m.k1 * m.xEq + m.n1 !== m.k2 * m.xEq + m.n2) oracleViolations.push(`${task.id}: tarife presek`);
    } else if (task.archetype === 'AF-N3-2') {
      if (m.k1 * m.x0 + m.n1 !== m.y0 || m.k2 * m.x0 + m.n2 !== m.y0) oracleViolations.push(`${task.id}: presek 2 prave`);
      if (!task.visual || task.visual.type !== 'coordinate-plane' || !Array.isArray(task.visual.lines) || task.visual.lines.length !== 2) {
        svgViolations.push(`${task.id}: nedostaje coordinate-plane sa 2 prave`);
      } else if (tIdx % 10 === 0) {
        const prevDoc = globalThis.document;
        const makeSvgNode = (tag) => ({
          tagName: tag,
          attrs: {},
          children: [],
          textContent: '',
          setAttribute(k, v) { this.attrs[k] = String(v); },
          appendChild(c) { this.children.push(c); return c; },
          append(...cs) { this.children.push(...cs); }
        });
        globalThis.document = {
          createElement: (tag) => makeSvgNode(tag),
          createElementNS: (_ns, tag) => makeSvgNode(tag)
        };
        try {
          for (const scr of ['latn', 'cyrl']) {
            for (const sol of [false, true]) {
              const svg = buildTaskVisualNode(task, scr, sol);
              if (!svg) svgViolations.push(`${task.id}: buildTaskVisualNode vratio null`);
              else {
                const walk = (node) => {
                  for (const [k, v] of Object.entries(node.attrs || {})) {
                    if (/NaN|undefined/.test(v)) svgViolations.push(`${task.id}: SVG attr ${k}=${v}`);
                  }
                  for (const ch of node.children || []) walk(ch);
                };
                walk(svg);
                multiLineSvgChecked += 1;
              }
            }
          }
        } catch (err) {
          svgViolations.push(`${task.id}: THROW ${err.message}`);
        } finally {
          globalThis.document = prevDoc;
        }
      }
    } else if (task.archetype === 'AF-N3-3') {
      if (m.k && m.x2 && m.ans * m.x2 !== m.k) oracleViolations.push(`${task.id}: obrnuta proporcionalnost`);
    } else if (task.archetype === 'AF-N4-1') {
      if (m.variant === 'parallelParam' && m.a * m.m + m.b !== m.k) oracleViolations.push(`${task.id}: parametar paralelnosti`);
      if (m.variant === 'pointParam' && m.m * m.x0 + m.n !== m.y0) oracleViolations.push(`${task.id}: parametar tačke`);
    } else if (task.archetype === 'AF-N4-2') {
      if (m.k * m.x0 + m.n !== m.y0 || m.n === m.nGiven) oracleViolations.push(`${task.id}: paralelna kroz tačku`);
    } else if (task.archetype === 'AF-N4-3') {
      if (m.aAns * m.b2 !== m.a2 * m.b1 || m.c1 * m.mult === m.c2) oracleViolations.push(`${task.id}: sistem bez rešenja`);
    } else if (task.archetype === 'AF-N4-4') {
      if (m.variant === 'areaParam' && m.n * m.n !== 2 * Math.abs(m.k) * m.P) oracleViolations.push(`${task.id}: površina trougla`);
      if (m.variant === 'zeroParam' && m.a * m.x0 + 2 * m.m - m.b !== 0) oracleViolations.push(`${task.id}: nula sa parametrom`);
    } else if (task.archetype === 'AF-N5-2') {
      const checkInts = [];
      for (let x = -20; x <= 20; x += 1) {
        const v = m.a * x + m.b;
        if ((m.leftStrict ? v > m.A : v >= m.A) && (m.rightStrict ? v < m.B : v <= m.B)) checkInts.push(x);
      }
      const expected = m.askSum ? checkInts.reduce((a, b) => a + b, 0) : checkInts.length;
      if (expected !== m.ans) oracleViolations.push(`${task.id}: dvostruka nejednačina`);
    } else if (task.archetype === 'AF-N5-3') {
      const expectedLo = m.loStrict ? m.lo + 1 : m.lo;
      const expectedHi = m.hiStrict ? m.hi - 1 : m.hi;
      if (m.ansArr[0] !== expectedLo || m.ansArr[m.ansArr.length - 1] !== expectedHi) {
        oracleViolations.push(`${task.id}: skup celih rešenja sistema`);
      }
    }
  }

  check(
    'Higijena svih 1 800 algebra-advanced zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 duplih znakova (+ −), 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u algebra-advanced (800 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    `Svi NUM zadaci u algebra-advanced (1 000 primeraka, viđene jedinice: ${[...seenUnits].sort().join(', ')}): prihvataju čist broj i jedinice, odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu`,
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni algebarski orakl MA.3.2 (AF-N1..AF-N5, 1 800/1 800): formule/identiteti, kretanje/godine/sistemi, tarife/presek 2 prave/proporcionalnost, parametri (paralelnost/bez rešenja/površina) i celobrojne nejednačine',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    `SVG smoke-test za dvostruki coordinate-plane grafik (AF-N3-2, ${multiLineSvgChecked} rendera Lat+Ћир × showSolution): 0 izuzetaka, 0 NaN`,
    svgViolations.length === 0 && multiLineSvgChecked >= 40,
    svgViolations.slice(0, 8).join('; ')
  );

  check(
    'Ćirilična transliteracija svih 1 800 algebra-advanced zadataka: 0 zaostalih [[ ]]',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 21. FAZA 2 STRES-TEST (MA.3.3): 1 800 ZADATAKA ZA GEOMETRIJA-ADVANCED.JS
// ============================================================================
section('21. Faza 2 stres-test (MA.3.3): 1 800 zadataka za geometrija-advanced.js (18 arhetipova × 100)');
{
  const geoAdvCodeNoComments = stripJsComments(readText('assets/js/tasks/geometrija-advanced.js'));
  check(
    'geometrija-advanced.js ne koristi .toFixed() u izvršnom kodu',
    !/\.toFixed\s*\(/.test(geoAdvCodeNoComments),
    'Pronađeno .toFixed( u assets/js/tasks/geometrija-advanced.js'
  );

  const expectedArchs = [
    'GEO-N1-1', 'GEO-N1-2', 'GEO-N1-3', 'GEO-N1-4',
    'GEO-N2-1', 'GEO-N2-2', 'GEO-N2-3', 'GEO-N2-4',
    'GEO-N3-1', 'GEO-N3-2', 'GEO-N3-3',
    'GEO-N4-1', 'GEO-N4-2', 'GEO-N4-3', 'GEO-N4-4',
    'GEO-N5-1', 'GEO-N5-2', 'GEO-N5-3'
  ];
  const actualArchs = ALL_GEOMETRIJA_ADVANCED_GENERATORS.map((g) => g.archetype);
  const mc4Count = ALL_GEOMETRIJA_ADVANCED_GENERATORS.filter((g) => g.kind === 'mc4').length;
  const numCount = ALL_GEOMETRIJA_ADVANCED_GENERATORS.filter((g) => g.kind === 'num').length;
  check(
    'GEOMETRIJA_ADVANCED_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (GEO-N1-1..GEO-N5-3: 8 mc4 + 10 num)',
    Object.keys(GEOMETRIJA_ADVANCED_GENERATORS).length === 5 &&
      ALL_GEOMETRIJA_ADVANCED_GENERATORS.length === 18 &&
      mc4Count === 8 &&
      numCount === 10 &&
      expectedArchs.every((a) => actualArchs.includes(a)),
    `Teme=${Object.keys(GEOMETRIJA_ADVANCED_GENERATORS).length}, ukupno=${ALL_GEOMETRIJA_ADVANCED_GENERATORS.length}, mc4=${mc4Count}, num=${numCount}`
  );

  const geoAdvTasks = [];
  for (const gen of ALL_GEOMETRIJA_ADVANCED_GENERATORS) {
    for (let i = 0; i < 100; i += 1) {
      geoAdvTasks.push(gen.generate());
    }
  }

  check(
    `Stres-test generisao tačno ${geoAdvTasks.length} zadataka za geometrija-advanced.js (ukupno 23 400 zadataka kroz svih 13 aktivnih modula)`,
    geoAdvTasks.length === 1800
  );

  const { buildTaskVisualNode } = await import(pathToFileURL(path.join(ROOT, 'assets/js/practice-ui.js')).href);

  // Nezavisni 3D simulator savijanja mreže kocke za GEO-N5-2
  function simulateCubeNetFold(cells) {
    if (!Array.isArray(cells) || cells.length !== 6) return null;
    const byPos = new Map(cells.map((c) => [`${c.col},${c.row}`, c]));
    const neg = (v) => [-v[0], -v[1], -v[2]];
    const start = cells[0];
    // Početno: normala n = (0,0,-1), lokalni istok e = (1,0,0), lokalni jug s = (0,1,0)
    const visited = new Map([[start.label, { n: [0, 0, -1], e: [1, 0, 0], s: [0, 1, 0], cell: start }]]);
    const queue = [start.label];
    while (queue.length > 0) {
      const curLbl = queue.shift();
      const { n, e, s, cell } = visited.get(curLbl);
      const dirs = [
        { dc: 1, dr: 0, next: () => ({ n: e, e: neg(n), s }) },
        { dc: -1, dr: 0, next: () => ({ n: neg(e), e: n, s }) },
        { dc: 0, dr: 1, next: () => ({ n: s, e, s: neg(n) }) },
        { dc: 0, dr: -1, next: () => ({ n: neg(s), e, s: n }) }
      ];
      for (const d of dirs) {
        const nb = byPos.get(`${cell.col + d.dc},${cell.row + d.dr}`);
        if (nb && !visited.has(nb.label)) {
          visited.set(nb.label, { ...d.next(), cell: nb });
          queue.push(nb.label);
        }
      }
    }
    if (visited.size !== 6) return null;
    const normals = new Map();
    const normalKeys = new Set();
    for (const [lbl, st] of visited.entries()) {
      normals.set(lbl, st.n);
      normalKeys.add(st.n.join(','));
    }
    return normalKeys.size === 6 ? normals : null;
  }

  // Nezavisne 3D koordinate temena kocke ABCDA₁B₁C₁D₁ za GEO-N5-1
  const CUBE_VERTS = {
    A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0],
    'A₁': [0, 0, 1], 'B₁': [1, 0, 1], 'C₁': [1, 1, 1], 'D₁': [0, 1, 1]
  };
  function parseCubeEdge(edgeStr) {
    const tokens = edgeStr.match(/[A-D]₁?/g);
    if (!tokens || tokens.length !== 2) return null;
    const p1 = CUBE_VERTS[tokens[0]];
    const p2 = CUBE_VERTS[tokens[1]];
    if (!p1 || !p2) return null;
    return { v1: tokens[0], v2: tokens[1], dir: [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]] };
  }
  function areEdgesSkew(e1Str, e2Str) {
    const e1 = parseCubeEdge(e1Str);
    const e2 = parseCubeEdge(e2Str);
    if (!e1 || !e2) return false;
    // Zajedničko teme -> seku se
    if (e1.v1 === e2.v1 || e1.v1 === e2.v2 || e1.v2 === e2.v1 || e1.v2 === e2.v2) return false;
    // Paralelni vektori pravca (cross product === 0)
    const cx = e1.dir[1] * e2.dir[2] - e1.dir[2] * e2.dir[1];
    const cy = e1.dir[2] * e2.dir[0] - e1.dir[0] * e2.dir[2];
    const cz = e1.dir[0] * e2.dir[1] - e1.dir[1] * e2.dir[0];
    return cx !== 0 || cy !== 0 || cz !== 0;
  }

  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const svgViolations = [];
  const seenUnits = new Set();
  const seenSpaceModes = new Set();
  let svgRenderedCount = 0;

  for (let tIdx = 0; tIdx < geoAdvTasks.length; tIdx += 1) {
    const task = geoAdvTasks[tIdx];
    const texts = [
      ['prompt', task.prompt],
      ['hint', task.hint],
      ['answer.display', task.answer?.display],
      ...(task.steps || []).map((s, i) => [`steps[${i}]`, s]),
      ...(task.options || []).flatMap((o, i) => [
        [`options[${i}].label`, o.label],
        [`options[${i}].mistakeNote`, o.mistakeNote || '']
      ])
    ];

    for (const [fld, val] of texts) {
      if (typeof val !== 'string') {
        hygieneViolations.push(`${task.id}.${fld}: nije string`);
        continue;
      }
      if (/\b(?:NaN|undefined|Infinity)\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: NaN/undefined`);
      if (/[−-]0(?![,\d])/.test(val)) hygieneViolations.push(`${task.id}.${fld}: −0`);
      if (/\b\d+\.\d+\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: engleska tačka (${val})`);
      if (/\d\s+°(?!C)/.test(val)) hygieneViolations.push(`${task.id}.${fld}: razmak ispred ° (${val})`);
      if (hasUnbalancedBrackets(val)) hygieneViolations.push(`${task.id}.${fld}: neuravnotežene [[ ]]`);
      if (EMOJI_REGEX.test(val)) hygieneViolations.push(`${task.id}.${fld}: emodži`);

      const cyr = t(val, 'cyrl');
      if (cyr.includes('[[') || cyr.includes(']]')) {
        cyrillicViolations.push(`${task.id}.${fld}: zaostale [[ ]] posle t()`);
      }
    }

    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        if (labels.size !== 4) mc4Violations.push(`${task.id}: duplirane labele`);
        if (!checkTaskAnswer(task, task.correctOptionId).isCorrect) {
          mc4Violations.push(`${task.id}: tačna opcija nije prošla checkTaskAnswer`);
        }
        for (const o of task.options) {
          if (o.id === task.correctOptionId) continue;
          const res = checkTaskAnswer(task, o.id);
          if (res.isCorrect || !res.feedback || res.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: neispravan distraktor ${o.id}`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: placeholder="${task.inputPlaceholder}"`);
      }
      const disp = task.answer?.display;
      const unit = task.answer?.unit || '';
      if (unit) seenUnits.add(unit);
      if (!checkTaskAnswer(task, disp).isCorrect) {
        numViolations.push(`${task.id}: odbijen display "${disp}"`);
      }
      const asciiMinus = disp.replace(/−/g, '-').replace(/\s+/g, '');
      if (!checkTaskAnswer(task, asciiMinus).isCorrect) {
        numViolations.push(`${task.id}: odbijen ASCII "${asciiMinus}"`);
      }
      if (unit && !checkTaskAnswer(task, `${asciiMinus} ${unit}`).isCorrect) {
        numViolations.push(`${task.id}: odbijen unos sa jedinicom "${asciiMinus} ${unit}"`);
      }
      if (checkTaskAnswer(task, String(task.answer.numericValue + 1)).isCorrect) {
        numViolations.push(`${task.id}: prihvaćen pogrešan broj`);
      }
      for (const bad of ['', '-', 'abc', ...(unit ? [unit] : [])]) {
        const rBad = checkTaskAnswer(task, bad);
        if (rBad.isCorrect || !rBad.invalidFormat) {
          numViolations.push(`${task.id}: "${bad}" nije vratio invalidFormat`);
        }
      }
    }

    // Nezavisni geometrijski orakl za svih 18 arhetipova MA.3.3
    const m = task.meta || {};
    if (task.archetype === 'GEO-N1-1') {
      if (Math.abs(m.x2 - m.x1) !== m.dx || Math.abs(m.y2 - m.y1) !== m.dy || m.dx * m.dx + m.dy * m.dy !== m.d * m.d) {
        oracleViolations.push(`${task.id}: rastojanje tačaka`);
      }
    } else if (task.archetype === 'GEO-N1-2') {
      if (m.variant === 'rightTrapPerim' && (m.a - m.b !== m.dx || m.dx * m.dx + m.h * m.h !== m.c * m.c || m.a + m.b + m.h + m.c !== m.perim)) {
        oracleViolations.push(`${task.id}: pravougli trapez`);
      }
      if (m.variant === 'isoTrapDiag' && (2 * m.m !== m.a + m.b || m.m * m.m + m.h * m.h !== m.d * m.d)) {
        oracleViolations.push(`${task.id}: jednakokraki trapez dijagonala`);
      }
    } else if (task.archetype === 'GEO-N1-3') {
      if (m.variant === 'hypHeight' && (m.a * m.a + m.b * m.b !== m.c * m.c || m.a * m.b !== m.c * m.hc)) {
        oracleViolations.push(`${task.id}: visina na hipotenuzu`);
      }
      if (m.variant === 'doublePyth' && (m.x1 * m.x1 + m.h * m.h !== m.a * m.a || m.x2 * m.x2 + m.h * m.h !== m.b * m.b || m.x1 + m.x2 !== m.baseC)) {
        oracleViolations.push(`${task.id}: dvostruka Pitagora`);
      }
    } else if (task.archetype === 'GEO-N1-4') {
      if (m.variant === 'rightIncircle' && (m.a * m.a + m.b * m.b !== m.c * m.c || 2 * m.r !== m.a + m.b - m.c)) {
        oracleViolations.push(`${task.id}: upisana kružnica pravouglog trougla`);
      }
      if (m.variant === 'equilateralCircle' && m.ansCoeff !== (m.askR ? m.a / 3 : m.a / 6)) {
        oracleViolations.push(`${task.id}: kružnice jednakostraničnog trougla`);
      }
    } else if (task.archetype === 'GEO-N2-1') {
      if (m.halfT * m.halfT + m.d * m.d !== m.r * m.r || m.fullT !== 2 * m.halfT || task.answer.numericValue !== (m.askChord ? m.fullT : m.d)) {
        oracleViolations.push(`${task.id}: tetiva i rastojanje od centra`);
      }
    } else if (task.archetype === 'GEO-N2-2') {
      if (m.variant === 'cyclicRatio' && (m.alpha + m.gamma !== 180 || m.alpha * m.q !== m.gamma * m.p)) {
        oracleViolations.push(`${task.id}: tetivni četvorougao`);
      }
      if (m.variant === 'tangentTrap' && (2 * m.leg !== m.a + m.b || m.perim !== 2 * (m.a + m.b))) {
        oracleViolations.push(`${task.id}: tangentni trapez`);
      }
    } else if (task.archetype === 'GEO-N2-3') {
      if (m.variant === 'euclidHeight' && m.h * m.h !== m.p * m.q) oracleViolations.push(`${task.id}: Euklidova teorema`);
      if (m.variant === 'trapDiags' && m.oa * m.b !== m.a * m.oc) oracleViolations.push(`${task.id}: sličnost dijagonala trapeza`);
    } else if (task.archetype === 'GEO-N2-4') {
      if (m.phi + m.central !== 180 || 2 * m.periph !== m.central || m.ans !== (m.askPeriph ? m.periph : m.central)) {
        oracleViolations.push(`${task.id}: tangente i uglovi kružnice`);
      }
    } else if (task.archetype === 'GEO-N3-1') {
      if (m.variant === 'coneAxial' && (m.r * m.r + m.H * m.H !== m.s * m.s || m.area !== m.r * m.H)) {
        oracleViolations.push(`${task.id}: osni presek kupe`);
      }
      if (m.variant === 'cylinderAxial' && (m.diam !== 2 * m.r || m.diam * m.diam + m.H * m.H !== m.D * m.D || m.area !== m.diam * m.H)) {
        oracleViolations.push(`${task.id}: osni presek valjka`);
      }
    } else if (task.archetype === 'GEO-N3-2') {
      if (m.variant === 'cubeDiagSec' && m.a2 !== m.a * m.a) oracleViolations.push(`${task.id}: dijagonalni presek kocke`);
      if (m.variant === 'prismDiagSec' && m.prod !== m.a * m.H) oracleViolations.push(`${task.id}: dijagonalni presek prizme`);
    } else if (task.archetype === 'GEO-N3-3') {
      if (m.ans * m.q * m.q !== m.B * m.p * m.p) oracleViolations.push(`${task.id}: poprečni presek k²`);
    } else if (task.archetype === 'GEO-N4-1') {
      if (m.a * m.a + m.b * m.b + m.c * m.c !== m.D * m.D || task.answer.numericValue !== (m.askHeight ? m.c : m.D)) {
        oracleViolations.push(`${task.id}: prostorna dijagonala kvadra`);
      }
    } else if (task.archetype === 'GEO-N4-2') {
      if (task.answer.display !== `[[${m.a}√3 cm]]`) oracleViolations.push(`${task.id}: prostorna dijagonala kocke`);
    } else if (task.archetype === 'GEO-N4-3') {
      if (m.a !== 2 * m.halfA || m.H * m.H + m.halfA * m.halfA !== m.h * m.h || task.answer.numericValue !== (m.askH ? m.H : m.h)) {
        oracleViolations.push(`${task.id}: apotema piramide`);
      }
    } else if (task.archetype === 'GEO-N4-4') {
      if (m.r * m.r + m.H * m.H !== m.s * m.s || task.answer.numericValue !== (m.askTarget === 's' ? m.s : m.r)) {
        oracleViolations.push(`${task.id}: izvodnica kupe`);
      }
    } else if (task.archetype === 'GEO-N5-1') {
      if (!areEdgesSkew(m.edge, m.skew) || areEdgesSkew(m.edge, m.parallel1) || areEdgesSkew(m.edge, m.parallel2) || areEdgesSkew(m.edge, m.intersect)) {
        oracleViolations.push(`${task.id}: mimoilazne ivice (${m.edge} vs ${m.skew})`);
      }
    } else if (task.archetype === 'GEO-N5-2') {
      const normals = simulateCubeNetFold(task.visual?.cells);
      if (!normals) {
        oracleViolations.push(`${task.id}: mreža kocke (${m.netName}) se ne savija u validnu kocku`);
      } else {
        const nT = normals.get(m.target);
        const nO = normals.get(m.opposite);
        const dot = nT && nO ? nT[0] * nO[0] + nT[1] * nO[1] + nT[2] * nO[2] : 0;
        if (dot !== -1) {
          oracleViolations.push(`${task.id}: u mreži ${m.netName}, ${m.opposite} nije naspram ${m.target} (dot=${dot})`);
        }
      }
    } else if (task.archetype === 'GEO-N5-3') {
      if (m.variant === 'cubeNetPerim' && m.perim !== 14 * m.a) oracleViolations.push(`${task.id}: obim mreže kocke`);
      if (m.variant === 'cylinderNetRadius' && m.widthPi !== 2 * m.r) oracleViolations.push(`${task.id}: omotač valjka`);
    }

    // SVG smoke-test za geo-space-section (sva 4 moda), geo-cube-net-labels i coordinate-plane
    if (task.visual && tIdx % 10 === 0) {
      if (task.visual.type === 'geo-space-section') seenSpaceModes.add(task.visual.mode);
      const prevDoc = globalThis.document;
      const makeSvgNode = (tag) => ({
        tagName: tag,
        attrs: {},
        children: [],
        textContent: '',
        setAttribute(k, v) { this.attrs[k] = String(v); },
        appendChild(c) { this.children.push(c); return c; },
        append(...cs) { this.children.push(...cs); }
      });
      globalThis.document = {
        createElement: (tag) => makeSvgNode(tag),
        createElementNS: (_ns, tag) => makeSvgNode(tag)
      };
      try {
        for (const scr of ['latn', 'cyrl']) {
          for (const sol of [false, true]) {
            const svg = task.visual.type.startsWith('geo-')
              ? buildGeometryVisualSvg(task.visual, scr, sol)
              : buildTaskVisualNode(task, scr, sol);
            if (!svg) {
              svgViolations.push(`${task.id}: SVG renderer vratio null za ${task.visual.type}`);
            } else {
              const walk = (node) => {
                for (const [k, v] of Object.entries(node.attrs || {})) {
                  if (/NaN|undefined/.test(v)) svgViolations.push(`${task.id}: SVG attr ${k}=${v}`);
                }
                for (const ch of node.children || []) walk(ch);
              };
              walk(svg);
              svgRenderedCount += 1;
            }
          }
        }
      } catch (err) {
        svgViolations.push(`${task.id}: THROW ${err.message}`);
      } finally {
        globalThis.document = prevDoc;
      }
    }
  }

  check(
    'Higijena svih 1 800 geometrija-advanced zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred °, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u geometrija-advanced (800 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    `Svi NUM zadaci u geometrija-advanced (1 000 primeraka, viđene jedinice: ${[...seenUnits].sort().join(', ')}): prihvataju čist broj i jedinice, odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu`,
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni geometrijski orakl MA.3.3 (GEO-N1..GEO-N5, 1 800/1 800): koordinatna/višestepena Pitagora, tetive/tangente/Euklid/sličnost, preseci tela, prostorna Pitagora, 3D mimoilaznost i 3D simulator savijanja mreže kocke',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    `SVG smoke-test za geo-space-section (sva 4 moda: ${[...seenSpaceModes].sort().join(', ')}), geo-cube-net-labels i coordinate-plane (${svgRenderedCount} rendera Lat+Ћир × showSolution): 0 izuzetaka, 0 NaN`,
    svgViolations.length === 0 && seenSpaceModes.size === 4 && svgRenderedCount >= 240,
    svgViolations.slice(0, 8).join('; ') || `seenModes=${[...seenSpaceModes].join(',')}, count=${svgRenderedCount}`
  );

  check(
    'Ćirilična transliteracija svih 1 800 geometrija-advanced zadataka: 0 zaostalih [[ ]]',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 22. FAZA 2 STRES-TEST (MA.3.4): 1 800 ZADATAKA ZA MERENJE-ADVANCED.JS
// ============================================================================
section('22. Faza 2 stres-test (MA.3.4): 1 800 zadataka za merenje-advanced.js (18 arhetipova × 100)');
{
  const merAdvCodeNoComments = stripJsComments(readText('assets/js/tasks/merenje-advanced.js'));
  check(
    'merenje-advanced.js ne koristi .toFixed() u izvršnom kodu',
    !/\.toFixed\s*\(/.test(merAdvCodeNoComments),
    'Pronađeno .toFixed( u assets/js/tasks/merenje-advanced.js'
  );

  const expectedArchs = [
    'MER-N1-1', 'MER-N1-2', 'MER-N1-3', 'MER-N1-4',
    'MER-N2-1', 'MER-N2-2', 'MER-N2-3',
    'MER-N3-1', 'MER-N3-2', 'MER-N3-3', 'MER-N3-4',
    'MER-N4-1', 'MER-N4-2', 'MER-N4-3', 'MER-N4-4',
    'MER-N5-1', 'MER-N5-2', 'MER-N5-3'
  ];
  const actualArchs = ALL_MERENJE_ADVANCED_GENERATORS.map((g) => g.archetype);
  const mc4Count = ALL_MERENJE_ADVANCED_GENERATORS.filter((g) => g.kind === 'mc4').length;
  const numCount = ALL_MERENJE_ADVANCED_GENERATORS.filter((g) => g.kind === 'num').length;
  check(
    'MERENJE_ADVANCED_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (MER-N1-1..MER-N5-3: 8 mc4 + 10 num)',
    Object.keys(MERENJE_ADVANCED_GENERATORS).length === 5 &&
      ALL_MERENJE_ADVANCED_GENERATORS.length === 18 &&
      mc4Count === 8 &&
      numCount === 10 &&
      expectedArchs.every((a) => actualArchs.includes(a)),
    `Teme=${Object.keys(MERENJE_ADVANCED_GENERATORS).length}, ukupno=${ALL_MERENJE_ADVANCED_GENERATORS.length}, mc4=${mc4Count}, num=${numCount}`
  );

  const merAdvTasks = [];
  for (const gen of ALL_MERENJE_ADVANCED_GENERATORS) {
    for (let i = 0; i < 100; i += 1) {
      merAdvTasks.push(gen.generate());
    }
  }

  check(
    `Stres-test generisao tačno ${merAdvTasks.length} zadataka za merenje-advanced.js (ukupno 25 200 zadataka kroz svih 14 aktivnih modula)`,
    merAdvTasks.length === 1800
  );

  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const svgViolations = [];
  const seenUnits = new Set();
  const seenRevModes = new Set();
  const seenLiqModes = new Set();
  let svgRenderedCount = 0;

  for (let tIdx = 0; tIdx < merAdvTasks.length; tIdx += 1) {
    const task = merAdvTasks[tIdx];
    const texts = [
      ['prompt', task.prompt],
      ['hint', task.hint],
      ['answer.display', task.answer?.display],
      ...(task.steps || []).map((s, i) => [`steps[${i}]`, s]),
      ...(task.options || []).flatMap((o, i) => [
        [`options[${i}].label`, o.label],
        [`options[${i}].mistakeNote`, o.mistakeNote || '']
      ])
    ];

    for (const [fld, val] of texts) {
      if (typeof val !== 'string') {
        hygieneViolations.push(`${task.id}.${fld}: nije string`);
        continue;
      }
      if (/\b(?:NaN|undefined|Infinity)\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: NaN/undefined`);
      if (/[−-]0(?![,\d])/.test(val)) hygieneViolations.push(`${task.id}.${fld}: −0`);
      if (/\b\d+\.\d+\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: engleska tačka (${val})`);
      if (/\d\s+%/.test(val)) hygieneViolations.push(`${task.id}.${fld}: razmak ispred % (${val})`);
      if (hasUnbalancedBrackets(val)) hygieneViolations.push(`${task.id}.${fld}: neuravnotežene [[ ]]`);
      if (EMOJI_REGEX.test(val)) hygieneViolations.push(`${task.id}.${fld}: emodži`);

      const cyr = t(val, 'cyrl');
      if (cyr.includes('[[') || cyr.includes(']]')) {
        cyrillicViolations.push(`${task.id}.${fld}: zaostale [[ ]] posle t()`);
      }
    }

    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        if (labels.size !== 4) mc4Violations.push(`${task.id}: duplirane labele`);
        if (!checkTaskAnswer(task, task.correctOptionId).isCorrect) {
          mc4Violations.push(`${task.id}: tačna opcija nije prošla checkTaskAnswer`);
        }
        for (const o of task.options) {
          if (o.id === task.correctOptionId) continue;
          const res = checkTaskAnswer(task, o.id);
          if (res.isCorrect || !res.feedback || res.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: neispravan distraktor ${o.id}`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: placeholder="${task.inputPlaceholder}"`);
      }
      const disp = task.answer?.display;
      const unit = task.answer?.unit || '';
      if (unit) seenUnits.add(unit);
      if (!checkTaskAnswer(task, disp).isCorrect) {
        numViolations.push(`${task.id}: odbijen display "${disp}"`);
      }
      const asciiMinus = disp.replace(/−/g, '-').replace(/\s+/g, '');
      if (!checkTaskAnswer(task, asciiMinus).isCorrect) {
        numViolations.push(`${task.id}: odbijen ASCII "${asciiMinus}"`);
      }
      if (unit && !checkTaskAnswer(task, `${asciiMinus} ${unit}`).isCorrect) {
        numViolations.push(`${task.id}: odbijen unos sa jedinicom "${asciiMinus} ${unit}"`);
      }
      if (checkTaskAnswer(task, String(task.answer.numericValue + 1)).isCorrect) {
        numViolations.push(`${task.id}: prihvaćen pogrešan broj`);
      }
      for (const bad of ['', '-', 'abc', ...(unit ? [unit] : [])]) {
        const rBad = checkTaskAnswer(task, bad);
        if (rBad.isCorrect || !rBad.invalidFormat) {
          numViolations.push(`${task.id}: "${bad}" nije vratio invalidFormat`);
        }
      }
    }

    // Nezavisni matematički orakl za svih 18 arhetipova MA.3.4
    const m = task.meta || {};
    if (task.archetype === 'MER-N1-1') {
      if (m.a !== 2 * m.halfA || m.H * m.H + m.halfA * m.halfA !== m.h * m.h || m.P !== m.a * m.a + 2 * m.a * m.h) {
        oracleViolations.push(`${task.id}: površina piramide`);
      }
    } else if (task.archetype === 'MER-N1-2') {
      if (m.a !== 2 * m.halfA || m.H * m.H + m.halfA * m.halfA !== m.h * m.h || 3 * m.V !== m.a * m.a * m.H) {
        oracleViolations.push(`${task.id}: zapremina piramide`);
      }
    } else if (task.archetype === 'MER-N1-3') {
      if (m.r * m.r + m.H * m.H !== m.s * m.s) oracleViolations.push(`${task.id}: Pitagora kupe`);
      if (m.variant === 'coneSurface' && m.coeffP !== m.r * (m.r + m.s)) oracleViolations.push(`${task.id}: površina kupe`);
      if (m.variant === 'coneVolume' && 3 * m.coeffV !== m.r * m.r * m.H) oracleViolations.push(`${task.id}: zapremina kupe`);
    } else if (task.archetype === 'MER-N1-4') {
      if (m.variant === 'rhombusPrism' && ((m.d1 / 2) ** 2 + (m.d2 / 2) ** 2 !== m.a * m.a || m.P !== m.d1 * m.d2 + 4 * m.a * m.H)) {
        oracleViolations.push(`${task.id}: romb prizma`);
      }
      if (m.variant === 'rightTriPrism' && (m.a * m.a + m.b * m.b !== m.c * m.c || m.P !== m.a * m.b + (m.a + m.b + m.c) * m.H)) {
        oracleViolations.push(`${task.id}: pravougla prizma`);
      }
    } else if (task.archetype === 'MER-N2-1') {
      if (m.k2 !== m.k * m.k || m.k3 !== m.k * m.k * m.k) oracleViolations.push(`${task.id}: faktori k²/k³`);
    } else if (task.archetype === 'MER-N2-2') {
      const num = m.rNum * m.rNum * m.hNum;
      const den = m.rDen * m.rDen * m.hDen;
      const expectedKey = num === den ? 'same' : `inc${num / den}`;
      if (m.ansKey !== expectedKey) oracleViolations.push(`${task.id}: asimetrično skaliranje (${num}/${den} != ${m.ansKey})`);
    } else if (task.archetype === 'MER-N2-3') {
      if (m.variant === 'percentArea' && (100 + m.p) * (100 + m.p) !== (100 + m.deltaP) * 100) {
        oracleViolations.push(`${task.id}: procentualna površina`);
      }
      if (m.variant === 'scaledVolume' && m.v2 !== m.k * m.k * m.k * m.v1) {
        oracleViolations.push(`${task.id}: slične zapremine`);
      }
    } else if (task.archetype === 'MER-N3-1') {
      if (m.variant === 'poolTiles' && m.area !== m.a * m.b + 2 * (m.a + m.b) * m.c) oracleViolations.push(`${task.id}: bazen pločice`);
      if (m.variant === 'aquariumLiters' && m.liters * 1000 !== m.a * m.b * m.h) oracleViolations.push(`${task.id}: akvarijum litri`);
    } else if (task.archetype === 'MER-N3-2') {
      if (m.variant === 'submergeRise' && m.dh * m.a * m.b !== m.s * m.s * m.s) oracleViolations.push(`${task.id}: Arhimed uranjanje`);
      if (m.variant === 'pourContainer' && m.a1 * m.b1 * m.h1 !== m.a2 * m.b2 * m.h2) oracleViolations.push(`${task.id}: prelivanje`);
    } else if (task.archetype === 'MER-N3-3') {
      if (m.vRem !== m.A * m.B * m.C - m.w * m.h * m.B) oracleViolations.push(`${task.id}: izdubljeno telo`);
    } else if (task.archetype === 'MER-N3-4') {
      if (m.variant === 'packingBoxes' && (m.exactCount !== Math.floor(m.A / m.k) * Math.floor(m.B / m.k) * Math.floor(m.C / m.k) || m.exactCount >= m.naiveVol)) {
        oracleViolations.push(`${task.id}: pakovanje kockica`);
      }
      if (m.variant === 'paintCans' && (m.area !== m.a * m.b + 2 * (m.a + m.b) * m.h - m.openings || m.cans !== Math.ceil(m.area / m.cov) || m.area % m.cov === 0)) {
        oracleViolations.push(`${task.id}: krečenje kante`);
      }
    } else if (task.archetype === 'MER-N4-1') {
      const exp = m.askVolume ? m.r * m.r * m.H : 2 * m.r * (m.r + m.H);
      if (m.ansCoeff !== exp) oracleViolations.push(`${task.id}: obrtanje pravougaonika`);
    } else if (task.archetype === 'MER-N4-2') {
      const exp = m.askVolume ? (m.r * m.r * m.H) / 3 : m.r * (m.r + m.s);
      if (m.a * m.a + m.b * m.b !== m.s * m.s || m.ansCoeff !== exp) oracleViolations.push(`${task.id}: obrtanje pravouglog trougla`);
    } else if (task.archetype === 'MER-N4-3') {
      if (m.ratio * m.b !== m.a || m.vShortAxis !== m.ratio * m.vLongAxis) oracleViolations.push(`${task.id}: odnos dva valjka`);
    } else if (task.archetype === 'MER-N4-4') {
      if (m.baseA !== 2 * m.r || m.r * m.r + m.H * m.H !== m.s * m.s || 3 * m.coeffV !== m.r * m.r * m.H) {
        oracleViolations.push(`${task.id}: obrtanje jednakokrakog trougla`);
      }
    } else if (task.archetype === 'MER-N5-1') {
      if (m.variant === 'cubeEdgeFromP' && m.P !== 6 * m.a * m.a) oracleViolations.push(`${task.id}: ivica kocke iz P`);
      if (m.variant === 'cuboidHeightFromP' && m.P !== 2 * (m.a * m.b + m.a * m.c + m.b * m.c)) oracleViolations.push(`${task.id}: visina kvadra iz P`);
    } else if (task.archetype === 'MER-N5-2') {
      if (m.variant === 'cylHeightFromV' && m.coeffV !== m.r * m.r * m.H) oracleViolations.push(`${task.id}: visina valjka iz V`);
      if (m.variant === 'cylRadiusFromM' && m.coeffM !== 2 * m.r * m.H) oracleViolations.push(`${task.id}: poluprečnik valjka iz M`);
      if (m.variant === 'coneHeightFromV' && 3 * m.coeffV !== m.r * m.r * m.H) oracleViolations.push(`${task.id}: visina kupe iz V`);
    } else if (task.archetype === 'MER-N5-3') {
      if (m.variant === 'cylinderFromNet' && (m.widthPi !== 2 * m.r || m.coeffV !== m.r * m.r * m.H)) oracleViolations.push(`${task.id}: valjak iz mreže`);
      if (m.variant === 'coneFromSemicircle' && 2 * m.r !== m.s) oracleViolations.push(`${task.id}: kupa iz polukruga`);
    }

    // SVG smoke-test za meas-revolution (2 moda), meas-liquid-solid (3 moda) i geo-space-section
    if (task.visual && tIdx % 10 === 0) {
      if (task.visual.type === 'meas-revolution') seenRevModes.add(task.visual.mode);
      if (task.visual.type === 'meas-liquid-solid') seenLiqModes.add(task.visual.mode);
      const prevDoc = globalThis.document;
      const makeSvgNode = (tag) => ({
        tagName: tag,
        attrs: {},
        children: [],
        textContent: '',
        setAttribute(k, v) { this.attrs[k] = String(v); },
        appendChild(c) { this.children.push(c); return c; },
        append(...cs) { this.children.push(...cs); }
      });
      globalThis.document = {
        createElement: (tag) => makeSvgNode(tag),
        createElementNS: (_ns, tag) => makeSvgNode(tag)
      };
      try {
        for (const scr of ['latn', 'cyrl']) {
          for (const sol of [false, true]) {
            const svg = task.visual.type.startsWith('meas-')
              ? buildMeasurementVisualSvg(task.visual, scr, sol)
              : buildGeometryVisualSvg(task.visual, scr, sol);
            if (!svg) {
              svgViolations.push(`${task.id}: SVG renderer vratio null za ${task.visual.type}`);
            } else {
              const walk = (node) => {
                for (const [k, v] of Object.entries(node.attrs || {})) {
                  if (/NaN|undefined/.test(v)) svgViolations.push(`${task.id}: SVG attr ${k}=${v}`);
                }
                for (const ch of node.children || []) walk(ch);
              };
              walk(svg);
              svgRenderedCount += 1;
            }
          }
        }
      } catch (err) {
        svgViolations.push(`${task.id}: THROW ${err.message}`);
      } finally {
        globalThis.document = prevDoc;
      }
    }
  }

  check(
    'Higijena svih 1 800 merenje-advanced zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred %, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u merenje-advanced (800 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    `Svi NUM zadaci u merenje-advanced (1 000 primeraka, viđene jedinice: ${[...seenUnits].sort().join(', ')}): prihvataju čist broj i jedinice, odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu`,
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni matematički orakl MA.3.4 (MER-N1..MER-N5, 1 800/1 800): piramide/kupe/prizme sa Pitagorom, skaliranje k/k²/k³, bazeni/Arhimed/prelivanje/izdubljena/pakovanje/krečenje, obrtanje figura i inverzne dimenzije iz mreže',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    `SVG smoke-test za meas-revolution (${[...seenRevModes].sort().join(', ')}), meas-liquid-solid (${[...seenLiqModes].sort().join(', ')}) i geo-space-section (${svgRenderedCount} rendera Lat+Ћир × showSolution): 0 izuzetaka, 0 NaN`,
    svgViolations.length === 0 && seenRevModes.size === 2 && seenLiqModes.size === 3 && svgRenderedCount >= 360,
    svgViolations.slice(0, 8).join('; ') || `rev=${[...seenRevModes].join(',')}, liq=${[...seenLiqModes].join(',')}, count=${svgRenderedCount}`
  );

  check(
    'Ćirilična transliteracija svih 1 800 merenje-advanced zadataka: 0 zaostalih [[ ]]',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 23. FAZA 2 STRES-TEST (MA.3.5): 1 800 ZADATAKA ZA OBRADA-ADVANCED.JS
// ============================================================================
section('23. Faza 2 stres-test (MA.3.5): 1 800 zadataka za obrada-advanced.js (18 arhetipova × 100)');
{
  const opAdvCodeNoComments = stripJsComments(readText('assets/js/tasks/obrada-advanced.js'));
  check(
    'obrada-advanced.js ne koristi .toFixed() u izvršnom kodu',
    !/\.toFixed\s*\(/.test(opAdvCodeNoComments),
    'Pronađeno .toFixed( u assets/js/tasks/obrada-advanced.js'
  );

  const expectedArchs = [
    'OP-N1-1', 'OP-N1-2', 'OP-N1-3', 'OP-N1-4',
    'OP-N2-1', 'OP-N2-2', 'OP-N2-3', 'OP-N2-4',
    'OP-N3-1', 'OP-N3-2', 'OP-N3-3',
    'OP-N4-1', 'OP-N4-2', 'OP-N4-3', 'OP-N4-4',
    'OP-N5-1', 'OP-N5-2', 'OP-N5-3'
  ];
  const actualArchs = ALL_OBRADA_ADVANCED_GENERATORS.map((g) => g.archetype);
  const mc4Count = ALL_OBRADA_ADVANCED_GENERATORS.filter((g) => g.kind === 'mc4').length;
  const numCount = ALL_OBRADA_ADVANCED_GENERATORS.filter((g) => g.kind === 'num').length;
  check(
    'OBRADA_ADVANCED_GENERATORS pokriva svih 5 tema i tačno 18 arhetipova (OP-N1-1..OP-N5-3: 8 mc4 + 10 num)',
    Object.keys(OBRADA_ADVANCED_GENERATORS).length === 5 &&
      ALL_OBRADA_ADVANCED_GENERATORS.length === 18 &&
      mc4Count === 8 &&
      numCount === 10 &&
      expectedArchs.every((a) => actualArchs.includes(a)),
    `Teme=${Object.keys(OBRADA_ADVANCED_GENERATORS).length}, ukupno=${ALL_OBRADA_ADVANCED_GENERATORS.length}, mc4=${mc4Count}, num=${numCount}`
  );

  const opAdvTasks = [];
  for (const gen of ALL_OBRADA_ADVANCED_GENERATORS) {
    for (let i = 0; i < 100; i += 1) {
      opAdvTasks.push(gen.generate());
    }
  }

  check(
    `Stres-test generisao tačno ${opAdvTasks.length} zadataka za obrada-advanced.js (ukupno 27 000 zadataka kroz svih 15/15 modula)`,
    opAdvTasks.length === 1800
  );

  const hygieneViolations = [];
  const mc4Violations = [];
  const numViolations = [];
  const oracleViolations = [];
  const cyrillicViolations = [];
  const visualViolations = [];
  const seenUnits = new Set();
  const seenVisualTypes = new Set();
  let pieCompanionCount = 0;
  let visualRenderedCount = 0;

  for (let tIdx = 0; tIdx < opAdvTasks.length; tIdx += 1) {
    const task = opAdvTasks[tIdx];
    const texts = [
      ['prompt', task.prompt],
      ['hint', task.hint],
      ['answer.display', task.answer?.display],
      ...(task.steps || []).map((s, i) => [`steps[${i}]`, s]),
      ...(task.options || []).flatMap((o, i) => [
        [`options[${i}].label`, o.label],
        [`options[${i}].mistakeNote`, o.mistakeNote || '']
      ])
    ];

    for (const [fld, val] of texts) {
      if (typeof val !== 'string') {
        hygieneViolations.push(`${task.id}.${fld}: nije string`);
        continue;
      }
      if (/\b(?:NaN|undefined|Infinity)\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: NaN/undefined`);
      if (/[−-]0(?![,\d])/.test(val)) hygieneViolations.push(`${task.id}.${fld}: −0`);
      if (/\b\d+\.\d+\b/.test(val)) hygieneViolations.push(`${task.id}.${fld}: engleska tačka (${val})`);
      if (/\d\s+%/.test(val)) hygieneViolations.push(`${task.id}.${fld}: razmak ispred % (${val})`);
      if (/\d\s+°(?!C)/.test(val)) hygieneViolations.push(`${task.id}.${fld}: razmak ispred ° (${val})`);
      if (hasUnbalancedBrackets(val)) hygieneViolations.push(`${task.id}.${fld}: neuravnotežene [[ ]]`);
      if (EMOJI_REGEX.test(val)) hygieneViolations.push(`${task.id}.${fld}: emodži`);

      const cyr = t(val, 'cyrl');
      if (cyr.includes('[[') || cyr.includes(']]')) {
        cyrillicViolations.push(`${task.id}.${fld}: zaostale [[ ]] posle t()`);
      }
      if (/(?:ВИИИ|ВИИ)(?:-[1-9])?/.test(cyr)) {
        cyrillicViolations.push(`${task.id}.${fld}: preslovljen rimski broj odeljenja u ćirilici ("${cyr}")`);
      }
    }

    if (task.kind === 'mc4') {
      if (!Array.isArray(task.options) || task.options.length !== 4) {
        mc4Violations.push(`${task.id}: nema 4 opcije`);
      } else {
        const labels = new Set(task.options.map((o) => o.label));
        if (labels.size !== 4) mc4Violations.push(`${task.id}: duplirane labele`);
        if (!checkTaskAnswer(task, task.correctOptionId).isCorrect) {
          mc4Violations.push(`${task.id}: tačna opcija nije prošla checkTaskAnswer`);
        }
        for (const o of task.options) {
          if (o.id === task.correctOptionId) continue;
          const res = checkTaskAnswer(task, o.id);
          if (res.isCorrect || !res.feedback || res.feedback.trim().length < 5) {
            mc4Violations.push(`${task.id}: neispravan distraktor ${o.id}`);
          }
        }
      }
    } else if (task.kind === 'num') {
      if (task.inputPlaceholder !== 'Upiši broj...') {
        hygieneViolations.push(`${task.id}: placeholder="${task.inputPlaceholder}"`);
      }
      const disp = task.answer?.display;
      const unit = task.answer?.unit || '';
      if (unit) seenUnits.add(unit);
      if (!checkTaskAnswer(task, disp).isCorrect) {
        numViolations.push(`${task.id}: odbijen display "${disp}"`);
      }
      const asciiMinus = disp.replace(/−/g, '-').replace(/\s+/g, '');
      if (!checkTaskAnswer(task, asciiMinus).isCorrect) {
        numViolations.push(`${task.id}: odbijen ASCII "${asciiMinus}"`);
      }
      if (unit && !checkTaskAnswer(task, `${asciiMinus} ${unit}`).isCorrect) {
        numViolations.push(`${task.id}: odbijen unos sa jedinicom "${asciiMinus} ${unit}"`);
      }
      if (checkTaskAnswer(task, String(task.answer.numericValue + 1)).isCorrect) {
        numViolations.push(`${task.id}: prihvaćen pogrešan broj`);
      }
      for (const bad of ['', '-', 'abc', ...(unit ? [unit] : [])]) {
        const rBad = checkTaskAnswer(task, bad);
        if (rBad.isCorrect || !rBad.invalidFormat) {
          numViolations.push(`${task.id}: "${bad}" nije vratio invalidFormat`);
        }
      }
    }

    // Nezavisni statistički orakl za svih 18 arhetipova MA.3.5
    const m = task.meta || {};
    if (task.archetype === 'OP-N1-1') {
      const calcRev = m.qty.reduce((acc, q, idx) => {
        const p = idx === m.discIdx ? (m.prices[idx] * (100 - m.discPct)) / 100 : m.prices[idx];
        return acc + q * p;
      }, 0);
      if (calcRev !== m.totalRevenue) oracleViolations.push(`${task.id}: bazar prihod`);
    } else if (task.archetype === 'OP-N1-2') {
      if (m.knownCount * 100 !== m.N * m.pcts[m.knownIdx] || m.askCount * 100 !== m.N * m.pcts[m.askIdx]) {
        oracleViolations.push(`${task.id}: kombinovani pie+tabela`);
      }
    } else if (task.archetype === 'OP-N1-3') {
      if (!(m.p1 > m.p2 && m.c2 > m.c1) || m.c1 * 100 !== m.n1 * m.p1 || m.c2 * 100 !== m.n2 * m.p2 || m.c2 - m.c1 !== m.diff) {
        oracleViolations.push(`${task.id}: zamka većeg procenta u manjoj grupi`);
      }
    } else if (task.archetype === 'OP-N2-1') {
      if (m.n * m.m1 + m.x !== (m.n + 1) * m.m2) oracleViolations.push(`${task.id}: novi prosek pri dodavanju`);
    } else if (task.archetype === 'OP-N2-2') {
      if (m.variant === 'removeMember' && m.n * m.m1 - m.removed !== (m.n - 1) * m.m2) {
        oracleViolations.push(`${task.id}: uklanjanje podatka`);
      }
      if (m.variant === 'mergeGroups' && m.n1 * m.m1 + m.n2 * m.m2 !== (m.n1 + m.n2) * m.combined) {
        oracleViolations.push(`${task.id}: spajanje dve grupe`);
      }
    } else if (task.archetype === 'OP-N2-3') {
      if (m.meanIncrease * m.data.length !== m.delta || m.medianVal !== m.data[2]) {
        oracleViolations.push(`${task.id}: uticaj outlajera na medijanu i prosek`);
      }
    } else if (task.archetype === 'OP-N2-4') {
      if (m.targetFreq + m.uniqueNeed !== m.maxFreq + 1) oracleViolations.push(`${task.id}: jedinstveni mod`);
    } else if (task.archetype === 'OP-N3-1') {
      if (m.diffCount * 100 !== m.N * (m.pcts[m.hi] - m.pcts[m.lo])) oracleViolations.push(`${task.id}: razlika na kružnom dijagramu`);
    } else if (task.archetype === 'OP-N3-2') {
      if (m.d0 + m.d1 + m.d2 + m.d3 !== 360 || m.d2 * m.q !== m.d3 * m.p) oracleViolations.push(`${task.id}: razmera uglova pie`);
    } else if (task.archetype === 'OP-N3-3') {
      if (m.kCount * m.aDeg !== m.aCount * m.kDeg) oracleViolations.push(`${task.id}: proporcija uglova pie`);
    } else if (task.archetype === 'OP-N4-2') {
      if (m.p * m.g !== m.fav || m.q * m.g !== m.den) oracleViolations.push(`${task.id}: verovatnoća iz 2×2 tabele`);
    } else if (task.archetype === 'OP-N4-3') {
      if (m.fav * 100 !== m.pct * m.N || m.freqs.reduce((a, b) => a + b, 0) !== m.N) {
        oracleViolations.push(`${task.id}: empirijska verovatnoća %`);
      }
    } else if (task.archetype === 'OP-N4-4') {
      if ((m.vEnd - m.vStart) * 100 !== m.pct * m.vStart) oracleViolations.push(`${task.id}: relativni porast trenda`);
    } else if (task.archetype === 'OP-N5-1') {
      const totalSum = m.knownSum + m.targetVal * m.xAns;
      const totalN = m.knownN + m.xAns;
      if (totalSum * 10 !== totalN * m.mean10) oracleViolations.push(`${task.id}: nepoznata učestalost iz proseka`);
    } else if (task.archetype === 'OP-N5-2') {
      const calcS = m.mids.reduce((acc, mid, i) => acc + mid * m.freqs[i], 0);
      const calcN = m.freqs.reduce((a, b) => a + b, 0);
      if (calcS !== m.mean * calcN) oracleViolations.push(`${task.id}: prosek grupisanih intervala`);
    } else if (task.archetype === 'OP-N5-3') {
      if (m.f0 + m.x + m.y + m.f3 !== m.N || m.y !== m.mult * m.x) oracleViolations.push(`${task.id}: dve nepoznate učestalosti x,y`);
    }

    // DOM/SVG smoke-test za sve MA.3.5 vizuale (uklj. data-pie + companionTable i data-bar + companionTable)
    if (task.visual && tIdx % 10 === 0) {
      seenVisualTypes.add(task.visual.type);
      if (task.visual.type === 'data-pie' && task.visual.companionTable) pieCompanionCount += 1;
      const prevDoc = globalThis.document;
      const makeDomNode = (tag) => ({
        tagName: tag,
        className: '',
        classList: { add() {}, remove() {}, contains() { return false; } },
        attrs: {},
        children: [],
        textContent: '',
        setAttribute(k, v) { this.attrs[k] = String(v); },
        appendChild(c) { this.children.push(c); return c; },
        append(...cs) { this.children.push(...cs); }
      });
      globalThis.document = {
        createElement: (tag) => makeDomNode(tag),
        createElementNS: (_ns, tag) => makeDomNode(tag),
        createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt) })
      };
      try {
        for (const scr of ['latn', 'cyrl']) {
          for (const sol of [false, true]) {
            const el = buildDataVisualElement(task.visual, scr, sol);
            if (!el) {
              visualViolations.push(`${task.id}: buildDataVisualElement vratio null za ${task.visual.type}`);
            } else {
              const walk = (node) => {
                for (const [k, v] of Object.entries(node.attrs || {})) {
                  if (/NaN|undefined/.test(v)) visualViolations.push(`${task.id}: DOM/SVG attr ${k}=${v}`);
                }
                if (typeof node.textContent === 'string' && /(?:ВИИИ|ВИИ)(?:-[1-9])?/.test(node.textContent)) {
                  visualViolations.push(`${task.id}: preslovljeno odeljenje u DOM-u ("${node.textContent}")`);
                }
                for (const ch of node.children || []) walk(ch);
              };
              walk(el);
              visualRenderedCount += 1;
            }
          }
        }
      } catch (err) {
        visualViolations.push(`${task.id}: THROW ${err.message}`);
      } finally {
        globalThis.document = prevDoc;
      }
    }
  }

  check(
    'Higijena svih 1 800 obrada-advanced zadataka: 0 NaN/undefined/Infinity/−0, 0 decimalnih tačaka, 0 razmaka ispred °/%, 0 emodžija; svi num imaju "Upiši broj..."',
    hygieneViolations.length === 0,
    hygieneViolations.slice(0, 8).join('; ')
  );

  check(
    'Svi MC4 zadaci u obrada-advanced (800 primeraka): 4 jedinstvene opcije, tačna provera i neprazan feedback za 3 netačne opcije',
    mc4Violations.length === 0,
    mc4Violations.slice(0, 8).join('; ')
  );

  check(
    `Svi NUM zadaci u obrada-advanced (1 000 primeraka, viđene jedinice: ${[...seenUnits].sort().join(', ')}): prihvataju čist broj i jedinice, odbijaju pogrešne brojeve i vraćaju invalidFormat za "", "-", "abc" i samu jedinicu`,
    numViolations.length === 0,
    numViolations.slice(0, 8).join('; ')
  );

  check(
    'Nezavisni statistički orakl MA.3.5 (OP-N1..OP-N5, 1 800/1 800): kombinovani izvori, zamka procenta, promena proseka/medijane/moda, inverzni pie/proporcija, verovatnoća iz 2×2 tabele, trendovi i nepoznate učestalosti',
    oracleViolations.length === 0,
    oracleViolations.slice(0, 8).join('; ')
  );

  check(
    `DOM/SVG smoke-test za sve MA.3.5 vizuale (${seenVisualTypes.size}/6: ${[...seenVisualTypes].sort().join(', ')}, uklj. data-pie+companionTable=${pieCompanionCount}; ${visualRenderedCount} rendera Lat+Ћир × showSolution): 0 izuzetaka, 0 NaN, 0 preslovljenih odeljenja`,
    visualViolations.length === 0 && seenVisualTypes.size === 6 && pieCompanionCount >= 10 && visualRenderedCount >= 600,
    visualViolations.slice(0, 8).join('; ') || `types=${[...seenVisualTypes].join(',')}, pieComp=${pieCompanionCount}, count=${visualRenderedCount}`
  );

  check(
    'Ćirilična transliteracija svih 1 800 obrada-advanced zadataka: 0 zaostalih [[ ]] i 0 preslovljenih rimskih odeljenja (VII/VIII-1/2)',
    cyrillicViolations.length === 0,
    cyrillicViolations.slice(0, 8).join('; ')
  );
}

// ============================================================================
// 24. FAZA 3 (ZAVRŠNICA) — TEST ZA NAPREDNI NIVO, PROBNA MALA MATURA I DUBINSKA REVIZIJA
// ============================================================================
section('24. Faza 3 (završnica) — Test za napredni nivo (20), Probna mala matura (8O+7S+5N) i dubinska revizija');

// 24.1 Stres-test: 30 punih testova za NAPREDNI nivo (600 zadataka)
{
  const EXAM_RUNS = 30;
  const advExamIssues = [];
  let totalAdvExamTasks = 0;

  for (let run = 0; run < EXAM_RUNS; run += 1) {
    const examTasks = generateFullLevelExam('advanced');
    totalAdvExamTasks += examTasks.length;

    if (examTasks.length !== 20) {
      advExamIssues.push(`Napredni test #${run + 1}: dužina=${examTasks.length} (očekivano 20)`);
      continue;
    }

    const domainCounts = new Map(BASIC_EXAM_DOMAIN_ORDER.map((id) => [id, 0]));
    const topicSet = new Set();
    const sigSet = new Set();
    let numCount = 0;
    let mc4Count = 0;
    let prevDomain = null;

    for (let i = 0; i < examTasks.length; i += 1) {
      const task = examTasks[i];
      const parts = String(task.topicId || '').split(':');
      const domainId = parts[0];
      const levelId = parts[1];
      if (levelId !== 'advanced') {
        advExamIssues.push(`Napredni test #${run + 1} zadatak #${i + 1}: pogrešan nivo "${levelId}"`);
      }
      if (!domainCounts.has(domainId)) {
        advExamIssues.push(`Napredni test #${run + 1} zadatak #${i + 1}: nepoznata oblast "${domainId}"`);
      } else {
        domainCounts.set(domainId, domainCounts.get(domainId) + 1);
      }
      if (prevDomain && domainId === prevDomain) {
        advExamIssues.push(`Napredni test #${run + 1}: dva uzastopna zadatka iz iste oblasti "${domainId}"`);
      }
      prevDomain = domainId;

      if (topicSet.has(task.topicId)) {
        advExamIssues.push(`Napredni test #${run + 1}: ponovljena tema "${task.topicId}"`);
      }
      topicSet.add(task.topicId);

      const sig = `${task.topicId}|${task.prompt}|${task.answer?.display || ''}`;
      if (sigSet.has(sig)) {
        advExamIssues.push(`Napredni test #${run + 1}: dupliran zadatak "${task.id}"`);
      }
      sigSet.add(sig);

      if (task.kind === 'num') numCount += 1;
      else if (task.kind === 'mc4') mc4Count += 1;
      else advExamIssues.push(`Napredni test #${run + 1}: nepoznat kind="${task.kind}"`);

      const cyrlPrompt = t(task.prompt || '', 'cyrl');
      if (!task.prompt || cyrlPrompt.includes('[[') || cyrlPrompt.includes(']]')) {
        advExamIssues.push(`Napredni test #${run + 1} (${task.id}): neispravan prompt/ćirilica`);
      }
    }

    for (const [dId, count] of domainCounts.entries()) {
      if (count !== 4) {
        advExamIssues.push(`Napredni test #${run + 1}: oblast "${dId}" ima ${count} zadataka umesto 4`);
      }
    }

    if (numCount < 6 || numCount > 10 || mc4Count < 10 || mc4Count > 14 || numCount + mc4Count !== 20) {
      advExamIssues.push(`Napredni test #${run + 1}: balans num=${numCount}, mc4=${mc4Count} van opsega (6–10 num, 10–14 mc4)`);
    }
  }

  check(
    `Stres-test generatora testa — Napredni nivo (${EXAM_RUNS} punih testova = ${totalAdvExamTasks} zadataka): 20 jedinstvenih MA.3 zadataka, 4 po oblasti, 0 uzastopnih, 6–10 num i 10–14 mc4`,
    totalAdvExamTasks === EXAM_RUNS * 20 && advExamIssues.length === 0,
    advExamIssues.slice(0, 8).join('; ')
  );
}

// 24.2 Stres-test: 30 punih simulacija PROBNE MALE MATURE (final: 600 zadataka)
{
  const EXAM_RUNS = 30;
  const finalExamIssues = [];
  let totalFinalTasks = 0;

  for (let run = 0; run < EXAM_RUNS; run += 1) {
    const examTasks = generateFullLevelExam('final');
    totalFinalTasks += examTasks.length;

    if (examTasks.length !== 20) {
      finalExamIssues.push(`Probna matura #${run + 1}: dužina=${examTasks.length} (očekivano 20)`);
      continue;
    }

    const domainCounts = new Map(BASIC_EXAM_DOMAIN_ORDER.map((id) => [id, 0]));
    const domainLevels = new Map(BASIC_EXAM_DOMAIN_ORDER.map((id) => [id, new Set()]));
    const levelCounts = { basic: 0, intermediate: 0, advanced: 0 };
    const topicSet = new Set();
    const sigSet = new Set();
    let numCount = 0;
    let mc4Count = 0;
    let prevDomain = null;

    for (let i = 0; i < examTasks.length; i += 1) {
      const task = examTasks[i];
      const parts = String(task.topicId || '').split(':');
      const domainId = parts[0];
      const levelId = parts[1];

      // Progresivni redosled: 1–8 osnovni, 9–15 srednji, 16–20 napredni
      const expectedTier = i < 8 ? 'basic' : i < 15 ? 'intermediate' : 'advanced';
      if (levelId !== expectedTier) {
        finalExamIssues.push(
          `Probna matura #${run + 1} zadatak #${i + 1}: nivo="${levelId}" (očekivano "${expectedTier}")`
        );
      }

      if (levelId in levelCounts) levelCounts[levelId] += 1;

      if (!domainCounts.has(domainId)) {
        finalExamIssues.push(`Probna matura #${run + 1} zadatak #${i + 1}: nepoznata oblast "${domainId}"`);
      } else {
        domainCounts.set(domainId, domainCounts.get(domainId) + 1);
        domainLevels.get(domainId).add(levelId);
      }

      // Nijedna dva uzastopna zadatka ne smeju biti iz iste oblasti (ni na prelazima 8↔9 i 15↔16!)
      if (prevDomain && domainId === prevDomain) {
        finalExamIssues.push(
          `Probna matura #${run + 1}: dva uzastopna zadatka iz iste oblasti "${domainId}" na pozicijama ${i} i ${i + 1}`
        );
      }
      prevDomain = domainId;

      if (topicSet.has(task.topicId)) {
        finalExamIssues.push(`Probna matura #${run + 1}: ponovljena tema "${task.topicId}"`);
      }
      topicSet.add(task.topicId);

      const sig = `${task.topicId}|${task.prompt}|${task.answer?.display || ''}`;
      if (sigSet.has(sig)) {
        finalExamIssues.push(`Probna matura #${run + 1}: dupliran zadatak "${task.id}"`);
      }
      sigSet.add(sig);

      if (task.kind === 'num') numCount += 1;
      else if (task.kind === 'mc4') mc4Count += 1;
      else finalExamIssues.push(`Probna matura #${run + 1}: nepoznat kind="${task.kind}"`);

      const cyrlPrompt = t(task.prompt || '', 'cyrl');
      if (!task.prompt || cyrlPrompt.includes('[[') || cyrlPrompt.includes(']]')) {
        finalExamIssues.push(`Probna matura #${run + 1} (${task.id}): neispravan prompt/ćirilica`);
      }
    }

    if (levelCounts.basic !== 8 || levelCounts.intermediate !== 7 || levelCounts.advanced !== 5) {
      finalExamIssues.push(
        `Probna matura #${run + 1}: kvote nivoa ${JSON.stringify(levelCounts)} (očekivano 8/7/5)`
      );
    }

    for (const [dId, count] of domainCounts.entries()) {
      if (count !== 4) {
        finalExamIssues.push(`Probna matura #${run + 1}: oblast "${dId}" ima ${count} zadataka umesto 4`);
      }
      if (domainLevels.get(dId).size !== 3) {
        finalExamIssues.push(
          `Probna matura #${run + 1}: oblast "${dId}" ne pokriva sva 3 nivoa (${[...domainLevels.get(dId)].join(',')})`
        );
      }
    }

    if (numCount < 6 || numCount > 9 || mc4Count < 11 || mc4Count > 14 || numCount + mc4Count !== 20) {
      finalExamIssues.push(
        `Probna matura #${run + 1}: balans num=${numCount}, mc4=${mc4Count} van opsega (6–9 num, 11–14 mc4)`
      );
    }
  }

  check(
    `Stres-test Probne male mature (${EXAM_RUNS} simulacija = ${totalFinalTasks} zadataka): tačno 8O+7S+5N u progresivnom redosledu (1–8, 9–15, 16–20), 4 po oblasti (svaka oblast pokriva sva 3 nivoa), 0 uzastopnih (uklj. prelaze 8↔9 i 15↔16)`,
    totalFinalTasks === EXAM_RUNS * 20 && finalExamIssues.length === 0,
    finalExamIssues.slice(0, 8).join('; ')
  );
}

// 24.3 gradeExam analiza po nivoima (byLevel, weakestLevelId) + state.js za sva 4 testa
{
  const finalExam = generateFullLevelExam('final');
  const getCorrect = (task) => (task.kind === 'mc4' ? task.correctOptionId : task.answer.display);
  const partialAnswers = {};
  // Tačno: svih 8 osnovnih (100%), 4 od 7 srednjih (57%), 1 od 5 naprednih (20%) => 13/20, najslabiji nivo = advanced
  let interHit = 0;
  let advHit = 0;
  finalExam.forEach((task, idx) => {
    const lvl = String(task.topicId || '').split(':')[1];
    if (lvl === 'basic') {
      partialAnswers[idx] = getCorrect(task);
    } else if (lvl === 'intermediate' && interHit < 4) {
      partialAnswers[idx] = getCorrect(task);
      interHit += 1;
    } else if (lvl === 'advanced' && advHit < 1) {
      partialAnswers[idx] = getCorrect(task);
      advHit += 1;
    }
  });

  const gradedFinal = gradeExam(finalExam, partialAnswers);
  const byLvlMap = new Map((gradedFinal.byLevel || []).map((x) => [x.levelId, x]));
  const byLevelOk =
    gradedFinal.correct === 13 &&
    gradedFinal.scaledPoints === '9,1' &&
    gradedFinal.byLevel.length === 3 &&
    byLvlMap.get('basic')?.correct === 8 &&
    byLvlMap.get('basic')?.total === 8 &&
    byLvlMap.get('basic')?.percent === 100 &&
    byLvlMap.get('intermediate')?.correct === 4 &&
    byLvlMap.get('intermediate')?.total === 7 &&
    byLvlMap.get('advanced')?.correct === 1 &&
    byLvlMap.get('advanced')?.total === 5 &&
    byLvlMap.get('advanced')?.percent === 20 &&
    gradedFinal.weakestLevelId === 'advanced';

  let st4 = createDefaultState();
  st4 = recordExamResult(st4, 'basic', { correct: 18, total: 20, scaledPoints: '12,6', durationSec: 1500 });
  st4 = recordExamResult(st4, 'intermediate', { correct: 16, total: 20, scaledPoints: '11,2', durationSec: 2400 });
  st4 = recordExamResult(st4, 'advanced', { correct: 15, total: 20, scaledPoints: '10,5', durationSec: 3600 });
  st4 = recordExamResult(st4, 'final', { correct: 17, total: 20, scaledPoints: '11,9', durationSec: 4100 });
  const state4Ok =
    getExamStats(st4, 'basic').bestCorrect === 18 &&
    getExamStats(st4, 'intermediate').bestCorrect === 16 &&
    getExamStats(st4, 'advanced').bestCorrect === 15 &&
    getExamStats(st4, 'final').bestCorrect === 17 &&
    getExamStats(st4, 'final').lastScaledPoints === '11,9' &&
    getExamStats(st4, 'unknown').attempts === 0;

  // UI tekstovi za sva 4 testa + ćirilica bez grešaka
  const uiExamKeys = ['basic', 'intermediate', 'advanced', 'final'];
  const uiExamOk = uiExamKeys.every((k) => {
    const c = UI_STRINGS.exam.byLevel?.[k];
    return (
      c &&
      typeof c.title === 'string' &&
      c.title.length > 3 &&
      Number.isFinite(c.countdownMinutes) &&
      c.countdownMinutes >= 60 &&
      !t(c.bannerDesc || '', 'cyrl').includes('[[')
    );
  });

  check(
    'Probna mala matura gradeExam (byLevel 8/8, 4/7, 1/5; weakestLevelId=advanced), nezavisni examStats za sva 4 testa i UI kopije (basic/intermediate/advanced/final)',
    byLevelOk && state4Ok && uiExamOk,
    `byLevelOk=${byLevelOk}, state4Ok=${state4Ok}, uiExamOk=${uiExamOk}, byLevel=${JSON.stringify(gradedFinal.byLevel)}`
  );
}

// 24.4 Dubinska revizija celog projekta: CSS var(--...) definisanost, 0 .toFixed() u generatorima, 0 console.log u produkcionom JS-u
{
  const cssFiles = ['assets/css/tokens.css', 'assets/css/base.css', 'assets/css/components.css'];
  const definedVars = new Set();
  const usedVars = new Set();
  for (const cf of cssFiles) {
    const text = readText(cf);
    for (const m of text.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
      definedVars.add(m[1]);
    }
    for (const m of text.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,|\s*\))/g)) {
      // Ignoriši promenljive koje imaju fallback (var(--x, fallback))
      const full = m[0];
      if (!full.includes(',')) {
        usedVars.add(m[1]);
      }
    }
  }
  const undefinedCssVars = [...usedVars].filter((v) => !definedVars.has(v));

  const taskJsFiles = walkFiles('assets/js/tasks', ['.js']);
  const toFixedHits = [];
  for (const tf of taskJsFiles) {
    const clean = stripJsComments(readText(tf));
    if (/\.toFixed\s*\(/.test(clean)) {
      toFixedHits.push(tf);
    }
  }

  const prodJsFiles = walkFiles('assets/js', ['.js']);
  const consoleLogHits = [];
  const unsafeDomHits = [];
  for (const jf of prodJsFiles) {
    const clean = stripJsComments(readText(jf));
    if (/\bconsole\.log\s*\(/.test(clean)) {
      consoleLogHits.push(jf);
    }
    if (/\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval\s*\()/.test(clean)) {
      unsafeDomHits.push(jf);
    }
  }

  check(
    `Dubinska revizija koda (${prodJsFiles.length} produkcionih JS fajlova, ${taskJsFiles.length} modula zadataka, ${definedVars.size} CSS tokena): 0 nedefinisanih var(--...), 0 .toFixed() u generatorima, 0 innerHTML/eval, 0 console.log`,
    undefinedCssVars.length === 0 &&
      toFixedHits.length === 0 &&
      unsafeDomHits.length === 0 &&
      consoleLogHits.length === 0,
    `undefCss=${JSON.stringify(undefinedCssVars)}, toFixed=${JSON.stringify(toFixedHits)}, unsafeDom=${JSON.stringify(unsafeDomHits)}, consoleLog=${JSON.stringify(consoleLogHits)}`
  );
}

// 24.5 Regresione provere iz simulacije 1 000 učenika + 100 nastavnika
{
  const dummyHalf = { kind: 'num', answer: { numericValue: 5.5, display: '5,5', unit: 'cm' } };
  const dummyNegMixed = { kind: 'num', answer: { numericValue: -2.75, display: '−2,75', unit: '' } };
  const dummyVar = { kind: 'num', answer: { numericValue: 19, display: '19', unit: '' } };
  const dummyAngle = { kind: 'num', answer: { numericValue: 45, display: '45°', unit: '°' } };
  const dummyBig = { kind: 'num', answer: { numericValue: 20071, display: '20 071', unit: '' } };
  const dummyMill = { kind: 'num', answer: { numericValue: 1200000, display: '1 200 000', unit: '' } };
  const dummyDec3 = { kind: 'num', answer: { numericValue: 1.125, display: '1,125', unit: '' } };
  const dummyDotComma = { kind: 'num', answer: { numericValue: 1250.5, display: '1 250,5', unit: 'dinara' } };

  const parserFixOk =
    checkTaskAnswer(dummyHalf, '5 1/2').isCorrect &&
    checkTaskAnswer(dummyHalf, '5 1/2 cm').isCorrect &&
    checkTaskAnswer(dummyNegMixed, '-2 3/4').isCorrect &&
    checkTaskAnswer(dummyNegMixed, '−2 3/4').isCorrect &&
    checkTaskAnswer(dummyVar, 'x = 19').isCorrect &&
    checkTaskAnswer(dummyVar, 'х = 19').isCorrect &&
    checkTaskAnswer(dummyAngle, 'α = 45°').isCorrect &&
    checkTaskAnswer(dummyBig, '20.071').isCorrect &&
    checkTaskAnswer(dummyMill, '1.200.000').isCorrect &&
    checkTaskAnswer(dummyDec3, '1.125').isCorrect &&
    !checkTaskAnswer(dummyDec3, '1125').isCorrect &&
    checkTaskAnswer(dummyDotComma, '1.250,5 din').isCorrect;

  check(
    'Napredni parser odgovora (nalazi simulacije 1 000 učenika): mešoviti brojevi (5 1/2, −2 3/4), prefiks promenljive (x = 19, α = 45°) i srpska tačka za hiljade (20.071, 1.200.000, 1.250,5) bez kvarenja 1.125',
    parserFixOk,
    `parserFixOk=${parserFixOk}`
  );
}

// ============================================================================
// 25. P0 + P1 PAKET — ODELJENSKI KOD (SEED), MINI-TEST (10), PODSETNIK FORMULA I A4 ŠTAMPA
// ============================================================================
section('25. P0 + P1 paket — Odeljenski kod (seed), Mini-test (10), Podsetnik formula (Pitagora) i A4 štampa');

// 25.1 Determinističko generisanje po odeljenskom kodu (seed) za svih 5 testova
{
  const seedLevels = ['basic', 'intermediate', 'advanced', 'final', 'mini'];
  const seedIssues = [];
  for (const lvl of seedLevels) {
    const runA = generateFullLevelExam(lvl, { seed: '8A-JUN' });
    const runB = generateFullLevelExam(lvl, { seed: '  8a-jun  ' });
    const runDiff = generateFullLevelExam(lvl, { seed: '8B-JUN' });
    const sigA = runA.map((x) => `${x.topicId}|${x.prompt}|${x.answer?.display || ''}`).join('||');
    const sigB = runB.map((x) => `${x.topicId}|${x.prompt}|${x.answer?.display || ''}`).join('||');
    const sigDiff = runDiff.map((x) => `${x.topicId}|${x.prompt}|${x.answer?.display || ''}`).join('||');
    if (sigA !== sigB) {
      seedIssues.push(`${lvl}: isti seed nije vratio identične zadatke`);
    }
    if (sigA === sigDiff) {
      seedIssues.push(`${lvl}: različiti seed-ovi vratili su isti test`);
    }
  }
  const codeNormOk =
    registryMod.normalizeExamSeed('  8a-jun!@#  ') === '8A-JUN' &&
    /^MM-[2-9A-HJ-NP-Z]{4}$/.test(registryMod.generateFriendlyExamCode());

  check(
    'Deterministički odeljenski kod (seed): isti kod vraća 100% identične zadatke na svih 5 testova, različit kod vraća drugačiji test',
    seedIssues.length === 0 && codeNormOk,
    seedIssues.slice(0, 6).join('; ') || `codeNormOk=${codeNormOk}`
  );
}

// 25.2 Stres-test: 30 brzih MINI-TESTOVA (10 zadataka = 300 zadataka)
{
  const MINI_RUNS = 30;
  const miniIssues = [];
  let totalMiniTasks = 0;

  for (let run = 0; run < MINI_RUNS; run += 1) {
    const tasks = generateFullLevelExam('mini');
    totalMiniTasks += tasks.length;
    if (tasks.length !== 10) {
      miniIssues.push(`Mini #${run + 1}: dužina=${tasks.length} (očekivano 10)`);
      continue;
    }

    const domCounts = new Map(BASIC_EXAM_DOMAIN_ORDER.map((d) => [d, 0]));
    const lvlCounts = { basic: 0, intermediate: 0, advanced: 0 };
    const topicSet = new Set();
    let numCount = 0;
    let prevDom = null;

    for (let i = 0; i < tasks.length; i += 1) {
      const task = tasks[i];
      const [dId, lId] = String(task.topicId || '').split(':');
      const expectedTier = i < 4 ? 'basic' : i < 8 ? 'intermediate' : 'advanced';
      if (lId !== expectedTier) {
        miniIssues.push(`Mini #${run + 1} #${i + 1}: nivo="${lId}" (očekivano "${expectedTier}")`);
      }
      if (lId in lvlCounts) lvlCounts[lId] += 1;
      if (domCounts.has(dId)) domCounts.set(dId, domCounts.get(dId) + 1);
      if (prevDom && dId === prevDom) {
        miniIssues.push(`Mini #${run + 1}: dva uzastopna iz iste oblasti "${dId}" na ${i}/${i + 1}`);
      }
      prevDom = dId;
      if (topicSet.has(task.topicId)) miniIssues.push(`Mini #${run + 1}: ponovljena tema ${task.topicId}`);
      topicSet.add(task.topicId);
      if (task.kind === 'num') numCount += 1;
    }

    if (lvlCounts.basic !== 4 || lvlCounts.intermediate !== 4 || lvlCounts.advanced !== 2) {
      miniIssues.push(`Mini #${run + 1}: kvote ${JSON.stringify(lvlCounts)} (očekivano 4/4/2)`);
    }
    for (const [dId, cnt] of domCounts.entries()) {
      if (cnt !== 2) miniIssues.push(`Mini #${run + 1}: oblast ${dId} ima ${cnt} umesto 2`);
    }
    if (numCount < 3 || numCount > 5) {
      miniIssues.push(`Mini #${run + 1}: numCount=${numCount} van 3..5`);
    }
  }

  let stMini = createDefaultState();
  stMini = recordExamResult(stMini, 'mini', { correct: 9, total: 10, scaledPoints: '6,3', durationSec: 1200 });
  const miniStateOk =
    isFullLevelExamReady('mini') === true &&
    getExamStats(stMini, 'mini').bestCorrect === 9 &&
    getExamStats(stMini, 'mini').bestTotal === 10;

  check(
    `Stres-test Brzog mini-testa (${MINI_RUNS} testova = ${totalMiniTasks} zadataka): 4O+4S+2N progresivno, po 2 iz svake oblasti, 0 uzastopnih, 3–5 num i čuvanje u state.js`,
    totalMiniTasks === MINI_RUNS * 10 && miniIssues.length === 0 && miniStateOk,
    miniIssues.slice(0, 6).join('; ') || `miniStateOk=${miniStateOk}`
  );
}

// 25.3 Podsetnik formula (formulas-ui.js): P/V preko B i M za prizmu i piramidu, konačne za kocku/kvadar/tetraedar, Pitagorine teoreme i SVG smoke-test
{
  const formulasMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/formulas-ui.js')).href);
  const tabs = formulasMod.FORMULA_TABS || [];
  const allFormulaText = tabs
    .flatMap((tb) => tb.cards)
    .flatMap((c) => [c.title, ...c.items.map((it) => `${it.formula} ${it.note}`)])
    .join(' | ');

  const hasPrismBM = allFormulaText.includes('P = 2B + M') && allFormulaText.includes('V = B · H');
  const hasPrismPyth = allFormulaText.includes('D² = d² + H²') && allFormulaText.includes('d₁² = a² + H²');
  const hasCubeFinal = allFormulaText.includes('P = 6a²') && allFormulaText.includes('V = a³');
  const hasCuboidFinal = allFormulaText.includes('P = 2(ab + ac + bc)') && allFormulaText.includes('V = a · b · c');
  const hasPyramidBM = allFormulaText.includes('P = B + M') && allFormulaText.includes('V = (B · H)/3');
  const hasPyramid3Pyth =
    allFormulaText.includes('h² = H² + r²') &&
    allFormulaText.includes('s² = H² + R²') &&
    allFormulaText.includes('s² = h² + (a/2)²');
  const hasTetraFinal = allFormulaText.includes('P = a²√3') && allFormulaText.includes('V = (a³√2)/12');

  let svgBuilt = 0;
  const svgIssues = [];
  const prevDoc = globalThis.document;
  const makeMockEl = (tag) => ({
    tagName: String(tag).toUpperCase(),
    attrs: new Map(),
    children: [],
    setAttribute(k, v) { this.attrs.set(k, String(v)); },
    getAttribute(k) { return this.attrs.get(k) || null; },
    appendChild(ch) { this.children.push(ch); return ch; }
  });
  globalThis.document = {
    createElement: makeMockEl,
    createElementNS: (_ns, tag) => makeMockEl(tag),
    createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt ?? '') })
  };
  try {
    for (const tb of tabs) {
      for (const card of tb.cards) {
        if (typeof card.svgBuilder === 'function') {
          for (const sc of ['latn', 'cyrl']) {
            const svg = card.svgBuilder(sc);
            svgBuilt += 1;
            const dump = JSON.stringify(svg, (_k, v) => (v instanceof Map ? Object.fromEntries(v) : v));
            if (dump.includes('NaN') || dump.includes('undefined') || dump.includes('[[')) {
              svgIssues.push(`${tb.id}/${sc}: neispravan SVG sadržaj`);
            }
          }
        }
      }
    }
  } finally {
    globalThis.document = prevDoc;
  }

  check(
    `Podsetnik formula (${tabs.length} tabova, ${svgBuilt} SVG rendera Lat+Ћир): Prizma/Piramida preko B i M + sve Pitagorine teoreme; Kocka/Kvadar/Tetraedar konačne formule; 0 NaN/[[`,
    tabs.length === 5 &&
      hasPrismBM &&
      hasPrismPyth &&
      hasCubeFinal &&
      hasCuboidFinal &&
      hasPyramidBM &&
      hasPyramid3Pyth &&
      hasTetraFinal &&
      svgBuilt === 10 &&
      svgIssues.length === 0,
    `prism=${hasPrismBM}/${hasPrismPyth}, cube=${hasCubeFinal}, cuboid=${hasCuboidFinal}, pyr=${hasPyramidBM}/${hasPyramid3Pyth}, tetra=${hasTetraFinal}, svgs=${svgBuilt}, issues=${svgIssues.join('; ')}`
  );
}

// 25.4 A4 štampa testa + ključ za nastavnika + a11y (tačno jedan h1 u DOM-u)
{
  const htmlText = readText('index.html');
  const uiRenderText = readText('assets/js/ui-render.js');
  const cssText = readText('assets/css/components.css');
  const printAndA11yOk =
    htmlText.includes('id="exam-print-sheet"') &&
    htmlText.includes('id="formulas-modal-root"') &&
    htmlText.includes('id="btn-open-formulas"') &&
    !uiRenderText.includes("h('h1', 'print-title')") &&
    cssText.includes('body.exam-print-mode .exam-print-sheet') &&
    cssText.includes('page-break-before: always');

  check(
    'A4 štampa testa + ključ za nastavnika i a11y (uklonjen skriveni h1 iz print bloka, dodati #exam-print-sheet i #formulas-modal-root)',
    printAndA11yOk,
    `printAndA11yOk=${printAndA11yOk}`
  );
}

// ============================================================================
// 26. KALENDAR VEŽBANJA (DNEVNIK RADA): AKTIVNOST, SERIJE, CILJEVI, BEDŽEVI I 7-DNEVNI SVG GRAFIK
// ============================================================================
section('26. Kalendar vežbanja (dailyActivity, serije, ciljevi, bedževi i 7-dnevni SVG grafik)');

// 26.1 recordDailyActivity, setDailyGoal, formatDurationShort i resetProgress
{
  const {
    DAILY_GOAL_OPTIONS,
    recordDailyActivity,
    getDayActivity,
    setDailyGoal,
    formatDurationShort,
    resetProgress: resetStateProgress
  } = stateMod;

  let st = createDefaultState();
  const baseRef = st;
  // Nula delte ne sme menjati referencu stanja
  st = recordDailyActivity(st, '2026-12-30', { tasks: 0, correct: 0, seconds: 0 });
  const noopOk = st === baseRef;

  st = recordDailyActivity(st, '2026-12-30', {
    tasks: 3,
    correct: 5, // mora se ograničiti na <= tasks (3)
    seconds: 420,
    domainId: 'brojevi'
  });
  st = recordDailyActivity(st, '2026-12-30', {
    tasks: 4,
    correct: 3,
    seconds: 180,
    sessions: 1,
    domainId: 'geometrija'
  });
  st = recordDailyActivity(st, '2026-12-30', {
    tasks: 10,
    correct: 8,
    seconds: 70000, // gornja granica mora biti 57 600 s (16h)
    exams: 1,
    domainCounts: { brojevi: 2, algebra: 3, merenje: 5 }
  });

  const day = getDayActivity(st, '2026-12-30');
  const accumOk =
    day.tasks === 17 &&
    day.correct === 14 &&
    day.seconds === 57600 &&
    day.sessions === 1 &&
    day.exams === 1 &&
    day.domains.brojevi === 5 &&
    day.domains.geometrija === 4 &&
    day.domains.algebra === 3 &&
    day.domains.merenje === 5;

  let stGoal = setDailyGoal(st, 20);
  const validGoalOk = stGoal.dailyGoal === 20;
  stGoal = setDailyGoal(stGoal, 7); // nevažeći cilj mora biti ignorisan
  const invalidGoalIgnoredOk = stGoal.dailyGoal === 20;

  const stReset = resetStateProgress(stGoal);
  const resetOk =
    Object.keys(stReset.dailyActivity || {}).length === 0 &&
    stReset.dailyGoal === 20;

  const durationFmtOk =
    formatDurationShort(0) === '0 min' &&
    formatDurationShort(30) === '< 1 min' &&
    formatDurationShort(60) === '1 min' &&
    formatDurationShort(1500) === '25 min' &&
    formatDurationShort(3600) === '1 h' &&
    formatDurationShort(5400) === '1 h 30 min';

  check(
    'state.js Kalendar: recordDailyActivity (akumulacija, cap 57 600 s, oblasti), setDailyGoal (5/10/20), formatDurationShort i resetProgress',
    Array.isArray(DAILY_GOAL_OPTIONS) &&
      DAILY_GOAL_OPTIONS.join(',') === '5,10,20' &&
      noopOk &&
      accumOk &&
      validGoalOk &&
      invalidGoalIgnoredOk &&
      resetOk &&
      durationFmtOk,
    `noop=${noopOk}, accum=${accumOk}, goal=${validGoalOk}/${invalidGoalIgnoredOk}, reset=${resetOk}, fmt=${durationFmtOk}`
  );
}

// 26.2 computeActivitySummary: aktivna serija (danas / juče / prekinuta), najduža serija, 7 dana i svih 6 bedževa
{
  const { recordDailyActivity, computeActivitySummary, setDailyGoal } = stateMod;
  const fixedToday = new Date(2026, 11, 30, 12, 0, 0); // 2026-12-30

  // Slučaj A: aktivnost zaključno sa juče (26, 27, 28, 29) -> trenutna serija 4 se čuva i ujutru 30.
  let stA = createDefaultState();
  for (const d of ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29']) {
    stA = recordDailyActivity(stA, d, { tasks: 5, correct: 4, seconds: 300, domainId: 'algebra' });
  }
  const sumA = computeActivitySummary(stA, fixedToday);
  const caseAOk = sumA.currentStreak === 4 && sumA.bestStreak === 4 && sumA.today.tasks === 0;

  // Slučaj B: prekinuta serija (samo 2026-12-20..2026-12-22) -> currentStreak === 0, bestStreak === 3
  let stB = createDefaultState();
  for (const d of ['2026-12-20', '2026-12-21', '2026-12-22']) {
    stB = recordDailyActivity(stB, d, { tasks: 4, correct: 4, seconds: 180, domainId: 'brojevi' });
  }
  const sumB = computeActivitySummary(stB, fixedToday);
  const caseBOk = sumB.currentStreak === 0 && sumB.bestStreak === 3;

  // Slučaj C: 7 dana uzastopno do danas (24..30), ukupno 105 zadataka, 1 završen test -> svih 6 bedževa otključano
  let stC = setDailyGoal(createDefaultState(), 10);
  const sevenDays = [
    '2026-12-24',
    '2026-12-25',
    '2026-12-26',
    '2026-12-27',
    '2026-12-28',
    '2026-12-29',
    '2026-12-30'
  ];
  sevenDays.forEach((d, idx) => {
    stC = recordDailyActivity(stC, d, {
      tasks: 15,
      correct: 12,
      seconds: 900,
      sessions: 1,
      exams: idx === 6 ? 1 : 0,
      domainId: 'geometrija'
    });
  });
  const sumC = computeActivitySummary(stC, fixedToday);
  const expectedBadges = ['first-task', 'goal-day', 'streak-3', 'streak-7', 'tasks-100', 'first-exam'];
  const allBadgesOk = expectedBadges.every((id) => sumC.unlockedBadgeIds.includes(id));
  const last7AscOk =
    sumC.last7Days.length === 7 &&
    sumC.last7Days[0].dateKey === '2026-12-24' &&
    sumC.last7Days[6].dateKey === '2026-12-30';
  const caseCOk =
    sumC.currentStreak === 7 &&
    sumC.bestStreak === 7 &&
    sumC.goalDaysCount === 7 &&
    sumC.totalTasks === 105 &&
    sumC.accuracyPercent === 80 &&
    sumC.totalSeconds === 6300 &&
    last7AscOk &&
    allBadgesOk;

  check(
    'computeActivitySummary: serije (danas, juče sačuvano, prekinuta=0), najduža serija, 7-dnevni niz i svih 6 bedževa',
    caseAOk && caseBOk && caseCOk,
    `caseA=${caseAOk} (cur=${sumA.currentStreak}), caseB=${caseBOk} (cur=${sumB.currentStreak}/best=${sumB.bestStreak}), caseC=${caseCOk} (badges=${sumC.unlockedBadgeIds.join(',')})`
  );
}

// 26.3 calendar-ui.js: 7-dnevni SVG grafikon smoke-test (Lat + Ћир, prazan i popunjen)
{
  const calendarMod = await import(pathToFileURL(path.join(ROOT, 'assets/js/calendar-ui.js')).href);
  const { recordDailyActivity, computeActivitySummary } = stateMod;
  const fixedToday = new Date(2026, 11, 30, 12, 0, 0);

  let stPop = createDefaultState();
  stPop = recordDailyActivity(stPop, '2026-12-28', { tasks: 6, correct: 5, seconds: 420, domainId: 'brojevi' });
  stPop = recordDailyActivity(stPop, '2026-12-30', { tasks: 12, correct: 11, seconds: 780, domainId: 'geometrija' });

  const summaries = [
    { name: 'empty', sum: computeActivitySummary(createDefaultState(), fixedToday) },
    { name: 'populated', sum: computeActivitySummary(stPop, fixedToday) }
  ];

  const prevDoc = globalThis.document;
  const makeMockEl = (tag) => ({
    tagName: String(tag).toUpperCase(),
    attrs: new Map(),
    children: [],
    textContent: '',
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
    },
    getAttribute(k) {
      return this.attrs.get(k) || null;
    },
    appendChild(ch) {
      this.children.push(ch);
      return ch;
    }
  });
  globalThis.document = {
    createElement: makeMockEl,
    createElementNS: (_ns, tag) => makeMockEl(tag),
    createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt ?? '') })
  };

  let renderedCount = 0;
  const svgIssues = [];
  try {
    for (const item of summaries) {
      for (const sc of ['latn', 'cyrl']) {
        const svg = calendarMod.buildWeeklyActivityChartSvg(item.sum, sc);
        renderedCount += 1;
        const dump = JSON.stringify(svg, (_k, v) => (v instanceof Map ? Object.fromEntries(v) : v));
        if (dump.includes('NaN') || dump.includes('undefined') || dump.includes('[[')) {
          svgIssues.push(`${item.name}/${sc}: neispravan SVG sadržaj`);
        }
        if (sc === 'latn' && !dump.includes('Dnevni cilj:')) {
          svgIssues.push(`${item.name}/latn: nedostaje oznaka Dnevni cilj:`);
        }
        if (sc === 'cyrl' && !dump.includes('Дневни циљ:')) {
          svgIssues.push(`${item.name}/cyrl: nedostaje ćirilična oznaka Дневни циљ:`);
        }
      }
    }
  } finally {
    globalThis.document = prevDoc;
  }

  check(
    `calendar-ui.js 7-dnevni SVG grafikon (${renderedCount} rendera Lat+Ћир, prazan i popunjen): 0 NaN/undefined/[[ i tačne oznake cilja`,
    renderedCount === 4 && svgIssues.length === 0,
    svgIssues.join('; ')
  );
}

// 26.4 HTML/SW/CSS integracija Kalendara vežbanja i regresioni zahtevi završne revizije (v29)
{
  const htmlText = readText('index.html');
  const swText = readText('sw.js');
  const cssText = readText('assets/css/components.css');
  const examUiText = readText('assets/js/exam-ui.js');
  const practiceUiText = readText('assets/js/practice-ui.js');
  const swMatch = swText.match(/const\s+CACHE_NAME\s*=\s*['"]malamatura-v(\d+)['"]/);
  const swVer = swMatch ? Number(swMatch[1]) : 0;

  const cyrDurationOk =
    stateMod.formatDurationShort(0, 'cyrl') === '0 мин' &&
    stateMod.formatDurationShort(30, 'cyrl') === '< 1 мин' &&
    stateMod.formatDurationShort(5400, 'cyrl') === '1 ч 30 мин';

  const auditFixesOk =
    examUiText.includes('it.isAnswered') &&
    !examUiText.includes('it.answered)') &&
    practiceUiText.includes('[data-practice-formulas]') &&
    htmlText.includes('rel="canonical"');

  const wiringOk =
    htmlText.includes('id="btn-open-calendar"') &&
    htmlText.includes('id="topbar-streak-pill"') &&
    htmlText.includes('id="calendar-modal-root"') &&
    swText.includes("'./assets/js/calendar-ui.js'") &&
    swVer >= 29 &&
    cssText.includes('#calendar-modal-root') &&
    cssText.includes('.calendar-days-grid') &&
    cyrDurationOk &&
    auditFixesOk;

  check(
    'Integracija Kalendara vežbanja i završna revizija (v29): #btn-open-calendar, sw.js (v29+), ćirilične jedinice (ч/мин), isAnswered u exam-ui, Enter na Formule i canonical SEO',
    wiringOk,
    `swVer=${swVer}, cyrDurationOk=${cyrDurationOk}, auditFixesOk=${auditFixesOk}, wiringOk=${wiringOk}`
  );
}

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
