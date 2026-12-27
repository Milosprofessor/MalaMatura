/**
 * Faza 2 — Matematički generatori za oblast:
 * Brojevi i operacije sa njima — Osnovni nivo (MA.1.1)
 *
 * Pokriva svih 5 tema (brojevi-operacije:basic:1 .. 5) i svih 18 pedagoških arhetipova.
 * Čist ES modul bez spoljnih zavisnosti, bez floating-point grešaka, bez eval/innerHTML.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), znak ≈ za zaokrugljivanje i [[...]] zaštita za ćirilicu.
 */

import { registerTopicGenerators } from './registry.js';

let taskSeq = 0;

function nextTaskId(topicId, archetype) {
  taskSeq += 1;
  return `${topicId}:${archetype}:${taskSeq}`;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x === 0 ? 1 : x;
}

function lcm(a, b) {
  return Math.abs((a / gcd(a, b)) * b);
}

function primeFactors(n) {
  const factors = [];
  let rem = n;
  let d = 2;
  while (d * d <= rem) {
    while (rem % d === 0) {
      factors.push(d);
      rem /= d;
    }
    d += d === 2 ? 1 : 2;
  }
  if (rem > 1) factors.push(rem);
  return factors;
}

/**
 * Formatira ceo broj u srpskoj notaciji: pravi minus (−), razmak za hiljade (|n| >= 1000), nikad −0.
 */
