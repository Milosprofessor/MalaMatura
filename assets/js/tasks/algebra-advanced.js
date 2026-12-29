/**
 * Faza 2 — Matematički generatori za oblast:
 * Algebra i funkcije — Napredni nivo (MA.3.2)
 *
 * Pokriva svih 5 tema (algebra-funkcije:advanced:1 .. 5) i tačno 18 pedagoških arhetipova
 * (AF-N1-1 .. AF-N5-3: 8 mc4 + 10 num).
 * Čist ES modul bez spoljnih zavisnosti, bez .toFixed(), bez float grešaka u računici,
 * bez eval/innerHTML.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), eksponenti ²³ i [[...]] zaštita za ćirilicu.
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

function fmtInt(n) {
  const clean = Object.is(n, -0) || n === 0 ? 0 : Math.trunc(n);
  const neg = clean < 0;
  const digits = String(Math.abs(clean));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

function fmtSignedTerm(coeff, varStr = '', isFirst = false) {
  if (coeff === 0) return '';
  const neg = coeff < 0;
  const abs = Math.abs(coeff);
  const mag = varStr ? (abs === 1 ? varStr : `${abs}${varStr}`) : fmtInt(abs);
  if (isFirst) return neg ? `−${mag}` : mag;
  return neg ? ` − ${mag}` : ` + ${mag}`;
}

function fmtLinearEq(k, n) {
  let rhs = '';
  if (k !== 0) rhs += fmtSignedTerm(k, 'x', true);
  if (n !== 0) rhs += fmtSignedTerm(n, '', rhs === '');
  if (!rhs) rhs = '0';
  return `y = ${rhs}`;
}

function pluralSr(n, form1, form234, form5) {
  const a = Math.abs(Math.trunc(n));
  const mod100 = a % 100;
  const mod10 = a % 10;
  if (mod100 >= 11 && mod100 <= 14) return form5;
  if (mod10 === 1) return form1;
  if (mod10 >= 2 && mod10 <= 4) return form234;
  return form5;
}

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

/**
 * Tačno sečenje prave y = k·x + n na kvadrat [minX, maxX] × [minY, maxY].
 */
function clipIntLineToBox(k, n, minX = -5, maxX = 5, minY = -5, maxY = 5) {
  const pts = [];
  const addIfInside = (x, y) => {
    if (x >= minX - 1e-9 && x <= maxX + 1e-9 && y >= minY - 1e-9 && y <= maxY + 1e-9) {
      if (!pts.some((p) => Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6)) {
        pts.push({ x, y });
      }
    }
  };
  addIfInside(minX, k * minX + n);
  addIfInside(maxX, k * maxX + n);
  if (k !== 0) {
    addIfInside((minY - n) / k, minY);
    addIfInside((maxY - n) / k, maxY);
  }
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  return pts.length >= 2 ? { x1: pts[0].x, y1: pts[0].y, x2: pts[pts.length - 1].x, y2: pts[pts.length - 1].y } : null;
}

/* ============================================================================
 * TEMA 1: Uprošćavanje složenih algebarskih izraza kombinovanjem formula
 *         i rastavljanja na činioce (MA.3.2)
 * ============================================================================ */

const TOPIC_1 = 'algebra-funkcije:advanced:1';

/**
 * AF-N1-1 (num): Uprošćavanje izraza (x + a)² − (x − b)(x + b) − c·x gde se x² potire,
 * pa izračunavanje brojne vrednosti za dato x = x0.
 */
function genAFN1_1() {
  const a = pick([2, 3, 4, 5, -2, -3, -4]);
  const b = pick([2, 3, 4, 5]);
  const x0 = pick([-4, -3, -2, 2, 3, 4, 5]);
  // (x + a)² − (x − b)(x + b) = x² + 2ax + a² − (x² − b²) = 2ax + (a² + b²)
  const linCoeff = 2 * a;
  const constTerm = a * a + b * b;
  const ans = linCoeff * x0 + constTerm;
  const aBinom = a > 0 ? `(x + ${a})` : `(x − ${Math.abs(a)})`;
  const linStr = `${fmtSignedTerm(linCoeff, 'x', true)} + ${constTerm}`;

  return {
    id: nextTaskId(TOPIC_1, 'AF-N1-1'),
    topicId: TOPIC_1,
    archetype: 'AF-N1-1',
    kind: 'num',
    prompt: `Prvo uprostite izraz [[${aBinom}² − (x − ${b})(x + ${b})]], a zatim izračunajte njegovu brojnu vrednost za [[x = ${fmtInt(x0)}]].`,
    hint: 'Razvij kvadrat binoma i razliku kvadrata, pa pazi na promenu znaka ispred zagrade kod [[−(x² − b²)]]: član [[x²]] će se potrti!',
    answer: {
      numericValue: ans,
      display: `${fmtInt(ans)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Razvijemo oba dela: [[${aBinom}² = x²${fmtSignedTerm(2 * a, 'x')} + ${a * a}]], a [[(x − ${b})(x + ${b}) = x² − ${b * b}]].`,
      `Oduzimanjem (pazimo na znak minus ispred zagrade): [[(x²${fmtSignedTerm(2 * a, 'x')} + ${a * a}) − (x² − ${b * b}) = ${linStr}]].`,
      `Uvrstimo [[x = ${fmtInt(x0)}]]: [[${fmtInt(linCoeff)} · ${x0 < 0 ? `(${fmtInt(x0)})` : x0} + ${constTerm} = ${fmtInt(ans)}]].`
    ],
    visual: null,
    meta: { a, b, x0, linCoeff, constTerm, ans }
  };
}

/**
 * AF-N1-2 (mc4): Skraćivanje algebarskog razlomka rastavljanjem brojioca i imenioca na činioce.
 */
