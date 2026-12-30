/**
 * Registar dinamičkih generatora zadataka i provera tačnosti odgovora (Faza 2).
 * Čist ES modul bez spoljnih zavisnosti, bez eval/innerHTML.
 */

import { t } from '../transliterate.js';

const registeredPacks = new Map();
const registeredGenerators = new Map();

export const TASKS_PHASE = {
  currentPhase: 2,
  tasksAvailable: true,
  plannedTasksPerTopic: 5,
  activeModules: [
    'brojevi-operacije:basic',
    'algebra-funkcije:basic',
    'geometrija:basic',
    'merenje:basic',
    'obrada-podataka:basic',
    'brojevi-operacije:intermediate',
    'algebra-funkcije:intermediate',
    'geometrija:intermediate',
    'merenje:intermediate',
    'obrada-podataka:intermediate',
    'brojevi-operacije:advanced',
    'algebra-funkcije:advanced',
    'geometrija:advanced',
    'merenje:advanced',
    'obrada-podataka:advanced'
  ]
};

export const BASIC_EXAM_DOMAIN_ORDER = [
  'brojevi-operacije',
  'algebra-funkcije',
  'geometrija',
  'merenje',
  'obrada-podataka'
];

const UNIT_ALIASES = {
  din: ['din', 'din.', 'dinara', 'dinar', 'rsd'],
  dinara: ['din', 'din.', 'dinara', 'dinar', 'rsd'],
  dinar: ['din', 'din.', 'dinara', 'dinar', 'rsd'],
  '%': ['%', 'posto', 'odsto'],
  strana: ['strana', 'strane', 'stranu', 'str', 'str.'],
  strane: ['strana', 'strane', 'stranu', 'str', 'str.'],
  stranu: ['strana', 'strane', 'stranu', 'str', 'str.'],
  učenika: ['učenika', 'ucenika', 'učenik', 'ucenik'],
  učenik: ['učenika', 'ucenika', 'učenik', 'ucenik'],
  poena: ['poena', 'poen', 'bodova', 'boda', 'bod'],
  poen: ['poena', 'poen', 'bodova', 'boda', 'bod'],
  bodova: ['bodova', 'boda', 'bod', 'poena', 'poen'],
  boda: ['bodova', 'boda', 'bod', 'poena', 'poen'],
  bod: ['bodova', 'boda', 'bod', 'poena', 'poen'],
  knjiga: ['knjiga', 'knjige', 'knjigu'],
  knjige: ['knjiga', 'knjige', 'knjigu'],
  ulaznica: ['ulaznica', 'ulaznice', 'ulaznicu'],
  ulaznice: ['ulaznica', 'ulaznice', 'ulaznicu'],
  sadnica: ['sadnica', 'sadnice', 'sadnicu'],
  sadnice: ['sadnica', 'sadnice', 'sadnicu'],
  ocena: ['ocena', 'ocene', 'ocenu'],
  ocene: ['ocena', 'ocene', 'ocenu'],
  krugova: ['krugova', 'kruga', 'krug'],
  kruga: ['krugova', 'kruga', 'krug'],
  krug: ['krugova', 'kruga', 'krug'],
  zadataka: ['zadataka', 'zadatka', 'zadatak'],
  zadatka: ['zadataka', 'zadatka', 'zadatak'],
  zadatak: ['zadataka', 'zadatka', 'zadatak'],
  stabala: ['stabala', 'stablo', 'stabla'],
  stabla: ['stabala', 'stablo', 'stabla'],
  stablo: ['stabala', 'stablo', 'stabla'],
  minuta: ['minuta', 'minut', 'min', 'min.'],
  minut: ['minuta', 'minut', 'min', 'min.'],
  sekundi: ['sekundi', 'sekunda', 'sekunde', 'sekundu', 'sek', 'sek.', 's'],
  sekunde: ['sekundi', 'sekunda', 'sekunde', 'sekundu', 'sek', 'sek.', 's'],
  sekundu: ['sekundi', 'sekunda', 'sekunde', 'sekundu', 'sek', 'sek.', 's'],
  sekunda: ['sekundi', 'sekunda', 'sekunde', 'sekundu', 'sek', 'sek.', 's'],
  dana: ['dana', 'dan'],
  dan: ['dana', 'dan'],
  h: ['h', 'sati', 'sata', 'sat', 'časova', 'časa', 'čas'],
  sati: ['sati', 'sata', 'sat', 'h', 'časova', 'časa', 'čas'],
  '°c': ['°c', '° c', 'c', '°ц', '° ц', 'ц', '°с', '° с', '°', 'stepeni celzijusa', 'stepena celzijusa', 'stepen celzijusa', 'stepeni', 'stepena', 'stepen'],
  c: ['°c', '° c', 'c', '°ц', '° ц', 'ц', '°с', '° с'],
  '°': ['°', 'stepeni', 'stepena', 'stepen'],
  "'": ["'", '′', '’', 'min', 'min.', 'minuta', 'minut'],
  cm: ['cm', 'centimetara', 'centimetra', 'centimetar'],
  dm: ['dm', 'decimetara', 'decimetra', 'decimetar'],
  m: ['m', 'metara', 'metra', 'metar'],
  km: ['km', 'kilometara', 'kilometra', 'kilometar'],
  g: ['g', 'grama', 'gram', 'gr', 'gr.'],
  kg: ['kg', 'kilograma', 'kilogram'],
  l: ['l', 'litara', 'litra', 'litar'],
  'cm²': ['cm²', 'cm2', 'cm^2', 'kvadratnih centimetara', 'kvadratna centimetra', 'kvadratni centimetar'],
  'dm²': ['dm²', 'dm2', 'dm^2', 'kvadratnih decimetara', 'kvadratna decimetra', 'kvadratni decimetar'],
  'm²': ['m²', 'm2', 'm^2', 'kvadratnih metara', 'kvadratna metra', 'kvadratni metar'],
  'cm³': ['cm³', 'cm3', 'cm^3', 'kubnih centimetara', 'kubna centimetra', 'kubni centimetar'],
  'dm³': ['dm³', 'dm3', 'dm^3', 'kubnih decimetara', 'kubna decimetra', 'kubni decimetar', 'l', 'litara', 'litra', 'litar'],
  'm³': ['m³', 'm3', 'm^3', 'kubnih metara', 'kubna metra', 'kubni metar'],
  a: ['a', 'ari', 'ara', 'ar']
};