function fmtInt(n) {
  const clean = Object.is(n, -0) || n === 0 ? 0 : Math.trunc(n);
  const neg = clean < 0;
  const digits = String(Math.abs(clean));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

/**
 * Formatira broj za upotrebu posle binarnog operatora (+, −, ·, :): negativan broj uvek u zagradi.
 */
function fmtAfterOp(n) {
  return n < 0 ? `(${fmtInt(n)})` : fmtInt(n);
}

/**
 * Tačno formatiranje decimalnog broja iz skaliranog celog broja (npr. scaledInt = -125, decimals = 2 -> '−1,25').
 * Ne koristi float aritmetiku!
 */
function fmtScaledDecimal(scaledInt, decimals, { stripTrailingZeros = false } = {}) {
  const clean = Object.is(scaledInt, -0) || scaledInt === 0 ? 0 : Math.trunc(scaledInt);
  const neg = clean < 0;
  const absVal = Math.abs(clean);

  if (decimals === 0) {
    return fmtInt(clean);
  }

  const factor = 10 ** decimals;
  const intPart = Math.floor(absVal / factor);
  let fracStr = String(absVal % factor).padStart(decimals, '0');

  if (stripTrailingZeros) {
    fracStr = fracStr.replace(/0+$/, '');
  }

  const intStr = fmtInt(intPart);
  if (!fracStr) {
    return neg && intPart > 0 ? `−${intStr}` : intStr;
  }
  return `${neg ? '−' : ''}${intStr},${fracStr}`;
}

/**
 * Formatira skraćeni razlomak (ili ceo broj ako je imenilac 1).
 */
function fmtFrac(num, den) {
  if (num === 0) return '0';
  const neg = (num < 0) !== (den < 0);
  const a = Math.abs(num);
  const b = Math.abs(den);
  const sign = neg ? '−' : '';
  if (b === 1) return `${sign}${fmtInt(a)}`;
  return `${sign}${a}/${b}`;
}

function reducedFracKey(num, den) {
  if (num === 0) return '0/1';
  const neg = (num < 0) !== (den < 0);
  const g = gcd(num, den);
  return `${neg ? '-' : ''}${Math.abs(num) / g}/${Math.abs(den) / g}`;
}

/**
 * Srpska promena imenica/fraza uz brojeve:
 * 11–19 → form5; završava se na 1 → form1; na 2–4 → form234; ostalo → form5.
 */
function pluralSr(n, form1, form234, form5) {
  const abs = Math.abs(Math.trunc(n));
  const last2 = abs % 100;
  const last1 = abs % 10;
  if (last2 >= 11 && last2 <= 19) return form5;
  if (last1 === 1) return form1;
  if (last1 >= 2 && last1 <= 4) return form234;
  return form5;
}

/**
 * Gradi tačno 4 jedinstvene opcije (a, b, c, d) za mc4 zadatak.
 * Garantuje jedinstvenost i po valueKey i po tekstu (label).
 */
function buildMc4Options(correctEntry, distractorCandidates) {
  const chosen = [{ ...correctEntry, isCorrect: true, mistakeNote: null }];
  const seenKeys = new Set([String(correctEntry.valueKey)]);
  const seenLabels = new Set([correctEntry.label]);

  for (const cand of distractorCandidates) {
    if (chosen.length >= 4) break;
    if (!cand || typeof cand.label !== 'string') continue;
    const key = String(cand.valueKey);
    if (seenKeys.has(key) || seenLabels.has(cand.label)) continue;
    seenKeys.add(key);
    seenLabels.add(cand.label);
    chosen.push({
      label: cand.label,
      valueKey: key,
      isCorrect: false,
      mistakeNote: cand.mistakeNote || null
    });
  }

  if (chosen.length !== 4) {
    throw new Error(
      `buildMc4Options: nije moguće formirati 4 jedinstvene opcije (dobijeno ${chosen.length}) za ${correctEntry.label}`
    );
  }

  const shuffled = shuffle(chosen);
  const ids = ['a', 'b', 'c', 'd'];
  let correctOptionId = 'a';
  const options = shuffled.map((item, idx) => {
    const id = ids[idx];
    if (item.isCorrect) correctOptionId = id;
    return {
      id,
      label: item.label,
      mistakeNote: item.isCorrect ? null : item.mistakeNote
    };
  });

  return { options, correctOptionId };
}

/* ============================================================================
 * SRPSKI PRETVARAČ BROJEVA U REČI (10 000 .. 999 999) — 100% gramatički tačan
 * ============================================================================ */

const SR_HUNDREDS = [
  '',
  'sto',
  'dvesta',
  'trista',
  'četiristo',
  'petsto',
  'šeststo',
  'sedamsto',
  'osamsto',
  'devetsto'
];

const SR_TENS = [
  '',
  'deset',
  'dvadeset',
  'trideset',
  'četrdeset',
  'pedeset',
  'šezdeset',
  'sedamdeset',
  'osamdeset',
  'devedeset'
];

const SR_TEENS = [
  'deset',
  'jedanaest',
  'dvanaest',
  'trinaest',
  'četrnaest',
  'petnaest',
  'šesnaest',
  'sedamnaest',
  'osamnaest',
  'devetnaest'
];

const SR_UNITS_MASC = [
  '',
  'jedan',
  'dva',
  'tri',
  'četiri',
  'pet',
  'šest',
  'sedam',
  'osam',
  'devet'
];

const SR_UNITS_FEM = [
  '',
  'jedna',
  'dve',
  'tri',
  'četiri',
  'pet',
  'šest',
  'sedam',
  'osam',
  'devet'
];

function threeDigitToSerbianWords(n, feminine = false) {
  const parts = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const tens = Math.floor(rem / 10);
  const units = rem % 10;

  if (h > 0) parts.push(SR_HUNDREDS[h]);

  if (rem >= 10 && rem <= 19) {
    parts.push(SR_TEENS[rem - 10]);
  } else {
    if (tens > 0) parts.push(SR_TENS[tens]);
    if (units > 0) {
      parts.push(feminine ? SR_UNITS_FEM[units] : SR_UNITS_MASC[units]);
    }
  }

  return parts.join(' ');
}

function thousandNounForm(thousands) {
  const last2 = thousands % 100;
  const last1 = thousands % 10;
  if (last2 >= 11 && last2 <= 19) return 'hiljada';
  if (last1 === 1) return 'hiljada';
  if (last1 >= 2 && last1 <= 4) return 'hiljade';
  return 'hiljada';
}

export function numberToSerbianWords(n) {
  if (!Number.isInteger(n) || n < 0 || n > 999999) {
    throw new Error(`numberToSerbianWords: van opsega (${n})`);
  }
  if (n === 0) return 'nula';

  const thousands = Math.floor(n / 1000);
  const units = n % 1000;
  const parts = [];

  if (thousands > 0) {
    parts.push(threeDigitToSerbianWords(thousands, true));
    parts.push(thousandNounForm(thousands));
  }
  if (units > 0) {
    parts.push(threeDigitToSerbianWords(units, false));
  }
  return parts.join(' ');
}

/* ============================================================================
 * TEMA 1 (brojevi-operacije:basic:1)
 * Čitanje, zapisivanje, upoređivanje i predstavljanje brojeva na brojevnoj pravoj
 * ============================================================================ */

const TOPIC_1 = 'brojevi-operacije:basic:1';

// 1A (num): Zapisivanje petocifrenog/šestocifrenog broja rečima u cifre sa 1–2 strateške nule
function gen1A() {
  const nz = () => randInt(1, 9);
  const pattern = randInt(1, 6);
  let digits;

  switch (pattern) {
    case 1: // a0c 0ef (npr. 305 064) — 2 strateške nule
      digits = [nz(), 0, nz(), 0, nz(), nz()];
      break;
    case 2: // ab0 0ef (npr. 420 035) — 2 strateške nule
      digits = [nz(), nz(), 0, 0, nz(), nz()];
      break;
    case 3: // a0c d0f (npr. 508 407) — 2 strateške nule
      digits = [nz(), 0, nz(), nz(), 0, nz()];
      break;
    case 4: // abc 00f (npr. 214 009) — 2 strateške nule
      digits = [nz(), nz(), nz(), 0, 0, nz()];
      break;
    case 5: // a0 0ef (petocifren, npr. 60 048) — 2 strateške nule
      digits = [nz(), 0, 0, nz(), nz()];
      break;
    default: // ab 0ef ili a0 d0f (petocifren sa 1–2 strateške nule)
      digits = Math.random() < 0.5 ? [nz(), nz(), 0, nz(), nz()] : [nz(), 0, nz(), 0, nz()];
      break;
  }

  const n = Number(digits.join(''));
  const words = numberToSerbianWords(n);
  const thousands = Math.floor(n / 1000);
  const units = n % 1000;
  const thousandsWords = `${threeDigitToSerbianWords(thousands, true)} ${thousandNounForm(thousands)}`;
  const unitsWords = threeDigitToSerbianWords(units, false);
  const unitsPadded = String(units).padStart(3, '0');
  const display = fmtInt(n);

  return {
    id: nextTaskId(TOPIC_1, '1A'),
    topicId: TOPIC_1,
    archetype: '1A',
    kind: 'num',
    prompt: `Zapiši ciframa broj: „${words}“.`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display,
      numericValue: n,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Razdvoji broj na klasu hiljada (levo) i klasu jedinica (desno). Klasa jedinica uvek mora imati tačno tri cifre — na prazna mesta upiši nulu.',
    steps: [
      `Klasa hiljada (deo pre reči hiljada/hiljade): „${thousandsWords}“ → [[${thousands}]].`,
      `Klasa jedinica (desni deo mora imati 3 cifre): „${unitsWords}“ → [[${unitsPadded}]].`,
      `Spajanjem dobijamo broj [[${display}]].`
    ]
  };
}

// 1B (mc4): Upoređivanje decimalnih brojeva (isti ceo deo) ILI negativnih temperatura u gradovima
const SERBIAN_CITIES = [
  'Beograd',
  'Novi Sad',
  'Niš',
  'Kragujevac',
  'Subotica',
  'Kopaonik',
  'Zlatibor',
  'Užice',
  'Sjenica',
  'Kraljevo',
  'Sombor',
  'Valjevo'
];

function gen1B() {
  if (Math.random() < 0.5) {
    // Varijanta A: Upoređivanje decimalnih brojeva sa istim celim delom i različitim brojem decimala
    const whole = randInt(1, 9);
    const d1 = randInt(2, 8);
    const d3 = randInt(6, 9);
    const smallLast = randInt(2, 9);

    // Skalirano sa 1000 radi tačnog poređenja
    const entries = [
      {
        scaled: whole * 1000 + d1 * 100,
        display: fmtScaledDecimal(whole * 10 + d1, 1),
        padded: fmtScaledDecimal(whole * 1000 + d1 * 100, 3)
      },
      {
        scaled: whole * 1000 + (d1 - 1) * 100 + 90,
        display: fmtScaledDecimal(whole * 100 + (d1 - 1) * 10 + 9, 2),
        padded: fmtScaledDecimal(whole * 1000 + (d1 - 1) * 100 + 90, 3)
      },
      {
        scaled: whole * 1000 + (d1 - 1) * 100 + 90 + d3,
        display: fmtScaledDecimal(whole * 1000 + (d1 - 1) * 100 + 90 + d3, 3),
        padded: fmtScaledDecimal(whole * 1000 + (d1 - 1) * 100 + 90 + d3, 3)
      },
      {
        scaled: whole * 1000 + d1 * 10 + smallLast,
        display: fmtScaledDecimal(whole * 1000 + d1 * 10 + smallLast, 3),
        padded: fmtScaledDecimal(whole * 1000 + d1 * 10 + smallLast, 3)
      }
    ];

    const askLargest = Math.random() < 0.55;
    const sorted = entries.slice().sort((a, b) => a.scaled - b.scaled);
    const winner = askLargest ? sorted[sorted.length - 1] : sorted[0];

    const distractors = entries
      .filter((e) => e.scaled !== winner.scaled)
      .map((e) => ({
        label: `[[${e.display}]]`,
        valueKey: e.scaled,
        mistakeNote: askLargest
          ? `Ne gledaj broj cifara! Kada dopišemo nule na tri decimale, [[${e.display} = ${e.padded}]], što je manje od [[${winner.display} = ${winner.padded}]].`
          : `Kada dopišemo nule na tri decimale, [[${e.display} = ${e.padded}]], što je veće od [[${winner.display} = ${winner.padded}]].`
      }));

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${winner.display}]]`, valueKey: winner.scaled },
      distractors
    );

    const alignedList = entries.map((e) => `[[${e.display} = ${e.padded}]]`).join(', ');
    const orderStr = sorted.map((e) => e.display).join(' < ');

    return {
      id: nextTaskId(TOPIC_1, '1B'),
      topicId: TOPIC_1,
      archetype: '1B',
      kind: 'mc4',
      prompt: askLargest
        ? 'Koji od ponuđenih decimalnih brojeva je NAJVEĆI?'
        : 'Koji od ponuđenih decimalnih brojeva je NAJMANJI?',
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${winner.display}]]`,
        numericValue: winner.scaled / 1000,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Dopuni sve decimalne brojeve nulama s desne strane da imaju isti broj decimala, pa tek onda uporedi cifru po cifru s leva nadesno.',
      steps: [
        `Svi brojevi imaju isti ceo deo ([[${whole}]]), pa izjednačavamo broj decimala na tri mesta: ${alignedList}.`,
        `Poređenjem cifara s leva nadesno dobijamo poredak: [[${orderStr}]].`,
        `Dakle, ${askLargest ? 'najveći' : 'najmanji'} broj je [[${winner.display}]].`
      ]
    };
  }

  // Varijanta B: Negativne temperature u gradovima
  const cities = shuffle(SERBIAN_CITIES).slice(0, 4);
  const tempPool = shuffle([-18, -16, -15, -14, -12, -11, -9, -8, -7, -6, -5, -4, -3, -2, -1]);
  const temps = tempPool.slice(0, 4);
  const records = cities.map((city, idx) => ({ city, temp: temps[idx] }));

  const askLowest = Math.random() < 0.6;
  const sorted = records.slice().sort((a, b) => a.temp - b.temp);
  const winner = askLowest ? sorted[0] : sorted[sorted.length - 1];

  const distractors = records
    .filter((r) => r.temp !== winner.temp)
    .map((r) => ({
      label: `[[${fmtInt(r.temp)} °C]]`,
      valueKey: r.temp,
      mistakeNote: askLowest
        ? `Kod negativnih brojeva hladnije je ono što je dalje levo od nule: [[${fmtInt(winner.temp)} < ${fmtInt(r.temp)}]], pa je [[${fmtInt(winner.temp)} °C]] niža temperatura od [[${fmtInt(r.temp)} °C]].`
        : `Kod negativnih brojeva viša (toplija) je temperatura bliža nuli: [[${fmtInt(winner.temp)} > ${fmtInt(r.temp)}]].`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(winner.temp)} °C]]`, valueKey: winner.temp },
    distractors
  );

  const cityList = records
    .map((r, idx) => {
      const sep = idx === records.length - 1 ? '' : idx === records.length - 2 ? ' i ' : ', ';
      return `${r.city} [[${fmtInt(r.temp)} °C]]${sep}`;
    })
    .join('');

  const orderStr = sorted.map((r) => `${fmtInt(r.temp)} °C`).join(' < ');

  return {
    id: nextTaskId(TOPIC_1, '1B'),
    topicId: TOPIC_1,
    archetype: '1B',
    kind: 'mc4',
    prompt: `Jednog zimskog jutra izmerene su sledeće temperature: ${cityList}. Koja od izmerenih temperatura je bila ${askLowest ? 'NAJNIŽA' : 'NAJVIŠA'}?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${fmtInt(winner.temp)} °C]]`,
      numericValue: winner.temp,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Na brojevnoj pravoj (i termometru) negativni brojevi su manji što su dalje od nule u minus, a veći što su bliže nuli.',
    steps: [
      `Poređajmo izmerene temperature od najniže ka najvišoj: [[${orderStr}]].`,
      askLowest
        ? `Najmanji broj je [[${fmtInt(winner.temp)}]] (najdalje levo od nule), pa je najniža temperatura [[${fmtInt(winner.temp)} °C]] (${winner.city}).`
        : `Najveći broj je [[${fmtInt(winner.temp)}]] (najbliže nuli), pa je najviša temperatura [[${fmtInt(winner.temp)} °C]] (${winner.city}).`
    ]
  };
}

// 1C (mc4 + SVG visual): Očitavanje tačke A na brojevnoj pravoj
function gen1C() {
  const subdivisions = pick([1, 2, 2, 4, 4]);
  const isNegative = Math.random() < 0.65;
  let min;
  let max;
  let candidates;

  if (subdivisions === 1) {
    min = -5;
    max = 5;
    candidates = isNegative ? [-4, -3, -2, -1] : [1, 2, 3, 4];
  } else if (subdivisions === 2) {
    min = -3;
    max = 3;
    // Neparni brojioci nad 2 (polovine)
    candidates = isNegative ? [-5, -3, -1] : [1, 3, 5];
  } else {
    min = -2;
    max = 2;
    // Neparni brojioci nad 4 (četvrtine, npr. -1,75; -1,25; -0,75; -0,25)
    candidates = isNegative ? [-7, -5, -3, -1] : [1, 3, 5, 7];
  }

  const k = pick(candidates);
  const pointValue = k / subdivisions;

  const formatTick = (tickK) => {
    if (subdivisions === 1) return fmtInt(tickK);
    if (subdivisions === 2) return fmtScaledDecimal(tickK * 5, 1, { stripTrailingZeros: true });
    return fmtScaledDecimal(tickK * 25, 2, { stripTrailingZeros: true });
  };

  const ansStr = formatTick(k);
  const distractorPool = [];

  // Zamka 1: zaboravljen minus (ili dodan pogrešan minus)
  distractorPool.push({
    label: `[[${formatTick(-k)}]]`,
    valueKey: -k,
    mistakeNote:
      k < 0
        ? `Tačka [[A]] se nalazi LEVO od nule, pa mora imati negativan predznak ([[${ansStr}]]), a ne pozitivan.`
        : `Tačka [[A]] se nalazi DESNO od nule, pa je broj pozitivan ([[${ansStr}]]).`
  });

  // Zamka 2: brojanje u pogrešnom smeru unutar jediničnog intervala (posebno ključno kod negativnih!)
  if (subdivisions > 1) {
    const floorInt = Math.floor(k / subdivisions);
    const ceilInt = floorInt + 1;
    const mirrorK = (floorInt + ceilInt) * subdivisions - k;
    if (mirrorK !== k) {
      distractorPool.push({
        label: `[[${formatTick(mirrorK)}]]`,
        valueKey: mirrorK,
        mistakeNote:
          k < 0
            ? `Pazi na smer brojanja levo od nule! Od [[${fmtInt(ceilInt)}]] ka [[${fmtInt(floorInt)}]] podeoci se broje ulevo, pa tačka [[A]] odgovara broju [[${ansStr}]].`
            : `Prebroj pažljivo podeoke od [[${fmtInt(floorInt)}]] nadesno — svaki podeok iznosi [[${subdivisions === 2 ? '0,5' : '0,25'}]].`
      });
    }

    // Zamka 3: uzeo levi kraj intervala pa dodao decimalu (npr. za -1,5 kaže -2,5; za -1,25 kaže -2,25)
    if (k < 0) {
      const wrongWholeK = k - subdivisions;
      distractorPool.push({
        label: `[[${formatTick(wrongWholeK)}]]`,
        valueKey: wrongWholeK,
        mistakeNote: `Tačka [[A]] je između [[${fmtInt(floorInt)}]] i [[${fmtInt(ceilInt)}]], pa njen ceo deo nije [[${fmtInt(floorInt)}]] nego [[${fmtInt(ceilInt)}]] (bliže nuli).`
      });
    }
  }

  // Dodatni realistični distraktori (pomeraj za 1 podeok ili 1 ceo korak)
  for (const delta of [-1, 1, -subdivisions, subdivisions, 2, -2]) {
    const candK = k + delta;
    if (candK === 0) continue;
    distractorPool.push({
      label: `[[${formatTick(candK)}]]`,
      valueKey: candK,
      mistakeNote: `Prebroj podeoke od nule pažljivo: jedan podeok na ovoj brojevnoj pravoj iznosi [[${subdivisions === 1 ? '1' : subdivisions === 2 ? '0,5' : '0,25'}]].`
    });
  }

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: k },
    distractorPool
  );

  const stepDesc =
    subdivisions === 1
      ? 'Jedan jedinični podeok na brojevnoj pravoj iznosi [[1]].'
      : subdivisions === 2
        ? 'Jedinična duž podeljena je na [[2]] jednaka dela, pa svaki podeok iznosi [[0,5]].'
        : 'Jedinična duž podeljena je na [[4]] jednaka dela, pa svaki podeok iznosi [[0,25]].';

  const sideDesc =
    k < 0
      ? `Tačka [[A]] je levo od nule (negativan broj), udaljena [[${Math.abs(k)}]] ${Math.abs(k) === 1 ? 'podeok' : 'podeoka'} ulevo od [[0]].`
      : `Tačka [[A]] je desno od nule (pozitivan broj), udaljena [[${k}]] ${k === 1 ? 'podeok' : 'podeoka'} udesno od [[0]].`;

  return {
    id: nextTaskId(TOPIC_1, '1C'),
    topicId: TOPIC_1,
    archetype: '1C',
    kind: 'mc4',
    prompt: 'Koji broj je na brojevnoj pravoj predstavljen tačkom [[A]]?',
    visual: {
      type: 'number-line',
      min,
      max,
      subdivisions,
      pointValue,
      pointLabel: 'A'
    },
    options,
    correctOptionId,
    answer: {
      display: `[[${ansStr}]]`,
      numericValue: pointValue,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Prvo proveri da li je tačka [[A]] levo (minus) ili desno (plus) od nule, a zatim odredi koliko vredi jedan podeok između dva susedna cela broja.',
    steps: [stepDesc, sideDesc, `Dakle, tački [[A]] odgovara broj [[${ansStr}]].`]
  };
}

// 1D (mc4): Broj između dva bliska decimalna broja (npr. 1,6 i 1,7 -> 1,64)
function gen1D() {
  const whole = randInt(1, 8);
  const d1 = randInt(1, 8); // tako da je d1 + 1 <= 9 (isti ceo deo za obe granice)
  const lowerScaled = whole * 1000 + d1 * 100;
  const upperScaled = whole * 1000 + (d1 + 1) * 100;
  const lowerStr = fmtScaledDecimal(whole * 10 + d1, 1);
  const upperStr = fmtScaledDecimal(whole * 10 + (d1 + 1), 1);

  // Tačan broj: 2 ili 3 decimale strogo između lower i upper
  const useThreeDec = Math.random() < 0.35;
  const d2 = randInt(2, 8);
  const d3 = useThreeDec ? randInt(1, 9) : 0;
  const ansScaled = lowerScaled + d2 * 10 + d3;
  const ansStr = useThreeDec
    ? fmtScaledDecimal(ansScaled, 3)
    : fmtScaledDecimal(ansScaled / 10, 2);

  // Distraktor 1: zamka sa nulom posle zareza (npr. 1,065 za interval 1,6..1,7)
  const zeroTrapScaled = whole * 1000 + d1 * 10 + 5;
  const zeroTrapStr = fmtScaledDecimal(zeroTrapScaled, 3);

  // Distraktor 2: malo iznad gornje granice (npr. 1,71 ili 1,72)
  const aboveScaled = upperScaled + randInt(1, 3) * 10;
  const aboveStr = fmtScaledDecimal(aboveScaled / 10, 2);

  // Distraktor 3: malo ispod donje granice (npr. 1,59 ili 1,58)
  const belowScaled = lowerScaled - randInt(1, 2) * 10;
  const belowStr = fmtScaledDecimal(belowScaled / 10, 2);

  const lowerPad = useThreeDec
    ? fmtScaledDecimal(lowerScaled, 3)
    : fmtScaledDecimal(lowerScaled / 10, 2);
  const upperPad = useThreeDec
    ? fmtScaledDecimal(upperScaled, 3)
    : fmtScaledDecimal(upperScaled / 10, 2);

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: ansScaled },
    [
      {
        label: `[[${zeroTrapStr}]]`,
        valueKey: zeroTrapScaled,
        mistakeNote: `Pazi na nulu na mestu desetih! [[${zeroTrapStr}]] je manji od [[${lowerStr} = ${fmtScaledDecimal(lowerScaled, 3)}]].`
      },
      {
        label: `[[${aboveStr}]]`,
        valueKey: aboveScaled,
        mistakeNote: `Broj [[${aboveStr}]] je veći od [[${upperStr} = ${fmtScaledDecimal(upperScaled / 10, 2)}]], pa izlazi iz traženog opsega.`
      },
      {
        label: `[[${belowStr}]]`,
        valueKey: belowScaled,
        mistakeNote: `Broj [[${belowStr}]] je manji od [[${lowerStr} = ${fmtScaledDecimal(lowerScaled / 10, 2)}]], pa nije veći od [[${lowerStr}]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_1, '1D'),
    topicId: TOPIC_1,
    archetype: '1D',
    kind: 'mc4',
    prompt: `Koji od ponuđenih brojeva je veći od [[${lowerStr}]], a manji od [[${upperStr}]]?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${ansStr}]]`,
      numericValue: ansScaled / 1000,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Zapiši granice sa više decimalnih mesta: [[${lowerStr} = ${lowerPad}]] i [[${upperStr} = ${upperPad}]].`,
    steps: [
      `Izjednačimo broj decimala za granice: [[${lowerStr} = ${lowerPad}]] i [[${upperStr} = ${upperPad}]].`,
      `Traženi broj mora zadovoljavati [[${lowerPad} < x < ${upperPad}]].`,
      `Jedini ponuđeni broj u tom opsegu je [[${ansStr}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 2 (brojevi-operacije:basic:2)
 * Osnovne računske operacije sa celim brojevima, razlomcima i decimalnim brojevima
 * ============================================================================ */

const TOPIC_2 = 'brojevi-operacije:basic:2';

// 2A (num): Redosled operacija sa celim brojevima
function gen2A() {
  const variant = pick([1, 2, 3]);

  if (variant === 1) {
    // a − b · c (rezultat podjednako pozitivan i negativan)
    const b = randInt(2, 7);
    const c = randInt(2, 7);
    const prod = b * c;
    const wantNegative = Math.random() < 0.5;
    let a = wantNegative ? randInt(2, prod - 1) : randInt(prod + 1, prod + 20);
    if (a === prod) a += 2;
    const ans = a - prod;
    const expr = `${a} − ${b} · ${c}`;

    return {
      id: nextTaskId(TOPIC_2, '2A'),
      topicId: TOPIC_2,
      archetype: '2A',
      kind: 'num',
      prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(ans),
        numericValue: ans,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Množenje uvek ima prednost nad oduzimanjem — prvo izračunaj proizvod, a tek onda oduzmi!',
      steps: [
        `Prvo izračunamo proizvod: [[${b} · ${c} = ${prod}]].`,
        `Zatim oduzimamo: [[${a} − ${prod} = ${fmtInt(ans)}]].`
      ]
    };
  }

  if (variant === 2) {
    // a − b · (c − d)
    const a = randInt(4, 20);
    const b = randInt(2, 6);
    const c = randInt(1, 9);
    let d = randInt(1, 9);
    while (d === c) d = randInt(1, 9);
    const inside = c - d;
    const prod = b * inside;
    const ans = a - prod;
    const expr = `${a} − ${b} · (${c} − ${d})`;

    const step3 =
      prod < 0
        ? `Na kraju oduzimamo negativan broj: [[${a} − (${fmtInt(prod)}) = ${a} + ${Math.abs(prod)} = ${fmtInt(ans)}]].`
        : `Na kraju oduzimamo: [[${a} − ${prod} = ${fmtInt(ans)}]].`;

    return {
      id: nextTaskId(TOPIC_2, '2A'),
      topicId: TOPIC_2,
      archetype: '2A',
      kind: 'num',
      prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(ans),
        numericValue: ans,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Prvo izračunaj vrednost u zagradi, zatim pomnoži, a tek na kraju oduzmi.',
      steps: [
        `Prvo računamo u zagradi: [[${c} − ${d} = ${fmtInt(inside)}]].`,
        `Zatim množimo: [[${b} · ${fmtAfterOp(inside)} = ${fmtInt(prod)}]].`,
        step3
      ]
    };
  }

  // Varijanta 3: a + b · c − d : e (deljenje uvek tačan ceo broj bez ostatka!)
  const e = randInt(2, 9);
  const q = randInt(2, 9);
  const d = e * q;
  const a = randInt(3, 18);
  const b = randInt(2, 6);
  const c = randInt(2, 6);
  const prod = b * c;
  const ans = a + prod - q;
  const expr = `${a} + ${b} · ${c} − ${d} : ${e}`;

  return {
    id: nextTaskId(TOPIC_2, '2A'),
    topicId: TOPIC_2,
    archetype: '2A',
    kind: 'num',
    prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(ans),
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Prvo izračunaj i množenje i deljenje, pa tek onda saberi i oduzmi s leva nadesno.',
    steps: [
      `Izračunamo množenje i deljenje: [[${b} · ${c} = ${prod}]] i [[${d} : ${e} = ${q}]].`,
      `Uvrstimo rezultate u izraz: [[${a} + ${prod} − ${q}]].`,
      `Računamo s leva nadesno: [[${a + prod} − ${q} = ${fmtInt(ans)}]].`
    ]
  };
}

// 2B (mc4): Sabiranje i oduzimanje celih brojeva sa zagradama
function gen2B() {
  if (Math.random() < 0.6) {
    // 3 člana: −a − (−b) + (−c)
    let a;
    let b;
    let c;
    let ans;
    do {
      a = randInt(4, 18);
      b = randInt(5, 19);
      c = randInt(3, 15);
      ans = -a + b - c;
    } while (ans === 0 || b === c || a === b);

    const expr = `−${a} − (−${b}) + (−${c})`;
    const tDoubleMinus = -a - b - c;
    const tPlusNeg = -a + b + c;
    const tOpposite = -ans;
    const tAllPos = a - b + c;

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtInt(ans)}]]`, valueKey: ans },
      [
        {
          label: `[[${fmtInt(tDoubleMinus)}]]`,
          valueKey: tDoubleMinus,
          mistakeNote: `Minus ispred zagrade menja znak: [[−(−${b}) = +${b}]], a ne [[−${b}]].`
        },
        {
          label: `[[${fmtInt(tPlusNeg)}]]`,
          valueKey: tPlusNeg,
          mistakeNote: `Sabiranje negativnog broja daje oduzimanje: [[+(−${c}) = −${c}]], a ne [[+${c}]].`
        },
        {
          label: `[[${fmtInt(tOpposite)}]]`,
          valueKey: tOpposite,
          mistakeNote: `Dobio si suprotan predznak! Kada oslobodiš zagrade dobijaš [[−${a} + ${b} − ${c} = ${fmtInt(ans)}]].`
        },
        {
          label: `[[${fmtInt(tAllPos)}]]`,
          valueKey: tAllPos,
          mistakeNote: `Proveri znak prvog broja: izraz počinje sa negativnim brojem [[−${a}]].`
        }
      ]
    );

    const mid = -a + b;

    return {
      id: nextTaskId(TOPIC_2, '2B'),
      topicId: TOPIC_2,
      archetype: '2B',
      kind: 'mc4',
      prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${fmtInt(ans)}]]`,
        numericValue: ans,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Prvo se oslobodi zagrada koristeći pravila: [[−(−x) = +x]] i [[+(−x) = −x]].',
      steps: [
        `Oslobodimo se zagrada: [[−(−${b}) = +${b}]] i [[+(−${c}) = −${c}]].`,
        `Izraz postaje: [[−${a} + ${b} − ${c}]].`,
        `Računamo s leva nadesno: [[−${a} + ${b} = ${fmtInt(mid)}]], pa [[${fmtInt(mid)} − ${c} = ${fmtInt(ans)}]].`
      ]
    };
  }

  // 2 člana: −a − (−b)
  let a;
  let b;
  do {
    a = randInt(5, 22);
    b = randInt(5, 22);
  } while (a === b);

  const ans = -a + b;
  const expr = `−${a} − (−${b})`;

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(ans)}]]`, valueKey: ans },
    [
      {
        label: `[[${fmtInt(-a - b)}]]`,
        valueKey: -a - b,
        mistakeNote: `Dva minusa jedan pored drugog daju plus: [[−(−${b}) = +${b}]].`
      },
      {
        label: `[[${fmtInt(-ans)}]]`,
        valueKey: -ans,
        mistakeNote: `Pazi na predznak rezultata: [[−${a} + ${b}]] ima predznak broja većeg po apsolutnoj vrednosti.`
      },
      {
        label: `[[${fmtInt(a + b)}]]`,
        valueKey: a + b,
        mistakeNote: `Prvi broj je negativan ([[−${a}]]), pa se brojevi ne sabiraju kao dva pozitivna.`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_2, '2B'),
    topicId: TOPIC_2,
    archetype: '2B',
    kind: 'mc4',
    prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${fmtInt(ans)}]]`,
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Oduzimanje negativnog broja isto je što i sabiranje suprotnog pozitivnog broja: [[−(−b) = +b]].',
    steps: [
      `Oslobodimo se zagrade: [[−(−${b}) = +${b}]].`,
      `Dobijamo [[−${a} + ${b} = ${fmtInt(ans)}]].`
    ]
  };
}