function genAFN1_2() {
  const variant = pick(['diffOverSq', 'scaledDiff']);

  if (variant === 'diffOverSq') {
    const a = pick([2, 3, 4, 5, 6]);
    const plusDen = pick([true, false]);
    const a2 = a * a;
    const twoA = 2 * a;
    // (x² − a²) / (x² + 2ax + a²) = (x − a) / (x + a)
    // (x² − a²) / (x² − 2ax + a²) = (x + a) / (x − a)
    const denPoly = plusDen ? `x² + ${twoA}x + ${a2}` : `x² − ${twoA}x + ${a2}`;
    const denFact = plusDen ? `(x + ${a})²` : `(x − ${a})²`;
    const ansExpr = plusDen ? `(x − ${a}) / (x + ${a})` : `(x + ${a}) / (x − ${a})`;
    const wrongFlip = plusDen ? `(x + ${a}) / (x − ${a})` : `(x − ${a}) / (x + ${a})`;
    const wrongNaive = plusDen ? `−1 / (${twoA}x)` : `1 / (${twoA}x)`;
    const wrongCancelAll = plusDen ? `x − ${a}` : `x + ${a}`;

    const candidates = [
      {
        label: `[[${wrongFlip}]]`,
        valueKey: 'flip',
        mistakeNote: `Proveri koji činilac se skraćuje: u imeniocu je [[${denFact}]], pa ostaje [[${ansExpr}]].`
      },
      {
        label: `[[${wrongCancelAll}]]`,
        valueKey: 'noDen',
        mistakeNote: `U imeniocu je kvadrat [[${denFact}]], pa posle skraćivanja jedan činilac ostaje u imeniocu!`
      },
      {
        label: `[[${wrongNaive}]]`,
        valueKey: 'naive',
        mistakeNote: 'Nikada ne skraćuj sabirke ([[x²]] sa [[x²]]) — prvo rastavi i brojilac i imenilac na činioce!'
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ansExpr}]]`, valueKey: 'ans' },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'AF-N1-2'),
      topicId: TOPIC_1,
      archetype: 'AF-N1-2',
      kind: 'mc4',
      prompt: `Skrati algebarski razlomak [[(x² − ${a2}) / (${denPoly})]] (za vrednosti [[x]] za koje je imenilac različit od nule).`,
      hint: 'Brojilac rastavi kao razliku kvadrata [[(x − a)(x + a)]], a imenilac prepoznaj kao kvadrat binoma [[(x ± a)²]].',
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${ansExpr}]]`,
        unit: ''
      },
      steps: [
        `Rastavimo brojilac: [[x² − ${a2} = (x − ${a})(x + ${a})]], i imenilac: [[${denPoly} = ${denFact}]].`,
        `Skratimo zajednički činilac [[${plusDen ? `(x + ${a})` : `(x − ${a})`}]] i dobijamo [[${ansExpr}]].`
      ],
      visual: null,
      meta: { variant, a, plusDen }
    };
  }

  // variant === 'scaledDiff': (k·x² − k·a²) / (k·x + k·a) = x − a  (ili minus u imeniocu -> x + a)
  const k = pick([2, 3, 4, 5]);
  const a = pick([2, 3, 4, 5]);
  const plusDen = pick([true, false]);
  const ka2 = k * a * a;
  const ka = k * a;
  const denExpr = plusDen ? `${k}x + ${ka}` : `${k}x − ${ka}`;
  const ansExpr = plusDen ? `x − ${a}` : `x + ${a}`;
  const wrongSign = plusDen ? `x + ${a}` : `x − ${a}`;
  const wrongKeepK = plusDen ? `${k}(x − ${a})` : `${k}(x + ${a})`;
  const wrongHalf = plusDen ? `x − ${a * a}` : `x + ${a * a}`;

  const candidates = [
    {
      label: `[[${wrongSign}]]`,
      valueKey: 'sign',
      mistakeNote: `Skraćuje se činilac [[${plusDen ? `(x + ${a})` : `(x − ${a})`}]], pa ostaje [[${ansExpr}]].`
    },
    {
      label: `[[${wrongKeepK}]]`,
      valueKey: 'keepK',
      mistakeNote: `Zajednički činilac [[${k}]] postoji i u brojiocu i u imeniocu, pa se i on skraćuje!`
    },
    {
      label: `[[${wrongHalf}]]`,
      valueKey: 'sqLeft',
      mistakeNote: `Ne zaboravi da je [[x² − ${a * a} = (x − ${a})(x + ${a})]], a ne [[(x − ${a * a})]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansExpr}]]`, valueKey: 'ans' },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'AF-N1-2'),
    topicId: TOPIC_1,
    archetype: 'AF-N1-2',
    kind: 'mc4',
    prompt: `Uprosti algebarski razlomak [[(${k}x² − ${ka2}) / (${denExpr})]] (za [[${denExpr} ≠ 0]]).`,
    hint: `Izvuci zajednički činilac [[${k}]] i u brojiocu i u imeniocu, pa primeni razliku kvadrata u brojiocu.`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansExpr}]]`,
      unit: ''
    },
    steps: [
      `Izvučemo [[${k}]]: brojilac je [[${k}(x² − ${a * a}) = ${k}(x − ${a})(x + ${a})]], a imenilac [[${k}(${plusDen ? `x + ${a}` : `x − ${a}`})]].`,
      `Skratimo [[${k}]] i zajedničku zagradu — dobijamo [[${ansExpr}]].`
    ],
    visual: null,
    meta: { variant, k, a, plusDen }
  };
}

/**
 * AF-N1-3 (mc4): Potpuno rastavljanje polinoma kombinovanjem izvlačenja i razlike kvadrata,
 * ili grupisanje po parovima (x² + (p+q)x + pq).
 */
function genAFN1_3() {
  const variant = pick(['cubicDiff', 'grouping']);

  if (variant === 'cubicDiff') {
    const a = pick([2, 3, 4, 5, 6]);
    const a2 = a * a;
    const ansExpr = `x(x − ${a})(x + ${a})`;

    const candidates = [
      {
        label: `[[x(x² − ${a2})]]`,
        valueKey: 'incomplete',
        mistakeNote: `Ovo NIJE potpuno rastavljanje — [[x² − ${a2}]] se dalje rastavlja kao razlika kvadrata [[(x − ${a})(x + ${a})]]!`
      },
      {
        label: `[[x(x − ${a})²]]`,
        valueKey: 'sqWrong',
        mistakeNote: `[[x² − ${a2}]] je razlika kvadrata [[(x − ${a})(x + ${a})]], a ne kvadrat razlike [[(x − ${a})²]]!`
      },
      {
        label: `[[(x − ${a})(x + ${a})]]`,
        valueKey: 'lostX',
        mistakeNote: 'Ne smeš izgubiti izvučeni činilac [[x]] ispred zagrada!'
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ansExpr}]]`, valueKey: 'ans' },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'AF-N1-3'),
      topicId: TOPIC_1,
      archetype: 'AF-N1-3',
      kind: 'mc4',
      prompt: `Rastavi polinom [[x³ − ${a2}x]] potpuno na činioce.`,
      hint: 'U prvom koraku izvuci zajednički činilac [[x]], a u drugom rastavi dobijenu razliku kvadrata!',
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${ansExpr}]]`,
        unit: ''
      },
      steps: [
        `Izvučemo zajednički činilac [[x]]: [[x³ − ${a2}x = x(x² − ${a2})]].`,
        `Primenimo razliku kvadrata: [[x(x² − ${a2}) = ${ansExpr}]].`
      ],
      visual: null,
      meta: { variant, a }
    };
  }

  // variant === 'grouping': x² + (p+q)x + pq = (x + p)(x + q) za različite p, q
  const CASES = [
    { p: 2, q: 3 },   // x² + 5x + 6
    { p: 2, q: 5 },   // x² + 7x + 10
    { p: 3, q: 4 },   // x² + 7x + 12
    { p: -2, q: -3 }, // x² − 5x + 6
    { p: -3, q: -4 }, // x² − 7x + 12
    { p: 4, q: -2 },  // x² + 2x − 8
    { p: 5, q: -2 },  // x² + 3x − 10
    { p: -5, q: 2 }   // x² − 3x − 10
  ];
  const c = pick(CASES);
  const sum = c.p + c.q;
  const prod = c.p * c.q;
  const poly = `x²${fmtSignedTerm(sum, 'x')}${fmtSignedTerm(prod, '')}`;
  const fmtFactor = (v) => (v > 0 ? `(x + ${v})` : `(x − ${Math.abs(v)})`);
  const ansExpr = `${fmtFactor(c.p)}${fmtFactor(c.q)}`;
  const wrongOpp = `${fmtFactor(-c.p)}${fmtFactor(-c.q)}`;
  const wrongSwap = `${fmtFactor(c.p)}${fmtFactor(-c.q)}`;
  const wrongSumProd = `${fmtFactor(sum)}${fmtFactor(prod > 0 ? 1 : -1)}`;

  const candidates = [
    {
      label: `[[${wrongOpp}]]`,
      valueKey: `opp:${-c.p}:${-c.q}`,
      mistakeNote: `Proveri znak srednjeg člana: zbir [[${fmtInt(c.p)} + ${c.q < 0 ? `(${fmtInt(c.q)})` : c.q} = ${fmtInt(sum)}]], a ne [[${fmtInt(-sum)}]]!`
    },
    {
      label: `[[${wrongSwap}]]`,
      valueKey: `swap:${c.p}:${-c.q}`,
      mistakeNote: `Proveri proizvod slobodnih članova: mora biti [[${fmtInt(prod)}]], a ovde je [[${fmtInt(-prod)}]].`
    },
    {
      label: `[[${wrongSumProd}]]`,
      valueKey: `sp:${sum}:${prod}`,
      mistakeNote: `Tražimo dva broja čiji je zbir [[${fmtInt(sum)}]], a proizvod [[${fmtInt(prod)}]] — to su [[${fmtInt(c.p)}]] i [[${fmtInt(c.q)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansExpr}]]`, valueKey: `ok:${Math.min(c.p, c.q)}:${Math.max(c.p, c.q)}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'AF-N1-3'),
    topicId: TOPIC_1,
    archetype: 'AF-N1-3',
    kind: 'mc4',
    prompt: `Rastavi kvadratni trinom [[${poly}]] na činioce.`,
    hint: `Razloži srednji član [[${fmtSignedTerm(sum, 'x', true)}]] kao zbir dva člana čiji koeficijenti imaju proizvod [[${fmtInt(prod)}]], pa grupiši po parovima.`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansExpr}]]`,
      unit: ''
    },
    steps: [
      `Tražimo dva broja sa zbirom [[${fmtInt(sum)}]] i proizvodom [[${fmtInt(prod)}]]: to su [[${fmtInt(c.p)}]] i [[${fmtInt(c.q)}]].`,
      `Grupisanjem: [[${poly} = x²${fmtSignedTerm(c.p, 'x')}${fmtSignedTerm(c.q, 'x')}${fmtSignedTerm(prod, '')} = ${ansExpr}]].`
    ],
    visual: null,
    meta: { variant, p: c.p, q: c.q, sum, prod }
  };
}

/**
 * AF-N1-4 (num): Iz poznatih a + b = S i a · b = P izračunati a² + b² ili (a − b)².
 */
function genAFN1_4() {
  const CASES = [
    { S: 7, P: 10 },
    { S: 8, P: 12 },
    { S: 9, P: 14 },
    { S: 10, P: 21 },
    { S: 11, P: 24 },
    { S: 6, P: 5 },
    { S: 9, P: 18 },
    { S: 12, P: 27 }
  ];
  const c = pick(CASES);
  const askSqDiff = pick([true, false]);
  const ans = askSqDiff ? c.S * c.S - 4 * c.P : c.S * c.S - 2 * c.P;
  const targetExpr = askSqDiff ? '(a − b)²' : 'a² + b²';

  return {
    id: nextTaskId(TOPIC_1, 'AF-N1-4'),
    topicId: TOPIC_1,
    archetype: 'AF-N1-4',
    kind: 'num',
    prompt: `Ako za brojeve [[a]] i [[b]] važi [[a + b = ${c.S}]] i [[a · b = ${c.P}]], izračunaj vrednost izraza [[${targetExpr}]].`,
    hint: askSqDiff
      ? 'Koristi identitet [[(a − b)² = (a + b)² − 4ab]].'
      : 'Kvadriraj zbir [[(a + b)² = a² + 2ab + b²]], pa izrazi [[a² + b² = (a + b)² − 2ab]].',
    answer: {
      numericValue: ans,
      display: `${fmtInt(ans)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: askSqDiff
      ? [
          'Primenjujemo identitet [[(a − b)² = a² − 2ab + b² = (a + b)² − 4ab]].',
          `Uvrstimo poznate vrednosti: [[${c.S}² − 4 · ${c.P} = ${c.S * c.S} − ${4 * c.P} = ${ans}]].`
        ]
      : [
          'Iz [[(a + b)² = a² + 2ab + b²]] sledi [[a² + b² = (a + b)² − 2ab]].',
          `Uvrstimo poznate vrednosti: [[${c.S}² − 2 · ${c.P} = ${c.S * c.S} − ${2 * c.P} = ${ans}]].`
        ],
    visual: null,
    meta: { S: c.S, P: c.P, askSqDiff, ans }
  };
}

/* ============================================================================
 * TEMA 2: Postavljanje i rešavanje složenih tekstualnih zadataka
 *         pomoću jednačina i sistema (kretanje, godine, cene, bodovi)
 * ============================================================================ */

const TOPIC_2 = 'algebra-funkcije:advanced:2';

/**
 * AF-N2-1 (num, unit: 'h' ili 'km/h'): Kretanje — susret dva vozila ili sustizanje.
 */
