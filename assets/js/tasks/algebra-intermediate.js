/**
 * Faza 2 — Matematički generatori za oblast:
 * Algebra i funkcije — Srednji nivo (MA.2.2)
 *
 * Pokriva svih 5 tema (algebra-funkcije:intermediate:1 .. 5) i tačno 18 pedagoških arhetipova
 * (AF-S1-1 .. AF-S5-4: 12 mc4 + 6 num).
 * Čist ES modul bez spoljnih zavisnosti, bez .toFixed(), bez float grešaka u računici,
 * bez eval/innerHTML.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), znakovi nejednakosti (<, >, ≤, ≥) i [[...]] zaštita za ćirilicu.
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

function fmtInt(n) {
  const clean = Object.is(n, -0) || n === 0 ? 0 : Math.trunc(n);
  const neg = clean < 0;
  const digits = String(Math.abs(clean));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

function fmtHalfFromDoubled(doubledInt) {
  const clean = Object.is(doubledInt, -0) || doubledInt === 0 ? 0 : Math.trunc(doubledInt);
  if (clean % 2 === 0) return fmtInt(clean / 2);
  const neg = clean < 0;
  const absHalfInt = Math.floor(Math.abs(clean) / 2);
  return `${neg ? '−' : ''}${fmtInt(absHalfInt)},5`;
}

function fmtCoeffVar(coeff, varName, isFirst = true) {
  if (coeff === 0) return '';
  const abs = Math.abs(coeff);
  const coefStr = abs === 1 ? '' : String(abs);
  if (isFirst) {
    return `${coeff < 0 ? '−' : ''}${coefStr}${varName}`;
  }
  return `${coeff < 0 ? ' − ' : ' + '}${coefStr}${varName}`;
}

function fmtConstTerm(c, isFirst = false) {
  if (c === 0) return isFirst ? '0' : '';
  if (isFirst) return fmtInt(c);
  return c < 0 ? ` − ${fmtInt(Math.abs(c))}` : ` + ${fmtInt(c)}`;
}

/**
 * Čisto formatira polinom a·x² + b·x + c (bez "+ −", bez "1x", bez "+ 0").
 */
function fmtQuadPoly(a, b, c, varName = 'x') {
  const parts = [];
  if (a !== 0) {
    parts.push(fmtCoeffVar(a, `${varName}²`, true));
  }
  if (b !== 0) {
    parts.push(fmtCoeffVar(b, varName, parts.length === 0));
  }
  if (c !== 0 || parts.length === 0) {
    parts.push(fmtConstTerm(c, parts.length === 0));
  }
  return parts.join('');
}

/**
 * Čisto formatira binom a·x + b.
 */
function fmtLinearExpr(a, b, varName = 'x') {
  return fmtQuadPoly(0, a, b, varName);
}

/**
 * Formatira linearnu jednačinu a·x + b·y = c (bez "+ −", bez "1x").
 */
function fmtLinEqXY(a, b, c) {
  const parts = [];
  if (a !== 0) parts.push(fmtCoeffVar(a, 'x', true));
  if (b !== 0) parts.push(fmtCoeffVar(b, 'y', parts.length === 0));
  const lhs = parts.length ? parts.join('') : '0';
  return `${lhs} = ${fmtInt(c)}`;
}

/**
 * Formatira linearnu funkciju y = kx + n gde k može biti ceo broj ili razlomak ±1/2.
 */
function fmtLinearFunc(kNum, kDen, n) {
  let kPart = '';
  if (kDen === 1) {
    if (kNum === 1) kPart = 'x';
    else if (kNum === -1) kPart = '−x';
    else kPart = `${fmtInt(kNum)}x`;
  } else {
    const sign = kNum < 0 ? '−' : '';
    kPart = `${sign}${Math.abs(kNum)}/${kDen}·x`;
  }
  const nPart = n === 0 ? '' : n > 0 ? ` + ${n}` : ` − ${Math.abs(n)}`;
  return `y = ${kPart}${nPart}`;
}

/**
 * Tačno sečenje prave y = (kNum/kDen)·x + n na pravougaonik [minX, maxX] × [minY, maxY]
 * i pronalaženje svih celobrojnih tačaka na pravoj unutar tog pravougaonika.
 */
function buildClippedLineVisual(kNum, kDen, n, bound = 5) {
  const minX = -bound;
  const maxX = bound;
  const minY = -bound;
  const maxY = bound;
  const k = kNum / kDen;

  const candidates = [];
  // Preseci sa x = minX i x = maxX
  for (const x of [minX, maxX]) {
    const y = k * x + n;
    if (y >= minY - 1e-9 && y <= maxY + 1e-9) {
      candidates.push({ x, y });
    }
  }
  // Preseci sa y = minY i y = maxY
  if (kNum !== 0) {
    for (const y of [minY, maxY]) {
      const x = (y - n) / k;
      if (x >= minX - 1e-9 && x <= maxX + 1e-9) {
        candidates.push({ x, y });
      }
    }
  }

  // Deduplikacija tačaka (npr. kad prava prolazi kroz teme kvadrata)
  const uniquePts = [];
  for (const pt of candidates) {
    if (!uniquePts.some((u) => Math.abs(u.x - pt.x) < 1e-6 && Math.abs(u.y - pt.y) < 1e-6)) {
      uniquePts.push(pt);
    }
  }
  uniquePts.sort((a, b) => a.x - b.x || a.y - b.y);
  const p1 = uniquePts[0];
  const p2 = uniquePts[uniquePts.length - 1];

  const linePoints = [];
  for (let ix = minX; ix <= maxX; ix += 1) {
    if ((kNum * ix) % kDen !== 0) continue;
    const iy = (kNum * ix) / kDen + n;
    if (iy >= minY && iy <= maxY) {
      linePoints.push({ x: ix, y: iy });
    }
  }

  return {
    type: 'coordinate-plane',
    minX,
    maxX,
    minY,
    maxY,
    line: { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y },
    linePoints,
    points: []
  };
}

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

// ============================================================================
// TEMA 1: Množenje polinoma, kvadrat binoma i razlika kvadrata
//         (algebra-funkcije:intermediate:1)
// ============================================================================

const TOPIC_1 = 'algebra-funkcije:intermediate:1';

/**
 * AF-S1-1 (mc4): Kvadrat binoma (ax ± b)².
 */
