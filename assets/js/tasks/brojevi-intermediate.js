/**
 * Faza 2 — Matematički generatori za oblast:
 * Brojevi i operacije sa njima — Srednji nivo (MA.2.1)
 *
 * Pokriva svih 5 tema (brojevi-operacije:intermediate:1 .. 5) i tačno 18 pedagoških arhetipova
 * (BR-S1-1 .. BR-S5-3: 12 mc4 + 6 num).
 * Čist ES modul bez spoljnih zavisnosti, bez .toFixed(), bez float grešaka u računici,
 * bez eval/innerHTML.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), znak ≈, koren √, eksponenti ²³⁴... i [[...]] zaštita za ćirilicu.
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

/**
 * Tačna celobrojna racionalna aritmetika (uvek skraćeno, den > 0, bez -0).
 */
function rat(num, den = 1) {
  if (den === 0) throw new Error('Deljenje nulom u racionalnom broju');
  const n0 = Math.trunc(num);
  const d0 = Math.trunc(den);
  if (n0 === 0) return { num: 0, den: 1 };
  const sign = (n0 < 0) !== (d0 < 0) ? -1 : 1;
  const a = Math.abs(n0);
  const b = Math.abs(d0);
  const g = gcd(a, b);
  return { num: sign * (a / g), den: b / g };
}

function ratAdd(x, y) {
  return rat(x.num * y.den + y.num * x.den, x.den * y.den);
}

function ratSub(x, y) {
  return rat(x.num * y.den - y.num * x.den, x.den * y.den);
}

function ratMul(x, y) {
  return rat(x.num * y.num, x.den * y.den);
}

function ratDiv(x, y) {
  if (y.num === 0) throw new Error('Deljenje nulom u ratDiv');
  return rat(x.num * y.den, x.den * y.num);
}

function ratNeg(x) {
  return x.num === 0 ? { num: 0, den: 1 } : { num: -x.num, den: x.den };
}

function ratCmp(x, y) {
  const diff = x.num * y.den - y.num * x.den;
  return diff < 0 ? -1 : diff > 0 ? 1 : 0;
}

function ratKey(r) {
  const c = rat(r.num, r.den);
  return `${c.num}/${c.den}`;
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

function fmtAfterOp(n) {
  return n < 0 ? `(${fmtInt(n)})` : fmtInt(n);
}

/**
 * Tačno formatiranje decimalnog broja iz skaliranog celog broja (npr. -125, decimals = 2 -> '−1,25').
 */
function fmtScaledDecimal(scaledInt, decimals, { stripTrailingZeros = true } = {}) {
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
 * Formatira racionalan broj kao konačan decimalni ako imenilac deli 1000, inače null.
 */
function ratToDecimalString(r) {
  const c = rat(r.num, r.den);
  if (c.den === 1) return fmtInt(c.num);
  if (10 % c.den === 0) return fmtScaledDecimal(c.num * (10 / c.den), 1, { stripTrailingZeros: true });
  if (100 % c.den === 0) return fmtScaledDecimal(c.num * (100 / c.den), 2, { stripTrailingZeros: true });
  if (1000 % c.den === 0) return fmtScaledDecimal(c.num * (1000 / c.den), 3, { stripTrailingZeros: true });
  return null;
}

/**
 * Formatira racionalan broj kao skraćeni razlomak ili ceo broj.
 */
function fmtRat(r) {
  const c = rat(r.num, r.den);
  if (c.num === 0) return '0';
  if (c.den === 1) return fmtInt(c.num);
  const sign = c.num < 0 ? '−' : '';
  return `${sign}${Math.abs(c.num)}/${c.den}`;
}

function fmtRatAfterOp(r) {
  const c = rat(r.num, r.den);
  return c.num < 0 ? `(${fmtRat(c)})` : fmtRat(c);
}

const SUPERSCRIPT_DIGITS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

function toSuperscript(n) {
  const clean = Math.trunc(n);
  const neg = clean < 0 ? '⁻' : '';
  const digits = String(Math.abs(clean))
    .split('')
    .map((ch) => SUPERSCRIPT_DIGITS[Number(ch)] || ch)
    .join('');
  return `${neg}${digits}`;
}

/**
 * Srpska promena imenica uz brojeve:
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
// TEMA 1: Složeni brojevni izrazi sa razlomcima, decimalnim brojevima,
//         zagradama i stepenima (brojevi-operacije:intermediate:1)
// ============================================================================

const TOPIC_1 = 'brojevi-operacije:intermediate:1';

/**
 * BR-S1-1 (num): Složeni celobrojni izraz sa zagradama i kvadratima (zamka −a² vs (−a)²).
 */
function genBRS1_1() {
  const variant = pick(['parenSquareFirst', 'negSquareFirst']);

  if (variant === 'parenSquareFirst') {
    const a = randInt(2, 6);
    const k = randInt(2, 5);
    const b = randInt(2, 7);
    const diff = randInt(2, 6);
    const c = b + diff; // b − c = −diff < 0

    const sq = a * a;
    const inner = b - c; // −diff
    const prod = k * inner; // −k*diff
    const ans = sq - prod; // a² + k*diff

    const expr = `(−${a})² − ${k} · (${b} − ${c})`;

    return {
      id: nextTaskId(TOPIC_1, 'BR-S1-1'),
      topicId: TOPIC_1,
      archetype: 'BR-S1-1',
      kind: 'num',
      prompt: `Izračunaj vrednost brojevnog izraza: [[${expr}]].`,
      hint: `Prvo izračunaj kvadrat negativnog broja [[(−${a})²]] i vrednost u zagradi [[${b} − ${c}]], pa tek onda množi i oduzmi.`,
      answer: {
        numericValue: ans,
        display: fmtInt(ans),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Kvadrat negativnog broja u zagradi je pozitivan: [[(−${a})² = ${sq}]].`,
        `Izračunamo vrednost u zagradi: [[${b} − ${c} = ${fmtInt(inner)}]].`,
        `Množimo pre oduzimanja: [[${k} · (${fmtInt(inner)}) = ${fmtInt(prod)}]].`,
        `Oduzimanje negativnog broja prelazi u sabiranje: [[${sq} − (${fmtInt(prod)}) = ${sq} + ${Math.abs(prod)} = ${fmtInt(ans)}]].`
      ],
      visual: null,
      meta: { variant, a, k, b, c }
    };
  }

  // variant === 'negSquareFirst': −a² + (−b)² · (c − d)
  const a = randInt(2, 6);
  const b = randInt(2, 4);
  const c = randInt(2, 6);
  const diff = randInt(2, 4);
  const d = c + diff; // c − d = −diff

  const negSq = -(a * a);
  const bSq = b * b;
  const inner = c - d;
  const prod = bSq * inner;
  const ans = negSq + prod;

  const expr = `−${a}² + (−${b})² · (${c} − ${d})`;

  return {
    id: nextTaskId(TOPIC_1, 'BR-S1-1'),
    topicId: TOPIC_1,
    archetype: 'BR-S1-1',
    kind: 'num',
    prompt: `Izračunaj vrednost brojevnog izraza: [[${expr}]].`,
    hint: `Pažljivo razlikuj [[−${a}² = −(${a}²)]] od [[(−${b})² = (−${b}) · (−${b})]]! Prvo izračunaj stepene i zagradu.`,
    answer: {
      numericValue: ans,
      display: fmtInt(ans),
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Minus ispred [[${a}²]] nije u zagradi, pa je [[−${a}² = ${fmtInt(negSq)}]].`,
      `Broj [[−${b}]] jeste u zagradi, pa je [[(−${b})² = ${bSq}]].`,
      `U zagradi dobijamo [[${c} − ${d} = ${fmtInt(inner)}]], a zatim množimo: [[${bSq} · (${fmtInt(inner)}) = ${fmtInt(prod)}]].`,
      `Sabiramo: [[${fmtInt(negSq)} + (${fmtInt(prod)}) = ${fmtInt(ans)}]].`
    ],
    visual: null,
    meta: { variant, a, b, c, d }
  };
}

/**
 * BR-S1-2 (mc4): Složeni izraz sa razlomcima (zagrade + množenje ili deljenje).
 */
function genBRS1_2() {
  const TEMPLATES = [
    // (f1 op1 f2) op2 f3 — svi razlomci čisti, rezultati skraćeni sa malim imeniocem
    { n1: 1, d1: 2, n2: 1, d2: 3, op1: '+', op2: '·', n3: 3, d3: 5 },
    { n1: 3, d1: 4, n2: 1, d2: 6, op1: '−', op2: '·', n3: 6, d3: 7 },
    { n1: 2, d1: 3, n2: 1, d2: 4, op1: '+', op2: ':', n3: 11, d3: 6 },
    { n1: 5, d1: 6, n2: 1, d2: 4, op1: '−', op2: ':', n3: 7, d3: 8 },
    { n1: 3, d1: 5, n2: 1, d2: 2, op1: '+', op2: '·', n3: 5, d3: 11 },
    { n1: 5, d1: 8, n2: 1, d2: 4, op1: '−', op2: ':', n3: 3, d3: 4 },
    { n1: 1, d1: 3, n2: 3, d2: 4, op1: '+', op2: '·', n3: 4, d3: 13 },
    { n1: 7, d1: 8, n2: 1, d2: 2, op1: '−', op2: '·', n3: 4, d3: 3 },
    { n1: 2, d1: 5, n2: 1, d2: 3, op1: '+', op2: ':', n3: 11, d3: 10 },
    { n1: 4, d1: 5, n2: 1, d2: 2, op1: '−', op2: ':', n3: 3, d3: 5 },
    { n1: 3, d1: 4, n2: 2, d2: 5, op1: '−', op2: '·', n3: 5, d3: 7 },
    { n1: 1, d1: 4, n2: 2, d2: 3, op1: '+', op2: ':', n3: 11, d3: 8 },
    { n1: 5, d1: 6, n2: 1, d2: 3, op1: '−', op2: '·', n3: 3, d3: 4 },
    { n1: 3, d1: 8, n2: 1, d2: 6, op1: '+', op2: ':', n3: 13, d3: 12 },
    { n1: 2, d1: 3, n2: 1, d2: 5, op1: '−', op2: '·', n3: 5, d3: 14 },
    { n1: 7, d1: 10, n2: 1, d2: 4, op1: '−', op2: ':', n3: 3, d3: 5 }
  ];

  const tpl = pick(TEMPLATES);
  const f1 = rat(tpl.n1, tpl.d1);
  const f2 = rat(tpl.n2, tpl.d2);
  const f3 = rat(tpl.n3, tpl.d3);

  const inner = tpl.op1 === '+' ? ratAdd(f1, f2) : ratSub(f1, f2);
  const ans = tpl.op2 === '·' ? ratMul(inner, f3) : ratDiv(inner, f3);
  const commonDen = lcm(f1.den, f2.den);
  const m1 = commonDen / f1.den;
  const m2 = commonDen / f2.den;

  const expr = `(${fmtRat(f1)} ${tpl.op1} ${fmtRat(f2)}) ${tpl.op2} ${fmtRat(f3)}`;

  // Pedagoški distraktori
  const wrongOp2 = tpl.op2 === ':' ? ratMul(inner, f3) : ratDiv(inner, f3);
  const noParenRight = tpl.op2 === '·' ? ratMul(f2, f3) : ratDiv(f2, f3);
  const noParen = tpl.op1 === '+' ? ratAdd(f1, noParenRight) : ratSub(f1, noParenRight);
  const flippedInnerOp = tpl.op1 === '+' ? ratSub(f1, f2) : ratAdd(f1, f2);
  const wrongInnerOpAns =
    flippedInnerOp.num !== 0
      ? tpl.op2 === '·'
        ? ratMul(flippedInnerOp, f3)
        : ratDiv(flippedInnerOp, f3)
      : ratAdd(ans, rat(1, ans.den));
  const recipAns = ans.num !== 0 ? rat(ans.den, ans.num) : rat(1, 2);

  const candidates = [
    {
      label: `[[${fmtRat(wrongOp2)}]]`,
      valueKey: ratKey(wrongOp2),
      mistakeNote:
        tpl.op2 === ':'
          ? `Deljenje razlomkom znači množenje njegovim recipročnim brojem ([[${fmtRat(rat(f3.den, f3.num))}]]), a ne direktno množenje sa [[${fmtRat(f3)}]].`
          : `U izrazu stoji množenje sa [[${fmtRat(f3)}]], a ne deljenje razlomkom.`
    },
    {
      label: `[[${fmtRat(noParen)}]]`,
      valueKey: ratKey(noParen),
      mistakeNote: 'Zagrada ima prednost: prvo izračunaj izraz u zagradi, pa tek onda rezultat pomnoži ili podeli.'
    },
    {
      label: `[[${fmtRat(wrongInnerOpAns)}]]`,
      valueKey: ratKey(wrongInnerOpAns),
      mistakeNote: `Proveri računsku operaciju u zagradi — u zadatku je [[${tpl.op1}]].`
    },
    {
      label: `[[${fmtRat(recipAns)}]]`,
      valueKey: ratKey(recipAns),
      mistakeNote: 'Dobijen je recipročan razlomak — proveri koji razlomak se okreće pri deljenju.'
    },
    {
      label: `[[${fmtRat(ratAdd(ans, rat(1, Math.max(2, ans.den))))}]]`,
      valueKey: ratKey(ratAdd(ans, rat(1, Math.max(2, ans.den)))),
      mistakeNote: 'Proveri proširivanje razlomaka na zajednički imenilac i skraćivanje na kraju.'
    },
    {
      label: `[[${fmtRat(ratSub(ans, rat(1, Math.max(2, ans.den))))}]]`,
      valueKey: ratKey(ratSub(ans, rat(1, Math.max(2, ans.den)))),
      mistakeNote: 'Proveri proširivanje razlomaka na zajednički imenilac i skraćivanje na kraju.'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtRat(ans)}]]`, valueKey: ratKey(ans) },
    candidates
  );

  const step3 =
    tpl.op2 === ':'
      ? `Deljenje pretvaramo u množenje recipročnim razlomkom: [[${fmtRat(inner)} : ${fmtRat(f3)} = ${fmtRat(inner)} · ${fmtRat(rat(f3.den, f3.num))} = ${fmtRat(ans)}]].`
      : `Množimo i skraćujemo: [[${fmtRat(inner)} · ${fmtRat(f3)} = ${fmtRat(ans)}]].`;

  return {
    id: nextTaskId(TOPIC_1, 'BR-S1-2'),
    topicId: TOPIC_1,
    archetype: 'BR-S1-2',
    kind: 'mc4',
    prompt: `Izračunaj vrednost izraza [[${expr}]].`,
    hint: `Prvo svedi razlomke u zagradi na zajednički imenilac [[${commonDen}]], a zatim izvrši ${tpl.op2 === ':' ? 'deljenje množenjem recipročnim razlomkom' : 'množenje i skraćivanje'}.`,
    options,
    correctOptionId,
    answer: {
      numericValue: { num: ans.num, den: ans.den },
      display: fmtRat(ans),
      unit: ''
    },
    steps: [
      `Najmanji zajednički imenilac za [[${f1.den}]] i [[${f2.den}]] je [[${commonDen}]].`,
      `Izračunamo zagradu: [[${f1.num * m1}/${commonDen} ${tpl.op1} ${f2.num * m2}/${commonDen} = ${fmtRat(inner)}]].`,
      step3
    ],
    visual: null,
    meta: { ...tpl, ans }
  };
}

/**
 * BR-S1-3 (mc4): Izraz sa decimalnim brojevima i zagradama ((x − y) : d ± g),
 * čista celobrojna aritmetika u desetima i stotim delovima.
 */
function genBRS1_3() {
  // d u desetima (0,2; 0,4; 0,5; 0,6; 0,8; 1,2; 1,5; 2,5)
  const d10 = pick([2, 4, 5, 6, 8, 12, 15, 25]);
  // Količnik q u desetima (višekratnik 0,5) tako da je diff100 = q10 * d10 tačan stoti deo
  const qSteps = pick([-35, -25, -20, -15, 15, 20, 25, 30, 35, 40, 45]);
  const q10 = qSteps;
  const diff100 = q10 * d10; // tačan broj u stotim delovima (diff = diff100 / 100)

  // Izaberi x100 i y100 tako da x100 - y100 = diff100, oba pozitivna decimalna broja
  const baseMin = Math.max(120, Math.abs(diff100) + 60);
  const y100 = randInt(Math.ceil(baseMin / 10), Math.ceil(baseMin / 10) + 25) * 10;
  const x100 = y100 + diff100;

  const op2 = pick(['+', '−']);
  const g10 = pick([5, 8, 12, 15, 16, 18, 22, 24, 25, 35]);

  const ans10 = op2 === '+' ? q10 + g10 : q10 - g10;

  const xStr = fmtScaledDecimal(x100, 2, { stripTrailingZeros: true });
  const yStr = fmtScaledDecimal(y100, 2, { stripTrailingZeros: true });
  const dStr = fmtScaledDecimal(d10, 1, { stripTrailingZeros: true });
  const gStr = fmtScaledDecimal(g10, 1, { stripTrailingZeros: true });
  const diffStr = fmtScaledDecimal(diff100, 2, { stripTrailingZeros: true });
  const qStr = fmtScaledDecimal(q10, 1, { stripTrailingZeros: true });
  const ansStr = fmtScaledDecimal(ans10, 1, { stripTrailingZeros: true });

  const expr = `(${xStr} − ${yStr}) : ${dStr} ${op2} ${gStr}`;

  // Distraktori
  const decShift10 = op2 === '+' ? q10 * 10 + g10 : q10 * 10 - g10;
  const flippedQSign = op2 === '+' ? -q10 + g10 : -q10 - g10;
  const flippedOp2 = op2 === '+' ? q10 - g10 : q10 + g10;
  const forgotDiv10 = Math.trunc(diff100 / 10) + (op2 === '+' ? g10 : -g10);

  const candidates = [
    {
      label: `[[${fmtScaledDecimal(flippedQSign, 1, { stripTrailingZeros: true })}]]`,
      valueKey: `d10:${flippedQSign}`,
      mistakeNote: `Proveri predznak razlike u zagradi: [[${xStr} − ${yStr} = ${diffStr}]].`
    },
    {
      label: `[[${fmtScaledDecimal(flippedOp2, 1, { stripTrailingZeros: true })}]]`,
      valueKey: `d10:${flippedOp2}`,
      mistakeNote: `Posle deljenja treba izvršiti [[${op2} ${gStr}]], a ne suprotnu operaciju.`
    },
    {
      label: `[[${fmtScaledDecimal(decShift10, 1, { stripTrailingZeros: true })}]]`,
      valueKey: `d10:${decShift10}`,
      mistakeNote: 'Pažljivo sa pomeranjem decimalnog zareza pri deljenju decimalnim brojem!'
    },
    {
      label: `[[${fmtScaledDecimal(forgotDiv10, 1, { stripTrailingZeros: true })}]]`,
      valueKey: `d10:${forgotDiv10}`,
      mistakeNote: `Rezultat u zagradi mora prvo da se podeli sa [[${dStr}]].`
    },
    {
      label: `[[${fmtScaledDecimal(ans10 + 10, 1, { stripTrailingZeros: true })}]]`,
      valueKey: `d10:${ans10 + 10}`,
      mistakeNote: 'Proveri još jednom sabiranje/oduzimanje decimalnih brojeva.'
    },
    {
      label: `[[${fmtScaledDecimal(ans10 - 10, 1, { stripTrailingZeros: true })}]]`,
      valueKey: `d10:${ans10 - 10}`,
      mistakeNote: 'Proveri još jednom sabiranje/oduzimanje decimalnih brojeva.'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: `d10:${ans10}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'BR-S1-3'),
    topicId: TOPIC_1,
    archetype: 'BR-S1-3',
    kind: 'mc4',
    prompt: `Izračunaj vrednost brojevnog izraza: [[${expr}]].`,
    hint: `Prvo izračunaj razliku u zagradi, pa pri deljenju sa [[${dStr}]] pomeri decimalni zarez za jedno mesto udesno kod oba broja.`,
    options,
    correctOptionId,
    answer: {
      numericValue: { num: ans10, den: 10 },
      display: ansStr,
      unit: ''
    },
    steps: [
      `Izračunamo razliku u zagradi: [[${xStr} − ${yStr} = ${diffStr}]].`,
      `Delimo sa [[${dStr}]] (proširimo sa [[10]]): [[${diffStr} : ${dStr} = ${qStr}]].`,
      `Na kraju: [[${qStr} ${op2} ${gStr} = ${ansStr}]].`
    ],
    visual: null,
    meta: { x100, y100, d10, q10, op2, g10, ans10 }
  };
}