function genAFN2_1() {
  const variant = pick(['meetSpeed', 'catchUpTime']);

  if (variant === 'meetSpeed') {
    const CASES = [
      { v1: 60, dv: 20, t: 3 }, // v2=80, D=420
      { v1: 55, dv: 15, t: 4 }, // v2=70, D=500
      { v1: 50, dv: 10, t: 3 }, // v2=60, D=330
      { v1: 65, dv: 15, t: 2 }, // v2=80, D=290
      { v1: 70, dv: 20, t: 4 }, // v2=90, D=640
      { v1: 45, dv: 15, t: 5 }  // v2=60, D=525
    ];
    const c = pick(CASES);
    const v2 = c.v1 + c.dv;
    const D = (c.v1 + v2) * c.t;

    return {
      id: nextTaskId(TOPIC_2, 'AF-N2-1'),
      topicId: TOPIC_2,
      archetype: 'AF-N2-1',
      kind: 'num',
      prompt: `Iz dva grada udaljena [[${D} km]] istovremeno u susret kreću dva automobila i sretnu se posle [[${c.t}]] ${pluralSr(c.t, 'sat', 'sata', 'sati')}. Drugi automobil je za [[${c.dv} km/h]] brži od prvog. Kolika je brzina SPORIJEG automobila (u [[km/h]])?`,
      hint: `Označi brzinu sporijeg sa [[x]], a bržeg sa [[x + ${c.dv}]]. Zbir puteva koje pređu za [[${c.t}]] h jednak je [[${D} km]].`,
      answer: {
        numericValue: c.v1,
        display: `${c.v1}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Postavimo jednačinu: [[${c.t} · x + ${c.t} · (x + ${c.dv}) = ${D}]].`,
        `Podelimo sa [[${c.t}]]: [[2x + ${c.dv} = ${D / c.t}]] ⇒ [[2x = ${D / c.t - c.dv}]] ⇒ [[x = ${c.v1} km/h]].`
      ],
      visual: null,
      meta: { variant, v1: c.v1, v2, dv: c.dv, t: c.t, D }
    };
  }

  // variant === 'catchUpTime': sustizanje (biciklista krene t0 h ranije sa v1, motociklista sa v2)
  const CASES = [
    { v1: 15, v2: 45, t0: 2 }, // headstart=30, rel=30 -> T=1h? Make T>=2:
    { v1: 20, v2: 50, t0: 3 }, // headstart=60, rel=30 -> T=2h
    { v1: 15, v2: 35, t0: 4 }, // headstart=60, rel=20 -> T=3h
    { v1: 24, v2: 40, t0: 2 }, // headstart=48, rel=16 -> T=3h
    { v1: 18, v2: 30, t0: 2 }, // headstart=36, rel=12 -> T=3h
    { v1: 20, v2: 35, t0: 3 }, // headstart=60, rel=15 -> T=4h
    { v1: 16, v2: 28, t0: 3 }  // headstart=48, rel=12 -> T=4h
  ].filter((c) => (c.v1 * c.t0) % (c.v2 - c.v1) === 0 && (c.v1 * c.t0) / (c.v2 - c.v1) >= 2);

  const c = pick(CASES);
  const headstart = c.v1 * c.t0;
  const relSpeed = c.v2 - c.v1;
  const T = headstart / relSpeed;

  return {
    id: nextTaskId(TOPIC_2, 'AF-N2-1'),
    topicId: TOPIC_2,
    archetype: 'AF-N2-1',
    kind: 'num',
    prompt: `Biciklista krene iz mesta [[A]] brzinom [[${c.v1} km/h]]. Posle [[${c.t0}]] ${pluralSr(c.t0, 'sat', 'sata', 'sati')} istim putem za njim krene motociklista brzinom [[${c.v2} km/h]]. Za koliko sati od svog polaska će motociklista sustići biciklistu?`,
    hint: `Označi traženo vreme motocikliste sa [[t]]. Kada ga sustigne, prešli su isti put: [[${c.v2} · t = ${c.v1} · (t + ${c.t0})]].`,
    answer: {
      numericValue: T,
      display: `${T}`,
      unit: 'sati'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izjednačimo pređene puteve: [[${c.v2}t = ${c.v1}(t + ${c.t0})]] ⇒ [[${c.v2}t = ${c.v1}t + ${headstart}]].`,
      `Dobijamo [[${relSpeed}t = ${headstart}]], pa je [[t = ${headstart} : ${relSpeed} = ${T}]] ${pluralSr(T, 'sat', 'sata', 'sati')}.`
    ],
    visual: null,
    meta: { variant, ...c, headstart, T }
  };
}

/**
 * AF-N2-2 (num): Tekstualni zadatak o godinama (roditelj i dete).
 */
function genAFN2_2() {
  // Danas: otac = m * sin; za k godina: otac + k = n * (sin + k)
  // => m*x + k = n*x + n*k => (m - n)*x = (n - 1)*k
  const CASES = [
    { m: 4, n: 3, k: 6 },  // x=12, otac=48; za 6g: 18 i 54 (3x)
    { m: 4, n: 2, k: 12 }, // x=6, otac=24? Bolje m=3, n=2, k=12 -> x=12, otac=36!
    { m: 3, n: 2, k: 12 }, // x=12, otac=36; za 12g: 24 i 48 (2x)
    { m: 3, n: 2, k: 14 }, // x=14, otac=42; za 14g: 28 i 56 (2x)
    { m: 4, n: 3, k: 5 },  // x=10, otac=40; za 5g: 15 i 45 (3x)
    { m: 5, n: 3, k: 8 },  // x=8, otac=40; za 8g: 16 i 48 (3x)
    { m: 5, n: 2, k: 15 }, // x=5? 3x=15 -> x=5, otac=25 (malo mlad) -> skip!
    { m: 4, n: 2, k: 16 }  // 2x=16 -> x=8, otac=32; za 16g: 24 i 48 (2x)
  ].filter((c) => {
    if (((c.n - 1) * c.k) % (c.m - c.n) !== 0) return false;
    const son = ((c.n - 1) * c.k) / (c.m - c.n);
    const dad = c.m * son;
    return son >= 8 && dad >= 32 && dad <= 54;
  });

  const c = pick(CASES);
  const son = ((c.n - 1) * c.k) / (c.m - c.n);
  const dad = c.m * son;
  const askDad = pick([true, false]);
  const ans = askDad ? dad : son;

  return {
    id: nextTaskId(TOPIC_2, 'AF-N2-2'),
    topicId: TOPIC_2,
    archetype: 'AF-N2-2',
    kind: 'num',
    prompt: `Otac je danas [[${c.m}]] puta stariji od sina. Za [[${c.k}]] godina otac će biti [[${c.n}]] puta stariji od sina. Koliko godina danas ima ${askDad ? 'OTAC' : 'SIN'}?`,
    hint: `Označi sinove godine danas sa [[x]], pa otac ima [[${c.m}x]]. Za [[${c.k}]] godina obojica će biti stariji za [[${c.k}]]: [[${c.m}x + ${c.k} = ${c.n}(x + ${c.k})]].`,
    answer: {
      numericValue: ans,
      display: `${ans}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Neka sin danas ima [[x]] godina, a otac [[${c.m}x]]. Za [[${c.k}]] godina važi [[${c.m}x + ${c.k} = ${c.n}(x + ${c.k})]].`,
      `Rešimo jednačinu: [[${c.m}x + ${c.k} = ${c.n}x + ${c.n * c.k}]] ⇒ [[${c.m - c.n}x = ${(c.n - 1) * c.k}]] ⇒ [[x = ${son}]].`,
      askDad
        ? `Pazi šta pita zadatak — traže se godine OCA: [[${c.m} · ${son} = ${dad}]] godina.`
        : `Sin danas ima [[${son}]] godina (otac [[${dad}]]).`
    ],
    visual: null,
    meta: { ...c, son, dad, askDad, ans }
  };
}

/**
 * AF-N2-3 (num): Sistem dve linearne jednačine (ulaznice po dve cene ili test sa negativnim poenima).
 */
function genAFN2_3() {
  const variant = pick(['tickets', 'quizPoints']);

  if (variant === 'tickets') {
    const CASES = [
      { p1: 300, p2: 500, x: 12, y: 8 },
      { p1: 200, p2: 450, x: 14, y: 10 },
      { p1: 400, p2: 600, x: 15, y: 10 },
      { p1: 250, p2: 400, x: 10, y: 12 },
      { p1: 350, p2: 550, x: 9, y: 11 },
      { p1: 300, p2: 450, x: 16, y: 8 }
    ];
    const c = pick(CASES);
    const totalCount = c.x + c.y;
    const totalCost = c.p1 * c.x + c.p2 * c.y;
    const askAdult = pick([true, false]);
    const ans = askAdult ? c.y : c.x;

    return {
      id: nextTaskId(TOPIC_2, 'AF-N2-3'),
      topicId: TOPIC_2,
      archetype: 'AF-N2-3',
      kind: 'num',
      prompt: `Za pozorišnu predstavu kupljeno je ukupno [[${totalCount}]] ulaznica — dečije po [[${c.p1}]] dinara i ulaznice za odrasle po [[${c.p2}]] dinara. Ukupno je plaćeno [[${fmtInt(totalCost)}]] dinara. Koliko je kupljeno ${askAdult ? 'ulaznica za ODRASLE' : 'DEČIJIH ulaznica'}?`,
      hint: `Postavi sistem: [[x + y = ${totalCount}]] i [[${c.p1}x + ${c.p2}y = ${fmtInt(totalCost)}]], gde je [[x]] broj dečijih, a [[y]] broj ulaznica za odrasle.`,
      answer: {
        numericValue: ans,
        display: `${ans}`,
        unit: 'ulaznica'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Iz [[x = ${totalCount} − y]] uvrstimo u drugu jednačinu: [[${c.p1}(${totalCount} − y) + ${c.p2}y = ${fmtInt(totalCost)}]].`,
        `Dobijamo [[${c.p2 - c.p1}y = ${fmtInt(totalCost - c.p1 * totalCount)}]] ⇒ [[y = ${c.y}]] (za odrasle) i [[x = ${totalCount} − ${c.y} = ${c.x}]] (dečijih).`
      ],
      visual: null,
      meta: { variant, ...c, totalCount, totalCost, askAdult, ans }
    };
  }

  // variant === 'quizPoints': N pitanja, +a za tačan, -b za netačan, zbir S -> koliko tačnih?
  const CASES = [
    { N: 20, a: 5, b: 2, correct: 14 }, // 70 - 12 = 58
    { N: 20, a: 4, b: 1, correct: 16 }, // 64 - 4 = 60
    { N: 25, a: 4, b: 2, correct: 18 }, // 72 - 14 = 58
    { N: 30, a: 5, b: 3, correct: 21 }, // 105 - 27 = 78
    { N: 20, a: 3, b: 1, correct: 15 }, // 45 - 5 = 40
    { N: 25, a: 5, b: 2, correct: 19 }  // 95 - 12 = 83
  ];
  const c = pick(CASES);
  const wrong = c.N - c.correct;
  const score = c.a * c.correct - c.b * wrong;

  return {
    id: nextTaskId(TOPIC_2, 'AF-N2-3'),
    topicId: TOPIC_2,
    archetype: 'AF-N2-3',
    kind: 'num',
    prompt: `Na takmičenju iz matematike bilo je [[${c.N}]] zadataka. Za svaki tačan odgovor dobija se [[+${c.a}]] poena, a za svaki netačan oduzima [[${c.b}]] ${pluralSr(c.b, 'poen', 'poena', 'poena')}. Luka je rešavao sve zadatke i osvojio ukupno [[${score}]] poena. Koliko zadataka je tačno rešio?`,
    hint: `Ako je [[x]] broj tačnih, onda je [[${c.N} − x]] broj netačnih zadataka: [[${c.a}x − ${c.b}(${c.N} − x) = ${score}]].`,
    answer: {
      numericValue: c.correct,
      display: `${c.correct}`,
      unit: 'zadataka'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Postavimo jednačinu: [[${c.a}x − ${c.b}(${c.N} − x) = ${score}]].`,
      `Sredimo: [[${c.a + c.b}x − ${c.b * c.N} = ${score}]] ⇒ [[${c.a + c.b}x = ${score + c.b * c.N}]] ⇒ [[x = ${c.correct}]].`
    ],
    visual: null,
    meta: { variant, ...c, wrong, score }
  };
}

/**
 * AF-N2-4 (mc4): Prevođenje složenog tekstualnog zadatka u tačan sistem jednačina.
 */
function genAFN2_4() {
  const CASES = [
    {
      story: 'Obim pravougaonika sa stranicama [[x]] i [[y]] iznosi [[36 cm]]. Ako stranicu [[x]] smanjimo za [[3 cm]], a stranicu [[y]] povećamo za [[5 cm]], dobijamo kvadrat.',
      correct: '2(x + y) = 36;  x − 3 = y + 5',
      wrong1: 'x + y = 36;  x − 3 = y + 5',
      note1: 'Obim pravougaonika je [[2(x + y)]], a ne [[x + y]]!',
      wrong2: '2(x + y) = 36;  x + 3 = y − 5',
      note2: 'Proveri smer promene: [[x]] se SMANJUJE za [[3]], a [[y]] POVEĆAVA za [[5]]!',
      wrong3: 'x · y = 36;  x − 3 = y + 5',
      note3: '[[x · y]] je površina, a zadatak zadaje OBIM [[2(x + y) = 36]]!'
    },
    {
      story: 'Dve sveske i tri olovke koštaju zajedno [[440]] dinara, dok je jedna sveska za [[30]] dinara skuplja od jedne olovke. Ako je [[x]] cena sveske, a [[y]] cena olovke, koji sistem opisuje zadatak?',
      correct: '2x + 3y = 440;  x − y = 30',
      wrong1: '2x + 3y = 440;  y − x = 30',
      note1: 'Sveska ([[x]]) je SKUPLJA od olovke ([[y]]), pa je [[x = y + 30]], tj. [[x − y = 30]]!',
      wrong2: '3x + 2y = 440;  x − y = 30',
      note2: 'Pomešani su koeficijenti: kupuju se [[2]] sveske ([[2x]]) i [[3]] olovke ([[3y]])!',
      wrong3: '2x + 3y = 440;  x + y = 30',
      note3: '„Skuplja za 30” znači RAZLIKU [[x − y = 30]], a ne zbir [[x + y = 30]]!'
    },
    {
      story: 'Zbir dva broja [[x]] i [[y]] ([[x > y]]) je [[50]]. Kada veći broj podelimo sa [[2]], dobijamo broj koji je za [[4]] veći od manjeg broja.',
      correct: 'x + y = 50;  x / 2 = y + 4',
      wrong1: 'x + y = 50;  x / 2 = y − 4',
      note1: 'Polovina većeg broja ([[x / 2]]) je ZA [[4]] VEĆA od [[y]], dakle [[x / 2 = y + 4]]!',
      wrong2: 'x + y = 50;  2x = y + 4',
      note2: 'Veći broj se DELI sa [[2]] ([[x / 2]]), a ne množi sa [[2]]!',
      wrong3: 'x − y = 50;  x / 2 = y + 4',
      note3: 'Zadatak kaže ZBIR dva broja je [[50]] ([[x + y = 50]]), a ne razlika!'
    },
    {
      story: 'U dve kutije ima ukupno [[84]] klikera. Ako iz prve kutije ([[x]]) prebacimo [[10]] klikera u drugu kutiju ([[y]]), u obe kutije biće jednak broj klikera.',
      correct: 'x + y = 84;  x − 10 = y + 10',
      wrong1: 'x + y = 84;  x − 10 = y',
      note1: 'Česta zamka! Kada prebaciš [[10]] klikera iz prve u drugu kutiju, prva ima [[x − 10]], ali druga istovremeno dobija [[y + 10]]!',
      wrong2: 'x + y = 84;  x + 10 = y − 10',
      note2: 'Prebacujemo IZ prve U drugu kutiju, pa prva gubi [[10]] ([[x − 10]]), a druga dobija [[10]] ([[y + 10]])!',
      wrong3: 'x − y = 84;  x − 10 = y + 10',
      note3: 'Ukupno [[84]] klikera znači zbir [[x + y = 84]]!'
    }
  ];

  const c = pick(CASES);
  const candidates = [
    { label: `[[${c.wrong1}]]`, valueKey: 'w1', mistakeNote: c.note1 },
    { label: `[[${c.wrong2}]]`, valueKey: 'w2', mistakeNote: c.note2 },
    { label: `[[${c.wrong3}]]`, valueKey: 'w3', mistakeNote: c.note3 }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${c.correct}]]`, valueKey: 'ok' },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'AF-N2-4'),
    topicId: TOPIC_2,
    archetype: 'AF-N2-4',
    kind: 'mc4',
    prompt: `${c.story} Koji od ponuđenih sistema jednačina tačno predstavlja ovaj problem?`,
    hint: 'Prevedi svaku rečenicu zasebno na jednačinu i proveri koeficijente i smer znakova [[+]] i [[−]].',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${c.correct}]]`,
      unit: ''
    },
    steps: [
      'Prvi uslov daje prvu jednačinu sistema, a uslov poređenja/promene drugu jednačinu.',
      `Tačan sistem je [[${c.correct}]].`
    ],
    visual: null,
    meta: { correct: c.correct }
  };
}

/* ============================================================================
 * TEMA 3: Primena linearne funkcije i direktne/obrnute proporcionalnosti
 *         u realnim situacijama (tarife, troškovi, presek dva grafika)
 * ============================================================================ */

const TOPIC_3 = 'algebra-funkcije:advanced:3';

/**
 * AF-N3-1 (num, unit: 'km'): Poređenje dve tarife / dva paketa — izjednačavanje troškova.
 */
function genAFN3_1() {
  // Taksi A: start n1 + k1*x; Taksi B: start n2 + k2*x (n1 > n2, k1 < k2) -> x = (n1 - n2) / (k2 - k1)
  const CASES = [
    { n1: 300, k1: 80, n2: 180, k2: 100 }, // diffN=120, diffK=20 -> x=6 km
    { n1: 350, k1: 70, n2: 200, k2: 100 }, // diffN=150, diffK=30 -> x=5 km
    { n1: 400, k1: 60, n2: 220, k2: 90 },  // diffN=180, diffK=30 -> x=6 km
    { n1: 360, k1: 75, n2: 220, k2: 95 },  // diffN=140, diffK=20 -> x=7 km
    { n1: 500, k1: 60, n2: 260, k2: 90 },  // diffN=240, diffK=30 -> x=8 km
    { n1: 420, k1: 80, n2: 240, k2: 100 }  // diffN=180, diffK=20 -> x=9 km
  ];
  const c = pick(CASES);
  const xEq = (c.n1 - c.n2) / (c.k2 - c.k1);
  const samePrice = c.n1 + c.k1 * xEq;

  return {
    id: nextTaskId(TOPIC_3, 'AF-N3-1'),
    topicId: TOPIC_3,
    archetype: 'AF-N3-1',
    kind: 'num',
    prompt: `Prvo taksi udruženje naplaćuje start [[${c.n1}]] dinara i [[${c.k1}]] dinara po pređenom kilometru. Drugo udruženje naplaćuje start [[${c.n2}]] dinara i [[${c.k2}]] dinara po kilometru. Za koju dužinu vožnje (u kilometrima) će račun kod oba udruženja biti JEDNAK?`,
    hint: `Zapiši cene kao linearne funkcije [[y₁ = ${c.k1}x + ${c.n1}]] i [[y₂ = ${c.k2}x + ${c.n2}]], pa reši jednačinu [[y₁ = y₂]].`,
    answer: {
      numericValue: xEq,
      display: `${xEq}`,
      unit: 'km'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izjednačimo dve linearne funkcije troškova: [[${c.k1}x + ${c.n1} = ${c.k2}x + ${c.n2}]].`,
      `Prebacimo članove: [[${c.n1} − ${c.n2} = ${c.k2}x − ${c.k1}x]] ⇒ [[${c.n1 - c.n2} = ${c.k2 - c.k1}x]] ⇒ [[x = ${xEq} km]] (tada oba koštaju po [[${fmtInt(samePrice)}]] dinara).`
    ],
    visual: null,
    meta: { ...c, xEq, samePrice }
  };
}