// 2C (mc4): Sabiranje i oduzimanje razlomaka srodnih imenilaca (rezultat pozitivan i skraćen!)
const RELATED_DENOM_PAIRS = [
  [2, 4],
  [3, 6],
  [4, 8],
  [5, 10],
  [3, 9],
  [2, 6],
  [4, 12]
];

function gen2C() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const basePair = pick(RELATED_DENOM_PAIRS);
    const swapOrder = Math.random() < 0.45;
    const q = swapOrder ? basePair[1] : basePair[0];
    const s = swapOrder ? basePair[0] : basePair[1];

    const validP = [];
    for (let x = 1; x < q; x += 1) {
      if (gcd(x, q) === 1) validP.push(x);
    }
    const validR = [];
    for (let y = 1; y < s; y += 1) {
      if (gcd(y, s) === 1) validR.push(y);
    }

    const p = pick(validP);
    const r = pick(validR);
    const isAdd = Math.random() < 0.55;

    const L = Math.max(q, s);
    const mult1 = L / q;
    const mult2 = L / s;
    const expP = p * mult1;
    const expR = r * mult2;
    const rawNum = isAdd ? expP + expR : expP - expR;

    if (rawNum <= 0) continue;

    const g = gcd(rawNum, L);
    const ansNum = rawNum / g;
    const ansDen = L / g;
    const ansLabel = `[[${fmtFrac(ansNum, ansDen)}]]`;
    const ansKey = reducedFracKey(ansNum, ansDen);

    const distractorPool = [];

    // Klasičan distraktor 1: sabiranje/oduzimanje brojilaca sa brojiocima i imenilaca sa imeniocima
    if (isAdd) {
      const trapNum = p + r;
      const trapDen = q + s;
      const tg = gcd(trapNum, trapDen);
      const redNum = trapNum / tg;
      const redDen = trapDen / tg;
      const disp = fmtFrac(redNum, redDen);
      distractorPool.push({
        label: `[[${disp}]]`,
        valueKey: reducedFracKey(redNum, redDen),
        mistakeNote:
          'Razlomci se NE sabiraju tako što se posebno saberu brojioci i imenioci! Prvo ih svedi na zajednički imenilac.'
      });
    } else if (p !== r && q !== s) {
      const trapNum = Math.abs(p - r);
      const trapDen = Math.abs(q - s);
      const tg = gcd(trapNum, trapDen);
      const redNum = trapNum / tg;
      const redDen = trapDen / tg;
      const disp = fmtFrac(redNum, redDen);
      distractorPool.push({
        label: `[[${disp}]]`,
        valueKey: reducedFracKey(redNum, redDen),
        mistakeNote:
          'Razlomci se NE oduzimaju tako što se posebno oduzmu brojioci i imenioci! Prvo ih svedi na zajednički imenilac.'
      });
    }

    // Klasičan distraktor 2: zaboravljeno proširenje brojioca!
    const unexpandedNum = isAdd ? p + r : Math.abs(p - r);
    if (unexpandedNum > 0) {
      const ug = gcd(unexpandedNum, L);
      distractorPool.push({
        label: `[[${fmtFrac(unexpandedNum / ug, L / ug)}]]`,
        valueKey: reducedFracKey(unexpandedNum, L),
        mistakeNote: `Kada proširiš imenilac na [[${L}]], istim brojem moraš pomnožiti i odgovarajući brojilac!`
      });
    }

    // Distraktor 3: pogrešna operacija (+ umesto − ili obrnuto)
    const wrongOpNum = isAdd ? Math.abs(expP - expR) : expP + expR;
    if (wrongOpNum > 0) {
      const wg = gcd(wrongOpNum, L);
      distractorPool.push({
        label: `[[${fmtFrac(wrongOpNum / wg, L / wg)}]]`,
        valueKey: reducedFracKey(wrongOpNum, L),
        mistakeNote: isAdd
          ? 'Proveri računsku operaciju — u zadatku je sabiranje, a ne oduzimanje.'
          : 'Proveri računsku operaciju — u zadatku je oduzimanje, a ne sabiranje.'
      });
    }

    // Rezervni realni distraktori (za ±1 u brojiocu preko L)
    for (const delta of [1, -1, 2, -2, 3]) {
      const candNum = rawNum + delta;
      if (candNum <= 0) continue;
      const cg = gcd(candNum, L);
      distractorPool.push({
        label: `[[${fmtFrac(candNum / cg, L / cg)}]]`,
        valueKey: reducedFracKey(candNum, L),
        mistakeNote: `Proveri brojioca nakon svođenja na zajednički imenilac [[${L}]].`
      });
    }

    try {
      const { options, correctOptionId } = buildMc4Options(
        { label: ansLabel, valueKey: ansKey },
        distractorPool
      );

      const opSign = isAdd ? '+' : '−';
      const expr = `${p}/${q} ${opSign} ${r}/${s}`;
      const steps = [
        `Zajednički imenilac za [[${q}]] i [[${s}]] je [[${L}]].`,
        `Proširimo razlomke: [[${p}/${q} = ${expP}/${L}]] i [[${r}/${s} = ${expR}/${L}]].`,
        g > 1
          ? `Računamo i skraćujemo sa [[${g}]]: [[${expP}/${L} ${opSign} ${expR}/${L} = ${rawNum}/${L} = ${fmtFrac(ansNum, ansDen)}]].`
          : `Računamo: [[${expP}/${L} ${opSign} ${expR}/${L} = ${fmtFrac(ansNum, ansDen)}]].`
      ];

      return {
        id: nextTaskId(TOPIC_2, '2C'),
        topicId: TOPIC_2,
        archetype: '2C',
        kind: 'mc4',
        prompt: `Izračunaj i zapiši rezultat u skraćenom obliku: [[${expr}]].`,
        visual: null,
        options,
        correctOptionId,
        answer: {
          display: ansLabel,
          numericValue: { num: ansNum, den: ansDen },
          unit: ''
        },
        inputPlaceholder: '',
        hint: `Svedi oba razlomka na zajednički imenilac [[${L}]] (pomnoži i brojilac i imenilac!), a rezultat na kraju skrati ako je moguće.`,
        steps
      };
    } catch {
      // Pokušaj sledeću kombinaciju ako se opcije poklope
    }
  }
  throw new Error('gen2C: nije uspelo generisanje validnog zadatka sa razlomcima.');
}