/**
 * BR-S1-4 (mc4): Stepeni celih brojeva (parni/neparni izložilac za −1, kvadrat i kub).
 */
function genBRS1_4() {
  const n = pick([15, 16, 17, 18, 2025, 2026, 2027]);
  const nEven = n % 2 === 0;
  const powNeg1 = nEven ? 1 : -1;

  const baseCube = pick([-2, -3]);
  const cubeVal = baseCube * baseCube * baseCube; // -8 ili -27
  const a = randInt(2, 5);
  const aSq = a * a;

  const variant = pick(['formA', 'formB']);
  let expr;
  let ans;
  let wrongParity;
  let wrongCubeSign;
  let wrongNegSq;
  let steps;

  if (variant === 'formA') {
    // (−1)ⁿ + (−2)³ − a²
    expr = `(−1)${toSuperscript(n)} + (${fmtInt(baseCube)})³ − ${a}²`;
    ans = powNeg1 + cubeVal - aSq;
    wrongParity = -powNeg1 + cubeVal - aSq;
    wrongCubeSign = powNeg1 + Math.abs(cubeVal) - aSq;
    wrongNegSq = powNeg1 + cubeVal + aSq;
    steps = [
      `Pošto je izložilac [[${n}]] ${nEven ? 'paran' : 'neparan'}, važi [[(−1)${toSuperscript(n)} = ${fmtInt(powNeg1)}]].`,
      `Treći stepen negativnog broja je negativan: [[(${fmtInt(baseCube)})³ = ${fmtInt(cubeVal)}]].`,
      `Kod [[−${a}²]] kvadriramo samo [[${a}]], pa je [[−${a}² = ${fmtInt(-aSq)}]].`,
      `Računamo redom: [[${fmtInt(powNeg1)} + (${fmtInt(cubeVal)}) − ${aSq} = ${fmtInt(ans)}]].`
    ];
  } else {
    // (−2)⁴ − (−1)ⁿ · a² + (−b)³
    const fourBase = 2;
    const fourVal = 16;
    expr = `(−${fourBase})⁴ − (−1)${toSuperscript(n)} · ${a}² + (${fmtInt(baseCube)})³`;
    ans = fourVal - powNeg1 * aSq + cubeVal;
    wrongParity = fourVal - -powNeg1 * aSq + cubeVal;
    wrongCubeSign = fourVal - powNeg1 * aSq + Math.abs(cubeVal);
    wrongNegSq = -fourVal - powNeg1 * aSq + cubeVal;
    steps = [
      `Parni stepen daje pozitivan broj: [[(−${fourBase})⁴ = ${fourVal}]].`,
      `Pošto je [[${n}]] ${nEven ? 'paran' : 'neparan'}, važi [[(−1)${toSuperscript(n)} = ${fmtInt(powNeg1)}]], pa je [[(−1)${toSuperscript(n)} · ${a}² = ${fmtInt(powNeg1 * aSq)}]].`,
      `Neparni stepen daje negativan broj: [[(${fmtInt(baseCube)})³ = ${fmtInt(cubeVal)}]].`,
      `Sabiramo i oduzimamo: [[${fourVal} − ${fmtAfterOp(powNeg1 * aSq)} + (${fmtInt(cubeVal)}) = ${fmtInt(ans)}]].`
    ];
  }

  const candidates = [
    {
      label: `[[${fmtInt(wrongParity)}]]`,
      valueKey: `int:${wrongParity}`,
      mistakeNote: `Proveri parnost izložioca [[${n}]]: [[(−1)]] na ${nEven ? 'paran stepen je [[1]]' : 'neparan stepen je [[−1]]'}.`
    },
    {
      label: `[[${fmtInt(wrongCubeSign)}]]`,
      valueKey: `int:${wrongCubeSign}`,
      mistakeNote: `Neparni stepen negativnog broja je negativan: [[(${fmtInt(baseCube)})³ = ${fmtInt(cubeVal)}]].`
    },
    {
      label: `[[${fmtInt(wrongNegSq)}]]`,
      valueKey: `int:${wrongNegSq}`,
      mistakeNote:
        variant === 'formA'
          ? `Izraz [[−${a}²]] znači [[−(${a}²) = ${fmtInt(-aSq)}]], a ne [[+${aSq}]].`
          : `Izraz [[(−2)⁴]] ima negativan broj u zagradi na parnom stepenu, pa je [[+16]], a ne [[−16]].`
    },
    {
      label: `[[${fmtInt(ans + 2)}]]`,
      valueKey: `int:${ans + 2}`,
      mistakeNote: 'Proveri korak po korak sabiranje i oduzimanje celih brojeva.'
    },
    {
      label: `[[${fmtInt(ans - 2)}]]`,
      valueKey: `int:${ans - 2}`,
      mistakeNote: 'Proveri korak po korak sabiranje i oduzimanje celih brojeva.'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(ans)}]]`, valueKey: `int:${ans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'BR-S1-4'),
    topicId: TOPIC_1,
    archetype: 'BR-S1-4',
    kind: 'mc4',
    prompt: `Kolika je vrednost izraza [[${expr}]]?`,
    hint: 'Prvo odredi znak svakog stepena: paran izložilac od negativnog broja u zagradi daje +, a neparan daje −.',
    options,
    correctOptionId,
    answer: {
      numericValue: ans,
      display: fmtInt(ans),
      unit: ''
    },
    steps,
    visual: null,
    meta: { variant, n, baseCube, a, ans }
  };
}

// ============================================================================
// TEMA 2: Pretvaranje razlomaka u decimalne brojeve i obrnuto
//         u višestepenom računanju (brojevi-operacije:intermediate:2)
// ============================================================================

const TOPIC_2 = 'brojevi-operacije:intermediate:2';

/**
 * BR-S2-1 (num): Mešoviti izraz konačni decimalni broj + razlomak (prihvata i decimalni i razlomak!).
 */