/**
 * AF-N3-2 (mc4, visual: coordinate-plane sa DVE prave): Grafički presek dve linearne funkcije!
 */
function genAFN3_2() {
  // Biramo celobrojnu tačku preseka (x0, y0) u [-3, 3] sa x0 != y0 i x0 != 0, y0 != 0
  const CASES = [
    { k1: 1, n1: 1, k2: -1, n2: 3 },  // x0=1, y0=2
    { k1: 2, n1: -1, k2: -1, n2: 2 }, // x0=1, y0=1? Skip x0===y0!
    { k1: 1, n1: 2, k2: -2, n2: -1 }, // x0=-1, y0=1
    { k1: 2, n1: -1, k2: 1, n2: 1 },  // x0=2, y0=3
    { k1: -1, n1: 1, k2: 1, n2: -3 }, // x0=2, y0=-1
    { k1: 2, n1: 1, k2: -1, n2: -2 }, // x0=-1, y0=-1? Skip x0===y0!
    { k1: -2, n1: 2, k2: 1, n2: -4 }, // x0=2, y0=-2
    { k1: 1, n1: -2, k2: -1, n2: 4 }, // x0=3, y0=1
    { k1: -1, n1: -1, k2: 2, n2: 2 }  // x0=-1, y0=0? Skip y0===0!
  ].filter((c) => {
    const dk = c.k1 - c.k2;
    if (dk === 0 || (c.n2 - c.n1) % dk !== 0) return false;
    const x0 = (c.n2 - c.n1) / dk;
    const y0 = c.k1 * x0 + c.n1;
    return x0 !== 0 && y0 !== 0 && x0 !== y0 && Math.abs(x0) <= 3 && Math.abs(y0) <= 3;
  });

  const c = pick(CASES);
  const x0 = (c.n2 - c.n1) / (c.k1 - c.k2);
  const y0 = c.k1 * x0 + c.n1;
  const clip1 = clipIntLineToBox(c.k1, c.n1, -5, 5, -5, 5);
  const clip2 = clipIntLineToBox(c.k2, c.n2, -5, 5, -5, 5);

  const eq1 = fmtLinearEq(c.k1, c.n1);
  const eq2 = fmtLinearEq(c.k2, c.n2);
  const ansLabel = `[[(${fmtInt(x0)}, ${fmtInt(y0)})]]`;

  const candidates = [
    {
      label: `[[(${fmtInt(y0)}, ${fmtInt(x0)})]]`,
      valueKey: `pt:${y0}:${x0}`,
      mistakeNote: `Zamenio si redosled koordinata! Prva koordinata se čita na [[x]]-osi ([[${fmtInt(x0)}]]), a druga na [[y]]-osi ([[${fmtInt(y0)}]]).`
    },
    {
      label: `[[(${fmtInt(-x0)}, ${fmtInt(y0)})]]`,
      valueKey: `pt:${-x0}:${y0}`,
      mistakeNote: `Proveri znak [[x]]-koordinate tačke preseka na grafiku: ona je [[${fmtInt(x0)}]].`
    },
    {
      label: `[[(0, ${fmtInt(c.n1)})]]`,
      valueKey: `pt:0:${c.n1}`,
      mistakeNote: `[[(0, ${fmtInt(c.n1)})]] je presek prve prave sa [[y]]-osom, a zadatak traži presek OBE prave!`
    },
    {
      label: `[[(${fmtInt(x0)}, ${fmtInt(-y0)})]]`,
      valueKey: `pt:${x0}:${-y0}`,
      mistakeNote: `Proveri znak [[y]]-koordinate tačke preseka: tačka leži na [[y = ${fmtInt(y0)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: `pt:${x0}:${y0}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'AF-N3-2'),
    topicId: TOPIC_3,
    archetype: 'AF-N3-2',
    kind: 'mc4',
    prompt: `Na slici su nacrtani grafici linearnih funkcija [[${eq1}]] (crvena) i [[${eq2}]] (plava). Koje su koordinate njihove tačke preseka (rešenja sistema)?`,
    hint: 'Pronađi tačku u kojoj se crvena i plava prava seku, pa pročitaj prvo njenu [[x]]-koordinatu, a zatim [[y]]-koordinatu (ili proveri rešavanjem jednačine [[k₁x + n₁ = k₂x + n₂]]).',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Izjednačimo desne strane: [[${eq1.slice(4)} = ${eq2.slice(4)}]] ⇒ [[x = ${fmtInt(x0)}]].`,
      `Uvrstimo [[x = ${fmtInt(x0)}]] u prvu jednačinu: [[y = ${fmtInt(y0)}]]. Tačka preseka na slici je [[(${fmtInt(x0)}, ${fmtInt(y0)})]].`
    ],
    visual: {
      type: 'coordinate-plane',
      minX: -5,
      maxX: 5,
      minY: -5,
      maxY: 5,
      lines: [
        { ...clip1, color: '#C8432E', points: [{ x: 0, y: c.n1 }, { x: x0, y: y0 }] },
        { ...clip2, color: '#1F5B8C', points: [{ x: 0, y: c.n2 }, { x: x0, y: y0 }] }
      ],
      points: [{ x: x0, y: y0, label: 'M' }],
      solutionProjection: { x: x0, y: y0 }
    },
    meta: { ...c, x0, y0 }
  };
}

/**
 * AF-N3-3 (mc4): Prepoznavanje i primena direktne vs obrnute proporcionalnosti (y = kx vs y = k/x).
 */
function genAFN3_3() {
  const CASES = [
    {
      prompt: 'Veličine [[x]] i [[y]] su OBRNUTO proporcionalne. Ako za [[x = 6]] važi [[y = 10]], kolika je vrednost [[y]] kada je [[x = 15]]?',
      k: 60,
      x2: 15,
      ans: 4,
      wrongDirect: 25,
      noteDirect: 'To bi bio rezultat za DIREKTNU proporcionalnost! Kod obrnute proporcionalnosti proizvod [[x · y = 60]] je stalan.',
      wrongAdd: 19,
      noteAdd: 'Kod obrnute proporcionalnosti ne dodaje se razlika — koristi se [[x₁ · y₁ = x₂ · y₂]].',
      wrongHalf: 5,
      noteHalf: 'Izračunaj tačno: [[y = 60 : 15 = 4]].',
      steps: [
        'Za obrnuto proporcionalne veličine važi [[x · y = k]], pa je [[k = 6 · 10 = 60]].',
        'Za [[x = 15]] dobijamo [[y = 60 : 15 = 4]].'
      ]
    },
    {
      prompt: 'Veličine [[x]] i [[y]] su OBRNUTO proporcionalne. Ako za [[x = 8]] važi [[y = 9]], kolika je vrednost [[y]] kada je [[x = 12]]?',
      k: 72,
      x2: 12,
      ans: 6,
      wrongDirect: 13.5,
      wrongDirectLabel: '13,5',
      noteDirect: 'Pomešao si direktnu i obrnutu proporcionalnost! Kada [[x]] raste, obrnuto proporcionalno [[y]] OPADA.',
      wrongAdd: 13,
      noteAdd: 'Kod obrnute proporcionalnosti važi [[x₁ · y₁ = x₂ · y₂]], tj. [[72 = 12 · y]].',
      wrongHalf: 4,
      noteHalf: 'Proveri deljenje: [[y = 72 : 12 = 6]].',
      steps: [
        'Koeficijent obrnute proporcionalnosti je [[k = 8 · 9 = 72]].',
        'Za [[x = 12]] dobijamo [[y = 72 : 12 = 6]].'
      ]
    },
    {
      prompt: 'Cena iznajmljivanja sale zavisi linearno od broja sati: za [[2]] sata iznosi [[5 000]] dinara, a za [[5]] sati [[9 500]] dinara. Koliko košta iznajmljivanje na [[4]] sata?',
      ans: 8000,
      ansDisplay: '8 000',
      wrongDirect: 10000,
      wrongDirectLabel: '10 000',
      noteDirect: 'Cena ima i FIKSNI deo (start), pa nije direktno proporcionalna (nije dvostruko od cene za 2 sata)!',
      wrongAdd: 7500,
      wrongAddLabel: '7 500',
      noteAdd: 'Jedan sat košta [[(9 500 − 5 000) : 3 = 1 500]] dinara, pa za 4 sata dodajemo još [[2 · 1 500]] na [[5 000]].',
      wrongHalf: 7250,
      wrongHalfLabel: '7 250',
      noteHalf: '[[7 250]] je cena za [[3,5]] sata (prosek za 2 i 5 sati), a traži se cena za [[4]] sata: [[8 000]] dinara!',
      steps: [
        'Razlika za [[5 − 2 = 3]] sata je [[9 500 − 5 000 = 4 500]] dinara, pa svaki dodatni sat košta [[4 500 : 3 = 1 500]] dinara.',
        'Za [[4]] sata (2 sata više nego za 2 sata): [[5 000 + 2 · 1 500 = 8 000]] dinara.'
      ]
    },
    {
      prompt: 'Cena štampe knjige zavisi linearno od broja primeraka: za [[10]] primeraka je [[4 500]] dinara, a za [[20]] primeraka [[7 500]] dinara. Koliko košta štampa [[30]] primeraka?',
      ans: 10500,
      ansDisplay: '10 500',
      wrongDirect: 13500,
      wrongDirectLabel: '13 500',
      noteDirect: 'Postoji fiksni trošak pripreme ([[1 500]] dinara), pa cena za 30 primeraka NIJE [[3 · 4 500]]!',
      wrongAdd: 12000,
      wrongAddLabel: '12 000',
      noteAdd: 'Svakih dodatnih [[10]] primeraka povećava cenu za [[7 500 − 4 500 = 3 000]] dinara!',
      wrongHalf: 9000,
      wrongHalfLabel: '9 000',
      noteHalf: 'Na [[7 500]] dinara (za 20 primeraka) dodajemo [[3 000]] za još 10 primeraka: [[10 500]] dinara.',
      steps: [
        'Za dodatnih [[10]] primeraka cena poraste za [[7 500 − 4 500 = 3 000]] dinara ([[300]] dinara po primerku, fiksni trošak [[1 500]] dinara).',
        'Za [[30]] primeraka: [[7 500 + 3 000 = 10 500]] dinara.'
      ]
    }
  ];

  const c = pick(CASES);
  const ansStr = c.ansDisplay || fmtInt(c.ans);
  const d1 = c.wrongDirectLabel || fmtInt(c.wrongDirect);
  const d2 = c.wrongAddLabel || fmtInt(c.wrongAdd);
  const d3 = c.wrongHalfLabel || fmtInt(c.wrongHalf);

  const candidates = [
    { label: `[[${d1}]]`, valueKey: 'd1', mistakeNote: c.noteDirect },
    { label: `[[${d2}]]`, valueKey: 'd2', mistakeNote: c.noteAdd },
    { label: `[[${d3}]]`, valueKey: 'd3', mistakeNote: c.noteHalf }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: 'ans' },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'AF-N3-3'),
    topicId: TOPIC_3,
    archetype: 'AF-N3-3',
    kind: 'mc4',
    prompt: c.prompt,
    hint: c.k
      ? 'Za obrnutu proporcionalnost proizvod [[x · y]] ostaje uvek isti!'
      : 'Odredi promenu cene po jednoj jedinici (nagib [[k]]), pa dodaj na poznatu vrednost.',
    options,
    correctOptionId,
    answer: {
      numericValue: c.ans,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: c.steps,
    visual: null,
    meta: { ans: c.ans, k: c.k || null, x2: c.x2 || null }
  };
}

/* ============================================================================
 * TEMA 4: Određivanje nepoznatih parametara u linearnoj funkciji i sistemima
 *         (paralelne prave, prolazak kroz tačke, uslov bez rešenja)
 * ============================================================================ */

const TOPIC_4 = 'algebra-funkcije:advanced:4';

/**
 * AF-N4-1 (num): Određivanje parametra m iz uslova paralelnosti ili prolaska kroz tačku.
 */
function genAFN4_1() {
  const variant = pick(['parallelParam', 'pointParam']);

  if (variant === 'parallelParam') {
    // y = (a*m + b)x + n1 paralelna sa y = k*x + n2  =>  a*m + b = k
    const a = pick([2, 3, 4]);
    const m = pick([-3, -2, -1, 2, 3, 4, 5]);
    const b = pick([-5, -3, -1, 1, 3, 5]);
    const k = a * m + b;
    const n1 = pick([-4, -2, 3, 5]);
    const n2 = pick([-5, 1, 4, 7]);
    const bStr = b > 0 ? `+ ${b}` : `− ${Math.abs(b)}`;
    const coeffExpr = `${a}m ${bStr}`;

    return {
      id: nextTaskId(TOPIC_4, 'AF-N4-1'),
      topicId: TOPIC_4,
      archetype: 'AF-N4-1',
      kind: 'num',
      prompt: `Odredi vrednost parametra [[m]] tako da grafik linearne funkcije [[y = (${coeffExpr})x${fmtSignedTerm(n1, '')}]] bude paralelan pravoj [[${fmtLinearEq(k, n2)}]].`,
      hint: 'Dve prave [[y = k₁x + n₁]] i [[y = k₂x + n₂]] su paralelne ako i samo ako imaju JEDNAKE koeficijente pravca: [[k₁ = k₂]].',
      answer: {
        numericValue: m,
        display: `${fmtInt(m)}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Iz uslova paralelnosti [[k₁ = k₂]] dobijamo jednačinu [[${coeffExpr} = ${fmtInt(k)}]].`,
        `Rešimo po [[m]]: [[${a}m = ${fmtInt(k - b)}]] ⇒ [[m = ${fmtInt(m)}]].`
      ],
      visual: null,
      meta: { variant, a, b, k, m }
    };
  }

  // variant === 'pointParam': y = m·x + n prolazi kroz tačku A(x0, y0)
  const x0 = pick([-4, -3, -2, 2, 3, 4, 5]);
  const m = pick([-4, -3, -2, 2, 3, 4]);
  const n = pick([-7, -5, -3, -1, 2, 4, 6]);
  const y0 = m * x0 + n;

  return {
    id: nextTaskId(TOPIC_4, 'AF-N4-1'),
    topicId: TOPIC_4,
    archetype: 'AF-N4-1',
    kind: 'num',
    prompt: `Odredi vrednost parametra [[m]] tako da grafik funkcije [[y = mx${fmtSignedTerm(n, '')}]] prolazi kroz tačku [[A(${fmtInt(x0)}, ${fmtInt(y0)})]].`,
    hint: `Ako tačka [[A(${fmtInt(x0)}, ${fmtInt(y0)})]] pripada grafiku, njene koordinate zadovoljavaju jednačinu: zameni [[x = ${fmtInt(x0)}]] i [[y = ${fmtInt(y0)}]].`,
    answer: {
      numericValue: m,
      display: `${fmtInt(m)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Uvrstimo koordinate tačke [[A]]: [[${fmtInt(y0)} = m · ${x0 < 0 ? `(${fmtInt(x0)})` : x0}${fmtSignedTerm(n, '')}]].`,
      `Sredimo jednačinu: [[${fmtInt(x0)}m = ${fmtInt(y0 - n)}]] ⇒ [[m = ${fmtInt(m)}]].`
    ],
    visual: null,
    meta: { variant, x0, y0, n, m }
  };
}

/**
 * AF-N4-2 (mc4): Jednačina prave paralelne datoj pravoj koja prolazi kroz zadatu tačku A(x0, y0).
 */
function genAFN4_2() {
  const k = pick([-3, -2, -1, 2, 3]);
  const x0 = pick([-3, -2, -1, 1, 2, 3]);
  const n = pick([-5, -4, -2, 1, 3, 4, 5]);
  const y0 = k * x0 + n;
  let nGiven = pick([-6, -3, 2, 5, 7]);
  if (nGiven === n) nGiven += 2;

  const ansEq = fmtLinearEq(k, n);
  const wrongKeepN = fmtLinearEq(k, nGiven);
  const wrongOppN = fmtLinearEq(k, -n);
  const wrongOppK = fmtLinearEq(-k, y0 + k * x0);
  const wrongShift = fmtLinearEq(k, n + 2);

  const candidates = [
    {
      label: `[[${wrongKeepN}]]`,
      valueKey: `eq:${k}:${nGiven}`,
      mistakeNote: `Paralelna prava ima isti koeficijent pravca [[k = ${fmtInt(k)}]], ali se [[n]] određuje iz tačke [[A(${fmtInt(x0)}, ${fmtInt(y0)})]]!`
    },
    {
      label: `[[${wrongOppN}]]`,
      valueKey: `eq:${k}:${-n}`,
      mistakeNote: `Proveri znak za [[n]]: iz [[${fmtInt(y0)} = ${fmtInt(k)} · ${x0 < 0 ? `(${fmtInt(x0)})` : x0} + n]] sledi [[n = ${fmtInt(n)}]].`
    },
    {
      label: `[[${wrongOppK}]]`,
      valueKey: `eq:${-k}:${y0 + k * x0}`,
      mistakeNote: `Paralelne prave imaju ISTI nagib [[k = ${fmtInt(k)}]], a ne suprotan [[${fmtInt(-k)}]]!`
    },
    {
      label: `[[${wrongShift}]]`,
      valueKey: `eq:${k}:${n + 2}`,
      mistakeNote: `Uvrsti tačku [[A(${fmtInt(x0)}, ${fmtInt(y0)})]] za proveru: tačan izraz je [[${ansEq}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansEq}]]`, valueKey: `eq:${k}:${n}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'AF-N4-2'),
    topicId: TOPIC_4,
    archetype: 'AF-N4-2',
    kind: 'mc4',
    prompt: `Odredi jednačinu linearne funkcije čiji je grafik paralelan pravoj [[${fmtLinearEq(k, nGiven)}]] i prolazi kroz tačku [[A(${fmtInt(x0)}, ${fmtInt(y0)})]].`,
    hint: `Zbog paralelnosti je [[k = ${fmtInt(k)}]], pa tražena funkcija ima oblik [[${fmtLinearEq(k, 0)} + n]]. Uvrsti tačku [[A]] da nađeš [[n]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansEq}]]`,
      unit: ''
    },
    steps: [
      `Pošto je tražena prava paralelna datoj, važi [[k = ${fmtInt(k)}]].`,
      `Uvrstimo [[A(${fmtInt(x0)}, ${fmtInt(y0)})]]: [[${fmtInt(y0)} = ${fmtInt(k)} · ${x0 < 0 ? `(${fmtInt(x0)})` : x0} + n]] ⇒ [[n = ${fmtInt(n)}]], pa je jednačina [[${ansEq}]].`
    ],
    visual: null,
    meta: { k, n, nGiven, x0, y0 }
  };
}

