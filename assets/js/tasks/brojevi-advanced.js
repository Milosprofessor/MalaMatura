/**
 * Faza 2 — Matematički generatori za oblast:
 * Brojevi i operacije sa njima — Napredni nivo (MA.3.1)
 *
 * Pokriva svih 5 tema (brojevi-operacije:advanced:1 .. 5) i tačno 18 pedagoških arhetipova
 * (BR-N1-1 .. BR-N5-3: 9 mc4 + 9 num).
 * Čist ES modul bez spoljnih zavisnosti, bez .toFixed(), bez float grešaka u računici,
 * bez eval/innerHTML.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), koren √, Unicode eksponenti i [[...]] zaštita za ćirilicu.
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
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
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

function lcm3(a, b, c) {
  return lcm(lcm(a, b), c);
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

const SUP_DIGITS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

function toSup(n) {
  return String(Math.trunc(n))
    .split('')
    .map((ch) => (ch === '-' ? '⁻' : SUP_DIGITS[Number(ch)] ?? ch))
    .join('');
}

/**
 * Formatira k·√d (za ceo k i celo d > 1 bez kvadratnog faktora).
 */
function fmtRadical(k, d) {
  if (k === 0) return '0';
  if (k === 1) return `√${d}`;
  if (k === -1) return `−√${d}`;
  return `${fmtInt(k)}√${d}`;
}

/**
 * Srpska promena imenica uz brojeve:
 * 1, 21, 31... (ali ne 11) -> form1
 * 2, 3, 4, 22, 23, 24... (ali ne 12–14) -> form234
 * ostalo -> form5
 */
function pluralSr(n, form1, form234, form5) {
  const a = Math.abs(Math.trunc(n));
  const mod100 = a % 100;
  const mod10 = a % 10;
  if (mod100 >= 11 && mod100 <= 14) return form5;
  if (mod10 === 1) return form1;
  if (mod10 >= 2 && mod10 <= 4) return form234;
  return form5;
}

/**
 * Sastavlja tačno 4 jedinstvene MC4 opcije bez kolizija po labeli ili valueKey.
 */
