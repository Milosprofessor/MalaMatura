/**
 * Faza 2 — Matematički generatori za oblast:
 * Algebra i funkcije — Osnovni nivo (MA.1.2)
 *
 * Pokriva svih 5 tema (algebra-funkcije:basic:1 .. 5) i svih 18 pedagoških arhetipova
 * (12 mc4 + 6 num, od čega 8 sa strukturiranim SVG visual objektima).
 * Čist ES modul bez spoljnih zavisnosti, bez eval/innerHTML.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), superskripti (x², x³) i [[...]] zaštita za ćirilicu.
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
 * Formatira koordinate tačke u srpskoj notaciji: (x, y) sa pravim minusom.
 */
function fmtPoint(x, y) {
  return `(${fmtInt(x)}, ${fmtInt(y)})`;
}

/**
 * Zaokružuje koordinatu bez -0 i bez float repova.
 */
function cleanCoord(val) {
  const rounded = Math.round(val * 1e6) / 1e6;
  return Object.is(rounded, -0) || Math.abs(rounded) < 1e-9 ? 0 : rounded;
}

/* ============================================================================
 * KANONSKI ENGINE ZA MONOME I POLINOME
 * Garantuje da nikad nema 1x, −1x, 0x, + 0, − 0, + −, − −, ASCII -, *, ^
 * i omogućava poređenje opcija po algebarskoj ekvivalenciji (polynomialKey).
 * ============================================================================ */

const POLY_ORDER = [
  { key: 'x4', symbol: 'x⁴' },
  { key: 'x3', symbol: 'x³' },
  { key: 'x2', symbol: 'x²' },
  { key: 'xy', symbol: 'xy' },
  { key: 'x', symbol: 'x' },
  { key: 'y', symbol: 'y' },
  { key: 'c', symbol: '' }
];

const EXP_TO_KEY = {
  0: 'c',
  1: 'x',
  2: 'x2',
  3: 'x3',
  4: 'x4'
};

const EXP_TO_SYMBOL = {
  0: '',
  1: 'x',
  2: 'x²',
  3: 'x³',
  4: 'x⁴'
};

/**
 * Vraća kanonski ključ polinoma na osnovu nenultih koeficijenata.
 * Dva algebarski ekvivalentna polinoma uvek imaju identičan ključ.
 */
function polynomialKey(termsMap) {
  const parts = [];
  for (const { key } of POLY_ORDER) {
    const raw = termsMap[key] || 0;
    const coeff = Object.is(raw, -0) || raw === 0 ? 0 : Math.trunc(raw);
    if (coeff !== 0) {
      parts.push(`${key}:${coeff}`);
    }
  }
  return parts.length > 0 ? parts.join('|') : '0';
}

/**
 * Formatira polinom u kanonskom poretku sa pravim minusom (−) i superskriptima.
 */
function formatPolynomial(termsMap) {
  const chunks = [];
  for (const { key, symbol } of POLY_ORDER) {
    const raw = termsMap[key] || 0;
    const coeff = Object.is(raw, -0) || raw === 0 ? 0 : Math.trunc(raw);
    if (coeff === 0) continue;

    const absC = Math.abs(coeff);
    const termBody = symbol === '' ? fmtInt(absC) : absC === 1 ? symbol : `${fmtInt(absC)}${symbol}`;

    if (chunks.length === 0) {
      chunks.push(coeff < 0 ? `−${termBody}` : termBody);
    } else {
      chunks.push(`${coeff > 0 ? ' + ' : ' − '}${termBody}`);
    }
  }
  return chunks.length > 0 ? chunks.join('') : '0';
}

/**
 * Formatira nesređeni niz članova [{ coeff, symbol }, ...] bez 1x, −1x, 0x i duplih znakova.
 */
function formatRawTermList(terms) {
  const chunks = [];
  for (const item of terms) {
    const coeff = Object.is(item.coeff, -0) || item.coeff === 0 ? 0 : Math.trunc(item.coeff);
    if (coeff === 0) continue;
    const symbol = item.symbol || '';
    const absC = Math.abs(coeff);
    const termBody = symbol === '' ? fmtInt(absC) : absC === 1 ? symbol : `${fmtInt(absC)}${symbol}`;

    if (chunks.length === 0) {
      chunks.push(coeff < 0 ? `−${termBody}` : termBody);
    } else {
      chunks.push(`${coeff > 0 ? ' + ' : ' − '}${termBody}`);
    }
  }
  return chunks.length > 0 ? chunks.join('') : '0';
}

/**
 * Formatira pojedinačni monom a·x^exp.
 */
function formatMonomial(coeff, exp) {
  const key = EXP_TO_KEY[exp];
  return formatPolynomial({ [key]: coeff });
}

/**
 * Gradi tačno 4 jedinstvene opcije (a, b, c, d) za mc4 zadatak.
 * Garantuje jedinstvenost i po valueKey (npr. kanonska mapa polinoma ili tačna vrednost) i po tekstu (label).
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
 * Tačno odseca pravu A·x + B·y = C na pravougaonik [minX, maxX] × [minY, maxY].
 * Vraća { x1, y1, x2, y2 } (dve tačke na ivicama okvira) za besprekorno SVG crtanje.
 */
function clipLineToBox(A, B, C, minX, maxX, minY, maxY) {
  const eps = 1e-9;
  const candidates = [];

  if (Math.abs(B) > eps) {
    const yAtMinX = (C - A * minX) / B;
    if (yAtMinX >= minY - eps && yAtMinX <= maxY + eps) {
      candidates.push({ x: minX, y: Math.max(minY, Math.min(maxY, yAtMinX)) });
    }
    const yAtMaxX = (C - A * maxX) / B;
    if (yAtMaxX >= minY - eps && yAtMaxX <= maxY + eps) {
      candidates.push({ x: maxX, y: Math.max(minY, Math.min(maxY, yAtMaxX)) });
    }
  }

  if (Math.abs(A) > eps) {
    const xAtMinY = (C - B * minY) / A;
    if (xAtMinY >= minX - eps && xAtMinY <= maxX + eps) {
      candidates.push({ x: Math.max(minX, Math.min(maxX, xAtMinY)), y: minY });
    }
    const xAtMaxY = (C - B * maxY) / A;
    if (xAtMaxY >= minX - eps && xAtMaxY <= maxX + eps) {
      candidates.push({ x: Math.max(minX, Math.min(maxX, xAtMaxY)), y: maxY });
    }
  }

  // Ukloni duplikate (npr. kad prava prolazi tačno kroz ugao okvira)
  const unique = [];
  for (const pt of candidates) {
    const isDup = unique.some(
      (u) => Math.abs(u.x - pt.x) < 1e-6 && Math.abs(u.y - pt.y) < 1e-6
    );
    if (!isDup) {
      unique.push({ x: cleanCoord(pt.x), y: cleanCoord(pt.y) });
    }
  }

  unique.sort((p1, p2) => (p1.x !== p2.x ? p1.x - p2.x : p1.y - p2.y));

  if (unique.length < 2) {
    throw new Error('clipLineToBox: prava ne seče zadati pravougaonik u dve tačke.');
  }

  const first = unique[0];
  const last = unique[unique.length - 1];
  return {
    x1: first.x,
    y1: first.y,
    x2: last.x,
    y2: last.y
  };
}

/**
 * Nalazi sve celobrojne tačke na pravoj A·x + B·y = C unutar [minX, maxX] × [minY, maxY].
 */
function integerLinePointsInBox(A, B, C, minX, maxX, minY, maxY) {
  const pts = [];
  for (let x = minX; x <= maxX; x += 1) {
    for (let y = minY; y <= maxY; y += 1) {
      if (A * x + B * y === C) {
        pts.push({ x, y });
      }
    }
  }
  return pts;
}

/* ============================================================================
 * TEMA 1 (algebra-funkcije:basic:1)
 * Izračunavanje brojne vrednosti jednostavnih algebarskih izraza
 * ============================================================================ */