/**
 * AF-N4-3 (mc4): Za koju vrednost parametra a sistem linearnih jednačina NEMA rešenja (paralelne prave).
 */
function genAFN4_3() {
  // Sistem: a·x + b1·y = c1  i  a2·x + b2·y = c2, gde je b2 = mult * b1, c2 != mult * c1 -> nema rešenja za a = a2 / mult
  const CASES = [
    { aAns: 3, b1: 2, c1: 5, mult: 2, c2: 7 },   // ax + 2y = 5; 6x + 4y = 7 -> a = 3
    { aAns: 4, b1: 3, c1: 5, mult: 2, c2: 9 },   // ax + 3y = 5; 8x + 6y = 9 -> a = 4
    { aAns: 2, b1: 3, c1: 4, mult: 3, c2: 10 },  // ax + 3y = 4; 6x + 9y = 10 -> a = 2
    { aAns: 5, b1: -2, c1: 3, mult: 2, c2: 5 },  // ax − 2y = 3; 10x − 4y = 5 -> a = 5
    { aAns: -3, b1: 2, c1: 4, mult: 2, c2: 7 },  // ax + 2y = 4; −6x + 4y = 7 -> a = −3
    { aAns: 4, b1: -1, c1: 2, mult: 3, c2: 5 }   // ax − y = 2; 12x − 3y = 5 -> a = 4
  ];
  const c = pick(CASES);
  const a2 = c.aAns * c.mult;
  const b2 = c.b1 * c.mult;
  const eq1 = `ax${fmtSignedTerm(c.b1, 'y')} = ${c.c1}`;
  const eq2 = `${fmtSignedTerm(a2, 'x', true)}${fmtSignedTerm(b2, 'y')} = ${c.c2}`;

  const candidates = [
    {
      label: `[[${fmtInt(-c.aAns)}]]`,
      valueKey: `a:${-c.aAns}`,
      mistakeNote: `Proveri znak koeficijenta: odnos [[a / ${fmtInt(a2)}]] mora biti jednak [[${fmtInt(c.b1)} / ${fmtInt(b2)} = 1/${c.mult}]], pa je [[a = ${fmtInt(c.aAns)}]]!`
    },
    {
      label: `[[${fmtInt(a2)}]]`,
      valueKey: `a:${a2}`,
      mistakeNote: `Druga jednačina ima koeficijent uz [[y]] uvećan [[${c.mult}]] puta, pa se i [[${fmtInt(a2)}]] mora podeliti sa [[${c.mult}]]: [[a = ${fmtInt(c.aAns)}]]!`
    },
    {
      label: `[[0]]`,
      valueKey: 'a:0',
      mistakeNote: 'Za [[a = 0]] prva jednačina direktno daje [[y]], pa sistem IMA jedinstveno rešenje!'
    },
    {
      label: `[[${fmtInt(c.aAns + 2)}]]`,
      valueKey: `a:${c.aAns + 2}`,
      mistakeNote: `Sistem nema rešenja kada su koeficijenti uz [[x]] i [[y]] proporcionalni ([[a / ${fmtInt(a2)} = ${fmtInt(c.b1)} / ${fmtInt(b2)}]]), tj. [[a = ${fmtInt(c.aAns)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(c.aAns)}]]`, valueKey: `a:${c.aAns}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'AF-N4-3'),
    topicId: TOPIC_4,
    archetype: 'AF-N4-3',
    kind: 'mc4',
    prompt: `Za koju vrednost parametra [[a]] sistem linearnih jednačina [[${eq1}]] i [[${eq2}]] NEMA rešenja?`,
    hint: 'Sistem dve linearne jednačine nema rešenja kada su prave paralelne i različite: [[a₁ / a₂ = b₁ / b₂ ≠ c₁ / c₂]].',
    options,
    correctOptionId,
    answer: {
      numericValue: c.aAns,
      display: `${fmtInt(c.aAns)}`,
      unit: ''
    },
    steps: [
      `Iz uslova paralelnosti [[a / ${fmtInt(a2)} = ${fmtInt(c.b1)} / ${fmtInt(b2)}]] dobijamo [[a / ${fmtInt(a2)} = 1/${c.mult}]], pa je [[a = ${fmtInt(c.aAns)}]].`,
      `Provera slobodnih članova: [[${c.c1} / ${c.c2} ≠ 1/${c.mult}]], pa su prave paralelne bez zajedničkih tačaka — sistem nema rešenja.`
    ],
    visual: null,
    meta: { ...c, a2, b2 }
  };
}

/**
 * AF-N4-4 (num): Obrnuti zadatak sa površinom trougla između grafika y = kx + n i osa,
 * ili parametar m za zadatu nulu linearne funkcije.
 */
function genAFN4_4() {
  const variant = pick(['areaParam', 'zeroParam']);

  if (variant === 'areaParam') {
    // y = k*x + n (n > 0) -> x-presek = -n/k -> P = n² / (2|k|)
    const CASES = [
      { k: 2, n: 4 },  // P = 16/4 = 4
      { k: -2, n: 6 }, // P = 36/4 = 9
      { k: 2, n: 8 },  // P = 64/4 = 16
      { k: -1, n: 6 }, // P = 36/2 = 18
      { k: 1, n: 8 },  // P = 64/2 = 32
      { k: -3, n: 6 }, // P = 36/6 = 6
      { k: 3, n: 12 }  // P = 144/6 = 24
    ];
    const c = pick(CASES);
    const absK = Math.abs(c.k);
    const P = (c.n * c.n) / (2 * absK);
    const xIntAbs = c.n / absK;

    return {
      id: nextTaskId(TOPIC_4, 'AF-N4-4'),
      topicId: TOPIC_4,
      archetype: 'AF-N4-4',
      kind: 'num',
      prompt: `Grafik linearne funkcije [[y = ${fmtSignedTerm(c.k, 'x', true)} + n]] (gde je [[n > 0]]) obrazuje sa koordinatnim osama pravougli trougao površine [[${P}]]. Odredi vrednost pozitivnog parametra [[n]].`,
      hint: `Katete trougla su odsečci na osama: [[n]] (na [[y]]-osi) i [[n / ${absK}]] (na [[x]]-osi). Uvrsti u [[P = (a · b) / 2 = ${P}]].`,
      answer: {
        numericValue: c.n,
        display: `${c.n}`,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Presek sa [[y]]-osom je [[(0, n)]], a presek sa [[x]]-osom ima apsolutnu vrednost [[n / ${absK}]].`,
        `Iz površine trougla: [[(n · (n / ${absK})) / 2 = ${P}]] ⇒ [[n² = ${2 * absK * P}]] ⇒ [[n = ${c.n}]] (tada su katete [[${c.n}]] i [[${xIntAbs}]]).`
      ],
      visual: null,
      meta: { variant, k: c.k, n: c.n, P }
    };
  }

  // variant === 'zeroParam': x0 je nula funkcije y = a*x + (2m - b) -> a*x0 + 2m - b = 0
  const a = pick([2, 3, -2, -3]);
  const x0 = pick([-4, -2, 2, 4]);
  const m = pick([-3, -2, 1, 2, 3, 4, 5]);
  const b = a * x0 + 2 * m; // garantuje a*x0 + 2m - b = 0!
  const constExpr = b >= 0 ? `2m − ${b}` : `2m + ${Math.abs(b)}`;

  return {
    id: nextTaskId(TOPIC_4, 'AF-N4-4'),
    topicId: TOPIC_4,
    archetype: 'AF-N4-4',
    kind: 'num',
    prompt: `Odredi vrednost parametra [[m]] tako da broj [[x = ${fmtInt(x0)}]] bude nula linearne funkcije [[y = ${fmtSignedTerm(a, 'x', true)} + (${constExpr})]].`,
    hint: `Nula funkcije je vrednost [[x]] za koju je [[y = 0]]. Uvrsti [[x = ${fmtInt(x0)}]] i [[y = 0]] i reši po [[m]].`,
    answer: {
      numericValue: m,
      display: `${fmtInt(m)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Uvrstimo [[y = 0]] i [[x = ${fmtInt(x0)}]]: [[${fmtInt(a)} · ${x0 < 0 ? `(${fmtInt(x0)})` : x0} + ${constExpr} = 0]].`,
      `Sredimo: [[${fmtInt(a * x0 - b)} + 2m = 0]] ⇒ [[2m = ${fmtInt(2 * m)}]] ⇒ [[m = ${fmtInt(m)}]].`
    ],
    visual: null,
    meta: { variant, a, x0, b, m }
  };
}