function buildMc4Options(correctSpec, distractorSpecs) {
  const usedLabels = new Set([correctSpec.label]);
  const usedKeys = new Set([correctSpec.valueKey]);
  const chosen = [];

  for (const cand of distractorSpecs) {
    if (!cand || !cand.label || !cand.valueKey) continue;
    if (usedLabels.has(cand.label) || usedKeys.has(cand.valueKey)) continue;
    usedLabels.add(cand.label);
    usedKeys.add(cand.valueKey);
    chosen.push(cand);
    if (chosen.length === 3) break;
  }

  if (chosen.length < 3) {
    throw new Error(`Nedovoljno jedinstvenih distraktora za ${correctSpec.label} (dobijeno ${chosen.length})`);
  }

  const all = shuffle([
    { ...correctSpec, isCorrect: true },
    ...chosen.map((d) => ({ ...d, isCorrect: false }))
  ]);

  const ids = ['a', 'b', 'c', 'd'];
  let correctOptionId = 'a';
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

function intSqrtFloor(n) {
  let r = Math.floor(Math.sqrt(n));
  while ((r + 1) * (r + 1) <= n) r += 1;
  while (r * r > n) r -= 1;
  return r;
}

/* ============================================================================
 * TEMA 1: Operacije sa realnim i iracionalnim brojevima,
 *         delimično korenovanje i racionalisanje imenioca (MA.3.1)
 * ============================================================================ */

const TOPIC_1 = 'brojevi-operacije:advanced:1';

/**
 * BR-N1-1 (mc4): Delimično korenovanje i sabiranje/oduzimanje sličnih korena.
 */
function genBRN1_1() {
  const CASES = [
    { d: 2, terms: [{ c: 1, k: 5, sign: 1 }, { c: 1, k: 3, sign: 1 }, { c: 1, k: 2, sign: -1 }] },   // √50 + √18 − √8 = 6√2
    { d: 2, terms: [{ c: 1, k: 6, sign: 1 }, { c: 1, k: 4, sign: -1 }, { c: 1, k: 2, sign: 1 }] },   // √72 − √32 + √8 = 4√2
    { d: 2, terms: [{ c: 2, k: 3, sign: 1 }, { c: 1, k: 5, sign: -1 }, { c: 1, k: 2, sign: 1 }] },   // 2√18 − √50 + √8 = 3√2
    { d: 3, terms: [{ c: 1, k: 3, sign: 1 }, { c: 1, k: 2, sign: 1 }, { c: 1, k: 4, sign: -1 }] },   // √27 + √12 − √48 = √3
    { d: 3, terms: [{ c: 2, k: 3, sign: 1 }, { c: 1, k: 2, sign: -1 }, { c: 1, k: 5, sign: 1 }] },   // 2√27 − √12 + √75 = 9√3
    { d: 3, terms: [{ c: 1, k: 5, sign: 1 }, { c: 1, k: 3, sign: -1 }, { c: 2, k: 2, sign: 1 }] },   // √75 − √27 + 2√12 = 6√3
    { d: 5, terms: [{ c: 1, k: 3, sign: 1 }, { c: 1, k: 2, sign: 1 }, { c: 1, k: 1, sign: -1 }] },   // √45 + √20 − √5 = 4√5
    { d: 5, terms: [{ c: 1, k: 4, sign: 1 }, { c: 1, k: 3, sign: -1 }, { c: 2, k: 2, sign: 1 }] },   // √80 − √45 + 2√20 = 5√5
    { d: 6, terms: [{ c: 1, k: 2, sign: 1 }, { c: 1, k: 3, sign: 1 }, { c: 1, k: 1, sign: -1 }] },   // √24 + √54 − √6 = 4√6
    { d: 7, terms: [{ c: 1, k: 2, sign: 1 }, { c: 1, k: 3, sign: 1 }, { c: 1, k: 1, sign: -1 }] }    // √28 + √63 − √7 = 4√7
  ];

  const c = pick(CASES);
  const netCoeff = c.terms.reduce((acc, t) => acc + t.sign * t.c * t.k, 0);
  const naiveRadSum = c.terms.reduce((acc, t) => acc + t.sign * t.c * (t.k * t.k * c.d), 0);

  const exprParts = c.terms.map((t, idx) => {
    const rad = t.k * t.k * c.d;
    const body = t.c === 1 ? `√${rad}` : `${t.c}√${rad}`;
    if (idx === 0) return body;
    return `${t.sign > 0 ? '+' : '−'} ${body}`;
  });
  const exprStr = exprParts.join(' ');

  const stepExpand = c.terms
    .map((t, idx) => {
      const val = t.c * t.k;
      const body = fmtRadical(val, c.d);
      if (idx === 0) return body;
      return `${t.sign > 0 ? '+' : '−'} ${body}`;
    })
    .join(' ');

  const ansStr = fmtRadical(netCoeff, c.d);
  const sumAllCoeffs = c.terms.reduce((acc, t) => acc + t.c * t.k, 0);

  const candidates = [
    {
      label: `[[${fmtRadical(netCoeff + 2, c.d)}]]`,
      valueKey: `rad:${netCoeff + 2}:${c.d}`,
      mistakeNote: `Proveri izvlačenje faktora ispred korena i znakove: dobija se [[${stepExpand} = ${ansStr}]].`
    },
    {
      label: `[[${fmtRadical(sumAllCoeffs, c.d)}]]`,
      valueKey: `rad:${sumAllCoeffs}:${c.d}`,
      mistakeNote: 'Obrati pažnju na znak minus ([[−]]) — jedan od korena se ODUZIMA, a ne sabira!'
    },
    {
      label: naiveRadSum > 1 ? `[[√${naiveRadSum}]]` : `[[${fmtRadical(netCoeff + 1, c.d)}]]`,
      valueKey: naiveRadSum > 1 ? `rawsqrt:${naiveRadSum}` : `rad:${netCoeff + 1}:${c.d}`,
      mistakeNote: 'Koreni se NE sabiraju tako što sabereš potkorene brojeve! Prvo delimično korenuj svaki član.'
    },
    {
      label: `[[${fmtRadical(Math.max(1, netCoeff - 1), c.d)}]]`,
      valueKey: `rad:${Math.max(1, netCoeff - 1)}:${c.d}`,
      mistakeNote: `Saberi pažljivo koeficijente uz [[√${c.d}]]: tačan rezultat je [[${ansStr}]].`
    },
    {
      label: `[[${fmtInt(netCoeff * c.d)}]]`,
      valueKey: `int:${netCoeff * c.d}`,
      mistakeNote: `Pri sabiranju sličnih korena [[√${c.d}]] ostaje u rezultatu — ne pretvara se u ceo broj [[${c.d}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: `rad:${netCoeff}:${c.d}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'BR-N1-1'),
    topicId: TOPIC_1,
    archetype: 'BR-N1-1',
    kind: 'mc4',
    prompt: `Izračunaj vrednost izraza [[${exprStr}]].`,
    hint: `Svaki potkoreni broj zapiši kao proizvod potpunog kvadrata i broja [[${c.d}]], izvuci koren ispred, pa sredi slične korene.`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: [
      `Primenimo delimično korenovanje (izvučemo potpune kvadrate ispred korena): [[${exprStr} = ${stepExpand}]].`,
      `Svedemo slične korene uz [[√${c.d}]]: [[${stepExpand} = ${ansStr}]].`
    ],
    visual: null,
    meta: { d: c.d, terms: c.terms, netCoeff }
  };
}

/**
 * BR-N1-2 (num): Proizvod iracionalnih izraza koji daje tačan ceo broj:
 * (a + b√d)(a − b√d) = a² − b²d  ili  (√m + √n)² − 2√(mn) = m + n.
 */
function genBRN1_2() {
  const variant = pick(['diffSquares', 'diffSquares', 'sqCancel']);

  if (variant === 'diffSquares') {
    const CASES = [
      { a: 5, b: 1, d: 7 },   // 25 - 7 = 18
      { a: 4, b: 1, d: 11 },  // 16 - 11 = 5
      { a: 3, b: 1, d: 13 },  // 9 - 13 = -4
      { a: 3, b: 2, d: 2 },   // 9 - 8 = 1
      { a: 2, b: 1, d: 7 },   // 4 - 7 = -3
      { a: 5, b: 2, d: 3 },   // 25 - 12 = 13
      { a: 4, b: 2, d: 5 },   // 16 - 20 = -4
      { a: 6, b: 2, d: 7 },   // 36 - 28 = 8
      { a: 3, b: 2, d: 5 },   // 9 - 20 = -11
      { a: 7, b: 3, d: 5 }    // 49 - 45 = 4
    ];
    const c = pick(CASES);
    const secondTerm = c.b === 1 ? `√${c.d}` : `${c.b}√${c.d}`;
    const a2 = c.a * c.a;
    const b2d = c.b * c.b * c.d;
    const ans = a2 - b2d;

    return {
      id: nextTaskId(TOPIC_1, 'BR-N1-2'),
      topicId: TOPIC_1,
      archetype: 'BR-N1-2',
      kind: 'num',
      prompt: `Izračunaj tačnu vrednost izraza [[(${c.a} + ${secondTerm}) · (${c.a} − ${secondTerm})]].`,
      hint: 'Primeni formulu za razliku kvadrata: [[(A + B)(A − B) = A² − B²]].',
      answer: {
        numericValue: ans,
        display: `${fmtInt(ans)}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Primenjujemo formulu [[(A + B)(A − B) = A² − B²]]: [[${c.a}² − (${secondTerm})²]].`,
        `Izračunamo kvadrate: [[${a2} − ${b2d} = ${fmtInt(ans)}]].`
      ],
      visual: null,
      meta: { variant, a: c.a, b: c.b, d: c.d, ans }
    };
  }

  // variant === 'sqCancel': (√m + √n)² − 2√(mn) = m + n  ili  (√m − √n)² + 2√(mn) = m + n
  const PAIRS = [
    { m: 7, n: 3 },
    { m: 11, n: 2 },
    { m: 6, n: 5 },
    { m: 13, n: 3 },
    { m: 10, n: 7 },
    { m: 15, n: 2 }
  ];
  const p = pick(PAIRS);
  const plusInParen = pick([true, false]);
  const ans = p.m + p.n;
  const prod = p.m * p.n;
  const expr = plusInParen
    ? `(√${p.m} + √${p.n})² − 2√${prod}`
    : `(√${p.m} − √${p.n})² + 2√${prod}`;

  return {
    id: nextTaskId(TOPIC_1, 'BR-N1-2'),
    topicId: TOPIC_1,
    archetype: 'BR-N1-2',
    kind: 'num',
    prompt: `Izračunaj tačnu vrednost izraza [[${expr}]].`,
    hint: 'Razvij kvadrat binoma [[(A ± B)² = A² ± 2AB + B²]], a zatim skrati suprotne članove sa korenom.',
    answer: {
      numericValue: ans,
      display: `${fmtInt(ans)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      plusInParen
        ? `Razvijemo kvadrat zbira: [[(√${p.m} + √${p.n})² = ${p.m} + 2√${prod} + ${p.n}]].`
        : `Razvijemo kvadrat razlike: [[(√${p.m} − √${p.n})² = ${p.m} − 2√${prod} + ${p.n}]].`,
      `Članovi sa [[2√${prod}]] se potiru, pa ostaje [[${p.m} + ${p.n} = ${ans}]].`
    ],
    visual: null,
    meta: { variant, m: p.m, n: p.n, plusInParen, ans }
  };
}

/**
 * BR-N1-3 (mc4): Racionalisanje imenioca oblika A / √d i A / (√m ± √n).
 */
function genBRN1_3() {
  const variant = pick(['mono', 'binom']);

  if (variant === 'mono') {
    const CASES = [
      { A: 6, d: 2 },   // 3√2
      { A: 10, d: 2 },  // 5√2
      { A: 12, d: 3 },  // 4√3
      { A: 15, d: 3 },  // 5√3
      { A: 10, d: 5 },  // 2√5
      { A: 15, d: 5 },  // 3√5
      { A: 14, d: 7 },  // 2√7
      { A: 18, d: 6 }   // 3√6
    ];
    const c = pick(CASES);
    const q = c.A / c.d;
    const ansStr = `${q}√${c.d}`;

    const candidates = [
      {
        label: `[[${c.A}√${c.d}]]`,
        valueKey: `mono:${c.A}:${c.d}`,
        mistakeNote: `Kada proširiš razlomak sa [[√${c.d}]], u imeniocu se dobija [[${c.d}]], pa moraš podeliti [[${c.A} : ${c.d} = ${q}]]!`
      },
      {
        label: `[[${fmtInt(q)}]]`,
        valueKey: `int:${q}`,
        mistakeNote: `U brojiocu ostaje [[√${c.d}]]: [[(${c.A} · √${c.d}) / ${c.d} = ${ansStr}]].`
      },
      {
        label: `[[${q + 1}√${c.d}]]`,
        valueKey: `mono:${q + 1}:${c.d}`,
        mistakeNote: `Proveri deljenje: [[${c.A} : ${c.d} = ${q}]], pa je rezultat [[${ansStr}]].`
      },
      {
        label: `[[${c.d}√${q}]]`,
        valueKey: `swap:${c.d}:${q}`,
        mistakeNote: `Koren ostaje nad brojem [[${c.d}]], a koeficijent ispred je [[${c.A} : ${c.d} = ${q}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ansStr}]]`, valueKey: `mono:${q}:${c.d}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'BR-N1-3'),
      topicId: TOPIC_1,
      archetype: 'BR-N1-3',
      kind: 'mc4',
      prompt: `Racionališi imenilac razlomka [[${c.A} / √${c.d}]] i zapiši izraz u najjednostavnijem obliku.`,
      hint: `Proširi i brojilac i imenilac sa [[√${c.d}]], a zatim skrati sa [[${c.d}]].`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${ansStr}]]`,
        unit: ''
      },
      steps: [
        `Proširimo razlomak sa [[√${c.d}]]: [[(${c.A} · √${c.d}) / (√${c.d} · √${c.d}) = (${c.A}√${c.d}) / ${c.d}]].`,
        `Skratimo [[${c.A}]] i [[${c.d}]]: rezultat je [[${ansStr}]].`
      ],
      visual: null,
      meta: { variant, A: c.A, d: c.d, q }
    };
  }

  // variant === 'binom': A / (√m − n) ili A / (√m − √n) gde je razlika kvadrata = A (rezultat čist binom)
  const CASES = [
    { A: 4, p: '√5', q: '1', p2: 5, q2: 1, sign: -1 },   // 4 / (√5 − 1) = √5 + 1
    { A: 3, p: '√7', q: '2', p2: 7, q2: 4, sign: -1 },   // 3 / (√7 − 2) = √7 + 2
    { A: 2, p: '√5', q: '√3', p2: 5, q2: 3, sign: -1 },  // 2 / (√5 − √3) = √5 + √3
    { A: 2, p: '√7', q: '√5', p2: 7, q2: 5, sign: -1 },  // 2 / (√7 − √5) = √7 + √5
    { A: 4, p: '√6', q: '√2', p2: 6, q2: 2, sign: -1 },  // 4 / (√6 − √2) = √6 + √2
    { A: 2, p: '√6', q: '2', p2: 6, q2: 4, sign: 1 },    // 2 / (√6 + 2) = √6 − 2
    { A: 3, p: '√5', q: '√2', p2: 5, q2: 2, sign: 1 },   // 3 / (√5 + √2) = √5 − √2
    { A: 5, p: '√7', q: '√2', p2: 7, q2: 2, sign: 1 }    // 5 / (√7 + √2) = √7 − √2
  ];
  const c = pick(CASES);
  const denomSign = c.sign > 0 ? '+' : '−';
  const conjSign = c.sign > 0 ? '−' : '+';
  const denomDiff = c.p2 - c.q2; // === c.A
  const ansStr = `${c.p} ${conjSign} ${c.q}`;
  const wrongSignStr = `${c.p} ${denomSign} ${c.q}`;
  const wrongNoCancel = `${c.A}(${c.p} ${conjSign} ${c.q})`;
  const wrongSumDen = `(${c.p} ${conjSign} ${c.q}) / ${c.p2 + c.q2}`;

  const candidates = [
    {
      label: `[[${wrongSignStr}]]`,
      valueKey: `wrongSign`,
      mistakeNote: `Razlomak se proširuje konjugovanim izrazom sa SUPROTNIM znakom: [[${c.p} ${conjSign} ${c.q}]]!`
    },
    {
      label: `[[${wrongNoCancel}]]`,
      valueKey: `noCancel`,
      mistakeNote: `U imeniocu se dobija [[${c.p2} − ${c.q2} = ${denomDiff}]], što se skraćuje sa brojiocem [[${c.A}]]!`
    },
    {
      label: `[[${wrongSumDen}]]`,
      valueKey: `sumDen`,
      mistakeNote: `Po razlici kvadrata imenilac je [[${c.p2} − ${c.q2} = ${denomDiff}]], a ne zbir [[${c.p2} + ${c.q2}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: `ok:${ansStr}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'BR-N1-3'),
    topicId: TOPIC_1,
    archetype: 'BR-N1-3',
    kind: 'mc4',
    prompt: `Racionališi imenilac razlomka [[${c.A} / (${c.p} ${denomSign} ${c.q})]].`,
    hint: `Proširi razlomak konjugovanim izrazom [[(${c.p} ${conjSign} ${c.q})]] i primeni razliku kvadrata u imeniocu.`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: [
      `Proširimo razlomak sa [[${c.p} ${conjSign} ${c.q}]]: u imeniocu je [[(${c.p})² − (${c.q})² = ${c.p2} − ${c.q2} = ${denomDiff}]].`,
      `Skratimo [[${c.A}]] u brojiocu i [[${denomDiff}]] u imeniocu i dobijamo [[${ansStr}]].`
    ],
    visual: null,
    meta: { variant, A: c.A, p2: c.p2, q2: c.q2, denomDiff }
  };
}

/**
 * BR-N1-4 (mc4): Kvadrat binoma sa korenima i čuvena ZVKOV zamka √((a − √b)²) = |a − √b|.
 */
function genBRN1_4() {
  const variant = pick(['absRoot', 'absRoot', 'sqBinom']);

  if (variant === 'absRoot') {
    // a < √b => a − √b < 0 => √((a − √b)²) = |a − √b| = √b − a
    const CASES = [
      { a: 2, b: 5 },
      { a: 2, b: 7 },
      { a: 3, b: 10 },
      { a: 3, b: 11 },
      { a: 3, b: 13 },
      { a: 4, b: 19 },
      { a: 4, b: 21 },
      { a: 5, b: 29 }
    ];
    const c = pick(CASES);
    const ansStr = `√${c.b} − ${c.a}`;
    const trapStr = `${c.a} − √${c.b}`;
    const sumStr = `${c.a} + √${c.b}`;
    const diffInt = c.b - c.a * c.a;

    const candidates = [
      {
        label: `[[${trapStr}]]`,
        valueKey: 'trapSign',
        mistakeNote: `Zamka! Kako je [[${c.a} = √${c.a * c.a} < √${c.b}]], broj [[${c.a} − √${c.b}]] je NEGATIVAN, a kvadratni koren je uvek nenegativan: [[√(x²) = |x| = ${ansStr}]]!`
      },
      {
        label: `[[${sumStr}]]`,
        valueKey: 'sum',
        mistakeNote: `Suprotan broj od [[${c.a} − √${c.b}]] je [[−(${c.a} − √${c.b}) = ${ansStr}]], a ne zbir [[${sumStr}]].`
      },
      {
        label: `[[${fmtInt(diffInt)}]]`,
        valueKey: `int:${diffInt}`,
        mistakeNote: 'Ne kvadrira se svaki član zasebno! Primeni [[√(x²) = |x|]].'
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ansStr}]]`, valueKey: 'ans' },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'BR-N1-4'),
      topicId: TOPIC_1,
      archetype: 'BR-N1-4',
      kind: 'mc4',
      prompt: `Čemu je jednak izraz [[√((${c.a} − √${c.b})²)]]?`,
      hint: `Primenjujemo [[√(x²) = |x|]]. Prvo uporedi [[${c.a} = √${c.a * c.a}]] i [[√${c.b}]] da vidiš kog je znaka izraz u zagradi!`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${ansStr}]]`,
        unit: ''
      },
      steps: [
        `Važi [[√((${c.a} − √${c.b})²) = |${c.a} − √${c.b}|]].`,
        `Pošto je [[${c.a} = √${c.a * c.a} < √${c.b}]], izraz [[${c.a} − √${c.b}]] je negativan, pa je [[|${c.a} − √${c.b}| = ${ansStr}]].`
      ],
      visual: null,
      meta: { variant, a: c.a, b: c.b }
    };
  }

  // variant === 'sqBinom': (a − √b)² = (a² + b) − 2a√b  ili  (√m + √n)² = (m + n) + 2√(mn)
  const CASES = [
    { a: 3, b: 2, sign: -1 }, // 11 − 6√2
    { a: 3, b: 5, sign: -1 }, // 14 − 6√5
    { a: 4, b: 3, sign: -1 }, // 19 − 8√3
    { a: 2, b: 7, sign: 1 },  // 11 + 4√7
    { a: 5, b: 2, sign: -1 }, // 27 − 10√2
    { a: 3, b: 7, sign: 1 }   // 16 + 6√7
  ];
  const c = pick(CASES);
  const sgn = c.sign > 0 ? '+' : '−';
  const ratPart = c.a * c.a + c.b;
  const radCoeff = 2 * c.a;
  const ansStr = `${ratPart} ${sgn} ${radCoeff}√${c.b}`;

  const candidates = [
    {
      label: `[[${c.a * c.a - c.b}]]`,
      valueKey: 'noMidSub',
      mistakeNote: `Zaboravio si dvostruki proizvod [[2 · ${c.a} · √${c.b}]] i pomešao znak kod [[(√${c.b})² = +${c.b}]]!`
    },
    {
      label: `[[${ratPart}]]`,
      valueKey: 'noMidAdd',
      mistakeNote: `U kvadratu binoma [[(A ${sgn} B)² = A² ${sgn} 2AB + B²]] ne sme se izostaviti srednji član [[${radCoeff}√${c.b}]]!`
    },
    {
      label: `[[${ratPart} ${sgn} ${c.a}√${c.b}]]`,
      valueKey: 'forgot2',
      mistakeNote: `Srednji član je DVOSTRUKI proizvod: [[2 · ${c.a} · √${c.b} = ${radCoeff}√${c.b}]], a ne [[${c.a}√${c.b}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: 'ans' },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'BR-N1-4'),
    topicId: TOPIC_1,
    archetype: 'BR-N1-4',
    kind: 'mc4',
    prompt: `Razvij i sredi izraz [[(${c.a} ${sgn} √${c.b})²]].`,
    hint: `Primeni formulu za kvadrat binoma [[(A ${sgn} B)² = A² ${sgn} 2AB + B²]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: [
      `Primenimo kvadrat binoma: [[${c.a}² ${sgn} 2 · ${c.a} · √${c.b} + (√${c.b})² = ${c.a * c.a} ${sgn} ${radCoeff}√${c.b} + ${c.b}]].`,
      `Saberemo cele brojeve: [[${c.a * c.a} + ${c.b} = ${ratPart}]], pa je rezultat [[${ansStr}]].`
    ],
    visual: null,
    meta: { variant, a: c.a, b: c.b, sign: c.sign, ratPart, radCoeff }
  };
}

/* ============================================================================
 * TEMA 2: Uzastopne procentne promene (višestruki popusti, poskupljenja, smese i kamate)
 * ============================================================================ */

const TOPIC_2 = 'brojevi-operacije:advanced:2';

/**
 * BR-N2-1 (num, unit: 'dinara'): Dve uzastopne procentne promene cene (uvek tačni celi dinari).
 */
function genBRN2_1() {
  const ITEMS = ['jakna', 'patike', 'bicikl', 'ranac', 'trotinet', 'tablet'];
  const CASES = [
    { c0: 4000, p1: 20, s1: 1, p2: 20, s2: -1 },  // 4000 -> 4800 -> 3840
    { c0: 5000, p1: 10, s1: 1, p2: 10, s2: -1 },  // 5000 -> 5500 -> 4950
    { c0: 6000, p1: 20, s1: -1, p2: 15, s2: -1 }, // 6000 -> 4800 -> 4080
    { c0: 8000, p1: 25, s1: -1, p2: 20, s2: -1 }, // 8000 -> 6000 -> 4800
    { c0: 4000, p1: 25, s1: 1, p2: 20, s2: -1 },  // 4000 -> 5000 -> 4000
    { c0: 5000, p1: 20, s1: -1, p2: 10, s2: -1 }, // 5000 -> 4000 -> 3600
    { c0: 3000, p1: 20, s1: 1, p2: 10, s2: 1 },   // 3000 -> 3600 -> 3960
    { c0: 10000, p1: 15, s1: -1, p2: 20, s2: -1 }, // 10000 -> 8500 -> 6800
    { c0: 6000, p1: 30, s1: -1, p2: 10, s2: -1 }  // 6000 -> 4200 -> 3780
  ];
  const c = pick(CASES);
  const item = pick(ITEMS);
  const c1 = (c.c0 * (100 + c.s1 * c.p1)) / 100;
  const c2 = (c1 * (100 + c.s2 * c.p2)) / 100;

  const act1 = c.s1 > 0 ? `poskupela za [[${c.p1}%]]` : `snižena za [[${c.p1}%]]`;
  const act2 = c.s2 > 0 ? `poskupela za [[${c.p2}%]]` : `snižena za [[${c.p2}%]]`;
  const f1 = 100 + c.s1 * c.p1;
  const f2 = 100 + c.s2 * c.p2;

  return {
    id: nextTaskId(TOPIC_2, 'BR-N2-1'),
    topicId: TOPIC_2,
    archetype: 'BR-N2-1',
    kind: 'num',
    prompt: `Cena artikla (${item}) bila je [[${fmtInt(c.c0)}]] dinara. Prvo je ${act1}, a zatim je nova cena ${act2}. Kolika je konačna cena u dinarima?`,
    hint: 'Svaka procentna promena računa se od NOVE cene, a ne od početne! Prvo izračunaj cenu posle prve promene, pa na nju primeni drugu.',
    answer: {
      numericValue: c2,
      display: `${fmtInt(c2)}`,
      unit: 'dinara'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Posle prve promene cena je [[${f1}%]] početne: [[${fmtInt(c.c0)} · (${f1} / 100) = ${fmtInt(c1)}]] dinara.`,
      `Drugu promenu računamo od nove cene [[${fmtInt(c1)}]] dinara: [[${fmtInt(c1)} · (${f2} / 100) = ${fmtInt(c2)}]] dinara.`
    ],
    visual: null,
    meta: { c0: c.c0, p1: c.p1, s1: c.s1, p2: c.p2, s2: c.s2, c1, c2 }
  };
}