// 2D (num): Osnovne operacije sa decimalnim brojevima (čista celobrojna aritmetika!)
function gen2D() {
  const variant = pick([1, 2, 3, 4, 5]);

  if (variant === 1) {
    // Ceo broj minus decimalni sa 2 decimale (npr. 12 − 3,45 = 8,55)
    const whole = randInt(6, 25);
    const subWhole = randInt(1, whole - 2);
    let subCents = randInt(11, 99);
    if (subCents % 10 === 0) subCents += 5;
    const subScaled = subWhole * 100 + subCents;
    const ansScaled = whole * 100 - subScaled;

    const subStr = fmtScaledDecimal(subScaled, 2);
    const ansStr = fmtScaledDecimal(ansScaled, 2, { stripTrailingZeros: true });
    const expr = `${whole} − ${subStr}`;

    return {
      id: nextTaskId(TOPIC_2, '2D'),
      topicId: TOPIC_2,
      archetype: '2D',
      kind: 'num',
      prompt: `Izračunaj: [[${expr}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: ansStr,
        numericValue: Number(ansStr.replace(',', '.')),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: `Zapiši ceo broj kao [[${whole},00]] pa potpiši zarez ispod zareza.`,
      steps: [
        `Zapišemo oba broja sa dve decimale: [[${whole},00 − ${subStr}]].`,
        `Oduzmemo potpisivanjem zarez ispod zareza i dobijamo [[${ansStr}]].`
      ]
    };
  }

  if (variant === 2) {
    // Sabiranje 1 decimale i 2 decimale (npr. 4,8 + 2,35 = 7,15)
    const aScaled = randInt(11, 98) * 10; // npr. 480 = 4,80 (sa d1 != 0)
    const aTen = aScaled % 100 === 0 ? aScaled + 30 : aScaled;
    const bWhole = randInt(1, 9);
    const bCents = randInt(11, 99);
    const bScaled = bWhole * 100 + (bCents % 10 === 0 ? bCents + 5 : bCents);
    const ansScaled = aTen + bScaled;

    const aStr = fmtScaledDecimal(aTen / 10, 1);
    const bStr = fmtScaledDecimal(bScaled, 2);
    const ansStr = fmtScaledDecimal(ansScaled, 2, { stripTrailingZeros: true });

    return {
      id: nextTaskId(TOPIC_2, '2D'),
      topicId: TOPIC_2,
      archetype: '2D',
      kind: 'num',
      prompt: `Izračunaj: [[${aStr} + ${bStr}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: ansStr,
        numericValue: Number(ansStr.replace(',', '.')),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Izjednači broj decimala dopisivanjem nule na kraju prvog broja, pa saberi zarez ispod zareza.',
      steps: [
        `Dopišemo nulu prvom broju da oba imaju po dve decimale: [[${fmtScaledDecimal(aTen, 2)} + ${bStr}]].`,
        `Sabiranjem dobijamo [[${ansStr}]].`
      ]
    };
  }

  if (variant === 3) {
    // Množenje decimalnih brojeva sa jednom decimalom (npr. 0,4 · 0,6 = 0,24)
    const aTenths = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15]);
    const bTenths = pick([2, 3, 4, 5, 6, 7, 8, 9]);
    const ansHundredths = aTenths * bTenths;

    const aStr = fmtScaledDecimal(aTenths, 1);
    const bStr = fmtScaledDecimal(bTenths, 1);
    const ansStr = fmtScaledDecimal(ansHundredths, 2, { stripTrailingZeros: true });
    const fullDecStr = fmtScaledDecimal(ansHundredths, 2);

    return {
      id: nextTaskId(TOPIC_2, '2D'),
      topicId: TOPIC_2,
      archetype: '2D',
      kind: 'num',
      prompt: `Izračunaj: [[${aStr} · ${bStr}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: ansStr,
        numericValue: Number(ansStr.replace(',', '.')),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Pomnoži brojeve kao da nema zareza, a zatim u proizvodu odvoj ukupno dve decimale s desna nalevo.',
      steps: [
        `Pomnožimo kao prirodne brojeve: [[${aTenths} · ${bTenths} = ${ansHundredths}]].`,
        ansHundredths % 10 === 0
          ? `Oba činioca imaju po jednu decimalu (ukupno [[2]] decimale), pa odvajamo dve decimale: [[${fullDecStr} = ${ansStr}]].`
          : `Oba činioca imaju po jednu decimalu (ukupno [[2]] decimale), pa odvajamo dve decimale: [[${ansStr}]].`
      ]
    };
  }

  if (variant === 4) {
    // Deljenje decimalnog broja celim brojem (npr. 4,2 : 6 = 0,7)
    const divisor = randInt(3, 9);
    const qTenths = pick([3, 4, 6, 7, 8, 9, 12, 13, 14, 16, 18, 21]);
    const dividendTenths = divisor * qTenths;
    // Osiguraj da deljenik zaista ima decimalnu cifru (nije deljiv sa 10)
    const safeQTenths = dividendTenths % 10 === 0 ? qTenths + 1 : qTenths;
    const safeDividend = divisor * safeQTenths;

    const divStr = fmtScaledDecimal(safeDividend, 1);
    const ansStr = fmtScaledDecimal(safeQTenths, 1);

    return {
      id: nextTaskId(TOPIC_2, '2D'),
      topicId: TOPIC_2,
      archetype: '2D',
      kind: 'num',
      prompt: `Izračunaj: [[${divStr} : ${divisor}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: ansStr,
        numericValue: Number(ansStr.replace(',', '.')),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Podeli kao prirodne brojeve i pazi gde stavljaš decimalni zarez (čim pređeš zarez u deljeniku, stavi zarez u količniku).',
      steps: [
        `Posmatrajmo [[${divStr}]] kao [[${safeDividend}]] desetih delova.`,
        `Deljenjem dobijamo [[${safeDividend} : ${divisor} = ${safeQTenths}]] desetih delova, odnosno [[${ansStr}]].`
      ]
    };
  }

  // Varijanta 5: Deljenje decimalnog broja decimalnim (npr. 3,6 : 0,4 = 9)
  const divisorTenths = randInt(2, 9);
  const quotient = randInt(3, 14);
  const dividendTenths = divisorTenths * quotient;
  const safeQ = dividendTenths % 10 === 0 ? quotient + 1 : quotient;
  const safeDividend = divisorTenths * safeQ;

  const divStr = fmtScaledDecimal(safeDividend, 1);
  const dsrStr = fmtScaledDecimal(divisorTenths, 1);

  return {
    id: nextTaskId(TOPIC_2, '2D'),
    topicId: TOPIC_2,
    archetype: '2D',
    kind: 'num',
    prompt: `Izračunaj: [[${divStr} : ${dsrStr}]].`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(safeQ),
      numericValue: safeQ,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Pomnoži i deljenik i delilac sa [[10]] da delilac postane ceo broj, pa tek onda podeli.',
    steps: [
      `Pomerimo zarez za jedno mesto udesno u oba broja (množimo sa [[10]]): [[${divStr} : ${dsrStr} = ${safeDividend} : ${divisorTenths}]].`,
      `Deljenjem dobijamo [[${safeDividend} : ${divisorTenths} = ${safeQ}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 3 (brojevi-operacije:basic:3)
 * Deljivost prirodnih brojeva, prosti i složeni brojevi, NZD i NZS
 * ============================================================================ */

const TOPIC_3 = 'brojevi-operacije:basic:3';

function divisibilityRuleText(d) {
  switch (d) {
    case 2:
      return 'poslednja cifra je parna ([[0, 2, 4, 6]] ili [[8]])';
    case 3:
      return 'zbir cifara je deljiv sa [[3]]';
    case 5:
      return 'poslednja cifra je [[0]] ili [[5]]';
    case 9:
      return 'zbir cifara je deljiv sa [[9]]';
    case 10:
      return 'poslednja cifra je [[0]]';
    default:
      return `broj je deljiv sa [[${d}]]`;
  }
}

function digitSum(n) {
  return String(Math.abs(n))
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
}

// 3A (mc4): Pravila deljivosti (2, 3, 5, 9, 10)
function gen3A() {
  if (Math.random() < 0.5) {
    // Varijanta 1: Prepoznavanje trocifrenog broja deljivog parom brojeva
    const [d1, d2] = pick([
      [2, 3],
      [3, 5],
      [2, 9],
      [5, 9],
      [3, 10],
      [9, 10]
    ]);
    const bothLcm = lcm(d1, d2);

    const pickInRange = (predicate) => {
      const matches = [];
      for (let x = 100; x <= 999; x += 1) {
        if (predicate(x)) matches.push(x);
      }
      return pick(matches);
    };

    const correct = pickInRange((x) => x % bothLcm === 0);
    const onlyD1 = pickInRange((x) => x % d1 === 0 && x % d2 !== 0);
    const onlyD2 = pickInRange((x) => x % d2 === 0 && x % d1 !== 0);
    const neither = pickInRange((x) => x % d1 !== 0 && x % d2 !== 0);

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${correct}]]`, valueKey: correct },
      [
        {
          label: `[[${onlyD1}]]`,
          valueKey: onlyD1,
          mistakeNote: `Broj [[${onlyD1}]] jeste deljiv sa [[${d1}]], ali NIJE deljiv sa [[${d2}]].`
        },
        {
          label: `[[${onlyD2}]]`,
          valueKey: onlyD2,
          mistakeNote: `Broj [[${onlyD2}]] jeste deljiv sa [[${d2}]], ali NIJE deljiv sa [[${d1}]].`
        },
        {
          label: `[[${neither}]]`,
          valueKey: neither,
          mistakeNote: `Broj [[${neither}]] nije deljiv ni sa [[${d1}]] ni sa [[${d2}]].`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_3, '3A'),
      topicId: TOPIC_3,
      archetype: '3A',
      kind: 'mc4',
      prompt: `Koji od ponuđenih trocifrenih brojeva je deljiv i sa [[${d1}]] i sa [[${d2}]]?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${correct}]]`,
        numericValue: correct,
        unit: ''
      },
      inputPlaceholder: '',
      hint: `Broj mora istovremeno da ispuni oba pravila: za [[${d1}]] (${divisibilityRuleText(d1)}) i za [[${d2}]] (${divisibilityRuleText(d2)}).`,
      steps: [
        `Pravilo za deljivost sa [[${d1}]]: ${divisibilityRuleText(d1)}.`,
        `Pravilo za deljivost sa [[${d2}]]: ${divisibilityRuleText(d2)}.`,
        `Za broj [[${correct}]] zbir cifara je [[${digitSum(correct)}]], a poslednja cifra je [[${correct % 10}]], pa je jedini deljiv i sa [[${d1}]] i sa [[${d2}]].`
      ]
    };
  }

  // Varijanta 2: Pronalaženje cifre * tako da TAČNO JEDNA od 4 ponuđene cifre zadovoljava uslov
  const rule = pick([9, 3, 6]); // 6 = deljiv i sa 2 i sa 3
  const hundreds = randInt(1, 9);

  if (rule === 9) {
    // Broj a*c deljiv sa 9; zabrani (a+c) % 9 === 0 da bi rešenje bilo jedinstveno u 0..9!
    let units = randInt(1, 9);
    while ((hundreds + units) % 9 === 0) {
      units = randInt(1, 9);
    }
    const missing = (9 - ((hundreds + units) % 9)) % 9; // uvek u 1..8
    const mask = `${hundreds}*${units}`;
    const fullNum = hundreds * 100 + missing * 10 + units;

    const wrongDigits = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== missing)).slice(0, 3);
    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${missing}]]`, valueKey: missing },
      wrongDigits.map((d) => ({
        label: `[[${d}]]`,
        valueKey: d,
        mistakeNote: `Sa cifrom [[${d}]] zbir cifara je [[${hundreds} + ${d} + ${units} = ${hundreds + d + units}]], što nije deljivo sa [[9]].`
      }))
    );

    return {
      id: nextTaskId(TOPIC_3, '3A'),
      topicId: TOPIC_3,
      archetype: '3A',
      kind: 'mc4',
      prompt: `Koju cifru treba upisati umesto zvezdice u broju [[${mask}]] da bi dobijeni trocifreni broj bio deljiv sa [[9]]?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${missing}]]`,
        numericValue: missing,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Broj je deljiv sa [[9]] ako i samo ako je zbir svih njegovih cifara deljiv sa [[9]].',
      steps: [
        `Zbir poznatih cifara je [[${hundreds} + ${units} = ${hundreds + units}]].`,
        `Prvi sledeći broj deljiv sa [[9]] je [[${hundreds + units + missing}]], pa je nedostajuća cifra [[${hundreds + units + missing} − ${hundreds + units} = ${missing}]].`,
        `Dobijeni broj [[${fullNum}]] ima zbir cifara [[${hundreds + missing + units}]], što je deljivo sa [[9]].`
      ]
    };
  }

  if (rule === 3) {
    // Broj a*c deljiv sa 3 — izaberi tačno 1 važeću cifru i 3 nevažeće!
    const units = randInt(1, 9);
    const validDigits = [];
    const invalidDigits = [];
    for (let d = 0; d <= 9; d += 1) {
      if ((hundreds + d + units) % 3 === 0) validDigits.push(d);
      else invalidDigits.push(d);
    }
    const missing = pick(validDigits);
    const wrongDigits = shuffle(invalidDigits).slice(0, 3);
    const mask = `${hundreds}*${units}`;
    const fullNum = hundreds * 100 + missing * 10 + units;

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${missing}]]`, valueKey: missing },
      wrongDigits.map((d) => ({
        label: `[[${d}]]`,
        valueKey: d,
        mistakeNote: `Sa cifrom [[${d}]] zbir cifara je [[${hundreds} + ${d} + ${units} = ${hundreds + d + units}]], što nije deljivo sa [[3]].`
      }))
    );

    return {
      id: nextTaskId(TOPIC_3, '3A'),
      topicId: TOPIC_3,
      archetype: '3A',
      kind: 'mc4',
      prompt: `Koja od ponuđenih cifara može stajati umesto zvezdice u broju [[${mask}]] tako da dobijeni broj bude deljiv sa [[3]]?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${missing}]]`,
        numericValue: missing,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Saberi sve tri cifre: dobijeni broj je deljiv sa [[3]] ako mu je zbir cifara deljiv sa [[3]].',
      steps: [
        `Zbir poznatih cifara je [[${hundreds} + ${units} = ${hundreds + units}]].`,
        `Dodavanjem cifre [[${missing}]] dobijamo zbir [[${hundreds + missing + units}]], koji je deljiv sa [[3]].`,
        `Jedino cifra [[${missing}]] od ponuđenih daje broj ([[${fullNum}]]) deljiv sa [[3]].`
      ]
    };
  }

  // rule === 6: Broj ab* deljiv i sa 2 i sa 3 — izaberi tačno 1 važeću cifru i 3 nevažeće!
  const tens = randInt(1, 9);
  const validDigits = [];
  const invalidDigits = [];
  for (let d = 0; d <= 9; d += 1) {
    if (d % 2 === 0 && (hundreds + tens + d) % 3 === 0) validDigits.push(d);
    else invalidDigits.push(d);
  }
  const missing = pick(validDigits);
  const wrongDigits = shuffle(invalidDigits).slice(0, 3);
  const mask = `${hundreds}${tens}*`;
  const fullNum = hundreds * 100 + tens * 10 + missing;

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${missing}]]`, valueKey: missing },
    wrongDigits.map((d) => ({
      label: `[[${d}]]`,
      valueKey: d,
      mistakeNote:
        d % 2 !== 0
          ? `Cifra [[${d}]] je neparna, pa broj [[${hundreds}${tens}${d}]] nije deljiv sa [[2]].`
          : `Sa cifrom [[${d}]] broj jeste paran, ali zbir cifara [[${hundreds + tens + d}]] nije deljiv sa [[3]].`
    }))
  );

  return {
    id: nextTaskId(TOPIC_3, '3A'),
    topicId: TOPIC_3,
    archetype: '3A',
    kind: 'mc4',
    prompt: `Koja od ponuđenih cifara treba da stoji umesto zvezdice u broju [[${mask}]] da bi broj bio deljiv i sa [[2]] i sa [[3]]?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${missing}]]`,
      numericValue: missing,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Poslednja cifra mora biti parna (deljivost sa [[2]]), a zbir sve tri cifre deljiv sa [[3]].',
    steps: [
      `Da bi broj bio deljiv sa [[2]], poslednja cifra mora biti parna ([[0, 2, 4, 6]] ili [[8]]).`,
      `Zbir poznatih cifara je [[${hundreds} + ${tens} = ${hundreds + tens}]]; sa cifrom [[${missing}]] zbir je [[${hundreds + tens + missing}]], što je deljivo sa [[3]].`,
      `Tražena cifra je [[${missing}]] (dobija se broj [[${fullNum}]]).`
    ]
  };
}

// 3B (mc4): Prosti i složeni brojevi (sa zamkom 1!) ILI rastavljanje na proste činioce
const PRIMES_POOL = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const TRICKY_COMPOSITES = [
  { n: 9, a: 3, b: 3 },
  { n: 15, a: 3, b: 5 },
  { n: 21, a: 3, b: 7 },
  { n: 25, a: 5, b: 5 },
  { n: 27, a: 3, b: 9 },
  { n: 33, a: 3, b: 11 },
  { n: 35, a: 5, b: 7 },
  { n: 39, a: 3, b: 13 },
  { n: 45, a: 5, b: 9 },
  { n: 49, a: 7, b: 7 },
  { n: 51, a: 3, b: 17 },
  { n: 55, a: 5, b: 11 },
  { n: 57, a: 3, b: 19 },
  { n: 63, a: 7, b: 9 },
  { n: 65, a: 5, b: 13 },
  { n: 69, a: 3, b: 23 },
  { n: 77, a: 7, b: 11 },
  { n: 87, a: 3, b: 29 },
  { n: 91, a: 7, b: 13 }
];

const FACTORIZE_POOL = [24, 30, 36, 40, 42, 45, 48, 50, 54, 56, 60, 63, 72, 75, 84, 90];

function gen3B() {
  if (Math.random() < 0.5) {
    // Varijanta 1: Koji od ponuđenih brojeva je PROST? (obavezno uključen distraktor 1!)
    const prime = pick(PRIMES_POOL);
    const comps = shuffle(TRICKY_COMPOSITES).slice(0, 2);

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${prime}]]`, valueKey: prime },
      [
        {
          label: '[[1]]',
          valueKey: 1,
          mistakeNote: 'Broj [[1]] nije ni prost ni složen, jer ima samo jednog delioca (samog sebe).'
        },
        {
          label: `[[${comps[0].n}]]`,
          valueKey: comps[0].n,
          mistakeNote: `Broj [[${comps[0].n}]] je složen jer je deljiv sa [[${comps[0].a}]] ([[${comps[0].n} = ${comps[0].a} · ${comps[0].b}]]).`
        },
        {
          label: `[[${comps[1].n}]]`,
          valueKey: comps[1].n,
          mistakeNote: `Broj [[${comps[1].n}]] je složen jer je deljiv sa [[${comps[1].a}]] ([[${comps[1].n} = ${comps[1].a} · ${comps[1].b}]]).`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_3, '3B'),
      topicId: TOPIC_3,
      archetype: '3B',
      kind: 'mc4',
      prompt: 'Koji od ponuđenih brojeva je PROST broj?',
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${prime}]]`,
        numericValue: prime,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Prost broj ima tačno dva delioca: broj [[1]] i samog sebe. Upamti da [[1]] NIJE prost broj!',
      steps: [
        'Broj [[1]] nije ni prost ni složen jer ima samo jednog delioca.',
        `Brojevi [[${comps[0].n} = ${comps[0].a} · ${comps[0].b}]] i [[${comps[1].n} = ${comps[1].a} · ${comps[1].b}]] su složeni.`,
        `Broj [[${prime}]] je deljiv samo sa [[1]] i [[${prime}]], pa je jedini prost broj.`
      ]
    };
  }

  // Varijanta 2: Rastavljanje na proste činioce
  const n = pick(FACTORIZE_POOL);
  const pf = primeFactors(n); // npr. [2, 2, 3, 5] za 60
  const correctStr = pf.join(' · ');

  // Distraktor 1: sadrži složen činilac (spoji prva dva činioca u proizvod!)
  const mergedComposite = pf[0] * pf[1];
  const compFactors = [mergedComposite, ...pf.slice(2)].sort((a, b) => a - b);
  const compStr = compFactors.join(' · ');

  // Distraktor 2: uključuje broj 1 na početku
  const withOneStr = `1 · ${correctStr}`;

  // Distraktor 3: nedostaje jedan prost činilac (pogrešan proizvod)
  const missingArr = pf.slice(1);
  const missingProd = missingArr.reduce((acc, x) => acc * x, 1);
  const missingStr = missingArr.join(' · ');

  // Rezervni distraktor: zamenjen jedan činilac (pogrešan proizvod)
  const altArr = pf.slice();
  altArr[altArr.length - 1] = altArr[altArr.length - 1] === 2 ? 3 : 2;
  altArr.sort((a, b) => a - b);
  const altProd = altArr.reduce((acc, x) => acc * x, 1);
  const altStr = altArr.join(' · ');

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctStr}]]`, valueKey: correctStr },
    [
      {
        label: `[[${compStr}]]`,
        valueKey: compStr,
        mistakeNote: `Broj [[${mergedComposite}]] je složen broj — pri rastavljanju na proste činioce svi činioci moraju biti prosti brojevi.`
      },
      {
        label: `[[${withOneStr}]]`,
        valueKey: withOneStr,
        mistakeNote: 'Broj [[1]] nije prost broj i ne piše se pri rastavljanju na proste činioce.'
      },
      {
        label: `[[${missingStr}]]`,
        valueKey: missingStr,
        mistakeNote: `Proizvod ovih činilaca je [[${missingProd}]], a ne [[${n}]].`
      },
      {
        label: `[[${altStr}]]`,
        valueKey: altStr,
        mistakeNote: `Proizvod ovih činilaca je [[${altProd}]], a ne [[${n}]].`
      }
    ]
  );

  // Koraci uzastopnog deljenja
  const divSteps = [];
  let rem = n;
  for (const f of pf) {
    divSteps.push(`[[${rem} : ${f} = ${rem / f}]]`);
    rem /= f;
  }

  return {
    id: nextTaskId(TOPIC_3, '3B'),
    topicId: TOPIC_3,
    archetype: '3B',
    kind: 'mc4',
    prompt: `Kako glasi rastavljanje broja [[${n}]] na proste činioce?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${correctStr}]]`,
      numericValue: n,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Deli broj redom najmanjim prostim brojevima ([[2, 3, 5, 7, ...]]) dok ne dođeš do [[1]]. Svi činioci u zapisu moraju biti prosti!',
    steps: [
      `Uzastopno delimo prostim brojevima: ${divSteps.join(', ')}.`,
      `Zapisujemo proizvod svih prostih činilaca: [[${n} = ${correctStr}]].`
    ]
  };
}