/* ============================================================================
 * TEMA 5: Složene nejednačine i sistemi uslova povezani sa celobrojnim rešenjima
 * ============================================================================ */

const TOPIC_5 = 'algebra-funkcije:advanced:5';

/**
 * AF-N5-1 (num): Najveće ili najmanje celobrojno rešenje složene nejednačine sa razlomcima i obrtanjem znaka.
 */
function genAFN5_1() {
  const CASES = [
    // (x − 1)/2 − (2x + 1)/3 > −2  (*6): 3x−3 − 4x−2 > −12 => −x − 5 > −12 => −x > −7 => x < 7 -> max int = 6
    {
      expr: '(x − 1)/2 − (2x + 1)/3 > −2',
      mul: 6,
      expanded: '3(x − 1) − 2(2x + 1) > −12',
      simplified: '−x > −7 ⇒ x < 7',
      askType: 'NAJVEĆE',
      ans: 6
    },
    // (2x + 1)/3 − (3x − 1)/4 ≥ 1  (*12): 8x+4 − 9x+3 ≥ 12 => −x + 7 ≥ 12 => −x ≥ 5 => x ≤ −5 -> max int = −5
    {
      expr: '(2x + 1)/3 − (3x − 1)/4 ≥ 1',
      mul: 12,
      expanded: '4(2x + 1) − 3(3x − 1) ≥ 12',
      simplified: '−x ≥ 5 ⇒ x ≤ −5',
      askType: 'NAJVEĆE',
      ans: -5
    },
    // (x + 2)/2 − (3x − 2)/4 < 3  (*4): 2x+4 − 3x+2 < 12 => −x + 6 < 12 => −x < 6 => x > −6 -> min int = −5
    {
      expr: '(x + 2)/2 − (3x − 2)/4 < 3',
      mul: 4,
      expanded: '2(x + 2) − (3x − 2) < 12',
      simplified: '−x < 6 ⇒ x > −6',
      askType: 'NAJMANJE',
      ans: -5
    },
    // (3x − 1)/2 − (5x + 1)/3 ≤ −1  (*6): 9x−3 − 10x−2 ≤ −6 => −x − 5 ≤ −6 => −x ≤ −1 => x ≥ 1 -> min int = 1
    {
      expr: '(3x − 1)/2 − (5x + 1)/3 ≤ −1',
      mul: 6,
      expanded: '3(3x − 1) − 2(5x + 1) ≤ −6',
      simplified: '−x ≤ −1 ⇒ x ≥ 1',
      askType: 'NAJMANJE',
      ans: 1
    },
    // (x + 3)/3 − (x + 1)/2 > −1  (*6): 2x+6 − 3x−3 > −6 => −x + 3 > −6 => −x > −9 => x < 9 -> max int = 8
    {
      expr: '(x + 3)/3 − (x + 1)/2 > −1',
      mul: 6,
      expanded: '2(x + 3) − 3(x + 1) > −6',
      simplified: '−x > −9 ⇒ x < 9',
      askType: 'NAJVEĆE',
      ans: 8
    },
    // (2x − 3)/4 − (x + 1)/2 ≤ −1? Wait: (2x-3)/4 - (2x+2)/4 = -5/4 <= -1 (tautology!). Avoid!
    // (x − 2)/3 − (2x − 1)/4 < 0  (*12): 4x−8 − 6x+3 < 0 => −2x < 5 => x > −2,5 -> min int = −2
    {
      expr: '(x − 2)/3 − (2x − 1)/4 < 0',
      mul: 12,
      expanded: '4(x − 2) − 3(2x − 1) < 0',
      simplified: '−2x < 5 ⇒ x > −2,5',
      askType: 'NAJMANJE',
      ans: -2
    }
  ];

  const c = pick(CASES);

  return {
    id: nextTaskId(TOPIC_5, 'AF-N5-1'),
    topicId: TOPIC_5,
    archetype: 'AF-N5-1',
    kind: 'num',
    prompt: `Odredi ${c.askType} celobrojno rešenje nejednačine [[${c.expr}]].`,
    hint: `Pomnoži celu nejednačinu sa [[${c.mul}]] da se oslobodiš razlomaka, pazi na minus ispred drugog razlomka i obrni znak nejednakosti pri deljenju negativnim brojem!`,
    answer: {
      numericValue: c.ans,
      display: `${fmtInt(c.ans)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Pomnožimo celu nejednačinu sa [[${c.mul}]]: [[${c.expanded}]].`,
      `Sredimo i podelimo negativnim brojem (okrećemo smer nejednakosti): [[${c.simplified}]].`,
      `${c.askType === 'NAJVEĆE' ? 'Najveće' : 'Najmanje'} celobrojno rešenje je [[${fmtInt(c.ans)}]].`
    ],
    visual: null,
    meta: { ...c }
  };
}