/**
 * BR-N2-2 (mc4): Ukupan procenat promene posle dve uzastopne procentne promene (bez zadate cene!).
 */
function genBRN2_2() {
  const CASES = [
    { p1: 10, s1: 1, p2: 10, s2: -1 },  // 110 * 90 / 100 = 99 -> smanjila se za 1%
    { p1: 20, s1: 1, p2: 20, s2: -1 },  // 120 * 80 / 100 = 96 -> smanjila se za 4%
    { p1: 30, s1: 1, p2: 30, s2: -1 },  // 130 * 70 / 100 = 91 -> smanjila se za 9%
    { p1: 20, s1: -1, p2: 25, s2: -1 }, // 80 * 75 / 100 = 60 -> smanjila se za 40%
    { p1: 10, s1: -1, p2: 20, s2: -1 }, // 90 * 80 / 100 = 72 -> smanjila se za 28%
    { p1: 20, s1: -1, p2: 20, s2: -1 }, // 80 * 80 / 100 = 64 -> smanjila se za 36%
    { p1: 20, s1: 1, p2: 10, s2: 1 },   // 120 * 110 / 100 = 132 -> povećala se za 32%
    { p1: 25, s1: 1, p2: 20, s2: 1 }    // 125 * 120 / 100 = 150 -> povećala se za 50%
  ];
  const c = pick(CASES);
  const f1 = 100 + c.s1 * c.p1;
  const f2 = 100 + c.s2 * c.p2;
  const finalPct = (f1 * f2) / 100; // uvek tačan ceo broj!
  const netDelta = finalPct - 100;
  const absDelta = Math.abs(netDelta);
  const isUp = netDelta > 0;
  const naiveSum = c.s1 * c.p1 + c.s2 * c.p2;

  const act1 = c.s1 > 0 ? `povećana za [[${c.p1}%]]` : `smanjena za [[${c.p1}%]]`;
  const act2 = c.s2 > 0 ? `povećana za [[${c.p2}%]]` : `smanjena za [[${c.p2}%]]`;

  const ansLabel = isUp
    ? `Povećala se za [[${absDelta}%]]`
    : `Smanjila se za [[${absDelta}%]]`;

  const candidates = [];
  if (naiveSum === 0) {
    candidates.push({
      label: 'Ostala je ista ([[0%]])',
      valueKey: 'same0',
      mistakeNote: `Najčešća zamka! Poskupljenje za [[${c.p1}%]] pa pojeftinjenje za [[${c.p2}%]] NE vraća cenu na početnu jer je druga osnovica veća ([[${f1}%]]).`
    });
    candidates.push({
      label: `Povećala se za [[${absDelta}%]]`,
      valueKey: `up:${absDelta}`,
      mistakeNote: `Konačna cena iznosi [[${finalPct}%]] početne, što je MANJE od [[100%]] za [[${absDelta}%]].`
    });
    candidates.push({
      label: `Smanjila se za [[${absDelta * 2}%]]`,
      valueKey: `down:${absDelta * 2}`,
      mistakeNote: `Za početnih [[100]] dinara dobijamo [[${f1} · (${f2} / 100) = ${finalPct}]], pa je promena [[100 − ${finalPct} = ${absDelta}%]].`
    });
  } else {
    const naiveAbs = Math.abs(naiveSum);
    candidates.push({
      label: naiveSum > 0 ? `Povećala se za [[${naiveAbs}%]]` : `Smanjila se za [[${naiveAbs}%]]`,
      valueKey: `naive:${naiveSum}`,
      mistakeNote: 'Uzastopni procenti se NE sabiraju direktno! Druga promena se računa od nove vrednosti.'
    });
    candidates.push({
      label: isUp ? `Povećala se za [[${absDelta + 4}%]]` : `Smanjila se za [[${Math.max(1, absDelta - 4)}%]]`,
      valueKey: 'off4',
      mistakeNote: `Računaj preko početne vrednosti [[100]]: [[100 → ${f1} → ${finalPct}]], razlika je [[${absDelta}%]].`
    });
    candidates.push({
      label: isUp ? `Smanjila se za [[${absDelta}%]]` : `Povećala se za [[${absDelta}%]]`,
      valueKey: 'oppDir',
      mistakeNote: `Konačna vrednost je [[${finalPct}%]] početne, pa se cena ${isUp ? 'povećala' : 'smanjila'} za [[${absDelta}%]].`
    });
  }

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: `ans:${netDelta}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'BR-N2-2'),
    topicId: TOPIC_2,
    archetype: 'BR-N2-2',
    kind: 'mc4',
    prompt: `Cena jednog proizvoda prvo je ${act1}, a zatim je nova cena ${act2}. Kako se promenila konačna cena u odnosu na početnu?`,
    hint: 'Zamisli da je početna cena [[100]] dinara, izračunaj cenu posle prve pa posle druge promene, i uporedi sa [[100]].',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Neka je početna cena [[100]] dinara. Posle prve promene cena je [[${f1}]] dinara.`,
      `Posle druge promene cena je [[${f1} · (${f2} / 100) = ${finalPct}]] dinara, pa se cena ${isUp ? 'povećala' : 'smanjila'} za [[${absDelta}%]].`
    ],
    visual: null,
    meta: { p1: c.p1, s1: c.s1, p2: c.p2, s2: c.s2, finalPct, netDelta }
  };
}

/**
 * BR-N2-3 (num, unit: '%' ili 'g'): Smese / rastvori (koncentracija soli ili šećera).
 */