function genAFS1_1() {
  const a = pick([1, 1, 2, 2, 3]);
  const b = randInt(2, 7);
  const sign = pick([1, -1]);
  const signedB = sign * b;

  const c2 = a * a;
  const c1 = 2 * a * signedB;
  const c0 = b * b;

  const binom = fmtLinearExpr(a, signedB);
  const correctPoly = fmtQuadPoly(c2, c1, c0);

  const forgotMiddle = fmtQuadPoly(c2, 0, sign > 0 ? c0 : -c0);
  const forgotTwo = fmtQuadPoly(c2, a * signedB, c0);
  const wrongConstSign = fmtQuadPoly(c2, c1, -c0);
  const wrongSignMid = fmtQuadPoly(c2, -c1, c0);
  const forgotSqA = a > 1 ? fmtQuadPoly(a, c1, c0) : fmtQuadPoly(c2, c1, 2 * b);

  const candidates = [
    {
      label: `[[${forgotMiddle}]]`,
      valueKey: `p:${forgotMiddle}`,
      mistakeNote: 'Česta zamka! Kod kvadrata binoma ne smeš zaboraviti dvostruki proizvod u sredini ([[2ab]]).'
    },
    {
      label: `[[${forgotTwo}]]`,
      valueKey: `p:${forgotTwo}`,
      mistakeNote: 'Srednji član je DVOSTRUKI proizvod prvog i drugog člana — pomnoži ga sa [[2]]!'
    },
    {
      label: `[[${wrongConstSign}]]`,
      valueKey: `p:${wrongConstSign}`,
      mistakeNote: `Kvadrat drugog člana je uvek pozitivan: [[(${fmtInt(signedB)})² = +${c0}]].`
    },
    {
      label: `[[${forgotSqA}]]`,
      valueKey: `p:${forgotSqA}`,
      mistakeNote:
        a > 1
          ? `Kvadrira se i broj ispred [[x]]: [[(${a}x)² = ${c2}x²]], a ne [[${a}x²]].`
          : `Drugi član se kvadrira ([[${b}² = ${c0}]]), a ne množi sa [[2]].`
    },
    {
      label: `[[${wrongSignMid}]]`,
      valueKey: `p:${wrongSignMid}`,
      mistakeNote: `Znak srednjeg člana prati znak u zagradi: ovde je [[${sign > 0 ? '+' : '−'}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctPoly}]]`, valueKey: `p:${correctPoly}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'AF-S1-1'),
    topicId: TOPIC_1,
    archetype: 'AF-S1-1',
    kind: 'mc4',
    prompt: `Primeni formulu za kvadrat binoma i razvij izraz: [[(${binom})²]].`,
    hint: `Koristi formulu [[(A ${sign > 0 ? '+' : '−'} B)² = A² ${sign > 0 ? '+' : '−'} 2AB + B²]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctPoly,
      unit: ''
    },
    steps: [
      `Ovde je [[A = ${a === 1 ? 'x' : `${a}x`}]] i [[B = ${b}]].`,
      `Kvadriramo prvi član: [[(${a === 1 ? 'x' : `${a}x`})² = ${fmtCoeffVar(c2, 'x²', true)}]].`,
      `Dvostruki proizvod je [[${sign > 0 ? '+' : '−'}2 · ${a === 1 ? 'x' : `${a}x`} · ${b} = ${fmtCoeffVar(c1, 'x', true)}]], a kvadrat drugog člana [[${b}² = ${c0}]].`,
      `Dobijamo: [[${correctPoly}]].`
    ],
    visual: null,
    meta: { a, b, sign, c2, c1, c0 }
  };
}

/**
 * AF-S1-2 (mc4): Razlika kvadrata (ax − b)(ax + b) ili množenje binoma (x + p)(x + q).
 */
function genAFS1_2() {
  const isDiffSq = pick([true, false]);

  if (isDiffSq) {
    const a = pick([1, 2, 3, 4]);
    const b = randInt(2, 8);
    const c2 = a * a;
    const c0 = -(b * b);

    const f1 = fmtLinearExpr(a, -b);
    const f2 = fmtLinearExpr(a, b);
    const correctPoly = fmtQuadPoly(c2, 0, c0);

    const wrongPlus = fmtQuadPoly(c2, 0, b * b);
    const wrongMid = fmtQuadPoly(c2, -2 * a * b, b * b);
    const wrongNoSqA = a > 1 ? fmtQuadPoly(a, 0, c0) : fmtQuadPoly(c2, 0, -2 * b);
    const wrongNoSqB = fmtQuadPoly(c2, 0, -b);

    const candidates = [
      {
        label: `[[${wrongPlus}]]`,
        valueKey: `p:${wrongPlus}`,
        mistakeNote: 'Kod razlike kvadrata između kvadrata stoji znak MINUS: [[(A − B)(A + B) = A² − B²]].'
      },
      {
        label: `[[${wrongMid}]]`,
        valueKey: `p:${wrongMid}`,
        mistakeNote: 'To je kvadrat binoma [[(A − B)²]]! Kod [[(A − B)(A + B)]] srednji članovi se potiru.'
      },
      {
        label: `[[${wrongNoSqA}]]`,
        valueKey: `p:${wrongNoSqA}`,
        mistakeNote:
          a > 1
            ? `Prvi član je [[(${a}x)² = ${c2}x²]], ne zaboravi da kvadriraš i [[${a}]]!`
            : `Drugi član je [[${b}² = ${b * b}]], a ne [[2 · ${b}]].`
      },
      {
        label: `[[${wrongNoSqB}]]`,
        valueKey: `p:${wrongNoSqB}`,
        mistakeNote: `Drugi član mora da se kvadrira: [[${b}² = ${b * b}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${correctPoly}]]`, valueKey: `p:${correctPoly}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'AF-S1-2'),
      topicId: TOPIC_1,
      archetype: 'AF-S1-2',
      kind: 'mc4',
      prompt: `Izračunaj proizvod polinoma: [[(${f1})(${f2})]].`,
      hint: 'Prepoznaj formulu za razliku kvadrata: [[(A − B)(A + B) = A² − B²]].',
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: correctPoly,
        unit: ''
      },
      steps: [
        `Prepoznajemo razliku kvadrata sa [[A = ${a === 1 ? 'x' : `${a}x`}]] i [[B = ${b}]].`,
        `Kvadriramo oba člana i oduzimamo ih: [[(${a === 1 ? 'x' : `${a}x`})² − ${b}² = ${correctPoly}]].`
      ],
      visual: null,
      meta: { isDiffSq: true, a, b, c2, c0 }
    };
  }

  // Množenje dva binoma (x + p)(x + q) sa p ≠ q, p ≠ −q
  const pool = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
  const p = pick(pool);
  const q = pick(pool.filter((v) => v !== p && v !== -p));
  const bCoef = p + q;
  const cCoef = p * q;

  const f1 = fmtLinearExpr(1, p);
  const f2 = fmtLinearExpr(1, q);
  const correctPoly = fmtQuadPoly(1, bCoef, cCoef);

  const forgotMid = fmtQuadPoly(1, 0, cCoef);
  const wrongMidSign = fmtQuadPoly(1, -bCoef, cCoef);
  const wrongConstSign = fmtQuadPoly(1, bCoef, -cCoef);
  const addedConst = fmtQuadPoly(1, bCoef, p + q);

  const candidates = [
    {
      label: `[[${forgotMid}]]`,
      valueKey: `p:${forgotMid}`,
      mistakeNote: 'Kod množenja binoma svaki član prve zagrade množi svaki član druge — ne zaboravi član sa [[x]]!'
    },
    {
      label: `[[${wrongMidSign}]]`,
      valueKey: `p:${wrongMidSign}`,
      mistakeNote: `Proveri sabiranje srednjih članova: [[${fmtInt(p)}x ${q < 0 ? `− ${Math.abs(q)}` : `+ ${q}`}x = ${fmtCoeffVar(bCoef, 'x', true)}]].`
    },
    {
      label: `[[${wrongConstSign}]]`,
      valueKey: `p:${wrongConstSign}`,
      mistakeNote: `Proveri znak proizvoda slobodnih članova: [[(${fmtInt(p)}) · (${fmtInt(q)}) = ${fmtInt(cCoef)}]].`
    },
    {
      label: `[[${addedConst}]]`,
      valueKey: `p:${addedConst}`,
      mistakeNote: `Slobodni član je PROIZVOD [[(${fmtInt(p)}) · (${fmtInt(q)}) = ${fmtInt(cCoef)}]], a ne zbir.`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctPoly}]]`, valueKey: `p:${correctPoly}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'AF-S1-2'),
    topicId: TOPIC_1,
    archetype: 'AF-S1-2',
    kind: 'mc4',
    prompt: `Pomnoži binome i sredi dobijeni polinom: [[(${f1})(${f2})]].`,
    hint: 'Pomnoži svaki član prve zagrade svakim članom druge zagrade, pa saberi slične monome.',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctPoly,
      unit: ''
    },
    steps: [
      `Množimo član po član: [[x · x = x²]], [[x · (${fmtInt(q)}) = ${fmtCoeffVar(q, 'x', true)}]], [[(${fmtInt(p)}) · x = ${fmtCoeffVar(p, 'x', true)}]] i [[(${fmtInt(p)}) · (${fmtInt(q)}) = ${fmtInt(cCoef)}]].`,
      `Sabiramo slične članove sa [[x]]: [[${fmtCoeffVar(p, 'x', true)}${fmtCoeffVar(q, 'x', false)} = ${fmtCoeffVar(bCoef, 'x', true)}]].`,
      `Sređen polinom je [[${correctPoly}]].`
    ],
    visual: null,
    meta: { isDiffSq: false, p, q, bCoef, cCoef }
  };
}

/**
 * AF-S1-3 (mc4): Uprošćavanje izraza (x ± a)² − (x − b)(x + b) (kvadratni član se potire!).
 */
function genAFS1_3() {
  const a = randInt(2, 6);
  const b = randInt(2, 6);
  const sign = pick([1, -1]);

  // (x + sign*a)² − (x − b)(x + b) = (x² + 2*sign*a*x + a²) − (x² − b²) = 2*sign*a*x + (a² + b²)
  const linCoef = 2 * sign * a;
  const constTerm = a * a + b * b;

  const binom = fmtLinearExpr(1, sign * a);
  const expr = `(${binom})² − (x − ${b})(x + ${b})`;
  const correctAns = fmtLinearExpr(linCoef, constTerm);

  const forgotSignFlip = fmtLinearExpr(linCoef, a * a - b * b);
  const forgotMiddle = fmtInt(constTerm);
  const wrongLinSign = fmtLinearExpr(-linCoef, constTerm);
  const wrongDoubleX2 = fmtQuadPoly(2, linCoef, a * a - b * b);

  const candidates = [
    {
      label: `[[${forgotSignFlip}]]`,
      valueKey: `e:${forgotSignFlip}`,
      mistakeNote: `Minus ispred zagrade menja znak oba člana u [[(x² − ${b * b})]]: dobija se [[−x² + ${b * b}]], pa se [[${a * a}]] i [[${b * b}]] SABIRAJU!`
    },
    {
      label: `[[${wrongLinSign}]]`,
      valueKey: `e:${wrongLinSign}`,
      mistakeNote: `Proveri znak dvostrukog proizvoda u [[(${binom})²]].`
    },
    {
      label: `[[${forgotMiddle}]]`,
      valueKey: `e:${forgotMiddle}`,
      mistakeNote: `Ne zaboravi dvostruki proizvod [[${fmtCoeffVar(linCoef, 'x', true)}]] iz kvadrata binoma!`
    },
    {
      label: `[[${wrongDoubleX2}]]`,
      valueKey: `e:${wrongDoubleX2}`,
      mistakeNote: 'Članovi [[x²]] i [[−x²]] se međusobno potiru!'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctAns}]]`, valueKey: `e:${correctAns}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'AF-S1-3'),
    topicId: TOPIC_1,
    archetype: 'AF-S1-3',
    kind: 'mc4',
    prompt: `Uprosti algebarski izraz: [[${expr}]].`,
    hint: 'Razvij oba dela pomoću formula, ali obavezno zadrži zagradu oko razlike kvadrata zbog znaka minus ispred nje!',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctAns,
      unit: ''
    },
    steps: [
      `Razvijamo kvadrat binoma: [[(${binom})² = ${fmtQuadPoly(1, linCoef, a * a)}]].`,
      `Razvijamo razliku kvadrata: [[(x − ${b})(x + ${b}) = x² − ${b * b}]].`,
      `Oslobađamo se zagrade sa minusom: [[${fmtQuadPoly(1, linCoef, a * a)} − x² + ${b * b}]].`,
      `Potiremo [[x² − x² = 0]] i sabiramo slobodne članove: [[${correctAns}]].`
    ],
    visual: null,
    meta: { a, b, sign, linCoef, constTerm }
  };
}

/**
 * AF-S1-4 (num): Pametna primena razlike kvadrata za brzo računanje (a² − b²) ili uprosti-pa-uvrsti.
 */
function genAFS1_4() {
  const variant = pick(['numericDiffSq', 'simplifyAndEval']);

  if (variant === 'numericDiffSq') {
    const sumTarget = pick([50, 100, 100, 200]);
    const halfDiff = pick([1, 2, 3, 4, 5, 6]);
    const mid = sumTarget / 2;
    const a = mid + halfDiff;
    const b = mid - halfDiff;
    const diff = a - b; // 2 * halfDiff
    const ans = diff * sumTarget;

    return {
      id: nextTaskId(TOPIC_1, 'AF-S1-4'),
      topicId: TOPIC_1,
      archetype: 'AF-S1-4',
      kind: 'num',
      prompt: `Primeni formulu za razliku kvadrata i izračunaj vrednost izraza: [[${a}² − ${b}²]].`,
      hint: `Nemoj množiti velike brojeve — napiši [[${a}² − ${b}² = (${a} − ${b}) · (${a} + ${b})]]!`,
      answer: {
        numericValue: ans,
        display: fmtInt(ans),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Primena razlike kvadrata: [[${a}² − ${b}² = (${a} − ${b}) · (${a} + ${b})]].`,
        `Izračunamo obe zagrade: [[${a} − ${b} = ${diff}]] i [[${a} + ${b} = ${sumTarget}]].`,
        `Množimo lako: [[${diff} · ${sumTarget} = ${fmtInt(ans)}]].`
      ],
      visual: null,
      meta: { variant, a, b, ans }
    };
  }

  // (x + a)² − (x − a)² = 4ax za zadato x
  const a = randInt(2, 6);
  const xVal = pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const ans = 4 * a * xVal;

  return {
    id: nextTaskId(TOPIC_1, 'AF-S1-4'),
    topicId: TOPIC_1,
    archetype: 'AF-S1-4',
    kind: 'num',
    prompt: `Uprosti izraz [[(x + ${a})² − (x − ${a})²]], a zatim izračunaj njegovu vrednost za [[x = ${fmtInt(xVal)}]].`,
    hint: `Razvij oba kvadrata binoma — videćeš da se i [[x²]] i [[${a * a}]] potiru!`,
    answer: {
      numericValue: ans,
      display: fmtInt(ans),
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Razvijamo: [[(x² + ${2 * a}x + ${a * a}) − (x² − ${2 * a}x + ${a * a})]].`,
      `Oslobađamo se zagrade: [[x² + ${2 * a}x + ${a * a} − x² + ${2 * a}x − ${a * a} = ${4 * a}x]].`,
      `Uvrstimo [[x = ${fmtInt(xVal)}]]: [[${4 * a} · (${fmtInt(xVal)}) = ${fmtInt(ans)}]].`
    ],
    visual: null,
    meta: { variant, a, xVal, ans }
  };
}

// ============================================================================
// TEMA 2: Rastavljanje polinoma na činioce
//         (algebra-funkcije:intermediate:2)
// ============================================================================

const TOPIC_2 = 'algebra-funkcije:intermediate:2';

/**
 * AF-S2-1 (mc4): Izvlačenje najvećeg zajedničkog činioca ispred zagrade.
 */
function genAFS2_1() {
  const TEMPLATES = [
    // tip A: c*u*x² ± c*v*x = c*x*(u*x ± v)
    { kind: 'x2x', c: 3, u: 2, v: 3, sign: -1 },
    { kind: 'x2x', c: 4, u: 2, v: 3, sign: 1 },
    { kind: 'x2x', c: 5, u: 3, v: 2, sign: -1 },
    { kind: 'x2x', c: 6, u: 2, v: 5, sign: -1 },
    { kind: 'x2x', c: 4, u: 3, v: 5, sign: 1 },
    // tip B: c*u*x² ± c*x = c*x*(u*x ± 1) — klasična zamka sa +1 / −1!
    { kind: 'x2x', c: 4, u: 3, v: 1, sign: 1 },
    { kind: 'x2x', c: 5, u: 2, v: 1, sign: -1 },
    { kind: 'x2x', c: 6, u: 2, v: 1, sign: 1 },
    { kind: 'x2x', c: 3, u: 4, v: 1, sign: -1 },
    // tip C: c*u*x³ ± c*v*x² = c*x²*(u*x ± v)
    { kind: 'x3x2', c: 4, u: 2, v: 3, sign: 1 },
    { kind: 'x3x2', c: 3, u: 3, v: 2, sign: -1 },
    { kind: 'x3x2', c: 5, u: 2, v: 1, sign: -1 },
    { kind: 'x3x2', c: 2, u: 3, v: 5, sign: 1 }
  ];

  const tpl = pick(TEMPLATES);
  const { kind, c, u, v, sign } = tpl;
  const A = c * u;
  const B = c * v;
  const opStr = sign > 0 ? '+' : '−';
  const oppStr = sign > 0 ? '−' : '+';

  let poly;
  let correctStr;
  let wrongPartial;
  let wrongForgotDiv;
  let wrongSign;
  let wrongDropOne;

  if (kind === 'x2x') {
    poly = `${A}x² ${opStr} ${B}x`;
    correctStr = `${c}x(${u}x ${opStr} ${v})`;
    wrongPartial = `${c}(${u}x² ${opStr} ${v}x)`;
    wrongForgotDiv = `${c}x(${u}x ${opStr} ${B})`;
    wrongSign = `${c}x(${u}x ${oppStr} ${v})`;
    wrongDropOne = v === 1 ? `${c}x(${u}x)` : `${c}x(${A}x ${opStr} ${v})`;
  } else {
    poly = `${A}x³ ${opStr} ${B}x²`;
    correctStr = `${c}x²(${u}x ${opStr} ${v})`;
    wrongPartial = `${c}x(${u}x² ${opStr} ${v}x)`;
    wrongForgotDiv = `${c}x²(${u}x ${opStr} ${B})`;
    wrongSign = `${c}x²(${u}x ${oppStr} ${v})`;
    wrongDropOne = v === 1 ? `${c}x²(${u}x)` : `${c}x²(${A}x ${opStr} ${v})`;
  }

  const candidates = [
    {
      label: `[[${wrongPartial}]]`,
      valueKey: `f:${wrongPartial}`,
      mistakeNote: 'Ovo nije rastavljeno do kraja — može da se izvuče i veći stepen promenljive [[x]] ispred zagrade!'
    },
    {
      label: `[[${wrongForgotDiv}]]`,
      valueKey: `f:${wrongForgotDiv}`,
      mistakeNote: `Kada izvučeš [[${c}]] ispred zagrade, oba člana u zagradi moraju da se podele sa [[${c}]]!`
    },
    {
      label: `[[${wrongSign}]]`,
      valueKey: `f:${wrongSign}`,
      mistakeNote: `Pošto izvlačimo pozitivan činilac, znak u zagradi ostaje [[${opStr}]].`
    },
    {
      label: `[[${wrongDropOne}]]`,
      valueKey: `f:${wrongDropOne}`,
      mistakeNote:
        v === 1
          ? `Kada je ceo drugi član jednak zajedničkom činiocu, u zagradi ostaje [[${opStr} 1]], a ne nula!`
          : `I prvi član mora da se podeli sa [[${c}]]: [[${A} : ${c} = ${u}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctStr}]]`, valueKey: `f:${correctStr}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'AF-S2-1'),
    topicId: TOPIC_2,
    archetype: 'AF-S2-1',
    kind: 'mc4',
    prompt: `Rastavi polinom na činioce izvlačenjem najvećeg zajedničkog činioca: [[${poly}]].`,
    hint: `Pronađi [[NZD(${A}, ${B}) = ${c}]] i najmanji stepen promenljive [[x]] koji se javlja u oba člana.`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctStr,
      unit: ''
    },
    steps: [
      `Najveći zajednički delilac koeficijenata [[${A}]] i [[${B}]] je [[${c}]], a zajednički stepen promenljive je [[${kind === 'x2x' ? 'x' : 'x²'}]].`,
      `Izvlačimo [[${c}${kind === 'x2x' ? 'x' : 'x²'}]] ispred zagrade i delimo oba člana njime: [[${correctStr}]].`
    ],
    visual: null,
    meta: { ...tpl, A, B }
  };
}

