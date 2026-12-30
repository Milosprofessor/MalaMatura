/**
 * Generator zadataka: Obrada podataka — Napredni nivo (MA.3.5).
 *
 * Pokriva svih 5 ZVKOV tema (obrada-podataka:advanced:1..5) kroz 18 arhetipova (8 mc4 + 10 num):
 *   Tema 1: Kombinovano tumačenje više izvora podataka (tabela, dijagram i tekstualni uslovi) (OP-N1-1..4)
 *   Tema 2: Promena aritmetičke sredine, medijane i moda pri dodavanju ili uklanjanju podataka (OP-N2-1..4)
 *   Tema 3: Primena procenata, razmera i jednačina u statističkim podacima i kružnim dijagramima (OP-N3-1..3)
 *   Tema 4: Kritička analiza grafikona, trendovi, procena verovatnoće iz podataka i provera tvrdnji (OP-N4-1..4)
 *   Tema 5: Složeniji problemi sa grupisanim podacima i nepoznatim učestalostima (OP-N5-1..3)
 *
 * Stroga pravila kvaliteta:
 * - 0 .toFixed(), 0 eval, 0 innerHTML, 0 emodžija.
 * - Egzaktna celobrojna aritmetika, srpski pravopis (zarez, minus −, razmak za >= 1 000, bez razmaka ispred °/%).
 * - Sva odeljenja i rimski brojevi ([[VII]], [[VIII]], [[VIII-1]], [[VIII-2]]) strogo zaštićeni za ćirilicu.
 * - Svi num zadaci koriste neutralan placeholder 'Upiši broj...'.
 */

import { registerTopicGenerators } from './registry.js';

let taskSeq = 1;

function nextTaskId(topicId, archetype) {
  const id = `${topicId}:${archetype}:${taskSeq}`;
  taskSeq += 1;
  return id;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x || 1;
}