function genBRN2_3() {
  const variant = pick(['mixPct', 'addWater']);

  if (variant === 'mixPct') {
    const CASES = [
      { m1: 200, p1: 10, m2: 300, p2: 20 }, // (20 + 60) / 500 = 16%
      { m1: 300, p1: 10, m2: 200, p2: 25 }, // (30 + 50) / 500 = 16%
      { m1: 400, p1: 15, m2: 100, p2: 40 }, // (60 + 40) / 500 = 20%
      { m1: 200, p1: 30, m2: 400, p2: 15 }, // (60 + 60) / 600 = 20%
      { m1: 100, p1: 20, m2: 300, p2: 12 }, // (20 + 36) / 400 = 14%
      { m1: 250, p1: 12, m2: 250, p2: 28 }, // (30 + 70) / 500 = 20%
      { m1: 300, p1: 20, m2: 200, p2: 0 }   // dodata čista voda: 60 / 500 = 12%
    ];
    const c = pick(CASES);
    const solute1 = (c.m1 * c.p1) / 100;
    const solute2 = (c.m2 * c.p2) / 100;
    const totalSolute = solute1 + solute2;
    const totalMass = c.m1 + c.m2;
    const resPct = (totalSolute * 100) / totalMass;
    const substance = pick(['soli', 'šećera']);

    const prompt =
      c.p2 === 0
        ? `U [[${c.m1} g]] rastvora koji sadrži [[${c.p1}%]] ${substance} dodato je [[${c.m2} g]] čiste vode. Koliki je procenat ${substance} u novodobijenom rastvoru?`
        : `Pomešano je [[${c.m1} g]] rastvora sa [[${c.p1}%]] ${substance} i [[${c.m2} g]] rastvora sa [[${c.p2}%]] ${substance}. Koliki je procenat ${substance} u dobijenoj smesi?`;

    return {
      id: nextTaskId(TOPIC_2, 'BR-N2-3'),
      topicId: TOPIC_2,
      archetype: 'BR-N2-3',
      kind: 'num',
      prompt,
      hint: `Izračunaj ukupnu masu čiste supstance (${substance}) u gramima i podeli je sa ukupnom masom smese ([[${totalMass} g]]).`,
      answer: {
        numericValue: resPct,
        display: `${resPct}`,
        unit: '%'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        c.p2 === 0
          ? `Masa ${substance} ostaje ista: [[${c.m1} · (${c.p1} / 100) = ${solute1} g]].`
          : `Masa ${substance}: u prvom rastvoru [[${solute1} g]], u drugom [[${solute2} g]], ukupno [[${totalSolute} g]].`,
        `Ukupna masa smese je [[${c.m1} + ${c.m2} = ${totalMass} g]], pa je procenat [[(${totalSolute} / ${totalMass}) · 100% = ${resPct}%]].`
      ],
      visual: null,
      meta: { variant, m1: c.m1, p1: c.p1, m2: c.m2, p2: c.p2, totalSolute, totalMass, resPct }
    };
  }

  // variant === 'addWater': koliko g vode dodati u m1 g rastvora od p1% da se dobije p2%?
  const CASES = [
    { m1: 200, p1: 15, p2: 10 }, // so=30g -> ukupno 300g -> voda=100g
    { m1: 300, p1: 20, p2: 15 }, // so=60g -> ukupno 400g -> voda=100g
    { m1: 400, p1: 15, p2: 10 }, // so=60g -> ukupno 600g -> voda=200g
    { m1: 250, p1: 20, p2: 10 }, // so=50g -> ukupno 500g -> voda=250g
    { m1: 300, p1: 10, p2: 6 },  // so=30g -> ukupno 500g -> voda=200g
    { m1: 150, p1: 20, p2: 12 }  // so=30g -> ukupno 250g -> voda=100g
  ];
  const c = pick(CASES);
  const solute = (c.m1 * c.p1) / 100;
  const targetMass = (solute * 100) / c.p2;
  const addedWater = targetMass - c.m1;

  return {
    id: nextTaskId(TOPIC_2, 'BR-N2-3'),
    topicId: TOPIC_2,
    archetype: 'BR-N2-3',
    kind: 'num',
    prompt: `Koliko grama čiste vode treba dodati u [[${c.m1} g]] [[${c.p1}%]]-tnog rastvora soli da bi se dobio [[${c.p2}%]]-tni rastvor?`,
    hint: 'Masa čiste soli se NE menja dodavanjem vode! Odredi ukupnu masu novog rastvora u kojoj ta količina soli čini zadati procenat.',
    answer: {
      numericValue: addedWater,
      display: `${fmtInt(addedWater)}`,
      unit: 'g'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Masa čiste soli u rastvoru je [[${c.m1} · (${c.p1} / 100) = ${solute} g]].`,
      `Da bi [[${solute} g]] soli činilo [[${c.p2}%]], ukupna masa novog rastvora mora biti [[(${solute} · 100) / ${c.p2} = ${targetMass} g]].`,
      `Zato treba dodati [[${targetMass} − ${c.m1} = ${addedWater} g]] vode.`
    ],
    visual: null,
    meta: { variant, m1: c.m1, p1: c.p1, p2: c.p2, solute, targetMass, addedWater }
  };
}

/**
 * BR-N2-4 (num, unit: 'dinara'): Obrnuta uzastopna promena cene (naći početnu cenu) ili složena kamata za 2 godine.
 */
function genBRN2_4() {
  const variant = pick(['reverseDouble', 'compoundInterest']);

  if (variant === 'reverseDouble') {
    const CASES = [
      { c0: 5000, p1: 20, s1: -1, p2: 10, s2: -1 },  // 5000 -> 4000 -> 3600
      { c0: 8000, p1: 25, s1: -1, p2: 20, s2: -1 },  // 8000 -> 6000 -> 4800
      { c0: 4000, p1: 20, s1: 1, p2: 25, s2: -1 },   // 4000 -> 4800 -> 3600
      { c0: 6000, p1: 20, s1: -1, p2: 25, s2: -1 },  // 6000 -> 4800 -> 3600
      { c0: 10000, p1: 20, s1: -1, p2: 15, s2: -1 }, // 10000 -> 8000 -> 6800
      { c0: 5000, p1: 10, s1: 1, p2: 20, s2: -1 }    // 5000 -> 5500 -> 4400
    ];
    const c = pick(CASES);
    const f1 = 100 + c.s1 * c.p1;
    const f2 = 100 + c.s2 * c.p2;
    const c1 = (c.c0 * f1) / 100;
    const cFinal = (c1 * f2) / 100;
    const act1 = c.s1 > 0 ? `poskupljenja za [[${c.p1}%]]` : `sniženja za [[${c.p1}%]]`;
    const act2 = c.s2 > 0 ? `poskupljenja za [[${c.p2}%]]` : `sniženja za [[${c.p2}%]]`;

    return {
      id: nextTaskId(TOPIC_2, 'BR-N2-4'),
      topicId: TOPIC_2,
      archetype: 'BR-N2-4',
      kind: 'num',
      prompt: `Posle prvog ${act1}, a zatim još jednog ${act2}, cena uređaja iznosi [[${fmtInt(cFinal)}]] dinara. Kolika je bila početna cena pre oba menjanja (u dinarima)?`,
      hint: `Idi korak po korak unazad: [[${fmtInt(cFinal)}]] dinara predstavlja [[${f2}%]] cene posle prve promene.`,
      answer: {
        numericValue: c.c0,
        display: `${fmtInt(c.c0)}`,
        unit: 'dinara'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Pre druge promene cena je bila [[(${fmtInt(cFinal)} · 100) / ${f2} = ${fmtInt(c1)}]] dinara.`,
        `Početna cena pre prve promene bila je [[(${fmtInt(c1)} · 100) / ${f1} = ${fmtInt(c.c0)}]] dinara.`
      ],
      visual: null,
      meta: { variant, c0: c.c0, c1, cFinal, f1, f2 }
    };
  }

  // variant === 'compoundInterest': dvogodišnja štednja sa godišnjim pripisom kamate (uvek tačan ceo broj)
  const CASES = [
    { principal: 10000, rate: 10 }, // 10000 -> 11000 -> 12100
    { principal: 20000, rate: 10 }, // 20000 -> 22000 -> 24200
    { principal: 40000, rate: 5 },  // 40000 -> 42000 -> 44100
    { principal: 20000, rate: 5 },  // 20000 -> 21000 -> 22050
    { principal: 30000, rate: 10 }, // 30000 -> 33000 -> 36300
    { principal: 50000, rate: 4 }   // 50000 -> 52000 -> 54080
  ];
  const c = pick(CASES);
  const y1 = (c.principal * (100 + c.rate)) / 100;
  const y2 = (y1 * (100 + c.rate)) / 100;

  return {
    id: nextTaskId(TOPIC_2, 'BR-N2-4'),
    topicId: TOPIC_2,
    archetype: 'BR-N2-4',
    kind: 'num',
    prompt: `U banku je uloženo [[${fmtInt(c.principal)}]] dinara uz godišnju kamatnu stopu od [[${c.rate}%]], pri čemu se kamata na kraju prve godine dodaje glavnici. Koliki će ukupan iznos biti na računu posle [[2]] godine (u dinarima)?`,
    hint: 'Izračunaj stanje na kraju prve godine, pa kamatu za drugu godinu računaj na taj UVEĆANI iznos.',
    answer: {
      numericValue: y2,
      display: `${fmtInt(y2)}`,
      unit: 'dinara'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Posle 1. godine na računu je [[${fmtInt(c.principal)} · (${100 + c.rate} / 100) = ${fmtInt(y1)}]] dinara.`,
      `Posle 2. godine (kamata se računa na [[${fmtInt(y1)}]] dinara): [[${fmtInt(y1)} · (${100 + c.rate} / 100) = ${fmtInt(y2)}]] dinara.`
    ],
    visual: null,
    meta: { variant, principal: c.principal, rate: c.rate, y1, y2 }
  };
}

/* ============================================================================
 * TEMA 3: Složeni tekstualni problemi sa razmerama i složenom proporcionalnošću
 * ============================================================================ */

const TOPIC_3 = 'brojevi-operacije:advanced:3';

/**
 * BR-N3-1 (num, unit: 'dana'): Složena proporcionalnost (radnici × dani × sati/posao).
 */
function genBRN3_1() {
  const variant = pick(['workersWork', 'machinesHours']);

  if (variant === 'workersWork') {
    // a1 radnika za d1 dana uradi w1 delova -> a2 radnika uradi w2 delova za d2 = (d1 * a1 * w2) / (a2 * w1) dana
    const CASES = [
      { a1: 4, d1: 6, w1: 120, a2: 6, w2: 180 },  // d2 = 6
      { a1: 5, d1: 8, w1: 200, a2: 4, w2: 300 },  // d2 = 15
      { a1: 6, d1: 5, w1: 150, a2: 3, w2: 240 },  // d2 = 16
      { a1: 8, d1: 6, w1: 240, a2: 12, w2: 450 }, // d2 = 7.5? Wait: 6*8*450/(12*240)=7.5! Skip non-int!
      { a1: 6, d1: 4, w1: 120, a2: 8, w2: 240 },  // d2 = 6
      { a1: 3, d1: 8, w1: 120, a2: 4, w2: 200 },  // d2 = 10
      { a1: 5, d1: 6, w1: 150, a2: 10, w2: 400 }  // d2 = 8
    ].filter((c) => (c.d1 * c.a1 * c.w2) % (c.a2 * c.w1) === 0);

    const c = pick(CASES);
    const ratePerWorkerDay = c.w1 / (c.a1 * c.d1);
    const d2 = (c.d1 * c.a1 * c.w2) / (c.a2 * c.w1);

    return {
      id: nextTaskId(TOPIC_3, 'BR-N3-1'),
      topicId: TOPIC_3,
      archetype: 'BR-N3-1',
      kind: 'num',
      prompt: `[[${c.a1}]] ${pluralSr(c.a1, 'radnik', 'radnika', 'radnika')} istim tempom za [[${c.d1}]] ${pluralSr(c.d1, 'dan', 'dana', 'dana')} napravi [[${c.w1}]] delova. Za koliko dana će [[${c.a2}]] ${pluralSr(c.a2, 'radnik', 'radnika', 'radnika')} napraviti [[${c.w2}]] takvih delova?`,
      hint: 'Najlakše je izračunati koliko delova napravi JEDAN radnik za JEDAN dan, pa potom odrediti koliko svi novi radnici urade dnevno.',
      answer: {
        numericValue: d2,
        display: `${d2}`,
        unit: 'dana'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Jedan radnik za 1 dan napravi [[${c.w1} : (${c.a1} · ${c.d1}) = ${ratePerWorkerDay}]] delova.`,
        `[[${c.a2}]] radnika za 1 dan naprave [[${c.a2} · ${ratePerWorkerDay} = ${c.a2 * ratePerWorkerDay}]] delova.`,
        `Za [[${c.w2}]] delova potrebno je [[${c.w2} : ${c.a2 * ratePerWorkerDay} = ${d2}]] ${pluralSr(d2, 'dan', 'dana', 'dana')}.`
      ],
      visual: null,
      meta: { variant, ...c, ratePerWorkerDay, d2 }
    };
  }

  // variant === 'machinesHours': m1 mašina × h1 sati/dan × d1 dana = m2 mašina × h2 sati/dan × d2 dana
  const CASES = [
    { m1: 6, h1: 8, d1: 10, m2: 8, h2: 6 },  // total=480 -> d2=10? Make d2 != d1!
    { m1: 4, h1: 6, d1: 15, m2: 6, h2: 5 },  // total=360 -> d2=12
    { m1: 5, h1: 8, d1: 9, m2: 6, h2: 10 },  // total=360 -> d2=6
    { m1: 8, h1: 6, d1: 10, m2: 5, h2: 8 },  // total=480 -> d2=12
    { m1: 3, h1: 8, d1: 14, m2: 6, h2: 7 },  // total=336 -> d2=8
    { m1: 6, h1: 9, d1: 8, m2: 9, h2: 6 },   // skip d2===d1
    { m1: 4, h1: 9, d1: 10, m2: 6, h2: 5 }   // total=360 -> d2=12
  ].filter((c) => {
    const tot = c.m1 * c.h1 * c.d1;
    return tot % (c.m2 * c.h2) === 0 && tot / (c.m2 * c.h2) !== c.d1;
  });

  const c = pick(CASES);
  const totalMachineHours = c.m1 * c.h1 * c.d1;
  const d2 = totalMachineHours / (c.m2 * c.h2);

  return {
    id: nextTaskId(TOPIC_3, 'BR-N3-1'),
    topicId: TOPIC_3,
    archetype: 'BR-N3-1',
    kind: 'num',
    prompt: `[[${c.m1}]] jednakih mašina radeći po [[${c.h1}]] ${pluralSr(c.h1, 'sat', 'sata', 'sati')} dnevno završi posao za [[${c.d1}]] dana. Za koliko dana će [[${c.m2}]] takvih mašina radeći po [[${c.h2}]] ${pluralSr(c.h2, 'sat', 'sata', 'sati')} dnevno završiti isti posao?`,
    hint: 'Ukupan rad u mašina-satima je konstantan: [[m₁ · h₁ · d₁ = m₂ · h₂ · d₂]].',
    answer: {
      numericValue: d2,
      display: `${d2}`,
      unit: 'dana'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ukupan rad potreban za posao iznosi [[${c.m1} · ${c.h1} · ${c.d1} = ${totalMachineHours}]] mašina-sati.`,
      `[[${c.m2}]] mašina po [[${c.h2}]] sati dnevno ostvaruje [[${c.m2} · ${c.h2} = ${c.m2 * c.h2}]] mašina-sati dnevno.`,
      `Broj potrebnih dana je [[${totalMachineHours} : ${c.m2 * c.h2} = ${d2}]].`
    ],
    visual: null,
    meta: { variant, ...c, totalMachineHours, d2 }
  };
}

/**
 * BR-N3-2 (num): Povezivanje dve razmere (A:B = p:q i B:C = r:s) ili trostruka razmera sa zadatom razlikom.
 */
function genBRN3_2() {
  const variant = pick(['chainRatio', 'diffRatio']);

  if (variant === 'chainRatio') {
    const CASES = [
      { p: 2, q: 3, r: 4, s: 5, k: 10 }, // 8 : 12 : 15 (sum=35, total=350)
      { p: 1, q: 2, r: 3, s: 4, k: 15 }, // 3 : 6 : 8 (sum=17, total=255)
      { p: 3, q: 4, r: 2, s: 5, k: 10 }, // 3 : 4 : 10 (sum=17, total=170)
      { p: 2, q: 5, r: 3, s: 2, k: 12 }, // 6 : 15 : 10 (sum=31, total=372)
      { p: 3, q: 2, r: 3, s: 4, k: 10 }, // 9 : 6 : 8 (sum=23, total=230)
      { p: 2, q: 3, r: 2, s: 5, k: 20 }  // 4 : 6 : 15 (sum=25, total=500)
    ];
    const c = pick(CASES);
    const L = lcm(c.q, c.r);
    const A0 = c.p * (L / c.q);
    const B0 = L;
    const C0 = c.s * (L / c.r);
    const sumParts = A0 + B0 + C0;
    const total = sumParts * c.k;
    const askWhich = pick(['A', 'C']);
    const ans = askWhich === 'A' ? A0 * c.k : C0 * c.k;

    return {
      id: nextTaskId(TOPIC_3, 'BR-N3-2'),
      topicId: TOPIC_3,
      archetype: 'BR-N3-2',
      kind: 'num',
      prompt: `Zbir tri pozitivna broja [[A]], [[B]] i [[C]] iznosi [[${fmtInt(total)}]]. Ako je [[A : B = ${c.p} : ${c.q}]] i [[B : C = ${c.r} : ${c.s}]], izračunaj vrednost broja [[${askWhich}]].`,
      hint: `Prvo izjednači zajednički član [[B]] u obe razmere pomoću [[NZS(${c.q}, ${c.r}) = ${L}]], da dobiješ produženu razmeru [[A : B : C]].`,
      answer: {
        numericValue: ans,
        display: `${fmtInt(ans)}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Izjednačimo [[B]] preko [[NZS(${c.q}, ${c.r}) = ${L}]]: [[A : B : C = ${A0} : ${B0} : ${C0}]].`,
        `Zbir delova je [[${A0} + ${B0} + ${C0} = ${sumParts}]], pa jedan deo iznosi [[k = ${fmtInt(total)} : ${sumParts} = ${c.k}]].`,
        `Zato je [[${askWhich} = ${askWhich === 'A' ? A0 : C0} · ${c.k} = ${fmtInt(ans)}]].`
      ],
      visual: null,
      meta: { variant, A0, B0, C0, k: c.k, total, askWhich, ans }
    };
  }

  // variant === 'diffRatio': p : q : r sa zadatom razlikom najvećeg i najmanjeg -> nađi zbir sva tri!
  const CASES = [
    { p: 2, q: 5, r: 7, k: 12 }, // diff=5k=60, sum=14k=168
    { p: 3, q: 4, r: 8, k: 15 }, // diff=5k=75, sum=15k=225
    { p: 2, q: 3, r: 6, k: 20 }, // diff=4k=80, sum=11k=220
    { p: 3, q: 5, r: 9, k: 10 }, // diff=6k=60, sum=17k=170
    { p: 4, q: 7, r: 9, k: 14 }, // diff=5k=70, sum=20k=280
    { p: 1, q: 4, r: 7, k: 15 }  // diff=6k=90, sum=12k=180
  ];
  const c = pick(CASES);
  const diffParts = c.r - c.p;
  const diffVal = diffParts * c.k;
  const sumParts = c.p + c.q + c.r;
  const totalSum = sumParts * c.k;

  return {
    id: nextTaskId(TOPIC_3, 'BR-N3-2'),
    topicId: TOPIC_3,
    archetype: 'BR-N3-2',
    kind: 'num',
    prompt: `Tri pozitivna broja nalaze se u razmeri [[${c.p} : ${c.q} : ${c.r}]]. Razlika najvećeg i najmanjeg od tih brojeva iznosi [[${fmtInt(diffVal)}]]. Izračunaj zbir sva tri broja.`,
    hint: `Zapiši brojeve kao [[${c.p}k]], [[${c.q}k]] i [[${c.r}k]]. Iz razlike [[${c.r}k − ${c.p}k = ${fmtInt(diffVal)}]] nađi [[k]].`,
    answer: {
      numericValue: totalSum,
      display: `${fmtInt(totalSum)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz uslova [[${c.r}k − ${c.p}k = ${fmtInt(diffVal)}]] sledi [[${diffParts}k = ${fmtInt(diffVal)}]], pa je [[k = ${c.k}]].`,
      `Zbir sva tri broja je [[(${c.p} + ${c.q} + ${c.r}) · ${c.k} = ${sumParts} · ${c.k} = ${fmtInt(totalSum)}]].`
    ],
    visual: null,
    meta: { variant, ...c, diffVal, totalSum }
  };
}

/**
 * BR-N3-3 (mc4): Zajednički rad dve česme ili dva radnika (1/t1 + 1/t2 = 1/T ili punjenje − pražnjenje).
 */
function genBRN3_3() {
  const variant = pick(['together', 'together', 'drain']);

  if (variant === 'together') {
    const CASES = [
      { t1: 3, t2: 6, T: 2 },
      { t1: 4, t2: 12, T: 3 },
      { t1: 6, t2: 12, T: 4 },
      { t1: 10, t2: 15, T: 6 },
      { t1: 12, t2: 24, T: 8 },
      { t1: 15, t2: 30, T: 10 },
      { t1: 20, t2: 30, T: 12 }
    ];
    const c = pick(CASES);
    const L = lcm(c.t1, c.t2);
    const n1 = L / c.t1;
    const n2 = L / c.t2;
    const avg = (c.t1 + c.t2) / 2;
    const avgStr = Number.isInteger(avg) ? `${avg}` : `${Math.floor(avg)},5`;

    const candidates = [
      {
        label: `[[${avgStr}]] ${pluralSr(Math.floor(avg), 'sat', 'sata', 'sati')}`,
        valueKey: `avg:${avgStr}`,
        mistakeNote: `Zajedničko vreme NIJE prosek vremena! Dve česme zajedno uvek rade BRŽE od brže česme (manje od [[${c.t1}]] h).`
      },
      {
        label: `[[${c.t1 + c.t2}]] ${pluralSr(c.t1 + c.t2, 'sat', 'sata', 'sati')}`,
        valueKey: `sum:${c.t1 + c.t2}`,
        mistakeNote: 'Ne sabiraju se vremena, već delovi posla po satu: [[1 / t₁ + 1 / t₂ = 1 / T]]!'
      },
      {
        label: `[[${c.t2 - c.t1}]] ${pluralSr(c.t2 - c.t1, 'sat', 'sata', 'sati')}`,
        valueKey: `diff:${c.t2 - c.t1}`,
        mistakeNote: `Saberi učinke za 1 sat: [[1/${c.t1} + 1/${c.t2} = ${n1 + n2}/${L} = 1/${c.T}]], pa je [[T = ${c.T}]] h.`
      },
      {
        label: `[[${c.T + 1}]] ${pluralSr(c.T + 1, 'sat', 'sata', 'sati')}`,
        valueKey: `off:${c.T + 1}`,
        mistakeNote: `Proveri skraćivanje razlomka: [[${n1 + n2}/${L} = 1/${c.T}]], pa je ukupno vreme [[${c.T}]] h.`
      }
    ];

    const ansLabel = `[[${c.T}]] ${pluralSr(c.T, 'sat', 'sata', 'sati')}`;
    const { options, correctOptionId } = buildMc4Options(
      { label: ansLabel, valueKey: `ans:${c.T}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'BR-N3-3'),
      topicId: TOPIC_3,
      archetype: 'BR-N3-3',
      kind: 'mc4',
      prompt: `Prva česma sama napuni bazen za [[${c.t1}]] ${pluralSr(c.t1, 'sat', 'sata', 'sati')}, a druga sama za [[${c.t2}]] ${pluralSr(c.t2, 'sat', 'sata', 'sati')}. Za koliko sati će obe česme zajedno napuniti prazan bazen?`,
      hint: `Odredi koji deo bazena svaka česma napuni za 1 sat ([[1/${c.t1}]] i [[1/${c.t2}]]), pa saberi ta dva razlomka.`,
      options,
      correctOptionId,
      answer: {
        numericValue: c.T,
        display: ansLabel,
        unit: ''
      },
      steps: [
        `Za 1 sat obe česme zajedno napune [[1/${c.t1} + 1/${c.t2} = ${n1}/${L} + ${n2}/${L} = ${n1 + n2}/${L} = 1/${c.T}]] bazena.`,
        `Zato ceo bazen napune za [[${c.T}]] ${pluralSr(c.T, 'sat', 'sata', 'sati')}.`
      ],
      visual: null,
      meta: { variant, ...c }
    };
  }

  // variant === 'drain': česma puni za t1, odvod prazni za t2 (t2 > t1) -> 1/t1 − 1/t2 = 1/T
  const CASES = [
    { t1: 4, t2: 12, T: 6 },
    { t1: 6, t2: 12, T: 12 },
    { t1: 6, t2: 18, T: 9 },
    { t1: 4, t2: 20, T: 5 },
    { t1: 5, t2: 20, T: 20 / 3 }, // skip non-int
    { t1: 3, t2: 6, T: 6 },
    { t1: 8, t2: 24, T: 12 }
  ].filter((c) => Number.isInteger(c.T) && c.T !== c.t1 && c.T !== c.t2);

  const c = pick(CASES);
  const L = lcm(c.t1, c.t2);
  const n1 = L / c.t1;
  const n2 = L / c.t2;
  const ansLabel = `[[${c.T}]] ${pluralSr(c.T, 'sat', 'sata', 'sati')}`;

  const candidates = [
    {
      label: `[[${c.t2 - c.t1}]] ${pluralSr(c.t2 - c.t1, 'sat', 'sata', 'sati')}`,
      valueKey: `diff:${c.t2 - c.t1}`,
      mistakeNote: 'Ne oduzimaju se vremena, već učinci za 1 sat: [[1 / t₁ − 1 / t₂ = 1 / T]]!'
    },
    {
      label: `[[${c.t1 + c.t2}]] ${pluralSr(c.t1 + c.t2, 'sat', 'sata', 'sati')}`,
      valueKey: `sum:${c.t1 + c.t2}`,
      mistakeNote: `Za 1 sat u bazenu ostane [[1/${c.t1} − 1/${c.t2} = 1/${c.T}]] zapremine, pa se puni za [[${c.T}]] h.`
    },
    {
      label: `[[${c.T - 2}]] ${pluralSr(c.T - 2, 'sat', 'sata', 'sati')}`,
      valueKey: `off:${c.T - 2}`,
      mistakeNote: `Proveri oduzimanje razlomaka: [[${n1}/${L} − ${n2}/${L} = ${n1 - n2}/${L} = 1/${c.T}]].`
    },
    {
      label: `[[${c.T + 3}]] ${pluralSr(c.T + 3, 'sat', 'sata', 'sati')}`,
      valueKey: `off2:${c.T + 3}`,
      mistakeNote: `Tačan rezultat sledi iz [[1/${c.t1} − 1/${c.t2} = 1/${c.T}]], odnosno [[${c.T}]] h.`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: `ans:${c.T}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'BR-N3-3'),
    topicId: TOPIC_3,
    archetype: 'BR-N3-3',
    kind: 'mc4',
    prompt: `Česma sama napuni prazan bazen za [[${c.t1}]] ${pluralSr(c.t1, 'sat', 'sata', 'sati')}, dok otvoren odvod sam isprazni pun bazen za [[${c.t2}]] ${pluralSr(c.t2, 'sat', 'sata', 'sati')}. Za koliko sati će se napuniti prazan bazen ako su istovremeno otvoreni i česma i odvod?`,
    hint: `Za 1 sat česma unese [[1/${c.t1}]], a odvod ispusti [[1/${c.t2}]] bazena — oduzmi ta dva razlomka.`,
    options,
    correctOptionId,
    answer: {
      numericValue: c.T,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Za 1 sat u bazenu ostaje [[1/${c.t1} − 1/${c.t2} = ${n1}/${L} − ${n2}/${L} = ${n1 - n2}/${L} = 1/${c.T}]] bazena.`,
      `Zato će se bazen napuniti za [[${c.T}]] ${pluralSr(c.T, 'sat', 'sata', 'sati')}.`
    ],
    visual: null,
    meta: { variant, ...c }
  };
}