/**
 * AF-S2-2 (mc4): Rastavljanje pomoću razlike kvadrata ili prepoznavanja kvadrata binoma.
 */
function genAFS2_2() {
  const mode = pick(['diffSq', 'perfectSq']);

  if (mode === 'diffSq') {
    const pairs = [
      [1, 3],
      [1, 5],
      [1, 7],
      [1, 9],
      [2, 3],
      [2, 5],
      [2, 7],
      [3, 2],
      [3, 4],
      [3, 5],
      [4, 3],
      [4, 5],
      [5, 2],
      [5, 4]
    ];
    const [a, b] = pick(pairs);
    const poly = fmtQuadPoly(a * a, 0, -(b * b));
    const ax = a === 1 ? 'x' : `${a}x`;
    const correctStr = `(${ax} − ${b})(${ax} + ${b})`;

    const wrongSq = `(${ax} − ${b})²`;
    const wrongNoRootA = a > 1 ? `(${a * a}x − ${b})(${a * a}x + ${b})` : `(x − ${b * b})(x + ${b * b})`;
    const wrongNoRootB = `(${ax} − ${b * b})(${ax} + ${b * b})`;
    const wrongPlusSq = `(${ax} + ${b})²`;

    const candidates = [
      {
        label: `[[${wrongSq}]]`,
        valueKey: `f:${wrongSq}`,
        mistakeNote: `[[(${ax} − ${b})²]] daje srednji član [[−${2 * a * b}x]] i [[+${b * b}]], a ne razliku kvadrata!`
      },
      {
        label: `[[${wrongNoRootA}]]`,
        valueKey: `f:${wrongNoRootA}`,
        mistakeNote:
          a > 1
            ? `Koren od [[${a * a}x²]] je [[${ax}]], a ne [[${a * a}x]].`
            : `Koren od [[${b * b}]] je [[${b}]], a ne [[${b * b}]].`
      },
      {
        label: `[[${wrongNoRootB}]]`,
        valueKey: `f:${wrongNoRootB}`,
        mistakeNote: `U formuli za razliku kvadrata pišemo [[√${b * b} = ${b}]], a ne [[${b * b}]].`
      },
      {
        label: `[[${wrongPlusSq}]]`,
        valueKey: `f:${wrongPlusSq}`,
        mistakeNote: 'Razlika kvadrata se rastavlja na proizvod razlike i zbira: [[(A − B)(A + B)]].'
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${correctStr}]]`, valueKey: `f:${correctStr}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'AF-S2-2'),
      topicId: TOPIC_2,
      archetype: 'AF-S2-2',
      kind: 'mc4',
      prompt: `Rastavi polinom na činioce primenom razlike kvadrata: [[${poly}]].`,
      hint: `Zapiši oba člana kao kvadrate: [[(${ax})² − ${b}²]], pa primeni [[A² − B² = (A − B)(A + B)]].`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: correctStr,
        unit: ''
      },
      steps: [
        `Uočavamo da je [[${fmtCoeffVar(a * a, 'x²', true)} = (${ax})²]] i [[${b * b} = ${b}²]].`,
        `Primenimo razliku kvadrata: [[${poly} = ${correctStr}]].`
      ],
      visual: null,
      meta: { mode, a, b }
    };
  }

  // mode === 'perfectSq': (ax ± b)²
  const a = pick([1, 1, 2, 3]);
  const b = randInt(2, 7);
  const sign = pick([1, -1]);
  const poly = fmtQuadPoly(a * a, 2 * sign * a * b, b * b);
  const ax = a === 1 ? 'x' : `${a}x`;
  const opStr = sign > 0 ? '+' : '−';
  const oppStr = sign > 0 ? '−' : '+';
  const correctStr = `(${ax} ${opStr} ${b})²`;

  const wrongSign = `(${ax} ${oppStr} ${b})²`;
  const wrongDiffSq = `(${ax} − ${b})(${ax} + ${b})`;
  const wrongHalf = `(${ax} ${opStr} ${2 * b})²`;
  const wrongNoRootA = a > 1 ? `(${a * a}x ${opStr} ${b})²` : `(${ax} ${opStr} ${b * b})²`;

  const candidates = [
    {
      label: `[[${wrongSign}]]`,
      valueKey: `f:${wrongSign}`,
      mistakeNote: `Znak u zagradi određuje srednji član — ovde je ispred [[x]] znak [[${opStr}]].`
    },
    {
      label: `[[${wrongDiffSq}]]`,
      valueKey: `f:${wrongDiffSq}`,
      mistakeNote: 'Razlika kvadrata ima samo 2 člana, dok naš trinom ima i srednji član (dvostruki proizvod).'
    },
    {
      label: `[[${wrongHalf}]]`,
      valueKey: `f:${wrongHalf}`,
      mistakeNote: `Drugi član je [[√${b * b} = ${b}]], jer je dvostruki proizvod [[2 · ${ax} · ${b} = ${2 * a * b}x]].`
    },
    {
      label: `[[${wrongNoRootA}]]`,
      valueKey: `f:${wrongNoRootA}`,
      mistakeNote: 'Ne zaboravi da korenuješ i koeficijent uz kvadratni i slobodni član!'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctStr}]]`, valueKey: `f:${correctStr}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'AF-S2-2'),
    topicId: TOPIC_2,
    archetype: 'AF-S2-2',
    kind: 'mc4',
    prompt: `Rastavi polinom na činioce (zapiši kao kvadrat binoma): [[${poly}]].`,
    hint: `Proveri da li je srednji član jednak dvostrukom proizvodu [[2 · ${ax} · ${b}]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctStr,
      unit: ''
    },
    steps: [
      `Prvi član je [[(${ax})²]], a poslednji [[${b}² = ${b * b}]].`,
      `Srednji član je tačno [[${opStr}2 · ${ax} · ${b} = ${sign > 0 ? '+' : '−'}${2 * a * b}x]].`,
      `Dakle, trinom je kvadrat binoma: [[${poly} = ${correctStr}]].`
    ],
    visual: null,
    meta: { mode, a, b, sign }
  };
}

/**
 * AF-S2-3 (mc4): Kombinovano rastavljanje u dva koraka (zajednički činilac + formula).
 */
function genAFS2_3() {
  const variant = pick(['constDiffSq', 'constPerfectSq', 'varDiffSq']);

  if (variant === 'constDiffSq') {
    const k = pick([2, 3, 5]);
    const b = randInt(2, 6);
    const poly = fmtQuadPoly(k, 0, -(k * b * b));
    const correctStr = `${k}(x − ${b})(x + ${b})`;

    const wrongForgotK = `(x − ${b})(x + ${b})`;
    const wrongSquare = `${k}(x − ${b})²`;
    const wrongNoDiv = `${k}(x − ${k * b})(x + ${k * b})`;
    const wrongUnfinished = `${k}(x² − ${b * b})`;

    const candidates = [
      {
        label: `[[${wrongUnfinished}]]`,
        valueKey: `f:${wrongUnfinished}`,
        mistakeNote: `Ovo je samo prvi korak — izraz [[x² − ${b * b}]] može dalje da se rastavi kao razlika kvadrata!`
      },
      {
        label: `[[${wrongForgotK}]]`,
        valueKey: `f:${wrongForgotK}`,
        mistakeNote: `Ne smeš izgubiti zajednički činilac [[${k}]] ispred zagrada!`
      },
      {
        label: `[[${wrongSquare}]]`,
        valueKey: `f:${wrongSquare}`,
        mistakeNote: `[[x² − ${b * b}]] je razlika kvadrata [[(x − ${b})(x + ${b})]], a ne kvadrat binoma [[(x − ${b})²]].`
      },
      {
        label: `[[${wrongNoDiv}]]`,
        valueKey: `f:${wrongNoDiv}`,
        mistakeNote: `Prvo podeli [[${k * b * b}]] sa [[${k}]] da dobiješ [[${b * b} = ${b}²]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${correctStr}]]`, valueKey: `f:${correctStr}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'AF-S2-3'),
      topicId: TOPIC_2,
      archetype: 'AF-S2-3',
      kind: 'mc4',
      prompt: `Rastavi polinom na činioce do kraja: [[${poly}]].`,
      hint: `Prvo izvuci zajednički činilac [[${k}]] ispred zagrade, a zatim u zagradi primeni razliku kvadrata.`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: correctStr,
        unit: ''
      },
      steps: [
        `Izvlačimo zajednički činilac [[${k}]]: [[${poly} = ${k}(x² − ${b * b})]].`,
        `Primenimo razliku kvadrata na zagradu: [[${k}(x − ${b})(x + ${b})]].`
      ],
      visual: null,
      meta: { variant, k, b }
    };
  }

  if (variant === 'constPerfectSq') {
    const k = pick([2, 3, 4]);
    const b = randInt(2, 5);
    const sign = pick([1, -1]);
    const opStr = sign > 0 ? '+' : '−';
    const oppStr = sign > 0 ? '−' : '+';
    const poly = fmtQuadPoly(k, 2 * sign * k * b, k * b * b);
    const correctStr = `${k}(x ${opStr} ${b})²`;

    const wrongSign = `${k}(x ${oppStr} ${b})²`;
    const wrongForgotK = `(x ${opStr} ${b})²`;
    const wrongDiffSq = `${k}(x − ${b})(x + ${b})`;
    const wrongUnfinished = `${k}(${fmtQuadPoly(1, 2 * sign * b, b * b)})`;

    const candidates = [
      {
        label: `[[${wrongUnfinished}]]`,
        valueKey: `f:${wrongUnfinished}`,
        mistakeNote: 'Trinom u zagradi je potpun kvadrat binoma — rastavi ga do kraja!'
      },
      {
        label: `[[${wrongSign}]]`,
        valueKey: `f:${wrongSign}`,
        mistakeNote: `Proveri znak srednjeg člana — u zagradi stoji [[${opStr}]].`
      },
      {
        label: `[[${wrongForgotK}]]`,
        valueKey: `f:${wrongForgotK}`,
        mistakeNote: `Zajednički činilac [[${k}]] mora da ostane ispred zagrade!`
      },
      {
        label: `[[${wrongDiffSq}]]`,
        valueKey: `f:${wrongDiffSq}`,
        mistakeNote: 'U zagradi imamo trinom (kvadrat binoma), a ne razliku kvadrata.'
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${correctStr}]]`, valueKey: `f:${correctStr}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'AF-S2-3'),
      topicId: TOPIC_2,
      archetype: 'AF-S2-3',
      kind: 'mc4',
      prompt: `Rastavi polinom na činioce do kraja: [[${poly}]].`,
      hint: `Prvo izvuci zajednički broj [[${k}]] ispred zagrade, a zatim prepoznaj kvadrat binoma.`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: correctStr,
        unit: ''
      },
      steps: [
        `Izvlačimo zajednički činilac [[${k}]]: [[${k}(${fmtQuadPoly(1, 2 * sign * b, b * b)})]].`,
        `Prepoznajemo kvadrat binoma: [[${correctStr}]].`
      ],
      visual: null,
      meta: { variant, k, b, sign }
    };
  }

  // variant === 'varDiffSq': x³ − b²x = x(x − b)(x + b)
  const b = randInt(2, 7);
  const poly = `x³ − ${b * b}x`;
  const correctStr = `x(x − ${b})(x + ${b})`;

  const wrongUnfinished = `x(x² − ${b * b})`;
  const wrongSquare = `x(x − ${b})²`;
  const wrongForgotX = `(x − ${b})(x + ${b})`;
  const wrongNoRoot = `x(x − ${b * b})(x + ${b * b})`;

  const candidates = [
    {
      label: `[[${wrongUnfinished}]]`,
      valueKey: `f:${wrongUnfinished}`,
      mistakeNote: `Izraz [[x² − ${b * b}]] još nije rastavljen do kraja — primeni razliku kvadrata!`
    },
    {
      label: `[[${wrongSquare}]]`,
      valueKey: `f:${wrongSquare}`,
      mistakeNote: `[[x² − ${b * b}]] je razlika kvadrata [[(x − ${b})(x + ${b})]], a ne kvadrat binoma.`
    },
    {
      label: `[[${wrongForgotX}]]`,
      valueKey: `f:${wrongForgotX}`,
      mistakeNote: 'Ne zaboravi da zadržiš izvučeno [[x]] ispred zagrada!'
    },
    {
      label: `[[${wrongNoRoot}]]`,
      valueKey: `f:${wrongNoRoot}`,
      mistakeNote: `Koren od [[${b * b}]] je [[${b}]], a ne [[${b * b}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctStr}]]`, valueKey: `f:${correctStr}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'AF-S2-3'),
    topicId: TOPIC_2,
    archetype: 'AF-S2-3',
    kind: 'mc4',
    prompt: `Rastavi polinom na činioce do kraja: [[${poly}]].`,
    hint: 'Prvo izvuci [[x]] ispred zagrade, pa primeni razliku kvadrata na ono što ostane u zagradi.',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctStr,
      unit: ''
    },
    steps: [
      `Izvlačimo zajednički činilac [[x]]: [[${poly} = x(x² − ${b * b})]].`,
      `Razliku kvadrata rastavljamo do kraja: [[${correctStr}]].`
    ],
    visual: null,
    meta: { variant, b }
  };
}

// ============================================================================
// TEMA 3: Linearne jednačine i nejednačine sa zagradama i razlomcima
//         i prikaz rešenja na brojevnoj pravoj (algebra-funkcije:intermediate:3)
// ============================================================================

const TOPIC_3 = 'algebra-funkcije:intermediate:3';

/**
 * AF-S3-1 (num): Linearna jednačina sa zagradama (obavezno minus ispred druge zagrade!).
 */
function genAFS3_1() {
  const xSol = pick([-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
  const a = randInt(2, 5);
  const c = pick([1, 2, 3, 4].filter((v) => v !== a));
  const b = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
  const d = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);

  // a(x + b) − c(x + d) = rhs
  const rhs = a * (xSol + b) - c * (xSol + d);
  const coefX = a - c;
  const constLeft = a * b - c * d;
  const rhsAfterMove = rhs - constLeft;

  const leftStr = `${a}(${fmtLinearExpr(1, b)}) − ${c === 1 ? '' : c}(${fmtLinearExpr(1, d)})`;
  const expanded = `${fmtCoeffVar(a, 'x', true)}${fmtConstTerm(a * b)}${fmtCoeffVar(-c, 'x', false)}${fmtConstTerm(-c * d)}`;

  return {
    id: nextTaskId(TOPIC_3, 'AF-S3-1'),
    topicId: TOPIC_3,
    archetype: 'AF-S3-1',
    kind: 'num',
    prompt: `Reši linearnu jednačinu: [[${leftStr} = ${fmtInt(rhs)}]].`,
    hint: 'Prvo se oslobodi zagrada — posebno pazi na znak MINUS ispred druge zagrade koji menja znak oba člana!',
    answer: {
      numericValue: xSol,
      display: fmtInt(xSol),
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Oslobađamo se zagrada: [[${expanded} = ${fmtInt(rhs)}]].`,
      `Sređujemo levu stranu: [[${fmtLinearExpr(coefX, constLeft)} = ${fmtInt(rhs)}]].`,
      `Prebacujemo slobodan član na desnu stranu: [[${fmtCoeffVar(coefX, 'x', true)} = ${fmtInt(rhsAfterMove)}]].`,
      `Delimo sa [[${fmtInt(coefX)}]]: [[x = ${fmtInt(xSol)}]].`
    ],
    visual: null,
    meta: { a, b, c, d, rhs, xSol }
  };
}