function shuffleCopy(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function bigAbs(n) {
  return n < 0n ? -n : n;
}

function bigGcd(a, b) {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x === 0n ? 1n : x;
}

function reduceRational(num, den) {
  if (den === 0n) return null;
  let n = num;
  let d = den;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  if (n === 0n) {
    return { num: 0n, den: 1n };
  }
  const g = bigGcd(n, d);
  return { num: n / g, den: d / g };
}

function formatBigIntSerbian(n) {
  const neg = n < 0n;
  const digits = (neg ? -n : n).toString();
  let grouped = digits;
  if (digits.length >= 4) {
    grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
  return neg ? `−${grouped}` : grouped;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripOptionalUnit(input, unit, acceptedUnits = null) {
  const unitList = [];
  if (typeof unit === 'string' && unit.trim()) {
    unitList.push(unit.trim());
  }
  if (Array.isArray(acceptedUnits)) {
    for (const u of acceptedUnits) {
      if (typeof u === 'string' && u.trim()) {
        unitList.push(u.trim());
      }
    }
  }
  if (unitList.length === 0) return input;

  const variants = new Set();
  for (const trimmedUnit of unitList) {
    const key = trimmedUnit.toLowerCase();
    const baseAliases = UNIT_ALIASES[key] || [trimmedUnit];
    for (const alias of baseAliases) {
      variants.add(alias);
      variants.add(t(alias, 'cyrl'));
    }
    variants.add(trimmedUnit);
    variants.add(t(trimmedUnit, 'cyrl'));
  }

  const sorted = Array.from(variants)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  for (const variant of sorted) {
    const pattern = new RegExp(`(?:\\s*)${escapeRegex(variant)}\\.?$`, 'iu');
    if (pattern.test(input)) {
      return input.replace(pattern, '').trim();
    }
  }
  return input;
}

function parseNumericStringToRational(rawStr, unit = '', acceptedUnits = null, { allowSingleThousandDot = false } = {}) {
  if (typeof rawStr !== 'string') return null;

  let s = rawStr.replace(/\[\[|\]\]/g, '').trim();
  if (!s) return { empty: true };

  // Opcioni jednoslovni prefiks promenljive (npr. "x = 12", "y = −4", "P = 36 cm²", "α = 45°")
  const varPrefixMatch = /^[A-Za-zА-Яа-яČčĆćĐđŠšŽžα-ωΑ-Ω][₀-₉0-9]?\s*=\s*(.+)$/.exec(s);
  if (varPrefixMatch) {
    s = varPrefixMatch[1].trim();
    if (!s) return { empty: true };
  }

  s = stripOptionalUnit(s, unit, acceptedUnits);
  if (!s) return { empty: true };

  // Normalizuj minus/crtice pre provere mešovitog broja (pre uklanjanja razmaka!)
  const normDash = s.replace(/[−–—]/g, '-').trim();
  if (!normDash) return { empty: true };

  // 0. Mešoviti broj: "5 1/2", "-2 3/4" (mora pre uklanjanja razmaka da "5 1/2" ne postane "51/2"!)
  const mixedMatch = /^([+-]?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(normDash);
  if (mixedMatch) {
    const sign = mixedMatch[1] === '-' ? -1n : 1n;
    const whole = BigInt(mixedMatch[2]);
    const rawNum = BigInt(mixedMatch[3]);
    const rawDen = BigInt(mixedMatch[4]);
    if (rawDen === 0n) return null;
    const totalNum = whole * rawDen + rawNum;
    const rat = reduceRational(sign * totalNum, rawDen);
    if (!rat) return null;
    const displaySign = sign < 0n && totalNum !== 0n ? '−' : '';
    return {
      rational: rat,
      normalizedUser: `${displaySign}${whole.toString()} ${rawNum.toString()}/${rawDen.toString()}`
    };
  }

  // Ukloni sve vrste razmaka (uključujući razmake u hiljadama)
  s = normDash.replace(/[\s\u00A0\u202F]+/g, '');
  if (!s) return { empty: true };

  // Srpska tačka za hiljade:
  // - nedvosmisleno više tačaka ("1.200.000") ili tačka + zarez ("1.250,5")
  // - ili jedna tačka sa tačno 3 cifre kada je allowSingleThousandDot=true ("20.071")
  if (/^[+-]?\d{1,3}(?:\.\d{3}){2,}(?:,\d+)?$/.test(s) || /^[+-]?\d{1,3}(?:\.\d{3})+,\d+$/.test(s)) {
    s = s.replace(/\./g, '');
  } else if (allowSingleThousandDot && /^[+-]?\d{1,3}\.\d{3}$/.test(s)) {
    s = s.replace(/\./g, '');
  }

  // 1. Razlomak a/b
  const fracMatch = /^([+-]?)(\d+)\/(\d+)$/.exec(s);
  if (fracMatch) {
    const sign = fracMatch[1] === '-' ? -1n : 1n;
    const rawNum = BigInt(fracMatch[2]);
    const rawDen = BigInt(fracMatch[3]);
    if (rawDen === 0n) return null;
    const rat = reduceRational(sign * rawNum, rawDen);
    if (!rat) return null;
    const displaySign = sign < 0n && rawNum !== 0n ? '−' : '';
    return {
      rational: rat,
      normalizedUser: `${displaySign}${rawNum.toString()}/${rawDen.toString()}`
    };
  }

  // 2. Ceo ili decimalni broj (dozvoljava zarez i tačku)
  const decMatch = /^([+-]?)(?:(\d+)(?:[.,](\d+))?|[.,](\d+))$/.exec(s);
  if (!decMatch) return null;

  const isNeg = decMatch[1] === '-';
  const intPartStr = decMatch[2] || '0';
  const fracPartStr = decMatch[3] ?? decMatch[4] ?? '';

  const intBig = BigInt(intPartStr);
  const scale = 10n ** BigInt(fracPartStr.length);
  const fracBig = fracPartStr ? BigInt(fracPartStr) : 0n;
  const combined = intBig * scale + fracBig;
  const signedNum = isNeg && combined !== 0n ? -combined : combined;
  const rat = reduceRational(signedNum, scale);

  // Lep srpski prikaz normalizovanog unosa učenika
  let normalizedUser;
  if (!fracPartStr) {
    normalizedUser = formatBigIntSerbian(signedNum);
  } else {
    const cleanInt = formatBigIntSerbian(isNeg && combined !== 0n ? -intBig : intBig);
    const signPrefix = isNeg && combined !== 0n && intBig === 0n ? '−' : '';
    normalizedUser = `${signPrefix}${cleanInt},${fracPartStr}`;
  }

  return { rational: rat, normalizedUser };
}

function expectedValueToRational(numericValue) {
  if (numericValue && typeof numericValue === 'object' && 'num' in numericValue && 'den' in numericValue) {
    return reduceRational(BigInt(numericValue.num), BigInt(numericValue.den));
  }
  if (typeof numericValue === 'number' && Number.isFinite(numericValue)) {
    if (Number.isInteger(numericValue)) {
      return reduceRational(BigInt(numericValue), 1n);
    }
    // Eliminiši IEEE-754 binarni šum (npr. 0.30000000000000004 -> "0.3")
    const cleanStr = Number(numericValue.toPrecision(12)).toString();
    const parsed = parseNumericStringToRational(cleanStr);
    return parsed?.rational || null;
  }
  if (typeof numericValue === 'string') {
    const parsed = parseNumericStringToRational(numericValue);
    return parsed?.rational || null;
  }
  return null;
}

/**
 * Registruje paket statičkih zadataka (zadržano zbog kompatibilnosti sa Fazom 1).
 */
export function registerTaskPack(topicId, tasks) {
  if (typeof topicId !== 'string' || !Array.isArray(tasks)) return;
  registeredPacks.set(topicId, tasks);
}

/**
 * Registruje dinamičke generatore za zadatu temu.
 * @param {string} topicId - npr. 'brojevi-operacije:basic:1'
 * @param {Array<{ id: string, archetype: string, kind: 'mc4' | 'num', generate: Function }>} generators
 */
export function registerTopicGenerators(topicId, generators) {
  if (typeof topicId !== 'string' || !Array.isArray(generators)) return;
  const valid = generators.filter(
    (g) => g && typeof g.id === 'string' && typeof g.generate === 'function'
  );
  if (valid.length === 0) return;
  registeredGenerators.set(topicId, valid.slice());
}

/**
 * Vraća registrovane generatore za temu (korisno za QA i dijagnostiku).
 */
export function getTopicGenerators(topicId) {
  return (registeredGenerators.get(topicId) || []).slice();
}

/**
 * Vraća spisak svih topicId koji imaju registrovane generatore.
 */
export function getRegisteredTopicIds() {
  return Array.from(registeredGenerators.keys());
}

/**
 * Vraća statički paket zadataka ako postoji (kompatibilnost unazad).
 */
export function getTasksForTopic(topicId) {
  return registeredPacks.get(topicId) || [];
}

/**
 * Da li zadata tema ima dostupne zadatke za vežbanje.
 */
export function hasTasksForTopic(topicId) {
  const gens = registeredGenerators.get(topicId);
  if (gens && gens.length > 0) return true;
  const pack = registeredPacks.get(topicId);
  return Boolean(pack && pack.length > 0);
}

/**
 * Da li zadati nivo unutar oblasti ima barem jednu temu sa zadacima.
 */
export function hasTasksForDomainLevel(domainId, levelId) {
  const prefix = `${domainId}:${levelId}:`;
  for (const [topicId, gens] of registeredGenerators.entries()) {
    if (topicId.startsWith(prefix) && gens.length > 0) return true;
  }
  for (const [topicId, pack] of registeredPacks.entries()) {
    if (topicId.startsWith(prefix) && pack.length > 0) return true;
  }
  return false;
}

/**
 * Vraća broj tema koje imaju registrovane zadatke / generatore.
 */
export function getReadyTopicCount() {
  const ready = new Set();
  for (const [topicId, gens] of registeredGenerators.entries()) {
    if (gens.length > 0) ready.add(topicId);
  }
  for (const [topicId, pack] of registeredPacks.entries()) {
    if (pack.length > 0) ready.add(topicId);
  }
  return ready.size;
}

/**
 * Vraća okvirni broj dostupnih zadataka po sesiji za zadatu oblast (kompatibilnost unazad).
 */
export function getTaskCountForDomain(domainId) {
  const prefix = `${domainId}:`;
  const counted = new Set();
  let count = 0;

  for (const [topicId, gens] of registeredGenerators.entries()) {
    if (topicId.startsWith(prefix) && gens.length > 0) {
      counted.add(topicId);
      count += TASKS_PHASE.plannedTasksPerTopic;
    }
  }
  for (const [topicId, pack] of registeredPacks.entries()) {
    if (topicId.startsWith(prefix) && !counted.has(topicId)) {
      count += pack.length;
    }
  }
  return count;
}

/**
 * Da li je Faza 2 (interaktivni zadaci) aktivna.
 */
export function isTasksPhaseReady() {
  return (
    TASKS_PHASE.tasksAvailable &&
    (registeredGenerators.size > 0 || registeredPacks.size > 0)
  );
}

function getTaskSignature(candidate) {
  const visualKey = candidate.visual ? JSON.stringify(candidate.visual) : '';
  const optionsKey = Array.isArray(candidate.options)
    ? candidate.options.map((o) => o.label).sort().join('||')
    : '';
  return `${candidate.topicId}|${candidate.prompt.trim()}|${visualKey}|${candidate.answer?.display || ''}|${optionsKey}`;
}

function generateUniqueTaskFromGenerator(gen, seenKeys, maxAttempts = 25) {
  let lastTask = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = gen.generate();
    lastTask = candidate;
    const key = getTaskSignature(candidate);
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      return candidate;
    }
  }
  return lastTask;
}

/**
 * Generiše raznovrsnu rundu od `count` zadataka za datu temu.
 * Prolazi kroz sve arhetipove teme pre ponavljanja i sprečava identične promptove u istoj rundi.
 */
export function generateTopicSession(topicId, count = TASKS_PHASE.plannedTasksPerTopic) {
  const generators = registeredGenerators.get(topicId);
  if (!generators || generators.length === 0) return [];

  const targetCount = Math.max(1, Math.floor(Number(count) || TASKS_PHASE.plannedTasksPerTopic));
  const session = [];
  const seenPrompts = new Set();
  let lastArchetype = null;

  while (session.length < targetCount) {
    let pass = shuffleCopy(generators);
    // Izbegni da se isti arhetip pojavi dva puta uzastopno na granici krugova
    if (pass.length > 1 && lastArchetype && pass[0].archetype === lastArchetype) {
      const swapIdx = pass.findIndex((g) => g.archetype !== lastArchetype);
      if (swapIdx > 0) {
        const tmp = pass[0];
        pass[0] = pass[swapIdx];
        pass[swapIdx] = tmp;
      }
    }

    for (const gen of pass) {
      if (session.length >= targetCount) break;
      const task = generateUniqueTaskFromGenerator(gen, seenPrompts);
      if (task) {
        session.push(task);
        lastArchetype = gen.archetype;
      }
    }
  }

  return session;
}

/**
 * Generiše mešovitu rundu za ceo nivo jedne oblasti (npr. po 2 zadatka iz svake od 5 tema = 10).
 */
export function generateLevelSession(domainId, levelId, count = 10) {
  const prefix = `${domainId}:${levelId}:`;
  const matchingTopics = Array.from(registeredGenerators.keys())
    .filter((id) => id.startsWith(prefix) && registeredGenerators.get(id).length > 0)
    .sort((a, b) => {
      const idxA = Number(a.split(':').pop()) || 0;
      const idxB = Number(b.split(':').pop()) || 0;
      return idxA - idxB;
    });

  if (matchingTopics.length === 0) return [];

  const targetCount = Math.max(1, Math.floor(Number(count) || 10));
  const basePerTopic = Math.floor(targetCount / matchingTopics.length);
  const remainder = targetCount % matchingTopics.length;
  const extraOrder = shuffleCopy(matchingTopics).slice(0, remainder);
  const extraSet = new Set(extraOrder);

  const seenPrompts = new Set();
  const collected = [];

  for (const topicId of matchingTopics) {
    const topicQuota = basePerTopic + (extraSet.has(topicId) ? 1 : 0);
    if (topicQuota <= 0) continue;

    const generators = registeredGenerators.get(topicId);
    let produced = 0;

    while (produced < topicQuota) {
      const pass = shuffleCopy(generators);
      for (const gen of pass) {
        if (produced >= topicQuota) break;
        const task = generateUniqueTaskFromGenerator(gen, seenPrompts);
        if (task) {
          collected.push(task);
          produced += 1;
        }
      }
    }
  }

  return shuffleCopy(collected);
}

/**
 * Proverava odgovor učenika i vraća tačan deterministički rezultat sa pedagoškom povratnom porukom.
 * @returns {{ isCorrect: boolean, invalidFormat: boolean, normalizedUser: string, expectedDisplay: string, feedback: string }}
 */
export function checkTaskAnswer(task, rawAnswer) {
  if (!task || typeof task !== 'object') {
    return {
      isCorrect: false,
      invalidFormat: true,
      normalizedUser: '',
      expectedDisplay: '',
      feedback: 'Zadatak nije ispravno učitan.'
    };
  }

  if (task.kind === 'mc4') {
    const options = Array.isArray(task.options) ? task.options : [];
    const expectedOpt = options.find((o) => o.id === task.correctOptionId);
    const expectedDisplay = task.answer?.display ?? expectedOpt?.label ?? '';
    const chosenId = typeof rawAnswer === 'string' ? rawAnswer.trim() : '';
    const chosenOpt = options.find((o) => o.id === chosenId);

    if (!chosenOpt) {
      return {
        isCorrect: false,
        invalidFormat: true,
        normalizedUser: '',
        expectedDisplay,
        feedback: 'Izaberi jedan od četiri ponuđena odgovora.'
      };
    }

    const isCorrect = chosenOpt.id === task.correctOptionId;
    const feedback = isCorrect
      ? 'Tačno! Odlično urađeno.'
      : chosenOpt.mistakeNote ||
        'Nije tačno. Pogledaj postupak korak po korak i proveri gde je nastala razlika.';

    return {
      isCorrect,
      invalidFormat: false,
      normalizedUser: chosenOpt.label,
      expectedDisplay,
      feedback
    };
  }

  if (task.kind === 'num') {
    const expectedDisplay = task.answer?.display ?? '';
    const unit = task.answer?.unit ?? '';
    const acceptedUnits = Array.isArray(task.answer?.acceptedUnits) ? task.answer.acceptedUnits : null;
    const rawStr = rawAnswer == null ? '' : String(rawAnswer);
    const parsed = parseNumericStringToRational(rawStr, unit, acceptedUnits);

    if (parsed?.empty) {
      return {
        isCorrect: false,
        invalidFormat: true,
        normalizedUser: '',
        expectedDisplay,
        feedback: 'Unesi broj kao odgovor.'
      };
    }

    if (!parsed || !parsed.rational) {
      const cleaned = stripOptionalUnit(rawStr.replace(/\[\[|\]\]/g, '').trim(), unit, acceptedUnits);
      let feedback;
      if (/^[\s+\-−–—]+$/.test(cleaned)) {
        feedback = 'Posle znaka minus upiši i cifre broja (npr. −5).';
      } else if (/^[+\-−–—]?\s*\d+\s*\/\s*0+$/.test(cleaned)) {
        feedback = 'Imenilac razlomka ne može biti 0.';
      } else {
        feedback = 'Unos mora biti ispravan broj (npr. [[12]], [[−4]] ili [[3,5]]).';
      }
      return {
        isCorrect: false,
        invalidFormat: true,
        normalizedUser: rawStr.trim(),
        expectedDisplay,
        feedback
      };
    }

    const expectedRat = expectedValueToRational(task.answer?.numericValue);
    if (!expectedRat) {
      return {
        isCorrect: false,
        invalidFormat: false,
        normalizedUser: parsed.normalizedUser,
        expectedDisplay,
        feedback: 'Nije moguće proveriti odgovor za ovaj zadatak.'
      };
    }

    let finalParsed = parsed;
    let isCorrect =
      finalParsed.rational.num === expectedRat.num &&
      finalParsed.rational.den === expectedRat.den;

    // Ako učenik unese srpsku tačku za hiljade (npr. "20.071" za 20 071), proveri i to tumačenje
    // bez narušavanja engleskog decimalnog zapisa (npr. "1.125" za 1,125).
    if (!isCorrect && expectedRat.den === 1n && bigAbs(expectedRat.num) >= 1000n) {
      const altParsed = parseNumericStringToRational(rawStr, unit, acceptedUnits, {
        allowSingleThousandDot: true
      });
      if (
        altParsed &&
        altParsed.rational &&
        altParsed.rational.num === expectedRat.num &&
        altParsed.rational.den === expectedRat.den
      ) {
        finalParsed = altParsed;
        isCorrect = true;
      }
    }

    let feedback;
    if (isCorrect) {
      feedback = 'Tačno! Odlično urađeno.';
    } else if (
      expectedRat.num !== 0n &&
      finalParsed.rational.num === -expectedRat.num &&
      finalParsed.rational.den === expectedRat.den
    ) {
      feedback = 'Brojna vrednost je dobra, ali proveri predznak (plus/minus)!';
    } else {
      feedback = 'Nije tačno. Pogledaj postupak korak po korak i uporedi sa svojim računom.';
    }

    return {
      isCorrect,
      invalidFormat: false,
      normalizedUser: finalParsed.normalizedUser,
      expectedDisplay,
      feedback
    };
  }

  return {
    isCorrect: false,
    invalidFormat: true,
    normalizedUser: '',
    expectedDisplay: task.answer?.display ?? '',
    feedback: 'Nepoznat tip zadatka.'
  };
}

const EXAM_TASKS_PER_DOMAIN = 4;
const EXAM_MAX_BALANCE_ATTEMPTS = 15;

export const EXAM_LEVEL_ORDER = Object.freeze(['basic', 'intermediate', 'advanced']);
export const FINAL_EXAM_LEVEL_QUOTAS = Object.freeze({
  basic: 8,
  intermediate: 7,
  advanced: 5
});
export const MINI_EXAM_LEVEL_QUOTAS = Object.freeze({
  basic: 4,
  intermediate: 4,
  advanced: 2
});

const EXAM_NUM_BOUNDS = Object.freeze({
  basic: { min: 5, max: 8 },
  intermediate: { min: 5, max: 8 },
  advanced: { min: 6, max: 10 },
  final: { min: 6, max: 9 },
  mini: { min: 3, max: 5 }
});

/**
 * Normalizuje odeljenski kod testa (seed) za determinističko generisanje istog testa celom odeljenju.
 */
export function normalizeExamSeed(rawSeed) {
  if (typeof rawSeed !== 'string' && typeof rawSeed !== 'number') return '';
  return String(rawSeed)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

/**
 * Generiše kratak, čitljiv odeljenski kod (bez dvosmislenih znakova 0/O/1/I).
 */
export function generateFriendlyExamCode() {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `MM-${suffix}`;
}

function hashSeedString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seedUint32) {
  let a = seedUint32 >>> 0;
  return function seededRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function withSeededMathRandom(seedKey, fn) {
  const origRandom = Math.random;
  Math.random = createMulberry32(hashSeedString(seedKey));
  try {
    return fn();
  } finally {
    Math.random = origRandom;
  }
}

function getDomainIdFromTopicId(topicId) {
  if (typeof topicId !== 'string') return '';
  const colonIdx = topicId.indexOf(':');
  return colonIdx === -1 ? topicId : topicId.slice(0, colonIdx);
}

function getLevelIdFromTopicId(topicId) {
  if (typeof topicId !== 'string') return '';
  const parts = topicId.split(':');
  return parts.length >= 2 ? parts[1] : '';
}

function getTopicsForDomainLevel(domainId, levelId) {
  const prefix = `${domainId}:${levelId}:`;
  return Array.from(registeredGenerators.keys())
    .filter((id) => id.startsWith(prefix) && registeredGenerators.get(id).length > 0)
    .sort((a, b) => {
      const idxA = Number(a.split(':').pop()) || 0;
      const idxB = Number(b.split(':').pop()) || 0;
      return idxA - idxB;
    });
}

function getTaskExpectedDisplay(task) {
  if (!task || typeof task !== 'object') return '';
  if (task.kind === 'mc4') {
    const options = Array.isArray(task.options) ? task.options : [];
    const expectedOpt = options.find((o) => o.id === task.correctOptionId);
    return task.answer?.display ?? expectedOpt?.label ?? '';
  }
  return task.answer?.display ?? '';
}

function pickWeightedDomain(candidates, buckets) {
  let totalWeight = 0;
  for (const domainId of candidates) {
    totalWeight += buckets.get(domainId).length;
  }
  let r = Math.random() * totalWeight;
  for (const domainId of candidates) {
    r -= buckets.get(domainId).length;
    if (r < 0) return domainId;
  }
  return candidates[candidates.length - 1];
}

function interleaveWithoutAdjacentDomains(entries, forbiddenFirstDomainId = null) {
  const buckets = new Map();
  for (const entry of entries) {
    if (!buckets.has(entry.domainId)) {
      buckets.set(entry.domainId, []);
    }
    buckets.get(entry.domainId).push(entry.task);
  }
  for (const [domainId, list] of buckets.entries()) {
    buckets.set(domainId, shuffleCopy(list));
  }

  const domainIds = Array.from(buckets.keys());
  const result = [];
  let remaining = entries.length;
  let prevDomainId = forbiddenFirstDomainId;

  while (remaining > 0) {
    const remAfter = remaining - 1;
    const maxForChosen = Math.floor(remAfter / 2);
    const maxForOther = Math.ceil(remAfter / 2);

    const safeCandidates = [];
    for (const d of domainIds) {
      const count = buckets.get(d).length;
      if (count === 0 || d === prevDomainId) continue;
      if (count - 1 > maxForChosen) continue;

      let othersOk = true;
      for (const other of domainIds) {
        if (other === d) continue;
        if (buckets.get(other).length > maxForOther) {
          othersOk = false;
          break;
        }
      }
      if (othersOk) {
        safeCandidates.push(d);
      }
    }

    let chosenDomain = null;
    if (safeCandidates.length > 0) {
      chosenDomain = pickWeightedDomain(safeCandidates, buckets);
    } else {
      const fallback = domainIds
        .filter((d) => buckets.get(d).length > 0 && d !== prevDomainId)
        .sort((a, b) => buckets.get(b).length - buckets.get(a).length);
      if (fallback.length > 0) {
        chosenDomain = fallback[0];
      } else {
        chosenDomain = domainIds.find((d) => buckets.get(d).length > 0);
      }
    }

    const nextTask = buckets.get(chosenDomain).pop();
    result.push(nextTask);
    prevDomainId = chosenDomain;
    remaining -= 1;
  }

  return result;
}

function rebalanceExamEntries(entries, seenKeys, minNum, maxNum) {
  let numCount = entries.filter((e) => e.task.kind === 'num').length;

  if (numCount < minNum) {
    const candidates = shuffleCopy(entries.filter((e) => e.task.kind !== 'num'));
    for (const entry of candidates) {
      if (numCount >= minNum) break;
      const numGens = (registeredGenerators.get(entry.topicId) || []).filter(
        (g) => g.kind === 'num'
      );
      if (numGens.length === 0) continue;
      const gen = numGens[Math.floor(Math.random() * numGens.length)];
      const replacement = generateUniqueTaskFromGenerator(gen, seenKeys);
      if (replacement && replacement.kind === 'num') {
        entry.task = replacement;
        numCount += 1;
      }
    }
  } else if (numCount > maxNum) {
    const candidates = shuffleCopy(entries.filter((e) => e.task.kind === 'num'));
    for (const entry of candidates) {
      if (numCount <= maxNum) break;
      const mc4Gens = (registeredGenerators.get(entry.topicId) || []).filter(
        (g) => g.kind === 'mc4'
      );
      if (mc4Gens.length === 0) continue;
      const gen = mc4Gens[Math.floor(Math.random() * mc4Gens.length)];
      const replacement = generateUniqueTaskFromGenerator(gen, seenKeys);
      if (replacement && replacement.kind === 'mc4') {
        entry.task = replacement;
        numCount -= 1;
      }
    }
  }

  return numCount < minNum ? minNum - numCount : numCount > maxNum ? numCount - maxNum : 0;
}

function buildFinalExamPlan() {
  // Svaka od 5 oblasti dobija po 4 zadatka i obuhvata sva 3 nivoa:
  // 3 nasumične oblasti dobijaju (2 osnovna, 1 srednji, 1 napredni),
  // 2 preostale oblasti dobijaju (1 osnovni, 2 srednja, 1 napredni).
  // Ukupno: 8 osnovnih + 7 srednjih + 5 naprednih = 20 zadataka (zvanična ZVKOV raspodela).
  const shuffledDomains = shuffleCopy(BASIC_EXAM_DOMAIN_ORDER);
  const plan = new Map();
  shuffledDomains.forEach((domainId, idx) => {
    if (idx < 3) {
      plan.set(domainId, { basic: 2, intermediate: 1, advanced: 1 });
    } else {
      plan.set(domainId, { basic: 1, intermediate: 2, advanced: 1 });
    }
  });
  return plan;
}

function buildMiniExamPlan() {
  // Svaka od 5 oblasti dobija tačno po 2 zadatka (ukupno 10 zadataka):
  // 2 oblasti: (1 osnovni, 1 napredni), 2 oblasti: (1 osnovni, 1 srednji), 1 oblast: (2 srednja).
  // Ukupno: 4 osnovna (1–4) + 4 srednja (5–8) + 2 napredna (9–10) = 10 zadataka.
  const shuffledDomains = shuffleCopy(BASIC_EXAM_DOMAIN_ORDER);
  const plan = new Map();
  shuffledDomains.forEach((domainId, idx) => {
    if (idx < 2) {
      plan.set(domainId, { basic: 1, intermediate: 0, advanced: 1 });
    } else if (idx < 4) {
      plan.set(domainId, { basic: 1, intermediate: 1, advanced: 0 });
    } else {
      plan.set(domainId, { basic: 0, intermediate: 2, advanced: 0 });
    }
  });
  return plan;
}

function orderMultiLevelExamEntries(entries) {
  const ordered = [];
  let prevLastDomain = null;

  for (const levelId of EXAM_LEVEL_ORDER) {
    const tierEntries = entries.filter((e) => e.levelId === levelId);
    const tierTasks = interleaveWithoutAdjacentDomains(tierEntries, prevLastDomain);
    if (tierTasks.length > 0) {
      ordered.push(...tierTasks);
      prevLastDomain = getDomainIdFromTopicId(tierTasks[tierTasks.length - 1]?.topicId);
    }
  }

  return ordered;
}

/**
 * Vraća true ako svih 5 oblasti iz BASIC_EXAM_DOMAIN_ORDER imaju bar 4 registrovane teme za dati nivo
 * (odnosno za sva 3 nivoa kada je levelId === 'final' ili 'mini').
 */
export function isFullLevelExamReady(levelId = 'basic') {
  if (typeof levelId !== 'string' || !levelId) return false;
  if (levelId === 'final' || levelId === 'mini') {
    return EXAM_LEVEL_ORDER.every((lvl) => isFullLevelExamReady(lvl));
  }
  return BASIC_EXAM_DOMAIN_ORDER.every(
    (domainId) => getTopicsForDomainLevel(domainId, levelId).length >= EXAM_TASKS_PER_DOMAIN
  );
}

function generateExamInternal(levelId) {
  const bounds = EXAM_NUM_BOUNDS[levelId] || EXAM_NUM_BOUNDS.basic;
  let bestEntries = null;
  let bestDistance = Infinity;

  if (levelId === 'final' || levelId === 'mini') {
    for (let attempt = 0; attempt < EXAM_MAX_BALANCE_ATTEMPTS; attempt += 1) {
      const seenKeys = new Set();
      const entries = [];
      const plan = levelId === 'mini' ? buildMiniExamPlan() : buildFinalExamPlan();

      for (const domainId of BASIC_EXAM_DOMAIN_ORDER) {
        const quotas = plan.get(domainId);
        for (const tierLevel of EXAM_LEVEL_ORDER) {
          const need = quotas[tierLevel] || 0;
          if (need === 0) continue;
          const selectedTopics = shuffleCopy(getTopicsForDomainLevel(domainId, tierLevel)).slice(
            0,
            need
          );
          for (const topicId of selectedTopics) {
            const generators = registeredGenerators.get(topicId);
            const gen = generators[Math.floor(Math.random() * generators.length)];
            const task = generateUniqueTaskFromGenerator(gen, seenKeys);
            if (task) {
              entries.push({ domainId, levelId: tierLevel, topicId, task });
            }
          }
        }
      }

      const distance = rebalanceExamEntries(entries, seenKeys, bounds.min, bounds.max);
      if (distance === 0) {
        return orderMultiLevelExamEntries(entries);
      }
      if (distance < bestDistance) {
        bestDistance = distance;
        bestEntries = entries;
      }
    }

    return bestEntries ? orderMultiLevelExamEntries(bestEntries) : [];
  }

  for (let attempt = 0; attempt < EXAM_MAX_BALANCE_ATTEMPTS; attempt += 1) {
    const seenKeys = new Set();
    const entries = [];

    for (const domainId of BASIC_EXAM_DOMAIN_ORDER) {
      const selectedTopics = shuffleCopy(getTopicsForDomainLevel(domainId, levelId)).slice(
        0,
        EXAM_TASKS_PER_DOMAIN
      );

      for (const topicId of selectedTopics) {
        const generators = registeredGenerators.get(topicId);
        const gen = generators[Math.floor(Math.random() * generators.length)];
        const task = generateUniqueTaskFromGenerator(gen, seenKeys);
        if (task) {
          entries.push({ domainId, levelId, topicId, task });
        }
      }
    }

    const distance = rebalanceExamEntries(entries, seenKeys, bounds.min, bounds.max);
    if (distance === 0) {
      return interleaveWithoutAdjacentDomains(entries);
    }

    if (distance < bestDistance) {
      bestDistance = distance;
      bestEntries = entries;
    }
  }

  return bestEntries ? interleaveWithoutAdjacentDomains(bestEntries) : [];
}

/**
 * Generiše puni test (20 zadataka za basic/intermediate/advanced/final, 10 zadataka za mini).
 * Ako se prosledi `options.seed`, generisanje je 100% determinističko za ceo razred (odeljenski kod).
 */
export function generateFullLevelExam(levelId = 'basic', options = {}) {
  if (!isFullLevelExamReady(levelId)) return [];
  const normalizedSeed = normalizeExamSeed(options?.seed || '');
  if (normalizedSeed) {
    return withSeededMathRandom(`malamatura:${levelId}:${normalizedSeed}`, () =>
      generateExamInternal(levelId)
    );
  }
  return generateExamInternal(levelId);
}

/**
 * Skalira broj tačnih odgovora (0..20) na bodove male mature (0..14; 1 tačan = 0,7 boda)
 * čistom celobrojnom aritmetikom bez IEEE-754 float grešaka.
 */
export function formatScaledExamPoints(correctCount) {
  const num = Number(correctCount);
  const safe = Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  const tenths = safe * 7;
  const whole = Math.floor(tenths / 10);
  const rem = tenths % 10;
  return rem === 0 ? String(whole) : `${whole},${rem}`;
}

/**
 * Ocenjuje ceo test na osnovu niza zadataka i odgovora po indeksu.
 */
export function gradeExam(tasks, answersByIndex) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeAnswers = answersByIndex != null && typeof answersByIndex === 'object' ? answersByIndex : {};

  const domainCounts = new Map();
  for (const domainId of BASIC_EXAM_DOMAIN_ORDER) {
    domainCounts.set(domainId, { correct: 0, total: 0 });
  }

  const levelCounts = new Map();
  for (const lvlId of EXAM_LEVEL_ORDER) {
    levelCounts.set(lvlId, { correct: 0, total: 0 });
  }

  const items = [];
  let correct = 0;
  let answeredCount = 0;
  let invalidCount = 0;

  for (let i = 0; i < safeTasks.length; i += 1) {
    const task = safeTasks[i];
    const domainId = getDomainIdFromTopicId(task?.topicId);
    const levelId = getLevelIdFromTopicId(task?.topicId);
    const rawAnswer = safeAnswers[i];
    const isEmpty = rawAnswer == null || String(rawAnswer).trim() === '';

    let isAnswered;
    let isCorrect;
    let invalidFormat;
    let normalizedUser;
    let expectedDisplay;
    let feedback;

    if (isEmpty) {
      isAnswered = false;
      isCorrect = false;
      invalidFormat = false;
      normalizedUser = '';
      expectedDisplay = getTaskExpectedDisplay(task);
      feedback = 'Zadatak nije odgovoren.';
    } else {
      const checked = checkTaskAnswer(task, rawAnswer);
      isAnswered = true;
      isCorrect = Boolean(checked.isCorrect);
      invalidFormat = Boolean(checked.invalidFormat);
      normalizedUser = checked.normalizedUser;
      expectedDisplay = checked.expectedDisplay;
      feedback = checked.feedback;
    }

    if (isAnswered) answeredCount += 1;
    if (isCorrect) correct += 1;
    if (invalidFormat) invalidCount += 1;

    if (domainCounts.has(domainId)) {
      const bucket = domainCounts.get(domainId);
      bucket.total += 1;
      if (isCorrect) bucket.correct += 1;
    }

    if (levelCounts.has(levelId)) {
      const lBucket = levelCounts.get(levelId);
      lBucket.total += 1;
      if (isCorrect) lBucket.correct += 1;
    }

    items.push({
      index: i,
      task,
      domainId,
      levelId,
      rawAnswer: rawAnswer ?? null,
      isAnswered,
      isCorrect,
      invalidFormat,
      normalizedUser,
      expectedDisplay,
      feedback
    });
  }

  const total = safeTasks.length;
  const unansweredCount = total - answeredCount;
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  const scaledPoints = formatScaledExamPoints(correct);
  const maxScaledPoints = total > 0 ? formatScaledExamPoints(total) : '14';

  let readinessTier;
  if (percent >= 90) {
    readinessTier = 'mastered';
  } else if (percent >= 75) {
    readinessTier = 'good';
  } else if (percent >= 55) {
    readinessTier = 'partial';
  } else {
    readinessTier = 'needs_work';
  }

  const byDomain = BASIC_EXAM_DOMAIN_ORDER.map((domainId) => {
    const stats = domainCounts.get(domainId);
    const dPercent = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
    return {
      domainId,
      correct: stats.correct,
      total: stats.total,
      percent: dPercent
    };
  });

  const byLevel = EXAM_LEVEL_ORDER.map((lvlId) => {
    const stats = levelCounts.get(lvlId);
    const lPercent = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
    return {
      levelId: lvlId,
      correct: stats.correct,
      total: stats.total,
      percent: lPercent
    };
  }).filter((entry) => entry.total > 0);

  let weakestDomainId = null;
  if (total > 0 && correct < total) {
    let minCorrect = Infinity;
    for (const d of byDomain) {
      if (d.total > 0 && d.correct < minCorrect) {
        minCorrect = d.correct;
        weakestDomainId = d.domainId;
      }
    }
  }

  let weakestLevelId = null;
  if (byLevel.length > 1 && total > 0 && correct < total) {
    let minPercent = Infinity;
    for (const l of byLevel) {
      if (l.total > 0 && l.percent < minPercent) {
        minPercent = l.percent;
        weakestLevelId = l.levelId;
      }
    }
  }

  return {
    total,
    correct,
    answeredCount,
    unansweredCount,
    invalidCount,
    percent,
    scaledPoints,
    maxScaledPoints,
    readinessTier,
    byDomain,
    byLevel,
    weakestDomainId,
    weakestLevelId,
    items
  };
}