function genBRS2_1() {
  const TEMPLATES = [
    // a/b + dec · c/d
    {
      type: 'fracPlusDecMulFrac',
      f1: [3, 4],
      dec10: 12,
      f2: [5, 8],
      hintMode: 'decimal'
    },
    {
      type: 'fracPlusDecMulFrac',
      f1: [1, 4],
      dec10: 15,
      f2: [3, 5],
      hintMode: 'decimal'
    },
    {
      type: 'fracPlusDecMulFrac',
      f1: [2, 5],
      dec10: 24,
      f2: [3, 8],
      hintMode: 'decimal'
    },
    {
      type: 'fracPlusDecMulFrac',
      f1: [7, 8],
      dec10: 15,
      f2: [1, 4],
      hintMode: 'decimal'
    },
    {
      type: 'decMinusFracMulDec',
      decA10: 24,
      f1: [3, 5],
      decB10: 15
    },
    {
      type: 'decMinusFracMulDec',
      decA10: 35,
      f1: [3, 4],
      decB10: 12
    },
    {
      type: 'decMinusFracMulDec',
      decA10: 18,
      f1: [5, 8],
      decB10: 16
    },
    {
      type: 'decMinusFracMulDec',
      decA10: 42,
      f1: [4, 5],
      decB10: 25
    },
    {
      type: 'parenDecPlusFracMulFrac',
      decA10: 15,
      f1: [3, 4],
      f2: [4, 5]
    },
    {
      type: 'parenDecPlusFracMulFrac',
      decA10: 12,
      f1: [3, 5],
      f2: [5, 4]
    },
    {
      type: 'parenDecPlusFracMulFrac',
      decA10: 25,
      f1: [1, 2],
      f2: [3, 4]
    },
    {
      type: 'parenDecPlusFracMulFrac',
      decA10: 8,
      f1: [7, 10],
      f2: [3, 5]
    }
  ];

  const tpl = pick(TEMPLATES);
  let expr;
  let ans;
  let steps;
  let hint;

  if (tpl.type === 'fracPlusDecMulFrac') {
    const f1 = rat(tpl.f1[0], tpl.f1[1]);
    const dec = rat(tpl.dec10, 10);
    const f2 = rat(tpl.f2[0], tpl.f2[1]);
    const prod = ratMul(dec, f2);
    ans = ratAdd(f1, prod);
    const decStr = fmtScaledDecimal(tpl.dec10, 1, { stripTrailingZeros: true });
    const f1Dec = ratToDecimalString(f1);
    const prodDec = ratToDecimalString(prod);
    const ansDec = ratToDecimalString(ans);

    expr = `${fmtRat(f1)} + ${decStr} · ${fmtRat(f2)}`;
    hint = `Prvo pomnoži [[${decStr}]] i [[${fmtRat(f2)}]], pa saberi sa [[${fmtRat(f1)}]] (možeš sve pretvoriti u decimalne brojeve ili razlomke).`;
    steps = [
      `Pretvaramo [[${decStr} = ${fmtRat(dec)}]] i prvo izvršavamo množenje: [[${fmtRat(dec)} · ${fmtRat(f2)} = ${fmtRat(prod)} = ${prodDec}]].`,
      `Razlomak [[${fmtRat(f1)}]] zapisujemo kao decimalni broj: [[${fmtRat(f1)} = ${f1Dec}]].`,
      `Sabiramo: [[${f1Dec} + ${prodDec} = ${ansDec}]] (ili kao razlomak [[${fmtRat(ans)}]]).`
    ];
  } else if (tpl.type === 'decMinusFracMulDec') {
    const decA = rat(tpl.decA10, 10);
    const f1 = rat(tpl.f1[0], tpl.f1[1]);
    const decB = rat(tpl.decB10, 10);
    const prod = ratMul(f1, decB);
    ans = ratSub(decA, prod);
    const decAStr = fmtScaledDecimal(tpl.decA10, 1, { stripTrailingZeros: true });
    const decBStr = fmtScaledDecimal(tpl.decB10, 1, { stripTrailingZeros: true });
    const f1Dec = ratToDecimalString(f1);
    const prodDec = ratToDecimalString(prod);
    const ansDec = ratToDecimalString(ans);

    expr = `${decAStr} − ${fmtRat(f1)} · ${decBStr}`;
    hint = `Pretvori razlomak [[${fmtRat(f1)}]] u decimalni broj i zapamti da množenje ima prednost nad oduzimanjem.`;
    steps = [
      `Pretvaramo razlomak u decimalni broj: [[${fmtRat(f1)} = ${f1Dec}]].`,
      `Prvo množimo: [[${f1Dec} · ${decBStr} = ${prodDec}]].`,
      `Zatim oduzimamo: [[${decAStr} − ${prodDec} = ${ansDec}]].`
    ];
  } else {
    const decA = rat(tpl.decA10, 10);
    const f1 = rat(tpl.f1[0], tpl.f1[1]);
    const f2 = rat(tpl.f2[0], tpl.f2[1]);
    const inner = ratAdd(decA, f1);
    ans = ratMul(inner, f2);
    const decAStr = fmtScaledDecimal(tpl.decA10, 1, { stripTrailingZeros: true });
    const f1Dec = ratToDecimalString(f1);
    const innerDec = ratToDecimalString(inner);
    const ansDec = ratToDecimalString(ans);

    expr = `(${decAStr} + ${fmtRat(f1)}) · ${fmtRat(f2)}`;
    hint = `Prvo izračunaj zbir u zagradi tako što ćeš [[${fmtRat(f1)}]] zapisati kao [[${f1Dec}]] (ili oba broja kao razlomke).`;
    steps = [
      `Pretvaramo [[${fmtRat(f1)} = ${f1Dec}]], pa u zagradi dobijamo [[${decAStr} + ${f1Dec} = ${innerDec} = ${fmtRat(inner)}]].`,
      `Množimo dobijeni rezultat sa [[${fmtRat(f2)}]]: [[${fmtRat(inner)} · ${fmtRat(f2)} = ${fmtRat(ans)} = ${ansDec}]].`
    ];
  }

  const display = ratToDecimalString(ans) || fmtRat(ans);

  return {
    id: nextTaskId(TOPIC_2, 'BR-S2-1'),
    topicId: TOPIC_2,
    archetype: 'BR-S2-1',
    kind: 'num',
    prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
    hint,
    answer: {
      numericValue: { num: ans.num, den: ans.den },
      display,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps,
    visual: null,
    meta: { tpl, ans }
  };
}

/**
 * BR-S2-2 (mc4): Izraz sa trećinama/šestinama i decimalnim brojem (MORA u razlomke!).
 */
function genBRS2_2() {
  const TEMPLATES = [
    // dec · p/q op r/s
    { mode: 'mulAdd', dec100: 60, f1: [1, 3], op: '+', f2: [1, 2] },
    { mode: 'mulAdd', dec100: 120, f1: [2, 3], op: '−', f2: [1, 5] },
    { mode: 'mulAdd', dec100: 150, f1: [1, 6], op: '+', f2: [3, 4] },
    { mode: 'mulAdd', dec100: 180, f1: [5, 6], op: '−', f2: [4, 5] },
    { mode: 'mulAdd', dec100: 90, f1: [2, 3], op: '+', f2: [2, 5] },
    { mode: 'mulAdd', dec100: 240, f1: [1, 6], op: '−', f2: [1, 4] },
    // (dec op p/q) · dec2
    { mode: 'parenMul', dec100: 75, op: '−', f1: [1, 3], dec2_100: 120 },
    { mode: 'parenMul', dec100: 50, op: '+', f1: [1, 3], dec2_100: 120 },
    { mode: 'parenMul', dec100: 50, op: '−', f1: [1, 6], dec2_100: 150 },
    { mode: 'parenMul', dec100: 25, op: '+', f1: [1, 6], dec2_100: 120 },
    { mode: 'parenMul', dec100: 150, op: '−', f1: [2, 3], dec2_100: 60 },
    { mode: 'parenMul', dec100: 120, op: '−', f1: [1, 3], dec2_100: 150 }
  ];

  const tpl = pick(TEMPLATES);
  let expr;
  let ans;
  let steps;
  let distractorList;

  if (tpl.mode === 'mulAdd') {
    const decRat = rat(tpl.dec100, 100);
    const f1 = rat(tpl.f1[0], tpl.f1[1]);
    const f2 = rat(tpl.f2[0], tpl.f2[1]);
    const decStr = fmtScaledDecimal(tpl.dec100, 2, { stripTrailingZeros: true });
    const prod = ratMul(decRat, f1);
    ans = tpl.op === '+' ? ratAdd(prod, f2) : ratSub(prod, f2);

    expr = `${decStr} · ${fmtRat(f1)} ${tpl.op} ${fmtRat(f2)}`;

    const wrongOp = tpl.op === '+' ? ratSub(prod, f2) : ratAdd(prod, f2);
    const wrongNoOrder = ratMul(decRat, tpl.op === '+' ? ratAdd(f1, f2) : ratSub(f1, f2));
    const wrongDivInstead = tpl.op === '+' ? ratAdd(ratDiv(decRat, f1), f2) : ratSub(ratDiv(decRat, f1), f2);

    distractorList = [
      {
        label: `[[${fmtRat(wrongOp)}]]`,
        valueKey: ratKey(wrongOp),
        mistakeNote: `Proveri znak druge operacije — u zadatku je [[${tpl.op} ${fmtRat(f2)}]].`
      },
      {
        label: `[[${fmtRat(wrongNoOrder)}]]`,
        valueKey: ratKey(wrongNoOrder),
        mistakeNote: 'Množenje ima prednost nad sabiranjem i oduzimanjem!'
      },
      {
        label: `[[${fmtRat(wrongDivInstead)}]]`,
        valueKey: ratKey(wrongDivInstead),
        mistakeNote: `U izrazu množimo sa [[${fmtRat(f1)}]], ne delimo njime.`
      }
    ];

    steps = [
      `Pošto izraz sadrži razlomak [[${fmtRat(f1)}]] (koji nema konačan decimalni zapis), pretvaramo [[${decStr}]] u razlomak: [[${decStr} = ${fmtRat(decRat)}]].`,
      `Prvo množimo i skraćujemo: [[${fmtRat(decRat)} · ${fmtRat(f1)} = ${fmtRat(prod)}]].`,
      `Zatim računamo: [[${fmtRat(prod)} ${tpl.op} ${fmtRat(f2)} = ${fmtRat(ans)}]].`
    ];
  } else {
    const decRat = rat(tpl.dec100, 100);
    const f1 = rat(tpl.f1[0], tpl.f1[1]);
    const dec2Rat = rat(tpl.dec2_100, 100);
    const decStr = fmtScaledDecimal(tpl.dec100, 2, { stripTrailingZeros: true });
    const dec2Str = fmtScaledDecimal(tpl.dec2_100, 2, { stripTrailingZeros: true });
    const inner = tpl.op === '+' ? ratAdd(decRat, f1) : ratSub(decRat, f1);
    ans = ratMul(inner, dec2Rat);

    expr = `(${decStr} ${tpl.op} ${fmtRat(f1)}) · ${dec2Str}`;

    const wrongOp = ratMul(tpl.op === '+' ? ratSub(decRat, f1) : ratAdd(decRat, f1), dec2Rat);
    const wrongNoParen =
      tpl.op === '+'
        ? ratAdd(decRat, ratMul(f1, dec2Rat))
        : ratSub(decRat, ratMul(f1, dec2Rat));
    const wrongDiv = ratDiv(inner, dec2Rat);

    distractorList = [
      {
        label: `[[${fmtRat(wrongNoParen)}]]`,
        valueKey: ratKey(wrongNoParen),
        mistakeNote: 'Zagrada ima prednost: prvo izračunaj izraz u zagradi, pa tek onda pomnoži.'
      },
      {
        label: `[[${fmtRat(wrongOp)}]]`,
        valueKey: ratKey(wrongOp),
        mistakeNote: `Proveri računsku operaciju u zagradi — u zadatku stoji [[${tpl.op}]].`
      },
      {
        label: `[[${fmtRat(wrongDiv)}]]`,
        valueKey: ratKey(wrongDiv),
        mistakeNote: `Dobijeni razlomak iz zagrade množimo sa [[${fmtRat(dec2Rat)}]], ne delimo njime.`
      }
    ];

    steps = [
      `Pošto [[${fmtRat(f1)}]] ima beskonačan decimalni zapis, oba decimalna broja pretvaramo u razlomke: [[${decStr} = ${fmtRat(decRat)}]] i [[${dec2Str} = ${fmtRat(dec2Rat)}]].`,
      `Izračunamo zagradu: [[${fmtRat(decRat)} ${tpl.op} ${fmtRat(f1)} = ${fmtRat(inner)}]].`,
      `Množimo i skraćujemo: [[${fmtRat(inner)} · ${fmtRat(dec2Rat)} = ${fmtRat(ans)}]].`
    ];
  }

  // Dodaj bezbedne rezervne distraktore
  distractorList.push(
    {
      label: `[[${fmtRat(ratAdd(ans, rat(1, Math.max(2, ans.den))))}]]`,
      valueKey: ratKey(ratAdd(ans, rat(1, Math.max(2, ans.den)))),
      mistakeNote: 'Proveri proširivanje na zajednički imenilac i skraćivanje razlomka.'
    },
    {
      label: `[[${fmtRat(ratSub(ans, rat(1, Math.max(2, ans.den))))}]]`,
      valueKey: ratKey(ratSub(ans, rat(1, Math.max(2, ans.den)))),
      mistakeNote: 'Proveri proširivanje na zajednički imenilac i skraćivanje razlomka.'
    }
  );

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtRat(ans)}]]`, valueKey: ratKey(ans) },
    distractorList
  );

  return {
    id: nextTaskId(TOPIC_2, 'BR-S2-2'),
    topicId: TOPIC_2,
    archetype: 'BR-S2-2',
    kind: 'mc4',
    prompt: `Izračunaj tačnu vrednost izraza [[${expr}]].`,
    hint: 'Kada se u izrazu pojave trećine ili šestine, sve decimalne brojeve pretvori u razlomke da izbegneš zaokrugljivanje!',
    options,
    correctOptionId,
    answer: {
      numericValue: { num: ans.num, den: ans.den },
      display: fmtRat(ans),
      unit: ''
    },
    steps,
    visual: null,
    meta: { tpl, ans }
  };
}

/**
 * BR-S2-3 (mc4): Upoređivanje mešovitog skupa razlomaka i decimalnih brojeva (uklj. negativne).
 */
function genBRS2_3() {
  const SETS = [
    // Negativni skupovi (česta ispitna zamka: bliži nuli je VEĆI!)
    [
      { label: '−3/4', r: rat(-3, 4), decApprox: '−0,75' },
      { label: '−0,72', r: rat(-72, 100), decApprox: '−0,72' },
      { label: '−4/5', r: rat(-4, 5), decApprox: '−0,8' },
      { label: '−0,78', r: rat(-78, 100), decApprox: '−0,78' }
    ],
    [
      { label: '−5/8', r: rat(-5, 8), decApprox: '−0,625' },
      { label: '−0,65', r: rat(-65, 100), decApprox: '−0,65' },
      { label: '−2/3', r: rat(-2, 3), decApprox: '≈ −0,667' },
      { label: '−0,6', r: rat(-6, 10), decApprox: '−0,6' }
    ],
    [
      { label: '−7/8', r: rat(-7, 8), decApprox: '−0,875' },
      { label: '−0,85', r: rat(-85, 100), decApprox: '−0,85' },
      { label: '−5/6', r: rat(-5, 6), decApprox: '≈ −0,833' },
      { label: '−0,9', r: rat(-9, 10), decApprox: '−0,9' }
    ],
    [
      { label: '−1/3', r: rat(-1, 3), decApprox: '≈ −0,333' },
      { label: '−0,35', r: rat(-35, 100), decApprox: '−0,35' },
      { label: '−3/8', r: rat(-3, 8), decApprox: '−0,375' },
      { label: '−0,3', r: rat(-3, 10), decApprox: '−0,3' }
    ],
    // Pozitivni skupovi
    [
      { label: '3/4', r: rat(3, 4), decApprox: '0,75' },
      { label: '0,72', r: rat(72, 100), decApprox: '0,72' },
      { label: '4/5', r: rat(4, 5), decApprox: '0,8' },
      { label: '0,78', r: rat(78, 100), decApprox: '0,78' }
    ],
    [
      { label: '5/8', r: rat(5, 8), decApprox: '0,625' },
      { label: '0,65', r: rat(65, 100), decApprox: '0,65' },
      { label: '2/3', r: rat(2, 3), decApprox: '≈ 0,667' },
      { label: '0,6', r: rat(6, 10), decApprox: '0,6' }
    ],
    [
      { label: '7/8', r: rat(7, 8), decApprox: '0,875' },
      { label: '0,85', r: rat(85, 100), decApprox: '0,85' },
      { label: '5/6', r: rat(5, 6), decApprox: '≈ 0,833' },
      { label: '0,89', r: rat(89, 100), decApprox: '0,89' }
    ],
    [
      { label: '7/12', r: rat(7, 12), decApprox: '≈ 0,583' },
      { label: '0,6', r: rat(6, 10), decApprox: '0,6' },
      { label: '5/8', r: rat(5, 8), decApprox: '0,625' },
      { label: '0,55', r: rat(55, 100), decApprox: '0,55' }
    ]
  ];

  const items = pick(SETS);
  const askLargest = pick([true, false]);
  const sortedAsc = items.slice().sort((a, b) => ratCmp(a.r, b.r));
  const target = askLargest ? sortedAsc[sortedAsc.length - 1] : sortedAsc[0];
  const isNegativeSet = target.r.num < 0;

  const distractors = items
    .filter((it) => it.label !== target.label)
    .map((it) => ({
      label: `[[${it.label}]]`,
      valueKey: ratKey(it.r),
      mistakeNote: isNegativeSet
        ? `Kod negativnih brojeva, broj bliži nuli je VEĆI ([[${it.label} ${it.decApprox.startsWith('≈') ? it.decApprox : `= ${it.decApprox}`}]]).`
        : `Kada brojeve pretvorimo u decimalni zapis, [[${it.label} ${it.decApprox.startsWith('≈') ? it.decApprox : `= ${it.decApprox}`}]] nije ${askLargest ? 'najveći' : 'najmanji'}.`
    }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${target.label}]]`, valueKey: ratKey(target.r) },
    distractors
  );

  const conversions = items
    .filter((it) => it.label.includes('/'))
    .map((it) => `[[${it.label} ${it.decApprox.startsWith('≈') ? it.decApprox : `= ${it.decApprox}`}]]`)
    .join(', ');

  const orderedStr = sortedAsc.map((it) => it.label).join(' < ');

  return {
    id: nextTaskId(TOPIC_2, 'BR-S2-3'),
    topicId: TOPIC_2,
    archetype: 'BR-S2-3',
    kind: 'mc4',
    prompt: `Koji od sledećih brojeva je ${askLargest ? 'najveći' : 'najmanji'}?`,
    hint: isNegativeSet
      ? 'Pretvori razlomke u decimalne brojeve i pazi: kod negativnih brojeva veći je onaj koji je bliži nuli!'
      : 'Pretvori razlomke u decimalne brojeve pa uporedi cifru po cifru posle zareza.',
    options,
    correctOptionId,
    answer: {
      numericValue: { num: target.r.num, den: target.r.den },
      display: target.label,
      unit: ''
    },
    steps: [
      `Pretvaramo razlomke u decimalne brojeve: ${conversions}.`,
      `Uređujemo brojeve od najmanjeg do najvećeg: [[${orderedStr}]].`,
      `${askLargest ? 'Najveći' : 'Najmanji'} broj u ovom skupu je [[${target.label}]].`
    ],
    visual: null,
    meta: { askLargest, isNegativeSet, target: target.label }
  };
}

/**
 * BR-S2-4 (num): Višestepeni tekstualni zadatak sa razlomkom i decimalnim merama.
 */