function fmtInt(n) {
  const neg = n < 0;
  const digits = String(Math.abs(n));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

function fmtDec1(val10) {
  const neg = val10 < 0;
  const abs = Math.abs(val10);
  const whole = Math.floor(abs / 10);
  const frac = abs % 10;
  const base = frac === 0 ? fmtInt(whole) : `${fmtInt(whole)},${frac}`;
  return neg && abs !== 0 ? `−${base}` : base;
}

function pluralSr(n, one, few, many) {
  const abs = Math.abs(n);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

function buildMc4Options(correctSpec, candidateSpecs) {
  const seenKeys = new Set([correctSpec.valueKey]);
  const seenLabels = new Set([correctSpec.label]);
  const chosen = [];

  for (const cand of candidateSpecs) {
    if (!cand || seenKeys.has(cand.valueKey) || seenLabels.has(cand.label)) continue;
    seenKeys.add(cand.valueKey);
    seenLabels.add(cand.label);
    chosen.push(cand);
    if (chosen.length === 3) break;
  }

  if (chosen.length < 3) {
    throw new Error(`Nedovoljno jedinstvenih distraktora za ${correctSpec.label} (dobijeno ${chosen.length})`);
  }

  const all = shuffle([
    { ...correctSpec, isCorrect: true },
    ...chosen.map((c) => ({ ...c, isCorrect: false }))
  ]);

  const ids = ['A', 'B', 'C', 'D'];
  let correctOptionId = 'A';
  const options = all.map((item, idx) => {
    const id = ids[idx];
    if (item.isCorrect) correctOptionId = id;
    return {
      id,
      label: item.label,
      mistakeNote: item.isCorrect ? '' : item.mistakeNote
    };
  });

  return { options, correctOptionId };
}

/* ============================================================================
 * TEMA 1: Kombinovano tumačenje više izvora podataka
 *         (tabela, dijagram i tekstualni uslovi) (MA.3.5)
 * ============================================================================ */

const TOPIC_1 = 'obrada-podataka:advanced:1';

/**
 * OP-N1-1 (num, unit: 'dinara', visual: data-bar + companionTable):
 * Dijagram prikazuje broj prodatih proizvoda, tabela cene, a tekst daje popust na 1 artikal.
 */
function genOPN1_1() {
  const CASES = [
    {
      items: ['Sveska', 'Olovka', 'Lenjir', 'Šestar'],
      qty: [12, 16, 8, 6],
      prices: [150, 50, 100, 300],
      discIdx: 0,
      discPct: 20 // 150 -> 120
    },
    {
      items: ['Kolač', 'Sok', 'Sendvič', 'Krofna'],
      qty: [15, 20, 10, 12],
      prices: [120, 100, 200, 100],
      discIdx: 2,
      discPct: 10 // 200 -> 180
    },
    {
      items: ['Sveska', 'Blok', 'Bojice', 'Flomasteri'],
      qty: [10, 8, 6, 4],
      prices: [100, 150, 250, 400],
      discIdx: 3,
      discPct: 25 // 400 -> 300
    },
    {
      items: ['Knjiga', 'Strip', 'Časopis', 'Mapa'],
      qty: [5, 10, 15, 8],
      prices: [600, 200, 120, 150],
      discIdx: 0,
      discPct: 10 // 600 -> 540
    }
  ];
  const cs = pick(CASES);
  const discPrice = (cs.prices[cs.discIdx] * (100 - cs.discPct)) / 100;
  const effectivePrices = cs.prices.map((p, idx) => (idx === cs.discIdx ? discPrice : p));
  const totalRevenue = cs.qty.reduce((acc, q, idx) => acc + q * effectivePrices[idx], 0);
  const rawRevenue = cs.qty.reduce((acc, q, idx) => acc + q * cs.prices[idx], 0);
  const yMax = Math.ceil((Math.max(...cs.qty) + 4) / 5) * 5;

  return {
    id: nextTaskId(TOPIC_1, 'OP-N1-1'),
    topicId: TOPIC_1,
    archetype: 'OP-N1-1',
    kind: 'num',
    prompt: `Na stubičastom dijagramu prikazan je broj prodatih proizvoda na školskom bazaru, a u tabeli njihove redovne cene. Tokom akcije proizvod „${cs.items[cs.discIdx]}“ prodavan je sa popustom od [[${cs.discPct}%]]. Izračunaj UKUPAN prihod od svih prodatih proizvoda (u dinarima).`,
    hint: `Prvo izračunaj sniženu cenu za „${cs.items[cs.discIdx]}“ ([[${cs.prices[cs.discIdx]} − ${cs.discPct}%]]), zatim pomnoži količinu sa dijagrama cenom iz tabele za svaki artikal i saberi.`,
    answer: {
      numericValue: totalRevenue,
      display: fmtInt(totalRevenue),
      unit: 'dinara'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Akcijska cena za „${cs.items[cs.discIdx]}“ je [[${cs.prices[cs.discIdx]} · ${(100 - cs.discPct)} / 100 = ${discPrice}]] dinara.`,
      `Prihodi po artiklima: ${cs.items.map((nm, i) => `${nm} [[${cs.qty[i]} · ${effectivePrices[i]} = ${fmtInt(cs.qty[i] * effectivePrices[i])}]]`).join('; ')}.`,
      `Ukupan prihod iznosi [[${fmtInt(totalRevenue)}]] dinara.`
    ],
    visual: {
      type: 'data-bar',
      title: 'Broj prodatih komada na bazaru',
      yLabel: 'Komada',
      yMax,
      yStep: 5,
      bars: cs.items.map((lbl, idx) => ({ label: lbl, value: cs.qty[idx] })),
      highlightIndices: [cs.discIdx],
      companionTable: {
        title: 'Redovne cene po komadu',
        headers: ['Proizvod', 'Redovna cena'],
        rows: cs.items.map((lbl, idx) => [lbl, `${cs.prices[idx]} din.`])
      }
    },
    meta: { ...cs, discPrice, effectivePrices, rawRevenue, totalRevenue }
  };
}

/**
 * OP-N1-2 (num, unit: 'učenika', visual: data-pie + companionTable):
 * Kružni dijagram daje procente po sekcijama, a tabela daje tačan broj učenika u JEDNOJ sekciji
 * (za dva odeljenja zajedno) -> izračunaj broj učenika u drugoj traženoj sekciji!
 */
function genOPN1_2() {
  const CASES = [
    {
      labels: ['Informatika', 'Matematika', 'Biologija', 'Dramska'],
      pcts: [35, 25, 20, 20],
      knownIdx: 1, // 25%
      askIdx: 0,   // 35%
      N: 80,
      knownSplit: [11, 9] // VIII-1: 11, VIII-2: 9 -> ukupno 20 = 25% od 80 -> Informatika = 28
    },
    {
      labels: ['Fudbal', 'Košarka', 'Odbojka', 'Šah'],
      pcts: [40, 30, 20, 10],
      knownIdx: 2, // 20%
      askIdx: 1,   // 30%
      N: 120,
      knownSplit: [13, 11] // ukupno 24 = 20% -> Košarka = 36
    },
    {
      labels: ['Engleski', 'Nemački', 'Francuski', 'Ruski'],
      pcts: [45, 25, 20, 10],
      knownIdx: 2, // 20%
      askIdx: 0,   // 45%
      N: 100,
      knownSplit: [12, 8] // ukupno 20 = 20% -> Engleski = 45
    },
    {
      labels: ['Hor', 'Orkestar', 'Likovna', 'Recitatori'],
      pcts: [30, 25, 25, 20],
      knownIdx: 3, // 20%
      askIdx: 0,   // 30%
      N: 150,
      knownSplit: [16, 14] // ukupno 30 = 20% -> Hor = 45
    }
  ];
  const cs = pick(CASES);
  const knownCount = cs.knownSplit[0] + cs.knownSplit[1];
  const askCount = (cs.N * cs.pcts[cs.askIdx]) / 100;

  return {
    id: nextTaskId(TOPIC_1, 'OP-N1-2'),
    topicId: TOPIC_1,
    archetype: 'OP-N1-2',
    kind: 'num',
    prompt: `Kružni dijagram prikazuje raspodelu svih učenika [[VIII]] razreda po sekcijama, a tabela prikazuje koliko je učenika iz [[VIII-1]] i [[VIII-2]] upisalo sekciju „${cs.labels[cs.knownIdx]}“ (svi učenici [[VIII]] razreda su u ta dva odeljenja). Koliko učenika pohađa sekciju „${cs.labels[cs.askIdx]}“?`,
    hint: `Prvo iz tabele saberi ukupan broj učenika u sekciji „${cs.labels[cs.knownIdx]}“ (to je [[${cs.pcts[cs.knownIdx]}%]] svih učenika), odredi ukupan broj [[N]], pa izračunaj [[${cs.pcts[cs.askIdx]}%]] od [[N]].`,
    answer: {
      numericValue: askCount,
      display: `${askCount}`,
      unit: 'učenika'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz tabele: u sekciji „${cs.labels[cs.knownIdx]}“ ukupno je [[${cs.knownSplit[0]} + ${cs.knownSplit[1]} = ${knownCount}]] učenika.`,
      `To predstavlja [[${cs.pcts[cs.knownIdx]}%]] celog razreda, pa je ukupan broj učenika [[N = (${knownCount} · 100) / ${cs.pcts[cs.knownIdx]} = ${cs.N}]].`,
      `Sekciju „${cs.labels[cs.askIdx]}“ pohađa [[${cs.pcts[cs.askIdx]}%]] od [[${cs.N}]], odnosno [[(${cs.N} · ${cs.pcts[cs.askIdx]}) / 100 = ${askCount}]] učenika.`
    ],
    visual: {
      type: 'data-pie',
      title: 'Raspodela učenika [[VIII]] razreda po sekcijama',
      slices: cs.labels.map((lbl, idx) => ({
        label: lbl,
        percent: cs.pcts[idx],
        colorIndex: idx
      })),
      highlightIndices: [cs.askIdx],
      companionTable: {
        title: `Učenici u sekciji „${cs.labels[cs.knownIdx]}“`,
        headers: ['Odeljenje', 'Broj učenika'],
        rows: [
          ['[[VIII-1]]', String(cs.knownSplit[0])],
          ['[[VIII-2]]', String(cs.knownSplit[1])]
        ]
      }
    },
    meta: { ...cs, knownCount, askCount }
  };
}

/**
 * OP-N1-3 (mc4, visual: data-table):
 * „Veći procenat u manjoj grupi ne znači veći broj ljudi!“ — direktna provera računom za dva odeljenja/škole.
 */
function genOPN1_3() {
  const CASES = [
    { g1: '[[VIII-1]]', n1: 20, p1: 40, g2: '[[VIII-2]]', n2: 30, p2: 30 }, // 8 vs 9 (diff 1)
    { g1: '[[VII-1]]', n1: 20, p1: 45, g2: '[[VII-2]]', n2: 30, p2: 40 },   // 9 vs 12 (diff 3)
    { g1: '[[VIII-1]]', n1: 25, p1: 36, g2: '[[VIII-2]]', n2: 40, p2: 30 }, // 9 vs 12 (diff 3)
    { g1: '[[VII-1]]', n1: 20, p1: 50, g2: '[[VII-2]]', n2: 30, p2: 40 },   // 10 vs 12 (diff 2)
    { g1: '[[VIII-1]]', n1: 25, p1: 48, g2: '[[VIII-2]]', n2: 35, p2: 40 }  // 12 vs 14 (diff 2)
  ];
  const cs = pick(CASES);
  const c1 = (cs.n1 * cs.p1) / 100;
  const c2 = (cs.n2 * cs.p2) / 100;
  const diff = c2 - c1; // uvek c2 > c1 iako je p1 > p2!

  const uWord = pluralSr(diff, 'učenika', 'učenika', 'učenika');
  const ansLabel = `${cs.g2} ima za [[${diff}]] odličnih više`;

  const candidates = [
    {
      label: `${cs.g1} ima više odličnih jer ima veći procenat ([[${cs.p1}% > ${cs.p2}%]])`,
      valueKey: 'trapPct',
      mistakeNote: `Zamka procenta! Veći procenat u manjem odeljenju ne znači veći broj učenika: [[${cs.p1}%]] od [[${cs.n1}]] je [[${c1}]], a [[${cs.p2}%]] od [[${cs.n2}]] je [[${c2}]]!`
    },
    {
      label: `Oba odeljenja imaju isti broj odličnih učenika`,
      valueKey: 'equal',
      mistakeNote: `Proveri računom: ${cs.g1} ima [[${c1}]], a ${cs.g2} ima [[${c2}]] odličnih učenika (razlika je [[${diff}]])!`
    },
    {
      label: `${cs.g2} ima za [[${cs.n2 - cs.n1}]] odličnih više`,
      valueKey: 'diffTotal',
      mistakeNote: `[[${cs.n2 - cs.n1}]] je razlika u UKUPNOM broju učenika, a ne u broju odličnih ([[${c2} − ${c1} = ${diff}]])!`
    },
    {
      label: `${cs.g1} ima za [[${cs.p1 - cs.p2}]] odličnih više`,
      valueKey: 'diffPct',
      mistakeNote: `Razlika procenata ([[${cs.p1 - cs.p2}%]]) nije razlika u broju učenika — izračunaj apsolutne brojeve: [[${c1}]] i [[${c2}]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: `ans:${diff}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'OP-N1-3'),
    topicId: TOPIC_1,
    archetype: 'OP-N1-3',
    kind: 'mc4',
    prompt: `U tabeli je dat ukupan broj učenika i procenat odličnih učenika u dva odeljenja. Koja tvrdnja je TAČNA?`,
    hint: 'Nikad ne poredi procente iz različitih celina „od oka“ — izračunaj tačan broj odličnih učenika u svakom odeljenju!',
    options,
    correctOptionId,
    answer: {
      numericValue: diff,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `U odeljenju ${cs.g1}: [[${cs.p1}%]] od [[${cs.n1}]] je [[(${cs.n1} · ${cs.p1}) / 100 = ${c1}]] odličnih učenika.`,
      `U odeljenju ${cs.g2}: [[${cs.p2}%]] od [[${cs.n2}]] je [[(${cs.n2} · ${cs.p2}) / 100 = ${c2}]] odličnih učenika.`,
      `Dakle, ${cs.g2} ima za [[${c2} − ${c1} = ${diff}]] odličnih ${uWord} više (iako ima manji procenat!).`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: 'Odlični učenici po odeljenjima',
      headers: ['Odeljenje', 'Ukupno učenika', 'Procenat odličnih'],
      rows: [
        [cs.g1, String(cs.n1), `${cs.p1}%`],
        [cs.g2, String(cs.n2), `${cs.p2}%`]
      ]
    },
    meta: { ...cs, c1, c2, diff }
  };
}

/**
 * OP-N1-4 (mc4, visual: data-grouped-bar):
 * Uporedni grupni stubičasti dijagram (dečaci i devojčice u 4 sekcije) — provera tvrdnji računom!
 */
function genOPN1_4() {
  const CASES = [
    {
      categories: ['Fudbal', 'Košarka', 'Odbojka', 'Šah'],
      boys: [16, 12, 4, 8],   // suma = 40
      girls: [4, 8, 16, 12],  // suma = 40
      total: 80,
      trueStmt: 'Odbojku trenira tačno [[25%]] svih anketiranih učenika',
      trueCheck: '20 / 80 = 25%',
      wrongs: [
        { label: 'Ukupno ima više dečaka nego devojčica', valueKey: 'w1', mistakeNote: 'Zbir dečaka je [[16 + 12 + 4 + 8 = 40]], a devojčica [[4 + 8 + 16 + 12 = 40]] — ima ih JEDNAKO!' },
        { label: 'Košarku i šah zajedno trenira manje od [[35]] učenika', valueKey: 'w2', mistakeNote: 'Košarka ima [[12 + 8 = 20]], a šah [[8 + 12 = 20]] — ukupno [[40]] učenika (ne manje od [[35]])!' },
        { label: 'Najveća razlika između dečaka i devojčica je u šahu', valueKey: 'w3', mistakeNote: 'U šahu je razlika [[|8 − 12| = 4]], dok je u fudbalu i odbojci čak [[12]]!' }
      ]
    },
    {
      categories: ['Matematika', 'Fizika', 'Hemija', 'Biologija'],
      boys: [14, 12, 6, 8],   // suma = 40
      girls: [16, 8, 14, 22], // suma = 60
      total: 100,
      trueStmt: 'Biologiju pohađa tačno [[30%]] svih učenika na sekcijama',
      trueCheck: '30 / 100 = 30%',
      wrongs: [
        { label: 'Dečaci čine polovinu ([[50%]]) svih učenika na sekcijama', valueKey: 'w1', mistakeNote: 'Dečaka je [[40]], a devojčica [[60]] (ukupno [[100]]), pa dečaci čine [[40%]], a ne [[50%]]!' },
        { label: 'Na matematici ima više dečaka nego devojčica', valueKey: 'w2', mistakeNote: 'Na matematici je [[14]] dečaka i [[16]] devojčica — više je devojčica!' },
        { label: 'Ukupan broj učenika na fizici i hemiji je [[35]]', valueKey: 'w3', mistakeNote: 'Fizika ima [[12 + 8 = 20]], a hemija [[6 + 14 = 20]] — ukupno [[40]] učenika!' }
      ]
    },
    {
      categories: ['[[I]] trom.', '[[II]] trom.', '[[III]] trom.', '[[IV]] trom.'],
      boys: [10, 14, 12, 14], // suma = 50
      girls: [15, 11, 13, 11], // suma = 50
      total: 100,
      trueStmt: 'U svakom tromesečju ukupan broj odličnih u oba odeljenja je tačno [[25]]',
      trueCheck: '10+15 = 14+11 = 12+13 = 14+11 = 25',
      wrongs: [
        { label: 'U [[II]] tromesečju bilo je više odličnih nego u [[I]] tromesečju', valueKey: 'w1', mistakeNote: 'U [[I]] tromesečju je [[10 + 15 = 25]], a u [[II]] je [[14 + 11 = 25]] — broj je isti!' },
        { label: 'Devojčice su imale ukupno više odličnih ocena od dečaka', valueKey: 'w2', mistakeNote: 'Dečaci imaju [[10 + 14 + 12 + 14 = 50]], i devojčice [[15 + 11 + 13 + 11 = 50]] — jednako!' },
        { label: 'U [[III]] tromesečju bilo je više odličnih dečaka nego devojčica', valueKey: 'w3', mistakeNote: 'U [[III]] tromesečju bilo je [[12]] dečaka i [[13]] devojčica!' }
      ]
    }
  ];

  const cs = pick(CASES);
  const { options, correctOptionId } = buildMc4Options(
    { label: cs.trueStmt, valueKey: 'true' },
    cs.wrongs
  );

  return {
    id: nextTaskId(TOPIC_1, 'OP-N1-4'),
    topicId: TOPIC_1,
    archetype: 'OP-N1-4',
    kind: 'mc4',
    prompt: 'Pažljivo prouči uporedni stubičasti dijagram i računom proveri sve četiri ponuđene tvrdnje. Koja tvrdnja je TAČNA?',
    hint: 'Saberi vrednosti za obe serije i proveri svaku tvrdnju tačnim računom umesto procene od oka.',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: cs.trueStmt,
      unit: ''
    },
    steps: [
      `Ukupan broj u prvoj seriji je [[${cs.boys.reduce((a, b) => a + b, 0)}]], u drugoj [[${cs.girls.reduce((a, b) => a + b, 0)}]], ukupno [[${cs.total}]].`,
      `Proverom tvrdnji dobijamo da je jedina tačna: ${cs.trueStmt} ([[${cs.trueCheck}]]).`
    ],
    visual: {
      type: 'data-grouped-bar',
      title: 'Uporedni pregled (dečaci i devojčice)',
      yLabel: 'Broj učenika',
      yMax: 25,
      yStep: 5,
      categories: cs.categories,
      series: [
        { name: 'Dečaci', values: cs.boys, colorIndex: 0 },
        { name: 'Devojčice', values: cs.girls, colorIndex: 1 }
      ]
    },
    meta: { ...cs }
  };
}

/* ============================================================================
 * TEMA 2: Promena aritmetičke sredine, medijane i moda pri dodavanju
 *         ili uklanjanju podataka
 * ============================================================================ */

const TOPIC_2 = 'obrada-podataka:advanced:2';

/**
 * OP-N2-1 (num, unit: 'poena'): Koliko poena treba osvojiti na sledećem testu da se prosek poveća sa m1 na m2?
 */
function genOPN2_1() {
  const CASES = [
    { n: 4, m1: 75, m2: 78 }, // x = 5*78 - 4*75 = 390 - 300 = 90
    { n: 4, m1: 80, m2: 83 }, // x = 5*83 - 4*80 = 415 - 320 = 95
    { n: 5, m1: 72, m2: 75 }, // x = 6*75 - 5*72 = 450 - 360 = 90
    { n: 5, m1: 80, m2: 82 }, // x = 6*82 - 5*80 = 492 - 400 = 92
    { n: 6, m1: 70, m2: 73 }, // x = 7*73 - 6*70 = 511 - 420 = 91
    { n: 3, m1: 76, m2: 81 }  // x = 4*81 - 3*76 = 324 - 228 = 96
  ];
  const cs = pick(CASES);
  const s1 = cs.n * cs.m1;
  const s2 = (cs.n + 1) * cs.m2;
  const x = s2 - s1;

  return {
    id: nextTaskId(TOPIC_2, 'OP-N2-1'),
    topicId: TOPIC_2,
    archetype: 'OP-N2-1',
    kind: 'num',
    prompt: `Nakon [[${cs.n}]] kontrolna zadatka, Milica ima prosek od [[${cs.m1}]] poena (od mogućih [[100]]). Koliko poena mora osvojiti na sledećem (${cs.n + 1}.) kontrolnom zadatku da bi njen novi prosek bio tačno [[${cs.m2}]] poena?`,
    hint: `Izračunaj trenutni zbir poena ([[${cs.n} · ${cs.m1}]]) i potrebni novi zbir za [[${cs.n + 1}]] testova ([[${cs.n + 1} · ${cs.m2}]]), pa ih oduzmi!`,
    answer: {
      numericValue: x,
      display: `${x}`,
      unit: 'poena'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Trenutni zbir poena sa [[${cs.n}]] testa je [[S₁ = ${cs.n} · ${cs.m1} = ${s1}]].`,
      `Za prosek [[${cs.m2}]] na [[${cs.n + 1}]] testova potreban je zbir [[S₂ = ${cs.n + 1} · ${cs.m2} = ${s2}]].`,
      `Na sledećem testu Milica mora osvojiti [[${s2} − ${s1} = ${x}]] poena.`
    ],
    visual: null,
    meta: { ...cs, s1, s2, x }
  };
}

/**
 * OP-N2-2 (num): Uklanjanje jednog podatka iz skupa ili spajanje dve grupe različite veličine (težinski prosek!).
 */
function genOPN2_2() {
  const variant = pick(['removeMember', 'mergeGroups']);

  if (variant === 'removeMember') {
    const CASES = [
      { n: 6, m1: 15, removed: 25, m2: 13 }, // S=90, S'=65, 65/5=13
      { n: 6, m1: 18, removed: 8, m2: 20 },  // S=108, S'=100, 100/5=20
      { n: 5, m1: 20, removed: 12, m2: 22 }, // S=100, S'=88, 88/4=22
      { n: 5, m1: 24, removed: 36, m2: 21 }, // S=120, S'=84, 84/4=21
      { n: 7, m1: 14, removed: 26, m2: 12 }, // S=98, S'=72, 72/6=12
      { n: 6, m1: 22, removed: 32, m2: 20 }  // S=132, S'=100, 100/5=20
    ];
    const cs = pick(CASES);
    const s1 = cs.n * cs.m1;
    const s2 = s1 - cs.removed;

    return {
      id: nextTaskId(TOPIC_2, 'OP-N2-2'),
      topicId: TOPIC_2,
      archetype: 'OP-N2-2',
      kind: 'num',
      prompt: `Aritmetička sredina [[${cs.n}]] brojeva jednaka je [[${cs.m1}]]. Ako iz tog skupa uklonimo broj [[${cs.removed}]], kolika će biti aritmetička sredina preostalih [[${cs.n - 1}]] brojeva?`,
      hint: `Prvo izračunaj zbir svih [[${cs.n}]] brojeva, oduzmi uklonjeni broj [[${cs.removed}]], pa podeli sa [[${cs.n - 1}]] (ne sa [[${cs.n}]]!).`,
      answer: {
        numericValue: cs.m2,
        display: `${cs.m2}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Zbir svih [[${cs.n}]] brojeva je [[S = ${cs.n} · ${cs.m1} = ${s1}]].`,
        `Nakon uklanjanja broja [[${cs.removed}]], zbir preostalih [[${cs.n - 1}]] brojeva je [[${s1} − ${cs.removed} = ${s2}]].`,
        `Nova aritmetička sredina iznosi [[${s2} : ${cs.n - 1} = ${cs.m2}]].`
      ],
      visual: null,
      meta: { variant, ...cs, s1, s2 }
    };
  }

  // variant === 'mergeGroups': spajanje dve grupe različitih veličina n1 ≠ n2
  const CASES = [
    { n1: 20, m1: 70, n2: 30, m2: 80, combined: 76 }, // (1400 + 2400) / 50 = 76
    { n1: 10, m1: 90, n2: 30, m2: 70, combined: 75 }, // (900 + 2100) / 40 = 75
    { n1: 15, m1: 60, n2: 25, m2: 84, combined: 75 }, // (900 + 2100) / 40 = 75
    { n1: 20, m1: 85, n2: 30, m2: 65, combined: 73 }, // (1700 + 1950) / 50 = 73
    { n1: 12, m1: 80, n2: 18, m2: 70, combined: 74 }, // (960 + 1260) / 30 = 74
    { n1: 24, m1: 75, n2: 16, m2: 85, combined: 79 }  // (1800 + 1360) / 40 = 79
  ];
  const cs = pick(CASES);
  const s1 = cs.n1 * cs.m1;
  const s2 = cs.n2 * cs.m2;
  const totalN = cs.n1 + cs.n2;

  return {
    id: nextTaskId(TOPIC_2, 'OP-N2-2'),
    topicId: TOPIC_2,
    archetype: 'OP-N2-2',
    kind: 'num',
    prompt: `U odeljenju [[VIII-1]] ([[${cs.n1}]] učenika) prosek na testu bio je [[${cs.m1}]] poena, a u odeljenju [[VIII-2]] ([[${cs.n2}]] učenika) prosek je bio [[${cs.m2}]] poena. Izračunaj zajednički prosek poena za oba odeljenja zajedno.`,
    hint: `Pažljivo! Pošto odeljenja nemaju isti broj učenika, NE možeš uzeti prost prosek [[(${cs.m1} + ${cs.m2}) / 2]]. Saberi ukupne poene oba odeljenja i podeli sa [[${totalN}]]!`,
    answer: {
      numericValue: cs.combined,
      display: `${cs.combined}`,
      unit: 'poena'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ukupno poena u [[VIII-1]]: [[${cs.n1} · ${cs.m1} = ${fmtInt(s1)}]], a u [[VIII-2]]: [[${cs.n2} · ${cs.m2} = ${fmtInt(s2)}]].`,
      `Ukupno za svih [[${totalN}]] učenika: [[${fmtInt(s1)} + ${fmtInt(s2)} = ${fmtInt(s1 + s2)}]] poena.`,
      `Zajednički prosek iznosi [[${fmtInt(s1 + s2)} : ${totalN} = ${cs.combined}]] poena.`
    ],
    visual: null,
    meta: { variant, ...cs, s1, s2, totalN }
  };
}

/**
 * OP-N2-3 (mc4, visual: data-table compact-strip):
 * Uticaj ekstremne vrednosti (outlajera) na medijanu i aritmetičku sredinu!
 */
function genOPN2_3() {
  const CASES = [
    { data: [8, 10, 12, 14, 16], delta: 25 },  // mean 12 -> 17 (+5), medijana ostaje 12!
    { data: [10, 12, 15, 18, 20], delta: 30 }, // mean 15 -> 21 (+6), medijana ostaje 15!
    { data: [5, 7, 9, 11, 13], delta: 20 },    // mean 9 -> 13 (+4), medijana ostaje 9!
    { data: [14, 16, 18, 20, 22], delta: 35 }  // mean 18 -> 25 (+7), medijana ostaje 18!
  ];
  const cs = pick(CASES);
  const n = cs.data.length;
  const oldMax = cs.data[n - 1];
  const newMax = oldMax + cs.delta;
  const meanIncrease = cs.delta / n;
  const medianVal = cs.data[2];

  const ansLabel = `Aritmetička sredina raste za [[${meanIncrease}]], a medijana ostaje ista ([[${medianVal}]])`;
  const candidates = [
    {
      label: `I aritmetička sredina i medijana rastu za [[${meanIncrease}]]`,
      valueKey: 'bothInc',
      mistakeNote: `Medijana je srednji član uređenog niza ([[${medianVal}]]) — povećanje NAJVEĆEG člana uopšte ne menja srednji položaj u nizu!`
    },
    {
      label: `Aritmetička sredina raste za [[${cs.delta}]], a medijana ostaje ista`,
      valueKey: 'meanDelta',
      mistakeNote: `Zbir raste za [[${cs.delta}]], pa aritmetička sredina raste za [[${cs.delta} : ${n} = ${meanIncrease}]], a ne za [[${cs.delta}]]!`
    },
    {
      label: `Ni aritmetička sredina ni medijana se ne menjaju`,
      valueKey: 'neither',
      mistakeNote: `Medijana ostaje [[${medianVal}]], ali aritmetička sredina zavisi od zbira svih podataka pa raste za [[${meanIncrease}]]!`
    },
    {
      label: `Medijana raste za [[${meanIncrease}]], a aritmetička sredina ostaje ista`,
      valueKey: 'swapped',
      mistakeNote: `Obrnuto je! Aritmetička sredina je osetljiva na ekstremne vrednosti (raste za [[${meanIncrease}]]), dok je medijana otporna i ostaje [[${medianVal}]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: 'ans' },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'OP-N2-3'),
    topicId: TOPIC_2,
    archetype: 'OP-N2-3',
    kind: 'mc4',
    prompt: `Dat je uređen skup od [[${n}]] podataka. Ako se najveći podatak ([[${oldMax}]]) greškom poveća na [[${newMax}]] (za [[+${cs.delta}]]), šta će se tačno dogoditi sa aritmetičkom sredinom i medijanom ovog skupa?`,
    hint: 'Uporedi kako promena jednog krajnjeg (najvećeg) broja utiče na ZBIR svih brojeva, a kako na SREDNJI član uređenog niza!',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Povećanjem jednog broja za [[${cs.delta}]], zbir raste za [[${cs.delta}]], pa aritmetička sredina raste za [[${cs.delta} : ${n} = ${meanIncrease}]].`,
      `Uređeni niz ostaje u istom poretku sa srednjim (3.) članom [[${medianVal}]], pa se medijana ne menja.`
    ],
    visual: {
      type: 'data-table',
      variant: 'compact-strip',
      title: `Uređeni podaci (${n} merenja)`,
      headers: ['Redni br.', 'Vrednost'],
      rows: cs.data.map((val, i) => [String(i + 1), String(val)])
    },
    meta: { ...cs, oldMax, newMax, meanIncrease, medianVal }
  };
}

/**
 * OP-N2-4 (mc4, visual: data-table):
 * Koliko NAJMANJE novih podataka treba dodati da zadata vrednost postane JEDINSTVENI mod?
 */
function genOPN2_4() {
  const CASES = [
    { grades: [2, 3, 4, 5], freqs: [3, 6, 9, 5], targetIdx: 3 }, // target 5 ima 5, max je 9 -> treba 9 - 5 + 1 = 5
    { grades: [2, 3, 4, 5], freqs: [2, 8, 5, 4], targetIdx: 2 }, // target 4 ima 5, max je 8 -> treba 8 - 5 + 1 = 4
    { grades: [2, 3, 4, 5], freqs: [4, 5, 10, 7], targetIdx: 3 }, // target 5 ima 7, max je 10 -> treba 4
    { grades: [2, 3, 4, 5], freqs: [3, 9, 6, 3], targetIdx: 2 }  // target 4 ima 6, max je 9 -> treba 4
  ];
  const cs = pick(CASES);
  const maxFreq = Math.max(...cs.freqs);
  const targetGrade = cs.grades[cs.targetIdx];
  const targetFreq = cs.freqs[cs.targetIdx];
  const tieNeed = maxFreq - targetFreq; // izjednačavanje — NIJE jedinstveni mod!
  const uniqueNeed = tieNeed + 1;

  const ansLabel = `[[${uniqueNeed}]] ${pluralSr(uniqueNeed, 'učenik', 'učenika', 'učenika')}`;
  const candidates = [
    {
      label: `[[${tieNeed}]] ${pluralSr(tieNeed, 'učenik', 'učenika', 'učenika')}`,
      valueKey: `tie:${tieNeed}`,
      mistakeNote: `Sa [[${tieNeed}]] nova učenika ocena [[${targetGrade}]] samo IZJEDNAČAVA maksimum ([[${maxFreq}]]), ali za JEDINSTVENI mod mora imati strogo više ([[${maxFreq + 1}]], tj. još [[${uniqueNeed}]])!`
    },
    {
      label: `[[${maxFreq + 1}]] ${pluralSr(maxFreq + 1, 'učenik', 'učenika', 'učenika')}`,
      valueKey: `abs:${maxFreq + 1}`,
      mistakeNote: `Ocena [[${targetGrade}]] već ima [[${targetFreq}]] učenika — ne počinje od nule, treba joj samo još [[${uniqueNeed}]]!`
    },
    {
      label: `[[${uniqueNeed + 2}]] ${pluralSr(uniqueNeed + 2, 'učenik', 'učenika', 'učenika')}`,
      valueKey: `plus2:${uniqueNeed + 2}`,
      mistakeNote: `Traži se NAJMANJI broj novih učenika: od [[${targetFreq}]] do [[${maxFreq + 1}]] nedostaje tačno [[${uniqueNeed}]].`
    },
    {
      label: `[[${Math.max(1, tieNeed - 1)}]] ${pluralSr(Math.max(1, tieNeed - 1), 'učenik', 'učenika', 'učenika')}`,
      valueKey: `low:${Math.max(1, tieNeed - 1)}`,
      mistakeNote: `Trenutni maksimum učestalosti je [[${maxFreq}]], pa ocena [[${targetGrade}]] mora dostići [[${maxFreq + 1}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: `ans:${uniqueNeed}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'OP-N2-4'),
    topicId: TOPIC_2,
    archetype: 'OP-N2-4',
    kind: 'mc4',
    prompt: `U tabeli su prikazane ocene sa kontrolnog zadatka. Koliko NAJMANJE učenika koji naknadno rade test mora dobiti ocenu [[${targetGrade}]] da bi ocena [[${targetGrade}]] postala JEDINSTVENI MOD ovog skupa ocena?`,
    hint: `Mod je vrednost sa najvećom učestalošću. Da bi ocena [[${targetGrade}]] bila JEDINSTVENI mod, mora imati strogo veću učestalost od trenutnog maksimuma ([[${maxFreq}]])!`,
    options,
    correctOptionId,
    answer: {
      numericValue: uniqueNeed,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Trenutno najveća učestalost u tabeli je [[${maxFreq}]], dok ocena [[${targetGrade}]] ima učestalost [[${targetFreq}]].`,
      `Da bi ocena [[${targetGrade}]] bila jedinstveni mod, njena učestalost mora biti najmanje [[${maxFreq} + 1 = ${maxFreq + 1}]].`,
      `Potrebno je dodati najmanje [[${maxFreq + 1} − ${targetFreq} = ${uniqueNeed}]] učenika sa ocenom [[${targetGrade}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: 'Ocene na kontrolnom zadatku',
      headers: ['Ocena', 'Broj učenika'],
      rows: cs.grades.map((g, i) => [String(g), String(cs.freqs[i])])
    },
    meta: { ...cs, maxFreq, targetGrade, targetFreq, tieNeed, uniqueNeed }
  };
}

/* ============================================================================
 * TEMA 3: Primena procenata, razmera i jednačina u zadacima sa statističkim
 *         podacima i kružnim dijagramima
 * ============================================================================ */

const TOPIC_3 = 'obrada-podataka:advanced:3';

/**
 * OP-N3-1 (num, unit: 'učenika', visual: data-pie):
 * Poznata je RAZLIKA u broju učenika između dva isečka na kružnom dijagramu -> nađi ukupan broj N!
 */
function genOPN3_1() {
  const CASES = [
    { labels: ['Fudbal', 'Košarka', 'Odbojka', 'Tenis'], pcts: [40, 25, 20, 15], hi: 0, lo: 1, N: 120 }, // 15% = 18
    { labels: ['Roman', 'Strip', 'Naučna fant.', 'Biografija'], pcts: [45, 25, 20, 10], hi: 0, lo: 1, N: 150 }, // 20% = 30
    { labels: ['Peške', 'Autobusom', 'Automobilom', 'Biciklom'], pcts: [35, 30, 20, 15], hi: 0, lo: 2, N: 200 }, // 15% = 30
    { labels: ['Leto', 'Proleće', 'Zima', 'Jesen'], pcts: [50, 20, 20, 10], hi: 0, lo: 1, N: 80 }, // 30% = 24
    { labels: ['Matematika', 'Srpski', 'Engleski', 'Istorija'], pcts: [35, 25, 25, 15], hi: 0, lo: 3, N: 160 } // 20% = 32
  ];
  const cs = pick(CASES);
  const diffPct = cs.pcts[cs.hi] - cs.pcts[cs.lo];
  const diffCount = (cs.N * diffPct) / 100;

  return {
    id: nextTaskId(TOPIC_3, 'OP-N3-1'),
    topicId: TOPIC_3,
    archetype: 'OP-N3-1',
    kind: 'num',
    prompt: `Na kružnom dijagramu prikazani su rezultati školske ankete. Kategoriju „${cs.labels[cs.hi]}“ izabralo je za [[${diffCount}]] učenika VIŠE nego kategoriju „${cs.labels[cs.lo]}“. Koliko je UKUPNO učenika učestvovalo u anketi?`,
    hint: `Odredi procentualnu razliku između te dve kategorije ([[${cs.pcts[cs.hi]}% − ${cs.pcts[cs.lo]}% = ${diffPct}%]]), pa iz jednačine [[(${diffPct} / 100) · N = ${diffCount}]] izračunaj [[N]].`,
    answer: {
      numericValue: cs.N,
      display: `${cs.N}`,
      unit: 'učenika'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Razlika u procentima između „${cs.labels[cs.hi]}“ i „${cs.labels[cs.lo]}“ je [[${cs.pcts[cs.hi]}% − ${cs.pcts[cs.lo]}% = ${diffPct}%]].`,
      `Tih [[${diffPct}%]] odgovara broju od [[${diffCount}]] učenika: [[(${diffPct} / 100) · N = ${diffCount}]].`,
      `Ukupan broj anketiranih učenika je [[N = (${diffCount} · 100) / ${diffPct} = ${cs.N}]].`
    ],
    visual: {
      type: 'data-pie',
      title: 'Rezultati školske ankete',
      slices: cs.labels.map((lbl, idx) => ({
        label: lbl,
        percent: cs.pcts[idx],
        colorIndex: idx
      })),
      highlightIndices: [cs.hi, cs.lo]
    },
    meta: { ...cs, diffPct, diffCount }
  };
}

/**
 * OP-N3-2 (num, unit: '°', visual: data-pie):
 * Kružni dijagram sa poznata dva ugla i razmerom p : q za preostala dva isečka -> izračunaj centralni ugao!
 */
function genOPN3_2() {
  const CASES = [
    { labels: ['A', 'B', 'C', 'D'], d0: 90, d1: 90, p: 2, q: 3 },  // rem=180 -> 72°, 108° (pcts: 25, 25, 20, 30)
    { labels: ['A', 'B', 'C', 'D'], d0: 108, d1: 72, p: 1, q: 3 }, // rem=180 -> 45°, 135° (pcts: 30, 20, 12.5, 37.5)
    { labels: ['A', 'B', 'C', 'D'], d0: 72, d1: 72, p: 1, q: 2 },  // rem=216 -> 72°, 144° (pcts: 20, 20, 20, 40)
    { labels: ['A', 'B', 'C', 'D'], d0: 144, d1: 36, p: 1, q: 4 }, // rem=180 -> 36°, 144° (pcts: 40, 10, 10, 40)
    { labels: ['A', 'B', 'C', 'D'], d0: 108, d1: 36, p: 1, q: 2 }  // rem=216 -> 72°, 144° (pcts: 30, 10, 20, 40)
  ];
  const cs = pick(CASES);
  const rem = 360 - cs.d0 - cs.d1;
  const unit = rem / (cs.p + cs.q);
  const d2 = cs.p * unit;
  const d3 = cs.q * unit;
  const askLarger = pick([true, false]);
  const ans = askLarger ? d3 : d2;
  const degs = [cs.d0, cs.d1, d2, d3];

  return {
    id: nextTaskId(TOPIC_3, 'OP-N3-2'),
    topicId: TOPIC_3,
    archetype: 'OP-N3-2',
    kind: 'num',
    prompt: `Na kružnom dijagramu centralni uglovi isečaka [[A]] i [[B]] iznose [[${cs.d0}°]] i [[${cs.d1}°]], dok se centralni uglovi preostala dva isečka [[C]] i [[D]] odnose kao [[${cs.p} : ${cs.q}]]. Izračunaj centralni ugao ${askLarger ? 'VEĆEG' : 'MANJEG'} od ta dva nepoznata isečka (u stepenima).`,
    hint: `Zbir svih centralnih uglova u krugu je [[360°]]. Oduzmi [[${cs.d0}° + ${cs.d1}°]] da dobiješ zbir preostala dva ugla ([[${rem}°]]), pa reši [[${cs.p}k + ${cs.q}k = ${rem}°]].`,
    answer: {
      numericValue: ans,
      display: `${ans}`,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Zbir preostala dva centralna ugla iznosi [[360° − (${cs.d0}° + ${cs.d1}°) = ${rem}°]].`,
      `Iz razmere [[${cs.p} : ${cs.q}]] imamo [[${cs.p}k + ${cs.q}k = ${rem}°]] ⇒ [[${cs.p + cs.q}k = ${rem}°]] ⇒ [[k = ${unit}°]].`,
      `Nepoznati uglovi su [[${d2}°]] i [[${d3}°]], pa je traženi ugao [[${ans}°]].`
    ],
    visual: {
      type: 'data-pie',
      title: 'Kružni dijagram sa nepoznatim uglovima',
      slices: degs.map((deg, idx) => ({
        label: `Kategorija [[${cs.labels[idx]}]]`,
        percent: (deg * 100) / 360,
        displayLabel: idx < 2 ? `${deg}°` : '?',
        hiddenPercent: idx >= 2,
        colorIndex: idx
      })),
      highlightIndices: [askLarger ? 3 : 2]
    },
    meta: { ...cs, rem, unit, d2, d3, askLarger, ans }
  };
}

/**
 * OP-N3-3 (mc4, visual: data-pie):
 * Proporcija na kružnom dijagramu: ugao α° odgovara k učenika -> koliko učenika odgovara uglu β°?
 */
function genOPN3_3() {
  const CASES = [
    { labels: ['Bicikl', 'Autobus', 'Peške', 'Auto'], degs: [72, 108, 144, 36], knownIdx: 0, askIdx: 2, N: 100 }, // 72°=20 -> 144°=40
    { labels: ['Kino', 'Pozorište', 'Koncert', 'Muzej'], degs: [144, 72, 108, 36], knownIdx: 1, askIdx: 2, N: 80 }, // 72°=16 -> 108°=24
    { labels: ['Jabuka', 'Banana', 'Pomorandža', 'Grožđe'], degs: [108, 90, 90, 72], knownIdx: 3, askIdx: 0, N: 120 }, // 72°=24 -> 108°=36
    { labels: ['More', 'Planina', 'Selo', 'Grad'], degs: [144, 90, 72, 54], knownIdx: 3, askIdx: 0, N: 120 } // 54°=18 -> 144°=48
  ];
  const cs = pick(CASES);
  const kDeg = cs.degs[cs.knownIdx];
  const aDeg = cs.degs[cs.askIdx];
  const kCount = (cs.N * kDeg) / 360;
  const aCount = (cs.N * aDeg) / 360;

  const ansLabel = `[[${aCount}]] učenika`;
  const candidates = [
    {
      label: `[[${aDeg}]] učenika`,
      valueKey: `deg:${aDeg}`,
      mistakeNote: `[[${aDeg}°]] je ugao u STEPENIMA, a ne broj učenika — postavi proporciju [[${kDeg}° : ${kCount} = ${aDeg}° : x]]!`
    },
    {
      label: `[[${Math.round(aCount / 2)}]] učenika`,
      valueKey: `half:${Math.round(aCount / 2)}`,
      mistakeNote: `Proveri proporciju: [[x = (${kCount} · ${aDeg}) / ${kDeg} = ${aCount}]] učenika!`
    },
    {
      label: `[[${aCount + 8}]] učenika`,
      valueKey: `off:${aCount + 8}`,
      mistakeNote: `Jedan učenik zauzima [[${kDeg}° : ${kCount}]], pa na [[${aDeg}°]] dolazi tačno [[${aCount}]] učenika.`
    },
    {
      label: `[[${cs.N}]] učenika`,
      valueKey: `all:${cs.N}`,
      mistakeNote: `[[${cs.N}]] je UKUPAN broj svih anketiranih učenika ([[360°]]), a zadatak traži samo kategoriju „${cs.labels[cs.askIdx]}“ ([[${aCount}]])!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: `ans:${aCount}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'OP-N3-3'),
    topicId: TOPIC_3,
    archetype: 'OP-N3-3',
    kind: 'mc4',
    prompt: `Na kružnom dijagramu dati su centralni uglovi isečaka. Ako kategoriju „${cs.labels[cs.knownIdx]}“ (ugao [[${kDeg}°]]) čini tačno [[${kCount}]] učenika, koliko učenika čini kategoriju „${cs.labels[cs.askIdx]}“ (ugao [[${aDeg}°]])?`,
    hint: `Broj učenika je direktno proporcionalan centralnom uglu isečka: [[${kDeg} : ${kCount} = ${aDeg} : x]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: aCount,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Postavimo direktnu proporciju: [[${kDeg}° : ${kCount} = ${aDeg}° : x]].`,
      `Odatle je [[x = (${kCount} · ${aDeg}) / ${kDeg} = ${aCount}]] učenika.`
    ],
    visual: {
      type: 'data-pie',
      title: 'Centralni uglovi isečaka',
      slices: cs.degs.map((deg, idx) => ({
        label: cs.labels[idx],
        percent: (deg * 100) / 360,
        displayLabel: `${deg}°`,
        colorIndex: idx
      })),
      highlightIndices: [cs.knownIdx, cs.askIdx]
    },
    meta: { ...cs, kDeg, aDeg, kCount, aCount }
  };
}

/* ============================================================================
 * TEMA 4: Kritička analiza grafikona, uočavanje trendova, procena verovatnoće
 *         iz podataka i provera tvrdnji
 * ============================================================================ */

const TOPIC_4 = 'obrada-podataka:advanced:4';

/**
 * OP-N4-1 (mc4, visual: data-multi-line):
 * Kritička analiza višestrukog linijskog dijagrama (trend rasta, presek i provera tvrdnji).
 */
function genOPN4_1() {
  const CASES = [
    {
      title: 'Broj posetilaca dve izložbe (u stotinama)',
      yLabel: 'Posetioci',
      xLabels: ['Jan', 'Feb', 'Mar', 'Apr', 'Maj'],
      s1Name: 'Muzej A',
      s2Name: 'Muzej B',
      s1: [20, 25, 30, 35, 40], // stalno raste za +5, zbir 150
      s2: [35, 30, 30, 25, 20], // opada ili stagnira, zbir 140
      yMin: 0,
      yMax: 45,
      yStep: 10,
      trueStmt: 'Poseta Muzeju A rasla je u svakom mesecu za isti iznos, a oba muzeja su imala istu posetu u martu',
      wrongs: [
        { label: 'Muzej B je tokom svih pet meseci imao veću ukupnu posetu od Muzeja A', valueKey: 'w1', mistakeNote: 'Zbir za Muzej A je [[150]], a za Muzej B [[140]] — Muzej A ima veću ukupnu posetu!' },
        { label: 'Najveća razlika u poseti između dva muzeja bila je u januaru', valueKey: 'w2', mistakeNote: 'U januaru je razlika [[|20 − 35| = 15]], a u maju je čak [[|40 − 20| = 20]]!' },
        { label: 'Poseta Muzeju B je neprekidno opadala svakog meseca', valueKey: 'w3', mistakeNote: 'Između februara i marta poseta Muzeju B je ostala ista ([[30]]) — nije opadala!' }
      ]
    },
    {
      title: 'Mesečna prodaja bicikala i trotineta',
      yLabel: 'Komada',
      xLabels: ['Mar', 'Apr', 'Maj', 'Jun', 'Jul'],
      s1Name: 'Bicikli',
      s2Name: 'Trotineti',
      s1: [15, 20, 25, 35, 45], // zbir 140, skok u junu i julu po +10
      s2: [30, 25, 25, 20, 30], // zbir 130
      yMin: 0,
      yMax: 50,
      yStep: 10,
      trueStmt: 'U julu je prodato tačno za [[50%]] više bicikala nego trotineta',
      wrongs: [
        { label: 'Ukupno je tokom pet meseci prodato više trotineta nego bicikala', valueKey: 'w1', mistakeNote: 'Bicikala je ukupno [[140]], a trotineta [[130]]!' },
        { label: 'Prodaja bicikala je svakog meseca rasla za po [[5]] komada', valueKey: 'w2', mistakeNote: 'Od maja do juna i od juna do jula porast je bio po [[10]] komada, a ne [[5]]!' },
        { label: 'Trotineti su najmanju prodaju imali u maju', valueKey: 'w3', mistakeNote: 'Najmanja prodaja trotineta bila je u junu ([[20]]), a u maju je bila [[25]]!' }
      ]
    }
  ];

  const cs = pick(CASES);
  const { options, correctOptionId } = buildMc4Options(
    { label: cs.trueStmt, valueKey: 'true' },
    cs.wrongs
  );

  return {
    id: nextTaskId(TOPIC_4, 'OP-N4-1'),
    topicId: TOPIC_4,
    archetype: 'OP-N4-1',
    kind: 'mc4',
    prompt: 'Analiziraj trendove na višestrukom linijskom dijagramu i proveri sve tvrdnje računom. Koja tvrdnja je TAČNA?',
    hint: 'Uporedi vrednosti u svakoj tački na grafikonu, saberi ukupne vrednosti po serijama i proveri da li postoje ravni delovi (stagnacija).',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: cs.trueStmt,
      unit: ''
    },
    steps: [
      `Zbir prve serije (${cs.s1Name}) je [[${cs.s1.reduce((a, b) => a + b, 0)}]], a druge (${cs.s2Name}) je [[${cs.s2.reduce((a, b) => a + b, 0)}]].`,
      `Tačna tvrdnja na osnovu grafikona: ${cs.trueStmt}.`
    ],
    visual: {
      type: 'data-multi-line',
      title: cs.title,
      yLabel: cs.yLabel,
      yMin: cs.yMin,
      yMax: cs.yMax,
      yStep: cs.yStep,
      xLabels: cs.xLabels,
      highlightIndex: 2,
      series: [
        { name: cs.s1Name, values: cs.s1, colorIndex: 0 },
        { name: cs.s2Name, values: cs.s2, colorIndex: 1 }
      ]
    },
    meta: { ...cs }
  };
}

/**
 * OP-N4-2 (mc4, visual: data-table):
 * Empirijska verovatnoća iz 2×2 tabele podataka zapisana kao skraćeni vertikalni razlomak [[p/q]]!
 */
function genOPN4_2() {
  const CASES = [
    {
      title: 'Strani jezik u [[VIII]] razredu',
      headers: ['Grupa', 'Engleski', 'Nemački'],
      r1: ['Dečaci', 18, 12],
      r2: ['Devojčice', 24, 6], // ukupno = 60, devojčice = 30, nemački = 18
      askConditional: false,
      promptQ: 'Ako nasumično izaberemo jednog učenika od svih [[60]] učenika, kolika je verovatnoća da je to DEVOJČICA koja uči NEMAČKI?',
      fav: 6,
      den: 60
    },
    {
      title: 'Strani jezik u [[VIII]] razredu',
      headers: ['Grupa', 'Engleski', 'Nemački'],
      r1: ['Dečaci', 15, 9],
      r2: ['Devojčice', 21, 15], // ukupno = 60, devojčice = 36
      askConditional: true,
      promptQ: 'Ako nasumično izaberemo jednog učenika SAMO MEĐU DEVOJČICAMA, kolika je verovatnoća da izabrana devojčica uči NEMAČKI?',
      fav: 15,
      den: 36
    },
    {
      title: 'Kontrola kvaliteta proizvoda',
      headers: ['Smena', 'Ispravni', 'Neispravni'],
      r1: ['Prva smena', 36, 4],
      r2: ['Druga smena', 32, 8], // ukupno = 80, neispravni = 12
      askConditional: false,
      promptQ: 'Ako nasumično izaberemo jedan proizvod iz cele tabele ([[80]] proizvoda), kolika je verovatnoća da je proizvod NEISPRAVAN?',
      fav: 12,
      den: 80
    },
    {
      title: 'Učešće na takmičenjima',
      headers: ['Razred', 'Matematika', 'Fizika'],
      r1: ['[[VII]] razred', 16, 8],
      r2: ['[[VIII]] razred', 14, 10], // ukupno = 48, VIII razred = 24
      askConditional: true,
      promptQ: 'Ako se nasumično bira jedan takmičar SAMO IZ [[VIII]] RAZREDA, kolika je verovatnoća da se takmiči iz FIZIKE?',
      fav: 10,
      den: 24
    }
  ];

  const cs = pick(CASES);
  const totalAll = cs.r1[1] + cs.r1[2] + cs.r2[1] + cs.r2[2];
  const g = gcd(cs.fav, cs.den);
  const p = cs.fav / g;
  const q = cs.den / g;
  const ansStr = `[[${p}/${q}]]`;

  // Distraktori: neskraćeni/pogrešni imenilac (celokupna tabela umesto uslovne!), komplement, zamenjen red
  const gAll = gcd(cs.fav, totalAll);
  const altAllStr = `[[${cs.fav / gAll}/${totalAll / gAll}]]`;
  const compStr = `[[${q - p}/${q}]]`;
  const gOff1 = gcd(cs.fav + 2, cs.den);
  const off1Str = `[[${(cs.fav + 2) / gOff1}/${cs.den / gOff1}]]`;
  const off2Str = `[[${p}/${q + 1}]]`;

  const candidates = [
    {
      label: altAllStr,
      valueKey: `all:${altAllStr}`,
      mistakeNote: `Pažljivo pročitaj iz kog skupa se bira! Ovde je ukupan broj mogućih ishoda [[${cs.den}]], pa je verovatnoća [[${cs.fav}/${cs.den} = ${p}/${q}]]!`
    },
    {
      label: compStr,
      valueKey: `comp:${compStr}`,
      mistakeNote: `${compStr} je verovatnoća SUPROTNOG događaja — traženi događaj ima [[${cs.fav}]] povoljnih od [[${cs.den}]] ishoda ([[${p}/${q}]])!`
    },
    {
      label: off1Str,
      valueKey: `off1:${off1Str}`,
      mistakeNote: `Prebroj tačno povoljne i ukupne ishode: [[${cs.fav}/${cs.den} = ${p}/${q}]].`
    },
    {
      label: off2Str,
      valueKey: `off2:${off2Str}`,
      mistakeNote: `Skraćivanjem razlomka [[${cs.fav}/${cs.den}]] sa [[${g}]] dobijamo [[${p}/${q}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansStr, valueKey: `ans:${p}/${q}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'OP-N4-2'),
    topicId: TOPIC_4,
    archetype: 'OP-N4-2',
    kind: 'mc4',
    prompt: `${cs.promptQ} Zapiši verovatnoću kao neskrativ razlomak.`,
    hint: `Verovatnoća je odnos broja povoljnih ishoda i broja svih mogućih ishoda u navedenom skupu (ovde [[${cs.den}]]), pa skrati razlomak!`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: ansStr,
      unit: ''
    },
    steps: [
      `Broj povoljnih ishoda je [[${cs.fav}]], a broj svih mogućih ishoda u posmatranom skupu iznosi [[${cs.den}]].`,
      `Verovatnoća je [[P = ${cs.fav}/${cs.den} = ${p}/${q}]] (skraćeno sa [[${g}]]).`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: cs.title,
      headers: cs.headers,
      rows: [
        [cs.r1[0], String(cs.r1[1]), String(cs.r1[2])],
        [cs.r2[0], String(cs.r2[1]), String(cs.r2[2])]
      ],
      totalRow: ['Ukupno', String(cs.r1[1] + cs.r2[1]), String(cs.r1[2] + cs.r2[2])]
    },
    meta: { ...cs, totalAll, g, p, q }
  };
}