// 3C (num): Najveći zajednički delilac NZD(a, b) za parove iz [12, 72] sa NZD >= 4
const NZD_PAIRS = (() => {
  const pairs = [];
  for (let a = 12; a <= 64; a += 1) {
    for (let b = a + 4; b <= 72; b += 1) {
      const g = gcd(a, b);
      if (g >= 4 && b % a !== 0) {
        pairs.push([a, b, g]);
      }
    }
  }
  return pairs;
})();

function gen3C() {
  const [rawA, rawB, ans] = pick(NZD_PAIRS);
  const swap = Math.random() < 0.4;
  const a = swap ? rawB : rawA;
  const b = swap ? rawA : rawB;

  const pfA = primeFactors(a);
  const pfB = primeFactors(b);
  const pfG = primeFactors(ans);

  return {
    id: nextTaskId(TOPIC_3, '3C'),
    topicId: TOPIC_3,
    archetype: '3C',
    kind: 'num',
    prompt: `Izračunaj najveći zajednički delilac brojeva [[${a}]] i [[${b}]], odnosno NZD([[${a}]], [[${b}]]).`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(ans),
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Rastavi oba broja na proste činioce, pa pomnoži samo zajedničke proste činioce (one koji se pojavljuju u oba broja).',
    steps: [
      `Rastavimo oba broja na proste činioce: [[${a} = ${pfA.join(' · ')}]] i [[${b} = ${pfB.join(' · ')}]].`,
      `Zajednički prosti činioci su: [[${pfG.join(' · ')}]].`,
      `Dakle, NZD([[${a}]], [[${b}]]) = [[${ans}]].`
    ]
  };
}