function genBRS2_4() {
  const CONTEXTS = [
    {
      unit: 'l',
      acceptedUnits: ['l', 'litara', 'litra', 'litar'],
      intro: (v) => `U kanisteru je bilo [[${v} l]] soka.`,
      step1: (frac) => `Prvo je utrošeno [[${frac}]] ukupne količine,`,
      step2: (u2) => `a zatim je odliveno još [[${u2} l]].`,
      question: 'Koliko litara soka je ostalo u kanisteru?'
    },
    {
      unit: 'm',
      acceptedUnits: ['m', 'metara', 'metra', 'metar'],
      intro: (v) => `Rolna trake bila je duga [[${v} m]].`,
      step1: (frac) => `Prvo je odsečeno [[${frac}]] cele dužine,`,
      step2: (u2) => `a zatim još [[${u2} m]].`,
      question: 'Koliko metara trake je preostalo?'
    },
    {
      unit: 'kg',
      acceptedUnits: ['kg', 'kilograma', 'kilogram'],
      intro: (v) => `U džaku je bilo [[${v} kg]] brašna.`,
      step1: (frac) => `Prvo je potrošeno [[${frac}]] ukupne mase,`,
      step2: (u2) => `a zatim još [[${u2} kg]].`,
      question: 'Koliko kilograma brašna je ostalo u džaku?'
    }
  ];

  const ctx = pick(CONTEXTS);
  const fracSpec = pick([
    { p: 1, q: 4, vSteps: [640, 840, 960, 1240, 1480, 1640] },
    { p: 3, q: 4, vSteps: [640, 840, 960, 1240, 1480, 1640] },
    { p: 1, q: 5, vSteps: [650, 750, 850, 1150, 1250, 1450] },
    { p: 2, q: 5, vSteps: [650, 750, 850, 1150, 1250, 1450] },
    { p: 3, q: 5, vSteps: [750, 1050, 1250, 1450, 1650] },
    { p: 1, q: 2, vSteps: [540, 680, 860, 1140, 1360] }
  ]);

  const v100 = pick(fracSpec.vSteps); // npr. 1240 -> 12,4
  const part1_100 = (v100 * fracSpec.p) / fracSpec.q; // tačan ceo broj stotih delova
  const after1_100 = v100 - part1_100;
  // Drugo oduzimanje u stotim delovima (25..min(275, after1 - 50)), deljivo sa 25
  const maxStep2 = Math.min(275, after1_100 - 50);
  const step2Units = randInt(2, Math.max(2, Math.floor(maxStep2 / 25)));
  const u2_100 = step2Units * 25;
  const rem100 = after1_100 - u2_100;

  const vStr = fmtScaledDecimal(v100, 2, { stripTrailingZeros: true });
  const fracStr = `${fracSpec.p}/${fracSpec.q}`;
  const part1Str = fmtScaledDecimal(part1_100, 2, { stripTrailingZeros: true });
  const after1Str = fmtScaledDecimal(after1_100, 2, { stripTrailingZeros: true });
  const u2Str = fmtScaledDecimal(u2_100, 2, { stripTrailingZeros: true });
  const remStr = fmtScaledDecimal(rem100, 2, { stripTrailingZeros: true });

  return {
    id: nextTaskId(TOPIC_2, 'BR-S2-4'),
    topicId: TOPIC_2,
    archetype: 'BR-S2-4',
    kind: 'num',
    prompt: `${ctx.intro(vStr)} ${ctx.step1(fracStr)} ${ctx.step2(u2Str)} ${ctx.question}`,
    hint: `Prvo izračunaj koliko iznosi [[${fracStr}]] od [[${vStr}]], pa obe potrošene količine oduzmi od početne.`,
    answer: {
      numericValue: { num: rem100, den: 100 },
      display: remStr,
      unit: ctx.unit,
      acceptedUnits: ctx.acceptedUnits
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Prvi utrošeni deo je [[${fracStr} · ${vStr} = ${part1Str} ${ctx.unit}]].`,
      `Posle prvog dela ostalo je [[${vStr} − ${part1Str} = ${after1Str} ${ctx.unit}]].`,
      `Oduzmemo i drugi deo: [[${after1Str} − ${u2Str} = ${remStr} ${ctx.unit}]].`
    ],
    visual: null,
    meta: { unit: ctx.unit, v100, fracSpec, u2_100, rem100 }
  };
}

// ============================================================================
// TEMA 3: Kvadriranje, kvadratni koren i procena vrednosti korena između
//         dva uzastopna cela broja (brojevi-operacije:intermediate:3)
// ============================================================================

const TOPIC_3 = 'brojevi-operacije:intermediate:3';

/**
 * BR-S3-1 (num): Brojevni izraz sa tačnim kvadratnim korenima (uklj. √(a ± b) i decimalne kvadrate).
 */
function genBRS3_1() {
  const variant = pick(['sumUnderRoot', 'decimalRoots']);

  if (variant === 'sumUnderRoot') {
    const INNER_CASES = [
      { a: 9, b: 16, op: '+', sum: 25, root: 5 },
      { a: 36, b: 64, op: '+', sum: 100, root: 10 },
      { a: 144, b: 25, op: '+', sum: 169, root: 13 },
      { a: 25, b: 9, op: '−', sum: 16, root: 4 },
      { a: 100, b: 36, op: '−', sum: 64, root: 8 },
      { a: 100, b: 64, op: '−', sum: 36, root: 6 },
      { a: 169, b: 144, op: '−', sum: 25, root: 5 },
      { a: 169, b: 25, op: '−', sum: 144, root: 12 }
    ];
    const ic = pick(INNER_CASES);
    const k = randInt(2, 4);
    const cRoot = pick([3, 4, 5, 6, 7, 8, 9]);
    const c = cRoot * cRoot;
    const dRoot = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => x !== cRoot));
    const d = dRoot * dRoot;

    const ans = ic.root + k * cRoot - dRoot;
    const expr = `√(${ic.a} ${ic.op} ${ic.b}) + ${k} · √${c} − √${d}`;

    return {
      id: nextTaskId(TOPIC_3, 'BR-S3-1'),
      topicId: TOPIC_3,
      archetype: 'BR-S3-1',
      kind: 'num',
      prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
      hint: `Kod [[√(${ic.a} ${ic.op} ${ic.b})]] prvo izračunaj izraz ISPOD korena, pa tek onda korenuješ!`,
      answer: {
        numericValue: ans,
        display: fmtInt(ans),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Prvo računamo ispod korena: [[√(${ic.a} ${ic.op} ${ic.b}) = √${ic.sum} = ${ic.root}]].`,
        `Ostali koreni su [[√${c} = ${cRoot}]] i [[√${d} = ${dRoot}]].`,
        `Zamenimo vrednosti i množimo pre sabiranja: [[${ic.root} + ${k} · ${cRoot} − ${dRoot} = ${ic.root} + ${k * cRoot} − ${dRoot} = ${fmtInt(ans)}]].`
      ],
      visual: null,
      meta: { variant, ic, k, c, d, ans }
    };
  }

  // variant === 'decimalRoots': k · √(dec1) ± √(dec2)
  const DEC_ROOTS = [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15]; // desetine: 0,2 .. 1,5
  const r1 = pick(DEC_ROOTS);
  const r2 = pick(DEC_ROOTS.filter((r) => r !== r1));
  const k = randInt(2, 5);
  const op = pick(['+', '−']);

  const sq1_100 = r1 * r1;
  const sq2_100 = r2 * r2;
  const ans10 = op === '+' ? k * r1 + r2 : k * r1 - r2;

  // Pažljivo formatiraj decimalni kvadrat bez suvišne završne nule (npr. 0,25; 0,04; 1,44; 2,25)
  const dec1Str = fmtScaledDecimal(sq1_100, 2, { stripTrailingZeros: true });
  const dec2Str = fmtScaledDecimal(sq2_100, 2, { stripTrailingZeros: true });
  const r1Str = fmtScaledDecimal(r1, 1, { stripTrailingZeros: true });
  const r2Str = fmtScaledDecimal(r2, 1, { stripTrailingZeros: true });
  const prodStr = fmtScaledDecimal(k * r1, 1, { stripTrailingZeros: true });
  const ansStr = fmtScaledDecimal(ans10, 1, { stripTrailingZeros: true });

  const expr = `${k} · √${dec1Str} ${op} √${dec2Str}`;

  return {
    id: nextTaskId(TOPIC_3, 'BR-S3-1'),
    topicId: TOPIC_3,
    archetype: 'BR-S3-1',
    kind: 'num',
    prompt: `Izračunaj vrednost izraza: [[${expr}]].`,
    hint: `Prvo izračunaj oba kvadratna korena decimalnih brojeva (proveri kvadriranjem: npr. [[${r1Str}² = ${dec1Str}]]), pa izvrši množenje i ${op === '+' ? 'sabiranje' : 'oduzimanje'}.`,
    answer: {
      numericValue: { num: ans10, den: 10 },
      display: ansStr,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izračunamo korene: [[√${dec1Str} = ${r1Str}]] (jer je [[${r1Str}² = ${dec1Str}]]) i [[√${dec2Str} = ${r2Str}]].`,
      `Množimo: [[${k} · ${r1Str} = ${prodStr}]].`,
      `Na kraju: [[${prodStr} ${op} ${r2Str} = ${ansStr}]].`
    ],
    visual: null,
    meta: { variant, k, r1, r2, op, ans10 }
  };
}

/**
 * BR-S3-2 (mc4): Procena vrednosti √N (ili −√N) između dva uzastopna cela broja.
 */
function genBRS3_2() {
  const isNeg = randInt(1, 100) <= 35;
  const k = randInt(2, 11);
  const lowSq = k * k;
  const highSq = (k + 1) * (k + 1);
  const n = randInt(lowSq + 1, highSq - 1);

  const left = isNeg ? -(k + 1) : k;
  const right = isNeg ? -k : k + 1;
  const rootExpr = isNeg ? `−√${n}` : `√${n}`;

  const fmtPair = (a, b) => `[[${fmtInt(a)}]] i [[${fmtInt(b)}]]`;
  const correctLabel = fmtPair(left, right);

  const candidates = [
    {
      label: fmtPair(left - 1, right - 1),
      valueKey: `${left - 1}:${right - 1}`,
      mistakeNote: isNeg
        ? `Pošto je [[${k} < √${n} < ${k + 1}]], množenjem sa [[−1]] dobijamo [[${fmtInt(-(k + 1))} < −√${n} < ${fmtInt(-k)}]].`
        : `Proveri kvadrate: [[${k - 1}² = ${(k - 1) * (k - 1)}]], [[${k}² = ${lowSq}]], a naš broj [[${n}]] je veći od [[${lowSq}]].`
    },
    {
      label: fmtPair(left + 1, right + 1),
      valueKey: `${left + 1}:${right + 1}`,
      mistakeNote: isNeg
        ? `Pazi na predznak: [[−√${n}]] je manje od [[${fmtInt(-k)}]], pa je između [[${fmtInt(-(k + 1))}]] i [[${fmtInt(-k)}]].`
        : `Pošto je [[${n} < ${highSq} = ${k + 1}²]], koren [[√${n}]] mora biti manji od [[${k + 1}]].`
    },
    {
      label: fmtPair(left + 2, right + 2),
      valueKey: `${left + 2}:${right + 2}`,
      mistakeNote: `Uporedi broj [[${n}]] sa kvadratima susednih celih brojeva: [[${lowSq} < ${n} < ${highSq}]].`
    },
    {
      label: fmtPair(left - 2, right - 2),
      valueKey: `${left - 2}:${right - 2}`,
      mistakeNote: `Uporedi broj [[${n}]] sa kvadratima susednih celih brojeva: [[${lowSq} < ${n} < ${highSq}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `${left}:${right}` },
    candidates
  );

  const steps = isNeg
    ? [
        `Pronađemo najbliže potpune kvadrate oko broja [[${n}]]: [[${lowSq} < ${n} < ${highSq}]].`,
        `Korenovanjem dobijamo [[${k} < √${n} < ${k + 1}]].`,
        `Zbog znaka minus smer nejednakosti se okreće: [[${fmtInt(-(k + 1))} < −√${n} < ${fmtInt(-k)}]].`,
        `Dakle, [[${rootExpr}]] se nalazi između [[${fmtInt(left)}]] i [[${fmtInt(right)}]].`
      ]
    : [
        `Pronađemo dva uzastopna potpuna kvadrata između kojih je [[${n}]]: [[${lowSq} < ${n} < ${highSq}]].`,
        `Kako je [[√${lowSq} = ${k}]] i [[√${highSq} = ${k + 1}]], sledi [[${k} < √${n} < ${k + 1}]].`,
        `Dakle, [[√${n}]] se nalazi između [[${k}]] i [[${k + 1}]].`
      ];

  return {
    id: nextTaskId(TOPIC_3, 'BR-S3-2'),
    topicId: TOPIC_3,
    archetype: 'BR-S3-2',
    kind: 'mc4',
    prompt: `Između koja dva uzastopna cela broja se nalazi broj [[${rootExpr}]]?`,
    hint: `Pronađi dva uzastopna potpuna kvadrata između kojih se nalazi [[${n}]]${isNeg ? ', a zatim obrati pažnju na znak minus!' : '.'}`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `${fmtInt(left)} i ${fmtInt(right)}`,
      unit: ''
    },
    steps,
    visual: null,
    meta: { isNeg, k, n, left, right }
  };
}

/**
 * BR-S3-3 (mc4, sa SVG brojevnom pravom): Prepoznavanje √N na brojevnoj pravoj (bez vizuelne dvosmislenosti).
 */