/**
 * OP-N4-3 (num, unit: '%', visual: data-table):
 * Empirijska verovatnoća u procentima (npr. ocena najmanje 4 iz tabele učestalosti).
 */
function genOPN4_3() {
  const CASES = [
    { freqs: [2, 5, 7, 6], N: 20 },  // >=4: 13/20 = 65%
    { freqs: [1, 4, 11, 9], N: 25 }, // >=4: 20/25 = 80%
    { freqs: [4, 10, 14, 12], N: 40 }, // >=4: 26/40 = 65%
    { freqs: [3, 12, 18, 17], N: 50 }, // >=4: 35/50 = 70%
    { freqs: [2, 8, 9, 6], N: 25 },  // >=4: 15/25 = 60%
    { freqs: [4, 6, 12, 18], N: 40 } // >=4: 30/40 = 75%
  ];
  const cs = pick(CASES);
  const grades = [2, 3, 4, 5];
  const fav = cs.freqs[2] + cs.freqs[3]; // ocena bar 4 (4 ili 5)
  const pct = (fav * 100) / cs.N;

  return {
    id: nextTaskId(TOPIC_4, 'OP-N4-3'),
    topicId: TOPIC_4,
    archetype: 'OP-N4-3',
    kind: 'num',
    prompt: `U tabeli su prikazane ocene svih [[${cs.N}]] učenika sa pismenog zadatka. Izraženo u procentima ([[%]]), kolika je verovatnoća da nasumično izabran učenik ima ocenu NAJMANJE [[4]] (tj. [[4]] ili [[5]])?`,
    hint: `Saberi broj učenika sa ocenom [[4]] i ocenom [[5]], podeli sa ukupnim brojem učenika ([[${cs.N}]]) i pomnoži sa [[100%]].`,
    answer: {
      numericValue: pct,
      display: `${pct}`,
      unit: '%'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ocenu najmanje [[4]] ima [[${cs.freqs[2]} + ${cs.freqs[3]} = ${fav}]] učenika od ukupno [[${cs.N}]].`,
      `Verovatnoća u procentima iznosi [[(${fav} / ${cs.N}) · 100% = ${pct}%]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: `Ocene na pismenom zadatku ([[N = ${cs.N}]])`,
      headers: ['Ocena', 'Broj učenika'],
      rows: grades.map((g, i) => [String(g), String(cs.freqs[i])]),
      totalRow: ['Ukupno', String(cs.N)]
    },
    meta: { ...cs, fav, pct }
  };
}

/**
 * OP-N4-4 (num, unit: '%', visual: data-line):
 * Relativni (procentualni) porast na linijskom dijagramu trenda od početnog do krajnjeg perioda.
 */
function genOPN4_4() {
  const CASES = [
    { xLabels: ['2021', '2022', '2023', '2024', '2025'], vals: [40, 45, 50, 55, 60], yMax: 70, yStep: 10 }, // +50%
    { xLabels: ['2021', '2022', '2023', '2024', '2025'], vals: [50, 55, 60, 65, 70], yMax: 80, yStep: 10 }, // +40%
    { xLabels: ['2021', '2022', '2023', '2024', '2025'], vals: [25, 30, 35, 40, 45], yMax: 50, yStep: 10 }, // +80%
    { xLabels: ['2021', '2022', '2023', '2024', '2025'], vals: [40, 45, 55, 60, 70], yMax: 80, yStep: 10 }, // +75%
    { xLabels: ['2021', '2022', '2023', '2024', '2025'], vals: [50, 55, 60, 60, 65], yMax: 70, yStep: 10 }  // +30%
  ];
  const cs = pick(CASES);
  const vStart = cs.vals[0];
  const vEnd = cs.vals[cs.vals.length - 1];
  const diff = vEnd - vStart;
  const pct = (diff * 100) / vStart;

  return {
    id: nextTaskId(TOPIC_4, 'OP-N4-4'),
    topicId: TOPIC_4,
    archetype: 'OP-N4-4',
    kind: 'num',
    prompt: `Linijski dijagram prikazuje broj članova školske biblioteke od [[2021]]. do [[2025]]. godine. Za koliko procenata ([[%]]) je broj članova PORASTAO od [[2021]]. do [[2025]]. godine?`,
    hint: `Očitaj početnu vrednost u [[2021]]. ([[${vStart}]]) i krajnju u [[2025]]. ([[${vEnd}]]), pa izračunaj relativni porast u odnosu na POČETNU vrednost: [[((v₂ − v₁) / v₁) · 100%]].`,
    answer: {
      numericValue: pct,
      display: `${pct}`,
      unit: '%'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Sa grafikona očitavamo: u [[2021]]. godini bilo je [[${vStart}]], a u [[2025]]. godini [[${vEnd}]] članova (porast za [[${diff}]]).`,
      `Relativni porast u odnosu na [[2021]]. godinu iznosi [[(${diff} / ${vStart}) · 100% = ${pct}%]].`
    ],
    visual: {
      type: 'data-line',
      title: 'Broj članova školske biblioteke',
      yLabel: 'Članova',
      yMax: cs.yMax,
      yStep: cs.yStep,
      points: cs.xLabels.map((lbl, i) => ({ label: lbl, value: cs.vals[i] })),
      highlightIndices: [0, cs.vals.length - 1]
    },
    meta: { ...cs, vStart, vEnd, diff, pct }
  };
}

/* ============================================================================
 * TEMA 5: Rešavanje složenijih problema sa grupisanim podacima
 *         i nepoznatim učestalostima
 * ============================================================================ */

const TOPIC_5 = 'obrada-podataka:advanced:5';

/**
 * OP-N5-1 (num, unit: 'učenika', visual: data-table):
 * Nepoznata učestalost x u tabeli ocena kada je poznata aritmetička sredina M!
 */
function genOPN5_1() {
  // Jednačina: (knownSum + targetGrade * x) / (knownN + x) = M10 / 10
  const EXACT_CASES = [
    { grades: [2, 3, 4, 5], freqs: [2, 4, 6, 8], unknownIdx: 3, mean10: 40 },   // 80 / 20 = 4,0 (x=8, 5 != 4,0)
    { grades: [2, 3, 4, 5], freqs: [4, 4, 6, 6], unknownIdx: 3, mean10: 37 },   // 74 / 20 = 3,7 (x=6, 5 != 3,7)
    { grades: [2, 3, 4, 5], freqs: [2, 6, 8, 4], unknownIdx: 2, mean10: 37 },   // 74 / 20 = 3,7 (x=8, 4 != 3,7)
    { grades: [2, 3, 4, 5], freqs: [5, 5, 5, 10], unknownIdx: 3, mean10: 38 },  // 95 / 25 = 3,8 (x=10, 5 != 3,8)
    { grades: [2, 3, 4, 5], freqs: [3, 6, 9, 12], unknownIdx: 3, mean10: 40 },  // 120 / 30 = 4,0 (x=12, 5 != 4,0)
    { grades: [2, 3, 4, 5], freqs: [2, 8, 6, 4], unknownIdx: 1, mean10: 36 }    // (4+24+24+20)=72 / 20 = 3,6 (x=8, 3 != 3,6)
  ];
  const cs = pick(EXACT_CASES);
  const xAns = cs.freqs[cs.unknownIdx];
  const targetVal = cs.grades[cs.unknownIdx];
  const knownN = cs.freqs.reduce((acc, f, i) => (i === cs.unknownIdx ? acc : acc + f), 0);
  const knownSum = cs.freqs.reduce((acc, f, i) => (i === cs.unknownIdx ? acc : acc + f * cs.grades[i]), 0);
  const meanStr = fmtDec1(cs.mean10);

  return {
    id: nextTaskId(TOPIC_5, 'OP-N5-1'),
    topicId: TOPIC_5,
    archetype: 'OP-N5-1',
    kind: 'num',
    prompt: `U tabeli je prikazana raspodela ocena u jednom odeljenju, ali nedostaje broj učenika koji su dobili ocenu [[${targetVal}]] (označen znakom [[?]]). Ako je prosečna ocena celog odeljenja tačno [[${meanStr}]], koliko je učenika dobilo ocenu [[${targetVal}]]?`,
    hint: `Označi nepoznati broj učenika sa [[x]] i postavi jednačinu za težinski prosek: [[(${knownSum} + ${targetVal}x) / (${knownN} + x) = ${meanStr}]].`,
    answer: {
      numericValue: xAns,
      display: `${xAns}`,
      unit: 'učenika'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Poznati deo tabele ima [[${knownN}]] učenika i zbir ocena [[${knownSum}]].`,
      `Postavimo jednačinu: [[(${knownSum} + ${targetVal}x) / (${knownN} + x) = ${meanStr}]], odnosno [[10(${knownSum} + ${targetVal}x) = ${cs.mean10}(${knownN} + x)]].`,
      `Rešavanjem linearne jednačine dobijamo [[x = ${xAns}]] učenika sa ocenom [[${targetVal}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: `Raspodela ocena (prosek ${meanStr})`,
      headers: ['Ocena', 'Broj učenika'],
      rows: cs.grades.map((g, i) => [String(g), i === cs.unknownIdx ? '?' : String(cs.freqs[i])])
    },
    meta: { ...cs, xAns, targetVal, knownN, knownSum }
  };
}

/**
 * OP-N5-2 (num, unit: 'poena', visual: data-table):
 * Aritmetička sredina grupisanih podataka po intervalima (preko sredina intervala!).
 */
function genOPN5_2() {
  const EXACT = [
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], mids: [5, 15, 25, 35], freqs: [2, 6, 8, 4] },   // N=20, S=440 -> 22
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], mids: [5, 15, 25, 35], freqs: [4, 6, 6, 4] },   // N=20, S=400 -> 20
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], mids: [5, 15, 25, 35], freqs: [5, 5, 10, 5] },  // N=25, S=525 -> 21
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], mids: [5, 15, 25, 35], freqs: [2, 4, 8, 6] },   // N=20, S=480 -> 24
    { intervals: ['10 – 20', '20 – 30', '30 – 40', '40 – 50'], mids: [15, 25, 35, 45], freqs: [4, 6, 6, 4] }, // N=20, S=600 -> 30
    { intervals: ['10 – 20', '20 – 30', '30 – 40', '40 – 50'], mids: [15, 25, 35, 45], freqs: [2, 6, 8, 4] }  // N=20, S=640 -> 32
  ];
  const cs = pick(EXACT);
  const N = cs.freqs.reduce((a, b) => a + b, 0);
  const S = cs.mids.reduce((acc, mid, i) => acc + mid * cs.freqs[i], 0);
  const mean = S / N;

  return {
    id: nextTaskId(TOPIC_5, 'OP-N5-2'),
    topicId: TOPIC_5,
    archetype: 'OP-N5-2',
    kind: 'num',
    prompt: `Rezultati [[${N}]] učenika na testu grupisani su u intervale u tabeli. Koristeći SREDINE intervala ([[${cs.mids.join(', ')}]]), izračunaj aritmetičku sredinu broja poena.`,
    hint: 'Pomnoži sredinu svakog intervala brojem učenika u tom intervalu, saberi proizvode i podeli ukupnim brojem učenika!',
    answer: {
      numericValue: mean,
      display: `${mean}`,
      unit: 'poena'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Zbir proizvoda sredina intervala i učestalosti je [[S = ${cs.mids.map((m, i) => `${m} · ${cs.freqs[i]}`).join(' + ')} = ${S}]].`,
      `Aritmetička sredina grupisanih podataka iznosi [[${S} : ${N} = ${mean}]] poena.`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: `Grupisani poeni na testu ([[N = ${N}]])`,
      headers: ['Interval poena', 'Broj učenika'],
      rows: cs.intervals.map((iv, i) => [iv, String(cs.freqs[i])]),
      totalRow: ['Ukupno', String(N)]
    },
    meta: { ...cs, N, S, mean }
  };
}

/**
 * OP-N5-3 (mc4, visual: data-table):
 * Grupisani podaci sa dve nepoznate učestalosti x i y (uz uslov y = 2x ili y = x + d) i ukupnim brojem N!
 */
function genOPN5_3() {
  const CASES = [
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], f0: 4, f3: 8, N: 30, mult: 2, x: 6, y: 12 }, // 4 + x + 2x + 8 = 30 -> 3x=18 -> x=6, y=12
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], f0: 5, f3: 7, N: 36, mult: 2, x: 8, y: 16 }, // 3x=24 -> x=8, y=16
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], f0: 6, f3: 6, N: 40, mult: 3, x: 7, y: 21 }, // 4x=28 -> x=7, y=21
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], f0: 3, f3: 9, N: 32, mult: 3, x: 5, y: 15 }, // 4x=20 -> x=5, y=15
    { intervals: ['0 – 10', '10 – 20', '20 – 30', '30 – 40'], f0: 4, f3: 10, N: 38, mult: 2, x: 8, y: 16 } // 3x=24 -> x=8, y=16
  ];
  const cs = pick(CASES);
  const rem = cs.N - cs.f0 - cs.f3;

  const ansLabel = `[[x = ${cs.x}]], [[y = ${cs.y}]]`;
  const candidates = [
    {
      label: `[[x = ${cs.y}]], [[y = ${cs.x}]]`,
      valueKey: 'swap',
      mistakeNote: `Zamenio si nepoznate! Uslov kaže da je [[y = ${cs.mult}x]], pa je [[y]] veće: [[x = ${cs.x}]], [[y = ${cs.y}]]!`
    },
    {
      label: `[[x = ${rem / 2}]], [[y = ${rem / 2}]]`,
      valueKey: 'half',
      mistakeNote: `Podelio si preostalih [[${rem}]] učenika napola umesto u razmeri [[1 : ${cs.mult}]] (podeli sa [[${cs.mult + 1}]])!`
    },
    {
      label: `[[x = ${cs.x + 2}]], [[y = ${cs.y - 2}]]`,
      valueKey: 'off',
      mistakeNote: `Za [[x = ${cs.x + 2}]] i [[y = ${cs.y - 2}]] ne važi uslov [[y = ${cs.mult}x]]!`
    },
    {
      label: `[[x = ${cs.x + 1}]], [[y = ${cs.mult * (cs.x + 1)}]]`,
      valueKey: 'over',
      mistakeNote: `Zbir svih učestalosti mora biti tačno [[${cs.N}]], pa je [[x + ${cs.mult}x = ${rem}]] ⇒ [[x = ${cs.x}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: 'ans' },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'OP-N5-3'),
    topicId: TOPIC_5,
    archetype: 'OP-N5-3',
    kind: 'mc4',
    prompt: `U tabeli grupisanih rezultata za ukupno [[${cs.N}]] učenika nedostaju dve učestalosti [[x]] i [[y]]. Poznato je da u intervalu [[20 – 30]] ima [[${cs.mult}]] puta više učenika nego u intervalu [[10 – 20]] ([[y = ${cs.mult}x]]). Odredi tačne vrednosti [[x]] i [[y]].`,
    hint: `Zbir svih učestalosti je [[${cs.N}]]: postavi jednačinu [[${cs.f0} + x + ${cs.mult}x + ${cs.f3} = ${cs.N}]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Zbir dve nepoznate učestalosti je [[x + y = ${cs.N} − (${cs.f0} + ${cs.f3}) = ${rem}]].`,
      `Uvrstimo [[y = ${cs.mult}x]]: [[${cs.mult + 1}x = ${rem}]] ⇒ [[x = ${cs.x}]], pa je [[y = ${cs.mult} · ${cs.x} = ${cs.y}]].`
    ],
    visual: {
      type: 'data-table',
      variant: 'standard',
      title: `Grupisani rezultati ([[N = ${cs.N}]])`,
      headers: ['Interval poena', 'Broj učenika'],
      rows: [
        [cs.intervals[0], String(cs.f0)],
        [cs.intervals[1], '[[x]]'],
        [cs.intervals[2], '[[y]]'],
        [cs.intervals[3], String(cs.f3)]
      ],
      totalRow: ['Ukupno', String(cs.N)]
    },
    meta: { ...cs, rem }
  };
}

/* ============================================================================
 * IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA (MA.3.5)
 * ============================================================================ */

export const OBRADA_ADVANCED_GENERATORS = {
  [TOPIC_1]: [
    { id: 'OP-N1-1', archetype: 'OP-N1-1', kind: 'num', generate: genOPN1_1 },
    { id: 'OP-N1-2', archetype: 'OP-N1-2', kind: 'num', generate: genOPN1_2 },
    { id: 'OP-N1-3', archetype: 'OP-N1-3', kind: 'mc4', generate: genOPN1_3 },
    { id: 'OP-N1-4', archetype: 'OP-N1-4', kind: 'mc4', generate: genOPN1_4 }
  ],
  [TOPIC_2]: [
    { id: 'OP-N2-1', archetype: 'OP-N2-1', kind: 'num', generate: genOPN2_1 },
    { id: 'OP-N2-2', archetype: 'OP-N2-2', kind: 'num', generate: genOPN2_2 },
    { id: 'OP-N2-3', archetype: 'OP-N2-3', kind: 'mc4', generate: genOPN2_3 },
    { id: 'OP-N2-4', archetype: 'OP-N2-4', kind: 'mc4', generate: genOPN2_4 }
  ],
  [TOPIC_3]: [
    { id: 'OP-N3-1', archetype: 'OP-N3-1', kind: 'num', generate: genOPN3_1 },
    { id: 'OP-N3-2', archetype: 'OP-N3-2', kind: 'num', generate: genOPN3_2 },
    { id: 'OP-N3-3', archetype: 'OP-N3-3', kind: 'mc4', generate: genOPN3_3 }
  ],
  [TOPIC_4]: [
    { id: 'OP-N4-1', archetype: 'OP-N4-1', kind: 'mc4', generate: genOPN4_1 },
    { id: 'OP-N4-2', archetype: 'OP-N4-2', kind: 'mc4', generate: genOPN4_2 },
    { id: 'OP-N4-3', archetype: 'OP-N4-3', kind: 'num', generate: genOPN4_3 },
    { id: 'OP-N4-4', archetype: 'OP-N4-4', kind: 'num', generate: genOPN4_4 }
  ],
  [TOPIC_5]: [
    { id: 'OP-N5-1', archetype: 'OP-N5-1', kind: 'num', generate: genOPN5_1 },
    { id: 'OP-N5-2', archetype: 'OP-N5-2', kind: 'num', generate: genOPN5_2 },
    { id: 'OP-N5-3', archetype: 'OP-N5-3', kind: 'mc4', generate: genOPN5_3 }
  ]
};

export const ALL_OBRADA_ADVANCED_GENERATORS = Object.values(OBRADA_ADVANCED_GENERATORS).flat();

let registered = false;

export function registerObradaAdvancedTasks() {
  if (registered) return;
  for (const [topicId, generators] of Object.entries(OBRADA_ADVANCED_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
  registered = true;
}