/**
 * AF-S3-2 (num): Linearna jednačina sa razlomcima (množenje sa NZS imenilaca).
 */
function genAFS3_2() {
  const DEN_PAIRS = [
    [2, 3],
    [2, 5],
    [3, 4],
    [3, 2],
    [4, 3],
    [4, 6],
    [2, 6],
    [3, 6]
  ];

  // Pronađi čistu celobrojnu konfiguraciju gde je rhs tačan ceo broj i coefX ≠ 0
  let chosen = null;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const [d1, d2] = pick(DEN_PAIRS);
    const L = lcm(d1, d2);
    const m1 = L / d1;
    const m2 = L / d2;
    const op = pick(['+', '−']);
    const xSol = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
    const p = randInt(-5, 5);
    const q = randInt(-5, 5);
    if (p === 0 && q === 0) continue;

    const aCoef = op === '+' ? m1 + m2 : m1 - m2;
    if (aCoef === 0) continue;

    const numVal = op === '+' ? m1 * (xSol + p) + m2 * (xSol + q) : m1 * (xSol + p) - m2 * (xSol + q);
    if (numVal % L !== 0) continue;
    const rhs = numVal / L;
    if (Math.abs(rhs) > 9) continue;

    chosen = { d1, d2, L, m1, m2, op, xSol, p, q, aCoef, rhs };
    break;
  }

  // Deterministički bezbedan fallback ako slučajni pokušaji ne pogode: (5+1)/2 − (5+1)/3 = 3 − 2 = 1
  if (!chosen) {
    chosen = { d1: 2, d2: 3, L: 6, m1: 3, m2: 2, op: '−', xSol: 5, p: 1, q: 1, aCoef: 1, rhs: 1 };
  }

  const { d1, d2, L, m1, m2, op, xSol, p, q, aCoef, rhs } = chosen;
  const f1Num = fmtLinearExpr(1, p);
  const f2Num = fmtLinearExpr(1, q);
  const eqStr = `(${f1Num})/${d1} ${op} (${f2Num})/${d2} = ${fmtInt(rhs)}`;

  const constLeft = op === '+' ? m1 * p + m2 * q : m1 * p - m2 * q;
  const rhsMult = rhs * L;
  const rhsFinal = rhsMult - constLeft;

  return {
    id: nextTaskId(TOPIC_3, 'AF-S3-2'),
    topicId: TOPIC_3,
    archetype: 'AF-S3-2',
    kind: 'num',
    prompt: `Reši linearnu jednačinu sa razlomcima: [[${eqStr}]].`,
    hint: `Pomnoži celu jednačinu sa [[NZS(${d1}, ${d2}) = ${L}]] da ukloniš imenioce${op === '−' ? ' i obavezno stavi drugi brojilac u zagradu zbog minusa!' : '.'}`,
    answer: {
      numericValue: xSol,
      display: fmtInt(xSol),
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Množimo celu jednačinu sa [[NZS(${d1}, ${d2}) = ${L}]]: [[${m1}(${f1Num}) ${op} ${m2}(${f2Num}) = ${fmtInt(rhsMult)}]].`,
      `Oslobađamo se zagrada i sređujemo levu stranu: [[${fmtLinearExpr(aCoef, constLeft)} = ${fmtInt(rhsMult)}]].`,
      `Prebacujemo slobodan član: [[${fmtCoeffVar(aCoef, 'x', true)} = ${fmtInt(rhsFinal)}]] ⇒ [[x = ${fmtInt(xSol)}]].`
    ],
    visual: null,
    meta: chosen
  };
}

/**
 * AF-S3-3 (mc4): Linearna nejednačina sa okretanjem znaka pri deljenju negativnim brojem.
 */
function genAFS3_3() {
  const x0 = randInt(-4, 5);
  const b = pick([2, 3, 4]); // negativan koeficijent −b uz x!
  const a = randInt(2, 9);
  const c = pick([-3, -2, -1, 1, 2, 3]);
  // a − b(x + c) <op> rhs  <=>  −bx + (a − bc) <op> rhs
  // rhs = a − b*(x0 + c)
  const rhs = a - b * (x0 + c);

  const origOp = pick(['<', '>', '≤', '≥']);
  const flipMap = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
  const solvedOp = flipMap[origOp];

  const expr = `${a} − ${b}(${fmtLinearExpr(1, c)}) ${origOp} ${fmtInt(rhs)}`;
  const askIntExtreme = pick([true, false]);

  if (!askIntExtreme) {
    const correctStr = `x ${solvedOp} ${fmtInt(x0)}`;
    const wrongNoFlip = `x ${origOp} ${fmtInt(x0)}`;
    const strictMap = { '<': '≤', '≤': '<', '>': '≥', '≥': '>' };
    const wrongStrict = `x ${strictMap[solvedOp]} ${fmtInt(x0)}`;
    const wrongNegBound = `x ${solvedOp} ${fmtInt(-x0)}`;
    const wrongShifted = `x ${solvedOp} ${fmtInt(x0 + 1)}`;

    const candidates = [
      {
        label: `[[${wrongNoFlip}]]`,
        valueKey: `ineq:${wrongNoFlip}`,
        mistakeNote: `Kada deliš obe strane nejednačine NEGATIVNIM brojem ([[−${b}]]), znak nejednakosti se obavezno okreće iz [[${origOp}]] u [[${solvedOp}]]!`
      },
      {
        label: `[[${wrongStrict}]]`,
        valueKey: `ineq:${wrongStrict}`,
        mistakeNote: `Stroga nejednakost ([[<]] ili [[>]]) ostaje stroga, a nestroga ([[≤]] ili [[≥]]) ostaje nestroga.`
      },
      {
        label: `[[${wrongNegBound}]]`,
        valueKey: `ineq:${wrongNegBound}`,
        mistakeNote: `Proveri predznak graničnog broja pri deljenju sa [[−${b}]]: dobija se [[${fmtInt(x0)}]].`
      },
      {
        label: `[[${wrongShifted}]]`,
        valueKey: `ineq:${wrongShifted}`,
        mistakeNote: `Proveri oslobađanje od zagrade: [[−${b} · (${fmtInt(c)}) = ${fmtInt(-b * c)}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${correctStr}]]`, valueKey: `ineq:${correctStr}` },
      candidates
    );

    const constL = a - b * c;
    const rhsMoved = rhs - constL;

    return {
      id: nextTaskId(TOPIC_3, 'AF-S3-3'),
      topicId: TOPIC_3,
      archetype: 'AF-S3-3',
      kind: 'mc4',
      prompt: `Odredi skup rešenja linearne nejednačine: [[${expr}]].`,
      hint: `Oslobodi se zagrade, pa zapamti zlatno pravilo: pri deljenju negativnim brojem [[−${b}]] obavezno OKRENI znak nejednakosti!`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: correctStr,
        unit: ''
      },
      steps: [
        `Oslobađamo se zagrade: [[${a} − ${b}x ${fmtConstTerm(-b * c)} ${origOp} ${fmtInt(rhs)}]] ⇒ [[−${b}x ${fmtConstTerm(constL)} ${origOp} ${fmtInt(rhs)}]].`,
        `Prebacujemo slobodan član: [[−${b}x ${origOp} ${fmtInt(rhsMoved)}]].`,
        `Delimo obe strane negativnim brojem [[−${b}]] i okrećemo znak: [[${correctStr}]].`
      ],
      visual: null,
      meta: { askIntExtreme: false, x0, b, a, c, rhs, origOp, solvedOp }
    };
  }

  // Pitaj za najmanje ili najveće celobrojno rešenje
  const isUpper = solvedOp === '<' || solvedOp === '≤';
  const extremeWord = isUpper ? 'najveći ceo broj' : 'najmanji ceo broj';
  const intAns =
    solvedOp === '<' ? x0 - 1 : solvedOp === '≤' ? x0 : solvedOp === '>' ? x0 + 1 : x0;
  const wrongBoundary =
    solvedOp === '<' || solvedOp === '>' ? x0 : isUpper ? x0 - 1 : x0 + 1;
  const wrongOppositeStep = isUpper ? x0 + 1 : x0 - 1;

  const candidates = [
    {
      label: `[[${fmtInt(wrongBoundary)}]]`,
      valueKey: `int:${wrongBoundary}`,
      mistakeNote:
        solvedOp === '<' || solvedOp === '>'
          ? `Nejednakost [[x ${solvedOp} ${fmtInt(x0)}]] je STROGA, pa sam broj [[${fmtInt(x0)}]] ne pripada rešenju!`
          : `Nejednakost [[x ${solvedOp} ${fmtInt(x0)}]] uključuje i sam broj [[${fmtInt(x0)}]]!`
    },
    {
      label: `[[${fmtInt(wrongOppositeStep)}]]`,
      valueKey: `int:${wrongOppositeStep}`,
      mistakeNote: `Proveri smer nejednakosti posle deljenja sa [[−${b}]]: rešenje je [[x ${solvedOp} ${fmtInt(x0)}]].`
    },
    {
      label: `[[${fmtInt(intAns + 2)}]]`,
      valueKey: `int:${intAns + 2}`,
      mistakeNote: `Rešenje nejednačine je [[x ${solvedOp} ${fmtInt(x0)}]], pa je ${extremeWord} [[${fmtInt(intAns)}]].`
    },
    {
      label: `[[${fmtInt(intAns - 2)}]]`,
      valueKey: `int:${intAns - 2}`,
      mistakeNote: `Rešenje nejednačine je [[x ${solvedOp} ${fmtInt(x0)}]], pa je ${extremeWord} [[${fmtInt(intAns)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(intAns)}]]`, valueKey: `int:${intAns}` },
    candidates
  );

  const constL = a - b * c;
  const rhsMoved = rhs - constL;

  return {
    id: nextTaskId(TOPIC_3, 'AF-S3-3'),
    topicId: TOPIC_3,
    archetype: 'AF-S3-3',
    kind: 'mc4',
    prompt: `Koji je ${extremeWord} koji zadovoljava nejednačinu [[${expr}]]?`,
    hint: `Prvo reši nejednačinu (ne zaboravi da okreneš znak pri deljenju sa [[−${b}]]), a zatim proveri da li granica ulazi u skup rešenja.`,
    options,
    correctOptionId,
    answer: {
      numericValue: intAns,
      display: fmtInt(intAns),
      unit: ''
    },
    steps: [
      `Sređivanjem dobijamo [[−${b}x ${origOp} ${fmtInt(rhsMoved)}]].`,
      `Delimo sa [[−${b}]] i okrećemo znak: [[x ${solvedOp} ${fmtInt(x0)}]].`,
      `Traženi ${extremeWord} iz ovog skupa je [[${fmtInt(intAns)}]].`
    ],
    visual: null,
    meta: { askIntExtreme: true, x0, b, a, c, rhs, origOp, solvedOp, intAns }
  };
}

/**
 * AF-S3-4 (mc4, sa SVG inequality-line!): Koja nejednačina odgovara skupu rešenja na brojevnoj pravoj?
 */
function genAFS3_4() {
  const x0 = pick([-3, -2, -1, 1, 2, 3]);
  const direction = pick(['left', 'right']);
  const inclusive = pick([true, false]);

  const opSymbol =
    direction === 'right' ? (inclusive ? '≥' : '>') : inclusive ? '≤' : '<';
  const oppDirSymbol =
    direction === 'right' ? (inclusive ? '≤' : '<') : inclusive ? '≥' : '>';
  const oppIncSymbol =
    direction === 'right' ? (inclusive ? '>' : '≥') : inclusive ? '<' : '≤';

  // Napravi jednostavnu nejednačinu sa koeficijentom k ∈ {2, 3, -2} čije je rešenje x opSymbol x0
  const k = pick([2, 3, -2]);
  const m = pick([-5, -3, -1, 1, 3, 5]);
  const flipMap = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
  const makeIneq = (targetOp, boundary) => {
    const shownOp = k < 0 ? flipMap[targetOp] : targetOp;
    const rhs = k * boundary + m;
    return `${fmtLinearExpr(k, m)} ${shownOp} ${fmtInt(rhs)}`;
  };

  const correctIneq = makeIneq(opSymbol, x0);
  const wrongDirIneq = makeIneq(oppDirSymbol, x0);
  const wrongIncIneq = makeIneq(oppIncSymbol, x0);
  const wrongNegBoundIneq = makeIneq(opSymbol, -x0);

  const candidates = [
    {
      label: `[[${wrongDirIneq}]]`,
      valueKey: `i:${wrongDirIneq}`,
      mistakeNote: `Ova nejednačina daje [[x ${oppDirSymbol} ${fmtInt(x0)}]] (suprotna strana od osenčenog dela na slici!).`
    },
    {
      label: `[[${wrongIncIneq}]]`,
      valueKey: `i:${wrongIncIneq}`,
      mistakeNote: inclusive
        ? `Na slici je PUN kružić iznad [[${fmtInt(x0)}]], što znači [[${opSymbol}]] (uključuje granicu), a ne [[${oppIncSymbol}]].`
        : `Na slici je PRAZAN kružić iznad [[${fmtInt(x0)}]], što znači strogu nejednakost [[${opSymbol}]], a ne [[${oppIncSymbol}]].`
    },
    {
      label: `[[${wrongNegBoundIneq}]]`,
      valueKey: `i:${wrongNegBoundIneq}`,
      mistakeNote: `Ova nejednačina ima granicu u [[${fmtInt(-x0)}]], dok je na brojevnoj pravoj granica u [[${fmtInt(x0)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctIneq}]]`, valueKey: `i:${correctIneq}` },
    candidates
  );

  const min = x0 - 4;
  const max = x0 + 4;

  return {
    id: nextTaskId(TOPIC_3, 'AF-S3-4'),
    topicId: TOPIC_3,
    archetype: 'AF-S3-4',
    kind: 'mc4',
    prompt: 'Koja od ponuđenih nejednačina ima skup rešenja prikazan na brojevnoj pravoj?',
    hint: `Prvo pročitaj sa slike granicu ([[${fmtInt(x0)}]]), stranu osenčenja (${direction === 'right' ? 'udesno' : 'ulevo'}) i da li je kružić ${inclusive ? 'pun (≤ / ≥)' : 'prazan (< / >)'}.`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctIneq,
      unit: ''
    },
    steps: [
      `Sa brojevne prave čitamo: osenčeni su brojevi ${direction === 'right' ? 'desno' : 'levo'} od [[${fmtInt(x0)}]], a kružić je ${inclusive ? 'pun (granica pripada rešenju)' : 'prazan (granica ne pripada rešenju)'}.`,
      `Dakle, prikazani skup rešenja je [[x ${opSymbol} ${fmtInt(x0)}]].`,
      `Rešavanjem nejednačine [[${correctIneq}]]${k < 0 ? ' (uz okretanje znaka pri deljenju sa [[−2]])' : ''} dobijamo tačno [[x ${opSymbol} ${fmtInt(x0)}]].`
    ],
    visual: {
      type: 'inequality-line',
      min,
      max,
      boundary: x0,
      direction,
      inclusive
    },
    meta: { x0, direction, inclusive, opSymbol, k, m }
  };
}

// ============================================================================
// TEMA 4: Sistemi dve linearne jednačine sa dve nepoznate
//         (algebra-funkcije:intermediate:4)
// ============================================================================

const TOPIC_4 = 'algebra-funkcije:intermediate:4';

function buildCleanSystem() {
  const x0 = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5]);
  const y0 = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5].filter((v) => v !== x0 && v !== -x0));
  const method = pick(['opposite', 'substitution']);

  if (method === 'opposite') {
    const TEMPLATES = [
      { a1: 1, b1: 1, a2: 2, b2: -1 },
      { a1: 2, b1: 1, a2: 1, b2: -1 },
      { a1: 3, b1: 2, a2: 1, b2: -2 },
      { a1: 2, b1: 3, a2: 2, b2: -1 },
      { a1: 1, b1: 2, a2: 3, b2: -2 },
      { a1: 3, b1: -1, a2: 2, b2: 1 }
    ];
    const t = pick(TEMPLATES);
    const c1 = t.a1 * x0 + t.b1 * y0;
    const c2 = t.a2 * x0 + t.b2 * y0;
    return {
      method,
      ...t,
      c1,
      c2,
      x0,
      y0,
      eq1: fmtLinEqXY(t.a1, t.b1, c1),
      eq2: fmtLinEqXY(t.a2, t.b2, c2)
    };
  }

  // Metoda zamene: y = kx + m i a2*x + b2*y = c2
  const k = pick([-2, -1, 1, 2, 3]);
  const m = y0 - k * x0;
  const a2 = pick([1, 2, 3]);
  const b2 = pick([-2, -1, 1, 2].filter((b) => a2 + b * k !== 0));
  const c2 = a2 * x0 + b2 * y0;
  return {
    method,
    k,
    m,
    a2,
    b2,
    c2,
    x0,
    y0,
    eq1: `y = ${fmtLinearExpr(k, m)}`,
    eq2: fmtLinEqXY(a2, b2, c2)
  };
}

/**
 * AF-S4-1 (mc4): Rešavanje sistema dve linearne jednačine (uređeni par (x, y)).
 */
function genAFS4_1() {
  const sys = buildCleanSystem();
  const { x0, y0, eq1, eq2 } = sys;
  const fmtPair = (x, y) => `(${fmtInt(x)}, ${fmtInt(y)})`;
  const correctStr = fmtPair(x0, y0);

  const candidates = [
    {
      label: `[[${fmtPair(y0, x0)}]]`,
      valueKey: `p:${y0}:${x0}`,
      mistakeNote: `Zamenjene su koordinate! U uređenom paru [[(x, y)]] prva vrednost je [[x = ${fmtInt(x0)}]], a druga [[y = ${fmtInt(y0)}]].`
    },
    {
      label: `[[${fmtPair(-x0, y0)}]]`,
      valueKey: `p:${-x0}:${y0}`,
      mistakeNote: `Proveri predznak za [[x]] uvrštavanjem para u obe jednačine sistema!`
    },
    {
      label: `[[${fmtPair(x0, -y0)}]]`,
      valueKey: `p:${x0}:${-y0}`,
      mistakeNote: `Proveri predznak za [[y]] uvrštavanjem para u obe jednačine sistema!`
    },
    {
      label: `[[${fmtPair(x0 + 1, y0 - 1)}]]`,
      valueKey: `p:${x0 + 1}:${y0 - 1}`,
      mistakeNote: 'Uređeni par je rešenje sistema samo ako istovremeno zadovoljava OBE jednačine.'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctStr}]]`, valueKey: `p:${x0}:${y0}` },
    candidates
  );

  const steps =
    sys.method === 'opposite'
      ? [
          `Primenjujemo metodu suprotnih koeficijenata na sistem [[${eq1}]] i [[${eq2}]].`,
          `Eliminacijom jedne nepoznate dobijamo [[x = ${fmtInt(x0)}]].`,
          `Uvrštavanjem [[x = ${fmtInt(x0)}]] u prvu jednačinu dobijamo [[y = ${fmtInt(y0)}]].`,
          `Rešenje sistema je uređeni par [[${correctStr}]].`
        ]
      : [
          `Primenjujemo metodu zamene: iz prve jednačine zamenjujemo [[${eq1}]] u drugu jednačinu [[${eq2}]].`,
          `Rešavanjem dobijene jednačine po [[x]] nalazimo [[x = ${fmtInt(x0)}]].`,
          `Vraćamo u prvu jednačinu: [[y = ${fmtInt(y0)}]]. Rešenje je [[${correctStr}]].`
        ];

  return {
    id: nextTaskId(TOPIC_4, 'AF-S4-1'),
    topicId: TOPIC_4,
    archetype: 'AF-S4-1',
    kind: 'mc4',
    prompt: `Koji uređeni par [[(x, y)]] je rešenje sistema jednačina: [[${eq1}]] i [[${eq2}]]?`,
    hint:
      sys.method === 'opposite'
        ? 'Pogledaj koeficijente uz x i y — saberi jednačine (ili jednu pomnoži pogodnim brojem) da se jedna nepoznata potire!'
        : 'U prvoj jednačini je y već izraženo preko x — zameni ga direktno u drugu jednačinu!',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctStr,
      unit: ''
    },
    steps,
    visual: null,
    meta: sys
  };
}