function genBRS3_3() {
  // Svaki slučaj ima jasno odvojenu levu polovinu (k, k+0.35) i desnu polovinu (k+0.65, k+1),
  // plus kandidate iz susednih celih intervala.
  const CASES = [
    { k: 2, low: [5], high: [8], prev: [2, 3], next: [11, 13] },
    { k: 3, low: [10, 11], high: [14, 15], prev: [6, 7], next: [18, 20] },
    { k: 4, low: [17, 18], high: [23, 24], prev: [11, 14], next: [28, 31] },
    { k: 5, low: [27, 28], high: [33, 35], prev: [20, 23], next: [39, 43] },
    { k: 6, low: [38, 40], high: [46, 48], prev: [30, 34], next: [52, 57] },
    { k: 7, low: [52, 53], high: [60, 62], prev: [42, 46], next: [68, 73] },
    { k: 8, low: [67, 69], high: [76, 79], prev: [55, 61], next: [85, 92] }
  ];

  const c = pick(CASES);
  const isLowerHalf = pick([true, false]);
  const nCorrect = pick(isLowerHalf ? c.low : c.high);
  const nOppHalf = pick(isLowerHalf ? c.high : c.low);
  const nPrev = pick(c.prev);
  const nNext = pick(c.next);
  const pointLabel = pick(['M', 'P', 'K', 'T']);

  // (k + 0,5)² = k*(k+1) + 0,25 (tačno u stotim delovima)
  const midSq100 = c.k * (c.k + 1) * 100 + 25;
  const midSqStr = fmtScaledDecimal(midSq100, 2, { stripTrailingZeros: true });
  const kHalfStr = `${c.k},5`;

  const candidates = [
    {
      label: `[[√${nOppHalf}]]`,
      valueKey: `sqrt:${nOppHalf}`,
      mistakeNote: `Tačka [[${pointLabel}]] je ${isLowerHalf ? `bliža broju [[${c.k}]] (levo od [[${kHalfStr}]])` : `bliža broju [[${c.k + 1}]] (desno od [[${kHalfStr}]])`}, dok je [[√${nOppHalf}]] na drugoj strani polovine ([[${kHalfStr}² = ${midSqStr}]]).`
    },
    {
      label: `[[√${nPrev}]]`,
      valueKey: `sqrt:${nPrev}`,
      mistakeNote: `Broj [[√${nPrev}]] je manji od [[${c.k}]] (jer je [[${nPrev} < ${c.k * c.k}]]), a tačka [[${pointLabel}]] je desno od [[${c.k}]].`
    },
    {
      label: `[[√${nNext}]]`,
      valueKey: `sqrt:${nNext}`,
      mistakeNote: `Broj [[√${nNext}]] je veći od [[${c.k + 1}]] (jer je [[${nNext} > ${(c.k + 1) * (c.k + 1)}]]), a tačka [[${pointLabel}]] je levo od [[${c.k + 1}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[√${nCorrect}]]`, valueKey: `sqrt:${nCorrect}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'BR-S3-3'),
    topicId: TOPIC_3,
    archetype: 'BR-S3-3',
    kind: 'mc4',
    prompt: `Koji od ponuđenih brojeva odgovara tački [[${pointLabel}]] označenoj na brojevnoj pravoj?`,
    hint: `Prvo pogledaj između koja dva cela broja leži tačka [[${pointLabel}]], a zatim proveri da li je levo ili desno od polovine [[${kHalfStr}]] (gde je [[${kHalfStr}² = ${midSqStr}]]).`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `√${nCorrect}`,
      unit: ''
    },
    steps: [
      `Sa brojevne prave vidimo da je tačka [[${pointLabel}]] između [[${c.k}]] i [[${c.k + 1}]], pa pod korenom mora biti broj između [[${c.k * c.k}]] i [[${(c.k + 1) * (c.k + 1)}]].`,
      `Takođe vidimo da je [[${pointLabel}]] ${isLowerHalf ? `levo od polovine [[${kHalfStr}]]` : `desno od polovine [[${kHalfStr}]]`}.`,
      `Kako je [[${kHalfStr}² = ${midSqStr}]], traženi broj pod korenom je ${isLowerHalf ? `manji od [[${midSqStr}]]` : `veći od [[${midSqStr}]]`}, a od ponuđenih to ispunjava jedino [[√${nCorrect}]].`
    ],
    visual: {
      type: 'number-line',
      min: c.k - 1,
      max: c.k + 2,
      subdivisions: 2,
      pointValue: Math.sqrt(nCorrect),
      pointLabel
    },
    meta: { k: c.k, isLowerHalf, nCorrect, nOppHalf, nPrev, nNext, pointLabel }
  };
}

/**
 * BR-S3-4 (mc4): Kvadratni koren razlomka, mešovitog broja ili decimalnog broja.
 */
function genBRS3_4() {
  const variant = pick(['mixedRoot', 'decimalRoot', 'fracSumRoot']);

  if (variant === 'mixedRoot') {
    // √(W + r/d) = √(p²/q²) = p/q
    const MIXED_CASES = [
      { whole: 1, rem: 9, den: 16, p: 5, q: 4 },
      { whole: 1, rem: 7, den: 9, p: 4, q: 3 },
      { whole: 2, rem: 1, den: 4, p: 3, q: 2 },
      { whole: 2, rem: 7, den: 9, p: 5, q: 3 },
      { whole: 1, rem: 11, den: 25, p: 6, q: 5 },
      { whole: 2, rem: 14, den: 25, p: 8, q: 5 },
      { whole: 3, rem: 1, den: 16, p: 7, q: 4 },
      { whole: 1, rem: 13, den: 36, p: 7, q: 6 },
      { whole: 6, rem: 1, den: 4, p: 5, q: 2 },
      { whole: 1, rem: 24, den: 25, p: 7, q: 5 },
      { whole: 3, rem: 6, den: 25, p: 9, q: 5 },
      { whole: 1, rem: 15, den: 49, p: 8, q: 7 }
    ];
    const mc = pick(MIXED_CASES);
    const ans = rat(mc.p, mc.q);
    const improperNum = mc.p * mc.p;

    // Zamka: odvojeno korenovanje celog dela i razlomka (kad je rem kvadrat ili aproksimacija)
    const fakeSplitNum = mc.whole * mc.q + Math.max(1, Math.round(Math.sqrt(mc.rem)));
    const fakeSplit = rat(fakeSplitNum, mc.q);
    const wrongAddOne = rat(mc.p + 1, mc.q);
    const wrongSubOne = rat(Math.max(1, mc.p - 1), mc.q);
    const wrongRecip = rat(mc.q, mc.p);

    const candidates = [
      {
        label: `[[${fmtRat(fakeSplit)}]]`,
        valueKey: ratKey(fakeSplit),
        mistakeNote: 'Mešoviti broj pod korenom NE sme da se korenuje odvojeno — prvo ga pretvori u nepravi razlomak!'
      },
      {
        label: `[[${fmtRat(wrongRecip)}]]`,
        valueKey: ratKey(wrongRecip),
        mistakeNote: `Dobijen je recipročan razlomak — brojilac je veći od imenioca ([[${mc.p}/${mc.q}]]).`
      },
      {
        label: `[[${fmtRat(wrongAddOne)}]]`,
        valueKey: ratKey(wrongAddOne),
        mistakeNote: `Proveri pretvaranje u nepravi razlomak: [[${mc.whole} · ${mc.den} + ${mc.rem} = ${improperNum}]], a [[√${improperNum} = ${mc.p}]].`
      },
      {
        label: `[[${fmtRat(wrongSubOne)}]]`,
        valueKey: ratKey(wrongSubOne),
        mistakeNote: `Proveri pretvaranje u nepravi razlomak: [[${mc.whole} · ${mc.den} + ${mc.rem} = ${improperNum}]], a [[√${improperNum} = ${mc.p}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtRat(ans)}]]`, valueKey: ratKey(ans) },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'BR-S3-4'),
      topicId: TOPIC_3,
      archetype: 'BR-S3-4',
      kind: 'mc4',
      prompt: `Izračunaj vrednost kvadratnog korena mešovitog broja: [[√(${mc.whole} ${mc.rem}/${mc.den})]].`,
      hint: 'Mešoviti broj prvo pretvori u nepravi razlomak, pa tek onda korenuješ posebno brojilac i imenilac.',
      options,
      correctOptionId,
      answer: {
        numericValue: { num: ans.num, den: ans.den },
        display: fmtRat(ans),
        unit: ''
      },
      steps: [
        `Pretvaramo mešoviti broj u nepravi razlomak: [[${mc.whole} ${mc.rem}/${mc.den} = (${mc.whole} · ${mc.den} + ${mc.rem})/${mc.den} = ${improperNum}/${mc.den}]].`,
        `Korenujemo brojilac i imenilac: [[√(${improperNum}/${mc.den}) = √${improperNum} / √${mc.den} = ${mc.p}/${mc.q}]].`
      ],
      visual: null,
      meta: { variant, mc }
    };
  }

  if (variant === 'decimalRoot') {
    const r = pick([2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15]);
    const sq100 = r * r;
    const decStr = fmtScaledDecimal(sq100, 2, { stripTrailingZeros: true });
    const ansStr = fmtScaledDecimal(r, 1, { stripTrailingZeros: true });

    const wrongHundredths = fmtScaledDecimal(r, 2, { stripTrailingZeros: true });
    const wrongTimes10 = fmtInt(r);
    const wrongHalf100 = Math.trunc(sq100 / 2);
    const wrongHalfStr = fmtScaledDecimal(wrongHalf100, 2, { stripTrailingZeros: true });
    const wrongPlus1 = fmtScaledDecimal(r + 1, 1, { stripTrailingZeros: true });

    const candidates = [
      {
        label: `[[${wrongHundredths}]]`,
        valueKey: `d100:${r}`,
        mistakeNote: `Proveri kvadriranjem: [[${wrongHundredths}²]] ima 4 decimale, a [[${decStr}]] ima 2 decimale!`
      },
      {
        label: `[[${wrongHalfStr}]]`,
        valueKey: `d100:${wrongHalf100}`,
        mistakeNote: 'Kvadratni koren NIJE deljenje broja sa 2 — tražimo broj čiji je kvadrat jednak datom broju.'
      },
      {
        label: `[[${wrongTimes10}]]`,
        valueKey: `d100:${r * 100}`,
        mistakeNote: `Kvadrat od [[${wrongTimes10}]] je [[${sq100}]], a ne [[${decStr}]].`
      },
      {
        label: `[[${wrongPlus1}]]`,
        valueKey: `d100:${(r + 1) * 10}`,
        mistakeNote: `Proveri kvadriranjem: [[${ansStr}² = ${decStr}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ansStr}]]`, valueKey: `d100:${r * 10}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'BR-S3-4'),
      topicId: TOPIC_3,
      archetype: 'BR-S3-4',
      kind: 'mc4',
      prompt: `Kolika je vrednost izraza [[√${decStr}]]?`,
      hint: `Zapiši [[${decStr}]] kao razlomak sa imeniocem [[100]] ([[${sq100}/100]]), pa korenuješ brojilac i imenilac.`,
      options,
      correctOptionId,
      answer: {
        numericValue: { num: r, den: 10 },
        display: ansStr,
        unit: ''
      },
      steps: [
        `Zapisujemo decimalni broj kao razlomak: [[${decStr} = ${sq100}/100]].`,
        `Korenujemo brojilac i imenilac: [[√(${sq100}/100) = ${r}/10 = ${ansStr}]].`,
        `Provera: [[${ansStr} · ${ansStr} = ${decStr}]].`
      ],
      visual: null,
      meta: { variant, r, sq100 }
    };
  }

  // variant === 'fracSumRoot': √(a²/b²) ± √(c²/d²)
  const FRAC_ROOT_CASES = [
    { a: 3, b: 4, c: 1, d: 2, op: '+' },
    { a: 5, b: 6, c: 1, d: 3, op: '−' },
    { a: 2, b: 3, c: 1, d: 6, op: '+' },
    { a: 7, b: 8, c: 1, d: 4, op: '−' },
    { a: 3, b: 5, c: 1, d: 2, op: '+' },
    { a: 4, b: 5, c: 1, d: 2, op: '−' },
    { a: 5, b: 4, c: 1, d: 2, op: '−' },
    { a: 2, b: 5, c: 3, d: 10, op: '+' }
  ];
  const fc = pick(FRAC_ROOT_CASES);
  const r1 = rat(fc.a, fc.b);
  const r2 = rat(fc.c, fc.d);
  const ans = fc.op === '+' ? ratAdd(r1, r2) : ratSub(r1, r2);
  const expr = `√(${fc.a * fc.a}/${fc.b * fc.b}) ${fc.op} √(${fc.c * fc.c}/${fc.d * fc.d})`;

  const wrongOp = fc.op === '+' ? ratSub(r1, r2) : ratAdd(r1, r2);
  const wrongNoRoot =
    fc.op === '+'
      ? ratAdd(rat(fc.a * fc.a, fc.b * fc.b), rat(fc.c * fc.c, fc.d * fc.d))
      : ratSub(rat(fc.a * fc.a, fc.b * fc.b), rat(fc.c * fc.c, fc.d * fc.d));
  const wrongAddDen = rat(fc.op === '+' ? fc.a + fc.c : Math.abs(fc.a - fc.c) || 1, fc.b + fc.d);

  const candidates = [
    {
      label: `[[${fmtRat(wrongOp)}]]`,
      valueKey: ratKey(wrongOp),
      mistakeNote: `Proveri operaciju između korena — u zadatku je [[${fc.op}]].`
    },
    {
      label: `[[${fmtRat(wrongNoRoot)}]]`,
      valueKey: ratKey(wrongNoRoot),
      mistakeNote: 'Prvo treba izračunati kvadratni koren svakog razlomka, a ne sabirati brojeve pod korenom.'
    },
    {
      label: `[[${fmtRat(wrongAddDen)}]]`,
      valueKey: ratKey(wrongAddDen),
      mistakeNote: 'Razlomci se sabiraju i oduzimaju svođenjem na zajednički imenilac, a ne sabiranjem imenilaca.'
    },
    {
      label: `[[${fmtRat(ratAdd(ans, rat(1, Math.max(2, ans.den))))}]]`,
      valueKey: ratKey(ratAdd(ans, rat(1, Math.max(2, ans.den)))),
      mistakeNote: 'Proveri proširivanje razlomaka na zajednički imenilac.'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtRat(ans)}]]`, valueKey: ratKey(ans) },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'BR-S3-4'),
    topicId: TOPIC_3,
    archetype: 'BR-S3-4',
    kind: 'mc4',
    prompt: `Izračunaj vrednost izraza [[${expr}]].`,
    hint: 'Izračunaj kvadratni koren svakog razlomka posebno, pa svedi na zajednički imenilac.',
    options,
    correctOptionId,
    answer: {
      numericValue: { num: ans.num, den: ans.den },
      display: fmtRat(ans),
      unit: ''
    },
    steps: [
      `Izračunamo pojedinačne korene: [[√(${fc.a * fc.a}/${fc.b * fc.b}) = ${fmtRat(r1)}]] i [[√(${fc.c * fc.c}/${fc.d * fc.d}) = ${fmtRat(r2)}]].`,
      `Svedemo na zajednički imenilac i izračunamo: [[${fmtRat(r1)} ${fc.op} ${fmtRat(r2)} = ${fmtRat(ans)}]].`
    ],
    visual: null,
    meta: { variant, fc, ans }
  };
}

// ============================================================================
// TEMA 4: Razmera, proporcija i podela u datom odnosu u realnim situacijama
//         (brojevi-operacije:intermediate:4)
// ============================================================================

const TOPIC_4 = 'brojevi-operacije:intermediate:4';

/**
 * BR-S4-1 (num): Rešavanje proporcije (nalaženje nepoznatog člana x).
 */
function genBRS4_1() {
  const variant = pick(['integerProp', 'decimalProp']);

  if (variant === 'integerProp') {
    const PAIRS = [
      [2, 3],
      [2, 5],
      [3, 4],
      [3, 5],
      [3, 7],
      [4, 5],
      [4, 7],
      [5, 6],
      [5, 8],
      [7, 4]
    ];
    const [u, v] = pick(PAIRS);
    const m1 = randInt(2, 5);
    const m2 = pick([2, 3, 4, 5, 6].filter((m) => m !== m1));
    // a : b = c : d gde je a/b = c/d = u/v
    const a = u * m1;
    const b = v * m1;
    const c = u * m2;
    const d = v * m2;

    const pos = pick([0, 1, 2, 3]);
    const vals = [a, b, c, d];
    const xVal = vals[pos];
    const tok = vals.map((val, idx) => (idx === pos ? 'x' : String(val)));
    const propStr = `${tok[0]} : ${tok[1]} = ${tok[2]} : ${tok[3]}`;

    const isOuter = pos === 0 || pos === 3;
    const otherOuter = pos === 0 ? d : a;
    const innerProd = b * c;
    const outerProd = a * d;
    const otherInner = pos === 1 ? c : b;

    const stepEq = isOuter
      ? `[[${otherOuter} · x = ${b} · ${c}]] ⇒ [[${otherOuter} · x = ${innerProd}]]`
      : `[[${otherInner} · x = ${a} · ${d}]] ⇒ [[${otherInner} · x = ${outerProd}]]`;
    const stepDiv = isOuter
      ? `[[x = ${innerProd} : ${otherOuter} = ${xVal}]]`
      : `[[x = ${outerProd} : ${otherInner} = ${xVal}]]`;

    return {
      id: nextTaskId(TOPIC_4, 'BR-S4-1'),
      topicId: TOPIC_4,
      archetype: 'BR-S4-1',
      kind: 'num',
      prompt: `Odredi nepoznati član [[x]] u proporciji [[${propStr}]].`,
      hint: 'Primeni osnovno svojstvo proporcije: proizvod spoljašnjih članova jednak je proizvodu unutrašnjih članova.',
      answer: {
        numericValue: xVal,
        display: fmtInt(xVal),
        unit: ''
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Izjednačimo proizvod spoljašnjih i proizvod unutrašnjih članova: ${stepEq}.`,
        `Podelimo obe strane da dobijemo [[x]]: ${stepDiv}.`
      ],
      visual: null,
      meta: { variant, a, b, c, d, pos, xVal }
    };
  }

  // variant === 'decimalProp': jedna veličina decimalna (u desetima), rešenje tačan ceo ili polovinski broj
  const DEC_PROPS = [
    { aStr: '1,5', bStr: 'x', cStr: '3', dStr: '8', xNum: 4, xDen: 1, eq: '3 · x = 1,5 · 8', prod: '12', div: '12 : 3 = 4' },
    { aStr: '2,5', bStr: '5', cStr: 'x', dStr: '12', xNum: 6, xDen: 1, eq: '5 · x = 2,5 · 12', prod: '30', div: '30 : 5 = 6' },
    { aStr: 'x', bStr: '1,6', cStr: '5', dStr: '4', xNum: 2, xDen: 1, eq: '4 · x = 1,6 · 5', prod: '8', div: '8 : 4 = 2' },
    { aStr: '1,2', bStr: '3', cStr: '2,8', dStr: 'x', xNum: 7, xDen: 1, eq: '1,2 · x = 3 · 2,8', prod: '8,4', div: '8,4 : 1,2 = 7' },
    { aStr: '3,5', bStr: '7', cStr: '4,5', dStr: 'x', xNum: 9, xDen: 1, eq: '3,5 · x = 7 · 4,5', prod: '31,5', div: '31,5 : 3,5 = 9' },
    { aStr: 'x', bStr: '4,5', cStr: '2', dStr: '3', xNum: 3, xDen: 1, eq: '3 · x = 4,5 · 2', prod: '9', div: '9 : 3 = 3' },
    { aStr: '2,4', bStr: 'x', cStr: '4', dStr: '5', xNum: 3, xDen: 1, eq: '4 · x = 2,4 · 5', prod: '12', div: '12 : 4 = 3' },
    { aStr: '1,5', bStr: '4', cStr: 'x', dStr: '10', xNum: 15, xDen: 4, eq: '4 · x = 1,5 · 10', prod: '15', div: '15 : 4 = 3,75' },
    { aStr: 'x', bStr: '2,5', cStr: '6', dStr: '5', xNum: 3, xDen: 1, eq: '5 · x = 2,5 · 6', prod: '15', div: '15 : 5 = 3' },
    { aStr: '4,5', bStr: 'x', cStr: '3', dStr: '2', xNum: 3, xDen: 1, eq: '3 · x = 4,5 · 2', prod: '9', div: '9 : 3 = 3' }
  ];
  const dp = pick(DEC_PROPS);
  const ansRat = rat(dp.xNum, dp.xDen);
  const ansDisplay = ratToDecimalString(ansRat);
  const propStr = `${dp.aStr} : ${dp.bStr} = ${dp.cStr} : ${dp.dStr}`;

  return {
    id: nextTaskId(TOPIC_4, 'BR-S4-1'),
    topicId: TOPIC_4,
    archetype: 'BR-S4-1',
    kind: 'num',
    prompt: `Reši proporciju [[${propStr}]] i upiši vrednost za [[x]].`,
    hint: 'Pomnoži spoljašnje članove i izjednači sa proizvodom unutrašnjih članova.',
    answer: {
      numericValue: { num: ansRat.num, den: ansRat.den },
      display: ansDisplay,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Osnovno svojstvo proporcije daje [[${dp.eq}]].`,
      `Izračunamo proizvod poznatih članova ([[${dp.prod}]]), pa podelimo: [[x = ${dp.div}]].`
    ],
    visual: null,
    meta: { variant, dp }
  };
}

/**
 * BR-S4-2 (mc4): Podela veličine u datom odnosu p : q ili p : q : r u realnoj situaciji.
 */
function genBRS4_2() {
  const isThreeParts = pick([false, false, true]);

  if (!isThreeParts) {
    const RATIOS = [
      [2, 3],
      [2, 5],
      [3, 4],
      [3, 5],
      [3, 7],
      [4, 5],
      [5, 7],
      [1, 4]
    ];
    const [p, q] = pick(RATIOS); // uvek p < q, gcd(p, q) === 1
    const sumParts = p + q;

    const CONTEXTS = [
      {
        unit: 'dinara',
        kChoices: [200, 300, 400, 500, 600, 800],
        makePrompt: (total, askType) => {
          const base = `Ana i Marko podelili su nagradu od [[${fmtInt(total)}]] dinara u razmeri [[${p} : ${q}]].`;
          if (askType === 'larger') return `${base} Koliko dinara je dobio Marko (veći deo)?`;
          if (askType === 'smaller') return `${base} Koliko dinara je dobila Ana (manji deo)?`;
          return `${base} Za koliko dinara je Markov deo veći od Aninog dela?`;
        }
      },
      {
        unit: 'cm',
        kChoices: [6, 8, 10, 12, 15, 20],
        makePrompt: (total, askType) => {
          const base = `Kanap dužine [[${fmtInt(total)} cm]] isečen je na dva dela čije se dužine odnose kao [[${p} : ${q}]].`;
          if (askType === 'larger') return `${base} Kolika je dužina dužeg dela kanapa?`;
          if (askType === 'smaller') return `${base} Kolika je dužina kraćeg dela kanapa?`;
          return `${base} Za koliko centimetara je duži deo kanapa duži od kraćeg?`;
        }
      },
      {
        unit: 'kg',
        kChoices: [3, 4, 5, 6, 8, 10],
        makePrompt: (total, askType) => {
          const base = `Za voćnu salatu pomešano je ukupno [[${fmtInt(total)} kg]] jabuka i krušaka u razmeri [[${p} : ${q}]].`;
          if (askType === 'larger') return `${base} Koliko kilograma krušaka je u mešavini?`;
          if (askType === 'smaller') return `${base} Koliko kilograma jabuka je u mešavini?`;
          return `${base} Za koliko kilograma ima više krušaka nego jabuka?`;
        }
      }
    ];

    const ctx = pick(CONTEXTS);
    const k = pick(ctx.kChoices);
    const total = sumParts * k;
    const smallPart = p * k;
    const largePart = q * k;
    const diffPart = (q - p) * k;

    const askType = pick(['larger', 'smaller', 'diff']);
    const ans = askType === 'larger' ? largePart : askType === 'smaller' ? smallPart : diffPart;

    const fmtVal = (v) =>
      ctx.unit === 'dinara' ? `[[${fmtInt(v)}]] dinara` : `[[${fmtInt(v)} ${ctx.unit}]]`;

    const distractors = [];
    if (askType !== 'larger') {
      distractors.push({
        label: fmtVal(largePart),
        valueKey: `v:${largePart}`,
        mistakeNote: `To je veći deo ([[${q} · ${fmtInt(k)}]]), a zadatak traži ${askType === 'smaller' ? 'manji deo' : 'razliku dva dela'}.`
      });
    }
    if (askType !== 'smaller') {
      distractors.push({
        label: fmtVal(smallPart),
        valueKey: `v:${smallPart}`,
        mistakeNote: `To je manji deo ([[${p} · ${fmtInt(k)}]]), a zadatak traži ${askType === 'larger' ? 'veći deo' : 'razliku dva dela'}.`
      });
    }
    if (askType !== 'diff') {
      distractors.push({
        label: fmtVal(diffPart),
        valueKey: `v:${diffPart}`,
        mistakeNote: 'To je razlika između većeg i manjeg dela, a ne sam traženi deo.'
      });
    }
    distractors.push(
      {
        label: fmtVal(k),
        valueKey: `v:${k}`,
        mistakeNote: `Vrednost [[${fmtInt(k)}]] je samo jedan jedinični deo — treba ga pomnožiti odgovarajućim brojem iz razmere!`
      },
      {
        label: fmtVal(Math.round(total / 2)),
        valueKey: `v:${Math.round(total / 2)}`,
        mistakeNote: `Deljenje sa [[2]] daje jednake delove, a u zadatku je data razmera [[${p} : ${q}]].`
      },
      {
        label: fmtVal(ans + k),
        valueKey: `v:${ans + k}`,
        mistakeNote: `Ukupan broj delova je [[${p} + ${q} = ${sumParts}]], pa je jedan deo [[${fmtInt(k)}]].`
      }
    );

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtVal(ans), valueKey: `v:${ans}` },
      distractors
    );

    const finalStep =
      askType === 'larger'
        ? `Veći deo ima [[${q}]] ${pluralSr(q, 'deo', 'dela', 'delova')}: [[${q} · ${fmtInt(k)} = ${fmtInt(ans)}]] ${ctx.unit === 'dinara' ? 'dinara' : `[[${ctx.unit}]]`}.`
        : askType === 'smaller'
          ? `Manji deo ima [[${p}]] ${pluralSr(p, 'deo', 'dela', 'delova')}: [[${p} · ${fmtInt(k)} = ${fmtInt(ans)}]] ${ctx.unit === 'dinara' ? 'dinara' : `[[${ctx.unit}]]`}.`
          : `Razlika je [[(${q} − ${p}) · ${fmtInt(k)} = ${q - p} · ${fmtInt(k)} = ${fmtInt(ans)}]] ${ctx.unit === 'dinara' ? 'dinara' : `[[${ctx.unit}]]`}.`;

    return {
      id: nextTaskId(TOPIC_4, 'BR-S4-2'),
      topicId: TOPIC_4,
      archetype: 'BR-S4-2',
      kind: 'mc4',
      prompt: ctx.makePrompt(total, askType),
      hint: `Saberi brojeve u razmeri ([[${p} + ${q} = ${sumParts}]]) da nađeš koliko iznosi jedan deo.`,
      options,
      correctOptionId,
      answer: {
        numericValue: ans,
        display: ctx.unit === 'dinara' ? `${fmtInt(ans)} dinara` : `${fmtInt(ans)} ${ctx.unit}`,
        unit: ctx.unit
      },
      steps: [
        `Ukupan broj jednakih delova je [[${p} + ${q} = ${sumParts}]].`,
        `Jedan deo iznosi [[${fmtInt(total)} : ${sumParts} = ${fmtInt(k)}]].`,
        finalStep
      ],
      visual: null,
      meta: { isThreeParts: false, p, q, k, total, askType, ans }
    };
  }

  // 3 dela: p : q : r
  const TRIPLE_RATIOS = [
    [1, 2, 3],
    [2, 3, 5],
    [2, 3, 4],
    [1, 3, 4],
    [3, 4, 5]
  ];
  const [p, q, r] = pick(TRIPLE_RATIOS);
  const sumParts = p + q + r;
  const k = pick([4, 5, 6, 8, 10, 12]);
  const total = sumParts * k;
  const askWhich = pick(['largest', 'middle', 'smallest']);
  const ans = askWhich === 'largest' ? r * k : askWhich === 'middle' ? q * k : p * k;
  const partMult = askWhich === 'largest' ? r : askWhich === 'middle' ? q : p;
  const labelWord = askWhich === 'largest' ? 'najviše' : askWhich === 'middle' ? 'srednji broj' : 'najmanje';

  const fmtBooks = (v) => `[[${fmtInt(v)}]] ${pluralSr(v, 'knjiga', 'knjige', 'knjiga')}`;

  const candidates = [
    {
      label: fmtBooks(p * k),
      valueKey: `b:${p * k}`,
      mistakeNote: `[[${fmtInt(p * k)}]] je najmanji udeo ([[${p}]] ${pluralSr(p, 'deo', 'dela', 'delova')}).`
    },
    {
      label: fmtBooks(q * k),
      valueKey: `b:${q * k}`,
      mistakeNote: `[[${fmtInt(q * k)}]] je srednji udeo ([[${q}]] ${pluralSr(q, 'deo', 'dela', 'delova')}).`
    },
    {
      label: fmtBooks(r * k),
      valueKey: `b:${r * k}`,
      mistakeNote: `[[${fmtInt(r * k)}]] je najveći udeo ([[${r}]] ${pluralSr(r, 'deo', 'dela', 'delova')}).`
    },
    {
      label: fmtBooks(k),
      valueKey: `b:${k}`,
      mistakeNote: `[[${fmtInt(k)}]] je vrednost jednog dela — pomnoži sa [[${partMult}]].`
    },
    {
      label: fmtBooks(Math.round(total / 3)),
      valueKey: `b:${Math.round(total / 3)}`,
      mistakeNote: 'Knjige se ne dele na tri jednaka dela već u zadatoj razmeri.'
    },
    {
      label: fmtBooks((r + 1) * k),
      valueKey: `b:${(r + 1) * k}`,
      mistakeNote: `Ukupan broj delova je [[${p} + ${q} + ${r} = ${sumParts}]], pa je jedan deo [[${fmtInt(k)}]].`
    },
    {
      label: fmtBooks((p + r) * k),
      valueKey: `b:${(p + r) * k}`,
      mistakeNote: `Traženi udeo odgovara broju [[${partMult}]] u razmeri, a ne zbiru dva dela.`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtBooks(ans), valueKey: `b:${ans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'BR-S4-2'),
    topicId: TOPIC_4,
    archetype: 'BR-S4-2',
    kind: 'mc4',
    prompt: `Tri odeljenja podelila su [[${fmtInt(total)}]] ${pluralSr(total, 'knjigu', 'knjige', 'knjiga')} za biblioteku u razmeri [[${p} : ${q} : ${r}]]. Koliko knjiga je dobilo odeljenje koje je dobilo ${labelWord} knjiga?`,
    hint: `Saberi sve delove razmere ([[${p} + ${q} + ${r} = ${sumParts}]]) pa izračunaj koliko knjiga odgovara jednom delu.`,
    options,
    correctOptionId,
    answer: {
      numericValue: ans,
      display: `${fmtInt(ans)} ${pluralSr(ans, 'knjiga', 'knjige', 'knjiga')}`,
      unit: 'knjiga'
    },
    steps: [
      `Ukupan broj delova je [[${p} + ${q} + ${r} = ${sumParts}]].`,
      `Jedan deo iznosi [[${fmtInt(total)} : ${sumParts} = ${fmtInt(k)}]] ${pluralSr(k, 'knjiga', 'knjige', 'knjiga')}.`,
      `Traženo odeljenje dobija [[${partMult} · ${fmtInt(k)} = ${fmtInt(ans)}]] ${pluralSr(ans, 'knjiga', 'knjige', 'knjiga')}.`
    ],
    visual: null,
    meta: { isThreeParts: true, p, q, r, k, total, askWhich, ans }
  };
}

