/**
 * Faza 2 — Matematički generatori za oblast:
 * Obrada podataka — Osnovni nivo (MA.1.5)
 *
 * Pokriva svih 5 tema (obrada-podataka:basic:1 .. 5) i svih 18 pedagoških arhetipova
 * (12 mc4 + 6 num), sa strukturiranim visual objektima za data-visuals.js
 * (data-table, data-bar, data-line, data-pie, data-match-bars, data-match-pies).
 *
 * Čist ES modul bez spoljnih zavisnosti i bez dinamičkog izvršavanja koda.
 * Isključivo celobrojna i racionalna aritmetika (bez formatiranja pokretnog zareza i IEEE-754 grešaka).
 * Srpska matematička notacija: decimalni zarez (,), razmak za hiljade (≥ 1 000),
 * pravi minus (−), tačka za množenje (·), dvotačka za deljenje (:), bez razmaka ispred %,
 * i [[...]] zaštita za rimske brojeve ([[V-1]], [[V]], [[VI]]) i SI jedinice ([[°C]], [[h]], [[kg]]).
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

function sampleDistinct(pool, count) {
  return shuffle(pool).slice(0, count);
}

/**
 * Formatira ceo broj u srpskoj notaciji: pravi minus (−), razmak za hiljade (|n| >= 1 000), nikad −0.
 */