/**
 * AF-N5-2 (num): Dvostruka nejednačina A < ax + b ≤ B — broj ili zbir celobrojnih rešenja.
 */
function genAFN5_2() {
  const CASES = [
    { A: -5, a: 2, b: -1, B: 7, leftStrict: true, rightStrict: false },   // -4 < 2x <= 8 => -2 < x <= 4 -> {-1,0,1,2,3,4}
    { A: -4, a: 2, b: 2, B: 10, leftStrict: false, rightStrict: true },   // -6 <= 2x < 8 => -3 <= x < 4 -> {-3,-2,-1,0,1,2,3}
    { A: -7, a: 3, b: 2, B: 11, leftStrict: true, rightStrict: false },   // -9 < 3x <= 9 => -3 < x <= 3 -> {-2,-1,0,1,2,3}
    { A: -5, a: 3, b: 1, B: 13, leftStrict: false, rightStrict: true },   // -6 <= 3x < 12 => -2 <= x < 4 -> {-2,-1,0,1,2,3}
    { A: -3, a: 2, b: 3, B: 11, leftStrict: true, rightStrict: true },    // -6 < 2x < 8 => -3 < x < 4 -> {-2,-1,0,1,2,3}
    { A: -1, a: 2, b: -3, B: 9, leftStrict: false, rightStrict: false }   // 2 <= 2x <= 12 => 1 <= x <= 6 -> {1,2,3,4,5,6}
  ];
  const c = pick(CASES);
  const ints = [];
  for (let x = -20; x <= 20; x += 1) {
    const val = c.a * x + c.b;
    const okL = c.leftStrict ? val > c.A : val >= c.A;
    const okR = c.rightStrict ? val < c.B : val <= c.B;
    if (okL && okR) ints.push(x);
  }
  const askSum = pick([true, false]);
  const sum = ints.reduce((acc, v) => acc + v, 0);
  const ans = askSum ? sum : ints.length;

  const opL = c.leftStrict ? '<' : '≤';
  const opR = c.rightStrict ? '<' : '≤';
  const midExpr = `${c.a}x${fmtSignedTerm(c.b, '')}`;
  const ineqStr = `${fmtInt(c.A)} ${opL} ${midExpr} ${opR} ${fmtInt(c.B)}`;
  const lo = (c.A - c.b) / c.a;
  const hi = (c.B - c.b) / c.a;

  return {
    id: nextTaskId(TOPIC_5, 'AF-N5-2'),
    topicId: TOPIC_5,
    archetype: 'AF-N5-2',
    kind: 'num',
    prompt: askSum
      ? `Izračunaj ZBIR svih celobrojnih rešenja dvostruke nejednačine [[${ineqStr}]].`
      : `Koliko ukupno celobrojnih rešenja ima dvostruka nejednačina [[${ineqStr}]]?`,
    hint: `Prvo oduzmi [[${fmtInt(c.b)}]] od sve tri strane, pa podeli sa [[${c.a}]] da izoluješ [[x]], i pažljivo proveri stroge ([[<]]) i nestroge ([[≤]]) granice!`,
    answer: {
      numericValue: ans,
      display: `${fmtInt(ans)}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izolujemo [[x]]: [[${fmtInt(c.A - c.b)} ${opL} ${c.a}x ${opR} ${fmtInt(c.B - c.b)}]] ⇒ [[${fmtInt(lo)} ${opL} x ${opR} ${fmtInt(hi)}]].`,
      `Celobrojna rešenja su [[{${ints.map(fmtInt).join(', ')}}]] — ukupno [[${ints.length}]] brojeva, a njihov zbir je [[${fmtInt(sum)}]].`
    ],
    visual: null,
    meta: { ...c, ints, sum, askSum, ans }
  };
}