/**
 * AF-S4-2 (num): Reši sistem i izračunaj vrednost izraza (x + y, x − y ili 2x + y).
 */
function genAFS4_2() {
  const sys = buildCleanSystem();
  const { x0, y0, eq1, eq2 } = sys;
  const exprType = pick(['sum', 'diff', 'linComb']);

  let exprLabel;
  let ans;
  let calcStep;

  if (exprType === 'sum') {
    exprLabel = 'x + y';
    ans = x0 + y0;
    calcStep = `[[x + y = ${fmtInt(x0)} + (${fmtInt(y0)}) = ${fmtInt(ans)}]]`;
  } else if (exprType === 'diff') {
    exprLabel = 'x − y';
    ans = x0 - y0;
    calcStep = `[[x − y = ${fmtInt(x0)} − (${fmtInt(y0)}) = ${fmtInt(ans)}]]`;
  } else {
    exprLabel = '2x + y';
    ans = 2 * x0 + y0;
    calcStep = `[[2x + y = 2 · (${fmtInt(x0)}) + (${fmtInt(y0)}) = ${fmtInt(ans)}]]`;
  }

  return {
    id: nextTaskId(TOPIC_4, 'AF-S4-2'),
    topicId: TOPIC_4,
    archetype: 'AF-S4-2',
    kind: 'num',
    prompt: `Ako je [[(x, y)]] rešenje sistema jednačina [[${eq1}]] i [[${eq2}]], izračunaj vrednost izraza [[${exprLabel}]].`,
    hint: `Prvo odredi [[x]] i [[y]] iz sistema, pa pažljivo uvrsti dobijene vrednosti u [[${exprLabel}]].`,
    answer: {
      numericValue: ans,
      display: fmtInt(ans),
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Rešavanjem sistema [[${eq1}]] i [[${eq2}]] dobijamo [[x = ${fmtInt(x0)}]] i [[y = ${fmtInt(y0)}]].`,
      `Uvrstimo u traženi izraz: ${calcStep}.`
    ],
    visual: null,
    meta: { ...sys, exprType, ans }
  };
}

/**
 * AF-S4-3 (mc4): Tekstualni problem koji se rešava sistemom dve linearne jednačine.
 */
function genAFS4_3() {
  const variant = pick(['twoNumbers', 'shopping', 'rectangle']);

  if (variant === 'twoNumbers') {
    const small = randInt(8, 28);
    const diff = randInt(4, 18);
    const large = small + diff;
    const sum = large + small;
    const askLarge = pick([true, false]);
    const ans = askLarge ? large : small;

    const candidates = [
      {
        label: `[[${askLarge ? small : large}]]`,
        valueKey: `n:${askLarge ? small : large}`,
        mistakeNote: `To je ${askLarge ? 'manji' : 'veći'} od dva broja — ponovo pročitaj koji broj se traži!`
      },
      {
        label: `[[${Math.round(sum / 2)}]]`,
        valueKey: `n:${Math.round(sum / 2)}`,
        mistakeNote: 'Deljenje zbira sa 2 daje srednju vrednost, ne jedan od dva različita broja.'
      },
      {
        label: `[[${ans + 2}]]`,
        valueKey: `n:${ans + 2}`,
        mistakeNote: `Proveri sistem: [[x + y = ${sum}]] i [[x − y = ${diff}]].`
      },
      {
        label: `[[${Math.max(1, ans - 2)}]]`,
        valueKey: `n:${Math.max(1, ans - 2)}`,
        mistakeNote: `Proveri sistem: [[x + y = ${sum}]] i [[x − y = ${diff}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ans}]]`, valueKey: `n:${ans}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_4, 'AF-S4-3'),
      topicId: TOPIC_4,
      archetype: 'AF-S4-3',
      kind: 'mc4',
      prompt: `Zbir dva broja je [[${sum}]], a njihova razlika je [[${diff}]]. Koliki je ${askLarge ? 'veći' : 'manji'} od ta dva broja?`,
      hint: `Postavi sistem [[x + y = ${sum}]] i [[x − y = ${diff}]], pa saberi jednačine!`,
      options,
      correctOptionId,
      answer: {
        numericValue: ans,
        display: fmtInt(ans),
        unit: ''
      },
      steps: [
        `Postavljamo sistem: [[x + y = ${sum}]] i [[x − y = ${diff}]].`,
        `Sabiranjem jednačina dobijamo [[2x = ${sum + diff}]] ⇒ [[x = ${large}]].`,
        `Zatim [[y = ${sum} − ${large} = ${small}]]. Traženi ${askLarge ? 'veći' : 'manji'} broj je [[${ans}]].`
      ],
      visual: null,
      meta: { variant, large, small, sum, diff, askLarge, ans }
    };
  }

  if (variant === 'shopping') {
    const priceNotebook = pick([90, 110, 120, 140, 150, 160, 180]);
    const pricePen = pick([40, 50, 60, 70, 80].filter((p) => p !== priceNotebook));
    const nNotebooks = randInt(2, 4);
    const nPens1 = randInt(1, 2);
    const nPens2 = nPens1 + randInt(2, 3);
    const total1 = nNotebooks * priceNotebook + nPens1 * pricePen;
    const total2 = nNotebooks * priceNotebook + nPens2 * pricePen;

    const askNotebook = pick([true, false]);
    const ans = askNotebook ? priceNotebook : pricePen;
    const fmtDin = (v) => `[[${fmtInt(v)}]] dinara`;

    const candidates = [
      {
        label: fmtDin(askNotebook ? pricePen : priceNotebook),
        valueKey: `d:${askNotebook ? pricePen : priceNotebook}`,
        mistakeNote: `To je cena ${askNotebook ? 'jedne olovke' : 'jedne sveske'}, a zadatak traži cenu ${askNotebook ? 'jedne sveske' : 'jedne olovke'}!`
      },
      {
        label: fmtDin(ans + 20),
        valueKey: `d:${ans + 20}`,
        mistakeNote: `Oduzmi prvu jednačinu od druge da najpre dobiješ cenu olovke ([[${pricePen}]] dinara).`
      },
      {
        label: fmtDin(Math.max(10, ans - 20)),
        valueKey: `d:${Math.max(10, ans - 20)}`,
        mistakeNote: `Oduzmi prvu jednačinu od druge da najpre dobiješ cenu olovke ([[${pricePen}]] dinara).`
      },
      {
        label: fmtDin(total2 - total1),
        valueKey: `d:${total2 - total1}`,
        mistakeNote: `Razlika [[${fmtInt(total2 - total1)}]] dinara je cena za [[${nPens2 - nPens1}]] olovke, ne za jednu!`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtDin(ans), valueKey: `d:${ans}` },
      candidates
    );

    const penWord1 = nPens1 === 1 ? 'jedna olovka' : `${nPens1} olovke`;
    const penWord2 = nPens2 <= 4 ? `${nPens2} olovke` : `${nPens2} olovaka`;

    return {
      id: nextTaskId(TOPIC_4, 'AF-S4-3'),
      topicId: TOPIC_4,
      archetype: 'AF-S4-3',
      kind: 'mc4',
      prompt: `[[${nNotebooks}]] sveske i ${penWord1} koštaju ukupno [[${fmtInt(total1)}]] dinara, dok [[${nNotebooks}]] takve sveske i ${penWord2} koštaju [[${fmtInt(total2)}]] dinara. Koliko dinara košta ${askNotebook ? 'jedna sveska' : 'jedna olovka'}?`,
      hint: 'Označi cenu sveske sa x, a olovke sa y. Pošto je broj svezaka isti u obe kupovine, oduzmi prvu jednačinu od druge!',
      options,
      correctOptionId,
      answer: {
        numericValue: ans,
        display: `${fmtInt(ans)} dinara`,
        unit: 'dinara'
      },
      steps: [
        `Sistem jednačina: [[${nNotebooks}x + ${nPens1 === 1 ? '' : nPens1}y = ${fmtInt(total1)}]] i [[${nNotebooks}x + ${nPens2}y = ${fmtInt(total2)}]].`,
        `Oduzimanjem prve jednačine od druge: [[${nPens2 - nPens1}y = ${fmtInt(total2 - total1)}]] ⇒ [[y = ${fmtInt(pricePen)}]] dinara (jedna olovka).`,
        `Uvrštavanjem dobijamo [[${nNotebooks}x = ${fmtInt(total1 - nPens1 * pricePen)}]] ⇒ [[x = ${fmtInt(priceNotebook)}]] dinara (jedna sveska).`
      ],
      visual: null,
      meta: { variant, priceNotebook, pricePen, nNotebooks, nPens1, nPens2, total1, total2, askNotebook, ans }
    };
  }

  // variant === 'rectangle': obim O i razlika stranica d
  const b = randInt(5, 14);
  const d = randInt(3, 9);
  const a = b + d;
  const O = 2 * (a + b);
  const halfO = a + b;
  const askLonger = pick([true, false]);
  const ans = askLonger ? a : b;
  const fmtCm = (v) => `[[${v} cm]]`;

  const candidates = [
    {
      label: fmtCm(askLonger ? b : a),
      valueKey: `cm:${askLonger ? b : a}`,
      mistakeNote: `To je ${askLonger ? 'kraća' : 'duža'} stranica pravougaonika!`
    },
    {
      label: fmtCm(halfO),
      valueKey: `cm:${halfO}`,
      mistakeNote: `[[${halfO} cm]] je poluobim [[a + b]], a ne dužina jedne stranice.`
    },
    {
      label: fmtCm(ans + 2),
      valueKey: `cm:${ans + 2}`,
      mistakeNote: `Iz [[a + b = ${halfO}]] i [[a − b = ${d}]] dobijamo [[a = ${a} cm]] i [[b = ${b} cm]].`
    },
    {
      label: fmtCm(Math.max(1, ans - 2)),
      valueKey: `cm:${Math.max(1, ans - 2)}`,
      mistakeNote: `Iz [[a + b = ${halfO}]] i [[a − b = ${d}]] dobijamo [[a = ${a} cm]] i [[b = ${b} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtCm(ans), valueKey: `cm:${ans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'AF-S4-3'),
    topicId: TOPIC_4,
    archetype: 'AF-S4-3',
    kind: 'mc4',
    prompt: `Obim pravougaonika iznosi [[${O} cm]], a jedna stranica je za [[${d} cm]] duža od druge. Kolika je dužina ${askLonger ? 'duže' : 'kraće'} stranice pravougaonika?`,
    hint: `Obim je [[O = 2(a + b)]], pa je poluobim [[a + b = ${halfO} cm]], a drugi uslov daje [[a − b = ${d} cm]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: ans,
      display: `${ans} cm`,
      unit: 'cm'
    },
    steps: [
      `Iz obima dobijamo [[2(a + b) = ${O}]] ⇒ [[a + b = ${halfO}]].`,
      `Drugi uslov je [[a − b = ${d}]]. Sabiranjem jednačina: [[2a = ${halfO + d}]] ⇒ [[a = ${a} cm]].`,
      `Kraća stranica je [[b = ${halfO} − ${a} = ${b} cm]].`
    ],
    visual: null,
    meta: { variant, a, b, d, O, askLonger, ans }
  };
}

// ============================================================================
// TEMA 5: Linearna funkcija (y = kx + n): grafik, nula, znak, preseci i tok
//         (algebra-funkcije:intermediate:5)
// ============================================================================

const TOPIC_5 = 'algebra-funkcije:intermediate:5';

/**
 * AF-S5-1 (num): Određivanje nule linearne funkcije y = kx + n.
 */
function genAFS5_1() {
  const k = pick([-4, -3, -2, 2, 3, 4]);
  // Nula x0 je ceo broj ili polovinski (kad je |k| paran)
  const useHalf = Math.abs(k) % 2 === 0 && pick([true, false]);
  const x0Doubled = useHalf
    ? pick([-9, -7, -5, -3, -1, 1, 3, 5, 7, 9])
    : pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]) * 2;
  // n = −k * x0 = −(k * x0Doubled) / 2 (uvek tačan ceo broj!)
  const n = -(k * x0Doubled) / 2;
  const funcStr = fmtLinearFunc(k, 1, n);
  const display = fmtHalfFromDoubled(x0Doubled);

  return {
    id: nextTaskId(TOPIC_5, 'AF-S5-1'),
    topicId: TOPIC_5,
    archetype: 'AF-S5-1',
    kind: 'num',
    prompt: `Odredi nulu linearne funkcije [[${funcStr}]].`,
    hint: 'Nula funkcije je vrednost promenljive x za koju je y = 0. Reši jednačinu [[kx + n = 0]].',
    answer: {
      numericValue: { num: x0Doubled, den: 2 },
      display,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Postavljamo [[y = 0]]: [[${fmtLinearExpr(k, n)} = 0]].`,
      `Prebacujemo slobodan član: [[${fmtCoeffVar(k, 'x', true)} = ${fmtInt(-n)}]].`,
      `Delimo sa [[${fmtInt(k)}]]: [[x = ${display}]].`
    ],
    visual: null,
    meta: { k, n, x0Doubled }
  };
}