const TOPIC_1 = 'algebra-funkcije:basic:1';
const NONZERO_12 = [-12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const NONZERO_10 = [-10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const NONZERO_9 = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const NONZERO_5 = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
const NEG_6 = [-6, -5, -4, -3, -2, -1];
const POS_2_6 = [2, 3, 4, 5, 6];

// AF-B1-1 (num): Linearni izraz ax + b ili b − ax za x = x₀ (≥60% negativno x₀)
function genB1_1() {
  const a = randInt(2, 6);
  const b = pick(NONZERO_12);
  const x0 = Math.random() < 0.65 ? pick(NEG_6) : pick(POS_2_6);
  const useSubForm = Math.random() < 0.5;

  if (!useSubForm) {
    // Forma: ax + b
    const expr = formatPolynomial({ x: a, c: b });
    const prod = a * x0;
    const ans = prod + b;
    const bTail = b > 0 ? `+ ${fmtInt(b)}` : `− ${fmtInt(Math.abs(b))}`;

    return {
      id: nextTaskId(TOPIC_1, 'AF-B1-1'),
      topicId: TOPIC_1,
      archetype: 'AF-B1-1',
      kind: 'num',
      prompt: `Izračunaj brojnu vrednost izraza [[${expr}]] za [[x = ${fmtInt(x0)}]].`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(ans),
        numericValue: ans,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: `Zameni [[x]] brojem [[${fmtInt(x0)}]] (negativan broj stavi u zagradu), prvo pomnoži, pa zatim saberi ili oduzmi.`,
      steps: [
        `U izraz [[${expr}]] zamenimo [[x = ${fmtInt(x0)}]]: [[${a} · ${fmtAfterOp(x0)} ${bTail}]].`,
        `Prvo izračunamo proizvod: [[${a} · ${fmtAfterOp(x0)} = ${fmtInt(prod)}]].`,
        `Zatim dovršimo račun: [[${fmtInt(prod)} ${bTail} = ${fmtInt(ans)}]].`
      ]
    };
  }

  // Forma: b − ax
  const expr = `${fmtInt(b)} − ${a}x`;
  const prod = a * x0;
  const ans = b - prod;
  const finalStep =
    prod < 0
      ? `Oduzimanje negativnog broja postaje sabiranje: [[${fmtInt(b)} − (${fmtInt(prod)}) = ${fmtInt(b)} + ${fmtInt(Math.abs(prod))} = ${fmtInt(ans)}]].`
      : `Na kraju oduzmemo: [[${fmtInt(b)} − ${fmtInt(prod)} = ${fmtInt(ans)}]].`;

  return {
    id: nextTaskId(TOPIC_1, 'AF-B1-1'),
    topicId: TOPIC_1,
    archetype: 'AF-B1-1',
    kind: 'num',
    prompt: `Izračunaj brojnu vrednost izraza [[${expr}]] za [[x = ${fmtInt(x0)}]].`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(ans),
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Zameni [[x = ${fmtInt(x0)}]], prvo izračunaj proizvod [[${a} · ${fmtAfterOp(x0)}]], pa pazi na predznak pri oduzimanju.`,
    steps: [
      `U izraz [[${expr}]] zamenimo [[x = ${fmtInt(x0)}]]: [[${fmtInt(b)} − ${a} · ${fmtAfterOp(x0)}]].`,
      `Prvo izračunamo proizvod: [[${a} · ${fmtAfterOp(x0)} = ${fmtInt(prod)}]].`,
      finalStep
    ]
  };
}

// AF-B1-2 (mc4): Izraz sa dve promenljive ax − by za x = x₀, y = y₀ < 0
function genB1_2() {
  const a = randInt(2, 5);
  let b = randInt(2, 5);
  while (b === a) b = randInt(2, 5);

  const x0 = pick(NONZERO_5);
  const y0 = -randInt(1, 5); // strogo negativno y₀ < 0

  const ax = a * x0;
  const by = b * y0; // strogo negativno
  const correct = ax - by;

  const dForgotDoubleMinus = ax + by;
  const dSwappedVars = a * y0 - b * x0;
  const dWrongFirstSign = -ax - by;

  const expr = `${a}x − ${b}y`;

  const candidates = [
    {
      label: `[[${fmtInt(dForgotDoubleMinus)}]]`,
      valueKey: dForgotDoubleMinus,
      mistakeNote: `Pazi na dupli minus! Pošto je [[y = ${fmtInt(y0)}]], dobijamo [[− ${b} · (${fmtInt(y0)}) = +${fmtInt(Math.abs(by))}]], a ne [[${fmtInt(by)}]].`
    },
    {
      label: `[[${fmtInt(dSwappedVars)}]]`,
      valueKey: dSwappedVars,
      mistakeNote: `Proveri koju vrednost menjaš za koje slovo: [[x = ${fmtInt(x0)}]] ide uz [[${a}]], a [[y = ${fmtInt(y0)}]] ide uz [[${b}]].`
    },
    {
      label: `[[${fmtInt(dWrongFirstSign)}]]`,
      valueKey: dWrongFirstSign,
      mistakeNote: `Proveri predznak prvog proizvoda: [[${a} · ${fmtAfterOp(x0)} = ${fmtInt(ax)}]].`
    },
    {
      label: `[[${fmtInt(-correct)}]]`,
      valueKey: -correct,
      mistakeNote: `Dobra je brojna vrednost, ali predznak je suprotan — proveri sabiranje [[${fmtInt(ax)} + ${fmtInt(Math.abs(by))}]].`
    },
    {
      label: `[[${fmtInt(correct + b)}]]`,
      valueKey: correct + b,
      mistakeNote: `Proveri množenje i sabiranje: [[${fmtInt(ax)} + ${fmtInt(Math.abs(by))} = ${fmtInt(correct)}]].`
    },
    {
      label: `[[${fmtInt(correct - b)}]]`,
      valueKey: correct - b,
      mistakeNote: `Proveri množenje i sabiranje: [[${fmtInt(ax)} + ${fmtInt(Math.abs(by))} = ${fmtInt(correct)}]].`
    },
    {
      label: `[[${fmtInt(correct + 2)}]]`,
      valueKey: correct + 2,
      mistakeNote: `Izračunaj pažljivo oba proizvoda: [[${fmtInt(ax)} − (${fmtInt(by)}) = ${fmtInt(correct)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(correct)}]]`, valueKey: correct },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'AF-B1-2'),
    topicId: TOPIC_1,
    archetype: 'AF-B1-2',
    kind: 'mc4',
    prompt: `Izračunaj vrednost izraza [[${expr}]] ako je [[x = ${fmtInt(x0)}]] i [[y = ${fmtInt(y0)}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${fmtInt(correct)}]]`,
      numericValue: correct,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Negativne brojeve pri zameni obavezno stavi u zagradu i zapamti da minus puta minus daje plus.',
    steps: [
      `Zamenimo [[x = ${fmtInt(x0)}]] i [[y = ${fmtInt(y0)}]]: [[${a} · ${fmtAfterOp(x0)} − ${b} · (${fmtInt(y0)})]].`,
      `Izračunamo oba proizvoda: [[${a} · ${fmtAfterOp(x0)} = ${fmtInt(ax)}]] i [[${b} · (${fmtInt(y0)}) = ${fmtInt(by)}]].`,
      `Oduzimamo negativan broj: [[${fmtInt(ax)} − (${fmtInt(by)}) = ${fmtInt(ax)} + ${fmtInt(Math.abs(by))} = ${fmtInt(correct)}]].`
    ]
  };
}

// AF-B1-3 (mc4): Kvadrat negativnog broja x² + c za x = −k (nikad dvosmisleno −x²)
function genB1_3() {
  const k = pick([3, 4, 5, 6]);
  const x0 = -k;
  const c = pick(NONZERO_10);

  const expr = formatPolynomial({ x2: 1, c });
  const kSq = k * k;
  const correct = kSq + c;
  const dNegSq = -kSq + c;
  const dNegDouble = -2 * k + c;
  const dPosDouble = 2 * k + c;

  const cTail = c > 0 ? `+ ${fmtInt(c)}` : `− ${fmtInt(Math.abs(c))}`;

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(correct)}]]`, valueKey: correct },
    [
      {
        label: `[[${fmtInt(dNegSq)}]]`,
        valueKey: dNegSq,
        mistakeNote: `Kvadrat negativnog broja je uvek pozitivan: [[(${fmtInt(x0)})² = (${fmtInt(x0)}) · (${fmtInt(x0)}) = ${kSq}]], a ne [[−${kSq}]].`
      },
      {
        label: `[[${fmtInt(dNegDouble)}]]`,
        valueKey: dNegDouble,
        mistakeNote: `Kvadriranje znači množenje broja samim sobom ([[(${fmtInt(x0)}) · (${fmtInt(x0)}) = ${kSq}]]), a ne množenje sa [[2]].`
      },
      {
        label: `[[${fmtInt(dPosDouble)}]]`,
        valueKey: dPosDouble,
        mistakeNote: `[[x²]] znači [[x · x]], a ne [[2 · |x|]]. Kvadrat broja [[${fmtInt(x0)}]] je [[${kSq}]], a ne [[${2 * k}]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_1, 'AF-B1-3'),
    topicId: TOPIC_1,
    archetype: 'AF-B1-3',
    kind: 'mc4',
    prompt: `Izračunaj brojnu vrednost izraza [[${expr}]] za [[x = ${fmtInt(x0)}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[${fmtInt(correct)}]]`,
      numericValue: correct,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Kada menjaš negativan broj u [[x²]], obavezno ga stavi u zagradu: [[(${fmtInt(x0)})² = (${fmtInt(x0)}) · (${fmtInt(x0)})]].`,
    steps: [
      `Zamenimo [[x = ${fmtInt(x0)}]] u zagradu: [[(${fmtInt(x0)})² ${cTail}]].`,
      `Izračunamo kvadrat: [[(${fmtInt(x0)})² = (${fmtInt(x0)}) · (${fmtInt(x0)}) = ${kSq}]].`,
      `Dovršimo račun: [[${kSq} ${cTail} = ${fmtInt(correct)}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 2 (algebra-funkcije:basic:2)
 * Sređivanje monoma i sabiranje i oduzimanje polinoma
 * ============================================================================ */

const TOPIC_2 = 'algebra-funkcije:basic:2';

// AF-B2-1 (mc4): Svođenje sličnih monoma (60% ax + b + cx + d, 40% ax + by + cx + dy)
function genB2_1() {
  const twoVars = Math.random() < 0.4;

  if (!twoVars) {
    // ax + b + cx + d -> Px + Q
    let a, b, c, d, P, Q;
    do {
      a = pick(NONZERO_9);
      b = pick(NONZERO_9);
      c = pick(NONZERO_9);
      d = pick(NONZERO_9);
      P = a + c;
      Q = b + d;
    } while (
      P === 0 ||
      Q === 0 ||
      P + Q === 0 ||
      (a > 0 && b > 0 && c > 0 && d > 0) // obezbedi bar jedan minus radi vežbe predznaka
    );

    const rawExpr = formatRawTermList([
      { coeff: a, symbol: 'x' },
      { coeff: b, symbol: '' },
      { coeff: c, symbol: 'x' },
      { coeff: d, symbol: '' }
    ]);

    const correctPoly = { x: P, c: Q };
    const correctLabel = `[[${formatPolynomial(correctPoly)}]]`;
    const correctKey = polynomialKey(correctPoly);

    const candPolys = [
      {
        poly: { x: P + Q },
        note: `Ne smeju se sabirati neslični članovi! [[${formatPolynomial({ x: P })}]] ima promenljivu [[x]], dok je [[${fmtInt(Q)}]] slobodan broj.`
      },
      {
        poly: { x: a - c, c: Q },
        note: `Proveri predznak pri svođenju članova uz [[x]]: [[${formatRawTermList([{ coeff: a, symbol: 'x' }, { coeff: c, symbol: 'x' }])} = ${formatPolynomial({ x: P })}]].`
      },
      {
        poly: { x: P, c: b - d },
        note: `Proveri sabiranje slobodnih članova: [[${formatRawTermList([{ coeff: b, symbol: '' }, { coeff: d, symbol: '' }])} = ${fmtInt(Q)}]].`
      },
      {
        poly: { x: P, c: -Q },
        note: `Proveri predznak slobodnog člana: [[${formatRawTermList([{ coeff: b, symbol: '' }, { coeff: d, symbol: '' }])} = ${fmtInt(Q)}]].`
      },
      {
        poly: { x: -P, c: Q },
        note: `Proveri predznak koeficijenta uz [[x]]: [[${fmtInt(a)} ${c > 0 ? '+' : '−'} ${fmtInt(Math.abs(c))} = ${fmtInt(P)}]].`
      },
      {
        poly: { x: Q, c: P },
        note: `Pazi koji koeficijent pripada članu uz [[x]], a koji je slobodan broj.`
      }
    ];

    const distractors = candPolys
      .filter((item) => polynomialKey(item.poly) !== '0')
      .map((item) => ({
        label: `[[${formatPolynomial(item.poly)}]]`,
        valueKey: polynomialKey(item.poly),
        mistakeNote: item.note
      }));

    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: correctKey },
      distractors
    );

    const groupX = formatRawTermList([
      { coeff: a, symbol: 'x' },
      { coeff: c, symbol: 'x' }
    ]);
    const groupC = formatRawTermList([
      { coeff: b, symbol: '' },
      { coeff: d, symbol: '' }
    ]);

    return {
      id: nextTaskId(TOPIC_2, 'AF-B2-1'),
      topicId: TOPIC_2,
      archetype: 'AF-B2-1',
      kind: 'mc4',
      prompt: `Sredi algebarski izraz svođenjem sličnih monoma: [[${rawExpr}]].`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: null,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Grupiši posebno članove koji sadrže [[x]], a posebno slobodne brojeve. Neslični članovi se ne sabiraju.',
      steps: [
        `Svedemo slične članove uz [[x]]: [[${groupX} = ${formatPolynomial({ x: P })}]].`,
        `Svedemo slobodne brojeve: [[${groupC} = ${fmtInt(Q)}]].`,
        `Sređeni izraz je [[${formatPolynomial(correctPoly)}]].`
      ]
    };
  }

  // Varijanta sa dve promenljive: ax + by + cx + dy -> Px + Qy
  const NONZERO_8 = [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8];
  let a, b, c, d, P, Q;
  do {
    a = pick(NONZERO_8);
    b = pick(NONZERO_8);
    c = pick(NONZERO_8);
    d = pick(NONZERO_8);
    P = a + c;
    Q = b + d;
  } while (P === 0 || Q === 0 || P + Q === 0 || (a > 0 && b > 0 && c > 0 && d > 0));

  const rawExpr = formatRawTermList([
    { coeff: a, symbol: 'x' },
    { coeff: b, symbol: 'y' },
    { coeff: c, symbol: 'x' },
    { coeff: d, symbol: 'y' }
  ]);

  const correctPoly = { x: P, y: Q };
  const correctLabel = `[[${formatPolynomial(correctPoly)}]]`;
  const correctKey = polynomialKey(correctPoly);

  const candPolys = [
    {
      poly: { xy: P + Q },
      note: `Članovi uz [[x]] i članovi uz [[y]] nisu slični i ne mogu se spojiti u [[xy]]!`
    },
    {
      poly: { x: a - c, y: Q },
      note: `Proveri predznak pri sabiranju članova uz [[x]]: [[${formatRawTermList([{ coeff: a, symbol: 'x' }, { coeff: c, symbol: 'x' }])} = ${formatPolynomial({ x: P })}]].`
    },
    {
      poly: { x: P, y: b - d },
      note: `Proveri predznak pri sabiranju članova uz [[y]]: [[${formatRawTermList([{ coeff: b, symbol: 'y' }, { coeff: d, symbol: 'y' }])} = ${formatPolynomial({ y: Q })}]].`
    },
    {
      poly: { x: P, y: -Q },
      note: `Proveri znak koeficijenta uz [[y]]: [[${fmtInt(b)} ${d > 0 ? '+' : '−'} ${fmtInt(Math.abs(d))} = ${fmtInt(Q)}]].`
    },
    {
      poly: { x: -P, y: Q },
      note: `Proveri znak koeficijenta uz [[x]]: [[${fmtInt(a)} ${c > 0 ? '+' : '−'} ${fmtInt(Math.abs(c))} = ${fmtInt(P)}]].`
    },
    {
      poly: { x: Q, y: P },
      note: 'Zamenjeni su koeficijenti uz [[x]] i [[y]] — svodi posebno [[x]] sa [[x]], a [[y]] sa [[y]].'
    }
  ];

  const distractors = candPolys
    .filter((item) => polynomialKey(item.poly) !== '0')
    .map((item) => ({
      label: `[[${formatPolynomial(item.poly)}]]`,
      valueKey: polynomialKey(item.poly),
      mistakeNote: item.note
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: correctKey },
    distractors
  );

  const groupX = formatRawTermList([
    { coeff: a, symbol: 'x' },
    { coeff: c, symbol: 'x' }
  ]);
  const groupY = formatRawTermList([
    { coeff: b, symbol: 'y' },
    { coeff: d, symbol: 'y' }
  ]);

  return {
    id: nextTaskId(TOPIC_2, 'AF-B2-1'),
    topicId: TOPIC_2,
    archetype: 'AF-B2-1',
    kind: 'mc4',
    prompt: `Sredi algebarski izraz svođenjem sličnih monoma: [[${rawExpr}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Sabiraj samo slične monome: posebno članove sa [[x]], a posebno članove sa [[y]].',
    steps: [
      `Svedemo članove uz [[x]]: [[${groupX} = ${formatPolynomial({ x: P })}]].`,
      `Svedemo članove uz [[y]]: [[${groupY} = ${formatPolynomial({ y: Q })}]].`,
      `Sređeni izraz je [[${formatPolynomial(correctPoly)}]].`
    ]
  };
}

// AF-B2-2 (mc4): Oduzimanje polinoma (ax + b) − (cx + d)
function genB2_2() {
  let a, c, b, d;
  do {
    a = randInt(4, 9);
    c = randInt(1, 5);
  } while (a - c < 2);

  const negD = [-9, -8, -7, -6, -5, -4, -3, -2, -1];
  const posD = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  do {
    b = pick(NONZERO_9);
    d = Math.random() < 0.7 ? pick(negD) : pick(posD);
  } while (b - d === 0 || b + d === 0);

  const poly1 = formatPolynomial({ x: a, c: b });
  const poly2 = formatPolynomial({ x: c, c: d });
  const expr = `(${poly1}) − (${poly2})`;

  const diffX = a - c;
  const diffC = b - d;
  const correctPoly = { x: diffX, c: diffC };
  const correctLabel = `[[${formatPolynomial(correctPoly)}]]`;
  const correctKey = polynomialKey(correctPoly);

  // Zlatni distraktor: nepromenjen znak drugog člana u drugoj zagradi
  const goldenPoly = { x: diffX, c: b + d };
  const wrongAddXPoly = { x: a + c, c: diffC };
  const wrongAddAllPoly = { x: a + c, c: b + d };
  const wrongSignConstPoly = { x: diffX, c: -diffC };

  const distractors = [
    {
      label: `[[${formatPolynomial(goldenPoly)}]]`,
      valueKey: polynomialKey(goldenPoly),
      mistakeNote: `Minus ispred zagrade menja znak SVAKOM članu u zagradi, ne samo prvom! Član [[${fmtInt(d)}]] postaje [[${d < 0 ? '+' : '−'}${fmtInt(Math.abs(d))}]].`
    },
    {
      label: `[[${formatPolynomial(wrongAddXPoly)}]]`,
      valueKey: polynomialKey(wrongAddXPoly),
      mistakeNote: `Polinomi se ODUZIMAJU: treba izračunati [[${a}x − ${formatPolynomial({ x: c })} = ${formatPolynomial({ x: diffX })}]], a ne sabirati koeficijente uz [[x]].`
    },
    {
      label: `[[${formatPolynomial(wrongAddAllPoly)}]]`,
      valueKey: polynomialKey(wrongAddAllPoly),
      mistakeNote: 'Između zagrada je znak minus (oduzimanje), a ne plus (sabiranje)!'
    },
    {
      label: `[[${formatPolynomial(wrongSignConstPoly)}]]`,
      valueKey: polynomialKey(wrongSignConstPoly),
      mistakeNote: `Proveri predznak slobodnog člana: [[${fmtInt(b)} ${d < 0 ? '+' : '−'} ${fmtInt(Math.abs(d))} = ${fmtInt(diffC)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: correctKey },
    distractors
  );

  const openedExpr = formatRawTermList([
    { coeff: a, symbol: 'x' },
    { coeff: b, symbol: '' },
    { coeff: -c, symbol: 'x' },
    { coeff: -d, symbol: '' }
  ]);

  return {
    id: nextTaskId(TOPIC_2, 'AF-B2-2'),
    topicId: TOPIC_2,
    archetype: 'AF-B2-2',
    kind: 'mc4',
    prompt: `Oslobodi se zagrada i sredi izraz: [[${expr}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Kada se oslobađaš zagrade ispred koje stoji minus, promeni znak svakom članu unutar te zagrade.',
    steps: [
      `Oslobodimo se zagrada (minus menja znak svakom članu u drugoj zagradi): [[${openedExpr}]].`,
      `Svedemo članove uz [[x]]: [[${a}x − ${formatPolynomial({ x: c })} = ${formatPolynomial({ x: diffX })}]].`,
      `Svedemo slobodne brojeve: [[${fmtInt(b)} ${d < 0 ? '+' : '−'} ${fmtInt(Math.abs(d))} = ${fmtInt(diffC)}]].`,
      `Konačan rezultat je [[${formatPolynomial(correctPoly)}]].`
    ]
  };
}

// AF-B2-3 (mc4): Množenje monoma (a x^m) · (b x^n)
function genB2_3() {
  const [m, n] = pick([
    [1, 1],
    [1, 2],
    [2, 1]
  ]);

  const COEFF_POOL = [-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7];
  let a, b;
  do {
    a = pick(COEFF_POOL);
    b = pick(COEFF_POOL);
  } while (a * b === a + b || a * b === -(a + b) || a + b === 0);

  const prod = a * b;
  const sumExp = m + n; // 2 ili 3
  const maxExp = Math.max(m, n); // 1 (kad m=1,n=1) ili 2 (kad m+n=3)

  const mon1 = formatMonomial(a, m);
  const mon2 = formatMonomial(b, n);
  const leftPart = a < 0 ? `(${mon1})` : mon1;
  const rightPart = b < 0 ? `(${mon2})` : mon2;
  const expr = `${leftPart} · ${rightPart}`;

  const sumExpKey = EXP_TO_KEY[sumExp];
  const maxExpKey = EXP_TO_KEY[maxExp];

  const correctPoly = { [sumExpKey]: prod };
  const correctLabel = `[[${formatPolynomial(correctPoly)}]]`;
  const correctKey = polynomialKey(correctPoly);

  const bothPositive = a > 0 && b > 0;
  const altExp = sumExp === 2 ? 3 : 1;
  const altExpKey = EXP_TO_KEY[altExp];

  const distractors = [
    {
      label: `[[${formatPolynomial({ [sumExpKey]: a + b })}]]`,
      valueKey: polynomialKey({ [sumExpKey]: a + b }),
      mistakeNote: `Koeficijenti se MNOŽE, a ne sabiraju: [[${fmtAfterOp(a)} · ${fmtAfterOp(b)} = ${fmtInt(prod)}]], dok je zbir [[${fmtInt(a + b)}]].`
    },
    {
      label: `[[${formatPolynomial({ [maxExpKey]: prod })}]]`,
      valueKey: polynomialKey({ [maxExpKey]: prod }),
      mistakeNote: `Pri množenju stepena iste osnove izložioci se sabiraju: [[${EXP_TO_SYMBOL[m]} · ${EXP_TO_SYMBOL[n]} = ${EXP_TO_SYMBOL[sumExp]}]].`
    },
    bothPositive
      ? {
          label: `[[${formatPolynomial({ [altExpKey]: prod })}]]`,
          valueKey: polynomialKey({ [altExpKey]: prod }),
          mistakeNote: `Proveri izložilac promenljive [[x]]: [[${m} + ${n} = ${sumExp}]], pa dobijamo [[${EXP_TO_SYMBOL[sumExp]}]].`
        }
      : {
          label: `[[${formatPolynomial({ [sumExpKey]: -prod })}]]`,
          valueKey: polynomialKey({ [sumExpKey]: -prod }),
          mistakeNote:
            a < 0 && b < 0
              ? `Proizvod dva negativna broja je POZITIVAN: [[(${fmtInt(a)}) · (${fmtInt(b)}) = ${fmtInt(prod)}]].`
              : `Proizvod pozitivnog i negativnog broja je NEGATIVAN: [[${fmtAfterOp(a)} · ${fmtAfterOp(b)} = ${fmtInt(prod)}]].`
        },
    {
      label: `[[${formatPolynomial({ [altExpKey]: prod })}]]`,
      valueKey: polynomialKey({ [altExpKey]: prod }),
      mistakeNote: `Proveri izložilac promenljive [[x]]: [[${m} + ${n} = ${sumExp}]], pa dobijamo [[${EXP_TO_SYMBOL[sumExp]}]].`
    },
    {
      label: `[[${formatPolynomial({ [maxExpKey]: -prod })}]]`,
      valueKey: polynomialKey({ [maxExpKey]: -prod }),
      mistakeNote: 'Proveri i znak proizvoda koeficijenata i zbir izložilaca uz [[x]].'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: correctKey },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_2, 'AF-B2-3'),
    topicId: TOPIC_2,
    archetype: 'AF-B2-3',
    kind: 'mc4',
    prompt: `Pomnoži monome: [[${expr}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Pomnoži brojne koeficijente (pazi na znak!), a izložiocima uz promenljivu [[x]] izračunaj zbir.',
    steps: [
      `Pomnožimo koeficijente: [[${fmtAfterOp(a)} · ${fmtAfterOp(b)} = ${fmtInt(prod)}]].`,
      `Pomnožimo stepene promenljive [[x]] (izložioci se sabiraju): [[${EXP_TO_SYMBOL[m]} · ${EXP_TO_SYMBOL[n]} = ${EXP_TO_SYMBOL[sumExp]}]].`,
      `Konačan proizvod monoma je [[${formatPolynomial(correctPoly)}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 3 (algebra-funkcije:basic:3)
 * Rešavanje osnovnih linearnih jednačina sa jednom nepoznatom
 * ============================================================================ */

const TOPIC_3 = 'algebra-funkcije:basic:3';

// AF-B3-1 (num): Dvokoračna jednačina ax + b = c (unazad od x₀ ∈ [-6, 12], uključujući povremeno x₀ = 0)
function genB3_1() {
  const a = randInt(2, 7);
  let x0;
  if (Math.random() < 0.12) {
    x0 = 0;
  } else {
    x0 = randInt(-6, 12);
  }

  let b = 0;
  while (b === 0) {
    b = randInt(-15, 15);
  }
  const c = a * x0 + b;

  const lhs = formatPolynomial({ x: a, c: b });
  const eq = `${lhs} = ${fmtInt(c)}`;
  const rhsAfterMove = c - b;
  const moveOp = b > 0 ? `− ${fmtInt(b)}` : `+ ${fmtInt(Math.abs(b))}`;

  return {
    id: nextTaskId(TOPIC_3, 'AF-B3-1'),
    topicId: TOPIC_3,
    archetype: 'AF-B3-1',
    kind: 'num',
    prompt: `Reši jednačinu: [[${eq}]]. Upiši vrednost nepoznate [[x]].`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(x0),
      numericValue: x0,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Prebaci slobodan broj [[${fmtInt(b)}]] na desnu stranu jednačine uz promenu znaka, a zatim podeli obe strane sa [[${a}]].`,
    steps: [
      `Prebacimo [[${fmtInt(b)}]] na desnu stranu uz promenu znaka: [[${a}x = ${fmtInt(c)} ${moveOp}]].`,
      `Sredimo desnu stranu: [[${a}x = ${fmtInt(rhsAfterMove)}]].`,
      `Podelimo obe strane sa [[${a}]]: [[x = ${fmtInt(rhsAfterMove)} : ${a} = ${fmtInt(x0)}]].`
    ]
  };
}

// AF-B3-2 (num): Jednačina sa zagradom a · (x + b) = c (rešava se deljenjem sa a u 2 čista koraka)
function genB3_2() {
  const a = randInt(2, 6);
  let x0, b, inner;
  do {
    x0 = randInt(-6, 12);
    b = pick(NONZERO_9);
    inner = x0 + b;
  } while (inner === 0 || Math.abs(inner) > 12);

  const c = a * inner;
  const innerExpr = formatPolynomial({ x: 1, c: b });
  const eq = `${a} · (${innerExpr}) = ${fmtInt(c)}`;
  const moveOp = b > 0 ? `− ${fmtInt(b)}` : `+ ${fmtInt(Math.abs(b))}`;

  return {
    id: nextTaskId(TOPIC_3, 'AF-B3-2'),
    topicId: TOPIC_3,
    archetype: 'AF-B3-2',
    kind: 'num',
    prompt: `Reši jednačinu: [[${eq}]]. Upiši vrednost nepoznate [[x]].`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(x0),
      numericValue: x0,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Prvo podeli obe strane jednačine sa [[${a}]] da ostane samo izraz u zagradi [[${innerExpr}]].`,
    steps: [
      `Podelimo obe strane jednačine sa [[${a}]]: [[${innerExpr} = ${fmtInt(c)} : ${a}]].`,
      `Dobijamo jednostavniju jednačinu: [[${innerExpr} = ${fmtInt(inner)}]].`,
      `Prebacimo [[${fmtInt(b)}]] na desnu stranu uz promenu znaka: [[x = ${fmtInt(inner)} ${moveOp} = ${fmtInt(x0)}]].`
    ]
  };
}

// AF-B3-3 (mc4): Jednačina sa nepoznatom na obe strane ax + b = cx + d
function genB3_3() {
  const c = randInt(1, 5);
  const k = pick([2, 3, 4]);
  const a = c + k; // garantovano a − c = k > 0

  const M_POOL = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
  const X_POOL = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  let m, x0;
  do {
    m = pick(M_POOL);
    x0 = pick(X_POOL);
  } while (x0 + m === 0); // da i d = k(x0 + m) bude ≠ 0

  const b = k * m;
  const d = k * (x0 + m);

  const lhs = formatPolynomial({ x: a, c: b });
  const rhs = formatPolynomial({ x: c, c: d });
  const eq = `${lhs} = ${rhs}`;

  const dForgotSignB = x0 + 2 * m; // k·x = d + b
  const dNegX = -x0;
  const dForgotDivK = k * x0;
  const dSumXM = x0 + m;

  const candidates = [
    {
      label: `[[x = ${fmtInt(dForgotSignB)}]]`,
      valueKey: dForgotSignB,
      mistakeNote: `Kada prebacuješ [[${fmtInt(b)}]] na desnu stranu, obavezno mu promeni znak! Ne sabiraj [[${fmtInt(d)}]] i [[${fmtInt(b)}]], već oduzmi [[${fmtInt(b)}]].`
    },
    {
      label: `[[x = ${fmtInt(dNegX)}]]`,
      valueKey: dNegX,
      mistakeNote: `Proveri predznak rešenja! Dobija se [[${k}x = ${fmtInt(k * x0)}]], pa je [[x = ${fmtInt(x0)}]].`
    },
    {
      label: `[[x = ${fmtInt(dForgotDivK)}]]`,
      valueKey: dForgotDivK,
      mistakeNote: `[[${fmtInt(k * x0)}]] je vrednost za [[${k}x]], a ne za [[x]] — na kraju treba podeliti sa [[${k}]].`
    },
    {
      label: `[[x = ${fmtInt(dSumXM)}]]`,
      valueKey: dSumXM,
      mistakeNote: `Nemoj zaboraviti da prebaciš [[${fmtInt(b)}]] sa leve na desnu stranu pre deljenja sa [[${k}]].`
    },
    {
      label: `[[x = ${fmtInt(x0 + 1)}]]`,
      valueKey: x0 + 1,
      mistakeNote: `Proveri račun: [[${k}x = ${fmtInt(k * x0)}]], odakle sledi [[x = ${fmtInt(x0)}]].`
    },
    {
      label: `[[x = ${fmtInt(x0 - 1)}]]`,
      valueKey: x0 - 1,
      mistakeNote: `Proveri račun: [[${k}x = ${fmtInt(k * x0)}]], odakle sledi [[x = ${fmtInt(x0)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[x = ${fmtInt(x0)}]]`, valueKey: x0 },
    candidates
  );

  const moveBOp = b > 0 ? `− ${fmtInt(b)}` : `+ ${fmtInt(Math.abs(b))}`;

  return {
    id: nextTaskId(TOPIC_3, 'AF-B3-3'),
    topicId: TOPIC_3,
    archetype: 'AF-B3-3',
    kind: 'mc4',
    prompt: `Koje je rešenje jednačine [[${eq}]]?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: `[[x = ${fmtInt(x0)}]]`,
      numericValue: x0,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Prebaci sve članove sa [[x]] na levu stranu, a slobodne brojeve na desnu stranu, pazeći da svakom prebačenom članu promeniš znak.',
    steps: [
      `Nepoznate prebacimo na levu, a poznate brojeve na desnu stranu: [[${a}x − ${formatPolynomial({ x: c })} = ${fmtInt(d)} ${moveBOp}]].`,
      `Sredimo obe strane: [[${k}x = ${fmtInt(k * x0)}]].`,
      `Podelimo obe strane sa [[${k}]]: [[x = ${fmtInt(k * x0)} : ${k} = ${fmtInt(x0)}]].`
    ]
  };
}

// AF-B3-4 (num): Kratka tekstualna jednačina (rotacija dva scenarija)
function genB3_4() {
  const scenario = Math.random() < 0.5 ? 'thought' : 'shopping';

  if (scenario === 'thought') {
    const a = randInt(2, 5);
    const x0 = randInt(3, 18);
    const isAdd = Math.random() < 0.55;
    let b;
    if (isAdd) {
      b = randInt(3, 20);
    } else {
      b = randInt(3, Math.min(20, a * x0 - 2));
    }
    const c = isAdd ? a * x0 + b : a * x0 - b;
    const eq = isAdd ? `${a}x + ${b} = ${c}` : `${a}x − ${b} = ${c}`;
    const invStep = isAdd
      ? `Prebacimo [[${b}]] na desnu stranu: [[${a}x = ${c} − ${b} = ${a * x0}]].`
      : `Prebacimo [[−${b}]] na desnu stranu: [[${a}x = ${c} + ${b} = ${a * x0}]].`;

    return {
      id: nextTaskId(TOPIC_3, 'AF-B3-4'),
      topicId: TOPIC_3,
      archetype: 'AF-B3-4',
      kind: 'num',
      prompt: isAdd
        ? `Zamislio sam jedan broj. Kada taj broj pomnožim sa [[${a}]] i dobijenom proizvodu dodam [[${b}]], dobijem [[${c}]]. Koji broj sam zamislio?`
        : `Zamislio sam jedan broj. Kada taj broj pomnožim sa [[${a}]] i od dobijenog proizvoda oduzmem [[${b}]], dobijem [[${c}]]. Koji broj sam zamislio?`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(x0),
        numericValue: x0,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: `Označi zamišljeni broj sa [[x]] i prevedi rečenicu u jednačinu [[${eq}]].`,
      steps: [
        `Neka je [[x]] zamišljeni broj. Prema tekstu zadatka postavljamo jednačinu: [[${eq}]].`,
        invStep,
        `Podelimo sa [[${a}]]: [[x = ${a * x0} : ${a} = ${x0}]]. Zamišljeni broj je [[${x0}]].`
      ]
    };
  }

  // Scenario: kupovina u knjižari (Ana je kupila a istih svezaka i jednu olovku od b dinara...)
  const a = pick([3, 4, 5, 6]);
  const x0 = pick([60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200]);
  const penPool = [40, 50, 60, 70, 80, 90, 100, 120].filter((p) => p !== x0);
  const b = pick(penPool);
  const total = a * x0 + b;
  const notebooksNoun = a <= 4 ? 'iste sveske' : 'istih svezaka';
  const eq = `${a}x + ${fmtInt(b)} = ${fmtInt(total)}`;

  return {
    id: nextTaskId(TOPIC_3, 'AF-B3-4'),
    topicId: TOPIC_3,
    archetype: 'AF-B3-4',
    kind: 'num',
    prompt: `Ana je kupila [[${a}]] ${notebooksNoun} i jednu olovku od [[${fmtInt(b)}]] dinara. Ukupno je platila [[${fmtInt(total)}]] dinara. Koliko dinara košta jedna sveska?`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(x0),
      numericValue: x0,
      unit: 'dinara'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Označi cenu jedne sveske sa [[x]]. Prvo od ukupnog iznosa oduzmi cenu olovke, pa ostatak podeli sa [[${a}]].`,
    steps: [
      `Neka je [[x]] cena jedne sveske (u dinarima). Postavljamo jednačinu: [[${eq}]].`,
      `Oduzmemo cenu olovke od ukupnog računa: [[${a}x = ${fmtInt(total)} − ${fmtInt(b)} = ${fmtInt(a * x0)}]].`,
      `Podelimo sa [[${a}]]: [[x = ${fmtInt(a * x0)} : ${a} = ${fmtInt(x0)}]]. Jedna sveska košta [[${fmtInt(x0)}]] dinara.`
    ]
  };
}

/* ============================================================================
 * TEMA 4 (algebra-funkcije:basic:4)
 * Očitavanje i ucrtavanje tačaka u pravouglom koordinatnom sistemu
 * SVA 4 arhetipa imaju visual.type === 'coordinate-plane'
 * ============================================================================ */

const TOPIC_4 = 'algebra-funkcije:basic:4';

// AF-B4-1 (mc4): Očitavanje koordinata jedne tačke A(x_A, y_A)
function genB4_1() {
  let xA, yA;
  do {
    xA = pick(NONZERO_5);
    yA = pick(NONZERO_5);
  } while (Math.abs(xA) === Math.abs(yA));

  const correctLabel = `[[${fmtPoint(xA, yA)}]]`;

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `${xA},${yA}` },
    [
      {
        label: `[[${fmtPoint(yA, xA)}]]`,
        valueKey: `${yA},${xA}`,
        mistakeNote: `Zamenjene su koordinate! Prva koordinata se uvek čita na horizontalnoj [[x]]-osi ([[${fmtInt(xA)}]]), a druga na vertikalnoj [[y]]-osi ([[${fmtInt(yA)}]]).`
      },
      {
        label: `[[${fmtPoint(-xA, yA)}]]`,
        valueKey: `${-xA},${yA}`,
        mistakeNote: `Proveri predznak prve koordinate ([[x]]): tačka [[A]] je ${xA > 0 ? 'desno' : 'levo'} od [[y]]-ose, pa je [[x = ${fmtInt(xA)}]].`
      },
      {
        label: `[[${fmtPoint(xA, -yA)}]]`,
        valueKey: `${xA},${-yA}`,
        mistakeNote: `Proveri predznak druge koordinate ([[y]]): tačka [[A]] je ${yA > 0 ? 'iznad' : 'ispod'} [[x]]-ose, pa je [[y = ${fmtInt(yA)}]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_4, 'AF-B4-1'),
    topicId: TOPIC_4,
    archetype: 'AF-B4-1',
    kind: 'mc4',
    prompt: 'Očitaj sa slike koordinate tačke [[A]] u pravouglom koordinatnom sistemu.',
    visual: {
      type: 'coordinate-plane',
      minX: -6,
      maxX: 6,
      minY: -6,
      maxY: 6,
      points: [{ x: xA, y: yA, label: 'A' }],
      line: null,
      solutionProjection: { x: xA, y: yA }
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Od tačke [[A]] spusti pogled vertikalno do [[x]]-ose (to je prva koordinata), a zatim horizontalno do [[y]]-ose (druga koordinata).',
    steps: [
      `Sa horizontalne [[x]]-ose očitavamo prvu koordinatu: [[x = ${fmtInt(xA)}]].`,
      `Sa vertikalne [[y]]-ose očitavamo drugu koordinatu: [[y = ${fmtInt(yA)}]].`,
      `Dakle, tačka [[A]] ima koordinate [[${fmtPoint(xA, yA)}]].`
    ]
  };
}

// AF-B4-2 (mc4): 4 ucrtane tačke A, B, C, D — koja tačka ima koordinate (x₀, y₀)?
function genB4_2() {
  let x0, y0;
  do {
    x0 = pick(NONZERO_5);
    y0 = pick(NONZERO_5);
  } while (Math.abs(x0) === Math.abs(y0) || Math.abs(Math.abs(x0) - Math.abs(y0)) < 2);

  const roles = shuffle([
    {
      x: x0,
      y: y0,
      isTarget: true,
      reason: ''
    },
    {
      x: y0,
      y: x0,
      isTarget: false,
      reason: `ima koordinate [[${fmtPoint(y0, x0)}]] — tu su zamenjene [[x]] i [[y]] koordinata.`
    },
    {
      x: -x0,
      y: y0,
      isTarget: false,
      reason: `ima koordinate [[${fmtPoint(-x0, y0)}]] — prva koordinata ima suprotan znak.`
    },
    {
      x: x0,
      y: -y0,
      isTarget: false,
      reason: `ima koordinate [[${fmtPoint(x0, -y0)}]] — druga koordinata ima suprotan znak.`
    }
  ]);

  const labels = ['A', 'B', 'C', 'D'];
  const labeledPoints = labels.map((label, idx) => ({
    label,
    ...roles[idx]
  }));

  const target = labeledPoints.find((p) => p.isTarget);
  const distractors = labeledPoints
    .filter((p) => !p.isTarget)
    .map((p) => ({
      label: `Tačka [[${p.label}]]`,
      valueKey: p.label,
      mistakeNote: `Tačka [[${p.label}]] ${p.reason}`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `Tačka [[${target.label}]]`, valueKey: target.label },
    distractors
  );

  function unitsPhrase(n, dirWord) {
    const abs = Math.abs(n);
    const noun = abs === 1 ? 'jedinicu' : abs <= 4 ? 'jedinice' : 'jedinica';
    return `${abs} ${noun} ${dirWord}`;
  }

  const moveXText = unitsPhrase(x0, x0 > 0 ? 'udesno' : 'ulevo');
  const moveYText = unitsPhrase(y0, y0 > 0 ? 'nagore' : 'nadole');

  return {
    id: nextTaskId(TOPIC_4, 'AF-B4-2'),
    topicId: TOPIC_4,
    archetype: 'AF-B4-2',
    kind: 'mc4',
    prompt: `Koja tačka na slici ima koordinate [[${fmtPoint(x0, y0)}]]?`,
    visual: {
      type: 'coordinate-plane',
      minX: -6,
      maxX: 6,
      minY: -6,
      maxY: 6,
      points: labeledPoints.map((p) => ({ x: p.x, y: p.y, label: p.label })),
      line: null,
      solutionProjection: { x: x0, y: y0 }
    },
    options,
    correctOptionId,
    answer: {
      display: `Tačka [[${target.label}]]`,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Kreni iz koordinatnog početka [[O(0, 0)]]: pomeri se prvo po [[x]]-osi (${moveXText}), pa zatim po [[y]]-osi (${moveYText}).`,
    steps: [
      `Prva koordinata je [[x = ${fmtInt(x0)}]], pa iz koordinatnog početka idemo ${moveXText}.`,
      `Druga koordinata je [[y = ${fmtInt(y0)}]], pa zatim idemo ${moveYText}.`,
      `Na toj poziciji nalazi se tačka [[${target.label}]].`
    ]
  };
}

// AF-B4-3 (mc4): Tačka M na x-osi ili y-osi
function genB4_3() {
  const k = pick(NONZERO_5);
  const onXAxis = Math.random() < 0.5;
  const mx = onXAxis ? k : 0;
  const my = onXAxis ? 0 : k;

  const correctLabel = `[[${fmtPoint(mx, my)}]]`;
  const correctKey = `${mx},${my}`;

  const allEntries = [
    {
      x: k,
      y: 0,
      note: onXAxis
        ? ''
        : `Tačka [[M]] leži na [[y]]-osi (vertikalnoj osi), pa je njena [[x]]-koordinata [[0]], a ne [[y]]-koordinata.`
    },
    {
      x: 0,
      y: k,
      note: onXAxis
        ? `Tačka [[M]] leži na [[x]]-osi (horizontalnoj osi), pa je njena [[y]]-koordinata [[0]], a ne [[x]]-koordinata.`
        : ''
    },
    {
      x: -k,
      y: 0,
      note: onXAxis
        ? `Tačka [[M]] je na suprotnoj strani od nule na [[x]]-osi: njena prva koordinata je [[${fmtInt(k)}]], a ne [[${fmtInt(-k)}]].`
        : `Tačka [[M]] leži na [[y]]-osi, pa prva koordinata mora biti [[0]].`
    },
    {
      x: 0,
      y: -k,
      note: onXAxis
        ? `Tačka [[M]] leži na [[x]]-osi, pa druga koordinata mora biti [[0]].`
        : `Proveri predznak na [[y]]-osi: tačka [[M]] se nalazi na podeoku [[${fmtInt(k)}]], a ne [[${fmtInt(-k)}]].`
    }
  ];

  const distractors = allEntries
    .filter((e) => `${e.x},${e.y}` !== correctKey)
    .map((e) => ({
      label: `[[${fmtPoint(e.x, e.y)}]]`,
      valueKey: `${e.x},${e.y}`,
      mistakeNote: e.note
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: correctKey },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_4, 'AF-B4-3'),
    topicId: TOPIC_4,
    archetype: 'AF-B4-3',
    kind: 'mc4',
    prompt: 'Očitaj sa slike koordinate tačke [[M]] koja leži na koordinatnoj osi.',
    visual: {
      type: 'coordinate-plane',
      minX: -6,
      maxX: 6,
      minY: -6,
      maxY: 6,
      points: [{ x: mx, y: my, label: 'M' }],
      line: null,
      solutionProjection: { x: mx, y: my }
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Svaka tačka na [[x]]-osi ima oblik [[(x, 0)]], a svaka tačka na [[y]]-osi ima oblik [[(0, y)]].',
    steps: onXAxis
      ? [
          `Tačka [[M]] leži direktno na [[x]]-osi, pa je njena druga koordinata jednaka nuli ([[y = 0]]).`,
          `Na [[x]]-osi tačka [[M]] je na podeoku [[${fmtInt(k)}]], pa je [[x = ${fmtInt(k)}]].`,
          `Dakle, koordinate su [[${fmtPoint(k, 0)}]].`
        ]
      : [
          `Tačka [[M]] leži direktno na [[y]]-osi, pa je njena prva koordinata jednaka nuli ([[x = 0]]).`,
          `Na [[y]]-osi tačka [[M]] je na podeoku [[${fmtInt(k)}]], pa je [[y = ${fmtInt(k)}]].`,
          `Dakle, koordinate su [[${fmtPoint(0, k)}]].`
        ]
  };
}

// AF-B4-4 (mc4): U kom kvadrantu se nalazi tačka P(x₀, y₀)?
const QUADRANTS = [
  { roman: 'I', signX: 1, signY: 1, desc: 'obe koordinate su pozitivne ([[x > 0, y > 0]])' },
  { roman: 'II', signX: -1, signY: 1, desc: 'prva koordinata je negativna, a druga pozitivna ([[x < 0, y > 0]])' },
  { roman: 'III', signX: -1, signY: -1, desc: 'obe koordinate su negativne ([[x < 0, y < 0]])' },
  { roman: 'IV', signX: 1, signY: -1, desc: 'prva koordinata je pozitivna, a druga negativna ([[x > 0, y < 0]])' }
];

function genB4_4() {
  const targetQ = pick(QUADRANTS);
  const x0 = targetQ.signX * randInt(1, 5);
  const y0 = targetQ.signY * randInt(1, 5);

  const correctLabel = `U [[${targetQ.roman}]] kvadrantu`;
  const distractors = QUADRANTS.filter((q) => q.roman !== targetQ.roman).map((q) => ({
    label: `U [[${q.roman}]] kvadrantu`,
    valueKey: q.roman,
    mistakeNote: `U [[${q.roman}]] kvadrantu ${q.desc}, dok za tačku [[P${fmtPoint(x0, y0)}]] važi da ${targetQ.desc}.`
  }));

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: targetQ.roman },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_4, 'AF-B4-4'),
    topicId: TOPIC_4,
    archetype: 'AF-B4-4',
    kind: 'mc4',
    prompt: `U kom kvadrantu pravouglog koordinatnog sistema se nalazi tačka [[P${fmtPoint(x0, y0)}]]?`,
    visual: {
      type: 'coordinate-plane',
      minX: -6,
      maxX: 6,
      minY: -6,
      maxY: 6,
      points: [],
      showQuadrants: false,
      line: null,
      solutionProjection: { x: x0, y: y0 }
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Kvadranti se broje suprotno od kazaljke na satu počevši od gore-desno: [[I (+, +)]], [[II (−, +)]], [[III (−, −)]], [[IV (+, −)]].',
    steps: [
      `Za tačku [[P${fmtPoint(x0, y0)}]] važi [[x = ${fmtInt(x0)} ${x0 > 0 ? '> 0' : '< 0'}]] i [[y = ${fmtInt(y0)} ${y0 > 0 ? '> 0' : '< 0'}]].`,
      `Znakovi koordinata su [[(${x0 > 0 ? '+' : '−'}, ${y0 > 0 ? '+' : '−'})]], što odgovara [[${targetQ.roman}]] kvadrantu.`
    ]
  };
}

/* ============================================================================
 * TEMA 5 (algebra-funkcije:basic:5)
 * Čitanje osnovnih informacija sa grafika funkcije (vrednost funkcije, rast i opadanje)
 * SVA 4 arhetipa imaju SVG visual objekat (2 coordinate-plane sa pravom + 2 line-chart)
 * ============================================================================ */

const TOPIC_5 = 'algebra-funkcije:basic:5';

// AF-B5-1 (num, coordinate-plane sa line): Čitanje y za dato x (70%) ili x za dato y (30%) sa grafika y = kx + n
function genB5_1() {
  const K_POOL = [-2, -1, 1, 2];
  const X_POOL = [-3, -2, -1, 1, 2, 3];

  let k, n, x0, y0;
  do {
    k = pick(K_POOL);
    n = randInt(-3, 3);
    x0 = pick(X_POOL);
    y0 = k * x0 + n;
  } while (y0 < -4 || y0 > 4 || y0 === x0 || y0 === 0);

  // Prava: k·x − y = −n
  const clippedLine = clipLineToBox(k, -1, -n, -5, 5, -5, 5);
  const linePoints = integerLinePointsInBox(k, -1, -n, -5, 5, -5, 5);

  const askY = Math.random() < 0.7;

  if (askY) {
    return {
      id: nextTaskId(TOPIC_5, 'AF-B5-1'),
      topicId: TOPIC_5,
      archetype: 'AF-B5-1',
      kind: 'num',
      prompt: `Na slici je prikazan grafik linearne funkcije. Očitaj sa grafika vrednost [[y]] kada je [[x = ${fmtInt(x0)}]].`,
      visual: {
        type: 'coordinate-plane',
        minX: -5,
        maxX: 5,
        minY: -5,
        maxY: 5,
        points: [],
        line: clippedLine,
        linePoints,
        solutionProjection: { x: x0, y: y0 }
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: fmtInt(y0),
        numericValue: y0,
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      hint: `Na [[x]]-osi pronađi broj [[${fmtInt(x0)}]], kreni vertikalno do nacrtane prave, pa sa te tačke očitaj vrednost na [[y]]-osi.`,
      steps: [
        `Na horizontalnoj [[x]]-osi pronađemo vrednost [[x = ${fmtInt(x0)}]].`,
        `Krećemo se vertikalno dok ne naiđemo na nacrtanu pravu — to je tačka [[${fmtPoint(x0, y0)}]].`,
        `Očitavamo vrednost sa vertikalne [[y]]-ose: [[y = ${fmtInt(y0)}]].`
      ]
    };
  }

  return {
    id: nextTaskId(TOPIC_5, 'AF-B5-1'),
    topicId: TOPIC_5,
    archetype: 'AF-B5-1',
    kind: 'num',
    prompt: `Na slici je prikazan grafik linearne funkcije. Očitaj sa grafika za koju vrednost [[x]] je [[y = ${fmtInt(y0)}]].`,
    visual: {
      type: 'coordinate-plane',
      minX: -5,
      maxX: 5,
      minY: -5,
      maxY: 5,
      points: [],
      line: clippedLine,
      linePoints,
      solutionProjection: { x: x0, y: y0 }
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(x0),
      numericValue: x0,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Na [[y]]-osi pronađi broj [[${fmtInt(y0)}]], kreni horizontalno do nacrtane prave, pa očitaj vrednost na [[x]]-osi.`,
    steps: [
      `Na vertikalnoj [[y]]-osi pronađemo vrednost [[y = ${fmtInt(y0)}]].`,
      `Krećemo se horizontalno dok ne naiđemo na nacrtanu pravu — to je tačka [[${fmtPoint(x0, y0)}]].`,
      `Očitavamo vrednost sa horizontalne [[x]]-ose: [[x = ${fmtInt(x0)}]].`
    ]
  };
}

// AF-B5-2 (mc4, coordinate-plane sa line): Presek prave kroz (a, 0) i (0, b) sa x-osom ili y-osom
function genB5_2() {
  const INTERCEPT_POOL = [-4, -3, -2, -1, 1, 2, 3, 4];
  let a, b;
  do {
    a = pick(INTERCEPT_POOL);
    b = pick(INTERCEPT_POOL);
  } while (Math.abs(a) === Math.abs(b));

  // Jednačina prave: x/a + y/b = 1  <=>  b·x + a·y = a·b
  const clippedLine = clipLineToBox(b, a, a * b, -5, 5, -5, 5);
  const linePoints = integerLinePointsInBox(b, a, a * b, -5, 5, -5, 5);

  const askXAxis = Math.random() < 0.5;
  const target = askXAxis ? { x: a, y: 0 } : { x: 0, y: b };
  const correctLabel = `[[${fmtPoint(target.x, target.y)}]]`;
  const correctKey = `${target.x},${target.y}`;

  const distractors = askXAxis
    ? [
        {
          label: `[[${fmtPoint(0, a)}]]`,
          valueKey: `0,${a}`,
          mistakeNote: `Zamenjene su koordinate! Tačka na [[x]]-osi ima [[y = 0]], pa se zapisuje [[${fmtPoint(a, 0)}]], a ne [[${fmtPoint(0, a)}]].`
        },
        {
          label: `[[${fmtPoint(0, b)}]]`,
          valueKey: `0,${b}`,
          mistakeNote: `Tačka [[${fmtPoint(0, b)}]] je presek prave sa [[y]]-osom, a u zadatku se traži presek sa [[x]]-osom.`
        },
        {
          label: `[[${fmtPoint(b, 0)}]]`,
          valueKey: `${b},0`,
          mistakeNote: `Broj [[${fmtInt(b)}]] je odsečak na [[y]]-osi; na [[x]]-osi prava prolazi kroz [[${fmtInt(a)}]].`
        }
      ]
    : [
        {
          label: `[[${fmtPoint(b, 0)}]]`,
          valueKey: `${b},0`,
          mistakeNote: `Zamenjene su koordinate! Tačka na [[y]]-osi ima [[x = 0]], pa se zapisuje [[${fmtPoint(0, b)}]], a ne [[${fmtPoint(b, 0)}]].`
        },
        {
          label: `[[${fmtPoint(a, 0)}]]`,
          valueKey: `${a},0`,
          mistakeNote: `Tačka [[${fmtPoint(a, 0)}]] je presek prave sa [[x]]-osom, a u zadatku se traži presek sa [[y]]-osom.`
        },
        {
          label: `[[${fmtPoint(0, a)}]]`,
          valueKey: `0,${a}`,
          mistakeNote: `Broj [[${fmtInt(a)}]] je odsečak na [[x]]-osi; na [[y]]-osi prava prolazi kroz [[${fmtInt(b)}]].`
        }
      ];

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: correctKey },
    distractors
  );

  const axisName = askXAxis ? 'x' : 'y';

  return {
    id: nextTaskId(TOPIC_5, 'AF-B5-2'),
    topicId: TOPIC_5,
    archetype: 'AF-B5-2',
    kind: 'mc4',
    prompt: `Na slici je nacrtan grafik linearne funkcije. Koje su koordinate tačke u kojoj ova prava seče [[${axisName}]]-osu?`,
    visual: {
      type: 'coordinate-plane',
      minX: -5,
      maxX: 5,
      minY: -5,
      maxY: 5,
      points: [],
      line: clippedLine,
      linePoints,
      solutionProjection: { x: target.x, y: target.y }
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: askXAxis
      ? 'Pogledaj gde nacrtana prava seče horizontalnu [[x]]-osu. Za svaku tačku na [[x]]-osi važi [[y = 0]].'
      : 'Pogledaj gde nacrtana prava seče vertikalnu [[y]]-osu. Za svaku tačku na [[y]]-osi važi [[x = 0]].',
    steps: askXAxis
      ? [
          `Prava seče horizontalnu [[x]]-osu na podeoku [[${fmtInt(a)}]].`,
          `Pošto tačka leži na [[x]]-osi, njena [[y]]-koordinata je [[0]].`,
          `Tražena tačka preseka ima koordinate [[${fmtPoint(a, 0)}]].`
        ]
      : [
          `Prava seče vertikalnu [[y]]-osu na podeoku [[${fmtInt(b)}]].`,
          `Pošto tačka leži na [[y]]-osi, njena [[x]]-koordinata je [[0]].`,
          `Tražena tačka preseka ima koordinate [[${fmtPoint(0, b)}]].`
        ]
  };
}

// AF-B5-3 (num, line-chart): Životni grafik temperature od 8 do 20 časova (maksimum, minimum ili vrednost u t₀)
const HOURS_5_3 = [8, 10, 12, 14, 16, 18, 20];

function generateDailyTempSeries() {
  // Realistična dnevna temperatura: parne vrednosti u [4, 22], strogo jedinstven max i strogo jedinstven min
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const peakIdx = pick([2, 3, 4]); // 12h, 14h ili 16h
    const maxTemp = pick([16, 18, 20, 22]);
    const temps = new Array(HOURS_5_3.length).fill(0);
    temps[peakIdx] = maxTemp;

    // Levo od maksimuma: spuštamo se (ne strogo uvek, ali uvek strogo < maxTemp)
    for (let i = peakIdx - 1; i >= 0; i -= 1) {
      const step = i === peakIdx - 1 ? pick([2, 4]) : pick([0, 2, 4]);
      temps[i] = temps[i + 1] - step;
    }

    // Desno od maksimuma: spuštamo se (uvek strogo < maxTemp)
    for (let i = peakIdx + 1; i < HOURS_5_3.length; i += 1) {
      const step = i === peakIdx + 1 ? pick([2, 4]) : pick([0, 2, 4]);
      temps[i] = temps[i - 1] - step;
    }

    // Svi u [4, 22] i parni
    if (temps.some((val) => val < 4 || val > 22 || val % 2 !== 0)) continue;

    // Proveri strogo jedinstven maksimum i strogo jedinstven minimum
    const minVal = Math.min(...temps);
    const maxVal = Math.max(...temps);
    const minCount = temps.filter((v) => v === minVal).length;
    const maxCount = temps.filter((v) => v === maxVal).length;

    if (minCount !== 1 || maxCount !== 1) continue;
    if (maxVal - minVal < 6) continue;

    const minIdx = temps.indexOf(minVal);
    const maxIdx = temps.indexOf(maxVal);

    return { temps, minIdx, maxIdx, minVal, maxVal };
  }

  // Deterministički bezbedan fallback
  return {
    temps: [6, 10, 14, 20, 18, 12, 8],
    minIdx: 0,
    maxIdx: 3,
    minVal: 6,
    maxVal: 20
  };
}

function genB5_3() {
  const mode = pick(['max', 'min', 'at']);
  let series, targetIdx, targetX, targetTemp;

  for (let attempt = 0; attempt < 100; attempt += 1) {
    series = generateDailyTempSeries();
    if (mode === 'max') {
      targetIdx = series.maxIdx;
    } else if (mode === 'min') {
      targetIdx = series.minIdx;
    } else {
      const validIndices = HOURS_5_3.map((h, idx) => idx).filter(
        (idx) => series.temps[idx] !== HOURS_5_3[idx]
      );
      if (validIndices.length === 0) continue;
      targetIdx = pick(validIndices);
    }

    targetX = HOURS_5_3[targetIdx];
    targetTemp = series.temps[targetIdx];

    // Strogi uslov: tražena vrednost T ≠ t (da ne dođe do konfuzije između x i y)
    if (targetTemp !== targetX) break;
  }

  const points = HOURS_5_3.map((x, idx) => ({ x, y: series.temps[idx] }));
  const visual = {
    type: 'line-chart',
    xLabel: 'Vreme ([[h]])',
    yLabel: 'Temperatura ([[°C]])',
    xTicks: HOURS_5_3.slice(),
    yMin: 0,
    yMax: 24,
    yStep: 2,
    points,
    highlightPointOnSolution: { x: targetX, y: targetTemp },
    highlightSegmentOnSolution: null
  };

  let prompt, hint, steps;
  if (mode === 'max') {
    prompt =
      'Na grafikonu je prikazana promena temperature vazduha od [[8]] do [[20]] časova. Kolika je bila NAJVIŠA izmerena temperatura (u [[°C]])?';
    hint = 'Pronađi najvišu tačku na izlomljenoj liniji grafikona, a zatim sa vertikalne ose očitaj temperaturu.';
    steps = [
      `Najviša tačka na grafikonu nalazi se iznad [[${targetX}]] časova.`,
      `Očitavanjem vrednosti sa vertikalne ose dobijamo najvišu temperaturu od [[${targetTemp} °C]].`
    ];
  } else if (mode === 'min') {
    prompt =
      'Na grafikonu je prikazana promena temperature vazduha od [[8]] do [[20]] časova. Kolika je bila NAJNIŽA izmerena temperatura (u [[°C]])?';
    hint = 'Pronađi najnižu tačku na izlomljenoj liniji grafikona, a zatim sa vertikalne ose očitaj temperaturu.';
    steps = [
      `Najniža tačka na grafikonu nalazi se iznad [[${targetX}]] časova.`,
      `Očitavanjem vrednosti sa vertikalne ose dobijamo najnižu temperaturu od [[${targetTemp} °C]].`
    ];
  } else {
    prompt = `Na grafikonu je prikazana promena temperature vazduha od [[8]] do [[20]] časova. Kolika je bila temperatura u [[${targetX}]] časova (u [[°C]])?`;
    hint = `Na horizontalnoj osi pronađi [[${targetX}]] časova, idi vertikalno do tačke na grafikonu, pa očitaj vrednost sa vertikalne ose.`;
    steps = [
      `Na horizontalnoj osi (vreme) pronađemo [[${targetX}]] časova.`,
      `Vertikalno iznad [[${targetX}]] časova nalazi se tačka na visini [[${targetTemp}]].`,
      `Dakle, u [[${targetX}]] časova temperatura je bila [[${targetTemp} °C]].`
    ];
  }

  return {
    id: nextTaskId(TOPIC_5, 'AF-B5-3'),
    topicId: TOPIC_5,
    archetype: 'AF-B5-3',
    kind: 'num',
    prompt,
    visual,
    options: null,
    correctOptionId: null,
    answer: {
      display: fmtInt(targetTemp),
      numericValue: targetTemp,
      unit: '°C'
    },
    inputPlaceholder: 'Upiši broj...',
    hint,
    steps
  };
}

// AF-B5-4 (mc4, line-chart): Izlomljeni grafik 8..16h — strogo jedan interval rasla / opadala / ostala nepromenjena
const HOURS_5_4 = [8, 10, 12, 14, 16];
const INTERVAL_LABELS_5_4 = [
  'Od 8 do 10 časova',
  'Od 10 do 12 časova',
  'Od 12 do 14 časova',
  'Od 14 do 16 časova'
];

function generateMonotonicIntervalSeries(behavior) {
  const targetIdx = randInt(0, 3);

  for (let attempt = 0; attempt < 300; attempt += 1) {
    const deltas = [];
    for (let i = 0; i < 4; i += 1) {
      if (i === targetIdx) {
        if (behavior === 'rising') deltas.push(pick([2, 4, 6]));
        else if (behavior === 'falling') deltas.push(pick([-2, -4, -6]));
        else deltas.push(0);
      } else {
        if (behavior === 'rising') deltas.push(pick([-4, -2, -2, 0]));
        else if (behavior === 'falling') deltas.push(pick([2, 2, 4, 0]));
        else deltas.push(pick([-4, -2, 2, 4]));
      }
    }

    // Za lep i raznovrstan grafik, osiguraj da nisu sva 3 preostala identična nuli
    const others = deltas.filter((_, idx) => idx !== targetIdx);
    if (behavior === 'rising' && !others.some((d) => d < 0)) continue;
    if (behavior === 'falling' && !others.some((d) => d > 0)) continue;
    if (behavior === 'constant' && (!others.some((d) => d > 0) || !others.some((d) => d < 0))) {
      continue;
    }

    // Izračunaj opseg relativnih pomaka da nađemo validnu parnu početnu temperaturu u [4, 22]
    const rel = [0];
    for (let i = 0; i < 4; i += 1) {
      rel.push(rel[i] + deltas[i]);
    }
    const minRel = Math.min(...rel);
    const maxRel = Math.max(...rel);

    const lowStart = Math.max(4, 4 - minRel);
    const highStart = Math.min(22, 22 - maxRel);
    if (lowStart > highStart) continue;

    const validStarts = [];
    for (let s = lowStart; s <= highStart; s += 1) {
      if (s % 2 === 0) validStarts.push(s);
    }
    if (validStarts.length === 0) continue;

    const startVal = pick(validStarts);
    const temps = rel.map((r) => startVal + r);

    // Finalna bezbednosna provera broja intervala traženog tipa
    let matchingCount = 0;
    for (let i = 0; i < 4; i += 1) {
      const d = temps[i + 1] - temps[i];
      if (
        (behavior === 'rising' && d > 0) ||
        (behavior === 'falling' && d < 0) ||
        (behavior === 'constant' && d === 0)
      ) {
        matchingCount += 1;
      }
    }
    if (matchingCount !== 1) continue;

    return { temps, targetIdx };
  }

  // Deterministički bezbedan fallback
  if (behavior === 'rising') {
    return { temps: [18, 14, 14, 20, 16], targetIdx: 2 };
  }
  if (behavior === 'falling') {
    return { temps: [8, 12, 16, 10, 10], targetIdx: 2 };
  }
  return { temps: [8, 14, 14, 18, 12], targetIdx: 1 };
}

function describeIntervalChange(y1, y2) {
  if (y2 > y1) return 'rasla';
  if (y2 < y1) return 'opadala';
  return 'ostala nepromenjena';
}

function genB5_4() {
  const behavior = pick(['rising', 'falling', 'constant']);
  const { temps, targetIdx } = generateMonotonicIntervalSeries(behavior);

  const points = HOURS_5_4.map((x, idx) => ({ x, y: temps[idx] }));
  const visual = {
    type: 'line-chart',
    xLabel: 'Vreme ([[h]])',
    yLabel: 'Temperatura ([[°C]])',
    xTicks: HOURS_5_4.slice(),
    yMin: 0,
    yMax: 24,
    yStep: 2,
    points,
    highlightPointOnSolution: null,
    highlightSegmentOnSolution: { fromIndex: targetIdx, toIndex: targetIdx + 1 }
  };

  const correctLabel = INTERVAL_LABELS_5_4[targetIdx];
  const distractors = [];

  for (let i = 0; i < 4; i += 1) {
    if (i === targetIdx) continue;
    const h1 = HOURS_5_4[i];
    const h2 = HOURS_5_4[i + 1];
    const y1 = temps[i];
    const y2 = temps[i + 1];
    const actual = describeIntervalChange(y1, y2);
    distractors.push({
      label: INTERVAL_LABELS_5_4[i],
      valueKey: i,
      mistakeNote: `Od [[${h1}]] do [[${h2}]] časova temperatura je ${actual} (sa [[${y1} °C]] na [[${y2} °C]]).`
    });
  }

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: targetIdx },
    distractors
  );

  const tStart = HOURS_5_4[targetIdx];
  const tEnd = HOURS_5_4[targetIdx + 1];
  const yStart = temps[targetIdx];
  const yEnd = temps[targetIdx + 1];

  let prompt, hint, step2;
  if (behavior === 'rising') {
    prompt =
      'Na grafikonu je prikazana promena temperature vazduha od [[8]] do [[16]] časova. U kom vremenskom intervalu je temperatura RASLA?';
    hint = 'Temperatura raste na onom delu grafikona gde se linija penje nagore gledano s leva nadesno.';
    step2 = `Od [[${tStart}]] do [[${tEnd}]] časova temperatura se povećala sa [[${yStart} °C]] na [[${yEnd} °C]].`;
  } else if (behavior === 'falling') {
    prompt =
      'Na grafikonu je prikazana promena temperature vazduha od [[8]] do [[16]] časova. U kom vremenskom intervalu je temperatura OPADALA?';
    hint = 'Temperatura opada na onom delu grafikona gde se linija spušta nadole gledano s leva nadesno.';
    step2 = `Od [[${tStart}]] do [[${tEnd}]] časova temperatura se smanjila sa [[${yStart} °C]] na [[${yEnd} °C]].`;
  } else {
    prompt =
      'Na grafikonu je prikazana promena temperature vazduha od [[8]] do [[16]] časova. U kom vremenskom intervalu je temperatura OSTALA NEPROMENJENA?';
    hint = 'Temperatura ostaje nepromenjena (konstantna) tamo gde je linija grafikona potpuno horizontalna (ravna).';
    step2 = `Od [[${tStart}]] do [[${tEnd}]] časova linija je horizontalna — temperatura je sve vreme bila [[${yStart} °C]].`;
  }

  return {
    id: nextTaskId(TOPIC_5, 'AF-B5-4'),
    topicId: TOPIC_5,
    archetype: 'AF-B5-4',
    kind: 'mc4',
    prompt,
    visual,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint,
    steps: [
      'Posmatramo smer izlomljene linije u svakom dvočasovnom intervalu s leva nadesno.',
      step2,
      `Tačan odgovor je: ${correctLabel}.`
    ]
  };
}

/* ============================================================================
 * MAPA GENERATORA I REGISTRACIJA (5 tema × 18 arhetipova)
 * ============================================================================ */

export const ALGEBRA_BASIC_GENERATORS = {
  [TOPIC_1]: [
    { id: 'algebra-basic-B1-1', archetype: 'AF-B1-1', kind: 'num', generate: genB1_1 },
    { id: 'algebra-basic-B1-2', archetype: 'AF-B1-2', kind: 'mc4', generate: genB1_2 },
    { id: 'algebra-basic-B1-3', archetype: 'AF-B1-3', kind: 'mc4', generate: genB1_3 }
  ],
  [TOPIC_2]: [
    { id: 'algebra-basic-B2-1', archetype: 'AF-B2-1', kind: 'mc4', generate: genB2_1 },
    { id: 'algebra-basic-B2-2', archetype: 'AF-B2-2', kind: 'mc4', generate: genB2_2 },
    { id: 'algebra-basic-B2-3', archetype: 'AF-B2-3', kind: 'mc4', generate: genB2_3 }
  ],
  [TOPIC_3]: [
    { id: 'algebra-basic-B3-1', archetype: 'AF-B3-1', kind: 'num', generate: genB3_1 },
    { id: 'algebra-basic-B3-2', archetype: 'AF-B3-2', kind: 'num', generate: genB3_2 },
    { id: 'algebra-basic-B3-3', archetype: 'AF-B3-3', kind: 'mc4', generate: genB3_3 },
    { id: 'algebra-basic-B3-4', archetype: 'AF-B3-4', kind: 'num', generate: genB3_4 }
  ],
  [TOPIC_4]: [
    { id: 'algebra-basic-B4-1', archetype: 'AF-B4-1', kind: 'mc4', generate: genB4_1 },
    { id: 'algebra-basic-B4-2', archetype: 'AF-B4-2', kind: 'mc4', generate: genB4_2 },
    { id: 'algebra-basic-B4-3', archetype: 'AF-B4-3', kind: 'mc4', generate: genB4_3 },
    { id: 'algebra-basic-B4-4', archetype: 'AF-B4-4', kind: 'mc4', generate: genB4_4 }
  ],
  [TOPIC_5]: [
    { id: 'algebra-basic-B5-1', archetype: 'AF-B5-1', kind: 'num', generate: genB5_1 },
    { id: 'algebra-basic-B5-2', archetype: 'AF-B5-2', kind: 'mc4', generate: genB5_2 },
    { id: 'algebra-basic-B5-3', archetype: 'AF-B5-3', kind: 'num', generate: genB5_3 },
    { id: 'algebra-basic-B5-4', archetype: 'AF-B5-4', kind: 'mc4', generate: genB5_4 }
  ]
};

export const ALL_ALGEBRA_BASIC_GENERATORS = Object.values(ALGEBRA_BASIC_GENERATORS).flat();

/**
 * Registruje sve generatore za MA.1.2 (algebra-funkcije:basic:1..5) u centralni registar.
 * Idempotentno: može se bezbedno pozvati više puta.
 */
export function registerAlgebraBasicTasks() {
  for (const [topicId, generators] of Object.entries(ALGEBRA_BASIC_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}

// Automatska registracija pri uvozu modula
registerAlgebraBasicTasks();