/* ============================================================================
 * TEMA 4: Svojstva deljivosti, ostaci pri deljenju i logički problemi sa ciframa
 * ============================================================================ */

const TOPIC_4 = 'brojevi-operacije:advanced:4';

/**
 * BR-N4-1 (num): Nepoznata cifra (ili par cifara) za složenu deljivost (sa 12, 15, 18, 36, 45).
 */
function genBRN4_1() {
  const CASES = [
    // Svi brojevi oblika d3 x d1 d0 gde tražimo NAJVEĆU ili NAJMANJU cifru x da bude deljiv sa D
    { d3: 4, d1: 5, d0: 6, D: 12, rule: 'i sa [[3]] i sa [[4]]' }, // 4x56: 56%4=0, 4+5+6=15 -> x in {0,3,6,9}
    { d3: 7, d1: 3, d0: 2, D: 12, rule: 'i sa [[3]] i sa [[4]]' }, // 7x32: 32%4=0, 7+3+2=12 -> x in {0,3,6,9}
    { d3: 5, d1: 4, d0: 8, D: 12, rule: 'i sa [[3]] i sa [[4]]' }, // 5x48: 48%4=0, 5+4+8=17 -> x in {1,4,7}
    { d3: 3, d1: 7, d0: 5, D: 15, rule: 'i sa [[3]] i sa [[5]]' }, // 3x75: ends in 5, 3+7+5=15 -> x in {0,3,6,9}
    { d3: 6, d1: 2, d0: 5, D: 15, rule: 'i sa [[3]] i sa [[5]]' }, // 6x25: 6+2+5=13 -> x in {2,5,8}
    { d3: 2, d1: 6, d0: 4, D: 18, rule: 'i sa [[2]] i sa [[9]]' }, // 2x64: even, 2+6+4=12 -> x=6 (jedinstveno!)
    { d3: 5, d1: 3, d0: 2, D: 36, rule: 'i sa [[4]] i sa [[9]]' }, // 5x32: 32%4=0, 5+3+2=10 -> x=8 (jedinstveno!)
    { d3: 4, d1: 6, d0: 8, D: 36, rule: 'i sa [[4]] i sa [[9]]' }, // 4x68: 68%4=0, 4+6+8=18 -> x in {0,9}
    { d3: 7, d1: 3, d0: 5, D: 45, rule: 'i sa [[5]] i sa [[9]]' }, // 7x35: 7+3+5=15 -> x=3 (jedinstveno!)
    { d3: 8, d1: 4, d0: 5, D: 45, rule: 'i sa [[5]] i sa [[9]]' }  // 8x45: 8+4+5=17 -> x=1 (jedinstveno!)
  ];
  const c = pick(CASES);
  const validXs = [];
  for (let x = 0; x <= 9; x += 1) {
    const val = c.d3 * 1000 + x * 100 + c.d1 * 10 + c.d0;
    if (val % c.D === 0) validXs.push(x);
  }

  const unique = validXs.length === 1;
  const askMax = unique ? true : pick([true, false]);
  const ansX = unique ? validXs[0] : askMax ? validXs[validXs.length - 1] : validXs[0];
  const baseSum = c.d3 + c.d1 + c.d0;
  const fullNum = c.d3 * 1000 + ansX * 100 + c.d1 * 10 + c.d0;

  const prompt = unique
    ? `Odredi cifru [[x]] tako da četvorocifreni broj [[${c.d3}x${c.d1}${c.d0}]] bude deljiv sa [[${c.D}]].`
    : `Odredi ${askMax ? 'NAJVEĆU' : 'NAJMANJU'} cifru [[x]] tako da četvorocifreni broj [[${c.d3}x${c.d1}${c.d0}]] bude deljiv sa [[${c.D}]].`;

  return {
    id: nextTaskId(TOPIC_4, 'BR-N4-1'),
    topicId: TOPIC_4,
    archetype: 'BR-N4-1',
    kind: 'num',
    prompt,
    hint: `Broj je deljiv sa [[${c.D}]] ako i samo ako je deljiv ${c.rule}. Proveri zbir cifara [[${c.d3} + x + ${c.d1} + ${c.d0} = ${baseSum} + x]].`,
    answer: {
      numericValue: ansX,
      display: `${ansX}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Da bi broj bio deljiv sa [[${c.D}]], mora biti deljiv ${c.rule}. Poslednje cifre [[${c.d1}${c.d0}]] već zadovoljavaju prvi uslov.`,
      `Iz uslova zbira cifara [[${baseSum} + x]] dobijamo moguće vrednosti [[x ∈ {${validXs.join(', ')}}]].`,
      `Tražena cifra je [[x = ${ansX}]] (broj [[${fmtInt(fullNum)} = ${c.D} · ${fullNum / c.D}]]).`
    ],
    visual: null,
    meta: { ...c, validXs, ansX, fullNum }
  };
}