// 3D (mc4): Najmanji zajednički sadržalac NZS(a, b) u kratkom kontekstu
const NZS_PAIRS = (() => {
  const pairs = [];
  for (let a = 4; a <= 24; a += 1) {
    for (let b = a + 2; b <= 30; b += 1) {
      const g = gcd(a, b);
      const l = lcm(a, b);
      if (g > 1 && b % a !== 0 && l <= 120) {
        if (new Set([l, g, a + b, a * b]).size === 4) {
          pairs.push([a, b, g, l]);
        }
      }
    }
  }
  return pairs;
})();

const NZS_CONTEXTS = [
  {
    makePrompt: (a, b) => {
      const everyA = `${pluralSr(a, 'svaki', 'svaka', 'svakih')} [[${a}]] ${pluralSr(a, 'minut', 'minuta', 'minuta')}`;
      const everyB = `${pluralSr(b, 'svaki', 'svaka', 'svakih')} [[${b}]] ${pluralSr(b, 'minut', 'minuta', 'minuta')}`;
      return `Dva autobusa polaze sa iste stanice u isto vreme: prvi na ${everyA}, a drugi na ${everyB}. Posle koliko najmanje minuta će ponovo poći u isto vreme?`;
    },
    optionUnit: (n) => pluralSr(n, 'minut', 'minuta', 'minuta'),
    afterUnit: (n) => pluralSr(n, 'minuta', 'minuta', 'minuta')
  },
  {
    makePrompt: (a, b) => {
      const everyA = `${pluralSr(a, 'svaku', 'svake', 'svakih')} [[${a}]] ${pluralSr(a, 'sekundu', 'sekunde', 'sekundi')}`;
      const everyB = `${pluralSr(b, 'svaku', 'svake', 'svakih')} [[${b}]] ${pluralSr(b, 'sekundu', 'sekunde', 'sekundi')}`;
      return `Dva semafora su se istovremeno upalila zeleno: prvi se pali zeleno na ${everyA}, a drugi na ${everyB}. Posle koliko najmanje sekundi će se ponovo istovremeno upaliti zeleno?`;
    },
    optionUnit: (n) => pluralSr(n, 'sekundu', 'sekunde', 'sekundi'),
    afterUnit: (n) => pluralSr(n, 'sekunde', 'sekunde', 'sekundi')
  },
  {
    makePrompt: (a, b) =>
      `Marko ide na trening svakog [[${a}]]. dana, a Luka svakog [[${b}]]. dana. Ako su danas zajedno na treningu, posle koliko najmanje dana će ponovo imati trening istog dana?`,
    optionUnit: (n) => pluralSr(n, 'dan', 'dana', 'dana'),
    afterUnit: (n) => pluralSr(n, 'dana', 'dana', 'dana')
  }
];

function gen3D() {
  const [a, b, g, l] = pick(NZS_PAIRS);
  const ctx = pick(NZS_CONTEXTS);
  const sum = a + b;
  const prod = a * b;
  const fmtOpt = (val) => `[[${fmtInt(val)}]] ${ctx.optionUnit(val)}`;

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtOpt(l), valueKey: l },
    [
      {
        label: fmtOpt(g),
        valueKey: g,
        mistakeNote: `Broj [[${g}]] je najveći zajednički delilac (NZD), a ovde tražimo najmanji zajednički sadržalac (NZS).`
      },
      {
        label: fmtOpt(sum),
        valueKey: sum,
        mistakeNote: 'Zbir intervala ne daje trenutak ponovnog poklapanja — potrebno je izračunati najmanji zajednički sadržalac (NZS).'
      },
      {
        label: fmtOpt(prod),
        valueKey: prod,
        mistakeNote: `Proizvod [[${a} · ${b} = ${fmtInt(prod)}]] jeste zajednički sadržalac, ali nije NAJMANJI jer brojevi imaju zajednički delilac [[${g}]].`
      }
    ]
  );

  const pfA = primeFactors(a);
  const pfB = primeFactors(b);

  return {
    id: nextTaskId(TOPIC_3, '3D'),
    topicId: TOPIC_3,
    archetype: '3D',
    kind: 'mc4',
    prompt: ctx.makePrompt(a, b),
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: fmtOpt(l),
      numericValue: l,
      unit: ctx.optionUnit(l)
    },
    inputPlaceholder: '',
    hint: 'Traži se prvi sledeći trenutak koji je deljiv i sa prvim i sa drugim brojem — dakle najmanji zajednički sadržalac (NZS).',
    steps: [
      `Tražimo NZS([[${a}]], [[${b}]]).`,
      `Rastavimo brojeve na proste činioce: [[${a} = ${pfA.join(' · ')}]] i [[${b} = ${pfB.join(' · ')}]].`,
      `Uzimamo sve činioce sa najvećim brojem ponavljanja (ili [[(${a} · ${b}) : ${g}]]), pa je NZS([[${a}]], [[${b}]]) = [[${l}]], odnosno posle [[${l}]] ${ctx.afterUnit(l)}.`
    ]
  };
}

/* ============================================================================
 * TEMA 4 (brojevi-operacije:basic:4)
 * Suprotan broj, apsolutna vrednost i zaokrugljivanje decimalnih brojeva
 * ============================================================================ */

const TOPIC_4 = 'brojevi-operacije:basic:4';

const DECIMAL_OPPOSITE_ITEMS = [
  { val: '0,5', opp: '−0,5', rec: '2', oppRec: '−2', numVal: -0.5 },
  { val: '−0,5', opp: '0,5', rec: '−2', oppRec: '2', numVal: 0.5 },
  { val: '0,25', opp: '−0,25', rec: '4', oppRec: '−4', numVal: -0.25 },
  { val: '−0,25', opp: '0,25', rec: '−4', oppRec: '4', numVal: 0.25 },
  { val: '0,2', opp: '−0,2', rec: '5', oppRec: '−5', numVal: -0.2 },
  { val: '−0,2', opp: '0,2', rec: '−5', oppRec: '5', numVal: 0.2 },
  { val: '0,4', opp: '−0,4', rec: '2,5', oppRec: '−2,5', numVal: -0.4 },
  { val: '−0,4', opp: '0,4', rec: '−2,5', oppRec: '2,5', numVal: 0.4 },
  { val: '2,5', opp: '−2,5', rec: '0,4', oppRec: '−0,4', numVal: -2.5 },
  { val: '−2,5', opp: '2,5', rec: '−0,4', oppRec: '0,4', numVal: 2.5 },
  { val: '0,8', opp: '−0,8', rec: '1,25', oppRec: '−1,25', numVal: -0.8 },
  { val: '−1,25', opp: '1,25', rec: '−0,8', oppRec: '0,8', numVal: 1.25 }
];

// 4A (mc4): Suprotan broj (razlomak, decimalni ili 1-koračni izraz) — sa distraktorom recipročnog broja!
function gen4A() {
  const variant = pick([1, 2, 3]);

  if (variant === 1) {
    // Razlomak (pozitivan ili negativan)
    const pairs = [
      [2, 3],
      [2, 5],
      [3, 4],
      [3, 5],
      [3, 7],
      [4, 5],
      [4, 7],
      [5, 6],
      [5, 7],
      [5, 8],
      [3, 8]
    ];
    const [p, q] = pick(pairs);
    const isNeg = Math.random() < 0.6;
    const origNum = isNeg ? -p : p;
    const oppNum = -origNum;

    const origStr = fmtFrac(origNum, q);
    const oppStr = fmtFrac(oppNum, q);
    const recStr = fmtFrac(isNeg ? -q : q, p);
    const oppRecStr = fmtFrac(isNeg ? q : -q, p);

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${oppStr}]]`, valueKey: reducedFracKey(oppNum, q) },
      [
        {
          label: `[[${recStr}]]`,
          valueKey: reducedFracKey(isNeg ? -q : q, p),
          mistakeNote: `To je RECIPROČAN broj (zamenjeni brojilac i imenilac), a ne suprotan! Suprotan broj menja samo predznak.`
        },
        {
          label: `[[${oppRecStr}]]`,
          valueKey: reducedFracKey(isNeg ? q : -q, p),
          mistakeNote: 'Kod suprotnog broja razlomak se ne okreće — menja se isključivo znak ispred broja.'
        },
        {
          label: `[[${origStr}]]`,
          valueKey: reducedFracKey(origNum, q),
          mistakeNote: 'To je isti polazni broj — suprotan broj mora imati suprotan predznak.'
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_4, '4A'),
      topicId: TOPIC_4,
      archetype: '4A',
      kind: 'mc4',
      prompt: `Koji broj je suprotan broju [[${origStr}]]?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${oppStr}]]`,
        numericValue: { num: oppNum, den: q },
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Suprotan broj ima istu apsolutnu vrednost (isti razlomak), samo suprotan predznak — ne mešaj ga sa recipročnim brojem!',
      steps: [
        `Dva broja su suprotna ako im je zbir jednak [[0]] (imaju suprotne predznake).`,
        `Menjamo samo predznak broja [[${origStr}]] i dobijamo [[${oppStr}]].`
      ]
    };
  }

  if (variant === 2) {
    // Decimalni broj
    const item = pick(DECIMAL_OPPOSITE_ITEMS);

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${item.opp}]]`, valueKey: item.opp },
      [
        {
          label: `[[${item.rec}]]`,
          valueKey: item.rec,
          mistakeNote: `Broj [[${item.rec}]] je RECIPROČNA vrednost broja [[${item.val}]], a ne suprotan broj!`
        },
        {
          label: `[[${item.oppRec}]]`,
          valueKey: item.oppRec,
          mistakeNote: 'Ne okreći broj u recipročnu vrednost — kod suprotnog broja menja se samo predznak.'
        },
        {
          label: `[[${item.val}]]`,
          valueKey: item.val,
          mistakeNote: 'To je isti broj — suprotan broj ima suprotan predznak.'
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_4, '4A'),
      topicId: TOPIC_4,
      archetype: '4A',
      kind: 'mc4',
      prompt: `Koji broj je suprotan broju [[${item.val}]]?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: `[[${item.opp}]]`,
        numericValue: item.numVal,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Suprotan broj se nalazi na istom rastojanju od nule sa suprotne strane — menja se samo znak (plus u minus ili minus u plus).',
      steps: [
        `Zbir dva suprotna broja uvek je [[0]].`,
        `Promenom predznaka broja [[${item.val}]] dobijamo [[${item.opp}]].`
      ]
    };
  }

  // Varijanta 3: Suprotan broj vrednosti 1-koračnog izraza (npr. −4 + 9 -> vrednost 5, suprotan −5)
  const exprType = pick(['add', 'sub', 'mul']);
  let expr;
  let val;
  let wrongArith;

  if (exprType === 'add') {
    const a = randInt(2, 9);
    const b = randInt(a + 2, a + 10);
    expr = `−${a} + ${b}`;
    val = -a + b; // >= 2
    wrongArith = -(a + b);
  } else if (exprType === 'sub') {
    const a = randInt(2, 7);
    const b = randInt(a + 2, a + 10);
    expr = `${a} − ${b}`;
    val = a - b; // <= -2
    wrongArith = a + b;
  } else {
    const a = randInt(2, 6);
    let b = randInt(2, 6);
    while (a === 2 && b === 2) {
      b = randInt(3, 6);
    }
    expr = `−${a} · ${b}`;
    val = -(a * b); // <= -6
    wrongArith = -(a + b);
  }

  const opp = -val;
  const recStr = fmtFrac(val < 0 ? -1 : 1, Math.abs(val));
  const oppRecStr = fmtFrac(opp < 0 ? -1 : 1, Math.abs(opp));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(opp)}]]`, valueKey: `int:${opp}` },
    [
      {
        label: `[[${fmtInt(val)}]]`,
        valueKey: `int:${val}`,
        mistakeNote: `Broj [[${fmtInt(val)}]] je vrednost samog izraza, ali zadatak traži SUPROTAN broj toj vrednosti!`
      },
      {
        label: `[[${recStr}]]`,
        valueKey: `frac:${recStr}`,
        mistakeNote: `To je recipročan broj vrednosti [[${fmtInt(val)}]], a zadatak traži suprotan broj.`
      },
      {
        label: `[[${fmtInt(wrongArith)}]]`,
        valueKey: `int:${wrongArith}`,
        mistakeNote: `Proveri najpre vrednost izraza: [[${expr} = ${fmtInt(val)}]], pa tek onda odredi suprotan broj.`
      },
      {
        label: `[[${oppRecStr}]]`,
        valueKey: `frac:${oppRecStr}`,
        mistakeNote: 'Kod suprotnog broja ne pravi se recipročna vrednost — menja se samo predznak.'
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_4, '4A'),
    topicId: TOPIC_4,
    archetype: '4A',
    kind: 'mc4',
    prompt: `Koji broj je suprotan vrednosti izraza [[${expr}]]?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${fmtInt(opp)}]]`,
      numericValue: opp,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Prvo izračunaj vrednost izraza, a tek na kraju rezultatu promeni predznak.',
    steps: [
      `Izračunamo vrednost izraza: [[${expr} = ${fmtInt(val)}]].`,
      `Suprotan broj od [[${fmtInt(val)}]] je [[${fmtInt(opp)}]].`
    ]
  };
}