/**
 * BR-S4-3 (mc4): Direktna i obrnuta proporcionalnost u realnim situacijama.
 */
function genBRS4_3() {
  const isInverse = pick([true, false]);

  if (isInverse) {
    const INVERSE_CASES = [
      // (a1, b1) -> a2, b2 = (a1*b1)/a2; sve tačni celi brojevi
      {
        kind: 'workers',
        a1: 4,
        b1: 9,
        a2: 6,
        b2: 6,
        prompt: (a1, b1, a2) =>
          `[[${a1}]] ${pluralSr(a1, 'radnik', 'radnika', 'radnika')} istog učinka završi krečenje škole za [[${b1}]] ${pluralSr(b1, 'dan', 'dana', 'dana')}. Za koliko dana bi isti posao završilo [[${a2}]] takvih radnika?`,
        unit: 'dana',
        fmt: (v) => `[[${v}]] ${pluralSr(v, 'dan', 'dana', 'dana')}`,
        hint: 'Više radnika završi isti posao za MANJE dana — veličine su obrnuto proporcionalne!',
        wrongDirNote: 'Primeni obrnutu proporcionalnost: veći broj radnika znači MANJE dana, pa je proizvod radnika i dana stalan!'
      },
      {
        kind: 'workers',
        a1: 6,
        b1: 10,
        a2: 4,
        b2: 15,
        prompt: (a1, b1, a2) =>
          `[[${a1}]] radnika istog učinka uredi park za [[${b1}]] dana. Za koliko dana bi isti posao završila [[${a2}]] radnika?`,
        unit: 'dana',
        fmt: (v) => `[[${v}]] ${pluralSr(v, 'dan', 'dana', 'dana')}`,
        hint: 'Manje radnika radi isti posao DUŽE — veličine su obrnuto proporcionalne!',
        wrongDirNote: 'Manje radnika znači VIŠE dana, ne manje — proizvod broja radnika i broja dana ostaje isti!'
      },
      {
        kind: 'workers',
        a1: 3,
        b1: 12,
        a2: 9,
        b2: 4,
        prompt: (a1, b1, a2) =>
          `[[${a1}]] radnika istog učinka postave ogradu za [[${b1}]] dana. Za koliko dana bi istu ogradu postavilo [[${a2}]] takvih radnika?`,
        unit: 'dana',
        fmt: (v) => `[[${v}]] ${pluralSr(v, 'dan', 'dana', 'dana')}`,
        hint: 'Tri puta više radnika završi isti posao tri puta brže (obrnuta proporcionalnost).',
        wrongDirNote: 'Više radnika znači kraće vreme rada, pa se broj dana deli, a ne množi!'
      },
      {
        kind: 'pumps',
        a1: 3,
        b1: 8,
        a2: 4,
        b2: 6,
        prompt: (a1, b1, a2) =>
          `[[${a1}]] jednake pumpe napune bazen za [[${b1}]] sati. Za koliko sati bi isti bazen napunile [[${a2}]] takve pumpe?`,
        unit: 'sati',
        fmt: (v) => `[[${v}]] ${pluralSr(v, 'sat', 'sata', 'sati')}`,
        hint: 'Više pumpi puni bazen za MANJE sati — ovo je obrnuta proporcionalnost.',
        wrongDirNote: 'Više pumpi skraćuje vreme punjenja bazena — koristi obrnutu proporcionalnost!'
      },
      {
        kind: 'pumps',
        a1: 5,
        b1: 6,
        a2: 3,
        b2: 10,
        prompt: (a1, b1, a2) =>
          `[[${a1}]] jednakih pumpi isprazni rezervoar za [[${b1}]] sati. Za koliko sati bi isti rezervoar ispraznile [[${a2}]] takve pumpe?`,
        unit: 'sati',
        fmt: (v) => `[[${v}]] ${pluralSr(v, 'sat', 'sata', 'sati')}`,
        hint: 'Manje pumpi radi DUŽE za isti rezervoar — proizvod broja pumpi i sati je stalan.',
        wrongDirNote: 'Sa manje pumpi vreme se povećava, ne smanjuje — u pitanju je obrnuta proporcionalnost!'
      },
      {
        kind: 'speed',
        a1: 60,
        b1: 4,
        a2: 80,
        b2: 3,
        prompt: (a1, b1, a2) =>
          `Automobil pređe put između dva grada za [[${b1}]] sata krećući se brzinom [[${a1} km/h]]. Za koliko sati bi prešao isti put brzinom [[${a2} km/h]]?`,
        unit: 'sati',
        fmt: (v) => `[[${v}]] ${pluralSr(v, 'sat', 'sata', 'sati')}`,
        hint: 'Većom brzinom isti put se prelazi za kraće vreme — brzina i vreme su obrnuto proporcionalni.',
        wrongDirNote: 'Veća brzina znači kraće vreme putovanja — put s = v · t ostaje isti!'
      },
      {
        kind: 'speed',
        a1: 90,
        b1: 4,
        a2: 60,
        b2: 6,
        prompt: (a1, b1, a2) =>
          `Voz pređe određeni put za [[${b1}]] sata krećući se brzinom [[${a1} km/h]]. Za koliko sati bi prešao isti put brzinom [[${a2} km/h]]?`,
        unit: 'sati',
        fmt: (v) => `[[${v}]] ${pluralSr(v, 'sat', 'sata', 'sati')}`,
        hint: 'Manjom brzinom isti put traje duže — izračunaj ukupan put pa ga podeli novom brzinom.',
        wrongDirNote: 'Manja brzina znači duže putovanje, a ne kraće — brzina i vreme su obrnuto proporcionalni!'
      }
    ];

    const c = pick(INVERSE_CASES);
    const prod = c.a1 * c.b1;
    // Pogrešna direktna proporcionalnost (zaokružena ako nije celobrojna, ili tačna)
    const wrongDirectExact = Math.round((c.b1 * c.a2) / c.a1);
    const wrongDiff = Math.max(1, c.b1 + (c.a2 - c.a1));

    const candidates = [
      {
        label: c.fmt(wrongDirectExact),
        valueKey: `v:${wrongDirectExact}`,
        mistakeNote: c.wrongDirNote
      },
      {
        label: c.fmt(wrongDiff),
        valueKey: `v:${wrongDiff}`,
        mistakeNote: 'Kod obrnute proporcionalnosti ne dodaje se niti oduzima razlika, već je proizvod stalan.'
      },
      {
        label: c.fmt(c.b2 + 2),
        valueKey: `v:${c.b2 + 2}`,
        mistakeNote: `Proveri deljenje: [[${prod} : ${c.a2} = ${c.b2}]].`
      },
      {
        label: c.fmt(Math.max(1, c.b2 - 1)),
        valueKey: `v:${Math.max(1, c.b2 - 1)}`,
        mistakeNote: `Proveri deljenje: [[${prod} : ${c.a2} = ${c.b2}]].`
      },
      {
        label: c.fmt(c.b2 + 3),
        valueKey: `v:${c.b2 + 3}`,
        mistakeNote: `Proveri deljenje: [[${prod} : ${c.a2} = ${c.b2}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: c.fmt(c.b2), valueKey: `v:${c.b2}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_4, 'BR-S4-3'),
      topicId: TOPIC_4,
      archetype: 'BR-S4-3',
      kind: 'mc4',
      prompt: c.prompt(c.a1, c.b1, c.a2),
      hint: c.hint,
      options,
      correctOptionId,
      answer: {
        numericValue: c.b2,
        display: `${c.b2} ${c.unit === 'dana' ? pluralSr(c.b2, 'dan', 'dana', 'dana') : pluralSr(c.b2, 'sat', 'sata', 'sati')}`,
        unit: c.unit
      },
      steps: [
        'Veličine su obrnuto proporcionalne, pa je njihov proizvod stalan.',
        `Postavljamo jednačinu: [[${c.a1} · ${c.b1} = ${c.a2} · x]] ⇒ [[${prod} = ${c.a2} · x]].`,
        `Rešavamo: [[x = ${prod} : ${c.a2} = ${c.b2}]].`
      ],
      visual: null,
      meta: { isInverse: true, ...c }
    };
  }

  // Direktna proporcionalnost
  const DIRECT_CASES = [
    {
      a1: 4,
      b1: 640,
      a2: 7,
      b2: 1120,
      unit: 'dinara',
      prompt: (a1, b1, a2) =>
        `Za [[${a1} kg]] jabuka plaćeno je [[${fmtInt(b1)}]] dinara. Koliko dinara po istoj ceni košta [[${a2} kg]] jabuka?`,
      fmt: (v) => `[[${fmtInt(v)}]] dinara`,
      unitPriceLabel: (u) => `[[1 kg]] košta [[${fmtInt(u)}]] dinara`,
      wrongInvNote: 'Više kilograma košta VIŠE dinara — cena i masa su direktno proporcionalne!'
    },
    {
      a1: 5,
      b1: 850,
      a2: 8,
      b2: 1360,
      unit: 'dinara',
      prompt: (a1, b1, a2) =>
        `Pet jednakih svezaka košta [[${fmtInt(b1)}]] dinara. Koliko dinara košta [[${a2}]] takvih svezaka?`,
      fmt: (v) => `[[${fmtInt(v)}]] dinara`,
      unitPriceLabel: (u) => `[[1]] sveska košta [[${fmtInt(u)}]] dinara`,
      wrongInvNote: 'Više svezaka košta više — ovde je direktna proporcionalnost!'
    },
    {
      a1: 3,
      b1: 210,
      a2: 5,
      b2: 350,
      unit: 'km',
      prompt: (a1, b1, a2) =>
        `Automobil stalnom brzinom za [[${a1}]] sata pređe [[${b1} km]]. Koliko kilometara pređe istom brzinom za [[${a2}]] sati?`,
      fmt: (v) => `[[${fmtInt(v)} km]]`,
      unitPriceLabel: (u) => `za [[1]] sat pređe [[${fmtInt(u)} km]]`,
      wrongInvNote: 'Za više sati pri istoj brzini automobil pređe DUŽI put — direktna proporcionalnost!'
    },
    {
      a1: 6,
      b1: 450,
      a2: 4,
      b2: 300,
      unit: 'km',
      prompt: (a1, b1, a2) =>
        `Voz stalnom brzinom za [[${a1}]] sati pređe [[${b1} km]]. Koliko kilometara pređe istom brzinom za [[${a2}]] sata?`,
      fmt: (v) => `[[${fmtInt(v)} km]]`,
      unitPriceLabel: (u) => `za [[1]] sat pređe [[${fmtInt(u)} km]]`,
      wrongInvNote: 'Za manje sati pri istoj brzini voz pređe KRAĆI put — direktna proporcionalnost!'
    },
    {
      a1: 4,
      b1: 140,
      a2: 9,
      b2: 315,
      unit: 'strana',
      prompt: (a1, b1, a2) =>
        `Štampač ravnomernom brzinom za [[${a1}]] minuta odštampa [[${b1}]] strana. Koliko strana odštampa za [[${a2}]] minuta?`,
      fmt: (v) => `[[${fmtInt(v)}]] ${pluralSr(v, 'strana', 'strane', 'strana')}`,
      unitPriceLabel: (u) => `za [[1]] minut odštampa [[${fmtInt(u)}]] strana`,
      wrongInvNote: 'Za više minuta štampač odštampa VIŠE strana — direktna proporcionalnost!'
    }
  ];

  const c = pick(DIRECT_CASES);
  const perUnit = c.b1 / c.a1;
  const wrongInverseApprox = Math.round((c.a1 * c.b1) / c.a2);

  const candidates = [
    {
      label: c.fmt(wrongInverseApprox),
      valueKey: `v:${wrongInverseApprox}`,
      mistakeNote: c.wrongInvNote
    },
    {
      label: c.fmt(c.b2 + perUnit),
      valueKey: `v:${c.b2 + perUnit}`,
      mistakeNote: `Proveri množenje jedinične vrednosti: [[${fmtInt(perUnit)} · ${c.a2} = ${fmtInt(c.b2)}]].`
    },
    {
      label: c.fmt(Math.max(1, c.b2 - perUnit)),
      valueKey: `v:${Math.max(1, c.b2 - perUnit)}`,
      mistakeNote: `Proveri množenje jedinične vrednosti: [[${fmtInt(perUnit)} · ${c.a2} = ${fmtInt(c.b2)}]].`
    },
    {
      label: c.fmt(c.b1 + c.a2 * 10),
      valueKey: `v:${c.b1 + c.a2 * 10}`,
      mistakeNote: 'Prvo nađi vrednost za jednu jedinicu, pa pomnoži traženim brojem.'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: c.fmt(c.b2), valueKey: `v:${c.b2}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'BR-S4-3'),
    topicId: TOPIC_4,
    archetype: 'BR-S4-3',
    kind: 'mc4',
    prompt: c.prompt(c.a1, c.b1, c.a2),
    hint: 'Veličine su direktno proporcionalne: prvo izračunaj vrednost za jednu jedinicu, pa pomnoži traženim brojem.',
    options,
    correctOptionId,
    answer: {
      numericValue: c.b2,
      display: c.unit === 'dinara' ? `${fmtInt(c.b2)} dinara` : c.unit === 'km' ? `${fmtInt(c.b2)} km` : `${fmtInt(c.b2)} strana`,
      unit: c.unit
    },
    steps: [
      `Veličine su direktno proporcionalne: [[${c.a1} : ${c.a2} = ${fmtInt(c.b1)} : x]].`,
      `Jedinična vrednost: ${c.unitPriceLabel(perUnit)} ([[${fmtInt(c.b1)} : ${c.a1} = ${fmtInt(perUnit)}]]).`,
      `Za [[${c.a2}]] jedinica dobijamo: [[${fmtInt(perUnit)} · ${c.a2} = ${fmtInt(c.b2)}]].`
    ],
    visual: null,
    meta: { isInverse: false, ...c }
  };
}

// ============================================================================
// TEMA 5: Procentni račun — povećanje/smanjenje za procenat i određivanje
//         celine na osnovu procenta (brojevi-operacije:intermediate:5)
// ============================================================================

const TOPIC_5 = 'brojevi-operacije:intermediate:5';

/**
 * BR-S5-1 (num): Nova cena posle povećanja ili smanjenja za p%.
 */
function genBRS5_1() {
  const ITEMS = [
    { nom: 'Ranac', verb: 'koštao' },
    { nom: 'Jakna', verb: 'koštala' },
    { nom: 'Knjiga', verb: 'koštala' },
    { nom: 'Bicikl', verb: 'koštao' },
    { nom: 'Karta za koncert', verb: 'koštala' },
    { nom: 'Trotinet', verb: 'koštao' }
  ];
  const item = pick(ITEMS);
  const isDiscount = pick([true, false]);
  const p = pick([5, 10, 12, 15, 20, 25, 30, 35, 40]);
  // Izaberi cenu C deljivu sa 100 tako da je C * p / 100 uvek tačan ceo broj
  const cHundreds = randInt(8, 65);
  const oldPrice = cHundreds * 100;
  const delta = (oldPrice * p) / 100;
  const newPrice = isDiscount ? oldPrice - delta : oldPrice + delta;

  const actionWord = isDiscount ? 'snižena' : 'povećana';
  const signOp = isDiscount ? '−' : '+';
  const factorPct = isDiscount ? 100 - p : 100 + p;

  return {
    id: nextTaskId(TOPIC_5, 'BR-S5-1'),
    topicId: TOPIC_5,
    archetype: 'BR-S5-1',
    kind: 'num',
    prompt: `${item.nom} je ${item.verb} [[${fmtInt(oldPrice)}]] dinara. Cena je ${actionWord} za [[${p}%]]. Koliko dinara sada iznosi nova cena?`,
    hint: `Prvo izračunaj koliko dinara iznosi [[${p}%]] od [[${fmtInt(oldPrice)}]], pa taj iznos ${isDiscount ? 'oduzmi od' : 'dodaj na'} početne cene.`,
    answer: {
      numericValue: newPrice,
      display: fmtInt(newPrice),
      unit: 'dinara',
      acceptedUnits: ['dinara', 'din', 'din.', 'rsd']
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izračunamo [[${p}%]] od početne cene: [[${fmtInt(oldPrice)} · ${p}/100 = ${fmtInt(delta)}]] dinara.`,
      `Nova cena iznosi [[${factorPct}%]] stare cene: [[${fmtInt(oldPrice)} ${signOp} ${fmtInt(delta)} = ${fmtInt(newPrice)}]] dinara.`
    ],
    visual: null,
    meta: { isDiscount, p, oldPrice, delta, newPrice }
  };
}