/**
 * AF-N5-3 (mc4): Sistem dve linearne nejednačine — skup svih celobrojnih rešenja (presek intervala).
 */
function genAFN5_3() {
  const CASES = [
    // 2x + 3 > 1 (x > -1)  i  3x - 2 <= 10 (x <= 4)  => {0, 1, 2, 3, 4}
    { eq1: '2x + 3 > 1', eq2: '3x − 2 ≤ 10', lo: -1, hi: 4, loStrict: true, hiStrict: false },
    // 3x - 4 >= -7 (x >= -1)  i  2x + 1 < 7 (x < 3)  => {-1, 0, 1, 2}
    { eq1: '3x − 4 ≥ −7', eq2: '2x + 1 < 7', lo: -1, hi: 3, loStrict: false, hiStrict: true },
    // 5 - x <= 7 (x >= -2)  i  2x - 3 < 3 (x < 3)  => {-2, -1, 0, 1, 2}
    { eq1: '5 − x ≤ 7', eq2: '2x − 3 < 3', lo: -2, hi: 3, loStrict: false, hiStrict: true },
    // 2x - 1 > 1 (x > 1)  i  10 - 2x >= 0 (x <= 5)  => {2, 3, 4, 5}
    { eq1: '2x − 1 > 1', eq2: '10 − 2x ≥ 0', lo: 1, hi: 5, loStrict: true, hiStrict: false },
    // 4x + 5 > -3 (x > -2)  i  3x - 1 < 8 (x < 3)  => {-1, 0, 1, 2}
    { eq1: '4x + 5 > −3', eq2: '3x − 1 < 8', lo: -2, hi: 3, loStrict: true, hiStrict: true }
  ];

  const c = pick(CASES);
  const rangeArr = (a, b) => {
    const out = [];
    for (let v = a; v <= b; v += 1) out.push(v);
    return out;
  };
  const fmtSet = (arr) => `{${arr.map(fmtInt).join(', ')}}`;

  const realLo = c.loStrict ? c.lo + 1 : c.lo;
  const realHi = c.hiStrict ? c.hi - 1 : c.hi;
  const ansArr = rangeArr(realLo, realHi);
  const ansStr = fmtSet(ansArr);

  // Distraktori: pomešana strogost leve/desne granice
  const wrongLeft = rangeArr(c.loStrict ? c.lo : c.lo + 1, realHi);
  const wrongRight = rangeArr(realLo, c.hiStrict ? c.hi : c.hi - 1);
  const wrongBoth = rangeArr(c.loStrict ? c.lo : c.lo + 1, c.hiStrict ? c.hi : c.hi - 1);

  const candidates = [
    {
      label: `[[${fmtSet(wrongLeft)}]]`,
      valueKey: `s:${wrongLeft.join(',')}`,
      mistakeNote: `Proveri levu granicu [[x ${c.loStrict ? '>' : '≥'} ${fmtInt(c.lo)}]]: broj [[${fmtInt(c.lo)}]] ${c.loStrict ? 'NIJE uključen' : 'JESTE uključen'}!`
    },
    {
      label: `[[${fmtSet(wrongRight)}]]`,
      valueKey: `s:${wrongRight.join(',')}`,
      mistakeNote: `Proveri desnu granicu [[x ${c.hiStrict ? '<' : '≤'} ${fmtInt(c.hi)}]]: broj [[${fmtInt(c.hi)}]] ${c.hiStrict ? 'NIJE uključen' : 'JESTE uključen'}!`
    },
    {
      label: `[[${fmtSet(wrongBoth)}]]`,
      valueKey: `s:${wrongBoth.join(',')}`,
      mistakeNote: `Pazi na stroge ([[<, >]]) i nestroge ([[≤, ≥]]) znakove na obe granice — tačan skup je [[${ansStr}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: `s:${ansArr.join(',')}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'AF-N5-3'),
    topicId: TOPIC_5,
    archetype: 'AF-N5-3',
    kind: 'mc4',
    prompt: `Odredi skup svih celobrojnih rešenja koja istovremeno zadovoljavaju obe nejednačine: [[${c.eq1}]] i [[${c.eq2}]].`,
    hint: 'Reši svaku nejednačinu zasebno, a zatim uzmi PRESEK oba skupa (sve cele brojeve koji zadovoljavaju oba uslova).',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: [
      `Iz prve nejednačine sledi [[x ${c.loStrict ? '>' : '≥'} ${fmtInt(c.lo)}]], a iz druge [[x ${c.hiStrict ? '<' : '≤'} ${fmtInt(c.hi)}]].`,
      `Presek daje celobrojni skup [[${ansStr}]].`
    ],
    visual: null,
    meta: { ...c, ansArr }
  };
}

/* ============================================================================
 * IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA (MA.3.2)
 * ============================================================================ */

export const ALGEBRA_ADVANCED_GENERATORS = {
  [TOPIC_1]: [
    { id: 'AF-N1-1', archetype: 'AF-N1-1', kind: 'num', generate: genAFN1_1 },
    { id: 'AF-N1-2', archetype: 'AF-N1-2', kind: 'mc4', generate: genAFN1_2 },
    { id: 'AF-N1-3', archetype: 'AF-N1-3', kind: 'mc4', generate: genAFN1_3 },
    { id: 'AF-N1-4', archetype: 'AF-N1-4', kind: 'num', generate: genAFN1_4 }
  ],
  [TOPIC_2]: [
    { id: 'AF-N2-1', archetype: 'AF-N2-1', kind: 'num', generate: genAFN2_1 },
    { id: 'AF-N2-2', archetype: 'AF-N2-2', kind: 'num', generate: genAFN2_2 },
    { id: 'AF-N2-3', archetype: 'AF-N2-3', kind: 'num', generate: genAFN2_3 },
    { id: 'AF-N2-4', archetype: 'AF-N2-4', kind: 'mc4', generate: genAFN2_4 }
  ],
  [TOPIC_3]: [
    { id: 'AF-N3-1', archetype: 'AF-N3-1', kind: 'num', generate: genAFN3_1 },
    { id: 'AF-N3-2', archetype: 'AF-N3-2', kind: 'mc4', generate: genAFN3_2 },
    { id: 'AF-N3-3', archetype: 'AF-N3-3', kind: 'mc4', generate: genAFN3_3 }
  ],
  [TOPIC_4]: [
    { id: 'AF-N4-1', archetype: 'AF-N4-1', kind: 'num', generate: genAFN4_1 },
    { id: 'AF-N4-2', archetype: 'AF-N4-2', kind: 'mc4', generate: genAFN4_2 },
    { id: 'AF-N4-3', archetype: 'AF-N4-3', kind: 'mc4', generate: genAFN4_3 },
    { id: 'AF-N4-4', archetype: 'AF-N4-4', kind: 'num', generate: genAFN4_4 }
  ],
  [TOPIC_5]: [
    { id: 'AF-N5-1', archetype: 'AF-N5-1', kind: 'num', generate: genAFN5_1 },
    { id: 'AF-N5-2', archetype: 'AF-N5-2', kind: 'num', generate: genAFN5_2 },
    { id: 'AF-N5-3', archetype: 'AF-N5-3', kind: 'mc4', generate: genAFN5_3 }
  ]
};

export const ALL_ALGEBRA_ADVANCED_GENERATORS = Object.values(ALGEBRA_ADVANCED_GENERATORS).flat();

let registered = false;

export function registerAlgebraAdvancedTasks() {
  if (registered) return;
  for (const [topicId, generators] of Object.entries(ALGEBRA_ADVANCED_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
  registered = true;
}
