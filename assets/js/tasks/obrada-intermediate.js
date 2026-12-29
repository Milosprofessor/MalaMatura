/**
 * Dinamički generatori zadataka za oblast:
 * Obrada podataka — Srednji nivo (MA.2.5)
 *
 * Pokriva svih 5 tema srednjeg nivoa oblasti Obrada podataka (18 arhetipova: 9 mc4 + 9 num):
 * - obrada-podataka:intermediate:1 — Aritmetička sredina iz tabele učestalosti / težinski prosek (OP-S1-1 .. OP-S1-4)
 * - obrada-podataka:intermediate:2 — Određivanje medijane i moda skupa podataka (OP-S2-1 .. OP-S2-4)
 * - obrada-podataka:intermediate:3 — Kružni dijagram, procenti i uglovi kružnih isečaka (OP-S3-1 .. OP-S3-4)
 * - obrada-podataka:intermediate:4 — Uporedni stubičasti i višestruki linijski dijagrami (OP-S4-1 .. OP-S4-3)
 * - obrada-podataka:intermediate:5 — Određivanje nedostajućeg podatka kada je poznata aritmetička sredina (OP-S5-1 .. OP-S5-3)
 *
 * Pravila kvaliteta:
 * - Zero .toFixed() — tačna celobrojna aritmetika (u desetim/stotim delovima po potrebi).
 * - Srpska notacija: decimalni zarez ',', pravi minus '−', srednja tačka '·', bez razmaka ispred ° i %.
 * - Svi numerički zadaci imaju neutralan inputPlaceholder: 'Upiši broj...'.
 * - Svi matematički izrazi, šifre odeljenja (VIII-1, VIII-2) i jedinice zaštićeni su u [[...]] radi ćirilične transliteracije.
 */

import { registerTopicGenerators } from './registry.js';

const TOPIC_1 = 'obrada-podataka:intermediate:1';
const TOPIC_2 = 'obrada-podataka:intermediate:2';
const TOPIC_3 = 'obrada-podataka:intermediate:3';
const TOPIC_4 = 'obrada-podataka:intermediate:4';
const TOPIC_5 = 'obrada-podataka:intermediate:5';