/**
 * AF-S5-2 (mc4): Tok funkcije (rastuća/opadajuća) + presek sa y-osom, ili pripadnost tačke grafiku.
 */
function genAFS5_2() {
  const variant = pick(['monotonicAndYInt', 'pointOnGraph']);

  if (variant === 'monotonicAndYInt') {
    const k = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
    const n = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const funcStr = fmtLinearFunc(k, 1, n);
    const isInc = k > 0;
    const incWord = isInc ? 'rastuća' : 'opadajuća';
    const oppWord = isInc ? 'opadajuća' : 'rastuća';

    const correctLabel = `Funkcija je ${incWord}, a grafik seče [[y]]-osu u tački [[(0, ${fmtInt(n)})]]`;

    const candidates = [
      {
        label: `Funkcija je ${oppWord}, a grafik seče [[y]]-osu u tački [[(0, ${fmtInt(n)})]]`,
        valueKey: 'wrongDir',
        mistakeNote: `Tok određuje koeficijent [[k = ${fmtInt(k)}]]: pošto je [[k ${isInc ? '> 0' : '< 0'}]], funkcija je ${incWord}!`
      },
      {
        label: `Funkcija je ${incWord}, a grafik seče [[y]]-osu u tački [[(${fmtInt(n)}, 0)]]`,
        valueKey: 'swappedInt',
        mistakeNote: `Tačke na [[y]]-osi imaju prvu koordinatu [[x = 0]], pa je presek [[(0, ${fmtInt(n)})]], a ne [[(${fmtInt(n)}, 0)]].`
      },
      {
        label: `Funkcija je ${oppWord}, a grafik seče [[y]]-osu u tački [[(0, ${fmtInt(-n)})]]`,
        valueKey: 'wrongBoth',
        mistakeNote: `Slobodan član [[n = ${fmtInt(n)}]] direktno daje presek sa [[y]]-osom [[(0, ${fmtInt(n)})]], a znak od [[k = ${fmtInt(k)}]] određuje tok.`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: 'correct' },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_5, 'AF-S5-2'),
      topicId: TOPIC_5,
      archetype: 'AF-S5-2',
      kind: 'mc4',
      prompt: `Data je linearna funkcija [[${funcStr}]]. Koja od sledećih tvrdnji je tačna?`,
      hint: 'U zapisu [[y = kx + n]], znak broja k pokazuje da li je funkcija rastuća (k > 0) ili opadajuća (k < 0), a n daje presek sa y-osom [[(0, n)]].',
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `${incWord}, (0, ${fmtInt(n)})`,
        unit: ''
      },
      steps: [
        `Koeficijent pravca je [[k = ${fmtInt(k)} ${isInc ? '> 0' : '< 0'}]], pa je funkcija ${incWord}.`,
        `Za [[x = 0]] dobijamo [[y = ${fmtInt(n)}]], pa grafik seče [[y]]-osu u tački [[(0, ${fmtInt(n)})]].`
      ],
      visual: null,
      meta: { variant, k, n, isInc }
    };
  }

  // variant === 'pointOnGraph': koja tačka pripada grafiku y = kx + n?
  const k = pick([-3, -2, -1, 1, 2, 3]);
  const n = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
  const xPt = pick([-3, -2, -1, 1, 2, 3]);
  const yPt = k * xPt + n;
  const funcStr = fmtLinearFunc(k, 1, n);

  const fmtPt = (x, y) => `(${fmtInt(x)}, ${fmtInt(y)})`;
  const correctStr = fmtPt(xPt, yPt);

  // Distraktori koji sigurno NE zadovoljavaju y = kx + n (sa zagarantovano različitim rezervama)
  const rawWrongs = [
    { x: yPt, y: xPt, note: 'Pazi na redosled koordinata: prva koordinata je [[x]], a druga [[y]]!' },
    { x: xPt, y: k * xPt - n, note: `Proveri znak slobodnog člana [[n = ${fmtInt(n)}]] pri uvrštavanju [[x = ${fmtInt(xPt)}]].` },
    { x: xPt, y: -k * xPt + n, note: `Proveri znak koeficijenta [[k = ${fmtInt(k)}]] pri uvrštavanju [[x = ${fmtInt(xPt)}]].` },
    { x: xPt, y: yPt + 2, note: `Za [[x = ${fmtInt(xPt)}]] dobijamo [[y = ${fmtInt(yPt)}]], a ne [[${fmtInt(yPt + 2)}]].` },
    { x: xPt + 1, y: yPt, note: `Za [[x = ${fmtInt(xPt + 1)}]] vrednost funkcije je [[${fmtInt(k * (xPt + 1) + n)}]].` },
    { x: xPt, y: yPt - 2, note: `Za [[x = ${fmtInt(xPt)}]] dobijamo [[y = ${fmtInt(yPt)}]], a ne [[${fmtInt(yPt - 2)}]].` },
    { x: xPt - 1, y: yPt, note: `Za [[x = ${fmtInt(xPt - 1)}]] vrednost funkcije je [[${fmtInt(k * (xPt - 1) + n)}]].` },
    { x: xPt, y: yPt + 3, note: `Za [[x = ${fmtInt(xPt)}]] dobijamo [[y = ${fmtInt(yPt)}]], a ne [[${fmtInt(yPt + 3)}]].` }
  ].filter((w) => w.y !== k * w.x + n);

  const candidates = rawWrongs.map((w) => ({
    label: `[[${fmtPt(w.x, w.y)}]]`,
    valueKey: `pt:${w.x}:${w.y}`,
    mistakeNote: w.note
  }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctStr}]]`, valueKey: `pt:${xPt}:${yPt}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'AF-S5-2'),
    topicId: TOPIC_5,
    archetype: 'AF-S5-2',
    kind: 'mc4',
    prompt: `Koja od sledećih tačaka pripada grafiku linearne funkcije [[${funcStr}]]?`,
    hint: 'Tačka [[(x, y)]] pripada grafiku ako se zamenom njene x-koordinate u formulu dobije tačno njena y-koordinata.',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctStr,
      unit: ''
    },
    steps: [
      `Uvrstimo [[x = ${fmtInt(xPt)}]] u formulu [[${funcStr}]]:`,
      `[[y = ${fmtInt(k)} · (${fmtInt(xPt)}) ${fmtConstTerm(n)} = ${fmtInt(yPt)}]].`,
      `Dakle, tačka [[${correctStr}]] pripada grafiku funkcije.`
    ],
    visual: null,
    meta: { variant, k, n, xPt, yPt }
  };
}