/**
 * BR-N4-2 (num): Najmanji prirodan broj sa zajedničkim ostatkom (NZS + r) ili deficitom (NZS − 1).
 */
function genBRN4_2() {
  const variant = pick(['sameRemainder', 'deficitOne']);

  if (variant === 'sameRemainder') {
    const CASES = [
      { a: 4, b: 6, c: 9, r: 3 },   // NZS=36 -> 39
      { a: 6, b: 8, c: 12, r: 5 },  // NZS=24 -> 29
      { a: 5, b: 6, c: 8, r: 2 },   // NZS=120 -> 122
      { a: 4, b: 5, c: 6, r: 3 },   // NZS=60 -> 63
      { a: 6, b: 9, c: 15, r: 4 },  // NZS=90 -> 94
      { a: 8, b: 10, c: 12, r: 3 }  // NZS=120 -> 123
    ];
    const cs = pick(CASES);
    const L = lcm3(cs.a, cs.b, cs.c);
    const ans = L + cs.r;

    return {
      id: nextTaskId(TOPIC_4, 'BR-N4-2'),
      topicId: TOPIC_4,
      archetype: 'BR-N4-2',
      kind: 'num',
      prompt: `Koji je najmanji prirodan broj veći od [[${cs.r}]] koji pri deljenju brojevima [[${cs.a}]], [[${cs.b}]] i [[${cs.c}]] svaki put daje ostatak [[${cs.r}]]?`,
      hint: `Ako od traženog broja oduzmeš [[${cs.r}]], dobijaš broj deljiv sa [[${cs.a}]], [[${cs.b}]] i [[${cs.c}]] — to je njihov najmanji zajednički sadržalac (NZS)!`,
      answer: {
        numericValue: ans,
        display: `${fmtInt(ans)}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Traženi broj umanjen za [[${cs.r}]] mora biti najmanji zajednički sadržalac: [[NZS(${cs.a}, ${cs.b}, ${cs.c}) = ${L}]].`,
        `Dodamo ostatak [[${cs.r}]]: [[${L} + ${cs.r} = ${ans}]].`
      ],
      visual: null,
      meta: { variant, ...cs, L, ans }
    };
  }

  // variant === 'deficitOne': ostaci a−1, b−1, c−1 => NZS(a, b, c) − 1
  const CASES = [
    { a: 4, b: 5, c: 6 },  // NZS=60 -> 59
    { a: 3, b: 4, c: 5 },  // NZS=60 -> 59
    { a: 4, b: 6, c: 9 },  // NZS=36 -> 35
    { a: 6, b: 8, c: 9 },  // NZS=72 -> 71
    { a: 5, b: 6, c: 9 },  // NZS=90 -> 89
    { a: 4, b: 6, c: 10 }  // NZS=60 -> 59
  ];
  const cs = pick(CASES);
  const L = lcm3(cs.a, cs.b, cs.c);
  const ans = L - 1;

  return {
    id: nextTaskId(TOPIC_4, 'BR-N4-2'),
    topicId: TOPIC_4,
    archetype: 'BR-N4-2',
    kind: 'num',
    prompt: `Koji je najmanji prirodan broj koji pri deljenju sa [[${cs.a}]] daje ostatak [[${cs.a - 1}]], pri deljenju sa [[${cs.b}]] ostatak [[${cs.b - 1}]], a pri deljenju sa [[${cs.c}]] ostatak [[${cs.c - 1}]]?`,
    hint: 'Primetite da svakom deljenju nedostaje tačno [[1]] do punog delioca! Šta dobijaš ako traženom broju dodaš [[1]]?',
    answer: {
      numericValue: ans,
      display: `${fmtInt(ans)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Ako traženom broju [[N]] dodamo [[1]], broj [[N + 1]] je deljiv sa [[${cs.a}]], [[${cs.b}]] i [[${cs.c}]].`,
      `Najmanji takav broj je [[NZS(${cs.a}, ${cs.b}, ${cs.c}) = ${L}]], pa je [[N = ${L} − 1 = ${ans}]].`
    ],
    visual: null,
    meta: { variant, ...cs, L, ans }
  };
}

/**
 * BR-N4-3 (mc4): Poslednja cifra velikog stepena (ciklusi poslednjih cifara za 2, 3, 7, 8).
 */