// 4B (num): Apsolutna vrednost
function gen4B() {
  const variant = pick([1, 2, 3]);

  if (variant === 1) {
    // |−a| + |−b|
    const a = randInt(2, 16);
    const b = randInt(2, 16);
    const ans = a + b;
    const expr = `|−${a}| + |−${b}|`;

    return {
      id: nextTaskId(TOPIC_4, '4B'),
      topicId: TOPIC_4,
      archetype: '4B',
      kind: 'num',
      prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(ans),
        numericValue: ans,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Apsolutna vrednost je rastojanje broja od nule — za svaki broj različit od nule ona je uvek pozitivan broj.',
      steps: [
        `Izračunamo apsolutne vrednosti: [[|−${a}| = ${a}]] i [[|−${b}| = ${b}]].`,
        `Sabiramo: [[${a} + ${b} = ${ans}]].`
      ]
    };
  }

  if (variant === 2) {
    // |−a| − |b| (sa a > b)
    const a = randInt(7, 20);
    const b = randInt(2, a - 2);
    const negSecond = Math.random() < 0.5;
    const ans = a - b;
    const expr = negSecond ? `|−${a}| − |−${b}|` : `|−${a}| − |${b}|`;

    return {
      id: nextTaskId(TOPIC_4, '4B'),
      topicId: TOPIC_4,
      archetype: '4B',
      kind: 'num',
      prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(ans),
        numericValue: ans,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Prvo zameni svaku apsolutnu vrednost odgovarajućim nenegativnim brojem, a minus IZMEĐU njih ostaje!',
      steps: [
        `Odredimo apsolutne vrednosti: [[|−${a}| = ${a}]] i [[${negSecond ? `|−${b}|` : `|${b}|`} = ${b}]].`,
        `Oduzimamo: [[${a} − ${b} = ${ans}]].`
      ]
    };
  }

  // Varijanta 3: |−a + b| + |−c|
  const a = randInt(5, 16);
  let b = randInt(1, 14);
  while (b === a) b = randInt(1, 14);
  const c = randInt(2, 12);
  const inside = -a + b;
  const absInside = Math.abs(inside);
  const ans = absInside + c;
  const expr = `|−${a} + ${b}| + |−${c}|`;

  return {
    id: nextTaskId(TOPIC_4, '4B'),
    topicId: TOPIC_4,
    archetype: '4B',
    kind: 'num',
    prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(ans),
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Prvo izračunaj izraz UNUTAR znaka apsolutne vrednosti, pa tek onda uzmi njegovu apsolutnu vrednost!',
    steps: [
      `Izračunamo vrednost unutar prve apsolutne vrednosti: [[−${a} + ${b} = ${fmtInt(inside)}]].`,
      `Odredimo apsolutne vrednosti: [[|${fmtInt(inside)}| = ${absInside}]] i [[|−${c}| = ${c}]].`,
      `Sabiramo: [[${absInside} + ${c} = ${ans}]].`
    ]
  };
}

// 4C (mc4): Zaokrugljivanje pozitivnih decimalnih brojeva sa 3 decimale na 1 ili 2 decimale
// STROGO celobrojno / preko cifara — NIKAKO Number.toFixed()!
function roundScaled3Digits(whole, d1, d2, d3, targetDecimals) {
  const scaled1000 = whole * 1000 + d1 * 100 + d2 * 10 + d3;
  if (targetDecimals === 1) {
    const tenths = whole * 10 + d1 + (d2 >= 5 ? 1 : 0);
    return {
      scaled1000: tenths * 100,
      display: fmtScaledDecimal(tenths, 1)
    };
  }
  const hundredths = whole * 100 + d1 * 10 + d2 + (d3 >= 5 ? 1 : 0);
  return {
    scaled1000: hundredths * 10,
    display: fmtScaledDecimal(hundredths, 2)
  };
}