/**
 * AF-S5-3 (mc4, sa SVG coordinate-plane): Određivanje jednačine y = kx + n sa grafika!
 */
function genAFS5_3() {
  // Čisti parovi (kNum, kDen, n) tako da su oba preseka i bar 3 celobrojne tačke jasno vidljive u [-5, 5]×[-5, 5]
  const CASES = [
    { kNum: 1, kDen: 1, n: 2 },
    { kNum: 1, kDen: 1, n: -3 },
    { kNum: -1, kDen: 1, n: 3 },
    { kNum: -1, kDen: 1, n: -2 },
    { kNum: 2, kDen: 1, n: 2 },
    { kNum: 2, kDen: 1, n: -2 },
    { kNum: 2, kDen: 1, n: -4 },
    { kNum: -2, kDen: 1, n: 4 },
    { kNum: -2, kDen: 1, n: 2 },
    { kNum: -2, kDen: 1, n: -2 },
    { kNum: 1, kDen: 2, n: 1 },
    { kNum: 1, kDen: 2, n: -2 },
    { kNum: -1, kDen: 2, n: 2 },
    { kNum: -1, kDen: 2, n: -1 }
  ];

  const c = pick(CASES);
  const { kNum, kDen, n } = c;
  const correctFunc = fmtLinearFunc(kNum, kDen, n);
  const xInt = -(n * kDen) / kNum; // tačan ceo broj za sve slučajeve iz CASES!

  const wrongFlipK = fmtLinearFunc(-kNum, kDen, n);
  const wrongFlipN = fmtLinearFunc(kNum, kDen, -n);
  const wrongFlipBoth = fmtLinearFunc(-kNum, kDen, -n);
  const wrongSwap = kDen === 1 && n !== kNum ? fmtLinearFunc(n, 1, kNum) : fmtLinearFunc(kNum * 2, 1, n);

  const candidates = [
    {
      label: `[[${wrongFlipK}]]`,
      valueKey: `fn:${wrongFlipK}`,
      mistakeNote: `Pogledaj tok prave sleva nadesno: prava ${kNum > 0 ? 'RASTE (k > 0)' : 'OPADA (k < 0)'}!`
    },
    {
      label: `[[${wrongFlipN}]]`,
      valueKey: `fn:${wrongFlipN}`,
      mistakeNote: `Prava seče [[y]]-osu u tački [[(0, ${fmtInt(n)})]], pa je [[n = ${fmtInt(n)}]], a ne [[${fmtInt(-n)}]].`
    },
    {
      label: `[[${wrongFlipBoth}]]`,
      valueKey: `fn:${wrongFlipBoth}`,
      mistakeNote: `Proveri i presek sa [[y]]-osom [[(0, ${fmtInt(n)})]] i smer rasta/opadanja prave.`
    },
    {
      label: `[[${wrongSwap}]]`,
      valueKey: `fn:${wrongSwap}`,
      mistakeNote: `Proveri uvrštavanjem tačke preseka sa [[x]]-osom [[(${fmtInt(xInt)}, 0)]] u formulu!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${correctFunc}]]`, valueKey: `fn:${correctFunc}` },
    candidates
  );

  const visual = buildClippedLineVisual(kNum, kDen, n, 5);
  // Istakni preseke na rešenju preko tačaka sa oznakama? Zadrži čist grafik bez curenja
  return {
    id: nextTaskId(TOPIC_5, 'AF-S5-3'),
    topicId: TOPIC_5,
    archetype: 'AF-S5-3',
    kind: 'mc4',
    prompt: 'Koja linearna funkcija je predstavljena nacrtanom pravom u koordinatnom sistemu?',
    hint: `Prvo očitaj presek prave sa [[y]]-osom (to daje [[n]]), a zatim proveri da li prava raste ili opada i koliko se [[y]] promeni kada [[x]] poraste za [[${kDen}]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: correctFunc,
      unit: ''
    },
    steps: [
      `Prava seče [[y]]-osu u tački [[(0, ${fmtInt(n)})]], odakle sledi [[n = ${fmtInt(n)}]].`,
      `Prava takođe prolazi kroz tačku [[(${fmtInt(xInt)}, 0)]] i ${kNum > 0 ? 'raste' : 'opada'} sleva nadesno.`,
      `Nagib je [[k = (0 − (${fmtInt(n)})) / (${fmtInt(xInt)} − 0) = ${kDen === 1 ? fmtInt(kNum) : `${kNum < 0 ? '−' : ''}${Math.abs(kNum)}/${kDen}`}]], pa je funkcija [[${correctFunc}]].`
    ],
    visual,
    meta: { kNum, kDen, n, xInt }
  };
}

/**
 * AF-S5-4 (num, sa SVG coordinate-plane): Površina trougla sa koordinatnim osama ili čitanje nule sa grafika!
 */
function genAFS5_4() {
  const CASES = [
    // (kNum, kDen, n) -> xInt = -(n*kDen)/kNum, oba u [-4, 4] \ {0}
    { kNum: 1, kDen: 1, n: 3 },
    { kNum: 1, kDen: 1, n: -4 },
    { kNum: -1, kDen: 1, n: 4 },
    { kNum: -1, kDen: 1, n: -3 },
    { kNum: 2, kDen: 1, n: 4 },
    { kNum: 2, kDen: 1, n: -4 },
    { kNum: -2, kDen: 1, n: 4 },
    { kNum: -2, kDen: 1, n: -4 },
    { kNum: 1, kDen: 2, n: 2 },
    { kNum: -1, kDen: 2, n: 2 },
    { kNum: 1, kDen: 2, n: -2 },
    { kNum: -1, kDen: 2, n: -2 }
  ];

  const c = pick(CASES);
  const { kNum, kDen, n } = c;
  const xInt = -(n * kDen) / kNum;
  const variant = pick(['triangleArea', 'triangleArea', 'readZero']);
  const visual = buildClippedLineVisual(kNum, kDen, n, 5);

  if (variant === 'triangleArea') {
    const a = Math.abs(xInt);
    const b = Math.abs(n);
    const areaDoubled = a * b; // P = (a * b) / 2
    const areaDisplay = fmtHalfFromDoubled(areaDoubled);

    return {
      id: nextTaskId(TOPIC_5, 'AF-S5-4'),
      topicId: TOPIC_5,
      archetype: 'AF-S5-4',
      kind: 'num',
      prompt:
        'Izračunaj površinu trougla (u kvadratnim jedinicama) koji nacrtani grafik linearne funkcije obrazuje sa koordinatnim osama.',
      hint: 'Trougao je pravougli! Očitaj dužine njegovih kateta na x-osi i y-osi (uzmi pozitivne dužine) i primeni [[P = (a · b) / 2]].',
      answer: {
        numericValue: { num: areaDoubled, den: 2 },
        display: areaDisplay,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Grafik seče [[x]]-osu u tački [[(${fmtInt(xInt)}, 0)]] i [[y]]-osu u tački [[(0, ${fmtInt(n)})]].`,
        `Dužine kateta pravouglog trougla su [[a = |${fmtInt(xInt)}| = ${a}]] i [[b = |${fmtInt(n)}| = ${b}]].`,
        `Površina pravouglog trougla je [[P = (${a} · ${b}) / 2 = ${areaDisplay}]].`
      ],
      visual,
      meta: { variant, kNum, kDen, n, xInt, areaDoubled }
    };
  }

  // variant === 'readZero': očitaj nulu funkcije sa grafika
  return {
    id: nextTaskId(TOPIC_5, 'AF-S5-4'),
    topicId: TOPIC_5,
    archetype: 'AF-S5-4',
    kind: 'num',
    prompt: 'Očitaj sa grafika nulu prikazane linearne funkcije (x-koordinatu preseka prave sa x-osom).',
    hint: 'Pogledaj u kojoj tački nacrtana crvena prava seče horizontalnu x-osu.',
    answer: {
      numericValue: xInt,
      display: fmtInt(xInt),
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Nula funkcije je [[x]]-koordinata tačke u kojoj grafik seče [[x]]-osu (gde je [[y = 0]]).`,
      `Sa grafika direktno očitavamo presek [[(${fmtInt(xInt)}, 0)]], pa je nula funkcije [[x = ${fmtInt(xInt)}]].`
    ],
    visual,
    meta: { variant, kNum, kDen, n, xInt }
  };
}

// ============================================================================
// IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA ZA MA.2.2
// ============================================================================

export const ALGEBRA_INTERMEDIATE_GENERATORS = {
  [TOPIC_1]: [
    { id: 'AF-S1-1', archetype: 'AF-S1-1', kind: 'mc4', generate: genAFS1_1 },
    { id: 'AF-S1-2', archetype: 'AF-S1-2', kind: 'mc4', generate: genAFS1_2 },
    { id: 'AF-S1-3', archetype: 'AF-S1-3', kind: 'mc4', generate: genAFS1_3 },
    { id: 'AF-S1-4', archetype: 'AF-S1-4', kind: 'num', generate: genAFS1_4 }
  ],
  [TOPIC_2]: [
    { id: 'AF-S2-1', archetype: 'AF-S2-1', kind: 'mc4', generate: genAFS2_1 },
    { id: 'AF-S2-2', archetype: 'AF-S2-2', kind: 'mc4', generate: genAFS2_2 },
    { id: 'AF-S2-3', archetype: 'AF-S2-3', kind: 'mc4', generate: genAFS2_3 }
  ],
  [TOPIC_3]: [
    { id: 'AF-S3-1', archetype: 'AF-S3-1', kind: 'num', generate: genAFS3_1 },
    { id: 'AF-S3-2', archetype: 'AF-S3-2', kind: 'num', generate: genAFS3_2 },
    { id: 'AF-S3-3', archetype: 'AF-S3-3', kind: 'mc4', generate: genAFS3_3 },
    { id: 'AF-S3-4', archetype: 'AF-S3-4', kind: 'mc4', generate: genAFS3_4 }
  ],
  [TOPIC_4]: [
    { id: 'AF-S4-1', archetype: 'AF-S4-1', kind: 'mc4', generate: genAFS4_1 },
    { id: 'AF-S4-2', archetype: 'AF-S4-2', kind: 'num', generate: genAFS4_2 },
    { id: 'AF-S4-3', archetype: 'AF-S4-3', kind: 'mc4', generate: genAFS4_3 }
  ],
  [TOPIC_5]: [
    { id: 'AF-S5-1', archetype: 'AF-S5-1', kind: 'num', generate: genAFS5_1 },
    { id: 'AF-S5-2', archetype: 'AF-S5-2', kind: 'mc4', generate: genAFS5_2 },
    { id: 'AF-S5-3', archetype: 'AF-S5-3', kind: 'mc4', generate: genAFS5_3 },
    { id: 'AF-S5-4', archetype: 'AF-S5-4', kind: 'num', generate: genAFS5_4 }
  ]
};

export const ALL_ALGEBRA_INTERMEDIATE_GENERATORS = Object.values(
  ALGEBRA_INTERMEDIATE_GENERATORS
).flat();

export function registerAlgebraIntermediateTasks() {
  for (const [topicId, generators] of Object.entries(ALGEBRA_INTERMEDIATE_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}