function genBRN4_3() {
  const CYCLES = {
    2: [2, 4, 8, 6],
    3: [3, 9, 7, 1],
    7: [7, 9, 3, 1],
    8: [8, 4, 2, 6]
  };
  const base = pick([2, 3, 7, 8]);
  const exp = pick([2025, 2026, 2027, 2028, 101, 102, 103, 104, 45, 50, 63, 76, 99]);
  const cycle = CYCLES[base];
  const rem = exp % 4;
  const idx = rem === 0 ? 3 : rem - 1;
  const ansDigit = cycle[idx];

  const candidates = cycle
    .filter((d) => d !== ansDigit)
    .map((d) => ({
      label: `[[${d}]]`,
      valueKey: `d:${d}`,
      mistakeNote: `Ciklus poslednjih cifara broja [[${base}ⁿ]] je [[(${cycle.join(', ')})]] (period [[4]]). Pošto [[${exp} = 4 · ${Math.floor(exp / 4)} + ${rem}]], tražimo ${idx + 1}. cifru ciklusa — to je [[${ansDigit}]].`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansDigit}]]`, valueKey: `d:${ansDigit}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'BR-N4-3'),
    topicId: TOPIC_4,
    archetype: 'BR-N4-3',
    kind: 'mc4',
    prompt: `Kojom cifrom (cifrom jedinica) se završava stepen [[${base}${toSup(exp)}]]?`,
    hint: `Ispisuj poslednje cifre za [[${base}¹, ${base}², ${base}³, ${base}⁴, ${base}⁵...]] i uoči ciklus dužine [[4]], pa podeli izložilac [[${exp}]] sa [[4]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: ansDigit,
      display: `${ansDigit}`,
      unit: ''
    },
    steps: [
      `Poslednje cifre stepena [[${base}ⁿ]] ponavljaju se u ciklusu dužine [[4]]: [[${cycle.join(', ')}]].`,
      rem === 0
        ? `Kako je [[${exp}]] deljiv sa [[4]] (ostatak [[0]]), poslednja cifra je 4. član ciklusa, odnosno [[${ansDigit}]].`
        : `Podelimo izložilac sa [[4]]: [[${exp} = 4 · ${Math.floor(exp / 4)} + ${rem}]], pa je poslednja cifra ${rem}. član ciklusa, odnosno [[${ansDigit}]].`
    ],
    visual: null,
    meta: { base, exp, rem, ansDigit }
  };
}

/**
 * BR-N4-4 (mc4): Logički problemi sa ciframa dvocifrenog broja (zamena cifara 10a + b <-> 10b + a).
 */
function genBRN4_4() {
  // Dvocifren broj N = 10a + b, zamenom cifara dobija se M = 10b + a.
  // M − N = 9(b − a) > 0 za b > a (ili N − M = 9(a − b) > 0 za a > b).
  const CASES = [
    { a: 2, b: 7 }, // 27, S=9, M=72 (+45)
    { a: 3, b: 8 }, // 38, S=11, M=83 (+45)
    { a: 2, b: 5 }, // 25, S=7, M=52 (+27)
    { a: 4, b: 7 }, // 47, S=11, M=74 (+27)
    { a: 1, b: 7 }, // 17, S=8, M=71 (+54)
    { a: 3, b: 9 }, // 39, S=12, M=93 (+54)
    { a: 7, b: 2 }, // 72, S=9, M=27 (−45)
    { a: 8, b: 5 }, // 85, S=13, M=58 (−27)
    { a: 9, b: 4 }, // 94, S=13, M=49 (−45)
    { a: 6, b: 2 }  // 62, S=8, M=26 (−36)
  ];
  const c = pick(CASES);
  const N = 10 * c.a + c.b;
  const M = 10 * c.b + c.a;
  const S = c.a + c.b;
  const diff = Math.abs(M - N);
  const isLarger = M > N;

  // Distraktori: zamenjeni broj M, i dva druga dvocifrena broja sa istim zbirom cifara S!
  const sameSumOthers = [];
  for (let x = 1; x <= 9; x += 1) {
    const y = S - x;
    if (y >= 0 && y <= 9 && x !== c.a && x !== c.b) {
      sameSumOthers.push(10 * x + y);
    }
  }
  const pickedOthers = shuffle(sameSumOthers).slice(0, 2);

  const candidates = [
    {
      label: `[[${M}]]`,
      valueKey: `n:${M}`,
      mistakeNote: `[[${M}]] je broj dobijen POSLE zamene cifara — za njega bi razlika bila u suprotnom smeru!`
    },
    ...pickedOthers.map((val) => ({
      label: `[[${val}]]`,
      valueKey: `n:${val}`,
      mistakeNote: `Zbir cifara broja [[${val}]] jeste [[${S}]], ali razlika pri zameni cifara nije [[${diff}]] (za [[${N}]]: [[|${M} − ${N}| = ${diff}]]).`
    })),
    {
      label: `[[${N + 9}]]`,
      valueKey: `n:${N + 9}`,
      mistakeNote: `Proveri oba uslova: zbir cifara mora biti [[${S}]], a razlika pri zameni [[${diff}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${N}]]`, valueKey: `n:${N}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'BR-N4-4'),
    topicId: TOPIC_4,
    archetype: 'BR-N4-4',
    kind: 'mc4',
    prompt: `Zbir cifara jednog dvocifrenog broja je [[${S}]]. Ako tom broju zamenimo mesta ciframa, dobijamo broj koji je za [[${diff}]] ${isLarger ? 'VEĆI' : 'MANJI'} od polaznog. Koji je to polazni broj?`,
    hint: `Zapiši polazni broj kao [[10a + b]], a zamenjeni kao [[10b + a]]. Njihova razlika je uvek [[9 · |b − a| = ${diff}]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: N,
      display: `${N}`,
      unit: ''
    },
    steps: [
      isLarger
        ? `Iz [[(10b + a) − (10a + b) = ${diff}]] sledi [[9(b − a) = ${diff}]], odnosno [[b − a = ${c.b - c.a}]].`
        : `Iz [[(10a + b) − (10b + a) = ${diff}]] sledi [[9(a − b) = ${diff}]], odnosno [[a − b = ${c.a - c.b}]].`,
      `Uz uslov [[a + b = ${S}]] dobijamo [[a = ${c.a}]] i [[b = ${c.b}]], pa je polazni broj [[${N}]] (provera: [[|${M} − ${N}| = ${diff}]]).`
    ],
    visual: null,
    meta: { a: c.a, b: c.b, N, M, S, diff, isLarger }
  };
}

/* ============================================================================
 * TEMA 5: Procena i upoređivanje vrednosti složenih izraza sa korenima i stepenima
 * ============================================================================ */

const TOPIC_5 = 'brojevi-operacije:advanced:5';

/**
 * BR-N5-1 (mc4): Upoređivanje iracionalnih brojeva oblika a√b unošenjem pod koren (√(a²b)).
 */
function genBRN5_1() {
  const SETS = [
    [
      { label: '3√5', sq: 45 },
      { label: '4√3', sq: 48 },
      { label: '2√11', sq: 44 },
      { label: '7', sq: 49 }
    ],
    [
      { label: '5√2', sq: 50 },
      { label: '4√3', sq: 48 },
      { label: '3√6', sq: 54 },
      { label: '2√13', sq: 52 }
    ],
    [
      { label: '3√7', sq: 63 },
      { label: '5√3', sq: 75 },
      { label: '4√5', sq: 80 },
      { label: '8', sq: 64 }
    ],
    [
      { label: '2√7', sq: 28 },
      { label: '3√3', sq: 27 },
      { label: '5', sq: 25 },
      { label: '2√6', sq: 24 }
    ],
    [
      { label: '6√2', sq: 72 },
      { label: '4√5', sq: 80 },
      { label: '3√8', sq: 72 }, // skip duplicate!
      { label: '5√3', sq: 75 }
    ],
    [
      { label: '6√2', sq: 72 },
      { label: '5√3', sq: 75 },
      { label: '3√10', sq: 90 },
      { label: '9', sq: 81 }
    ]
  ].filter((set) => new Set(set.map((x) => x.sq)).size === 4);

  const items = pick(SETS);
  const askMax = pick([true, false]);
  const sorted = items.slice().sort((x, y) => x.sq - y.sq);
  const winner = askMax ? sorted[sorted.length - 1] : sorted[0];

  const candidates = items
    .filter((x) => x.label !== winner.label)
    .map((x) => ({
      label: `[[${x.label}]]`,
      valueKey: `sq:${x.sq}`,
      mistakeNote: `Kada uneseš pod koren: [[${x.label} = √${x.sq}]], dok je [[${winner.label} = √${winner.sq}]] ${askMax ? 'veći' : 'manji'}!`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${winner.label}]]`, valueKey: `sq:${winner.sq}` },
    candidates
  );

  const convList = items.map((x) => `[[${x.label} = √${x.sq}]]`).join(', ');

  return {
    id: nextTaskId(TOPIC_5, 'BR-N5-1'),
    topicId: TOPIC_5,
    archetype: 'BR-N5-1',
    kind: 'mc4',
    prompt: `Bez upotrebe kalkulatora odredi koji je od ponuđenih brojeva ${askMax ? 'NAJVEĆI' : 'NAJMANJI'}.`,
    hint: 'Uvedi svaki spoljašnji činilac pod koren koristeći [[a√b = √(a² · b)]], pa uporedi potkorene brojeve!',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${winner.label}]]`,
      unit: ''
    },
    steps: [
      `Svaki broj zapišemo kao jedan kvadratni koren: ${convList}.`,
      `Pošto je [[√${winner.sq}]] ${askMax ? 'najveći' : 'najmanji'} među njima, traženi broj je [[${winner.label}]].`
    ],
    visual: null,
    meta: { askMax, items, winnerSq: winner.sq }
  };
}

/**
 * BR-N5-2 (mc4): Upoređivanje velikih stepena bez kalkulatora (svođenje na isti izložilac ili istu osnovu).
 */
function genBRN5_2() {
  const variant = pick(['sameExp', 'sameBase']);

  if (variant === 'sameExp') {
    const SETS = [
      {
        commonExp: 10,
        items: [
          { base: 2, exp: 40, redBase: 16 }, // (2^4)^10 = 16^10
          { base: 3, exp: 30, redBase: 27 }, // (3^3)^10 = 27^10
          { base: 5, exp: 20, redBase: 25 }, // (5^2)^10 = 25^10
          { base: 7, exp: 10, redBase: 7 }   // 7^10
        ]
      },
      {
        commonExp: 11,
        items: [
          { base: 2, exp: 55, redBase: 32 }, // (2^5)^11 = 32^11
          { base: 3, exp: 33, redBase: 27 }, // (3^3)^11 = 27^11
          { base: 5, exp: 22, redBase: 25 }, // (5^2)^11 = 25^11
          { base: 6, exp: 22, redBase: 36 }  // (6^2)^11 = 36^11
        ]
      },
      {
        commonExp: 15,
        items: [
          { base: 2, exp: 45, redBase: 8 },  // 8^15
          { base: 3, exp: 30, redBase: 9 },  // 9^15
          { base: 5, exp: 15, redBase: 5 },  // 5^15
          { base: 4, exp: 30, redBase: 16 }  // 16^15
        ]
      },
      {
        commonExp: 12,
        items: [
          { base: 2, exp: 60, redBase: 32 }, // 32^12
          { base: 3, exp: 36, redBase: 27 }, // 27^12
          { base: 6, exp: 24, redBase: 36 }, // 36^12
          { base: 7, exp: 24, redBase: 49 }  // 49^12
        ]
      }
    ];
    const s = pick(SETS);
    const askMax = pick([true, false]);
    const sorted = s.items.slice().sort((x, y) => x.redBase - y.redBase);
    const winner = askMax ? sorted[sorted.length - 1] : sorted[0];

    const fmtPow = (it) => `${it.base}${toSup(it.exp)}`;
    const candidates = s.items
      .filter((x) => x !== winner)
      .map((x) => ({
        label: `[[${fmtPow(x)}]]`,
        valueKey: `rb:${x.redBase}`,
        mistakeNote: `Svođenjem na izložilac [[${s.commonExp}]]: [[${fmtPow(x)} = ${x.redBase}${toSup(s.commonExp)}]], dok je [[${fmtPow(winner)} = ${winner.redBase}${toSup(s.commonExp)}]].`
      }));

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtPow(winner)}]]`, valueKey: `rb:${winner.redBase}` },
      candidates
    );

    const stepList = s.items
      .map((x) => `[[${fmtPow(x)} = ${x.redBase}${toSup(s.commonExp)}]]`)
      .join(', ');

    return {
      id: nextTaskId(TOPIC_5, 'BR-N5-2'),
      topicId: TOPIC_5,
      archetype: 'BR-N5-2',
      kind: 'mc4',
      prompt: `Bez kalkulatora odredi koji je od sledećih stepena ${askMax ? 'NAJVEĆI' : 'NAJMANJI'}.`,
      hint: `Svedi sve stepene na ISTI izložilac [[${s.commonExp}]] koristeći pravilo [[aᵐ·ⁿ = (aᵐ)ⁿ]], pa uporedi dobijene osnove.`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${fmtPow(winner)}]]`,
        unit: ''
      },
      steps: [
        `Svedemo sve stepene na isti izložilac [[${s.commonExp}]]: ${stepList}.`,
        `Upoređivanjem osnova zaključujemo da je ${askMax ? 'najveći' : 'najmanji'} stepen [[${fmtPow(winner)}]].`
      ],
      visual: null,
      meta: { variant, commonExp: s.commonExp, askMax, winnerRedBase: winner.redBase, items: s.items }
    };
  }

  // variant === 'sameBase': svođenje na istu osnovu (2 ili 3)
  const SETS = [
    {
      commonBase: 2,
      items: [
        { base: 2, exp: 19, redExp: 19 },
        { base: 4, exp: 10, redExp: 20 },
        { base: 8, exp: 6, redExp: 18 },
        { base: 16, exp: 4, redExp: 16 }
      ]
    },
    {
      commonBase: 2,
      items: [
        { base: 2, exp: 25, redExp: 25 },
        { base: 4, exp: 12, redExp: 24 },
        { base: 8, exp: 9, redExp: 27 },
        { base: 32, exp: 5, redExp: 25 } // skip duplicate!
      ]
    },
    {
      commonBase: 2,
      items: [
        { base: 2, exp: 23, redExp: 23 },
        { base: 4, exp: 12, redExp: 24 },
        { base: 8, exp: 9, redExp: 27 },
        { base: 32, exp: 5, redExp: 25 }
      ]
    },
    {
      commonBase: 3,
      items: [
        { base: 3, exp: 15, redExp: 15 },
        { base: 9, exp: 8, redExp: 16 },
        { base: 27, exp: 6, redExp: 18 },
        { base: 81, exp: 3, redExp: 12 }
      ]
    }
  ].filter((s) => new Set(s.items.map((x) => x.redExp)).size === 4);

  const s = pick(SETS);
  const askMax = pick([true, false]);
  const sorted = s.items.slice().sort((x, y) => x.redExp - y.redExp);
  const winner = askMax ? sorted[sorted.length - 1] : sorted[0];
  const fmtPow = (it) => `${it.base}${toSup(it.exp)}`;

  const candidates = s.items
    .filter((x) => x !== winner)
    .map((x) => ({
      label: `[[${fmtPow(x)}]]`,
      valueKey: `re:${x.redExp}`,
      mistakeNote: `Sa osnovom [[${s.commonBase}]]: [[${fmtPow(x)} = ${s.commonBase}${toSup(x.redExp)}]], dok je [[${fmtPow(winner)} = ${s.commonBase}${toSup(winner.redExp)}]].`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtPow(winner)}]]`, valueKey: `re:${winner.redExp}` },
    candidates
  );

  const stepList = s.items
    .map((x) => `[[${fmtPow(x)} = ${s.commonBase}${toSup(x.redExp)}]]`)
    .join(', ');

  return {
    id: nextTaskId(TOPIC_5, 'BR-N5-2'),
    topicId: TOPIC_5,
    archetype: 'BR-N5-2',
    kind: 'mc4',
    prompt: `Bez kalkulatora odredi koji je od sledećih stepena ${askMax ? 'NAJVEĆI' : 'NAJMANJI'}.`,
    hint: `Zapiši svaku osnovu kao stepen broja [[${s.commonBase}]], pa primeni [[(aᵐ)ⁿ = aᵐ·ⁿ]] i uporedi izložioce.`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${fmtPow(winner)}]]`,
      unit: ''
    },
    steps: [
      `Svedemo sve stepene na istu osnovu [[${s.commonBase}]]: ${stepList}.`,
      `Veći izložilac daje veći stepen (jer je [[${s.commonBase} > 1]]), pa je ${askMax ? 'najveći' : 'najmanji'} [[${fmtPow(winner)}]].`
    ],
    visual: null,
    meta: { variant, commonBase: s.commonBase, askMax, winnerRedExp: winner.redExp, items: s.items }
  };
}

/**
 * BR-N5-3 (num): Procena celog dela izraza a ± √n ili prebrojavanje celih brojeva između −√m i √n.
 */
function genBRN5_3() {
  const variant = pick(['countIntegers', 'shiftBound']);

  if (variant === 'countIntegers') {
    const NON_SQ = [7, 10, 12, 15, 18, 20, 23, 27, 30, 35, 40, 45, 50, 60];
    const m = pick(NON_SQ);
    const n = pick(NON_SQ);
    const fm = intSqrtFloor(m);
    const fn = intSqrtFloor(n);
    const count = fm + fn + 1; // od -fm do +fn uključujući 0

    return {
      id: nextTaskId(TOPIC_5, 'BR-N5-3'),
      topicId: TOPIC_5,
      archetype: 'BR-N5-3',
      kind: 'num',
      prompt: `Koliko ima celih brojeva koji su veći od [[−√${m}]], a manji od [[√${n}]]?`,
      hint: `Odredi između koja dva cela broja leže [[−√${m}]] i [[√${n}]], pa prebroj sve cele brojeve između njih (ne zaboravi nulu [[0]]!).`,
      answer: {
        numericValue: count,
        display: `${count}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Kako je [[${fm}² = ${fm * fm} < ${m} < ${(fm + 1) * (fm + 1)}]], važi [[−${fm + 1} < −√${m} < −${fm}]], pa je najmanji ceo broj u intervalu [[−${fm}]].`,
        `Kako je [[${fn}² = ${fn * fn} < ${n} < ${(fn + 1) * (fn + 1)}]], važi [[${fn} < √${n} < ${fn + 1}]], pa je najveći ceo broj u intervalu [[${fn}]].`,
        `Od [[−${fm}]] do [[${fn}]] (uključujući [[0]]) ima ukupno [[${fm} + 1 + ${fn} = ${count}]] celih brojeva.`
      ],
      visual: null,
      meta: { variant, m, n, fm, fn, count }
    };
  }

  // variant === 'shiftBound': Između koja dva uzastopna cela broja je a − √n (ili a + √n)? Upiši MANJI (ceo deo).
  const CASES = [
    { a: 10, n: 20, sign: -1 }, // 4 < √20 < 5 => 5 < 10 − √20 < 6 => floor = 5
    { a: 12, n: 30, sign: -1 }, // 5 < √30 < 6 => 6 < 12 − √30 < 7 => floor = 6
    { a: 8, n: 18, sign: -1 },  // 4 < √18 < 5 => 3 < 8 − √18 < 4 => floor = 3
    { a: 15, n: 50, sign: -1 }, // 7 < √50 < 8 => 7 < 15 − √50 < 8 => floor = 7
    { a: 3, n: 29, sign: 1 },   // 5 < √29 < 6 => 8 < 3 + √29 < 9 => floor = 8
    { a: 4, n: 40, sign: 1 },   // 6 < √40 < 7 => 10 < 4 + √40 < 11 => floor = 10
    { a: 2, n: 55, sign: 1 }    // 7 < √55 < 8 => 9 < 2 + √55 < 10 => floor = 9
  ];
  const c = pick(CASES);
  const k = intSqrtFloor(c.n);
  const lower = c.sign > 0 ? c.a + k : c.a - (k + 1);
  const upper = lower + 1;
  const sgn = c.sign > 0 ? '+' : '−';

  return {
    id: nextTaskId(TOPIC_5, 'BR-N5-3'),
    topicId: TOPIC_5,
    archetype: 'BR-N5-3',
    kind: 'num',
    prompt: `Izraz [[${c.a} ${sgn} √${c.n}]] nalazi se između dva uzastopna cela broja [[m]] i [[m + 1]]. Odredi vrednost celog broja [[m]] (manjeg od ta dva broja).`,
    hint: `Prvo ograniči [[√${c.n}]] između dva uzastopna prirodna broja ([[${k} < √${c.n} < ${k + 1}]]), pa ${c.sign > 0 ? `dodaj [[${c.a}]]` : `oduzmi od [[${c.a}]] (pazi na promenu smera nejednakosti!)`}.`,
    answer: {
      numericValue: lower,
      display: `${fmtInt(lower)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Važi [[${k}² = ${k * k} < ${c.n} < ${(k + 1) * (k + 1)} = ${k + 1}²]], pa je [[${k} < √${c.n} < ${k + 1}]].`,
      c.sign > 0
        ? `Dodamo [[${c.a}]] svim stranama: [[${lower} < ${c.a} + √${c.n} < ${upper}]], pa je [[m = ${lower}]].`
        : `Pomnožimo sa [[−1]] ([[−${k + 1} < −√${c.n} < −${k}]]) i dodamo [[${c.a}]]: [[${lower} < ${c.a} − √${c.n} < ${upper}]], pa je [[m = ${lower}]].`
    ],
    visual: null,
    meta: { variant, ...c, k, lower, upper }
  };
}

/* ============================================================================
 * IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA (MA.3.1)
 * ============================================================================ */

export const BROJEVI_ADVANCED_GENERATORS = {
  [TOPIC_1]: [
    { id: 'BR-N1-1', archetype: 'BR-N1-1', kind: 'mc4', generate: genBRN1_1 },
    { id: 'BR-N1-2', archetype: 'BR-N1-2', kind: 'num', generate: genBRN1_2 },
    { id: 'BR-N1-3', archetype: 'BR-N1-3', kind: 'mc4', generate: genBRN1_3 },
    { id: 'BR-N1-4', archetype: 'BR-N1-4', kind: 'mc4', generate: genBRN1_4 }
  ],
  [TOPIC_2]: [
    { id: 'BR-N2-1', archetype: 'BR-N2-1', kind: 'num', generate: genBRN2_1 },
    { id: 'BR-N2-2', archetype: 'BR-N2-2', kind: 'mc4', generate: genBRN2_2 },
    { id: 'BR-N2-3', archetype: 'BR-N2-3', kind: 'num', generate: genBRN2_3 },
    { id: 'BR-N2-4', archetype: 'BR-N2-4', kind: 'num', generate: genBRN2_4 }
  ],
  [TOPIC_3]: [
    { id: 'BR-N3-1', archetype: 'BR-N3-1', kind: 'num', generate: genBRN3_1 },
    { id: 'BR-N3-2', archetype: 'BR-N3-2', kind: 'num', generate: genBRN3_2 },
    { id: 'BR-N3-3', archetype: 'BR-N3-3', kind: 'mc4', generate: genBRN3_3 }
  ],
  [TOPIC_4]: [
    { id: 'BR-N4-1', archetype: 'BR-N4-1', kind: 'num', generate: genBRN4_1 },
    { id: 'BR-N4-2', archetype: 'BR-N4-2', kind: 'num', generate: genBRN4_2 },
    { id: 'BR-N4-3', archetype: 'BR-N4-3', kind: 'mc4', generate: genBRN4_3 },
    { id: 'BR-N4-4', archetype: 'BR-N4-4', kind: 'mc4', generate: genBRN4_4 }
  ],
  [TOPIC_5]: [
    { id: 'BR-N5-1', archetype: 'BR-N5-1', kind: 'mc4', generate: genBRN5_1 },
    { id: 'BR-N5-2', archetype: 'BR-N5-2', kind: 'mc4', generate: genBRN5_2 },
    { id: 'BR-N5-3', archetype: 'BR-N5-3', kind: 'num', generate: genBRN5_3 }
  ]
};

export const ALL_BROJEVI_ADVANCED_GENERATORS = Object.values(BROJEVI_ADVANCED_GENERATORS).flat();

let registered = false;

export function registerBrojeviAdvancedTasks() {
  if (registered) return;
  for (const [topicId, generators] of Object.entries(BROJEVI_ADVANCED_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
  registered = true;
}