let taskSeq = 0;
function nextTaskId(topicId, archetype) {
  taskSeq += 1;
  return `${topicId}:${archetype}:${taskSeq}`;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleCopy(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function fmtInt(n) {
  const neg = n < 0;
  const digits = String(Math.abs(Math.trunc(n)));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

/**
 * Tačno formatiranje vrednosti date u desetim delovima (npr. 36 -> "3,6", 40 -> "4"). Zero .toFixed()!
 */
function fmtTenths(val10) {
  const neg = val10 < 0;
  const abs = Math.abs(Math.trunc(val10));
  const whole = Math.floor(abs / 10);
  const rem = abs % 10;
  const str = rem === 0 ? fmtInt(whole) : `${fmtInt(whole)},${rem}`;
  return neg ? `−${str}` : str;
}

/**
 * Tačno formatiranje vrednosti date u stotim delovima (npr. 375 -> "3,75", 360 -> "3,6", 400 -> "4").
 */
function fmtHundredths(val100) {
  const neg = val100 < 0;
  const abs = Math.abs(Math.trunc(val100));
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  let str;
  if (rem === 0) str = fmtInt(whole);
  else if (rem % 10 === 0) str = `${fmtInt(whole)},${rem / 10}`;
  else str = `${fmtInt(whole)},${rem < 10 ? `0${rem}` : String(rem)}`;
  return neg ? `−${str}` : str;
}

function pluralSr(n, one, few, many) {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

function buildMc4Options(correctSpec, candidateSpecs) {
  const usedKeys = new Set([correctSpec.valueKey]);
  const distractors = [];

  for (const cand of candidateSpecs) {
    if (!cand || usedKeys.has(cand.valueKey)) continue;
    usedKeys.add(cand.valueKey);
    distractors.push(cand);
    if (distractors.length === 3) break;
  }

  if (distractors.length < 3) {
    throw new Error(
      `buildMc4Options: nije moguće formirati 4 jedinstvene opcije (dobijeno ${distractors.length + 1}) za ${correctSpec.label}`
    );
  }

  const all = shuffleCopy([
    { label: correctSpec.label, isCorrect: true, mistakeNote: '' },
    ...distractors.map((d) => ({
      label: d.label,
      isCorrect: false,
      mistakeNote: d.mistakeNote
    }))
  ]);

  const ids = ['A', 'B', 'C', 'D'];
  let correctOptionId = 'A';
  const options = all.map((item, idx) => {
    const id = ids[idx];
    if (item.isCorrect) correctOptionId = id;
    return {
      id,
      label: item.label,
      ...(item.isCorrect ? {} : { mistakeNote: item.mistakeNote })
    };
  });

  return { options, correctOptionId };
}

/* ============================================================================
 * TEMA 1: Aritmetička sredina iz tabele učestalosti (težinski prosek)
 * ============================================================================ */

/**
 * OP-S1-1 (num, data-table): Aritmetička sredina ocena iz tabele učestalosti (N = 10 ili 20 -> tačan broj sa najviše 1 decimalom).
 */
function genOPS1_1() {
  // Ocene 1..5, zbir frekvencija N = 10 ili 20, pa je prosek S/N tačno u desetim delovima (ili polovina desetih ako N=20 i S neparan -> biramo parno S za N=20!)
  const CASES = [
    { freqs: [1, 2, 2, 3, 2], N: 10 }, // S = 1+4+6+12+10 = 33 -> 3,3
    { freqs: [0, 2, 3, 3, 2], N: 10 }, // S = 0+4+9+12+10 = 35 -> 3,5
    { freqs: [1, 1, 2, 4, 2], N: 10 }, // S = 1+2+6+16+10 = 35 -> 3,5
    { freqs: [0, 1, 3, 4, 2], N: 10 }, // S = 0+2+9+16+10 = 37 -> 3,7
    { freqs: [0, 1, 2, 4, 3], N: 10 }, // S = 0+2+6+16+15 = 39 -> 3,9
    { freqs: [1, 3, 4, 7, 5], N: 20 }, // S = 1+6+12+28+25 = 72 -> 3,6
    { freqs: [2, 2, 5, 6, 5], N: 20 }, // S = 2+4+15+24+25 = 70 -> 3,5
    { freqs: [1, 2, 4, 7, 6], N: 20 }, // S = 1+4+12+28+30 = 75 -> 3,75 (tačno!)
    { freqs: [0, 2, 6, 6, 6], N: 20 }, // S = 0+4+18+24+30 = 76 -> 3,8
    { freqs: [0, 3, 4, 5, 8], N: 20 }  // S = 0+6+12+20+40 = 78 -> 3,9
  ];
  const c = pick(CASES);
  const grades = [1, 2, 3, 4, 5];
  const weightedSum = grades.reduce((acc, g, idx) => acc + g * c.freqs[idx], 0);
  const mean100 = (weightedSum * 100) / c.N;
  const meanDisplay = fmtHundredths(mean100);
  const className = pick(['[[VIII-1]]', '[[VIII-2]]', '[[VII-1]]', '[[VII-3]]']);

  const rows = grades
    .map((g, idx) => ({ g, f: c.freqs[idx] }))
    .filter((item) => item.f > 0);
  const prodTerms = rows.map((item) => `${item.g} · ${item.f}`).join(' + ');

  return {
    id: nextTaskId(TOPIC_1, 'OP-S1-1'),
    topicId: TOPIC_1,
    archetype: 'OP-S1-1',
    kind: 'num',
    prompt: `U tabeli su prikazane ocene učenika odeljenja ${className} na pismenom zadatku iz matematike. Izračunaj prosečnu ocenu (aritmetičku sredinu) tog odeljenja.`,
    hint: `Pomnoži svaku ocenu brojem učenika koji su je dobili, saberi proizvode i podeli UKUPNIM brojem učenika ([[${c.N}]]), a ne brojem redova u tabeli!`,
    answer: {
      numericValue: mean100 / 100,
      display: meanDisplay,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ukupan broj učenika je [[N = ${c.freqs.join(' + ')} = ${c.N}]].`,
      `Zbir svih ocena je [[S = ${prodTerms} = ${weightedSum}]].`,
      `Prosečna ocena je [[x̄ = ${weightedSum} : ${c.N} = ${meanDisplay}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: `Ocene na pismenom zadatku (${className})`,
      headers: ['Ocena', 'Broj učenika'],
      rows: grades.map((g, idx) => [String(g), String(c.freqs[idx])]),
      totalRow: ['Ukupno', String(c.N)]
    },
    meta: { freqs: c.freqs, N: c.N, weightedSum, mean100 }
  };
}

/**
 * OP-S1-2 (mc4, data-table): Težinski prosek iz tabele učestalosti (knjige / golovi / poeni) sa tipičnim maturskim distraktorima.
 */
function genOPS1_2() {
  const CONTEXTS = [
    {
      title: 'Pročitane knjige tokom raspusta',
      col1: 'Broj knjiga',
      col2: 'Broj učenika',
      promptNoun: 'prosečan broj pročitanih knjiga po učeniku',
      vals: [1, 2, 3, 4],
      freqsList: [
        [2, 3, 3, 2], // N=10, S=25 -> 2,5
        [1, 3, 4, 2], // N=10, S=27 -> 2,7
        [3, 2, 3, 2], // N=10, S=24 -> 2,4
        [2, 6, 8, 4], // N=20, S=54 -> 2,7
        [4, 4, 6, 6]  // N=20, S=54 -> 2,7
      ]
    },
    {
      title: 'Postignuti golovi po utakmici',
      col1: 'Broj golova',
      col2: 'Broj utakmica',
      promptNoun: 'prosečan broj golova po utakmici',
      vals: [0, 1, 2, 3],
      freqsList: [
        [1, 3, 4, 2], // N=10, S=17 -> 1,7
        [2, 2, 4, 2], // N=10, S=16 -> 1,6
        [1, 2, 5, 2], // N=10, S=18 -> 1,8
        [2, 5, 6, 7], // N=20, S=38 -> 1,9
        [4, 6, 6, 4]  // N=20, S=30 -> 1,5
      ]
    }
  ];
  const ctx = pick(CONTEXTS);
  const freqs = pick(ctx.freqsList);
  const N = freqs.reduce((a, b) => a + b, 0);
  const weightedSum = ctx.vals.reduce((acc, v, i) => acc + v * freqs[i], 0);
  const mean10 = (weightedSum * 10) / N;

  // Tipične greške:
  // 1) Neponderisani prosek vrednosti (vals sum / 4)
  const unweighted10 = Math.round((ctx.vals.reduce((a, b) => a + b, 0) * 10) / ctx.vals.length);
  // 2) Deljenje zbira sa brojem redova (4) umesto sa N!
  const divRows10 = Math.round((weightedSum * 10) / ctx.vals.length);
  // 3) Pomereni decimali (+0,3 i −0,3)
  const fmtV = (v10) => `[[${fmtTenths(v10)}]]`;

  const candidates = [
    {
      label: fmtV(unweighted10),
      valueKey: `m:${unweighted10}`,
      mistakeNote: `To je prost prosek vrednosti iz prve kolone bez uračunavanja učestalosti! Moraš svaku vrednost pomnožiti njenom učestalošću i podeliti sa [[${N}]].`
    },
    {
      label: fmtV(divRows10),
      valueKey: `m:${divRows10}`,
      mistakeNote: `Podelio si zbir sa brojem redova ([[${ctx.vals.length}]]) umesto sa ukupnim brojem podataka ([[${N}]])!`
    },
    {
      label: fmtV(mean10 + 3),
      valueKey: `m:${mean10 + 3}`,
      mistakeNote: `Proveri težinski prosek: [[${weightedSum} : ${N} = ${fmtTenths(mean10)}]].`
    },
    {
      label: fmtV(Math.max(1, mean10 - 3)),
      valueKey: `m:${Math.max(1, mean10 - 3)}`,
      mistakeNote: `Proveri težinski prosek: [[${weightedSum} : ${N} = ${fmtTenths(mean10)}]].`
    },
    {
      label: fmtV(mean10 + 5),
      valueKey: `m:${mean10 + 5}`,
      mistakeNote: `Proveri težinski prosek: [[${weightedSum} : ${N} = ${fmtTenths(mean10)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtV(mean10), valueKey: `m:${mean10}` },
    candidates
  );

  const prodTerms = ctx.vals.map((v, i) => `${v} · ${freqs[i]}`).join(' + ');

  return {
    id: nextTaskId(TOPIC_1, 'OP-S1-2'),
    topicId: TOPIC_1,
    archetype: 'OP-S1-2',
    kind: 'mc4',
    prompt: `Na osnovu tabele učestalosti izračunaj ${ctx.promptNoun}.`,
    hint: `Izračunaj ukupan broj podataka ([[N = ${N}]]) i ukupan zbir (pomnoži svaku vrednost sa njenom učestalošću), pa podeli.`,
    options,
    correctOptionId,
    answer: {
      numericValue: mean10 / 10,
      display: fmtTenths(mean10),
      unit: ''
    },
    steps: [
      `Ukupan broj podataka je [[N = ${freqs.join(' + ')} = ${N}]].`,
      `Ukupan zbir je [[S = ${prodTerms} = ${weightedSum}]].`,
      `Težinski prosek je [[x̄ = ${weightedSum} : ${N} = ${fmtTenths(mean10)}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: ctx.title,
      headers: [ctx.col1, ctx.col2],
      rows: ctx.vals.map((v, i) => [String(v), String(freqs[i])]),
      totalRow: ['Ukupno', String(N)]
    },
    meta: { vals: ctx.vals, freqs, N, weightedSum, mean10 }
  };
}

/**
 * OP-S1-3 (num, data-table): Težinski prosek cena / mase iz dve grupe različite veličine (tačan ceo broj, zamka (p1+p2)/2!).
 */
function genOPS1_3() {
  const CASES = [
    { k: 3, p1: 120, m: 2, p2: 170, avg: 140 }, // (360+340)/5 = 140
    { k: 4, p1: 150, m: 1, p2: 200, avg: 160 }, // 800/5 = 160
    { k: 3, p1: 200, m: 5, p2: 280, avg: 250 }, // (600+1400)/8 = 250
    { k: 6, p1: 90, m: 4, p2: 140, avg: 110 },  // (540+560)/10 = 110
    { k: 2, p1: 300, m: 3, p2: 200, avg: 240 }, // 1200/5 = 240
    { k: 7, p1: 100, m: 3, p2: 200, avg: 130 }, // 1300/10 = 130
    { k: 5, p1: 180, m: 3, p2: 260, avg: 210 }  // (900+780)/8 = 210
  ];
  const c = pick(CASES);
  const totalCount = c.k + c.m;
  const totalCost = c.k * c.p1 + c.m * c.p2;

  return {
    id: nextTaskId(TOPIC_1, 'OP-S1-3'),
    topicId: TOPIC_1,
    archetype: 'OP-S1-3',
    kind: 'num',
    prompt: `U knjižari su kupljene sveske u dve vrste pakovanja, kao što je prikazano u tabeli. Kolika je prosečna cena JEDNE kupljene sveske?`,
    hint: `Pažljivo! Ne sabiraš samo dve cene pa deliš sa 2 — izračunaj UKUPAN iznos svih [[${totalCount}]] svezaka, pa podeli sa [[${totalCount}]]!`,
    answer: {
      numericValue: c.avg,
      display: `${fmtInt(c.avg)}`,
      unit: 'dinara'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ukupan broj svezaka je [[${c.k} + ${c.m} = ${totalCount}]].`,
      `Ukupan iznos je [[${c.k} · ${c.p1} + ${c.m} · ${c.p2} = ${fmtInt(c.k * c.p1)} + ${fmtInt(c.m * c.p2)} = ${fmtInt(totalCost)} dinara]].`,
      `Prosečna cena jedne sveske je [[${fmtInt(totalCost)} : ${totalCount} = ${c.avg} dinara]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: 'Kupljene sveske',
      headers: ['Vrsta', 'Broj komada', 'Cena po komadu'],
      rows: [
        ['Mala sveska', String(c.k), `${c.p1} din.`],
        ['Velika sveska', String(c.m), `${c.p2} din.`]
      ]
    },
    meta: { k: c.k, p1: c.p1, m: c.m, p2: c.p2, totalCount, totalCost, avg: c.avg }
  };
}

/**
 * OP-S1-4 (mc4, data-table): Koliko učenika ima ocenu strogo veću od prosečne ocene odeljenja?
 */
function genOPS1_4() {
  // Ocene 1..5, N = 10 ili 20, prosek nikad nije ceo broj (npr. 3,4 -> iznad proseka su 4 i 5!)
  const CASES = [
    { freqs: [1, 2, 2, 3, 2], N: 10 }, // S=33, mean=3,3 -> iznad: 4 i 5 = 5 učenika
    { freqs: [0, 2, 3, 3, 2], N: 10 }, // S=35, mean=3,5 -> iznad: 4 i 5 = 5 učenika
    { freqs: [1, 1, 2, 3, 3], N: 10 }, // S=36, mean=3,6 -> iznad: 4 i 5 = 6 učenika
    { freqs: [0, 1, 1, 4, 4], N: 10 }, // S=41, mean=4,1 -> iznad: samo 5 = 4 učenika!
    { freqs: [2, 3, 3, 1, 1], N: 10 }, // S=26, mean=2,6 -> iznad: 3,4,5 = 5 učenika!
    { freqs: [1, 3, 4, 7, 5], N: 20 }, // S=72, mean=3,6 -> iznad: 4 i 5 = 12 učenika
    { freqs: [0, 1, 3, 8, 8], N: 20 }, // S=83, mean=4,15 -> iznad: samo 5 = 8 učenika!
    { freqs: [2, 5, 6, 4, 3], N: 20 }  // S=61, mean=3,05 -> iznad: 4 i 5 = 7 učenika
  ];
  const c = pick(CASES);
  const grades = [1, 2, 3, 4, 5];
  const weightedSum = grades.reduce((acc, g, i) => acc + g * c.freqs[i], 0);
  const mean100 = (weightedSum * 100) / c.N;
  const meanStr = fmtHundredths(mean100);
  const aboveCount = grades.reduce((acc, g, i) => (g * 100 > mean100 ? acc + c.freqs[i] : acc), 0);
  const belowCount = c.N - aboveCount;

  const fmtU = (v) => `[[${v}]] ${pluralSr(v, 'učenik', 'učenika', 'učenika')}`;
  const candidates = [
    {
      label: fmtU(belowCount),
      valueKey: `u:${belowCount}`,
      mistakeNote: `[[${belowCount}]] je broj učenika koji imaju ocenu MANJU od proseka [[${meanStr}]], a zadatak traži broj učenika sa ocenom VEĆOM od proseka!`
    },
    {
      label: fmtU(c.freqs[4]),
      valueKey: `u:${c.freqs[4]}`,
      mistakeNote: `Prosečna ocena je [[${meanStr}]] — prebroj SVE učenike čija je ocena strogo veća od [[${meanStr}]], ne samo petice!`
    },
    {
      label: fmtU(aboveCount + 2),
      valueKey: `u:${aboveCount + 2}`,
      mistakeNote: `Prosek je [[${weightedSum} : ${c.N} = ${meanStr}]], a ocenu veću od [[${meanStr}]] ima tačno [[${aboveCount}]] ${pluralSr(aboveCount, 'učenik', 'učenika', 'učenika')}.`
    },
    {
      label: fmtU(Math.max(1, aboveCount - 2)),
      valueKey: `u:${Math.max(1, aboveCount - 2)}`,
      mistakeNote: `Prosek je [[${weightedSum} : ${c.N} = ${meanStr}]], a ocenu veću od [[${meanStr}]] ima tačno [[${aboveCount}]] ${pluralSr(aboveCount, 'učenik', 'učenika', 'učenika')}.`
    },
    {
      label: fmtU(aboveCount + 3),
      valueKey: `u:${aboveCount + 3}`,
      mistakeNote: `Prosek je [[${weightedSum} : ${c.N} = ${meanStr}]], a ocenu veću od [[${meanStr}]] ima tačno [[${aboveCount}]] ${pluralSr(aboveCount, 'učenik', 'učenika', 'učenika')}.`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtU(aboveCount), valueKey: `u:${aboveCount}` },
    candidates
  );

  const aboveGrades = grades.filter((g) => g * 100 > mean100);
  const aboveExpr = aboveGrades.map((g) => c.freqs[g - 1]).join(' + ');

  return {
    id: nextTaskId(TOPIC_1, 'OP-S1-4'),
    topicId: TOPIC_1,
    archetype: 'OP-S1-4',
    kind: 'mc4',
    prompt: `U tabeli su prikazane zaključne ocene jednog odeljenja iz fizike. Koliko učenika ima ocenu VEĆU od prosečne ocene odeljenja?`,
    hint: `Prvo izračunaj prosečnu ocenu iz tabele ([[S : ${c.N}]]), a zatim saberi broj učenika koji imaju ocenu veću od tog proseka.`,
    options,
    correctOptionId,
    answer: {
      numericValue: aboveCount,
      display: `${aboveCount}`,
      unit: 'učenika'
    },
    steps: [
      `Ukupan broj učenika je [[N = ${c.N}]], a zbir svih ocena [[S = ${weightedSum}]].`,
      `Prosečna ocena odeljenja je [[${weightedSum} : ${c.N} = ${meanStr}]].`,
      `Ocene veće od [[${meanStr}]] su [[${aboveGrades.join(', ')}]], a broj učenika sa tim ocenama je [[${aboveExpr} = ${aboveCount}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: 'Zaključne ocene iz fizike',
      headers: ['Ocena', 'Broj učenika'],
      rows: grades.map((g, i) => [String(g), String(c.freqs[i])]),
      totalRow: ['Ukupno', String(c.N)]
    },
    meta: { freqs: c.freqs, N: c.N, weightedSum, mean100, aboveCount }
  };
}

/* ============================================================================
 * TEMA 2: Određivanje medijane i moda skupa podataka
 * ============================================================================ */

/**
 * OP-S2-1 (num, data-table compact-strip): Medijana NEPARNOG broja nesortiranih podataka (n = 7 ili 9).
 */
function genOPS2_1() {
  const SETS = [
    [14, 7, 19, 11, 8, 15, 12],        // sort: 7,8,11,12,14,15,19 -> med=12 (middle unsorted is 11 != 12!)
    [22, 15, 9, 28, 17, 12, 19],       // sort: 9,12,15,17,19,22,28 -> med=17 (unsorted middle=28)
    [5, 18, 9, 14, 6, 11, 16],         // sort: 5,6,9,11,14,16,18 -> med=11 (unsorted middle=14)
    [31, 24, 18, 35, 21, 27, 19],      // sort: 18,19,21,24,27,31,35 -> med=24 (unsorted middle=35)
    [12, 6, 15, 20, 9, 14, 8, 17, 10], // sort: 6,8,9,10,12,14,15,17,20 -> med=12 (unsorted middle=9)
    [25, 13, 19, 8, 22, 16, 11, 27, 14]// sort: 8,11,13,14,16,19,22,25,27 -> med=16 (unsorted middle=22)
  ];
  const raw = pick(SETS);
  const sorted = raw.slice().sort((a, b) => a - b);
  const midIdx = (sorted.length - 1) / 2;
  const median = sorted[midIdx];

  return {
    id: nextTaskId(TOPIC_2, 'OP-S2-1'),
    topicId: TOPIC_2,
    archetype: 'OP-S2-1',
    kind: 'num',
    prompt: `U tabeli je prikazan broj poena koje je ${raw.length} učenika osvojilo na testu. Odredi MEDIJANU ovog skupa podataka.`,
    hint: 'OBAVEZNO prvo poređaj sve brojeve od najmanjeg ka najvećem, pa tek onda pronađi središnji broj!',
    answer: {
      numericValue: median,
      display: `${median}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Poređamo podatke u rastući redosled: [[${sorted.join(', ')}]].`,
      `Pošto ima [[${sorted.length}]] podataka (neparan broj), medijana je [[${midIdx + 1}]]. broj po redu, odnosno [[${median}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'compact-strip',
      title: `Osvojeni poeni (${raw.length} učenika)`,
      headers: ['Učenik', 'Poeni'],
      rows: raw.map((val, i) => [String(i + 1), String(val)])
    },
    meta: { raw, sorted, median }
  };
}

/**
 * OP-S2-2 (num, data-table compact-strip): Medijana PARNOG broja nesortiranih podataka (n = 6 ili 8 -> ceo broj ili ,5).
 */
function genOPS2_2() {
  const SETS = [
    [18, 10, 15, 8, 21, 12],           // sort: 8,10,12,15,18,21 -> (12+15)/2 = 13,5
    [24, 14, 19, 11, 22, 17],          // sort: 11,14,17,19,22,24 -> (17+19)/2 = 18
    [9, 16, 6, 13, 20, 10],            // sort: 6,9,10,13,16,20 -> (10+13)/2 = 11,5
    [30, 18, 24, 12, 26, 20],          // sort: 12,18,20,24,26,30 -> (20+24)/2 = 22
    [15, 7, 12, 19, 8, 14, 11, 17],    // sort: 7,8,11,12,14,15,17,19 -> (12+14)/2 = 13
    [21, 12, 16, 9, 18, 13, 25, 10]    // sort: 9,10,12,13,16,18,21,25 -> (13+16)/2 = 14,5
  ];
  const raw = pick(SETS);
  const sorted = raw.slice().sort((a, b) => a - b);
  const m1 = sorted[sorted.length / 2 - 1];
  const m2 = sorted[sorted.length / 2];
  const med10 = ((m1 + m2) * 10) / 2;
  const medDisplay = fmtTenths(med10);

  return {
    id: nextTaskId(TOPIC_2, 'OP-S2-2'),
    topicId: TOPIC_2,
    archetype: 'OP-S2-2',
    kind: 'num',
    prompt: `Izmerene su dnevne temperature (u [[°C]]) tokom [[${raw.length}]] dana. Odredi MEDIJANU ovog skupa podataka.`,
    hint: `Poređaj brojeve od najmanjeg ka najvećem. Pošto ih ima paran broj ([[${raw.length}]]), medijana je aritmetička sredina DVA središnja broja!`,
    answer: {
      numericValue: med10 / 10,
      display: medDisplay,
      unit: '°C'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Poređamo podatke od najmanjeg ka najvećem: [[${sorted.join(', ')}]].`,
      `Dva središnja broja su [[${m1}]] i [[${m2}]].`,
      `Medijana je njihova aritmetička sredina: [[(${m1} + ${m2}) / 2 = ${medDisplay} °C]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'compact-strip',
      title: `Dnevne temperature (${raw.length} dana)`,
      headers: ['Dan', 'Temp. (°C)'],
      rows: raw.map((val, i) => [String(i + 1), String(val)])
    },
    meta: { raw, sorted, m1, m2, med10 }
  };
}

/**
 * OP-S2-3 (mc4, data-table): Mod (najčešća vrednost) iz tabele učestalosti (zamka: najveća frekvencija umesto same vrednosti!).
 */
function genOPS2_3() {
  const CASES = [
    {
      title: 'Brojevi obuće u jednoj grupi',
      col1: 'Broj obuće',
      col2: 'Broj učenika',
      vals: [37, 38, 39, 40, 41],
      freqs: [3, 6, 9, 5, 2],
      modeVal: 39,
      maxFreq: 9
    },
    {
      title: 'Ocene na kontrolnom zadatku',
      col1: 'Ocena',
      col2: 'Broj učenika',
      vals: [1, 2, 3, 4, 5],
      freqs: [1, 3, 5, 8, 4],
      modeVal: 4,
      maxFreq: 8
    },
    {
      title: 'Broj tačnih odgovora na kvizu',
      col1: 'Tačni odgovori',
      col2: 'Broj takmičara',
      vals: [6, 7, 8, 9, 10],
      freqs: [2, 4, 11, 5, 3],
      modeVal: 8,
      maxFreq: 11
    },
    {
      title: 'Starost polaznika sekcije',
      col1: 'Godine',
      col2: 'Broj polaznika',
      vals: [11, 12, 13, 14, 15],
      freqs: [2, 5, 9, 6, 3],
      modeVal: 13,
      maxFreq: 9
    }
  ];
  const c = pick(CASES);
  const maxVal = c.vals[c.vals.length - 1];
  const minVal = c.vals[0];
  const secondBestIdx = c.freqs
    .map((f, idx) => ({ f, idx }))
    .filter((x) => c.vals[x.idx] !== c.modeVal)
    .sort((a, b) => b.f - a.f)[0].idx;
  const secondBestVal = c.vals[secondBestIdx];

  const candidates = [
    {
      label: `[[${c.maxFreq}]]`,
      valueKey: `v:${c.maxFreq}`,
      mistakeNote: `Pažljivo! [[${c.maxFreq}]] je najveća UČESTALOST (broj ponavljanja), a MOD je sama vrednost podatka koja se najčešće javlja — to je [[${c.modeVal}]]!`
    },
    {
      label: `[[${maxVal}]]`,
      valueKey: `v:${maxVal}`,
      mistakeNote: `[[${maxVal}]] je najveća vrednost u tabeli, ali mod nije najveća vrednost već NAJČEŠĆA vrednost ([[${c.modeVal}]])!`
    },
    {
      label: `[[${secondBestVal}]]`,
      valueKey: `v:${secondBestVal}`,
      mistakeNote: `Vrednost [[${secondBestVal}]] javlja se [[${c.freqs[secondBestIdx]}]] puta, dok se [[${c.modeVal}]] javlja najviše — [[${c.maxFreq}]] puta!`
    },
    {
      label: `[[${minVal}]]`,
      valueKey: `v:${minVal}`,
      mistakeNote: `Mod je vrednost sa najvećom učestalošću u tabeli: [[${c.modeVal}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${c.modeVal}]]`, valueKey: `v:${c.modeVal}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'OP-S2-3'),
    topicId: TOPIC_2,
    archetype: 'OP-S2-3',
    kind: 'mc4',
    prompt: `U tabeli učestalosti prikazani su prikupljeni podaci. Odredi MOD ovog skupa podataka.`,
    hint: 'Mod je VREDNOST podatka iz prve kolone koja ima najveću učestalost — nemoj pomešati samu vrednost sa brojem njenih ponavljanja!',
    options,
    correctOptionId,
    answer: {
      numericValue: c.modeVal,
      display: `${c.modeVal}`,
      unit: ''
    },
    steps: [
      `Najveća učestalost u drugoj koloni iznosi [[${c.maxFreq}]].`,
      `Ta učestalost odgovara vrednosti [[${c.modeVal}]], pa je mod skupa podataka [[${c.modeVal}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: c.title,
      headers: [c.col1, c.col2],
      rows: c.vals.map((v, i) => [String(v), String(c.freqs[i])])
    },
    meta: { vals: c.vals, freqs: c.freqs, modeVal: c.modeVal, maxFreq: c.maxFreq }
  };
}

/**
 * OP-S2-4 (mc4, data-table): Medijana iz tabele učestalosti (neparan ukupan broj učenika N = 15 ili 21).
 */
function genOPS2_4() {
  // Ocene 1..5, neparan N = 15 ili 21 -> pozicija (N+1)/2 (8. ili 11. po redu)
  const CASES = [
    { freqs: [1, 2, 3, 5, 4], N: 15, med: 4 }, // kumulativno: 1,3,6,11,15 -> 8. je 4
    { freqs: [2, 3, 4, 3, 3], N: 15, med: 3 }, // kumulativno: 2,5,9,12,15 -> 8. je 3
    { freqs: [1, 1, 2, 3, 8], N: 15, med: 5 }, // kumulativno: 1,2,4,7,15 -> 8. je 5
    { freqs: [2, 6, 3, 2, 2], N: 15, med: 2 }, // kumulativno: 2,8,11,13,15 -> 8. je 2
    { freqs: [1, 3, 5, 7, 5], N: 21, med: 4 }, // kumulativno: 1,4,9,16,21 -> 11. je 4
    { freqs: [2, 4, 6, 5, 4], N: 21, med: 3 }, // kumulativno: 2,6,12,17,21 -> 11. je 3
    { freqs: [1, 2, 3, 4, 11], N: 21, med: 5 } // kumulativno: 1,3,6,10,21 -> 11. je 5
  ];
  const c = pick(CASES);
  const pos = (c.N + 1) / 2;
  const grades = [1, 2, 3, 4, 5];

  const wrongPool = [3, 4, 2, 5, 1].filter((g) => g !== c.med);
  const candidates = wrongPool.map((g) => ({
    label: `[[${g}]]`,
    valueKey: `g:${g}`,
    mistakeNote:
      g === 3
        ? `Ocena [[3]] jeste u sredini liste [[1, 2, 3, 4, 5]], ali moraš uzeti u obzir koliko učenika ima svaku ocenu i naći [[${pos}]]. ocenu po redu!`
        : `Od ukupno [[${c.N}]] učenika medijana je [[${pos}]]. ocena u uređenom nizu, a to je [[${c.med}]].`
  }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${c.med}]]`, valueKey: `g:${c.med}` },
    candidates
  );

  // Kumulativni zbirovi za korake
  const cum = [];
  let run = 0;
  for (let i = 0; i < 5; i += 1) {
    run += c.freqs[i];
    cum.push(run);
  }

  return {
    id: nextTaskId(TOPIC_2, 'OP-S2-4'),
    topicId: TOPIC_2,
    archetype: 'OP-S2-4',
    kind: 'mc4',
    prompt: `U tabeli su prikazane ocene [[${c.N}]] učenika iz biologije. Koja ocena je MEDIJANA ovog skupa podataka?`,
    hint: `Zamisli sve [[${c.N}]] ocena poređane od najmanje ka najvećoj: medijana je [[(${c.N} + 1) / 2 = ${pos}]]. ocena po redu! Sabiraj redom brojeve učenika.`,
    options,
    correctOptionId,
    answer: {
      numericValue: c.med,
      display: `${c.med}`,
      unit: ''
    },
    steps: [
      `Ukupan broj učenika je [[${c.N}]], pa je medijana [[(${c.N} + 1) / 2 = ${pos}]]. ocena u rastućem nizu.`,
      `Sabiranjem učestalosti od ocene 1 dobijamo zbirove: [[${cum.join(', ')}]].`,
      `Pošto [[${pos}]]. mesto upada u grupu ocene [[${c.med}]], medijana je [[${c.med}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: `Ocene iz biologije (${c.N} učenika)`,
      headers: ['Ocena', 'Broj učenika'],
      rows: grades.map((g, i) => [String(g), String(c.freqs[i])]),
      totalRow: ['Ukupno', String(c.N)]
    },
    meta: { freqs: c.freqs, N: c.N, pos, med: c.med }
  };
}

/* ============================================================================
 * TEMA 3: Povezivanje kružnog dijagrama sa procentima i uglovima kružnih isečaka
 * ============================================================================ */

/**
 * OP-S3-1 (num, data-pie): Iz procenta p% na kružnom dijagramu izračunaj centralni ugao isečka (3,6° · p, uvek ceo broj stepeni!).
 */
function genOPS3_1() {
  // 4 procenta deljiva sa 5, suma = 100%, sva 4 različita
  const DISTRIBUTIONS = [
    [35, 30, 20, 15],
    [40, 25, 20, 15],
    [45, 25, 20, 10],
    [35, 25, 25, 15],
    [40, 30, 20, 10],
    [50, 20, 20, 10],
    [35, 30, 25, 10]
  ];
  const pcts = pick(DISTRIBUTIONS);
  const labels = ['Fudbal', 'Košarka', 'Odbojka', 'Plivanje'];
  const targetIdx = pick([0, 1, 2, 3]);
  const pct = pcts[targetIdx];
  const deg = (pct * 360) / 100; // uvek ceo broj jer je pct deljiv sa 5!

  return {
    id: nextTaskId(TOPIC_3, 'OP-S3-1'),
    topicId: TOPIC_3,
    archetype: 'OP-S3-1',
    kind: 'num',
    prompt: `Kružni dijagram prikazuje omiljene sportove učenika jedne škole. Koliki centralni ugao (u stepenima) odgovara kružnom isečku za sport „${labels[targetIdx]}” ([[${pct}%]])?`,
    hint: 'Ceo krug ima [[360°]] i odgovara [[100%]]. Pomnoži procenat sa [[3,6°]] (ili izračunaj [[(p / 100) · 360°]]).',
    answer: {
      numericValue: deg,
      display: `${deg}`,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      'Ceo krug ([[100%]]) ima centralni ugao od [[360°]], pa [[1%]] odgovara uglu od [[3,6°]].',
      `Za [[${pct}%]] centralni ugao iznosi [[α = (${pct} · 360°) / 100 = ${deg}°]].`
    ],
    visual: {
      type: 'data-pie',
      title: 'Omiljeni sportovi učenika',
      slices: labels.map((lbl, idx) => ({
        label: lbl,
        percent: pcts[idx],
        colorIndex: idx
      })),
      highlightIndices: [targetIdx]
    },
    meta: { pcts, targetIdx, pct, deg }
  };
}

/**
 * OP-S3-2 (num, data-pie): Iz centralnog ugla isečka α° na kružnom dijagramu izračunaj procenat p%.
 */
function genOPS3_2() {
  const DISTRIBUTIONS = [
    [35, 30, 20, 15],
    [40, 25, 20, 15],
    [45, 25, 20, 10],
    [40, 30, 20, 10],
    [35, 30, 25, 10],
    [50, 25, 15, 10]
  ];
  const pcts = pick(DISTRIBUTIONS);
  const labels = ['Pešice', 'Autobus', 'Bicikl', 'Automobil'];
  const targetIdx = pick([0, 1, 2, 3]);
  const pct = pcts[targetIdx];
  const deg = (pct * 360) / 100;

  return {
    id: nextTaskId(TOPIC_3, 'OP-S3-2'),
    topicId: TOPIC_3,
    archetype: 'OP-S3-2',
    kind: 'num',
    prompt: `Na kružnom dijagramu prikazan je način dolaska učenika u školu pomoću centralnih uglova isečaka. Koliko procenata učenika dolazi u školu kategorijom „${labels[targetIdx]}” (centralni ugao [[${deg}°]])?`,
    hint: 'Podeli ugao isečka sa [[360°]] i pomnoži sa [[100%]] (odnosno podeli ugao sa [[3,6]]).',
    answer: {
      numericValue: pct,
      display: `${pct}`,
      unit: '%'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Deo kruga koji zauzima ugao [[${deg}°]] je [[${deg}° / 360°]].`,
      `Pretvaramo u procente: [[p = (${deg} · 100) / 360 = ${pct}%]].`
    ],
    visual: {
      type: 'data-pie',
      title: 'Dolazak učenika u školu (uglovi isečaka)',
      slices: labels.map((lbl, idx) => ({
        label: lbl,
        percent: pcts[idx],
        displayLabel: `${(pcts[idx] * 360) / 100}°`,
        colorIndex: idx
      })),
      highlightIndices: [targetIdx]
    },
    meta: { pcts, targetIdx, pct, deg }
  };
}

/**
 * OP-S3-3 (mc4, data-pie): Skriveni procenat (?%) na kružnom dijagramu + ukupan broj ispitanika N -> broj učenika u toj kategoriji!
 */
function genOPS3_3() {
  const DISTRIBUTIONS = [
    [35, 30, 20, 15],
    [40, 25, 20, 15],
    [45, 25, 20, 10],
    [40, 30, 20, 10],
    [35, 30, 25, 10]
  ];
  const pcts = pick(DISTRIBUTIONS);
  const N = pick([40, 60, 80, 120, 200, 240]);
  const labels = ['Roman', 'Strip', 'Nauka', 'Istorija'];
  const targetIdx = pick([0, 1, 2, 3]);
  const pct = pcts[targetIdx];
  const count = (N * pct) / 100;
  const knownSum = 100 - pct;

  const fmtU = (v) => `[[${v}]] ${pluralSr(v, 'učenik', 'učenika', 'učenika')}`;
  const candidates = [
    {
      label: fmtU(pct),
      valueKey: `u:${pct}`,
      mistakeNote: `[[${pct}%]] je PROCENAT, a ne broj učenika! Od ukupno [[${N}]] učenika, [[${pct}%]] iznosi [[(${pct} · ${N}) / 100 = ${count}]].`
    },
    {
      label: fmtU(N - count),
      valueKey: `u:${N - count}`,
      mistakeNote: `[[${N - count}]] je broj učenika u OSTALE tri kategorije zajedno ([[${knownSum}%]]), a ne u kategoriji „${labels[targetIdx]}”!`
    },
    {
      label: fmtU(count + N / 10),
      valueKey: `u:${count + N / 10}`,
      mistakeNote: `Prvo nađi nedostajući procenat: [[100% − ${knownSum}% = ${pct}%]], pa [[${pct}%]] od [[${N}]] iznosi [[${count}]].`
    },
    {
      label: fmtU(Math.max(2, count - N / 20)),
      valueKey: `u:${Math.max(2, count - N / 20)}`,
      mistakeNote: `[[${pct}%]] od [[${N}]] je [[(${pct} · ${N}) / 100 = ${count}]].`
    },
    {
      label: fmtU(count + 6),
      valueKey: `u:${count + 6}`,
      mistakeNote: `[[${pct}%]] od [[${N}]] je [[(${pct} · ${N}) / 100 = ${count}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtU(count), valueKey: `u:${count}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'OP-S3-3'),
    topicId: TOPIC_3,
    archetype: 'OP-S3-3',
    kind: 'mc4',
    prompt: `U anketi o omiljenom žanru knjiga učestvovalo je ukupno [[${N}]] učenika. Procenat za kategoriju „${labels[targetIdx]}” nije upisan na dijagramu. Koliko učenika je izabralo kategoriju „${labels[targetIdx]}”?`,
    hint: `Zbir svih procenata u kružnom dijagramu je [[100%]]. Prvo odredi nedostajući procenat, pa izračunaj taj procenat od [[${N}]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: count,
      display: `${count}`,
      unit: 'učenika'
    },
    steps: [
      `Zbir poznatih procenata je [[${knownSum}%]], pa je za „${labels[targetIdx]}” ostalo [[100% − ${knownSum}% = ${pct}%]].`,
      `Broj učenika je [[${pct}%]] od [[${N}]]: [[(${pct} · ${N}) / 100 = ${count}]].`
    ],
    visual: {
      type: 'data-pie',
      title: `Omiljeni žanr knjiga ([[N = ${N}]])`,
      slices: labels.map((lbl, idx) => ({
        label: lbl,
        percent: pcts[idx],
        hiddenPercent: idx === targetIdx,
        colorIndex: idx
      })),
      highlightIndices: [targetIdx]
    },
    meta: { pcts, N, targetIdx, pct, count }
  };
}

/**
 * OP-S3-4 (mc4, data-pie): Za koliko je više učenika u kategoriji A nego u kategoriji B pri ukupnom broju N (ili ugao preostalog isečka).
 */
function genOPS3_4() {
  const DISTRIBUTIONS = [
    [40, 25, 20, 15],
    [45, 25, 20, 10],
    [35, 30, 20, 15],
    [40, 30, 20, 10],
    [50, 25, 15, 10]
  ];
  const pcts = pick(DISTRIBUTIONS);
  const N = pick([60, 80, 100, 120, 200]);
  const labels = ['Muzika', 'Likovno', 'Programiranje', 'Drama'];
  // Poredimo indeks 0 (najveći) i indeks 2 ili 3 (manji)
  const hiIdx = 0;
  const loIdx = pick([1, 2, 3]);
  const diffPct = pcts[hiIdx] - pcts[loIdx];
  const diffCount = (N * diffPct) / 100;
  const hiCount = (N * pcts[hiIdx]) / 100;
  const loCount = (N * pcts[loIdx]) / 100;

  const fmtU = (v) => `[[${v}]] ${pluralSr(v, 'učenik', 'učenika', 'učenika')}`;
  const candidates = [
    {
      label: fmtU(diffPct),
      valueKey: `u:${diffPct}`,
      mistakeNote: `[[${diffPct}%]] je razlika u PROCENTIMA, a zadatak traži razliku u BROJU učenika od ukupno [[${N}]]!`
    },
    {
      label: fmtU(hiCount),
      valueKey: `u:${hiCount}`,
      mistakeNote: `[[${hiCount}]] je ukupan broj učenika u sekciji „${labels[hiIdx]}” — oduzmi broj učenika iz sekcije „${labels[loIdx]}” ([[${loCount}]])!`
    },
    {
      label: fmtU(hiCount + loCount),
      valueKey: `u:${hiCount + loCount}`,
      mistakeNote: 'Traži se RAZLIKA („za koliko više”), a ne zbir dve sekcije!'
    },
    {
      label: fmtU(loCount),
      valueKey: `u:${loCount}`,
      mistakeNote: `[[${loCount}]] je broj učenika u sekciji „${labels[loIdx]}”, dok je razlika [[${hiCount} − ${loCount} = ${diffCount}]].`
    },
    {
      label: fmtU(diffCount + 5),
      valueKey: `u:${diffCount + 5}`,
      mistakeNote: `Razlika je [[${diffPct}%]] od [[${N}]], odnosno [[${diffCount}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtU(diffCount), valueKey: `u:${diffCount}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'OP-S3-4'),
    topicId: TOPIC_3,
    archetype: 'OP-S3-4',
    kind: 'mc4',
    prompt: `U anketi o školskim sekcijama učestvovalo je [[${N}]] učenika. Za koliko je više učenika izabralo sekciju „${labels[hiIdx]}” nego sekciju „${labels[loIdx]}”?`,
    hint: `Najbrže je da prvo oduzmeš procente ([[${pcts[hiIdx]}% − ${pcts[loIdx]}% = ${diffPct}%]]), a zatim izračunaš [[${diffPct}%]] od [[${N}]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: diffCount,
      display: `${diffCount}`,
      unit: 'učenika'
    },
    steps: [
      `Razlika procenata je [[${pcts[hiIdx]}% − ${pcts[loIdx]}% = ${diffPct}%]].`,
      `Broj učenika je [[(${diffPct} · ${N}) / 100 = ${diffCount}]] (provera: [[${hiCount} − ${loCount} = ${diffCount}]]).`
    ],
    visual: {
      type: 'data-pie',
      title: `Izbor školskih sekcija ([[N = ${N}]])`,
      slices: labels.map((lbl, idx) => ({
        label: lbl,
        percent: pcts[idx],
        colorIndex: idx
      })),
      highlightIndices: [hiIdx, loIdx]
    },
    meta: { pcts, N, hiIdx, loIdx, diffPct, diffCount }
  };
}

/* ============================================================================
 * TEMA 4: Uporedni stubičasti i višestruki linijski dijagrami
 * ============================================================================ */

/**
 * OP-S4-1 (num, data-grouped-bar): Čitanje uporednog stubičastog dijagrama — ukupan zbir jedne serije ili razlika zbirova dve serije.
 */
function genOPS4_1() {
  const CASES = [
    {
      title: 'Broj pročitanih knjiga po tromesečjima',
      yLabel: 'Broj knjiga',
      yMax: 40,
      yStep: 10,
      categories: ['I trom.', 'II trom.', 'III trom.', 'IV trom.'],
      seriesNames: ['VIII-1', 'VIII-2'],
      s1: [20, 35, 25, 30], // sum = 110
      s2: [15, 25, 30, 20]  // sum = 90
    },
    {
      title: 'Broj osvojenih medalja po sezonama',
      yLabel: 'Medalje',
      yMax: 30,
      yStep: 5,
      categories: ['Jesen', 'Zima', 'Proleće', 'Leto'],
      seriesNames: ['Devojčice', 'Dečaci'],
      s1: [15, 20, 25, 10], // sum = 70
      s2: [10, 15, 20, 15]  // sum = 60
    },
    {
      title: 'Učesnici školskih radionica',
      yLabel: 'Učenici',
      yMax: 40,
      yStep: 10,
      categories: ['Mat.', 'Fiz.', 'Hem.', 'Inf.'],
      seriesNames: ['VII razred', 'VIII razred'],
      s1: [25, 15, 20, 30], // sum = 90
      s2: [30, 20, 15, 35]  // sum = 100
    }
  ];
  const c = pick(CASES);
  const sum1 = c.s1.reduce((a, b) => a + b, 0);
  const sum2 = c.s2.reduce((a, b) => a + b, 0);
  const askDiffTotals = pick([true, false]);
  const diffTotals = Math.abs(sum1 - sum2);
  const targetSeries = sum1 >= sum2 ? 0 : 1;
  const s1Display = c.seriesNames[0].includes('-') ? `[[${c.seriesNames[0]}]]` : c.seriesNames[0];
  const s2Display = c.seriesNames[1].includes('-') ? `[[${c.seriesNames[1]}]]` : c.seriesNames[1];

  return {
    id: nextTaskId(TOPIC_4, 'OP-S4-1'),
    topicId: TOPIC_4,
    archetype: 'OP-S4-1',
    kind: 'num',
    prompt: askDiffTotals
      ? `Na uporednom stubičastom dijagramu prikazani su podaci za ${s1Display} i ${s2Display}. Za koliko je UKUPAN zbir svih vrednosti serije „${targetSeries === 0 ? s1Display : s2Display}” veći od ukupnog zbira serije „${targetSeries === 0 ? s2Display : s1Display}”?`
      : `Na uporednom stubičastom dijagramu pročitaj sve vrednosti za seriju „${s1Display}” i izračunaj njihov ukupan zbir.`,
    hint: askDiffTotals
      ? 'Pažljivo očitaj visine svih 4 stubaca za prvu seriju i saberi ih, isto uradi za drugu seriju, pa oduzmi ta dva zbira!'
      : 'Prati boju i šrafuru iz legende za traženu seriju, očitaj sva 4 stupca pomoću y-ose i saberi ih.',
    answer: {
      numericValue: askDiffTotals ? diffTotals : sum1,
      display: `${askDiffTotals ? diffTotals : sum1}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: askDiffTotals
      ? [
          `Zbir serije ${s1Display}: [[${c.s1.join(' + ')} = ${sum1}]].`,
          `Zbir serije ${s2Display}: [[${c.s2.join(' + ')} = ${sum2}]].`,
          `Razlika ukupnih zbirova je [[${Math.max(sum1, sum2)} − ${Math.min(sum1, sum2)} = ${diffTotals}]].`
        ]
      : [
          `Očitamo vrednosti za ${s1Display} po kategorijama: [[${c.s1.join(', ')}]].`,
          `Ukupan zbir je [[${c.s1.join(' + ')} = ${sum1}]].`
        ],
    visual: {
      type: 'data-grouped-bar',
      title: c.title,
      yLabel: c.yLabel,
      yMax: c.yMax,
      yStep: c.yStep,
      categories: c.categories,
      series: [
        { name: c.seriesNames[0], values: c.s1, colorIndex: 0 },
        { name: c.seriesNames[1], values: c.s2, colorIndex: 1 }
      ]
    },
    meta: { askDiffTotals, s1: c.s1, s2: c.s2, sum1, sum2, diffTotals }
  };
}

/**
 * OP-S4-2 (mc4, data-grouped-bar): U kojoj kategoriji je NAJVEĆA razlika između dve serije na uporednom stubičastom dijagramu (strogo jedinstven max!).
 */
function genOPS4_2() {
  const CASES = [
    {
      title: 'Prodaja ulaznica (subota vs nedelja)',
      yLabel: 'Ulaznice',
      yMax: 50,
      yStep: 10,
      categories: ['Bioskop', 'Pozorište', 'Muzej', 'Koncert'],
      seriesNames: ['Subota', 'Nedelja'],
      s1: [35, 20, 45, 30],
      s2: [30, 25, 20, 40] // razlike: 5, 5, 25 (Muzej!), 10 -> strogo jedinstven max=25!
    },
    {
      title: 'Broj bodova timova po rundama',
      yLabel: 'Bodovi',
      yMax: 40,
      yStep: 10,
      categories: ['1. runda', '2. runda', '3. runda', '4. runda'],
      seriesNames: ['Tim Alfa', 'Tim Beta'],
      s1: [25, 35, 20, 30],
      s2: [20, 15, 30, 25] // razlike: 5, 20 (2. runda!), 10, 5
    },
    {
      title: 'Izdate knjige u biblioteci',
      yLabel: 'Knjige',
      yMax: 50,
      yStep: 10,
      categories: ['Sept.', 'Okt.', 'Nov.', 'Dec.'],
      seriesNames: ['Niži razredi', 'Viši razredi'],
      s1: [30, 25, 40, 20],
      s2: [25, 35, 35, 45] // razlike: 5, 10, 5, 25 (Dec.!)
    }
  ];
  const c = pick(CASES);
  const diffs = c.s1.map((v, i) => Math.abs(v - c.s2[i]));
  const maxDiff = Math.max(...diffs);
  const maxIdx = diffs.indexOf(maxDiff);

  const candidates = c.categories
    .map((cat, idx) => ({ cat, idx, diff: diffs[idx] }))
    .filter((x) => x.idx !== maxIdx)
    .map((x) => ({
      label: x.cat,
      valueKey: `cat:${x.idx}`,
      mistakeNote: `U kategoriji „${x.cat}” razlika iznosi [[|${c.s1[x.idx]} − ${c.s2[x.idx]}| = ${x.diff}]], dok je u „${c.categories[maxIdx]}” najveća — čak [[${maxDiff}]]!`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: c.categories[maxIdx], valueKey: `cat:${maxIdx}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'OP-S4-2'),
    topicId: TOPIC_4,
    archetype: 'OP-S4-2',
    kind: 'mc4',
    prompt: `Pogledaj uporedni stubičasti dijagram. U kojoj kategoriji je RAZLIKA između serije „${c.seriesNames[0]}” i serije „${c.seriesNames[1]}” NAJVEĆA?`,
    hint: 'U svakoj kategoriji izračunaj razliku visina dva susedna stupca (veći minus manji), pa uporedi te 4 razlike.',
    options,
    correctOptionId,
    answer: {
      numericValue: maxIdx,
      display: c.categories[maxIdx],
      unit: ''
    },
    steps: [
      `Razlike po kategorijama su: ${c.categories.map((cat, i) => `${cat} ([[${diffs[i]}]])`).join(', ')}.`,
      `Najveća razlika je [[${maxDiff}]] u kategoriji „${c.categories[maxIdx]}”.`
    ],
    visual: {
      type: 'data-grouped-bar',
      title: c.title,
      yLabel: c.yLabel,
      yMax: c.yMax,
      yStep: c.yStep,
      categories: c.categories,
      highlightCategoryIndex: maxIdx,
      series: [
        { name: c.seriesNames[0], values: c.s1, colorIndex: 0 },
        { name: c.seriesNames[1], values: c.s2, colorIndex: 1 }
      ]
    },
    meta: { categories: c.categories, diffs, maxDiff, maxIdx }
  };
}

/**
 * OP-S4-3 (mc4, data-multi-line): Višestruki linijski dijagram (2 serije kroz 5 dana/meseci) — presek (jednake vrednosti) ili najveća razlika.
 */
function genOPS4_3() {
  const CASES = [
    {
      title: 'Dnevne temperature u dva grada (°C)',
      yLabel: '°C',
      yMin: 0,
      yMax: 30,
      yStep: 5,
      xLabels: ['Pon', 'Uto', 'Sre', 'Čet', 'Pet'],
      seriesNames: ['Beograd', 'Zlatibor'],
      s1: [20, 25, 15, 20, 25],
      s2: [10, 15, 15, 10, 15],
      equalIdx: 2 // Sreda: obe 15°C (strogo jedinstven presek!)
    },
    {
      title: 'Broj posetilaca u dve čitaonice',
      yLabel: 'Posetioci',
      yMin: 0,
      yMax: 50,
      yStep: 10,
      xLabels: ['Pon', 'Uto', 'Sre', 'Čet', 'Pet'],
      seriesNames: ['Čitaonica A', 'Čitaonica B'],
      s1: [20, 30, 40, 30, 20],
      s2: [40, 30, 20, 40, 35],
      equalIdx: 1 // Utorak: obe 30
    },
    {
      title: 'Ušteda po mesecima (u stotinama dinara)',
      yLabel: '×100 din.',
      yMin: 0,
      yMax: 40,
      yStep: 10,
      xLabels: ['Jan', 'Feb', 'Mar', 'Apr', 'Maj'],
      seriesNames: ['Marko', 'Ana'],
      s1: [15, 20, 25, 30, 35],
      s2: [30, 25, 20, 30, 20],
      equalIdx: 3 // April: oboje 30
    }
  ];
  const c = pick(CASES);
  const eqIdx = c.equalIdx;
  const eqVal = c.s1[eqIdx];

  const wrongIndices = [0, 1, 2, 3, 4].filter((i) => i !== eqIdx);
  const chosenWrongs = shuffleCopy(wrongIndices).slice(0, 3);
  const candidates = chosenWrongs.map((idx) => ({
    label: c.xLabels[idx],
    valueKey: `x:${idx}`,
    mistakeNote: `Za „${c.xLabels[idx]}” vrednosti su različite: ${c.seriesNames[0]} ima [[${c.s1[idx]}]], a ${c.seriesNames[1]} ima [[${c.s2[idx]}]]. Dve linije se poklapaju u „${c.xLabels[eqIdx]}” (obe [[${eqVal}]])!`
  }));

  const { options, correctOptionId } = buildMc4Options(
    { label: c.xLabels[eqIdx], valueKey: `x:${eqIdx}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'OP-S4-3'),
    topicId: TOPIC_4,
    archetype: 'OP-S4-3',
    kind: 'mc4',
    prompt: `Na višestrukom linijskom dijagramu prikazane su vrednosti za „${c.seriesNames[0]}” i „${c.seriesNames[1]}”. Kada su njihove vrednosti bile JEDNAKE?`,
    hint: 'Potraži tačku na dijagramu u kojoj se obe linije poklapaju na istoj visini (kružna i kvadratna oznaka na istom mestu).',
    options,
    correctOptionId,
    answer: {
      numericValue: eqIdx,
      display: c.xLabels[eqIdx],
      unit: ''
    },
    steps: [
      `Upoređujemo vrednosti obe serije na svakom podeoku x-ose.`,
      `Jedino u „${c.xLabels[eqIdx]}” obe serije imaju istu vrednost — [[${eqVal}]].`
    ],
    visual: {
      type: 'data-multi-line',
      title: c.title,
      yLabel: c.yLabel,
      yMin: c.yMin,
      yMax: c.yMax,
      yStep: c.yStep,
      xLabels: c.xLabels,
      highlightIndex: eqIdx,
      series: [
        { name: c.seriesNames[0], values: c.s1, colorIndex: 0 },
        { name: c.seriesNames[1], values: c.s2, colorIndex: 1 }
      ]
    },
    meta: { xLabels: c.xLabels, s1: c.s1, s2: c.s2, eqIdx, eqVal }
  };
}

/* ============================================================================
 * TEMA 5: Određivanje nedostajućeg podatka kada je poznata aritmetička sredina
 * ============================================================================ */

/**
 * OP-S5-1 (num, data-table): Poznate su n−1 vrednosti i aritmetička sredina svih n vrednosti -> nađi nedostajuću vrednost x.
 */
function genOPS5_1() {
  const CASES = [
    { known: [12, 15, 18, 11], mean: 15, missing: 19 }, // 5*15 - 56 = 19
    { known: [8, 14, 10, 12], mean: 12, missing: 16 },  // 5*12 - 44 = 16
    { known: [4, 5, 3, 4], mean: 4, missing: 4 },       // 5*4 - 16 = 4
    { known: [3, 4, 4, 5], mean: 4, missing: 4 },       // 5*4 - 16 = 4 -> skip dupe feel, use varied:
    { known: [16, 20, 14], mean: 18, missing: 22 },     // 4*18 - 50 = 22
    { known: [21, 17, 25, 19], mean: 20, missing: 18 }, // 5*20 - 82 = 18
    { known: [9, 13, 15, 11, 12], mean: 13, missing: 18 }, // 6*13 - 60 = 18
    { known: [14, 18, 12, 20, 16], mean: 17, missing: 22 } // 6*17 - 80 = 22
  ];
  const c = pick(CASES);
  const n = c.known.length + 1;
  const knownSum = c.known.reduce((a, b) => a + b, 0);
  const targetSum = n * c.mean;

  return {
    id: nextTaskId(TOPIC_5, 'OP-S5-1'),
    topicId: TOPIC_5,
    archetype: 'OP-S5-1',
    kind: 'num',
    prompt: `Aritmetička sredina [[${n}]] brojeva prikazanih u tabeli iznosi [[${c.mean}]]. Odredi vrednost nedostajućeg broja [[x]].`,
    hint: `Prvo izračunaj koliki mora biti UKUPAN ZBIR svih [[${n}]] brojeva: [[S = ${n} · ${c.mean}]], pa oduzmi zbir poznatih brojeva!`,
    answer: {
      numericValue: c.missing,
      display: `${c.missing}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ukupan zbir svih [[${n}]] brojeva mora biti [[S = ${n} · ${c.mean} = ${targetSum}]].`,
      `Zbir poznatih [[${c.known.length}]] brojeva je [[${c.known.join(' + ')} = ${knownSum}]].`,
      `Nedostajući broj je [[x = ${targetSum} − ${knownSum} = ${c.missing}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'compact-strip',
      title: `Skup od ${n} brojeva (prosek = ${c.mean})`,
      headers: ['Podatak', 'Vrednost'],
      rows: [
        ...c.known.map((v, i) => [String(i + 1), String(v)]),
        [String(n), '?']
      ],
      missingCell: { row: n - 1, col: 1, solution: String(c.missing) }
    },
    meta: { known: c.known, n, mean: c.mean, knownSum, targetSum, missing: c.missing }
  };
}

/**
 * OP-S5-2 (mc4, data-table): Prosek prvih n testova je m₁; posle (n+1)-og testa prosek je m₂ -> koliko je poena osvojeno na poslednjem testu?
 */
function genOPS5_2() {
  const CASES = [
    { n: 4, m1: 15, m2: 16 }, // 5*16 - 4*15 = 80 - 60 = 20
    { n: 5, m1: 14, m2: 15 }, // 6*15 - 5*14 = 90 - 70 = 20
    { n: 3, m1: 12, m2: 14 }, // 4*14 - 3*12 = 56 - 36 = 20
    { n: 4, m1: 18, m2: 17 }, // 5*17 - 4*18 = 85 - 72 = 13
    { n: 5, m1: 16, m2: 17 }, // 6*17 - 5*16 = 102 - 80 = 22
    { n: 3, m1: 15, m2: 16 }, // 4*16 - 3*15 = 64 - 45 = 19
    { n: 6, m1: 12, m2: 13 }  // 7*13 - 6*12 = 91 - 72 = 19
  ];
  const c = pick(CASES);
  const sumBefore = c.n * c.m1;
  const sumAfter = (c.n + 1) * c.m2;
  const lastScore = sumAfter - sumBefore;

  const fmtP = (v) => `[[${v}]] ${pluralSr(v, 'poen', 'poena', 'poena')}`;
  const candidates = [
    {
      label: fmtP(c.m2),
      valueKey: `p:${c.m2}`,
      mistakeNote: `[[${c.m2}]] je novi PROSEK svih [[${c.n + 1}]] testova — da bi prosek sa [[${c.m1}]] prešao na [[${c.m2}]], poslednji rezultat mora biti [[${lastScore}]]!`
    },
    {
      label: fmtP(c.m1 + (c.m2 - c.m1) * 2),
      valueKey: `p:${c.m1 + (c.m2 - c.m1) * 2}`,
      mistakeNote: `Moraš uporediti UKUPNE zbirove poena: [[${c.n + 1} · ${c.m2} − ${c.n} · ${c.m1} = ${sumAfter} − ${sumBefore} = ${lastScore}]].`
    },
    {
      label: fmtP(lastScore + 2),
      valueKey: `p:${lastScore + 2}`,
      mistakeNote: `Ukupan zbir posle [[${c.n + 1}]] testova je [[${sumAfter}]], a pre toga [[${sumBefore}]], pa je poslednji test [[${sumAfter} − ${sumBefore} = ${lastScore}]].`
    },
    {
      label: fmtP(Math.max(1, lastScore - 2)),
      valueKey: `p:${Math.max(1, lastScore - 2)}`,
      mistakeNote: `Ukupan zbir posle [[${c.n + 1}]] testova je [[${sumAfter}]], a pre toga [[${sumBefore}]], pa je poslednji test [[${sumAfter} − ${sumBefore} = ${lastScore}]].`
    },
    {
      label: fmtP(lastScore + 4),
      valueKey: `p:${lastScore + 4}`,
      mistakeNote: `Proveri oduzimanje: [[${sumAfter} − ${sumBefore} = ${lastScore}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtP(lastScore), valueKey: `p:${lastScore}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'OP-S5-2'),
    topicId: TOPIC_5,
    archetype: 'OP-S5-2',
    kind: 'mc4',
    prompt: `Prosečan broj poena učenika na prvih [[${c.n}]] testova bio je [[${c.m1}]]. Nakon [[${c.n + 1}]]. testa prosek se promenio na [[${c.m2}]] poena. Koliko poena je učenik osvojio na tom poslednjem testu?`,
    hint: `Izračunaj ukupan zbir poena na prvih [[${c.n}]] testova ([[${c.n} · ${c.m1}]]) i ukupan zbir na svih [[${c.n + 1}]] testova ([[${c.n + 1} · ${c.m2}]]), pa ih oduzmi!`,
    options,
    correctOptionId,
    answer: {
      numericValue: lastScore,
      display: `${lastScore}`,
      unit: 'poena'
    },
    steps: [
      `Ukupan broj poena na prvih [[${c.n}]] testova: [[${c.n} · ${c.m1} = ${sumBefore}]].`,
      `Ukupan broj poena na svih [[${c.n + 1}]] testova: [[${c.n + 1} · ${c.m2} = ${sumAfter}]].`,
      `Rezultat na [[${c.n + 1}]]. testu je [[${sumAfter} − ${sumBefore} = ${lastScore}]] ${pluralSr(lastScore, 'poen', 'poena', 'poena')}.`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: 'Rezultati testova',
      headers: ['Stanje', 'Broj testova', 'Prosek'],
      rows: [
        ['Pre poslednjeg testa', String(c.n), String(c.m1)],
        ['Posle poslednjeg testa', String(c.n + 1), String(c.m2)]
      ]
    },
    meta: { n: c.n, m1: c.m1, m2: c.m2, sumBefore, sumAfter, lastScore }
  };
}

/**
 * OP-S5-3 (num, data-table): Prosek dve podgrupe — poznat prosek cele grupe i prve podgrupe -> nađi prosek druge podgrupe!
 */
function genOPS5_3() {
  const CASES = [
    { n1: 6, m1: 14, n2: 4, m2: 19, M: 16 },  // (84 + 76)/10 = 16
    { n1: 8, m1: 15, n2: 2, m2: 20, M: 16 },  // (120 + 40)/10 = 16
    { n1: 12, m1: 10, n2: 8, m2: 15, M: 12 }, // (120 + 120)/20 = 12
    { n1: 10, m1: 18, n2: 5, m2: 12, M: 16 }, // (180 + 60)/15 = 16
    { n1: 6, m1: 20, n2: 6, m2: 14, M: 17 },  // (120 + 84)/12 = 17
    { n1: 9, m1: 12, n2: 3, m2: 16, M: 13 },  // (108 + 48)/12 = 13
    { n1: 5, m1: 16, n2: 5, m2: 22, M: 19 }   // (80 + 110)/10 = 19
  ];
  const c = pick(CASES);
  const totalN = c.n1 + c.n2;
  const totalSum = totalN * c.M;
  const sum1 = c.n1 * c.m1;
  const sum2 = totalSum - sum1;

  return {
    id: nextTaskId(TOPIC_5, 'OP-S5-3'),
    topicId: TOPIC_5,
    archetype: 'OP-S5-3',
    kind: 'num',
    prompt: `U grupi od [[${totalN}]] učenika ima [[${c.n1}]] devojčica i [[${c.n2}]] dečaka. Prosečan broj poena svih [[${totalN}]] učenika na kvizu je [[${c.M}]], a prosečan broj poena devojčica je [[${c.m1}]]. Koliki je prosečan broj poena dečaka?`,
    hint: `Izračunaj ukupan zbir poena svih [[${totalN}]] učenika ([[${totalN} · ${c.M}]]), oduzmi zbir poena devojčica ([[${c.n1} · ${c.m1}]]), pa podeli brojem dečaka ([[${c.n2}]])!`,
    answer: {
      numericValue: c.m2,
      display: `${c.m2}`,
      unit: 'poena'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ukupan zbir poena svih učenika je [[${totalN} · ${c.M} = ${totalSum}]].`,
      `Ukupan zbir poena devojčica je [[${c.n1} · ${c.m1} = ${sum1}]].`,
      `Ukupan zbir poena dečaka je [[${totalSum} − ${sum1} = ${sum2}]], pa je njihov prosek [[${sum2} : ${c.n2} = ${c.m2}]] poena.`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: 'Rezultati kviza po grupama',
      headers: ['Grupa', 'Broj učenika', 'Prosek poena'],
      rows: [
        ['Devojčice', String(c.n1), String(c.m1)],
        ['Dečaci', String(c.n2), '?']
      ],
      totalRow: ['Ukupno', String(totalN), String(c.M)],
      missingCell: { row: 1, col: 2, solution: String(c.m2) }
    },
    meta: { n1: c.n1, m1: c.m1, n2: c.n2, m2: c.m2, M: c.M, totalN, totalSum, sum1, sum2 }
  };
}

/* ============================================================================
 * REGISTRACIJA SVIH 18 GENERATORA ZA OBRADA PODATAKA — SREDNJI NIVO (MA.2.5)
 * ============================================================================ */

export const OBRADA_INTERMEDIATE_GENERATORS = {
  [TOPIC_1]: [
    { id: 'OP-S1-1', archetype: 'OP-S1-1', kind: 'num', generate: genOPS1_1 },
    { id: 'OP-S1-2', archetype: 'OP-S1-2', kind: 'mc4', generate: genOPS1_2 },
    { id: 'OP-S1-3', archetype: 'OP-S1-3', kind: 'num', generate: genOPS1_3 },
    { id: 'OP-S1-4', archetype: 'OP-S1-4', kind: 'mc4', generate: genOPS1_4 }
  ],
  [TOPIC_2]: [
    { id: 'OP-S2-1', archetype: 'OP-S2-1', kind: 'num', generate: genOPS2_1 },
    { id: 'OP-S2-2', archetype: 'OP-S2-2', kind: 'num', generate: genOPS2_2 },
    { id: 'OP-S2-3', archetype: 'OP-S2-3', kind: 'mc4', generate: genOPS2_3 },
    { id: 'OP-S2-4', archetype: 'OP-S2-4', kind: 'mc4', generate: genOPS2_4 }
  ],
  [TOPIC_3]: [
    { id: 'OP-S3-1', archetype: 'OP-S3-1', kind: 'num', generate: genOPS3_1 },
    { id: 'OP-S3-2', archetype: 'OP-S3-2', kind: 'num', generate: genOPS3_2 },
    { id: 'OP-S3-3', archetype: 'OP-S3-3', kind: 'mc4', generate: genOPS3_3 },
    { id: 'OP-S3-4', archetype: 'OP-S3-4', kind: 'mc4', generate: genOPS3_4 }
  ],
  [TOPIC_4]: [
    { id: 'OP-S4-1', archetype: 'OP-S4-1', kind: 'num', generate: genOPS4_1 },
    { id: 'OP-S4-2', archetype: 'OP-S4-2', kind: 'mc4', generate: genOPS4_2 },
    { id: 'OP-S4-3', archetype: 'OP-S4-3', kind: 'mc4', generate: genOPS4_3 }
  ],
  [TOPIC_5]: [
    { id: 'OP-S5-1', archetype: 'OP-S5-1', kind: 'num', generate: genOPS5_1 },
    { id: 'OP-S5-2', archetype: 'OP-S5-2', kind: 'mc4', generate: genOPS5_2 },
    { id: 'OP-S5-3', archetype: 'OP-S5-3', kind: 'num', generate: genOPS5_3 }
  ]
};

export const ALL_OBRADA_INTERMEDIATE_GENERATORS = Object.values(
  OBRADA_INTERMEDIATE_GENERATORS
).flat();

export function registerObradaIntermediateTasks() {
  for (const [topicId, generators] of Object.entries(OBRADA_INTERMEDIATE_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}