function fmtInt(n) {
  const clean = Object.is(n, -0) || n === 0 ? 0 : Math.trunc(n);
  const neg = clean < 0;
  const digits = String(Math.abs(clean));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

/**
 * Srpski padežni rečnik za brojive imenice (1 / 2-4 / 5+, sa izuzetkom 11-14).
 */
function pluralSr(n, one, few, many) {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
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

/**
 * Gradi fiksne opcije Dijagram A/B/V/G u tačnom poretku a..d tako da se bedževi
 * dugmića (A, B, V, G / А, Б, В, Г) uvek poklapaju sa slovima iznad mini-dijagrama.
 * Pozicija tačnog dijagrama je već uniformno izmešana pre dodele bedževa.
 */
function buildBadgeMc4Options(entries) {
  const ids = ['a', 'b', 'c', 'd'];
  let correctOptionId = 'a';
  const options = entries.map((entry, idx) => {
    const id = ids[idx];
    if (entry.isCorrect) correctOptionId = id;
    return {
      id,
      label: `Dijagram ${entry.badge}`,
      mistakeNote: entry.isCorrect ? null : entry.mistakeNote
    };
  });
  return { options, correctOptionId };
}

/* ============================================================================
 * TEMA 1 (obrada-podataka:basic:1)
 * Čitanje i dopunjavanje jednostavnih tabela podataka
 * ============================================================================ */

const TOPIC_1 = 'obrada-podataka:basic:1';

const TABLE_2D_CONTEXTS_B1_1 = [
  {
    title: 'Broj učenika u odeljenjima petog razreda',
    rowHeader: 'Odeljenje',
    rowLabels: ['[[V-1]]', '[[V-2]]', '[[V-3]]', '[[V-4]]'],
    intro: 'U tabeli je prikazan broj dečaka i devojčica u odeljenjima petog razreda.',
    askBoys: (row) => `Koliko dečaka ima u odeljenju ${row}?`,
    askGirls: (row) => `Koliko devojčica ima u odeljenju ${row}?`
  },
  {
    title: 'Učesnici školskog krosa (peti razred)',
    rowHeader: 'Odeljenje',
    rowLabels: ['[[V-1]]', '[[V-2]]', '[[V-3]]', '[[V-4]]'],
    intro: 'U tabeli je prikazan broj dečaka i devojčica koji su učestvovali na školskom krosu.',
    askBoys: (row) => `Koliko dečaka iz odeljenja ${row} je učestvovalo na krosu?`,
    askGirls: (row) => `Koliko devojčica iz odeljenja ${row} je učestvovalo na krosu?`
  },
  {
    title: 'Članovi školskih sekcija (šesti razred)',
    rowHeader: 'Odeljenje',
    rowLabels: ['[[VI-1]]', '[[VI-2]]', '[[VI-3]]', '[[VI-4]]'],
    intro: 'U tabeli je prikazan broj dečaka i devojčica uključenih u školske sekcije.',
    askBoys: (row) => `Koliko dečaka iz odeljenja ${row} ide na sekcije?`,
    askGirls: (row) => `Koliko devojčica iz odeljenja ${row} ide na sekcije?`
  }
];

// OP-B1-1 (mc4, data-table): Očitavanje podatka iz 2D tabele (4 reda × 2 kolone, svih 8 ćelija različite)
function genOpB1_1() {
  const ctx = pick(TABLE_2D_CONTEXTS_B1_1);
  const pool = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const vals = sampleDistinct(pool, 8);
  const grid = [
    [vals[0], vals[1]],
    [vals[2], vals[3]],
    [vals[4], vals[5]],
    [vals[6], vals[7]]
  ];

  const targetRow = randInt(0, 3);
  const targetCol = randInt(0, 1); // 0 = Dečaci, 1 = Devojčice
  const ans = grid[targetRow][targetCol];
  const rowLabel = ctx.rowLabels[targetRow];
  const colName = targetCol === 0 ? 'Dečaci' : 'Devojčice';
  const otherColName = targetCol === 0 ? 'Devojčice' : 'Dečaci';

  const sameRowOtherCol = grid[targetRow][1 - targetCol];
  const adjRow = targetRow < 3 ? targetRow + 1 : targetRow - 1;
  const adjRowSameCol = grid[adjRow][targetCol];
  const rowSum = grid[targetRow][0] + grid[targetRow][1];
  const altRow = (targetRow + 2) % 4;
  const altVal = grid[altRow][1 - targetCol];

  const correctLabel = fmtInt(ans);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    [
      {
        label: fmtInt(sameRowOtherCol),
        valueKey: sameRowOtherCol,
        mistakeNote: `To je podatak iz kolone „${otherColName}“ za odeljenje ${rowLabel}, a traži se kolona „${colName}“.`
      },
      {
        label: fmtInt(adjRowSameCol),
        valueKey: adjRowSameCol,
        mistakeNote: `Pročitan je podatak iz susednog reda (${ctx.rowLabels[adjRow]}) umesto iz reda ${rowLabel}.`
      },
      {
        label: fmtInt(rowSum),
        valueKey: rowSum,
        mistakeNote: `To je ukupan zbir oba pola u odeljenju ${rowLabel}, a traži se samo jedna ćelija tabele.`
      },
      {
        label: fmtInt(altVal),
        valueKey: altVal,
        mistakeNote: `Proveri presek reda ${rowLabel} i kolone „${colName}“.`
      }
    ]
  );

  const rows = ctx.rowLabels.map((lbl, idx) => [lbl, String(grid[idx][0]), String(grid[idx][1])]);
  const question = targetCol === 0 ? ctx.askBoys(rowLabel) : ctx.askGirls(rowLabel);

  return {
    id: nextTaskId(TOPIC_1, 'OP-B1-1'),
    topicId: TOPIC_1,
    archetype: 'OP-B1-1',
    kind: 'mc4',
    prompt: `${ctx.intro} ${question}`,
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: ctx.title,
      headers: [ctx.rowHeader, 'Dečaci', 'Devojčice'],
      rows,
      totalRowIndex: null,
      totalColIndex: null,
      highlightCells: [{ row: targetRow, col: targetCol + 1 }],
      missingCell: null,
      solutionValue: null
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Prvo pronađi red ${rowLabel}, a zatim u tom redu pročitaj broj iz kolone „${colName}“.`,
    steps: [
      `U prvoj koloni tabele pronalazimo red za odeljenje ${rowLabel}.`,
      `Krećemo se udesno do kolone „${colName}“ i očitavamo vrednost [[${fmtInt(ans)}]].`,
      `Tačan odgovor je [[${fmtInt(ans)}]].`
    ]
  };
}

const SUM_TABLE_CONTEXTS_B1_2 = [
  {
    title: 'Iznajmljene knjige u školskoj biblioteci',
    headers: ['Dan', 'Broj knjiga'],
    rowLabels: ['Ponedeljak', 'Utorak', 'Sreda', 'Četvrtak'],
    prompt: 'U tabeli je prikazan broj iznajmljenih knjiga u školskoj biblioteci tokom četiri dana. Koliko je ukupno knjiga iznajmljeno za ta četiri dana?',
    noun: ['knjiga', 'knjige', 'knjiga'],
    acceptedUnits: ['knjiga'],
    resultSentence: (s, word) => `Ukupno je iznajmljeno [[${fmtInt(s)}]] ${word}.`
  },
  {
    title: 'Prodate ulaznice za školsku predstavu',
    headers: ['Razred', 'Broj ulaznica'],
    rowLabels: ['[[V]] razred', '[[VI]] razred', '[[VII]] razred', '[[VIII]] razred'],
    prompt: 'U tabeli je prikazan broj ulaznica koje su učenici kupili za školsku predstavu. Koliko je ukupno ulaznica prodato?',
    noun: ['ulaznica', 'ulaznice', 'ulaznica'],
    acceptedUnits: ['ulaznica'],
    resultSentence: (s, word) => `Ukupno je prodato [[${fmtInt(s)}]] ${word}.`
  },
  {
    title: 'Osvojeni poeni na školskom kvizu',
    headers: ['Kolo', 'Broj poena'],
    rowLabels: ['1. kolo', '2. kolo', '3. kolo', '4. kolo'],
    prompt: 'U tabeli je prikazan broj poena koje je jedna ekipa osvojila u četiri kola školskog kviza. Koliko je ukupno poena ekipa osvojila?',
    noun: ['poen', 'poena', 'poena'],
    acceptedUnits: ['poena'],
    resultSentence: (s, word) => `Ekipa je ukupno osvojila [[${fmtInt(s)}]] ${word}.`
  }
];

// OP-B1-2 (num, data-table): Ukupan zbir 4 cela broja u tabeli (v1..v4 ∈ [12, 34], zbir <= 120)
function genOpB1_2() {
  const ctx = pick(SUM_TABLE_CONTEXTS_B1_2);
  let vals;
  let sum;

  for (let guard = 0; guard < 100; guard += 1) {
    vals = sampleDistinct(
      Array.from({ length: 23 }, (_, i) => i + 12), // 12..34
      4
    );
    sum = vals[0] + vals[1] + vals[2] + vals[3];
    if (sum <= 120) break;
  }

  const pair1 = vals[0] + vals[1];
  const pair2 = vals[2] + vals[3];
  const rows = ctx.rowLabels.map((lbl, idx) => [lbl, String(vals[idx])]);
  const word = pluralSr(sum, ctx.noun[0], ctx.noun[1], ctx.noun[2]);

  return {
    id: nextTaskId(TOPIC_1, 'OP-B1-2'),
    topicId: TOPIC_1,
    archetype: 'OP-B1-2',
    kind: 'num',
    prompt: ctx.prompt,
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: ctx.title,
      headers: ctx.headers,
      rows,
      totalRowIndex: null,
      totalColIndex: null,
      highlightCells: [
        { row: 0, col: 1 },
        { row: 1, col: 1 },
        { row: 2, col: 1 },
        { row: 3, col: 1 }
      ],
      missingCell: null,
      solutionValue: null
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(sum),
      numericValue: sum,
      unit: '',
      acceptedUnits: ctx.acceptedUnits
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Saberi sve četiri vrednosti iz druge kolone tabele.',
    steps: [
      `Sabiramo prva dva podatka: [[${vals[0]} + ${vals[1]} = ${pair1}]].`,
      `Sabiramo druga dva podatka: [[${vals[2]} + ${vals[3]} = ${pair2}]].`,
      `Ukupan zbir je [[${pair1} + ${pair2} = ${fmtInt(sum)}]]. ${ctx.resultSentence(sum, word)}`
    ]
  };
}

const MISSING_TOTAL_CONTEXTS_B1_3 = [
  {
    title: 'Učenici u školskim sekcijama',
    headers: ['Sekcija', 'Broj učenika'],
    categories: ['Recitatorska', 'Likovna', 'Dramska', 'Muzička'],
    acceptedUnits: ['učenika'],
    prompt: (cat) =>
      `U tabeli je prikazan broj učenika u četiri školske sekcije i njihov ukupan broj. Koliko učenika pohađa sekciju „${cat}“?`
  },
  {
    title: 'Posađene sadnice u školskom parku',
    headers: ['Vrsta drveta', 'Broj sadnica'],
    categories: ['Lipa', 'Breza', 'Javor', 'Bor'],
    acceptedUnits: ['sadnica'],
    prompt: (cat) =>
      `U tabeli je prikazan broj posađenih sadnica u školskom parku. Na osnovu ukupnog broja, koliko je sadnica vrste „${cat}“ posađeno?`
  },
  {
    title: 'Pročitane knjige tokom jeseni',
    headers: ['Mesec', 'Broj knjiga'],
    categories: ['Septembar', 'Oktobar', 'Novembar', 'Decembar'],
    acceptedUnits: ['knjiga'],
    prompt: (cat) => {
      const locativeMap = {
        Septembar: 'septembru',
        Oktobar: 'oktobru',
        Novembar: 'novembru',
        Decembar: 'decembru'
      };
      return `U tabeli je prikazan broj knjiga koje su učenici jednog odeljenja pročitali za četiri meseca. Koliko knjiga je pročitano u ${locativeMap[cat]}?`;
    }
  }
];

// OP-B1-3 (num, data-table): Dopunjavanje nedostajuće ćelije '?' iz reda 'Ukupno'
function genOpB1_3() {
  const ctx = pick(MISSING_TOTAL_CONTEXTS_B1_3);
  const pool = Array.from({ length: 21 }, (_, i) => i + 8); // 8..28
  const vals = sampleDistinct(pool, 4);
  const total = vals[0] + vals[1] + vals[2] + vals[3];
  const missIdx = randInt(0, 3);
  const x = vals[missIdx];
  const knownVals = vals.filter((_, idx) => idx !== missIdx);
  const knownSum = knownVals[0] + knownVals[1] + knownVals[2];

  const rows = ctx.categories.map((cat, idx) => [cat, idx === missIdx ? '?' : String(vals[idx])]);
  rows.push(['Ukupno', String(total)]);

  return {
    id: nextTaskId(TOPIC_1, 'OP-B1-3'),
    topicId: TOPIC_1,
    archetype: 'OP-B1-3',
    kind: 'num',
    prompt: ctx.prompt(ctx.categories[missIdx]),
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: ctx.title,
      headers: ctx.headers,
      rows,
      totalRowIndex: 4,
      totalColIndex: null,
      highlightCells: [{ row: missIdx, col: 1 }],
      missingCell: { row: missIdx, col: 1 },
      solutionValue: String(x)
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(x),
      numericValue: x,
      unit: '',
      acceptedUnits: ctx.acceptedUnits
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Saberi tri poznata broja iz tabele, a zatim taj zbir oduzmi od broja u redu „Ukupno“.',
    steps: [
      `Zbir tri poznate vrednosti iznosi [[${knownVals[0]} + ${knownVals[1]} + ${knownVals[2]} = ${knownSum}]].`,
      `Nedostajuću vrednost dobijamo oduzimanjem od ukupnog zbira: [[${total} − ${knownSum} = ${x}]].`,
      `Umesto znaka pitanja (?) treba upisati [[${fmtInt(x)}]].`
    ]
  };
}

const TWO_BY_TWO_CONTEXTS_B1_4 = [
  {
    title: 'Prijavljeni učenici za sportski dan',
    colLabels: ['Fudbal', 'Odbojka'],
    intro: 'U tabeli je prikazan broj učenika petog i šestog razreda prijavljenih za sportski dan.'
  },
  {
    title: 'Izbor destinacije za školski izlet',
    colLabels: ['Muzej', 'Botanička bašta'],
    intro: 'U tabeli je prikazan broj učenika petog i šestog razreda koji su glasali za destinaciju izleta.'
  },
  {
    title: 'Učenici na subotnjim radionicama',
    colLabels: ['Šah', 'Robotika'],
    intro: 'U tabeli je prikazan broj učenika petog i šestog razreda na dve školske radionice.'
  }
];

// OP-B1-4 (mc4, data-table): 2×2 tabela ([[V]] razred, [[VI]] razred) sa kolonom Ukupno i jednim '?'
function genOpB1_4() {
  const ctx = pick(TWO_BY_TWO_CONTEXTS_B1_4);
  const pool = Array.from({ length: 17 }, (_, i) => i + 10); // 10..26
  let v00;
  let v01;
  let v10;
  let v11;
  let tot0;
  let tot1;

  for (let guard = 0; guard < 100; guard += 1) {
    const picked = sampleDistinct(pool, 4);
    [v00, v01, v10, v11] = picked;
    tot0 = v00 + v01;
    tot1 = v10 + v11;
    if (tot0 !== tot1) break;
  }

  const grid = [
    [v00, v01],
    [v10, v11]
  ];
  const totals = [tot0, tot1];
  const rowLabels = ['[[V]] razred', '[[VI]] razred'];

  const missRow = randInt(0, 1);
  const missCol = randInt(0, 1);
  const x = grid[missRow][missCol];
  const known = grid[missRow][1 - missCol];
  const rowTot = totals[missRow];
  const otherTot = totals[1 - missRow];
  const otherRowSameCol = grid[1 - missRow][missCol];

  const wrongSum = rowTot + known;
  const wrongOtherTot = Math.abs(otherTot - known);

  const correctLabel = fmtInt(x);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: x },
    [
      {
        label: fmtInt(wrongSum),
        valueKey: wrongSum,
        mistakeNote: `Umesto da se poznati broj oduzme od ukupnog zbira u redu, brojevi su sabrani ([[${rowTot} + ${known}]]).`
      },
      {
        label: fmtInt(wrongOtherTot),
        valueKey: wrongOtherTot,
        mistakeNote: `Korišćen je ukupan zbir iz drugog reda (${rowLabels[1 - missRow]}) umesto iz reda ${rowLabels[missRow]}.`
      },
      {
        label: fmtInt(otherRowSameCol),
        valueKey: otherRowSameCol,
        mistakeNote: `To je broj za ${rowLabels[1 - missRow]}, a ne za ${rowLabels[missRow]}.`
      },
      {
        label: fmtInt(x + 2),
        valueKey: x + 2,
        mistakeNote: `Proveri oduzimanje u redu ${rowLabels[missRow]}: [[${rowTot} − ${known} = ${x}]].`
      },
      {
        label: fmtInt(x - 2),
        valueKey: x - 2,
        mistakeNote: `Proveri oduzimanje u redu ${rowLabels[missRow]}: [[${rowTot} − ${known} = ${x}]].`
      }
    ]
  );

  const rows = [0, 1].map((r) => [
    rowLabels[r],
    r === missRow && missCol === 0 ? '?' : String(grid[r][0]),
    r === missRow && missCol === 1 ? '?' : String(grid[r][1]),
    String(totals[r])
  ]);

  return {
    id: nextTaskId(TOPIC_1, 'OP-B1-4'),
    topicId: TOPIC_1,
    archetype: 'OP-B1-4',
    kind: 'mc4',
    prompt: `${ctx.intro} Koji broj treba upisati umesto znaka pitanja (?) za ${rowLabels[missRow]} (kolona „${ctx.colLabels[missCol]}“)?`,
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: ctx.title,
      headers: ['Razred', ctx.colLabels[0], ctx.colLabels[1], 'Ukupno'],
      rows,
      totalRowIndex: null,
      totalColIndex: 3,
      highlightCells: [{ row: missRow, col: missCol + 1 }],
      missingCell: { row: missRow, col: missCol + 1 },
      solutionValue: String(x)
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: x,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Posmatraj samo red „${rowLabels[missRow]}“: zbir dve vrednosti u tom redu jednak je broju u koloni „Ukupno“.`,
    steps: [
      `U redu za ${rowLabels[missRow]} ukupan broj učenika je [[${rowTot}]], a za kolonu „${ctx.colLabels[1 - missCol]}“ upisano je [[${known}]].`,
      `Nedostajući broj dobijamo oduzimanjem: [[${rowTot} − ${known} = ${x}]].`,
      `Tačan odgovor je [[${fmtInt(x)}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 2 (obrada-podataka:basic:2)
 * Očitavanje vrednosti sa stubičastih, linijskih i kružnih dijagrama
 * ============================================================================ */

const TOPIC_2 = 'obrada-podataka:basic:2';

const BAR_READ_CONTEXTS_B2_1 = [
  {
    title: 'Omiljeni predmet u školi',
    xLabel: 'Predmet',
    yLabel: 'Broj učenika',
    items: [
      { label: 'Matematika', ask: 'Koliko učenika je izabralo matematiku?' },
      { label: 'Srpski', ask: 'Koliko učenika je izabralo srpski jezik?' },
      { label: 'Biologija', ask: 'Koliko učenika je izabralo biologiju?' },
      { label: 'Istorija', ask: 'Koliko učenika je izabralo istoriju?' },
      { label: 'Fizika', ask: 'Koliko učenika je izabralo fiziku?' }
    ],
    intro: 'Na stubičastom dijagramu prikazani su rezultati ankete o omiljenom predmetu.'
  },
  {
    title: 'Pozajmljene knjige po danima',
    xLabel: 'Dan',
    yLabel: 'Broj knjiga',
    items: [
      { label: 'Pon', ask: 'Koliko knjiga je pozajmljeno u ponedeljak (Pon)?' },
      { label: 'Uto', ask: 'Koliko knjiga je pozajmljeno u utorak (Uto)?' },
      { label: 'Sre', ask: 'Koliko knjiga je pozajmljeno u sredu (Sre)?' },
      { label: 'Čet', ask: 'Koliko knjiga je pozajmljeno u četvrtak (Čet)?' },
      { label: 'Pet', ask: 'Koliko knjiga je pozajmljeno u petak (Pet)?' }
    ],
    intro: 'Na stubičastom dijagramu prikazan je broj pozajmljenih knjiga u biblioteci tokom radne nedelje.'
  },
  {
    title: 'Omiljeni sport učenika',
    xLabel: 'Sport',
    yLabel: 'Broj učenika',
    items: [
      { label: 'Fudbal', ask: 'Koliko učenika je izabralo fudbal?' },
      { label: 'Košarka', ask: 'Koliko učenika je izabralo košarku?' },
      { label: 'Odbojka', ask: 'Koliko učenika je izabralo odbojku?' },
      { label: 'Tenis', ask: 'Koliko učenika je izabralo tenis?' },
      { label: 'Plivanje', ask: 'Koliko učenika je izabralo plivanje?' }
    ],
    intro: 'Na stubičastom dijagramu prikazani su rezultati ankete o omiljenom sportu.'
  }
];

// OP-B2-1 (mc4, data-bar): Očitavanje jedne vrednosti sa stubičastog dijagrama (5 stubova, yMin: 0, yStep ∈ {2,5,10})
function genOpB2_1() {
  const ctx = pick(BAR_READ_CONTEXTS_B2_1);
  const yStep = pick([2, 5, 10]);
  const multipliers =
    yStep === 2
      ? [2, 3, 4, 5, 6, 7, 8, 9]
      : yStep === 5
        ? [2, 3, 4, 5, 6, 7, 8]
        : [1, 2, 3, 4, 5, 6, 7];

  const vals = sampleDistinct(multipliers, 5).map((m) => m * yStep);
  const maxVal = Math.max(...vals);
  const yMax = maxVal + yStep;

  const targetIdx = randInt(0, 4);
  const ans = vals[targetIdx];
  const neighborIdx = targetIdx < 4 ? targetIdx + 1 : targetIdx - 1;
  const neighborVal = vals[neighborIdx];
  const otherIndices = [0, 1, 2, 3, 4].filter((i) => i !== targetIdx && i !== neighborIdx);
  const correctLabel = fmtInt(ans);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    [
      {
        label: fmtInt(neighborVal),
        valueKey: neighborVal,
        mistakeNote: `To je visina susednog stuba („${ctx.items[neighborIdx].label}“), a ne stuba „${ctx.items[targetIdx].label}“.`
      },
      {
        label: fmtInt(ans + yStep),
        valueKey: ans + yStep,
        mistakeNote: `Očitano je za jedan podeok ([[${yStep}]]) više od vrha stuba.`
      },
      ...(ans - yStep > 0
        ? [
            {
              label: fmtInt(ans - yStep),
              valueKey: ans - yStep,
              mistakeNote: `Očitano je za jedan podeok ([[${yStep}]]) niže od vrha stuba.`
            }
          ]
        : []),
      ...otherIndices.map((idx) => ({
        label: fmtInt(vals[idx]),
        valueKey: vals[idx],
        mistakeNote: `To je vrednost za kategoriju „${ctx.items[idx].label}“, a ne za „${ctx.items[targetIdx].label}“.`
      })),
      {
        label: fmtInt(ans + 2 * yStep),
        valueKey: ans + 2 * yStep,
        mistakeNote: `Pažljivo prati horizontalnu liniju od vrha stuba „${ctx.items[targetIdx].label}“ do uspravne ose.`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_2, 'OP-B2-1'),
    topicId: TOPIC_2,
    archetype: 'OP-B2-1',
    kind: 'mc4',
    prompt: `${ctx.intro} ${ctx.items[targetIdx].ask}`,
    visual: {
      type: 'data-bar',
      title: ctx.title,
      xLabel: ctx.xLabel,
      yLabel: ctx.yLabel,
      yMin: 0,
      yMax,
      yStep,
      unitSuffix: '',
      bars: ctx.items.map((item, idx) => ({ label: item.label, value: vals[idx] })),
      highlightIndices: [targetIdx],
      showValueLabelsOnSolution: true,
      companionTable: null
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Pronađi stub „${ctx.items[targetIdx].label}“ na horizontalnoj osi, pa od njegovog vrha povuci zamišljenu horizontalnu liniju levo ka uspravnoj osi (jedan podeok vredi [[${yStep}]]).`,
    steps: [
      `Na uspravnoj osi svaki podeok odgovara vrednosti [[${yStep}]].`,
      `Vrh stuba „${ctx.items[targetIdx].label}“ nalazi se u ravni sa brojem [[${fmtInt(ans)}]].`,
      `Tačan odgovor je [[${fmtInt(ans)}]].`
    ]
  };
}

// OP-B2-2 (num, data-bar): Očitavanje i sabiranje dve vrednosti sa stubičastog dijagrama (yMin: 0, yStep: 2, parne vrednosti)
function genOpB2_2() {
  const variant = pick(['grades', 'weekend']);
  const evenPool = [2, 4, 6, 8, 10, 12, 14, 16];
  const vals = sampleDistinct(evenPool, 5);
  const yMax = Math.max(...vals) + 2;

  if (variant === 'grades') {
    const v4 = vals[3];
    const v5 = vals[4];
    const ans = v4 + v5;
    // Pošto su v4 i v5 parni >= 2, ans je uvek paran >= 6 -> oblik 'učenika' je uvek gramatički tačan!
    return {
      id: nextTaskId(TOPIC_2, 'OP-B2-2'),
      topicId: TOPIC_2,
      archetype: 'OP-B2-2',
      kind: 'num',
      prompt:
        'Na stubičastom dijagramu prikazane su ocene učenika jednog odeljenja na pismenom zadatku. Koliko je učenika ukupno dobilo ocenu [[4]] ili [[5]]?',
      visual: {
        type: 'data-bar',
        title: 'Ocene na pismenom zadatku',
        xLabel: 'Ocena',
        yLabel: 'Broj učenika',
        yMin: 0,
        yMax,
        yStep: 2,
        unitSuffix: '',
        bars: ['1', '2', '3', '4', '5'].map((lbl, idx) => ({ label: lbl, value: vals[idx] })),
        highlightIndices: [3, 4],
        showValueLabelsOnSolution: true,
        companionTable: null
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `${fmtInt(ans)} učenika`,
        numericValue: ans,
        unit: 'učenika'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Očitaj broj učenika za stub „4“ i za stub „5“, a zatim saberi ta dva broja.',
      steps: [
        `Sa dijagrama očitavamo da je ocenu [[4]] dobilo [[${v4}]] učenika, a ocenu [[5]] dobilo [[${v5}]] učenika.`,
        `Sabiramo ta dva broja: [[${v4} + ${v5} = ${ans}]].`,
        `Ukupno je [[${ans}]] učenika dobilo ocenu [[4]] ili [[5]].`
      ]
    };
  }

  const vSub = vals[3];
  const vNed = vals[4];
  const ans = vSub + vNed;

  return {
    id: nextTaskId(TOPIC_2, 'OP-B2-2'),
    topicId: TOPIC_2,
    archetype: 'OP-B2-2',
    kind: 'num',
    prompt:
      'Na stubičastom dijagramu prikazan je broj prodatih ulaznica za školsku izložbu od srede do nedelje. Koliko je ukupno ulaznica prodato tokom vikenda (u subotu i nedelju)?',
    visual: {
      type: 'data-bar',
      title: 'Prodate ulaznice (sreda–nedelja)',
      xLabel: 'Dan',
      yLabel: 'Broj ulaznica',
      yMin: 0,
      yMax,
      yStep: 2,
      unitSuffix: '',
      bars: ['Sre', 'Čet', 'Pet', 'Sub', 'Ned'].map((lbl, idx) => ({ label: lbl, value: vals[idx] })),
      highlightIndices: [3, 4],
      showValueLabelsOnSolution: true,
      companionTable: null
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(ans),
      numericValue: ans,
      unit: '',
      acceptedUnits: ['ulaznica']
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Očitaj vrednosti za subotu (Sub) i nedelju (Ned), a zatim ih saberi.',
    steps: [
      `Sa dijagrama očitavamo: u subotu (Sub) je prodato [[${vSub}]], a u nedelju (Ned) [[${vNed}]] ${pluralSr(vNed, 'ulaznica', 'ulaznice', 'ulaznica')}.`,
      `Sabiramo te dve vrednosti: [[${vSub} + ${vNed} = ${ans}]].`,
      `Tokom vikenda je ukupno prodato [[${ans}]] ${pluralSr(ans, 'ulaznica', 'ulaznice', 'ulaznica')}.`
    ]
  };
}

// OP-B2-3 (mc4, data-line): Linijski dijagram temperature (8 h .. 18 h, 6 tačaka, yMin: 0, yStep: 2, parni 10..26)
function genOpB2_3() {
  const hours = [8, 10, 12, 14, 16, 18];
  const variant = pick(['find_temp', 'find_hour']);

  // Generiši realističnu dnevnu krivu parnih temperatura u [10, 26] sa bar 3 jedinstvene vrednosti
  const base = pick([10, 12, 14, 16]);
  const step1 = pick([2, 4]);
  const step2 = pick([2, 4]);
  const step3 = pick([2, 4]);
  const drop1 = pick([0, 2, 4]);
  const drop2 = pick([2, 4]);

  const raw = [
    base,
    base + step1,
    base + step1 + step2,
    base + step1 + step2 + step3,
    base + step1 + step2 + step3 - drop1,
    base + step1 + step2 + step3 - drop1 - drop2
  ].map((v) => Math.max(10, Math.min(26, v)));

  // Osiguraj da su vrednosti parne i da postoji bar 3 jedinstvene temperature
  const vals = raw.map((v) => (v % 2 === 0 ? v : v - 1));
  const freq = new Map();
  for (const v of vals) {
    freq.set(v, (freq.get(v) || 0) + 1);
  }
  const uniqueIndices = vals.map((_, i) => i).filter((i) => freq.get(vals[i]) === 1);
  // Ako je slučajno premalo jedinstvenih (retko), napravi sve različitim
  const finalVals =
    uniqueIndices.length >= 2 ? vals : [12, 16, 20, 24, 22, 18];
  const finalFreq = new Map();
  for (const v of finalVals) {
    finalFreq.set(v, (finalFreq.get(v) || 0) + 1);
  }
  const finalUniqueIndices = finalVals
    .map((_, i) => i)
    .filter((i) => finalFreq.get(finalVals[i]) === 1);

  const yMax = Math.max(26, Math.max(...finalVals) + 2);
  const points = hours.map((h, idx) => ({ label: `[[${h} h]]`, value: finalVals[idx] }));

  if (variant === 'find_temp') {
    const targetIdx = randInt(0, 5);
    const ans = finalVals[targetIdx];
    const hour = hours[targetIdx];
    const adjIdx = targetIdx < 5 ? targetIdx + 1 : targetIdx - 1;
    const adjVal = finalVals[adjIdx];

    const correctLabel = `[[${ans} °C]]`;
    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: ans },
      [
        {
          label: `[[${adjVal} °C]]`,
          valueKey: adjVal,
          mistakeNote: `To je temperatura izmerena u [[${hours[adjIdx]} h]], a ne u [[${hour} h]].`
        },
        {
          label: `[[${ans + 2} °C]]`,
          valueKey: ans + 2,
          mistakeNote: `Očitano je za jedan podeok ([[2 °C]]) više od tačke iznad [[${hour} h]].`
        },
        {
          label: `[[${ans - 2} °C]]`,
          valueKey: ans - 2,
          mistakeNote: `Očitano je za jedan podeok ([[2 °C]]) niže od tačke iznad [[${hour} h]].`
        },
        {
          label: `[[${ans + 4} °C]]`,
          valueKey: ans + 4,
          mistakeNote: `Proveri visinu tačke iznad oznake [[${hour} h]] na linijskom dijagramu.`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_2, 'OP-B2-3'),
      topicId: TOPIC_2,
      archetype: 'OP-B2-3',
      kind: 'mc4',
      prompt: `Na linijskom dijagramu prikazana je promena temperature vazduha tokom jednog dana. Kolika je temperatura izmerena u [[${hour} h]]?`,
      visual: {
        type: 'data-line',
        title: 'Dnevna temperatura vazduha',
        xLabel: 'Vreme',
        yLabel: 'Temperatura ([[°C]])',
        yMin: 0,
        yMax,
        yStep: 2,
        unitSuffix: ' [[°C]]',
        points,
        highlightIndices: [targetIdx],
        solutionSpan: null
      },
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: ans,
        unit: '°C'
      },
      inputPlaceholder: '',
      hint: `Na horizontalnoj osi pronađi [[${hour} h]], idi uspravno do tačke na grafikonu, a zatim levo do skale temperature.`,
      steps: [
        `Iznad oznake [[${hour} h]] na horizontalnoj osi pronalazimo odgovarajuću tačku na linijskom dijagramu.`,
        `Očitavanjem vrednosti na uspravnoj osi dobijamo [[${ans} °C]].`,
        `Tačan odgovor je [[${ans} °C]].`
      ]
    };
  }

  // Podvarijanta B: u koliko časova je bila zadata strogo jedinstvena temperatura
  const targetIdx = pick(finalUniqueIndices);
  const targetTemp = finalVals[targetIdx];
  const ansHour = hours[targetIdx];
  const otherHours = shuffle(hours.filter((h) => h !== ansHour));

  const correctLabel = `[[${ansHour} h]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ansHour },
    otherHours.map((h) => {
      const idx = hours.indexOf(h);
      return {
        label: `[[${h} h]]`,
        valueKey: h,
        mistakeNote: `U [[${h} h]] temperatura je bila [[${finalVals[idx]} °C]], a ne [[${targetTemp} °C]].`
      };
    })
  );

  return {
    id: nextTaskId(TOPIC_2, 'OP-B2-3'),
    topicId: TOPIC_2,
    archetype: 'OP-B2-3',
    kind: 'mc4',
    prompt: `Na linijskom dijagramu prikazana je promena temperature vazduha tokom jednog dana. U koliko časova je izmerena temperatura od [[${targetTemp} °C]]?`,
    visual: {
      type: 'data-line',
      title: 'Dnevna temperatura vazduha',
      xLabel: 'Vreme',
      yLabel: 'Temperatura ([[°C]])',
      yMin: 0,
      yMax,
      yStep: 2,
      unitSuffix: ' [[°C]]',
      points,
      highlightIndices: [targetIdx],
      solutionSpan: null
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ansHour,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Na uspravnoj osi pronađi [[${targetTemp} °C]], idi udesno do tačke na dijagramu, a zatim se spusti do horizontalne ose vremena.`,
    steps: [
      `Na uspravnoj osi pronalazimo vrednost [[${targetTemp} °C]] i pratimo horizontalnu liniju do tačke na grafikonu.`,
      `Spuštanjem ka horizontalnoj osi očitavamo vreme [[${ansHour} h]].`,
      `Temperatura od [[${targetTemp} °C]] izmerena je u [[${ansHour} h]].`
    ]
  };
}

// Validne četvorke za OP-B2-4: zbir = 100, sve >= 10, deljive sa 5, sva 4 strogo različita
const PIE_SPLITS_B2_4 = [
  [45, 25, 20, 10],
  [40, 30, 20, 10],
  [40, 25, 20, 15],
  [35, 30, 25, 10],
  [35, 30, 20, 15],
  [45, 30, 15, 10],
  [50, 25, 15, 10],
  [55, 20, 15, 10]
];

const PIE_CONTEXTS_B2_4 = [
  {
    title: 'Omiljeni sport učenika',
    intro: 'Na kružnom dijagramu prikazani su rezultati ankete o omiljenom sportu učenika.',
    items: [
      { label: 'Fudbal', acc: 'fudbal' },
      { label: 'Košarka', acc: 'košarku' },
      { label: 'Odbojka', acc: 'odbojku' },
      { label: 'Plivanje', acc: 'plivanje' }
    ],
    askMissing: (item) => `Koliko procenata učenika je izabralo ${item.acc}?`,
    askSum: (a, b) => `Koliko procenata učenika je ukupno izabralo ${a.acc} ili ${b.acc}?`
  },
  {
    title: 'Aktivnosti u slobodno vreme',
    intro: 'Na kružnom dijagramu prikazano je kako učenici najradije provode slobodno vreme.',
    items: [
      { label: 'Čitanje', acc: 'čitanje' },
      { label: 'Sport', acc: 'sport' },
      { label: 'Muzika', acc: 'muziku' },
      { label: 'Crtanje', acc: 'crtanje' }
    ],
    askMissing: (item) => `Koliko procenata učenika najradije bira ${item.acc}?`,
    askSum: (a, b) => `Koliko procenata učenika ukupno bira ${a.acc} ili ${b.acc}?`
  },
  {
    title: 'Dolazak učenika u školu',
    intro: 'Na kružnom dijagramu prikazano je na koji način učenici dolaze u školu.',
    items: [
      { label: 'Pešice', acc: 'pešice' },
      { label: 'Autobusom', acc: 'autobusom' },
      { label: 'Automobilom', acc: 'automobilom' },
      { label: 'Biciklom', acc: 'biciklom' }
    ],
    askMissing: (item) => `Koliko procenata učenika dolazi u školu ${item.acc}?`,
    askSum: (a, b) => `Koliko procenata učenika ukupno dolazi u školu ${a.acc} ili ${b.acc}?`
  }
];

// OP-B2-4 (mc4, data-pie): Kružni dijagram (4 sektora, zbir 100%, min >= 10%, deljivi sa 5%, sva 4 različita)
function genOpB2_4() {
  const ctx = pick(PIE_CONTEXTS_B2_4);
  const percents = shuffle(pick(PIE_SPLITS_B2_4));
  const variant = pick(['missing', 'sum_two']);

  if (variant === 'missing') {
    const missIdx = randInt(0, 3);
    const ans = percents[missIdx];
    const known = percents.filter((_, idx) => idx !== missIdx);
    const knownSum = known[0] + known[1] + known[2];

    const slices = ctx.items.map((item, idx) => ({
      label: item.label,
      percent: percents[idx],
      colorIndex: idx,
      hiddenPercent: idx === missIdx
    }));

    const correctLabel = `[[${ans}%]]`;
    const candidates = [
      {
        label: `[[${knownSum}%]]`,
        valueKey: knownSum,
        mistakeNote: `[[${knownSum}%]] je zbir preostala tri sektora, a nedostajući sektor se dobija oduzimanjem od [[100%]].`
      },
      {
        label: `[[${ans + 5}%]]`,
        valueKey: ans + 5,
        mistakeNote: `Proveri oduzimanje: [[100% − ${knownSum}% = ${ans}%]].`
      },
      ...(ans - 5 >= 5
        ? [
            {
              label: `[[${ans - 5}%]]`,
              valueKey: ans - 5,
              mistakeNote: `Proveri zbir tri poznata sektora: [[${known[0]}% + ${known[1]}% + ${known[2]}% = ${knownSum}%]].`
            }
          ]
        : []),
      {
        label: `[[${ans + 10}%]]`,
        valueKey: ans + 10,
        mistakeNote: `Zbir sva četiri sektora na kružnom dijagramu mora biti tačno [[100%]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: ans },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'OP-B2-4'),
      topicId: TOPIC_2,
      archetype: 'OP-B2-4',
      kind: 'mc4',
      prompt: `${ctx.intro} ${ctx.askMissing(ctx.items[missIdx])}`,
      visual: {
        type: 'data-pie',
        title: ctx.title,
        slices,
        highlightIndices: [missIdx],
        solutionValue: `${ans}%`
      },
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: ans,
        unit: '%'
      },
      inputPlaceholder: '',
      hint: 'Ceo krug predstavlja [[100%]]. Saberi tri poznata procenta i oduzmi dobijeni zbir od [[100%]].',
      steps: [
        `Ceo kružni dijagram predstavlja [[100%]].`,
        `Zbir tri poznata sektora je [[${known[0]}% + ${known[1]}% + ${known[2]}% = ${knownSum}%]].`,
        `Nedostajući sektor iznosi [[100% − ${knownSum}% = ${ans}%]].`
      ]
    };
  }

  // Podvarijanta B: zbir dva sektora
  const pairIndices = sampleDistinct([0, 1, 2, 3], 2).sort((a, b) => a - b);
  const [i, j] = pairIndices;
  const p1 = percents[i];
  const p2 = percents[j];
  const ans = p1 + p2;
  const rest = 100 - ans;
  const diff = Math.abs(p1 - p2);

  const slices = ctx.items.map((item, idx) => ({
    label: item.label,
    percent: percents[idx],
    colorIndex: idx,
    hiddenPercent: false
  }));

  const correctLabel = `[[${ans}%]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    [
      {
        label: `[[${rest}%]]`,
        valueKey: rest,
        mistakeNote: `[[${rest}%]] je zbir preostala dva sektora, a ne traženih kategorija.`
      },
      {
        label: `[[${diff}%]]`,
        valueKey: diff,
        mistakeNote: `Procenti su oduzeti umesto sabrani ([[${Math.max(p1, p2)}% − ${Math.min(p1, p2)}%]]).`
      },
      {
        label: `[[${ans + 5}%]]`,
        valueKey: ans + 5,
        mistakeNote: `Proveri sabiranje: [[${p1}% + ${p2}% = ${ans}%]].`
      },
      ...(ans - 5 >= 5
        ? [
            {
              label: `[[${ans - 5}%]]`,
              valueKey: ans - 5,
              mistakeNote: `Proveri sabiranje: [[${p1}% + ${p2}% = ${ans}%]].`
            }
          ]
        : []),
      {
        label: `[[${ans + 10}%]]`,
        valueKey: ans + 10,
        mistakeNote: `Proveri sabiranje procenata na dijagramu: [[${p1}% + ${p2}% = ${ans}%]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_2, 'OP-B2-4'),
    topicId: TOPIC_2,
    archetype: 'OP-B2-4',
    kind: 'mc4',
    prompt: `${ctx.intro} ${ctx.askSum(ctx.items[i], ctx.items[j])}`,
    visual: {
      type: 'data-pie',
      title: ctx.title,
      slices,
      highlightIndices: [i, j],
      solutionValue: `${ans}%`
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: '%'
    },
    inputPlaceholder: '',
    hint: `Pročitaj procente za „${ctx.items[i].label}“ i „${ctx.items[j].label}“ na kružnom dijagramu, a zatim ih saberi.`,
    steps: [
      `Sa dijagrama očitavamo: ${ctx.items[i].label} — [[${p1}%]], ${ctx.items[j].label} — [[${p2}%]].`,
      `Sabiramo ta dva procenta: [[${p1}% + ${p2}% = ${ans}%]].`,
      `Tačan odgovor je [[${ans}%]].`
    ]
  };
}

/* ============================================================================
 * TEMA 3 (obrada-podataka:basic:3)
 * Upoređivanje podataka, pronalaženje najmanje i najveće vrednosti i njihove razlike
 * ============================================================================ */

const TOPIC_3 = 'obrada-podataka:basic:3';

const MINMAX_CONTEXTS_B3_1 = [
  {
    title: 'Akcija sakupljanja stare hartije',
    headers: ['Odeljenje', 'Masa ([[kg]])'],
    labels: ['[[V-1]]', '[[V-2]]', '[[V-3]]', '[[V-4]]'],
    unitSuffix: ' [[kg]]',
    askMax: 'U tabeli je prikazana masa stare hartije koju su sakupila četiri odeljenja. Koje odeljenje je sakupilo NAJVIŠE stare hartije?',
    askMin: 'U tabeli je prikazana masa stare hartije koju su sakupila četiri odeljenja. Koje odeljenje je sakupilo NAJMANJE stare hartije?'
  },
  {
    title: 'Posetioci gradskog muzeja',
    headers: ['Dan', 'Broj posetilaca'],
    labels: ['Četvrtak', 'Petak', 'Subota', 'Nedelja'],
    unitSuffix: '',
    askMax: 'U tabeli je prikazan broj posetilaca gradskog muzeja tokom četiri dana. Kog dana je muzej imao NAJVIŠE posetilaca?',
    askMin: 'U tabeli je prikazan broj posetilaca gradskog muzeja tokom četiri dana. Kog dana je muzej imao NAJMANJE posetilaca?'
  },
  {
    title: 'Biciklistički kilometri po mesecima',
    headers: ['Mesec', 'Pređeni put ([[km]])'],
    labels: ['Maj', 'Jun', 'Jul', 'Avgust'],
    unitSuffix: ' [[km]]',
    askMax: 'U tabeli je prikazano koliko kilometara je biciklistički klub prešao za četiri meseca. U kom mesecu je pređeno NAJVIŠE kilometara?',
    askMin: 'U tabeli je prikazano koliko kilometara je biciklistički klub prešao za četiri meseca. U kom mesecu je pređeno NAJMANJE kilometara?'
  }
];

// OP-B3-1 (mc4, data-table): Najveća ili najmanja vrednost među 4 strogo različita trocifrena broja (115..198)
function genOpB3_1() {
  const ctx = pick(MINMAX_CONTEXTS_B3_1);
  const mode = pick(['max', 'min']);
  const pool = Array.from({ length: 84 }, (_, i) => i + 115); // 115..198
  const vals = sampleDistinct(pool, 4);

  const extremeVal = mode === 'max' ? Math.max(...vals) : Math.min(...vals);
  const targetIdx = vals.indexOf(extremeVal);
  const targetLabel = ctx.labels[targetIdx];

  const distractorCandidates = ctx.labels
    .map((lbl, idx) => ({ lbl, idx, val: vals[idx] }))
    .filter((entry) => entry.idx !== targetIdx)
    .map((entry) => ({
      label: entry.lbl,
      valueKey: entry.idx,
      mistakeNote:
        mode === 'max'
          ? `Vrednost za ${entry.lbl} je [[${entry.val}]]${ctx.unitSuffix}, što je manje od [[${extremeVal}]]${ctx.unitSuffix} (${targetLabel}).`
          : `Vrednost za ${entry.lbl} je [[${entry.val}]]${ctx.unitSuffix}, što je veće od [[${extremeVal}]]${ctx.unitSuffix} (${targetLabel}).`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: targetLabel, valueKey: targetIdx },
    distractorCandidates
  );

  const rows = ctx.labels.map((lbl, idx) => [lbl, String(vals[idx])]);
  const sortedAsc = vals.slice().sort((a, b) => a - b);

  return {
    id: nextTaskId(TOPIC_3, 'OP-B3-1'),
    topicId: TOPIC_3,
    archetype: 'OP-B3-1',
    kind: 'mc4',
    prompt: mode === 'max' ? ctx.askMax : ctx.askMin,
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: ctx.title,
      headers: ctx.headers,
      rows,
      totalRowIndex: null,
      totalColIndex: null,
      highlightCells: [
        { row: targetIdx, col: 0 },
        { row: targetIdx, col: 1 }
      ],
      missingCell: null,
      solutionValue: null
    },
    options,
    correctOptionId,
    answer: {
      display: targetLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Uporedi sva četiri broja u drugoj koloni tabele i pronađi ${mode === 'max' ? 'najveći' : 'najmanji'}, pa pročitaj naziv u njegovom redu.`,
    steps: [
      `Poređajmo vrednosti iz tabele od najmanje ka najvećoj: [[${sortedAsc.join(' < ')}]].`,
      `${mode === 'max' ? 'Najveća' : 'Najmanja'} vrednost je [[${extremeVal}]]${ctx.unitSuffix}, i ona stoji u redu „${targetLabel}“.`,
      `Tačan odgovor je ${targetLabel}.`
    ]
  };
}

// OP-B3-2 (num, unit: '°C', data-line): Razlika najveće i najmanje dnevne temperature (Pon..Pet, bar 1 ekstremum nije Pon/Pet)
function genOpB3_2() {
  const days = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet'];
  const fullDays = ['ponedeljak', 'utorak', 'sredu', 'četvrtak', 'petak'];
  const evenTemps = [12, 14, 16, 18, 20, 22, 24, 26, 28];

  let vals;
  let minIdx;
  let maxIdx;

  for (let guard = 0; guard < 200; guard += 1) {
    // 5 različitih parnih temperatura garantuje jedinstven min i jedinstven max!
    vals = sampleDistinct(evenTemps, 5);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    minIdx = vals.indexOf(minV);
    maxIdx = vals.indexOf(maxV);
    const minInterior = minIdx >= 1 && minIdx <= 3;
    const maxInterior = maxIdx >= 1 && maxIdx <= 3;
    if ((minInterior || maxInterior) && maxV - minV >= 6) {
      break;
    }
  }

  const minVal = vals[minIdx];
  const maxVal = vals[maxIdx];
  const diff = maxVal - minVal;
  const yMax = Math.max(28, maxVal + 2);

  return {
    id: nextTaskId(TOPIC_3, 'OP-B3-2'),
    topicId: TOPIC_3,
    archetype: 'OP-B3-2',
    kind: 'num',
    prompt:
      'Na linijskom dijagramu prikazane su maksimalne dnevne temperature od ponedeljka do petka. Za koliko stepeni Celzijusa je najviša temperatura viša od najniže temperature te nedelje?',
    visual: {
      type: 'data-line',
      title: 'Dnevne temperature (ponedeljak–petak)',
      xLabel: 'Dan',
      yLabel: 'Temperatura ([[°C]])',
      yMin: 0,
      yMax,
      yStep: 2,
      unitSuffix: ' [[°C]]',
      points: days.map((d, idx) => ({ label: d, value: vals[idx] })),
      highlightIndices: [minIdx, maxIdx],
      solutionSpan: {
        minIndex: minIdx,
        maxIndex: maxIdx,
        diffText: `[[${diff} °C]]`
      }
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(diff)} °C]]`,
      numericValue: diff,
      unit: '°C'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Pronađi najvišu i najnižu tačku na celom dijagramu (ne gledaj samo ponedeljak i petak!), očitaj obe temperature i oduzmi manju od veće.',
    steps: [
      `Najviša temperatura zabeležena je u ${fullDays[maxIdx]} (${days[maxIdx]}) i iznosi [[${maxVal} °C]].`,
      `Najniža temperatura zabeležena je u ${fullDays[minIdx]} (${days[minIdx]}) i iznosi [[${minVal} °C]].`,
      `Razlika iznosi [[${maxVal} °C − ${minVal} °C = ${diff} °C]].`
    ]
  };
}

const DIFF_BAR_CONTEXTS_B3_3 = [
  {
    title: 'Prikupljene knjige za školsku biblioteku',
    yLabel: 'Broj knjiga',
    intro: 'Na stubičastom dijagramu prikazan je broj knjiga koje su odeljenja petog razreda sakupila za biblioteku.',
    askMore: (a, b) => `Za koliko knjiga je odeljenje ${a} sakupilo VIŠE od odeljenja ${b}?`,
    askLess: (a, b) => `Za koliko knjiga je odeljenje ${b} sakupilo MANJE od odeljenja ${a}?`
  },
  {
    title: 'Osvojeni poeni na školskom turniru',
    yLabel: 'Broj poena',
    intro: 'Na stubičastom dijagramu prikazan je broj poena koje su osvojila odeljenja petog razreda na turniru.',
    askMore: (a, b) => `Za koliko poena je odeljenje ${a} osvojilo VIŠE od odeljenja ${b}?`,
    askLess: (a, b) => `Za koliko poena je odeljenje ${b} osvojilo MANJE od odeljenja ${a}?`
  },
  {
    title: 'Prodate ulaznice za humanitarni bazar',
    yLabel: 'Broj ulaznica',
    intro: 'Na stubičastom dijagramu prikazan je broj prodatih ulaznica po odeljenjima petog razreda.',
    askMore: (a, b) => `Za koliko ulaznica je odeljenje ${a} prodalo VIŠE od odeljenja ${b}?`,
    askLess: (a, b) => `Za koliko ulaznica je odeljenje ${b} prodalo MANJE od odeljenja ${a}?`
  }
];

// OP-B3-3 (mc4, data-bar): Za koliko je jedna kategorija veća/manja od druge ([[V-1]]..[[V-4]], yStep ∈ {5, 10}, razlika >= 2 * yStep)
function genOpB3_3() {
  const ctx = pick(DIFF_BAR_CONTEXTS_B3_3);
  const labels = ['[[V-1]]', '[[V-2]]', '[[V-3]]', '[[V-4]]'];
  const yStep = pick([5, 10]);
  const multPool = yStep === 5 ? [2, 3, 4, 5, 6, 7, 8, 9] : [2, 3, 4, 5, 6, 7, 8];
  const vals = sampleDistinct(multPool, 4).map((m) => m * yStep);
  const yMax = Math.max(...vals) + yStep;

  // Izaberi par indeksa sa razlikom >= 2 * yStep
  const validPairs = [];
  for (let i = 0; i < 4; i += 1) {
    for (let j = i + 1; j < 4; j += 1) {
      if (Math.abs(vals[i] - vals[j]) >= 2 * yStep) {
        validPairs.push([i, j]);
      }
    }
  }
  const [pA, pB] = pick(validPairs);
  const highIdx = vals[pA] > vals[pB] ? pA : pB;
  const lowIdx = vals[pA] > vals[pB] ? pB : pA;
  const vHigh = vals[highIdx];
  const vLow = vals[lowIdx];
  const diff = vHigh - vLow;
  const mode = pick(['more', 'less']);

  const correctLabel = fmtInt(diff);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: diff },
    [
      {
        label: fmtInt(vHigh + vLow),
        valueKey: vHigh + vLow,
        mistakeNote: `Vrednosti su sabrane ([[${vHigh} + ${vLow}]]) umesto oduzete.`
      },
      {
        label: fmtInt(diff + yStep),
        valueKey: diff + yStep,
        mistakeNote: `Greška za jedan podeok ([[${yStep}]]): proveri očitavanje oba stuba.`
      },
      {
        label: fmtInt(diff - yStep),
        valueKey: diff - yStep,
        mistakeNote: `Greška za jedan podeok ([[${yStep}]]): proveri razliku [[${vHigh} − ${vLow} = ${diff}]].`
      },
      {
        label: fmtInt(vHigh),
        valueKey: vHigh,
        mistakeNote: `[[${vHigh}]] je samo vrednost za ${labels[highIdx]}, a traži se razlika.`
      }
    ]
  );

  const question =
    mode === 'more'
      ? ctx.askMore(labels[highIdx], labels[lowIdx])
      : ctx.askLess(labels[highIdx], labels[lowIdx]);

  return {
    id: nextTaskId(TOPIC_3, 'OP-B3-3'),
    topicId: TOPIC_3,
    archetype: 'OP-B3-3',
    kind: 'mc4',
    prompt: `${ctx.intro} ${question}`,
    visual: {
      type: 'data-bar',
      title: ctx.title,
      xLabel: 'Odeljenje',
      yLabel: ctx.yLabel,
      yMin: 0,
      yMax,
      yStep,
      unitSuffix: '',
      bars: labels.map((lbl, idx) => ({ label: lbl, value: vals[idx] })),
      highlightIndices: [highIdx, lowIdx],
      showValueLabelsOnSolution: true,
      companionTable: null
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: diff,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Očitaj vrednosti za odeljenja ${labels[highIdx]} i ${labels[lowIdx]}, pa od većeg broja oduzmi manji.`,
    steps: [
      `Sa dijagrama očitavamo: ${labels[highIdx]} ima [[${vHigh}]], a ${labels[lowIdx]} ima [[${vLow}]].`,
      `Razliku dobijamo oduzimanjem: [[${vHigh} − ${vLow} = ${diff}]].`,
      `Tačan odgovor je [[${fmtInt(diff)}]].`
    ]
  };
}

const STUDENT_NAMES_8 = ['Ana', 'Luka', 'Mina', 'Vuk', 'Sara', 'Filip', 'Tara', 'Marko'];

// OP-B3-4 (mc4, data-table): Prebrojavanje koliko od 8 učenika ima 'više od T' ili 'najmanje T' bodova
function genOpB3_4() {
  const threshold = pick([14, 15, 16, 17, 18]);
  const eqCount = pick([1, 2]);
  const strictMoreCount = pick([2, 3, 4]);
  const strictLessCount = 8 - eqCount - strictMoreCount; // uvek >= 2
  const mode = pick(['more_than', 'at_least']);

  const aboveVals = Array.from({ length: strictMoreCount }, () => randInt(threshold + 1, threshold + 5));
  const equalVals = Array.from({ length: eqCount }, () => threshold);
  const belowVals = Array.from({ length: strictLessCount }, () => randInt(threshold - 5, threshold - 1));

  const scores = shuffle([...aboveVals, ...equalVals, ...belowVals]);
  const names = shuffle(STUDENT_NAMES_8);
  const entries = names.map((name, idx) => ({
    name,
    score: scores[idx],
    qualifies: mode === 'more_than' ? scores[idx] > threshold : scores[idx] >= threshold
  }));

  const ans = mode === 'more_than' ? strictMoreCount : strictMoreCount + eqCount;
  const boundaryMistake = mode === 'more_than' ? strictMoreCount + eqCount : strictMoreCount;
  const complementMistake = 8 - ans;

  const fallbackPool = [1, 2, 3, 4, 5, 6, 7].filter(
    (n) => n !== ans && n !== boundaryMistake && n !== complementMistake
  );

  const distractorCandidates = [
    {
      label: fmtInt(boundaryMistake),
      valueKey: boundaryMistake,
      mistakeNote:
        mode === 'more_than'
          ? `„Više od [[${threshold}]]“ znači strogo više ([[> ${threshold}]]), pa se učenici sa tačno [[${threshold}]] bodova ne računaju.`
          : `„Najmanje [[${threshold}]]“ znači [[${threshold}]] ili više ([[≥ ${threshold}]]), pa se i učenici sa tačno [[${threshold}]] bodova računaju.`
    },
    ...(complementMistake >= 1 && complementMistake <= 7
      ? [
          {
            label: fmtInt(complementMistake),
            valueKey: complementMistake,
            mistakeNote: `Prebrojani su učenici koji NE ispunjavaju uslov umesto onih koji ga ispunjavaju.`
          }
        ]
      : []),
    ...fallbackPool.map((n) => ({
      label: fmtInt(n),
      valueKey: n,
      mistakeNote: `Pažljivo proveri bodove svih osam učenika u tabeli i prebroj ponovo.`
    }))
  ];

  const correctLabel = fmtInt(ans);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    distractorCandidates
  );

  // Kompaktna 4-kolonska tabela (4 reda × 2 para učenika) + isticanje kvalifikovanih
  const rows = [];
  const highlightCells = [];
  for (let r = 0; r < 4; r += 1) {
    const left = entries[r];
    const right = entries[r + 4];
    rows.push([left.name, String(left.score), right.name, String(right.score)]);
    if (left.qualifies) {
      highlightCells.push({ row: r, col: 0 }, { row: r, col: 1 });
    }
    if (right.qualifies) {
      highlightCells.push({ row: r, col: 2 }, { row: r, col: 3 });
    }
  }

  const qualifyingList = entries
    .filter((e) => e.qualifies)
    .map((e) => `${e.name} ([[${e.score}]])`)
    .join(', ');

  const conditionText =
    mode === 'more_than'
      ? `VIŠE OD [[${threshold}]] bodova`
      : `NAJMANJE [[${threshold}]] bodova`;

  return {
    id: nextTaskId(TOPIC_3, 'OP-B3-4'),
    topicId: TOPIC_3,
    archetype: 'OP-B3-4',
    kind: 'mc4',
    prompt: `U tabeli je prikazan broj bodova koje je osmoro učenika osvojilo na testu. Koliko učenika ima ${conditionText}?`,
    visual: {
      type: 'data-table',
      variant: 'grid-scores',
      title: 'Rezultati testa (broj bodova)',
      headers: ['Učenik', 'Bodovi', 'Učenik', 'Bodovi'],
      rows,
      totalRowIndex: null,
      totalColIndex: null,
      highlightCells,
      missingCell: null,
      solutionValue: null
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: '',
    hint:
      mode === 'more_than'
        ? `Pazi na reči „više od [[${threshold}]]“: traže se samo bodovi strogo veći od [[${threshold}]] (dakle [[${threshold}]] se NE računa).`
        : `Pazi na reči „najmanje [[${threshold}]]“: računaju se svi koji imaju [[${threshold}]] ili više bodova (dakle i [[${threshold}]] se računa).`,
    steps: [
      mode === 'more_than'
        ? `Tražimo sve učenike čiji je broj bodova strogo veći od [[${threshold}]] (tačno [[${threshold}]] se ne ubraja).`
        : `Tražimo sve učenike čiji je broj bodova veći ili jednak [[${threshold}]] (ubraja se i tačno [[${threshold}]]).`,
      `Uslov ispunjavaju: ${qualifyingList}.`,
      `Ukupno ima [[${ans}]] ${pluralSr(ans, 'učenik', 'učenika', 'učenika')}.`
    ]
  };
}

/* ============================================================================
 * TEMA 4 (obrada-podataka:basic:4)
 * Izračunavanje aritmetičke sredine (proseka) malog skupa brojeva
 * ============================================================================ */

const TOPIC_4 = 'obrada-podataka:basic:4';

// Kurirani raznovrsni skupovi ocena (1..5) sa celim prosekom za n = 4 i n = 5 (nikad sve iste)
const GRADE_INT_SETS_B4_1 = [
  [3, 5, 4, 4],
  [2, 4, 3, 3],
  [5, 3, 5, 3],
  [4, 2, 5, 5],
  [2, 5, 3, 2],
  [4, 3, 5, 4],
  [3, 4, 5, 4, 4],
  [2, 3, 4, 5, 1],
  [5, 4, 5, 3, 3],
  [2, 4, 3, 2, 4],
  [5, 5, 4, 3, 3],
  [1, 3, 2, 2, 2]
];

// OP-B4-1 (num, data-table): Aritmetička sredina 4 ili 5 brojeva sa celim rezultatom (čista 1-redna traka)
function genOpB4_1() {
  const variant = pick(['grades', 'points', 'laps']);

  if (variant === 'grades') {
    const vals = shuffle(pick(GRADE_INT_SETS_B4_1));
    const n = vals.length;
    const sum = vals.reduce((acc, v) => acc + v, 0);
    const mean = sum / n;
    const headers = vals.map((_, i) => `${i + 1}. ocena`);

    return {
      id: nextTaskId(TOPIC_4, 'OP-B4-1'),
      topicId: TOPIC_4,
      archetype: 'OP-B4-1',
      kind: 'num',
      prompt: `U tabeli su prikazane ocene jednog učenika iz matematike. Izračunaj aritmetičku sredinu (prosek) ovih ${n === 4 ? 'četiri' : 'pet'} ocena.`,
      visual: {
        type: 'data-table',
        variant: 'compact-strip',
        title: 'Ocene iz matematike',
        headers,
        rows: [vals.map(String)],
        totalRowIndex: null,
        totalColIndex: null,
        highlightCells: [],
        missingCell: null,
        solutionValue: null
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(mean),
        numericValue: mean,
        unit: '',
        acceptedUnits: ['ocena']
      },
      inputPlaceholder: 'Upiši broj...',
      hint: `Saberi sve ocene iz tabele, a zatim zbir podeli njihovim brojem ([[${n}]]).`,
      steps: [
        `Prvo izračunamo zbir svih [[${n}]] ocena: [[${vals.join(' + ')} = ${sum}]].`,
        `Zatim dobijeni zbir podelimo brojem podataka ([[${n}]]): [[${sum} : ${n} = ${mean}]].`,
        `Aritmetička sredina (prosek) iznosi [[${fmtInt(mean)}]].`
      ]
    };
  }

  // Bodovi ili krugovi na treningu (n = 4 ili 5, ceo prosek, bar 3 različita)
  const n = pick([4, 5]);
  const targetMean = variant === 'points' ? randInt(10, 16) : randInt(6, 12);
  const offsetSets4 = [
    [-3, -1, 1, 3],
    [-4, -1, 2, 3],
    [-2, 0, -1, 3],
    [-3, 1, 0, 2],
    [-4, 2, -1, 3]
  ];
  const offsetSets5 = [
    [-3, -1, 0, 1, 3],
    [-4, -1, 1, 2, 2],
    [-2, -1, 0, 1, 2],
    [-3, 0, 1, 1, 1],
    [-4, -2, 1, 2, 3]
  ];
  const offsets = shuffle(pick(n === 4 ? offsetSets4 : offsetSets5));
  const vals = offsets.map((d) => targetMean + d);
  const sum = vals.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;

  const isPoints = variant === 'points';
  const headers = isPoints
    ? vals.map((_, i) => `${i + 1}. partija`)
    : ['Pon', 'Uto', 'Sre', 'Čet', 'Pet'].slice(0, n);

  return {
    id: nextTaskId(TOPIC_4, 'OP-B4-1'),
    topicId: TOPIC_4,
    archetype: 'OP-B4-1',
    kind: 'num',
    prompt: isPoints
      ? `U tabeli je prikazan broj bodova koje je Miloš osvojio u ${n === 4 ? 'četiri' : 'pet'} partija igre. Izračunaj prosečan broj bodova po partiji.`
      : `U tabeli je prikazan broj krugova koje je Jana istrčala tokom ${n === 4 ? 'četiri' : 'pet'} dana treninga. Izračunaj prosečan broj istrčanih krugova dnevno.`,
    visual: {
      type: 'data-table',
      variant: 'compact-strip',
      title: isPoints ? 'Osvojeni bodovi po partijama' : 'Istrčani krugovi na treningu',
      headers,
      rows: [vals.map(String)],
      totalRowIndex: null,
      totalColIndex: null,
      highlightCells: [],
      missingCell: null,
      solutionValue: null
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(mean),
      numericValue: mean,
      unit: '',
      acceptedUnits: [isPoints ? 'bodova' : 'krugova']
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Saberi sve brojeve iz tabele, a zatim dobijeni zbir podeli sa [[${n}]].`,
    steps: [
      `Izračunamo zbir svih [[${n}]] podataka: [[${vals.join(' + ')} = ${sum}]].`,
      `Podelimo zbir sa [[${n}]]: [[${sum} : ${n} = ${mean}]].`,
      `Aritmetička sredina (prosek) iznosi [[${fmtInt(mean)}]].`
    ]
  };
}

// Skupovi od 4 ocene iz {1..5} čiji je zbir S = 4k + 2 (rezultat tačno k,5)
const GRADE_HALF_SETS_B4_2 = [
  [4, 5, 4, 5], // 18 -> 4,5
  [3, 5, 5, 5], // 18 -> 4,5
  [3, 4, 3, 4], // 14 -> 3,5
  [2, 3, 4, 5], // 14 -> 3,5
  [2, 4, 4, 4], // 14 -> 3,5
  [5, 3, 3, 3], // 14 -> 3,5
  [2, 2, 3, 3], // 10 -> 2,5
  [1, 2, 3, 4], // 10 -> 2,5
  [1, 3, 3, 3]  // 10 -> 2,5
];

// OP-B4-2 (mc4, data-table): Aritmetička sredina 4 broja sa rezultatom tačno ',5' (S = 4k + 2)
function genOpB4_2() {
  const variant = pick(['grades', 'temps']);

  if (variant === 'grades') {
    const vals = shuffle(pick(GRADE_HALF_SETS_B4_2));
    const sum = vals[0] + vals[1] + vals[2] + vals[3];
    const k = Math.floor(sum / 4); // sum = 4*k + 2
    const ansText = `${fmtInt(k)},5`;
    const correctLabel = `[[${ansText}]]`;

    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: `${k}_5` },
      [
        {
          label: `[[${fmtInt(k)}]]`,
          valueKey: `${k}_0`,
          mistakeNote: `Pri deljenju [[${sum} : 4]] ostaje ostatak [[2]], pa je rezultat [[${k},5]], a ne ceo broj [[${k}]].`
        },
        {
          label: `[[${fmtInt(k + 1)}]]`,
          valueKey: `${k + 1}_0`,
          mistakeNote: `Za prosek [[${k + 1}]] zbir četiri ocene morao bi biti [[${4 * (k + 1)}]], a ovde je [[${sum}]].`
        },
        {
          label: `[[${fmtInt(k)},2]]`,
          valueKey: `${k}_2`,
          mistakeNote: `Ostatak [[2]] pri deljenju sa [[4]] iznosi [[2/4 = 0,5]], a ne [[0,2]].`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_4, 'OP-B4-2'),
      topicId: TOPIC_4,
      archetype: 'OP-B4-2',
      kind: 'mc4',
      prompt: 'U tabeli su prikazane četiri ocene iz geografije. Kolika je aritmetička sredina (prosek) ovih ocena?',
      visual: {
        type: 'data-table',
        variant: 'compact-strip',
        title: 'Ocene iz geografije',
        headers: ['1. ocena', '2. ocena', '3. ocena', '4. ocena'],
        rows: [vals.map(String)],
        totalRowIndex: null,
        totalColIndex: null,
        highlightCells: [],
        missingCell: null,
        solutionValue: null
      },
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: { num: 2 * k + 1, den: 2 },
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Saberi sve četiri ocene i podeli zbir sa [[4]]. Seti se da je ostatak [[2]] podeljen sa [[4]] jednak [[0,5]].',
      steps: [
        `Izračunamo zbir sve četiri ocene: [[${vals.join(' + ')} = ${sum}]].`,
        `Podelimo zbir brojem ocena ([[4]]): [[${sum} : 4 = ${ansText}]].`,
        `Aritmetička sredina iznosi [[${ansText}]].`
      ]
    };
  }

  // Podvarijanta B: 4 dnevne temperature u °C sa zbirom S = 4k + 2
  const k = randInt(14, 21);
  const offsetSets = [
    [-2, 0, 1, 3],
    [-3, 0, 2, 3],
    [-2, -1, 2, 3],
    [-3, 1, 1, 3],
    [-1, 0, 1, 2]
  ];
  const offsets = shuffle(pick(offsetSets));
  const vals = offsets.map((d) => k + d);
  const sum = vals[0] + vals[1] + vals[2] + vals[3]; // 4*k + 2
  const ansText = `${fmtInt(k)},5`;
  const correctLabel = `[[${ansText} °C]]`;

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `${k}_5` },
    [
      {
        label: `[[${fmtInt(k)} °C]]`,
        valueKey: `${k}_0`,
        mistakeNote: `Pri deljenju [[${sum} : 4]] ostaje ostatak [[2]], pa je prosek [[${ansText} °C]], a ne [[${k} °C]].`
      },
      {
        label: `[[${fmtInt(k + 1)} °C]]`,
        valueKey: `${k + 1}_0`,
        mistakeNote: `Za prosek [[${k + 1} °C]] zbir četiri temperature bi bio [[${4 * (k + 1)}]], a zbir je [[${sum}]].`
      },
      {
        label: `[[${fmtInt(k)},2 °C]]`,
        valueKey: `${k}_2`,
        mistakeNote: `Ostatak [[2]] pri deljenju sa [[4]] je [[2/4 = 0,5]], a ne [[0,2]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_4, 'OP-B4-2'),
    topicId: TOPIC_4,
    archetype: 'OP-B4-2',
    kind: 'mc4',
    prompt:
      'U tabeli su prikazane dnevne temperature vazduha izmerene tokom četiri dana. Kolika je prosečna temperatura za ova četiri dana?',
    visual: {
      type: 'data-table',
      variant: 'compact-strip',
      title: 'Dnevne temperature ([[°C]])',
      headers: ['Pon', 'Uto', 'Sre', 'Čet'],
      rows: [vals.map((v) => `${v} [[°C]]`)],
      totalRowIndex: null,
      totalColIndex: null,
      highlightCells: [],
      missingCell: null,
      solutionValue: null
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: { num: 2 * k + 1, den: 2 },
      unit: '°C'
    },
    inputPlaceholder: '',
    hint: 'Saberi sve četiri temperature iz tabele, a zatim zbir podeli sa [[4]].',
    steps: [
      `Izračunamo zbir sve četiri temperature: [[${vals.join(' + ')} = ${sum}]].`,
      `Podelimo zbir sa brojem dana ([[4]]): [[${sum} : 4 = ${ansText}]].`,
      `Prosečna temperatura za ova četiri dana iznosi [[${ansText} °C]].`
    ]
  };
}

// Četvorke višekratnika od 5 (bar 3 različite) sa tačnim zbirom S ∈ {40, 60, 80}
const BAR_MEAN_TUPLES_B4_3 = {
  40: [
    [5, 10, 10, 15],
    [5, 5, 10, 20],
    [5, 10, 15, 10],
    [5, 15, 15, 5]
  ],
  60: [
    [5, 15, 15, 25],
    [10, 10, 15, 25],
    [10, 15, 15, 20],
    [5, 10, 20, 25],
    [10, 10, 20, 20]
  ],
  80: [
    [10, 15, 25, 30],
    [10, 20, 20, 30],
    [15, 15, 20, 30],
    [10, 20, 25, 25],
    [15, 20, 20, 25]
  ]
};

const BAR_MEAN_CONTEXTS_B4_3 = [
  {
    title: 'Rešeni zadaci od ponedeljka do četvrtka',
    yLabel: 'Broj zadataka',
    prompt:
      'Na stubičastom dijagramu prikazan je broj zadataka koje je Petar rešio tokom četiri dana. Koliko zadataka je Petar rešavao PROSEČNO dnevno?'
  },
  {
    title: 'Prodate knjige u knjižari',
    yLabel: 'Broj knjiga',
    prompt:
      'Na stubičastom dijagramu prikazan je broj knjiga prodatih u školskoj knjižari od ponedeljka do četvrtka. Koliki je prosečan broj prodatih knjiga dnevno?'
  }
];

// OP-B4-3 (mc4, data-bar): Aritmetička sredina 4 vrednosti sa stubičastog dijagrama (yStep: 5, S ∈ {40, 60, 80}, distraktori S/5, S/2, S)
function genOpB4_3() {
  const ctx = pick(BAR_MEAN_CONTEXTS_B4_3);
  const totalS = pick([40, 60, 80]);
  const vals = shuffle(pick(BAR_MEAN_TUPLES_B4_3[totalS]));
  const mean = totalS / 4; // 10, 15 ili 20
  const dDiv5 = totalS / 5; // 8, 12 ili 16
  const dDiv2 = totalS / 2; // 20, 30 ili 40
  const dSumOnly = totalS; // 40, 60 ili 80
  const yMax = Math.max(...vals) + 5;
  const days = ['Pon', 'Uto', 'Sre', 'Čet'];

  const correctLabel = fmtInt(mean);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: mean },
    [
      {
        label: fmtInt(dDiv5),
        valueKey: dDiv5,
        mistakeNote: `Zbir [[${totalS}]] je podeljen sa [[5]] umesto sa [[4]] (na dijagramu su prikazana četiri dana).`
      },
      {
        label: fmtInt(dDiv2),
        valueKey: dDiv2,
        mistakeNote: `Zbir [[${totalS}]] je podeljen sa [[2]] umesto sa brojem dana ([[4]]).`
      },
      {
        label: fmtInt(dSumOnly),
        valueKey: dSumOnly,
        mistakeNote: `[[${totalS}]] je samo ukupan zbir za četiri dana — za prosek ga treba podeliti sa [[4]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_4, 'OP-B4-3'),
    topicId: TOPIC_4,
    archetype: 'OP-B4-3',
    kind: 'mc4',
    prompt: ctx.prompt,
    visual: {
      type: 'data-bar',
      title: ctx.title,
      xLabel: 'Dan',
      yLabel: ctx.yLabel,
      yMin: 0,
      yMax,
      yStep: 5,
      unitSuffix: '',
      bars: days.map((d, idx) => ({ label: d, value: vals[idx] })),
      highlightIndices: [0, 1, 2, 3],
      showValueLabelsOnSolution: true,
      companionTable: null
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: mean,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Prvo očitaj vrednosti sva četiri stuba, saberi ih da dobiješ ukupan zbir, pa zbir podeli sa [[4]].',
    steps: [
      `Sa dijagrama očitavamo vrednosti: Pon — [[${vals[0]}]], Uto — [[${vals[1]}]], Sre — [[${vals[2]}]], Čet — [[${vals[3]}]].`,
      `Sabiramo sve četiri vrednosti: [[${vals.join(' + ')} = ${totalS}]].`,
      `Podelimo ukupan zbir brojem dana ([[4]]): [[${totalS} : 4 = ${mean}]].`,
      `Prosečna vrednost iznosi [[${fmtInt(mean)}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 5 (obrada-podataka:basic:5)
 * Povezivanje podataka iz tabele sa odgovarajućim grafičkim prikazom
 * ============================================================================ */

const TOPIC_5 = 'obrada-podataka:basic:5';

const MATCH_BAR_CONTEXTS_B5_1 = [
  {
    title: 'Broj prodatih karata po danima',
    tableHeaders: ['Dan', 'Broj karata'],
    xLabels: ['Pon', 'Uto', 'Sre', 'Čet'],
    yLabel: 'Broj karata',
    prompt: 'Koji od ponuđenih stubičastih dijagrama tačno predstavlja podatke iz tabele?'
  },
  {
    title: 'Osvojeni bodovi po odeljenjima',
    tableHeaders: ['Odeljenje', 'Bodovi'],
    xLabels: ['[[V-1]]', '[[V-2]]', '[[V-3]]', '[[V-4]]'],
    yLabel: 'Bodovi',
    prompt: 'Koji od ponuđenih stubičastih dijagrama tačno prikazuje bodove odeljenja iz tabele?'
  }
];

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, idx) => v === b[idx]);
}

// OP-B5-1 (mc4, data-match-bars): Tabela 4 kategorije + 2×2 mini stubičasti dijagrami (A, B, V, G), identična y-skala (0..30, korak 5)
function genOpB5_1() {
  const ctx = pick(MATCH_BAR_CONTEXTS_B5_1);
  const fullSet = [5, 10, 15, 20, 25];
  const shuffledSet = shuffle(fullSet);
  const correctVals = shuffledSet.slice(0, 4);
  const unusedVal = shuffledSet[4];

  // Distraktor 1: zamena prva dva stuba (pošto su sve 4 vrednosti različiti višekratnici od 5, maxDelta >= 5)
  const dSwap01 = [correctVals[1], correctVals[0], correctVals[2], correctVals[3]];
  // Distraktor 2: zamena poslednja dva stuba (garantovano različit od dSwap01 i od correctVals!)
  const dSwap23 = [correctVals[0], correctVals[1], correctVals[3], correctVals[2]];
  // Distraktor 3: zamena jednog stuba neiskorišćenom vrednošću iz {5..25} (garantovano različit od svih permutacija!)
  const altIdx = randInt(0, 3);
  const dHeightShift = correctVals.slice();
  dHeightShift[altIdx] = unusedVal;

  const rawVariants = [
    {
      values: correctVals,
      isCorrect: true,
      mistakeNote: null
    },
    {
      values: dSwap01,
      isCorrect: false,
      mistakeNote: `Na ovom dijagramu zamenjene su vrednosti za ${ctx.xLabels[0]} i ${ctx.xLabels[1]}.`
    },
    {
      values: dSwap23,
      isCorrect: false,
      mistakeNote: `Na ovom dijagramu zamenjene su vrednosti za ${ctx.xLabels[2]} i ${ctx.xLabels[3]}.`
    },
    {
      values: dHeightShift,
      isCorrect: false,
      mistakeNote: `Na ovom dijagramu stub za ${ctx.xLabels[altIdx]} ima visinu [[${unusedVal}]] umesto [[${correctVals[altIdx]}]].`
    }
  ];

  // Uniformno izmešaj 4 dijagrama pa dodeli bedževe A, B, V, G redom (BEZ [[...]] da se preslove u А, Б, В, Г!)
  const badges = ['A', 'B', 'V', 'G'];
  const arranged = shuffle(rawVariants).map((item, idx) => ({
    ...item,
    badge: badges[idx]
  }));

  const correctItem = arranged.find((item) => item.isCorrect);
  const { options, correctOptionId } = buildBadgeMc4Options(arranged);

  const tableRows = ctx.xLabels.map((lbl, idx) => [lbl, String(correctVals[idx])]);

  return {
    id: nextTaskId(TOPIC_5, 'OP-B5-1'),
    topicId: TOPIC_5,
    archetype: 'OP-B5-1',
    kind: 'mc4',
    prompt: ctx.prompt,
    visual: {
      type: 'data-match-bars',
      title: ctx.title,
      table: {
        title: ctx.title,
        headers: ctx.tableHeaders,
        rows: tableRows
      },
      xLabels: ctx.xLabels,
      yMin: 0,
      yMax: 30,
      yStep: 5,
      yLabel: ctx.yLabel,
      charts: arranged.map((item) => ({
        badge: item.badge,
        values: item.values
      })),
      correctBadge: correctItem.badge
    },
    options,
    correctOptionId,
    answer: {
      display: `Dijagram ${correctItem.badge}`,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Uporedi vrednost iz tabele za svaku kategoriju redom (${ctx.xLabels.join(', ')}) sa visinom odgovarajućeg stuba na sva četiri dijagrama.`,
    steps: [
      `Iz tabele čitamo redom vrednosti: ${ctx.xLabels.map((l, i) => `${l} = [[${correctVals[i]}]]`).join(', ')}.`,
      `Proverom visine sva četiri stuba vidimo da jedino Dijagram ${correctItem.badge} tačno odgovara svim podacima iz tabele.`,
      `Tačan odgovor je Dijagram ${correctItem.badge}.`
    ]
  };
}

// Tačne trojke procenata za OP-B5-2 + 3 unapred proverena distraktora (svi zbir 100%, min >= 10%, maxDelta >= 15% od tačnog i međusobno)
const MATCH_PIE_TEMPLATES_B5_2 = [
  {
    correct: [50, 35, 15],
    distractors: [
      { values: [35, 50, 15], reason: 'zamenjena su prva dva sektora (najveći sektor je pogrešne boje)' },
      { values: [35, 15, 50], reason: 'polovina kruga ([[50%]]) dodeljena je pogrešnoj kategoriji' },
      { values: [35, 35, 30], reason: 'sva tri sektora su skoro jednaka umesto da jedan zauzima tačno polovinu kruga' }
    ]
  },
  {
    correct: [50, 30, 20],
    distractors: [
      { values: [30, 50, 20], reason: 'zamenjena su prva dva sektora (polovina kruga pripada pogrešnoj kategoriji)' },
      { values: [20, 30, 50], reason: 'polovina kruga ([[50%]]) dodeljena je najmanjoj kategoriji iz tabele' },
      { values: [70, 20, 10], reason: 'najveći sektor zauzima mnogo više od polovine kruga ([[70%]] umesto [[50%]])' }
    ]
  },
  {
    correct: [60, 25, 15],
    distractors: [
      { values: [25, 60, 15], reason: 'najveći sektor ([[60%]]) dodeljen je pogrešnoj kategoriji' },
      { values: [40, 40, 20], reason: 'dva sektora su jednake veličine (po [[40%]]), što ne odgovara tabeli' },
      { values: [25, 15, 60], reason: 'najveći i najmanji sektor su zamenjeni' }
    ]
  },
  {
    correct: [50, 40, 10],
    distractors: [
      { values: [10, 40, 50], reason: 'najveći ([[50%]]) i najmanji ([[10%]]) sektor su zamenjeni' },
      { values: [70, 20, 10], reason: 'najveći sektor zauzima mnogo više od polovine kruga' },
      { values: [35, 35, 30], reason: 'sektori su približno jednaki umesto [[50%]], [[40%]] i [[10%]]' }
    ]
  }
];

const MATCH_PIE_CONTEXTS_B5_2 = [
  {
    title: 'Omiljeni ukus sladoleda',
    headers: ['Ukus', 'Udeo'],
    categories: ['Čokolada', 'Vanila', 'Jagoda']
  },
  {
    title: 'Izbor za jednodnevni izlet',
    headers: ['Destinacija', 'Udeo'],
    categories: ['Planina', 'Muzej', 'Jezero']
  },
  {
    title: 'Omiljeni žanr knjiga',
    headers: ['Žanr', 'Udeo'],
    categories: ['Avantura', 'Fantastika', 'Komedija']
  },
  {
    title: 'Način dolaska u školu',
    headers: ['Prevoz', 'Udeo'],
    categories: ['Pešice', 'Autobusom', 'Biciklom']
  }
];

// OP-B5-2 (mc4, data-match-pies): 3-redna tabela sa bojama (colorIndex 0,1,2) + 2×2 mini kružni dijagrami (A, B, V, G)
function genOpB5_2() {
  const ctx = pick(MATCH_PIE_CONTEXTS_B5_2);
  const tpl = pick(MATCH_PIE_TEMPLATES_B5_2);

  // Permutuj dodelu procenata kategorijama 0, 1, 2 (ista permutacija za tačan i distraktore čuva maxDelta >= 15%!)
  const perm = shuffle([0, 1, 2]);
  const applyPerm = (arr) => [arr[perm[0]], arr[perm[1]], arr[perm[2]]];

  const correctPcts = applyPerm(tpl.correct);
  const maxPct = Math.max(...correctPcts);
  const maxCatIdx = correctPcts.indexOf(maxPct);
  const minPct = Math.min(...correctPcts);
  const minCatIdx = correctPcts.indexOf(minPct);

  const rawVariants = [
    {
      percents: correctPcts,
      isCorrect: true,
      mistakeNote: null
    },
    ...tpl.distractors.map((d) => ({
      percents: applyPerm(d.values),
      isCorrect: false,
      mistakeNote: `Na ovom dijagramu odnos veličina sektora ne odgovara tabeli (${d.reason}).`
    }))
  ];

  const badges = ['A', 'B', 'V', 'G'];
  const arranged = shuffle(rawVariants).map((item, idx) => ({
    ...item,
    badge: badges[idx]
  }));

  const correctItem = arranged.find((item) => item.isCorrect);
  const { options, correctOptionId } = buildBadgeMc4Options(arranged);

  return {
    id: nextTaskId(TOPIC_5, 'OP-B5-2'),
    topicId: TOPIC_5,
    archetype: 'OP-B5-2',
    kind: 'mc4',
    prompt:
      'U tabeli su prikazani procenti odgovora učenika u anketi. Koji kružni dijagram tačno predstavlja podatke iz tabele?',
    visual: {
      type: 'data-match-pies',
      title: ctx.title,
      table: {
        title: ctx.title,
        headers: ctx.headers,
        rows: ctx.categories.map((cat, idx) => ({
          label: cat,
          value: `[[${correctPcts[idx]}%]]`,
          colorIndex: idx
        }))
      },
      charts: arranged.map((item) => ({
        badge: item.badge,
        slices: item.percents.map((pct, idx) => ({
          percent: pct,
          colorIndex: idx
        }))
      })),
      correctBadge: correctItem.badge
    },
    options,
    correctOptionId,
    answer: {
      display: `Dijagram ${correctItem.badge}`,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Prvo pogledaj koja kategorija ima najveći procenat ([[${maxPct}%]] — ${ctx.categories[maxCatIdx]}) i koja najmanji ([[${minPct}%]] — ${ctx.categories[minCatIdx]}), pa uporedi veličinu obojenih sektora na dijagramima.`,
    steps: [
      `Iz tabele vidimo da najveći udeo ima „${ctx.categories[maxCatIdx]}“ ([[${maxPct}%]]${maxPct === 50 ? ', tačno polovina kruga' : ', više od polovine kruga'}), a najmanji „${ctx.categories[minCatIdx]}“ ([[${minPct}%]]).`,
      `Proverom boja i veličina sva tri sektora utvrđujemo da tabeli tačno odgovara jedino Dijagram ${correctItem.badge}.`,
      `Tačan odgovor je Dijagram ${correctItem.badge}.`
    ]
  };
}

const COMP_STUDENTS_B5_3 = [
  { name: 'Ana', acc: 'Anu', female: true },
  { name: 'Luka', acc: 'Luku', female: false },
  { name: 'Mina', acc: 'Minu', female: true },
  { name: 'Vuk', acc: 'Vuka', female: false }
];

const COMP_CONTEXTS_B5_3 = [
  {
    title: 'Osvojeni poeni na školskom kvizu',
    yLabel: 'Broj poena',
    tableHeaders: ['Učenik', 'Broj poena'],
    acceptedUnits: ['poena'],
    prompt: (student) =>
      `Podaci sa stubičastog dijagrama preneti su u tabelu, ali je jedno polje ostalo nepopunjeno. Koji broj treba upisati umesto znaka pitanja (?) za ${student.female ? 'učenicu' : 'učenika'} ${student.acc}?`
  },
  {
    title: 'Tačno rešeni zadaci na pripremi',
    yLabel: 'Broj zadataka',
    tableHeaders: ['Učenik', 'Broj zadataka'],
    acceptedUnits: ['zadataka'],
    prompt: (student) =>
      `Podaci sa stubičastog dijagrama preneti su u tabelu. Na osnovu dijagrama, koji broj treba upisati umesto znaka pitanja (?) za ${student.female ? 'učenicu' : 'učenika'} ${student.acc}?`
  }
];

// OP-B5-3 (num, data-bar sa companionTable): Stubičasti dijagram 4 učenika + tabela sa izmešanim redosledom i jednim '?'
function genOpB5_3() {
  const ctx = pick(COMP_CONTEXTS_B5_3);
  const yStep = pick([2, 5]);
  const multPool = yStep === 2 ? [3, 4, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6, 7, 8];
  const vals = sampleDistinct(multPool, 4).map((m) => m * yStep);
  const yMax = Math.max(...vals) + yStep;

  // Napravi redosled imena u tabeli koji je garantovano različit od redosleda na dijagramu [0, 1, 2, 3]
  let tableOrder = shuffle([0, 1, 2, 3]);
  if (arraysEqual(tableOrder, [0, 1, 2, 3])) {
    tableOrder = [2, 0, 3, 1];
  }

  const missTableRow = randInt(0, 3);
  const missStudentIdx = tableOrder[missTableRow];
  const missStudent = COMP_STUDENTS_B5_3[missStudentIdx];
  const missName = missStudent.name;
  const ans = vals[missStudentIdx];

  const tableRows = tableOrder.map((studentIdx, rowIdx) => [
    COMP_STUDENTS_B5_3[studentIdx].name,
    rowIdx === missTableRow ? '?' : String(vals[studentIdx])
  ]);

  const promptText = ctx.prompt(missStudent);

  return {
    id: nextTaskId(TOPIC_5, 'OP-B5-3'),
    topicId: TOPIC_5,
    archetype: 'OP-B5-3',
    kind: 'num',
    prompt: promptText,
    visual: {
      type: 'data-bar',
      title: ctx.title,
      xLabel: 'Učenik',
      yLabel: ctx.yLabel,
      yMin: 0,
      yMax,
      yStep,
      unitSuffix: '',
      bars: COMP_STUDENTS_B5_3.map((student, idx) => ({ label: student.name, value: vals[idx] })),
      highlightIndices: [missStudentIdx],
      showValueLabelsOnSolution: true,
      companionTable: {
        title: 'Tabela podataka',
        headers: ctx.tableHeaders,
        rows: tableRows,
        missingCell: { row: missTableRow, col: 1 },
        solutionValue: String(ans)
      }
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(ans),
      numericValue: ans,
      unit: '',
      acceptedUnits: ctx.acceptedUnits
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Pažljivo proveri ime pored znaka pitanja („${missName}“), jer redosled imena u tabeli nije isti kao na dijagramu, pa očitaj visinu odgovarajućeg stuba.`,
    steps: [
      `U tabeli znak pitanja (?) stoji u redu „${missName}“.`,
      `Na stubičastom dijagramu pronalazimo stub označen sa „${missName}“ i očitavamo njegovu visinu na uspravnoj osi: [[${fmtInt(ans)}]].`,
      `Umesto znaka pitanja (?) treba upisati [[${fmtInt(ans)}]].`
    ]
  };
}

/* ============================================================================
 * MAPA GENERATORA I REGISTRACIJA (5 tema × 18 arhetipova)
 * ============================================================================ */

export const OBRADA_BASIC_GENERATORS = {
  [TOPIC_1]: [
    { id: 'obrada-basic-B1-1', archetype: 'OP-B1-1', kind: 'mc4', generate: genOpB1_1 },
    { id: 'obrada-basic-B1-2', archetype: 'OP-B1-2', kind: 'num', generate: genOpB1_2 },
    { id: 'obrada-basic-B1-3', archetype: 'OP-B1-3', kind: 'num', generate: genOpB1_3 },
    { id: 'obrada-basic-B1-4', archetype: 'OP-B1-4', kind: 'mc4', generate: genOpB1_4 }
  ],
  [TOPIC_2]: [
    { id: 'obrada-basic-B2-1', archetype: 'OP-B2-1', kind: 'mc4', generate: genOpB2_1 },
    { id: 'obrada-basic-B2-2', archetype: 'OP-B2-2', kind: 'num', generate: genOpB2_2 },
    { id: 'obrada-basic-B2-3', archetype: 'OP-B2-3', kind: 'mc4', generate: genOpB2_3 },
    { id: 'obrada-basic-B2-4', archetype: 'OP-B2-4', kind: 'mc4', generate: genOpB2_4 }
  ],
  [TOPIC_3]: [
    { id: 'obrada-basic-B3-1', archetype: 'OP-B3-1', kind: 'mc4', generate: genOpB3_1 },
    { id: 'obrada-basic-B3-2', archetype: 'OP-B3-2', kind: 'num', generate: genOpB3_2 },
    { id: 'obrada-basic-B3-3', archetype: 'OP-B3-3', kind: 'mc4', generate: genOpB3_3 },
    { id: 'obrada-basic-B3-4', archetype: 'OP-B3-4', kind: 'mc4', generate: genOpB3_4 }
  ],
  [TOPIC_4]: [
    { id: 'obrada-basic-B4-1', archetype: 'OP-B4-1', kind: 'num', generate: genOpB4_1 },
    { id: 'obrada-basic-B4-2', archetype: 'OP-B4-2', kind: 'mc4', generate: genOpB4_2 },
    { id: 'obrada-basic-B4-3', archetype: 'OP-B4-3', kind: 'mc4', generate: genOpB4_3 }
  ],
  [TOPIC_5]: [
    { id: 'obrada-basic-B5-1', archetype: 'OP-B5-1', kind: 'mc4', generate: genOpB5_1 },
    { id: 'obrada-basic-B5-2', archetype: 'OP-B5-2', kind: 'mc4', generate: genOpB5_2 },
    { id: 'obrada-basic-B5-3', archetype: 'OP-B5-3', kind: 'num', generate: genOpB5_3 }
  ]
};

export const ALL_OBRADA_BASIC_GENERATORS = Object.values(OBRADA_BASIC_GENERATORS).flat();

/**
 * Registruje sve generatore za MA.1.5 (obrada-podataka:basic:1..5) u centralni registar.
 * Idempotentno: može se bezbedno pozvati više puta.
 */
export function registerObradaBasicTasks() {
  for (const [topicId, generators] of Object.entries(OBRADA_BASIC_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}

// Automatska registracija pri uvozu modula
registerObradaBasicTasks();
