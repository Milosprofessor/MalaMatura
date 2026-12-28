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
    'obrada-podataka:basic'
  ]
};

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
  '°c': ['°c', '° c', 'c', '°ц', '° ц', 'ц', '°с', '° с', '°', 'stepeni celzijusa', 'stepena celzijusa', 'stepen celzijusa', 'stepeni', 'stepena', 'stepen'],
  c: ['°c', '° c', 'c', '°ц', '° ц', 'ц', '°с', '° с'],
  '°': ['°', 'stepeni', 'stepena', 'stepen'],
  "'": ["'", '′', '’', 'min', 'min.', 'minuta', 'minut'],
  cm: ['cm', 'centimetara', 'centimetra', 'centimetar'],
  m: ['m', 'metara', 'metra', 'metar'],
  g: ['g', 'grama', 'gram', 'gr', 'gr.'],
  kg: ['kg', 'kilograma', 'kilogram'],
  'cm²': ['cm²', 'cm2', 'cm^2', 'kvadratnih centimetara', 'kvadratna centimetra', 'kvadratni centimetar'],
  'm²': ['m²', 'm2', 'm^2', 'kvadratnih metara', 'kvadratna metra', 'kvadratni metar'],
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

function parseNumericStringToRational(rawStr, unit = '', acceptedUnits = null) {
  if (typeof rawStr !== 'string') return null;

  let s = rawStr.replace(/\[\[|\]\]/g, '').trim();
  if (!s) return { empty: true };

  s = stripOptionalUnit(s, unit, acceptedUnits);
  if (!s) return { empty: true };

  // Normalizuj minus/crtice i ukloni sve vrste razmaka (uključujući razmake u hiljadama)
  s = s.replace(/[−–—]/g, '-').replace(/[\s\u00A0\u202F]+/g, '');
  if (!s) return { empty: true };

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

    const isCorrect =
      parsed.rational.num === expectedRat.num &&
      parsed.rational.den === expectedRat.den;

    let feedback;
    if (isCorrect) {
      feedback = 'Tačno! Odlično urađeno.';
    } else if (
      expectedRat.num !== 0n &&
      parsed.rational.num === -expectedRat.num &&
      parsed.rational.den === expectedRat.den
    ) {
      feedback = 'Brojna vrednost je dobra, ali proveri predznak (plus/minus)!';
    } else {
      feedback = 'Nije tačno. Pogledaj postupak korak po korak i uporedi sa svojim računom.';
    }

    return {
      isCorrect,
      invalidFormat: false,
      normalizedUser: parsed.normalizedUser,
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