function gen4C() {
  const whole = randInt(1, 18);
  const subcase = pick(['chain', 'chain', 'five1', 'five2', 'general1', 'general2']);

  let d1;
  let d2;
  let d3;
  let targetDecimals;

  if (subcase === 'chain') {
    // Zamka lančanog zaokrugljivanja (npr. 7,849 ≈ 7,8 na jednu decimalu!)
    d1 = randInt(1, 8);
    d2 = 4;
    d3 = randInt(5, 9);
    targetDecimals = 1;
  } else if (subcase === 'five1') {
    // Pravilo „5 naviše“ na 1 decimalu (npr. 3,652 ≈ 3,7)
    d1 = randInt(1, 8);
    d2 = 5;
    d3 = randInt(1, 9);
    targetDecimals = 1;
  } else if (subcase === 'five2') {
    // Pravilo „5 naviše“ na 2 decimale (npr. 4,275 ≈ 4,28)
    d1 = randInt(1, 8);
    d2 = randInt(1, 8);
    d3 = 5;
    targetDecimals = 2;
  } else if (subcase === 'general1') {
    d1 = randInt(1, 8);
    d2 = pick([1, 2, 3, 6, 7, 8, 9]);
    d3 = randInt(1, 9);
    targetDecimals = 1;
  } else {
    d1 = randInt(1, 8);
    d2 = randInt(1, 8);
    d3 = pick([1, 2, 3, 4, 6, 7, 8, 9]);
    targetDecimals = 2;
  }

  const origScaled = whole * 1000 + d1 * 100 + d2 * 10 + d3;
  const origStr = fmtScaledDecimal(origScaled, 3);
  const ans = roundScaled3Digits(whole, d1, d2, d3, targetDecimals);

  const distractorPool = [];

  if (targetDecimals === 1) {
    const tenthsBase = whole * 10 + d1;
    const rounded2 = roundScaled3Digits(whole, d1, d2, d3, 2);

    if (subcase === 'chain') {
      // Lančano zaokrugljivanje: 7,849 -> 7,85 -> 7,9 (POGREŠNO!)
      distractorPool.push({
        label: `[[${fmtScaledDecimal(tenthsBase + 1, 1)}]]`,
        valueKey: (tenthsBase + 1) * 100,
        mistakeNote: `Pazi na zamku lančanog zaokrugljivanja! Pri zaokrugljivanju na jednu decimalu gleda se SAMO druga decimala ([[${d2} < 5]]), a ne treća cifra [[${d3}]].`
      });
    } else if (d2 >= 5) {
      // Zaboravljeno pravilo 5 naviše (odsecanje)
      distractorPool.push({
        label: `[[${fmtScaledDecimal(tenthsBase, 1)}]]`,
        valueKey: tenthsBase * 100,
        mistakeNote: `Prva odbačena cifra je [[${d2}]] (što je [[5]] ili više), pa se cifra desetih mora povećati za [[1]].`
      });
    } else {
      // Povećano umesto zadržano
      distractorPool.push({
        label: `[[${fmtScaledDecimal(tenthsBase + 1, 1)}]]`,
        valueKey: (tenthsBase + 1) * 100,
        mistakeNote: `Druga decimala je [[${d2} < 5]], pa se cifra desetih ne povećava.`
      });
    }

    // Zaokrugljeno na 2 decimale umesto na 1
    distractorPool.push({
      label: `[[${rounded2.display}]]`,
      valueKey: rounded2.scaled1000,
      mistakeNote: 'Zaokruglio si na dve decimale (stote delove), a zadatak traži jednu decimalu (desete delove).'
    });

    // Odsečeno na 2 decimale
    const trunc2 = whole * 100 + d1 * 10 + d2;
    distractorPool.push({
      label: `[[${fmtScaledDecimal(trunc2, 2)}]]`,
      valueKey: trunc2 * 10,
      mistakeNote: 'Zadatak traži zaokrugljivanje na jednu decimalu (desete delove), a ne dve.'
    });

    // Rezervni distraktori (pomeraj za 0,1)
    for (const delta of [-1, 2, -2]) {
      const t = tenthsBase + delta;
      if (t > 0 && t % 10 !== 0) {
        distractorPool.push({
          label: `[[${fmtScaledDecimal(t, 1)}]]`,
          valueKey: t * 100,
          mistakeNote: `Proveri prvu odbačenu cifru ([[${d2}]]) — ona određuje da li cifra desetih ostaje ista ili raste za [[1]].`
        });
      }
    }
  } else {
    // targetDecimals === 2
    const hundBase = whole * 100 + d1 * 10 + d2;
    const rounded1 = roundScaled3Digits(whole, d1, d2, d3, 1);

    if (d3 >= 5) {
      distractorPool.push({
        label: `[[${fmtScaledDecimal(hundBase, 2)}]]`,
        valueKey: hundBase * 10,
        mistakeNote: `Treća decimala je [[${d3}]] ([[5]] ili veća), pa se po pravilu „5 naviše“ druga decimala povećava za [[1]].`
      });
    } else {
      distractorPool.push({
        label: `[[${fmtScaledDecimal(hundBase + 1, 2)}]]`,
        valueKey: (hundBase + 1) * 10,
        mistakeNote: `Treća decimala je [[${d3} < 5]], pa druga decimala ostaje nepromenjena.`
      });
    }

    // Zaokrugljeno na 1 decimalu umesto na 2
    distractorPool.push({
      label: `[[${rounded1.display}]]`,
      valueKey: rounded1.scaled1000,
      mistakeNote: 'Zaokruglio si na jednu decimalu (desete delove), a zadatak traži dve decimale (stote delove).'
    });

    // Rezervni distraktori (pomeraj za 0,01)
    for (const delta of [-1, 2, -2]) {
      const h = hundBase + delta;
      if (h > 0 && h % 10 !== 0) {
        distractorPool.push({
          label: `[[${fmtScaledDecimal(h, 2)}]]`,
          valueKey: h * 10,
          mistakeNote: `Proveri treću decimalu ([[${d3}]]) pri zaokrugljivanju na stote delove.`
        });
      }
    }
  }

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ans.display}]]`, valueKey: ans.scaled1000 },
    distractorPool
  );

  const targetText =
    targetDecimals === 1 ? 'jednu decimalu (desete delove)' : 'dve decimale (stote delove)';
  const checkDigit = targetDecimals === 1 ? d2 : d3;
  const checkName = targetDecimals === 1 ? 'druga decimala (stoti delovi)' : 'treća decimala (hiljaditi delovi)';
  const decision =
    checkDigit >= 5
      ? `Pošto je [[${checkDigit} ≥ 5]], poslednju zadržanu cifru povećavamo za [[1]].`
      : `Pošto je [[${checkDigit} < 5]], poslednja zadržana cifra ostaje nepromenjena.`;

  return {
    id: nextTaskId(TOPIC_4, '4C'),
    topicId: TOPIC_4,
    archetype: '4C',
    kind: 'mc4',
    prompt: `Zaokrugli broj [[${origStr}]] na ${targetText}.`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${ans.display}]]`,
      numericValue: ans.scaled1000 / 1000,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Gledaj isključivo prvu cifru koju odbacuješ (${checkName}): ako je manja od [[5]], cifra ispred ostaje ista; ako je [[5]] ili veća, uvećava se za [[1]].`,
    steps: [
      `Posmatramo samo prvu cifru koja se odbacuje — to je ${checkName}: [[${checkDigit}]].`,
      decision,
      `Dobijamo [[${origStr} ≈ ${ans.display}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 5 (brojevi-operacije:basic:5)
 * Osnovno izračunavanje procenta od datog broja u svakodnevnim situacijama
 * ============================================================================ */

const TOPIC_5 = 'brojevi-operacije:basic:5';

// 5A (num): Izračunavanje procenta od datog broja (deo celine)
const PCT_5A_CONTEXTS = [
  {
    bases: [80, 120, 160, 200, 240, 280, 300, 320, 400],
    unitForms: ['strana', 'strane', 'strana'],
    makePrompt: (b, p) =>
      `Knjiga ima [[${fmtInt(b)}]] ${pluralSr(b, 'strana', 'strane', 'strana')}. Milica je pročitala [[${p}%]] knjige. Koliko strana je pročitala?`
  },
  {
    bases: [100, 120, 200, 240, 300, 400, 500, 600],
    unitForms: ['učenik', 'učenika', 'učenika'],
    makePrompt: (b, p) =>
      `U školi ima [[${fmtInt(b)}]] ${pluralSr(b, 'učenik', 'učenika', 'učenika')}. Na ekskurziju ide [[${p}%]] učenika. Koliko učenika ide na ekskurziju?`
  },
  {
    bases: [20, 40, 60, 80, 100, 120, 200],
    unitForms: ['poen', 'poena', 'poena'],
    makePrompt: (b, p) =>
      `Test iz matematike nosi ukupno [[${fmtInt(b)}]] ${pluralSr(b, 'poen', 'poena', 'poena')}. Stefan je osvojio [[${p}%]] poena. Koliko poena je osvojio Stefan?`
  },
  {
    bases: [80, 120, 160, 200, 240, 300, 400, 500],
    unitForms: ['stablo', 'stabla', 'stabala'],
    makePrompt: (b, p) =>
      `U voćnjaku je zasađeno [[${fmtInt(b)}]] ${pluralSr(b, 'stablo', 'stabla', 'stabala')}, a [[${p}%]] čine jabuke. Koliko stabala jabuka ima u voćnjaku?`
  }
];

const NICE_PCTS_5A = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80];

function gen5A() {
  const ctx = pick(PCT_5A_CONTEXTS);
  const validPairs = [];
  for (const b of ctx.bases) {
    for (const p of NICE_PCTS_5A) {
      if ((b * p) % 100 === 0) {
        const res = (b * p) / 100;
        if (res >= 2 && res < b) {
          validPairs.push([b, p, res]);
        }
      }
    }
  }

  const [b, p, ans] = pick(validPairs);
  const ansUnit = pluralSr(ans, ...ctx.unitForms);

  return {
    id: nextTaskId(TOPIC_5, '5A'),
    topicId: TOPIC_5,
    archetype: '5A',
    kind: 'num',
    prompt: ctx.makePrompt(b, p),
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(ans),
      numericValue: ans,
      unit: ansUnit
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Zapiši [[${p}%]] kao razlomak [[${p}/100]], pa pomnoži sa [[${fmtInt(b)}]].`,
    steps: [
      `Procenat zapisujemo kao razlomak: [[${p}% = ${p}/100]].`,
      `Računamo deo celine: [[(${p}/100) · ${fmtInt(b)} = (${p} · ${fmtInt(b)}) : 100 = ${fmtInt(ans)}]].`,
      `Konačan odgovor je [[${fmtInt(ans)}]] ${ansUnit}.`
    ]
  };
}

// 5B (mc4): Nova cena posle popusta (sniženja) ILI iznos popusta
const SHOP_ITEMS = [
  'ranca',
  'patika',
  'jakne',
  'knjige',
  'slušalica',
  'fudbalske lopte',
  'duksa',
  'sata',
  'bicikla'
];

const SHOP_PRICES = [800, 1000, 1200, 1600, 2000, 2400, 2500, 3000, 3200, 3600, 4000, 4800, 5000, 6000];
const DISCOUNT_PCTS = [10, 15, 20, 25, 30, 40];

function gen5B() {
  const validPairs = [];
  for (const price of SHOP_PRICES) {
    for (const p of DISCOUNT_PCTS) {
      if ((price * p) % 100 === 0) {
        const discount = (price * p) / 100;
        const newPrice = price - discount;
        if (discount !== newPrice && discount !== p) {
          validPairs.push([price, p, discount, newPrice]);
        }
      }
    }
  }

  const [price, p, discount, newPrice] = pick(validPairs);
  const itemGen = pick(SHOP_ITEMS);
  const askNewPrice = Math.random() < 0.7;
  const fmtDin = (val) => `[[${fmtInt(val)}]] dinara`;

  if (askNewPrice) {
    const increased = price + discount;
    const subPctNum = price - p;

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtDin(newPrice), valueKey: newPrice },
      [
        {
          label: fmtDin(discount),
          valueKey: discount,
          mistakeNote: `Stao si na pola puta! [[${fmtInt(discount)}]] dinara je samo iznos popusta — potrebno je još oduzeti popust od stare cene ([[${fmtInt(price)} − ${fmtInt(discount)}]]).`
        },
        {
          label: fmtDin(increased),
          valueKey: increased,
          mistakeNote: 'Cena je na SNIŽENJU, pa se popust oduzima, a ne dodaje (kao kod poskupljenja).'
        },
        {
          label: fmtDin(subPctNum),
          valueKey: subPctNum,
          mistakeNote: `Popust od [[${p}%]] ne znači da je cena manja za [[${p}]] dinara — procenat se računa od cele cene!`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_5, '5B'),
      topicId: TOPIC_5,
      archetype: '5B',
      kind: 'mc4',
      prompt: `Cena ${itemGen} je [[${fmtInt(price)}]] dinara. Na sniženju je cena umanjena za [[${p}%]]. Kolika je NOVA cena ${itemGen} posle sniženja?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: fmtDin(newPrice),
        numericValue: newPrice,
        unit: 'dinara'
      },
      inputPlaceholder: '',
      hint: `Prvo izračunaj koliko dinara iznosi popust od [[${p}%]], a zatim taj iznos ODUZMI od stare cene.`,
      steps: [
        `Izračunamo iznos popusta: [[${p}%]] od [[${fmtInt(price)}]] je [[(${p} · ${fmtInt(price)}) : 100 = ${fmtInt(discount)}]] dinara.`,
        `Oduzmemo popust od početne cene: [[${fmtInt(price)} − ${fmtInt(discount)} = ${fmtInt(newPrice)}]] dinara.`,
        `Nova cena ${itemGen} posle sniženja je [[${fmtInt(newPrice)}]] dinara.`
      ]
    };
  }

  // Varijanta: Traži se samo IZNOS POPUSTA
  const wrongDouble = discount * 2;
  const wrongSub = price - p;

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtDin(discount), valueKey: discount },
    [
      {
        label: fmtDin(newPrice),
        valueKey: newPrice,
        mistakeNote: `[[${fmtInt(newPrice)}]] dinara je nova cena posle sniženja, a zadatak traži samo IZNOS POPUSTA.`
      },
      {
        label: fmtDin(p),
        valueKey: p,
        mistakeNote: `[[${p}%]] nije [[${p}]] dinara, nego [[${p}]] stotih delova od [[${fmtInt(price)}]] dinara.`
      },
      {
        label: fmtDin(wrongDouble),
        valueKey: wrongDouble,
        mistakeNote: `Proveri račun za [[${p}%]] od [[${fmtInt(price)}]]: izračunaj [[(${p} · ${fmtInt(price)}) : 100]].`
      },
      {
        label: fmtDin(wrongSub),
        valueKey: wrongSub,
        mistakeNote: `Popust od [[${p}%]] ne znači oduzimanje broja [[${p}]] od cene.`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_5, '5B'),
    topicId: TOPIC_5,
    archetype: '5B',
    kind: 'mc4',
    prompt: `Cena ${itemGen} je [[${fmtInt(price)}]] dinara i odobren je popust od [[${p}%]]. Koliki je IZNOS POPUSTA (za koliko dinara je cena niža)?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: fmtDin(discount),
      numericValue: discount,
      unit: 'dinara'
    },
    inputPlaceholder: '',
    hint: `Pažljivo pročitaj pitanje: traži se samo iznos popusta ([[${p}%]] od [[${fmtInt(price)}]]), a ne nova cena.`,
    steps: [
      `Iznos popusta je [[${p}%]] od [[${fmtInt(price)}]] dinara.`,
      `Računamo: [[(${p}/100) · ${fmtInt(price)} = ${fmtInt(discount)}]] dinara.`
    ]
  };
}

// 5C (mc4): Koji procenat celine čini dati deo (celina iz {10, 20, 25, 50, 200}, rezultat != 50%)
const WHOLES_5C = [10, 20, 25, 50, 200];

const CONTEXTS_5C = [
  {
    allowedWholes: [10, 20, 25, 50],
    makePrompt: (w, part) =>
      `Od ukupno [[${w}]] zadataka na vežbanju, Ana je tačno rešila [[${part}]]. Koji procenat zadataka je Ana tačno rešila?`
  },
  {
    allowedWholes: [20, 25],
    makePrompt: (w, part) =>
      `U jednom odeljenju ima [[${w}]] učenika, a njih [[${part}]] trenira sport. Koji procenat učenika tog odeljenja trenira sport?`
  },
  {
    allowedWholes: [10, 20, 25, 50, 200],
    makePrompt: (w, part) => {
      const blueClause = pluralSr(
        part,
        `od čega je [[${part}]] plava`,
        `od čega su [[${part}]] plave`,
        `od čega je [[${part}]] plavih`
      );
      return `U kutiji ima [[${w}]] kuglica, ${blueClause}. Koji procenat kuglica u kutiji čine plave kuglice?`;
    }
  },
  {
    allowedWholes: [20, 25, 50, 200],
    makePrompt: (w, part) =>
      `Na školskom turniru učestvovalo je [[${w}]] takmičara, a [[${part}]] je prošlo u finale. Koji procenat takmičara je prošao u finale?`
  }
];

function gen5C() {
  const ctx = pick(CONTEXTS_5C);
  const w = pick(ctx.allowedWholes.filter((x) => WHOLES_5C.includes(x)));

  const validParts = [];
  for (let part = 1; part < w; part += 1) {
    if ((part * 100) % w === 0) {
      const pct = (part * 100) / w;
      if (pct >= 10 && pct <= 90 && pct !== 50) {
        validParts.push([part, pct]);
      }
    }
  }

  const [part, pct] = pick(validParts);
  const complement = 100 - pct;

  const distractorPool = [
    {
      label: `[[${complement}%]]`,
      valueKey: complement,
      mistakeNote: `[[${complement}%]] je procenat PREOSTALOG dela, a ne dela koji se traži u zadatku.`
    }
  ];

  if (part >= 5 && part <= 95) {
    distractorPool.push({
      label: `[[${part}%]]`,
      valueKey: part,
      mistakeNote: `Broj [[${part}]] je broj komada (deo), a ne procenat — procenat se dobija proširivanjem razlomka [[${part}/${w}]] na imenilac [[100]].`
    });
  }

  const diff = w - part;
  if (diff >= 5 && diff <= 95) {
    distractorPool.push({
      label: `[[${diff}%]]`,
      valueKey: diff,
      mistakeNote: 'Ne oduzimaj deo od celine da dobiješ procenat — podeli deo celinom i pomnoži sa [[100]].'
    });
  }

  for (const cand of [pct + 10, pct - 10, pct + 5, pct - 5, Math.round(pct / 2)]) {
    if (cand >= 5 && cand <= 95) {
      distractorPool.push({
        label: `[[${cand}%]]`,
        valueKey: cand,
        mistakeNote: `Proveri račun: [[(${part}/${w}) · 100 = ${pct}%]].`
      });
    }
  }

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${pct}%]]`, valueKey: pct },
    distractorPool
  );

  const scaleStep =
    w < 100
      ? `Proširimo razlomak sa [[${100 / w}]] da imenilac bude [[100]]: [[${part}/${w} = ${pct}/100]].`
      : `Skratimo razlomak sa [[${w / 100}]] da imenilac bude [[100]]: [[${part}/${w} = ${pct}/100]].`;

  return {
    id: nextTaskId(TOPIC_5, '5C'),
    topicId: TOPIC_5,
    archetype: '5C',
    kind: 'mc4',
    prompt: ctx.makePrompt(w, part),
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${pct}%]]`,
      numericValue: pct,
      unit: '%'
    },
    inputPlaceholder: '',
    hint: `Zapiši udeo kao razlomak [[${part}/${w}]], pa ga svedi na imenilac [[100]] (ili izračunaj [[(${part} : ${w}) · 100]]).`,
    steps: [
      `Traženi deo celine zapisujemo kao razlomak [[${part}/${w}]].`,
      scaleStep,
      `Razlomak [[${pct}/100]] odgovara procentu [[${pct}%]].`
    ]
  };
}

/* ============================================================================
 * MAPA GENERATORA I REGISTRACIJA (5 tema × 18 arhetipova)
 * ============================================================================ */

export const BROJEVI_BASIC_GENERATORS = {
  [TOPIC_1]: [
    { id: 'brojevi-basic-1A', archetype: '1A', kind: 'num', generate: gen1A },
    { id: 'brojevi-basic-1B', archetype: '1B', kind: 'mc4', generate: gen1B },
    { id: 'brojevi-basic-1C', archetype: '1C', kind: 'mc4', generate: gen1C },
    { id: 'brojevi-basic-1D', archetype: '1D', kind: 'mc4', generate: gen1D }
  ],
  [TOPIC_2]: [
    { id: 'brojevi-basic-2A', archetype: '2A', kind: 'num', generate: gen2A },
    { id: 'brojevi-basic-2B', archetype: '2B', kind: 'mc4', generate: gen2B },
    { id: 'brojevi-basic-2C', archetype: '2C', kind: 'mc4', generate: gen2C },
    { id: 'brojevi-basic-2D', archetype: '2D', kind: 'num', generate: gen2D }
  ],
  [TOPIC_3]: [
    { id: 'brojevi-basic-3A', archetype: '3A', kind: 'mc4', generate: gen3A },
    { id: 'brojevi-basic-3B', archetype: '3B', kind: 'mc4', generate: gen3B },
    { id: 'brojevi-basic-3C', archetype: '3C', kind: 'num', generate: gen3C },
    { id: 'brojevi-basic-3D', archetype: '3D', kind: 'mc4', generate: gen3D }
  ],
  [TOPIC_4]: [
    { id: 'brojevi-basic-4A', archetype: '4A', kind: 'mc4', generate: gen4A },
    { id: 'brojevi-basic-4B', archetype: '4B', kind: 'num', generate: gen4B },
    { id: 'brojevi-basic-4C', archetype: '4C', kind: 'mc4', generate: gen4C }
  ],
  [TOPIC_5]: [
    { id: 'brojevi-basic-5A', archetype: '5A', kind: 'num', generate: gen5A },
    { id: 'brojevi-basic-5B', archetype: '5B', kind: 'mc4', generate: gen5B },
    { id: 'brojevi-basic-5C', archetype: '5C', kind: 'mc4', generate: gen5C }
  ]
};

export const ALL_BROJEVI_BASIC_GENERATORS = Object.values(BROJEVI_BASIC_GENERATORS).flat();

/**
 * Registruje sve generatore za MA.1.1 (brojevi-operacije:basic:1..5) u centralni registar.
 * Idempotentno: može se bezbedno pozvati više puta.
 */
export function registerBrojeviBasicTasks() {
  for (const [topicId, generators] of Object.entries(BROJEVI_BASIC_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}

// Automatska registracija pri uvozu modula
registerBrojeviBasicTasks();