/**
 * BR-S5-2 (mc4): Određivanje celine na osnovu procenta (obrnuti procentni račun).
 */
function genBRS5_2() {
  const variant = pick(['oldPriceAfterChange', 'oldPriceAfterChange', 'wholeFromPart']);

  if (variant === 'oldPriceAfterChange') {
    const isDiscount = pick([true, false]);
    const p = isDiscount ? pick([10, 20, 25, 30, 40]) : pick([10, 20, 25, 50]);
    const oldPrice = pick([1200, 1600, 2000, 2400, 3000, 3200, 4000, 4800, 5000, 6000]);
    const factorPct = isDiscount ? 100 - p : 100 + p;
    const newPrice = (oldPrice * factorPct) / 100;

    // #1 greška učenika: primena ±p% direktno na NOVU cenu umesto deljenja sa factorPct%
    const wrongDirect = isDiscount
      ? Math.round((newPrice * (100 + p)) / 100)
      : Math.round((newPrice * (100 - p)) / 100);
    const wrongSameDir = isDiscount
      ? Math.round((newPrice * (100 - p)) / 100)
      : Math.round((newPrice * (100 + p)) / 100);
    const wrongPlusFlat = isDiscount ? newPrice + p * 10 : Math.max(100, newPrice - p * 10);

    const itemPhrase = pick([
      { subj: 'jakna košta', noun: 'jakne' },
      { subj: 'patike koštaju', noun: 'patika' },
      { subj: 'ranac košta', noun: 'ranca' },
      { subj: 'bicikl košta', noun: 'bicikla' }
    ]);

    const fmtDin = (v) => `[[${fmtInt(v)}]] dinara`;

    const candidates = [
      {
        label: fmtDin(wrongDirect),
        valueKey: `din:${wrongDirect}`,
        mistakeNote: `Česta zamka! Ne smeš dodavati/oduzimati [[${p}%]] od NOVE cene ([[${fmtInt(newPrice)}]]) — stara cena je [[100%]], a nova cena predstavlja [[${factorPct}%]].`
      },
      {
        label: fmtDin(wrongSameDir),
        valueKey: `din:${wrongSameDir}`,
        mistakeNote: isDiscount
          ? `Cena pre popusta mora biti VEĆA od [[${fmtInt(newPrice)}]] dinara!`
          : `Cena pre poskupljenja mora biti MANJA od [[${fmtInt(newPrice)}]] dinara!`
      },
      {
        label: fmtDin(wrongPlusFlat),
        valueKey: `din:${wrongPlusFlat}`,
        mistakeNote: `Procenat se računa od stare cene: [[${factorPct}%]] stare cene iznosi [[${fmtInt(newPrice)}]] dinara.`
      },
      {
        label: fmtDin(oldPrice + 200),
        valueKey: `din:${oldPrice + 200}`,
        mistakeNote: `Proveri račun: [[${fmtInt(newPrice)} · 100 : ${factorPct} = ${fmtInt(oldPrice)}]].`
      },
      {
        label: fmtDin(Math.max(200, oldPrice - 200)),
        valueKey: `din:${Math.max(200, oldPrice - 200)}`,
        mistakeNote: `Proveri račun: [[${fmtInt(newPrice)} · 100 : ${factorPct} = ${fmtInt(oldPrice)}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtDin(oldPrice), valueKey: `din:${oldPrice}` },
      candidates
    );

    const changeNoun = isDiscount ? 'sniženja' : 'poskupljenja';

    return {
      id: nextTaskId(TOPIC_5, 'BR-S5-2'),
      topicId: TOPIC_5,
      archetype: 'BR-S5-2',
      kind: 'mc4',
      prompt: `Posle ${changeNoun} od [[${p}%]], ${itemPhrase.subj} [[${fmtInt(newPrice)}]] dinara. Kolika je bila cena ${itemPhrase.noun} pre ${changeNoun}?`,
      hint: `Stara cena je uvek [[100%]]. Posle ${changeNoun} od [[${p}%]], nova cena od [[${fmtInt(newPrice)}]] dinara predstavlja [[${factorPct}%]] stare cene!`,
      options,
      correctOptionId,
      answer: {
        numericValue: oldPrice,
        display: `${fmtInt(oldPrice)} dinara`,
        unit: 'dinara'
      },
      steps: [
        `Stara cena [[x]] predstavlja [[100%]]. Posle ${changeNoun} od [[${p}%]], nova cena čini [[${factorPct}%]] stare cene.`,
        `Postavljamo proporciju: [[x : ${fmtInt(newPrice)} = 100 : ${factorPct}]].`,
        `Rešavamo: [[x = (${fmtInt(newPrice)} · 100) : ${factorPct} = ${fmtInt(oldPrice)}]] dinara.`
      ],
      visual: null,
      meta: { variant, isDiscount, p, oldPrice, newPrice }
    };
  }

  // variant === 'wholeFromPart': p% celine iznosi part -> koliko je 100%?
  const p = pick([15, 20, 25, 30, 40, 60, 75, 80]);
  const whole = pick([120, 160, 200, 240, 300, 320, 400, 480, 500, 600]);
  const part = (whole * p) / 100;

  const wrongPctOfPart = Math.round((part * p) / 100);
  const wrongRemain = whole - part;
  const wrongAddPct = part + p;

  const fmtStu = (v) => `[[${fmtInt(v)}]] ${pluralSr(v, 'učenik', 'učenika', 'učenika')}`;

  const candidates = [
    {
      label: fmtStu(wrongPctOfPart),
      valueKey: `u:${wrongPctOfPart}`,
      mistakeNote: `Nismo tražili [[${p}%]] od [[${fmtInt(part)}]], već celu školu ([[100%]]) kada je [[${p}%]] jednako [[${fmtInt(part)}]].`
    },
    {
      label: fmtStu(wrongRemain),
      valueKey: `u:${wrongRemain}`,
      mistakeNote: `[[${fmtInt(wrongRemain)}]] je broj ostalih učenika ([[${100 - p}%]]), a zadatak traži ukupan broj ([[100%]]).`
    },
    {
      label: fmtStu(wrongAddPct),
      valueKey: `u:${wrongAddPct}`,
      mistakeNote: 'Procenti i broj učenika se ne sabiraju — postavi proporciju za 100%.'
    },
    {
      label: fmtStu(whole + 40),
      valueKey: `u:${whole + 40}`,
      mistakeNote: `Proveri deljenje: [[(${fmtInt(part)} · 100) : ${p} = ${fmtInt(whole)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtStu(whole), valueKey: `u:${whole}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'BR-S5-2'),
    topicId: TOPIC_5,
    archetype: 'BR-S5-2',
    kind: 'mc4',
    prompt: `Na školskom krosu učestvovalo je [[${fmtInt(part)}]] učenika, što čini [[${p}%]] svih učenika škole. Koliko ukupno učenika ima ta škola?`,
    hint: `Ako [[${p}%]] odgovara broju [[${fmtInt(part)}]], postavi proporciju za [[100%]] (celinu).`,
    options,
    correctOptionId,
    answer: {
      numericValue: whole,
      display: `${fmtInt(whole)} učenika`,
      unit: 'učenika'
    },
    steps: [
      `Označimo ukupan broj učenika sa [[x]] ([[100%]]).`,
      `Postavljamo proporciju: [[x : ${fmtInt(part)} = 100 : ${p}]].`,
      `Rešavamo: [[x = (${fmtInt(part)} · 100) : ${p} = ${fmtInt(whole)}]] učenika.`
    ],
    visual: null,
    meta: { variant, p, whole, part }
  };
}

/**
 * BR-S5-3 (mc4): Izračunavanje procenta promene cene ili procentualnog udela.
 */
function genBRS5_3() {
  const variant = pick(['percentChange', 'percentChange', 'percentShare']);

  if (variant === 'percentChange') {
    const isIncrease = pick([true, false]);
    const p = pick([5, 10, 15, 20, 25, 30, 40, 50]);
    const c1 = pick([400, 600, 800, 1000, 1200, 1600, 2000, 2400, 3000, 4000]);
    const diff = (c1 * p) / 100;
    const c2 = isIncrease ? c1 + diff : c1 - diff;

    // Klasična greška: deljenje razlike NOVOM cenom umesto STAROM cenom
    const wrongByNew = Math.round((diff * 100) / c2);
    const wrongComplement = 100 - p;
    const wrongPlus5 = p + 5;
    const wrongMinus5 = Math.max(5, p - 5);

    const fmtPct = (v) => `[[${v}%]]`;
    const verb = isIncrease ? 'povećana' : 'snižena';

    const candidates = [
      {
        label: fmtPct(wrongByNew),
        valueKey: `p:${wrongByNew}`,
        mistakeNote: `Procenat promene se uvek računa u odnosu na POČETNU cenu ([[${fmtInt(c1)}]]), a ne u odnosu na novu cenu ([[${fmtInt(c2)}]])!`
      },
      {
        label: fmtPct(wrongComplement),
        valueKey: `p:${wrongComplement}`,
        mistakeNote: `[[${wrongComplement}%]] je dopuna do [[100%]], a ne procenat za koji se cena promenila.`
      },
      {
        label: fmtPct(wrongPlus5),
        valueKey: `p:${wrongPlus5}`,
        mistakeNote: `Proveri deljenje: [[(${fmtInt(diff)} : ${fmtInt(c1)}) · 100% = ${p}%]].`
      },
      {
        label: fmtPct(wrongMinus5),
        valueKey: `p:${wrongMinus5}`,
        mistakeNote: `Proveri deljenje: [[(${fmtInt(diff)} : ${fmtInt(c1)}) · 100% = ${p}%]].`
      },
      {
        label: fmtPct(p + 10),
        valueKey: `p:${p + 10}`,
        mistakeNote: `Proveri deljenje: [[(${fmtInt(diff)} : ${fmtInt(c1)}) · 100% = ${p}%]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtPct(p), valueKey: `p:${p}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_5, 'BR-S5-3'),
      topicId: TOPIC_5,
      archetype: 'BR-S5-3',
      kind: 'mc4',
      prompt: `Cena knjige je ${verb} sa [[${fmtInt(c1)}]] na [[${fmtInt(c2)}]] dinara. Za koliko procenata je cena ${verb}?`,
      hint: `Prvo izračunaj razliku u dinarima, pa je podeli POČETNOM cenom ([[${fmtInt(c1)}]]) i pomnoži sa [[100%]].`,
      options,
      correctOptionId,
      answer: {
        numericValue: p,
        display: `${p}%`,
        unit: '%'
      },
      steps: [
        `Razlika u ceni iznosi [[|${fmtInt(c2)} − ${fmtInt(c1)}| = ${fmtInt(diff)}]] dinara.`,
        `Početna cena ([[${fmtInt(c1)}]] dinara) je [[100%]].`,
        `Procenat promene: [[(${fmtInt(diff)} : ${fmtInt(c1)}) · 100% = ${p}%]].`
      ],
      visual: null,
      meta: { variant, isIncrease, c1, c2, diff, p }
    };
  }

  // variant === 'percentShare': koliki procenat jedan broj čini od drugog
  const SHARE_CASES = [
    { total: 25, p: 64 },
    { total: 25, p: 72 },
    { total: 25, p: 84 },
    { total: 40, p: 35 },
    { total: 40, p: 65 },
    { total: 40, p: 75 },
    { total: 50, p: 38 },
    { total: 50, p: 68 },
    { total: 80, p: 35 },
    { total: 80, p: 45 },
    { total: 80, p: 65 },
    { total: 120, p: 25 },
    { total: 120, p: 35 },
    { total: 120, p: 75 },
    { total: 200, p: 32 },
    { total: 200, p: 68 }
  ];
  const sc = pick(SHARE_CASES);
  const part = (sc.total * sc.p) / 100;
  const complement = 100 - sc.p;

  const fmtPct = (v) => `[[${v}%]]`;

  const candidates = [
    {
      label: fmtPct(complement),
      valueKey: `p:${complement}`,
      mistakeNote: `[[${complement}%]] je procenat NEREŠENIH zadataka — zadatak traži procenat rešenih!`
    },
    {
      label: fmtPct(part),
      valueKey: `p:${part}`,
      mistakeNote: `[[${part}]] je broj zadataka, a ne procenat — ukupan broj zadataka nije [[100]] već [[${sc.total}]].`
    },
    {
      label: fmtPct(sc.p + 5),
      valueKey: `p:${sc.p + 5}`,
      mistakeNote: `Proveri račun: [[(${part} : ${sc.total}) · 100% = ${sc.p}%]].`
    },
    {
      label: fmtPct(Math.max(5, sc.p - 5)),
      valueKey: `p:${Math.max(5, sc.p - 5)}`,
      mistakeNote: `Proveri račun: [[(${part} : ${sc.total}) · 100% = ${sc.p}%]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtPct(sc.p), valueKey: `p:${sc.p}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'BR-S5-3'),
    topicId: TOPIC_5,
    archetype: 'BR-S5-3',
    kind: 'mc4',
    prompt: `Od ukupno [[${sc.total}]] zadataka u zbirci, učenik je rešio [[${part}]] ${pluralSr(part, 'zadatak', 'zadatka', 'zadataka')}. Koliko procenata zadataka je učenik rešio?`,
    hint: `Podeli broj rešenih zadataka ([[${part}]]) ukupnim brojem ([[${sc.total}]]) i pomnoži sa [[100%]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: sc.p,
      display: `${sc.p}%`,
      unit: '%'
    },
    steps: [
      `Ukupno [[${sc.total}]] zadataka čini [[100%]].`,
      `Procenat rešenih zadataka je [[(${part} / ${sc.total}) · 100% = ${sc.p}%]].`
    ],
    visual: null,
    meta: { variant, ...sc, part }
  };
}

// ============================================================================
// IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA ZA MA.2.1
// ============================================================================

export const BROJEVI_INTERMEDIATE_GENERATORS = {
  [TOPIC_1]: [
    { id: 'BR-S1-1', archetype: 'BR-S1-1', kind: 'num', generate: genBRS1_1 },
    { id: 'BR-S1-2', archetype: 'BR-S1-2', kind: 'mc4', generate: genBRS1_2 },
    { id: 'BR-S1-3', archetype: 'BR-S1-3', kind: 'mc4', generate: genBRS1_3 },
    { id: 'BR-S1-4', archetype: 'BR-S1-4', kind: 'mc4', generate: genBRS1_4 }
  ],
  [TOPIC_2]: [
    { id: 'BR-S2-1', archetype: 'BR-S2-1', kind: 'num', generate: genBRS2_1 },
    { id: 'BR-S2-2', archetype: 'BR-S2-2', kind: 'mc4', generate: genBRS2_2 },
    { id: 'BR-S2-3', archetype: 'BR-S2-3', kind: 'mc4', generate: genBRS2_3 },
    { id: 'BR-S2-4', archetype: 'BR-S2-4', kind: 'num', generate: genBRS2_4 }
  ],
  [TOPIC_3]: [
    { id: 'BR-S3-1', archetype: 'BR-S3-1', kind: 'num', generate: genBRS3_1 },
    { id: 'BR-S3-2', archetype: 'BR-S3-2', kind: 'mc4', generate: genBRS3_2 },
    { id: 'BR-S3-3', archetype: 'BR-S3-3', kind: 'mc4', generate: genBRS3_3 },
    { id: 'BR-S3-4', archetype: 'BR-S3-4', kind: 'mc4', generate: genBRS3_4 }
  ],
  [TOPIC_4]: [
    { id: 'BR-S4-1', archetype: 'BR-S4-1', kind: 'num', generate: genBRS4_1 },
    { id: 'BR-S4-2', archetype: 'BR-S4-2', kind: 'mc4', generate: genBRS4_2 },
    { id: 'BR-S4-3', archetype: 'BR-S4-3', kind: 'mc4', generate: genBRS4_3 }
  ],
  [TOPIC_5]: [
    { id: 'BR-S5-1', archetype: 'BR-S5-1', kind: 'num', generate: genBRS5_1 },
    { id: 'BR-S5-2', archetype: 'BR-S5-2', kind: 'mc4', generate: genBRS5_2 },
    { id: 'BR-S5-3', archetype: 'BR-S5-3', kind: 'mc4', generate: genBRS5_3 }
  ]
};

export const ALL_BROJEVI_INTERMEDIATE_GENERATORS = Object.values(
  BROJEVI_INTERMEDIATE_GENERATORS
).flat();

export function registerBrojeviIntermediateTasks() {
  for (const [topicId, generators] of Object.entries(BROJEVI_INTERMEDIATE_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}
