/**
 * Dinamički generatori zadataka za oblast:
 * Merenje — Srednji nivo (MA.2.4)
 *
 * Pokriva svih 5 tema srednjeg nivoa oblasti Merenje (18 arhetipova: 10 mc4 + 8 num):
 * - merenje:intermediate:1 — Obim i površina paralelograma, romba, trapeza i deltoida (MER-S1-1 .. MER-S1-4)
 * - merenje:intermediate:2 — Obim i površina kruga, dužina luka, površina isečka i prstena (MER-S2-1 .. MER-S2-4)
 * - merenje:intermediate:3 — Površina i zapremina prave prizme (kocka, kvadar, trostrana, šestostrana) i valjka (MER-S3-1 .. MER-S3-4)
 * - merenje:intermediate:4 — Površina i zapremina pravilne piramide, kupe i lopte (MER-S4-1 .. MER-S4-3)
 * - merenje:intermediate:5 — Obim i površina složenih ravanskih figura rastavljanjem ili dopunjavanjem (MER-S5-1 .. MER-S5-3)
 *
 * Pravila kvaliteta:
 * - Zero .toFixed() — tačna celobrojna aritmetika (i u stotim delovima za π ≈ 3,14).
 * - Srpska notacija: decimalni zarez ',', pravi minus '−', srednja tačka '·', razmak za hiljade (≥ 1 000).
 * - Svi numerički zadaci imaju neutralan inputPlaceholder: 'Upiši broj...'.
 * - Svi matematički izrazi i jedinice zaštićeni su u [[...]] radi ćirilične transliteracije.
 * - Svih 18 arhetipova prati autentična SVG skica (meas-quad, meas-circle, meas-solid, meas-composite).
 */

import { registerTopicGenerators } from './registry.js';

const TOPIC_1 = 'merenje:intermediate:1';
const TOPIC_2 = 'merenje:intermediate:2';
const TOPIC_3 = 'merenje:intermediate:3';
const TOPIC_4 = 'merenje:intermediate:4';
const TOPIC_5 = 'merenje:intermediate:5';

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

/**
 * Formatira ceo broj sa srpskim razmakom za hiljade (za |n| >= 1 000) i pravim minusom.
 */
function fmtInt(n) {
  const neg = n < 0;
  const digits = String(Math.abs(Math.trunc(n)));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

/**
 * Tačno formatiranje vrednosti date u stotim delovima (npr. 3140 -> "31,4", 7850 -> "78,5", 31400 -> "314").
 * Zero .toFixed()!
 */
function fmtHundredths(val100) {
  const neg = val100 < 0;
  const abs = Math.abs(Math.trunc(val100));
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const wholeStr = fmtInt(whole);
  let res;
  if (rem === 0) {
    res = wholeStr;
  } else if (rem % 10 === 0) {
    res = `${wholeStr},${rem / 10}`;
  } else {
    res = `${wholeStr},${rem < 10 ? `0${rem}` : String(rem)}`;
  }
  return neg ? `−${res}` : res;
}

/**
 * Formatira koeficijent uz π (npr. 1 -> "π", 36 -> "36π").
 */
function fmtPi(coeff, unit = '') {
  const cStr = coeff === 1 ? 'π' : `${fmtInt(coeff)}π`;
  return unit ? `[[${cStr} ${unit}]]` : `[[${cStr}]]`;
}

function fmtPiPlain(coeff, unit = '') {
  const cStr = coeff === 1 ? 'π' : `${fmtInt(coeff)}π`;
  return unit ? `${cStr} ${unit}` : cStr;
}

/**
 * Formatira koeficijent uz √3 (npr. 24 -> "24√3 cm²").
 */
function fmtRoot3(coeff, unit = '') {
  const cStr = coeff === 1 ? '√3' : `${fmtInt(coeff)}√3`;
  return unit ? `[[${cStr} ${unit}]]` : `[[${cStr}]]`;
}

function fmtRoot3Plain(coeff, unit = '') {
  const cStr = coeff === 1 ? '√3' : `${fmtInt(coeff)}√3`;
  return unit ? `${cStr} ${unit}` : cStr;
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
 * TEMA 1: Obim i površina paralelograma, romba, trapeza i deltoida
 * ============================================================================ */

/**
 * MER-S1-1 (num, meas-quad parallelogram): Površina paralelograma P = a · hₐ ili druga visina h_b = (a · hₐ) / b.
 */
function genMERS1_1() {
  const variant = pick(['area', 'secondHeight']);

  if (variant === 'area') {
    const CASES = [
      { a: 12, b: 8, ha: 6 },
      { a: 14, b: 9, ha: 7 },
      { a: 15, b: 10, ha: 8 },
      { a: 16, b: 11, ha: 6 },
      { a: 18, b: 10, ha: 7 },
      { a: 20, b: 13, ha: 9 },
      { a: 11, b: 7, ha: 5 },
      { a: 13, b: 9, ha: 6 }
    ];
    const c = pick(CASES);
    const area = c.a * c.ha;

    return {
      id: nextTaskId(TOPIC_1, 'MER-S1-1'),
      topicId: TOPIC_1,
      archetype: 'MER-S1-1',
      kind: 'num',
      prompt: `Stranice paralelograma su [[a = ${c.a} cm]] i [[b = ${c.b} cm]], a visina koja odgovara stranici [[a]] iznosi [[hₐ = ${c.ha} cm]]. Izračunaj površinu tog paralelograma.`,
      hint: 'Površina paralelograma jednaka je proizvodu stranice i ODGOVARAJUĆE visine ([[P = a · hₐ]]), a ne proizvodu dve susedne stranice [[a · b]]!',
      answer: {
        numericValue: area,
        display: `${fmtInt(area)}`,
        unit: 'cm²'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        'Koristimo formulu za površinu paralelograma: [[P = a · hₐ]].',
        `Zamenimo date vrednosti: [[P = ${c.a} · ${c.ha} = ${fmtInt(area)} cm²]].`,
        `(Podatak [[b = ${c.b} cm]] je susedna stranica i ne učestvuje u računanju kada imamo visinu [[hₐ]].)`
      ],
      visual: {
        type: 'meas-quad',
        mode: 'parallelogram',
        aLabel: `${c.a} cm`,
        bLabel: `${c.b} cm`,
        hLabel: `${c.ha} cm`,
        answerText: `P = ${fmtInt(area)} cm²`
      },
      meta: { variant, a: c.a, b: c.b, ha: c.ha, area }
    };
  }

  // variant === 'secondHeight': dati a, b, ha -> izračunaj hb (uvek ceo broj, hb < a i ha < b)
  const CASES = [
    { a: 12, ha: 6, b: 9, hb: 8 },
    { a: 15, ha: 8, b: 12, hb: 10 },
    { a: 16, ha: 6, b: 12, hb: 8 },
    { a: 18, ha: 4, b: 12, hb: 6 },
    { a: 20, ha: 6, b: 15, hb: 8 },
    { a: 14, ha: 5, b: 10, hb: 7 },
    { a: 21, ha: 4, b: 14, hb: 6 },
    { a: 24, ha: 5, b: 15, hb: 8 }
  ];
  const c = pick(CASES);
  const area = c.a * c.ha;

  return {
    id: nextTaskId(TOPIC_1, 'MER-S1-1'),
    topicId: TOPIC_1,
    archetype: 'MER-S1-1',
    kind: 'num',
    prompt: `Stranice paralelograma su [[a = ${c.a} cm]] i [[b = ${c.b} cm]]. Ako je visina na stranicu [[a]] jednaka [[hₐ = ${c.ha} cm]], kolika je dužina visine [[h_b]] koja odgovara stranici [[b]]?`,
    hint: 'Površina istog paralelograma može se izračunati na dva načina: [[P = a · hₐ = b · h_b]].',
    answer: {
      numericValue: c.hb,
      display: `${c.hb}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izračunamo površinu paralelograma: [[P = a · hₐ = ${c.a} · ${c.ha} = ${fmtInt(area)} cm²]].`,
      `Pošto je i [[P = b · h_b]], dobijamo [[${c.b} · h_b = ${fmtInt(area)}]].`,
      `Odatle je [[h_b = ${fmtInt(area)} : ${c.b} = ${c.hb} cm]].`
    ],
    visual: {
      type: 'meas-quad',
      mode: 'parallelogram',
      aLabel: `${c.a} cm`,
      bLabel: `${c.b} cm`,
      hLabel: `${c.ha} cm`,
      answerText: `h_b = ${c.hb} cm`
    },
    meta: { variant, a: c.a, b: c.b, ha: c.ha, hb: c.hb, area }
  };
}

/**
 * MER-S1-2 (mc4, meas-quad rhombus / deltoid): Površina romba ili deltoida preko dijagonala P = (d₁ · d₂) / 2,
 * ili romb iz obima O i visine h.
 */
function genMERS1_2() {
  const variant = pick(['rhombusDiag', 'deltoidDiag', 'rhombusPerim']);
  const fmtArea = (v) => `[[${fmtInt(v)} cm²]]`;

  if (variant === 'rhombusPerim') {
    const CASES = [
      { a: 8, h: 6 },
      { a: 10, h: 7 },
      { a: 12, h: 9 },
      { a: 15, h: 8 },
      { a: 9, h: 5 },
      { a: 11, h: 6 },
      { a: 14, h: 10 }
    ];
    const c = pick(CASES);
    const O = 4 * c.a;
    const area = c.a * c.h;

    const candidates = [
      {
        label: fmtArea(O * c.h),
        valueKey: `cm2:${O * c.h}`,
        mistakeNote: `Množio si ceo obim [[${O} cm]] sa visinom! Prvo podeli obim sa [[4]] da dobiješ stranicu [[a = ${c.a} cm]], pa onda [[P = a · h]].`
      },
      {
        label: fmtArea(area / 2 === Math.floor(area / 2) ? area / 2 : area + c.a),
        valueKey: `cm2:${area / 2 === Math.floor(area / 2) ? area / 2 : area + c.a}`,
        mistakeNote: 'Površina romba preko stranice i visine je [[P = a · h]] (bez deljenja sa 2 — sa 2 delimo samo kod dijagonala!).'
      },
      {
        label: fmtArea(2 * area),
        valueKey: `cm2:${2 * area}`,
        mistakeNote: `Stranica romba je [[a = ${O} : 4 = ${c.a} cm]], pa je površina [[P = ${c.a} · ${c.h} = ${fmtInt(area)} cm²]].`
      },
      {
        label: fmtArea(area + c.h),
        valueKey: `cm2:${area + c.h}`,
        mistakeNote: `Proveri proizvod: [[${c.a} · ${c.h} = ${fmtInt(area)} cm²]].`
      },
      {
        label: fmtArea(area + 2 * c.a),
        valueKey: `cm2:${area + 2 * c.a}`,
        mistakeNote: `Proveri proizvod: [[${c.a} · ${c.h} = ${fmtInt(area)} cm²]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtArea(area), valueKey: `cm2:${area}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'MER-S1-2'),
      topicId: TOPIC_1,
      archetype: 'MER-S1-2',
      kind: 'mc4',
      prompt: `Obim romba iznosi [[${O} cm]], a njegova visina je [[h = ${c.h} cm]]. Kolika je površina tog romba?`,
      hint: 'Sve četiri stranice romba su jednake ([[O = 4a]]), a površina je [[P = a · h]].',
      options,
      correctOptionId,
      answer: {
        numericValue: area,
        display: `${fmtInt(area)} cm²`,
        unit: 'cm²'
      },
      steps: [
        `Stranica romba je [[a = O : 4 = ${O} : 4 = ${c.a} cm]].`,
        `Površina romba je [[P = a · h = ${c.a} · ${c.h} = ${fmtInt(area)} cm²]].`
      ],
      visual: {
        type: 'meas-quad',
        mode: 'rhombus-height',
        aLabel: `O = ${O} cm`,
        hLabel: `${c.h} cm`,
        answerText: `P = ${fmtInt(area)} cm²`
      },
      meta: { variant, a: c.a, h: c.h, O, area }
    };
  }

  // rhombusDiag ili deltoidDiag: P = (d1 * d2) / 2
  const PAIRS = [
    [10, 14],
    [12, 16],
    [8, 18],
    [14, 20],
    [9, 12],
    [10, 18],
    [12, 15],
    [16, 22]
  ];
  const [d1, d2] = pick(PAIRS);
  const area = (d1 * d2) / 2;
  const isDeltoid = variant === 'deltoidDiag';
  const figureGen = isDeltoid ? 'deltoida' : 'romba';

  const candidates = [
    {
      label: fmtArea(d1 * d2),
      valueKey: `cm2:${d1 * d2}`,
      mistakeNote: `Zaboravio si da podeliš sa [[2]]! Formula za površinu ${figureGen} preko dijagonala je [[P = (d₁ · d₂) / 2]].`
    },
    {
      label: fmtArea(d1 + d2),
      valueKey: `cm2:${d1 + d2}`,
      mistakeNote: 'Dijagonale se množe pa dele sa [[2]] ([[P = (d₁ · d₂) / 2]]), ne sabiraju se!'
    },
    {
      label: fmtArea(Math.floor(area / 2)),
      valueKey: `cm2:${Math.floor(area / 2)}`,
      mistakeNote: `Sa [[2]] delimo proizvod dijagonala samo jednom: [[(${d1} · ${d2}) / 2 = ${fmtInt(area)} cm²]].`
    },
    {
      label: fmtArea(area + d1),
      valueKey: `cm2:${area + d1}`,
      mistakeNote: `Proveri račun: [[(${d1} · ${d2}) / 2 = ${fmtInt(d1 * d2)} : 2 = ${fmtInt(area)} cm²]].`
    },
    {
      label: fmtArea(area + d2),
      valueKey: `cm2:${area + d2}`,
      mistakeNote: `Proveri račun: [[(${d1} · ${d2}) / 2 = ${fmtInt(d1 * d2)} : 2 = ${fmtInt(area)} cm²]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtArea(area), valueKey: `cm2:${area}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'MER-S1-2'),
    topicId: TOPIC_1,
    archetype: 'MER-S1-2',
    kind: 'mc4',
    prompt: `Dijagonale ${figureGen} imaju dužine [[d₁ = ${d1} cm]] i [[d₂ = ${d2} cm]]. Kolika je površina tog ${figureGen}?`,
    hint: `Dijagonale ${figureGen} su uzajamno normalne, pa je površina jednaka polovini njihovog proizvoda: [[P = (d₁ · d₂) / 2]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: area,
      display: `${fmtInt(area)} cm²`,
      unit: 'cm²'
    },
    steps: [
      `Dijagonale ${figureGen} seku se pod pravim uglom, pa važi [[P = (d₁ · d₂) / 2]].`,
      `Uvrstimo vrednosti: [[P = (${d1} · ${d2}) / 2 = ${fmtInt(d1 * d2)} / 2 = ${fmtInt(area)} cm²]].`
    ],
    visual: {
      type: 'meas-quad',
      mode: isDeltoid ? 'deltoid' : 'rhombus',
      d1Label: `d₁ = ${d1} cm`,
      d2Label: `d₂ = ${d2} cm`,
      answerText: `P = ${fmtInt(area)} cm²`
    },
    meta: { variant, d1, d2, area }
  };
}

/**
 * MER-S1-3 (num, meas-quad trapezoid): Površina trapeza P = ((a + b) / 2) · h, srednja linija m · h,
 * ili obrnuto traženje druge osnovice b iz P, a i h.
 */
function genMERS1_3() {
  const variant = pick(['findArea', 'findBase', 'midlineArea']);

  if (variant === 'midlineArea') {
    const m = pick([9, 11, 12, 14, 15, 16, 18]);
    const h = pick([6, 7, 8, 9, 10]);
    const area = m * h;
    return {
      id: nextTaskId(TOPIC_1, 'MER-S1-3'),
      topicId: TOPIC_1,
      archetype: 'MER-S1-3',
      kind: 'num',
      prompt: `Srednja linija trapeza ima dužinu [[m = ${m} cm]], a njegova visina iznosi [[h = ${h} cm]]. Izračunaj površinu tog trapeza.`,
      hint: 'Pošto je srednja linija [[m = (a + b) / 2]], površina trapeza je jednostavno [[P = m · h]]!',
      answer: {
        numericValue: area,
        display: `${fmtInt(area)}`,
        unit: 'cm²'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        'Srednja linija trapeza jednaka je poluzbiru osnovica: [[m = (a + b) / 2]].',
        `Zato je površina trapeza [[P = m · h = ${m} · ${h} = ${fmtInt(area)} cm²]].`
      ],
      visual: {
        type: 'meas-quad',
        mode: 'trapezoid-midline',
        mLabel: `m = ${m} cm`,
        hLabel: `${h} cm`,
        answerText: `P = ${fmtInt(area)} cm²`
      },
      meta: { variant, m, h, area }
    };
  }

  const CASES = [
    { a: 14, b: 8, h: 6 },
    { a: 16, b: 10, h: 7 },
    { a: 18, b: 8, h: 5 },
    { a: 15, b: 9, h: 8 },
    { a: 20, b: 12, h: 6 },
    { a: 13, b: 7, h: 9 },
    { a: 17, b: 9, h: 6 },
    { a: 22, b: 10, h: 7 }
  ];
  const c = pick(CASES);
  const area = ((c.a + c.b) / 2) * c.h;

  if (variant === 'findArea') {
    return {
      id: nextTaskId(TOPIC_1, 'MER-S1-3'),
      topicId: TOPIC_1,
      archetype: 'MER-S1-3',
      kind: 'num',
      prompt: `Osnovice trapeza su [[a = ${c.a} cm]] i [[b = ${c.b} cm]], a njegova visina iznosi [[h = ${c.h} cm]]. Izračunaj površinu tog trapeza.`,
      hint: 'Koristi formulu [[P = ((a + b) / 2) · h]] — prvo saberi osnovice, podeli sa 2, pa pomnoži visinom.',
      answer: {
        numericValue: area,
        display: `${fmtInt(area)}`,
        unit: 'cm²'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Izračunamo poluzbir osnovica: [[(a + b) / 2 = (${c.a} + ${c.b}) / 2 = ${c.a + c.b} / 2 = ${(c.a + c.b) / 2} cm]].`,
        `Pomnožimo visinom: [[P = ${(c.a + c.b) / 2} · ${c.h} = ${fmtInt(area)} cm²]].`
      ],
      visual: {
        type: 'meas-quad',
        mode: 'trapezoid',
        aLabel: `${c.a} cm`,
        bLabel: `${c.b} cm`,
        hLabel: `${c.h} cm`,
        answerText: `P = ${fmtInt(area)} cm²`
      },
      meta: { variant, a: c.a, b: c.b, h: c.h, area }
    };
  }

  // variant === 'findBase': dati P, a, h -> nađi manju osnovicu b
  return {
    id: nextTaskId(TOPIC_1, 'MER-S1-3'),
    topicId: TOPIC_1,
    archetype: 'MER-S1-3',
    kind: 'num',
    prompt: `Površina trapeza iznosi [[P = ${fmtInt(area)} cm²]], njegova visina je [[h = ${c.h} cm]], a veća osnovica [[a = ${c.a} cm]]. Izračunaj dužinu druge osnovice [[b]].`,
    hint: 'Iz formule [[P = ((a + b) / 2) · h]] prvo nađi zbir osnovica: [[a + b = (2 · P) / h]].',
    answer: {
      numericValue: c.b,
      display: `${c.b}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz [[P = ((a + b) · h) / 2]] sledi [[a + b = (2 · ${fmtInt(area)}) / ${c.h} = ${fmtInt(2 * area)} / ${c.h} = ${c.a + c.b} cm]].`,
      `Oduzmemo poznatu osnovicu: [[b = ${c.a + c.b} − ${c.a} = ${c.b} cm]].`
    ],
    visual: {
      type: 'meas-quad',
      mode: 'trapezoid',
      aLabel: `${c.a} cm`,
      bLabel: 'b = ?',
      hLabel: `${c.h} cm`,
      answerText: `b = ${c.b} cm`
    },
    meta: { variant, a: c.a, b: c.b, h: c.h, area }
  };
}

/**
 * MER-S1-4 (mc4, meas-quad trapezoid-iso): Jednakokraki trapez + Pitagorina teorema za visinu -> površina ili obim.
 */
function genMERS1_4() {
  // proj = (a - b)/2, h, c čine Pitagorinu trojku
  const CASES = [
    { b: 6, proj: 3, h: 4, c: 5 },
    { b: 8, proj: 3, h: 4, c: 5 },
    { b: 10, proj: 3, h: 4, c: 5 },
    { b: 6, proj: 6, h: 8, c: 10 },
    { b: 8, proj: 6, h: 8, c: 10 },
    { b: 7, proj: 5, h: 12, c: 13 },
    { b: 10, proj: 5, h: 12, c: 13 }
  ];
  const item = pick(CASES);
  const a = item.b + 2 * item.proj;
  const mid = (a + item.b) / 2;
  const area = mid * item.h;
  const wrongUseLeg = mid * item.c;
  const wrongForgetDiv2 = (a + item.b) * item.h;
  const wrongPerim = a + item.b + 2 * item.c;
  const fmtArea = (v) => `[[${fmtInt(v)} cm²]]`;

  const candidates = [
    {
      label: fmtArea(wrongUseLeg),
      valueKey: `cm2:${wrongUseLeg}`,
      mistakeNote: `U formulu za površinu trapeza ide VISINA [[h = ${item.h} cm]], a ne krak [[c = ${item.c} cm]]! Visinu dobijaš Pitagorinom teoremom iz [[c² = h² + ((a − b)/2)²]].`
    },
    {
      label: fmtArea(wrongForgetDiv2),
      valueKey: `cm2:${wrongForgetDiv2}`,
      mistakeNote: 'Zaboravio si da podeliš zbir osnovica sa [[2]] u formuli [[P = ((a + b) / 2) · h]]!'
    },
    {
      label: fmtArea(wrongPerim),
      valueKey: `cm2:${wrongPerim}`,
      mistakeNote: `[[${wrongPerim} cm]] je OBIM ovog trapeza, a zadatak traži njegovu POVRŠINU!`
    },
    {
      label: fmtArea(area + mid),
      valueKey: `cm2:${area + mid}`,
      mistakeNote: `Visina je [[h = √(${item.c}² − ${item.proj}²) = ${item.h} cm]], pa je [[P = ${mid} · ${item.h} = ${fmtInt(area)} cm²]].`
    },
    {
      label: fmtArea(Math.max(6, area - mid)),
      valueKey: `cm2:${Math.max(6, area - mid)}`,
      mistakeNote: `Visina je [[h = √(${item.c}² − ${item.proj}²) = ${item.h} cm]], pa je [[P = ${mid} · ${item.h} = ${fmtInt(area)} cm²]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtArea(area), valueKey: `cm2:${area}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'MER-S1-4'),
    topicId: TOPIC_1,
    archetype: 'MER-S1-4',
    kind: 'mc4',
    prompt: `Osnovice jednakokrakog trapeza su [[a = ${a} cm]] i [[b = ${item.b} cm]], a dužina njegovog kraka iznosi [[c = ${item.c} cm]]. Kolika je površina tog trapeza?`,
    hint: `Spusti visinu iz temena kraće osnovice: odsečak na većoj osnovici je [[(a − b) / 2 = ${item.proj} cm]], pa Pitagorinom teoremom nađi visinu [[h]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: area,
      display: `${fmtInt(area)} cm²`,
      unit: 'cm²'
    },
    steps: [
      `Odsečak na većoj osnovici je [[x = (a − b) / 2 = (${a} − ${item.b}) / 2 = ${item.proj} cm]].`,
      `Primenimo Pitagorinu teoremu: [[h² = c² − x² = ${item.c}² − ${item.proj}² = ${item.c * item.c} − ${item.proj * item.proj} = ${item.h * item.h}]] ⇒ [[h = ${item.h} cm]].`,
      `Površina trapeza je [[P = ((${a} + ${item.b}) / 2) · ${item.h} = ${mid} · ${item.h} = ${fmtInt(area)} cm²]].`
    ],
    visual: {
      type: 'meas-quad',
      mode: 'trapezoid-iso',
      aLabel: `${a} cm`,
      bLabel: `${item.b} cm`,
      cLabel: `${item.c} cm`,
      hLabel: 'h = ?',
      answerText: `h = ${item.h} cm, P = ${fmtInt(area)} cm²`
    },
    meta: { a, b: item.b, c: item.c, proj: item.proj, h: item.h, area }
  };
}

/* ============================================================================
 * TEMA 2: Obim i površina kruga, dužina luka, površina isečka i prstena
 * ============================================================================ */

/**
 * MER-S2-1 (mc4, meas-circle circle): Obim i površina kruga izraženi preko π — dat poluprečnik r ili prečnik d!
 */
function genMERS2_1() {
  const askArea = pick([true, false]);
  const givenDiameter = pick([true, false]);
  const r = pick([3, 4, 5, 6, 7, 8, 9, 10]);
  const d = 2 * r;
  const unit = askArea ? 'cm²' : 'cm';

  const correctCoeff = askArea ? r * r : 2 * r;

  const candidates = askArea
    ? [
        {
          label: fmtPi(d * d, unit),
          valueKey: `pi:${d * d}`,
          mistakeNote: givenDiameter
            ? `Dat je PREČNIK [[d = ${d} cm]], pa je poluprečnik duplo manji: [[r = ${r} cm]]! U formulu [[P = r²π]] ide [[r]], a ne [[d]]!`
            : `U formuli [[P = r²π]] kvadrira se poluprečnik [[r = ${r} cm]], a ne prečnik [[${d} cm]]!`
        },
        {
          label: fmtPi(2 * r, unit),
          valueKey: `pi:${2 * r}`,
          mistakeNote: `[[${2 * r}π]] je koeficijent za OBIM ([[O = 2rπ]]), a za površinu se poluprečnik kvadrira: [[P = r²π = ${r * r}π cm²]]!`
        },
        {
          label: fmtPi(2 * r * r, unit),
          valueKey: `pi:${2 * r * r}`,
          mistakeNote: `Površina kruga je [[P = r²π]] (bez množenja sa 2): [[${r}² · π = ${r * r}π cm²]].`
        },
        {
          label: fmtPi(r * r + r, unit),
          valueKey: `pi:${r * r + r}`,
          mistakeNote: `Proveri kvadrat poluprečnika: [[${r}² = ${r * r}]], pa je [[P = ${r * r}π cm²]].`
        },
        {
          label: fmtPi(r * r + 2, unit),
          valueKey: `pi:${r * r + 2}`,
          mistakeNote: `Proveri kvadrat poluprečnika: [[${r}² = ${r * r}]], pa je [[P = ${r * r}π cm²]].`
        }
      ]
    : [
        {
          label: fmtPi(r, unit),
          valueKey: `pi:${r}`,
          mistakeNote: givenDiameter
            ? `Obim kruga je [[O = d · π = ${d}π cm]] (ne deli se prečnik sa 2 za obim!).`
            : `Zaboravio si faktor [[2]] u formuli za obim kruga: [[O = 2rπ = ${2 * r}π cm]]!`
        },
        {
          label: fmtPi(r * r, unit),
          valueKey: `pi:${r * r}`,
          mistakeNote: `[[${r * r}π]] odgovara POVRŠINI kruga ([[r²π]]), dok je obim [[O = 2rπ = ${2 * r}π cm]]!`
        },
        {
          label: fmtPi(4 * r, unit),
          valueKey: `pi:${4 * r}`,
          mistakeNote: givenDiameter
            ? `Pošto je već dat prečnik [[d = ${d} cm]], obim je [[O = d · π = ${d}π cm]] — ne množi se prečnik još jednom sa 2!`
            : `Obim kruga je [[O = 2 · ${r} · π = ${2 * r}π cm]].`
        },
        {
          label: fmtPi(2 * r + 2, unit),
          valueKey: `pi:${2 * r + 2}`,
          mistakeNote: `Obim kruga je [[O = 2 · ${r} · π = ${2 * r}π cm]].`
        },
        {
          label: fmtPi(2 * r + 4, unit),
          valueKey: `pi:${2 * r + 4}`,
          mistakeNote: `Obim kruga je [[O = 2 · ${r} · π = ${2 * r}π cm]].`
        }
      ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtPi(correctCoeff, unit), valueKey: `pi:${correctCoeff}` },
    candidates
  );

  const givenText = givenDiameter ? `prečnika [[d = ${d} cm]]` : `poluprečnika [[r = ${r} cm]]`;
  const whatText = askArea ? 'površina' : 'obim';

  return {
    id: nextTaskId(TOPIC_2, 'MER-S2-1'),
    topicId: TOPIC_2,
    archetype: 'MER-S2-1',
    kind: 'mc4',
    prompt: `Koliki je ${whatText} kruga ${givenText}? (Rezultat ostavi izražen pomoću [[π]].)`.replace(
      'Koliki je površina',
      'Kolika je površina'
    ),
    hint: givenDiameter
      ? `Pažljivo! Dat je PREČNIK [[d = ${d} cm]], pa je poluprečnik [[r = d / 2 = ${r} cm]]. ${askArea ? 'Koristi [[P = r²π]].' : 'Koristi [[O = d · π = 2rπ]].'}`
      : askArea
      ? 'Koristi formulu za površinu kruga: [[P = r²π]].'
      : 'Koristi formulu za obim kruga: [[O = 2rπ]].',
    options,
    correctOptionId,
    answer: {
      numericValue: correctCoeff,
      display: fmtPiPlain(correctCoeff, unit),
      unit
    },
    steps: [
      givenDiameter
        ? `Iz prečnika [[d = ${d} cm]] dobijamo poluprečnik [[r = ${d} : 2 = ${r} cm]].`
        : askArea
          ? `Dat je poluprečnik [[r = ${r} cm]], pa koristimo formulu za površinu kruga [[P = r²π]].`
          : `Dat je poluprečnik [[r = ${r} cm]], pa koristimo formulu za obim kruga [[O = 2rπ]].`,
      askArea
        ? `Površina kruga je [[P = r²π = ${r}² · π = ${r * r}π cm²]].`
        : `Obim kruga je [[O = 2rπ = 2 · ${r} · π = ${2 * r}π cm]].`
    ],
    visual: {
      type: 'meas-circle',
      mode: 'circle',
      showDiameter: givenDiameter,
      dimLabel: givenDiameter ? `d = ${d} cm` : `r = ${r} cm`,
      answerText: `${askArea ? 'P' : 'O'} = ${fmtPiPlain(correctCoeff, unit)}`
    },
    meta: { askArea, givenDiameter, r, d, correctCoeff }
  };
}

/**
 * MER-S2-2 (num, meas-circle circle): Praktičan račun obima/površine kruga sa π ≈ 3,14 (tačna celobrojna aritmetika u stotim delovima!).
 */
function genMERS2_2() {
  const askArea = pick([true, false]);
  const r = askArea ? pick([5, 10, 20]) : pick([5, 10, 15, 20, 25, 50]);
  const givenDiameter = !askArea && pick([true, false]);
  const d = 2 * r;
  // 3,14 = 314 / 100
  const val100 = askArea ? r * r * 314 : 2 * r * 314;
  const displayStr = fmtHundredths(val100);
  const unit = askArea ? 'cm²' : 'cm';

  // Numerička vrednost kao tačan racionalan izraz za checkTaskAnswer (npr. 31,4 -> "314/10" ili broj 31.4 ako nema greške, ali bolje čist string sa decimalom ili racionalni!)
  const numericVal = val100 / 100;

  return {
    id: nextTaskId(TOPIC_2, 'MER-S2-2'),
    topicId: TOPIC_2,
    archetype: 'MER-S2-2',
    kind: 'num',
    prompt: askArea
      ? `Kružni stolnjak ima poluprečnik [[r = ${r} cm]]. Izračunaj njegovu površinu koristeći [[π ≈ 3,14]].`
      : givenDiameter
      ? `Točak bicikla ima prečnik [[d = ${d} cm]]. Koliki put pređe točak za jedan pun okretaj (uzmi [[π ≈ 3,14]])?`
      : `Kružni obruč ima poluprečnik [[r = ${r} cm]]. Izračunaj njegov obim koristeći [[π ≈ 3,14]].`,
    hint: askArea
      ? 'Koristi formulu [[P = r² · 3,14]] — prvo izračunaj [[r²]], pa pomnoži sa [[3,14]].'
      : givenDiameter
      ? 'Jedan pun okretaj točka jednak je njegovom OBIMU: [[O = d · 3,14]].'
      : 'Koristi formulu [[O = 2 · r · 3,14]].',
    answer: {
      numericValue: numericVal,
      display: displayStr,
      unit
    },
    inputPlaceholder: 'Upiši broj...',
    steps: askArea
      ? [
          `Izračunamo kvadrat poluprečnika: [[r² = ${r}² = ${fmtInt(r * r)}]].`,
          `Površina je [[P ≈ ${fmtInt(r * r)} · 3,14 = ${displayStr} cm²]].`
        ]
      : [
          givenDiameter
            ? `Put za jedan pun okretaj jednak je obimu kruga [[O = d · π]].`
            : `Obim kruga je [[O = 2 · r · π = 2 · ${r} · π = ${d} · π]].`,
          `Zamenimo [[π ≈ 3,14]]: [[O ≈ ${d} · 3,14 = ${displayStr} cm]].`
        ],
    visual: {
      type: 'meas-circle',
      mode: 'circle',
      showDiameter: givenDiameter,
      dimLabel: givenDiameter ? `d = ${d} cm` : `r = ${r} cm`,
      answerText: `${askArea ? 'P' : 'O'} ≈ ${displayStr} ${unit}`
    },
    meta: { askArea, givenDiameter, r, d, val100 }
  };
}

/**
 * MER-S2-3 (mc4, meas-circle sector): Dužina kružnog luka l i površina kružnog isečka Pᵢ za lepe uglove α.
 */
function genMERS2_3() {
  const askSectorArea = pick([true, false]);
  // Izabrani (r, alpha) gde su i l_coeff = (2*r*alpha)/360 i p_coeff = (r*r*alpha)/360 celi brojevi!
  const CASES = [
    { r: 6, alpha: 60 },   // l=2π, P=6π
    { r: 6, alpha: 120 },  // l=4π, P=12π
    { r: 6, alpha: 90 },   // l=3π, P=9π
    { r: 6, alpha: 150 },  // l=5π, P=15π
    { r: 9, alpha: 40 },   // l=2π, P=9π
    { r: 9, alpha: 80 },   // l=4π, P=18π
    { r: 12, alpha: 30 },  // l=2π, P=12π
    { r: 12, alpha: 45 },  // l=3π, P=18π
    { r: 12, alpha: 60 },  // l=4π, P=24π
    { r: 12, alpha: 90 },  // l=6π, P=36π
    { r: 12, alpha: 120 }, // l=8π, P=48π
    { r: 8, alpha: 90 },   // l=4π, P=16π
    { r: 8, alpha: 45 },   // l=2π, P=8π
    { r: 10, alpha: 90 }   // l=5π, P=25π
  ];
  const c = pick(CASES);
  const arcCoeff = (2 * c.r * c.alpha) / 360;
  const areaCoeff = (c.r * c.r * c.alpha) / 360;
  const correctCoeff = askSectorArea ? areaCoeff : arcCoeff;
  const unit = askSectorArea ? 'cm²' : 'cm';

  const fullCoeff = askSectorArea ? c.r * c.r : 2 * c.r;
  const otherCoeff = askSectorArea ? arcCoeff : areaCoeff;

  const candidates = [
    {
      label: fmtPi(otherCoeff, unit),
      valueKey: `pi:${otherCoeff}`,
      mistakeNote: askSectorArea
        ? `[[${fmtPiPlain(arcCoeff)}]] je koeficijent za DUŽINU LUKA ([[2rπ · α / 360°]]), a za površinu isečka koristimo [[r²π · α / 360°]]!`
        : `[[${fmtPiPlain(areaCoeff)}]] je koeficijent za POVRŠINU ISEČKA ([[r²π · α / 360°]]), a za dužinu luka koristimo [[2rπ · α / 360°]]!`
    },
    {
      label: fmtPi(fullCoeff, unit),
      valueKey: `pi:${fullCoeff}`,
      mistakeNote: `[[${fmtPiPlain(fullCoeff, unit)}]] je za CEO krug ([[360°]]), a ovde uzimamo samo deo ugla [[${c.alpha}° / 360°]]!`
    },
    {
      label: fmtPi(correctCoeff * 2, unit),
      valueKey: `pi:${correctCoeff * 2}`,
      mistakeNote: `Proveri skraćivanje razlomka [[${c.alpha}° / 360°]] u formuli za ${askSectorArea ? 'isečak' : 'luk'}.`
    },
    {
      label: fmtPi(Math.max(1, correctCoeff - 1), unit),
      valueKey: `pi:${Math.max(1, correctCoeff - 1)}`,
      mistakeNote: `Proveri račun: [[${fullCoeff}π · (${c.alpha}° / 360°) = ${fmtPiPlain(correctCoeff, unit)}]].`
    },
    {
      label: fmtPi(correctCoeff + 2, unit),
      valueKey: `pi:${correctCoeff + 2}`,
      mistakeNote: `Proveri račun: [[${fullCoeff}π · (${c.alpha}° / 360°) = ${fmtPiPlain(correctCoeff, unit)}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtPi(correctCoeff, unit), valueKey: `pi:${correctCoeff}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'MER-S2-3'),
    topicId: TOPIC_2,
    archetype: 'MER-S2-3',
    kind: 'mc4',
    prompt: askSectorArea
      ? `Poluprečnik kruga je [[r = ${c.r} cm]], a centralni ugao kružnog isečka iznosi [[α = ${c.alpha}°]]. Kolika je površina tog kružnog isečka?`
      : `Poluprečnik kruga je [[r = ${c.r} cm]], a centralni ugao koji odgovara kružnom luku iznosi [[α = ${c.alpha}°]]. Kolika je dužina tog kružnog luka?`,
    hint: askSectorArea
      ? 'Površina kružnog isečka je [[Pᵢ = r²π · (α / 360°)]] — prvo skrati razlomak [[α / 360°]].'
      : 'Dužina kružnog luka je [[l = 2rπ · (α / 360°)]] — prvo skrati razlomak [[α / 360°]].',
    options,
    correctOptionId,
    answer: {
      numericValue: correctCoeff,
      display: fmtPiPlain(correctCoeff, unit),
      unit
    },
    steps: askSectorArea
      ? [
          `Primenimo formulu za površinu kružnog isečka: [[Pᵢ = (r²π · α) / 360°]].`,
          `Zamenimo vrednosti: [[Pᵢ = (${c.r}² · π · ${c.alpha}°) / 360° = (${c.r * c.r} · ${c.alpha}) / 360 · π = ${fmtPiPlain(areaCoeff, 'cm²')}]].`
        ]
      : [
          `Primenimo formulu za dužinu kružnog luka: [[l = (2rπ · α) / 360°]].`,
          `Zamenimo vrednosti: [[l = (2 · ${c.r} · π · ${c.alpha}°) / 360° = (${2 * c.r} · ${c.alpha}) / 360 · π = ${fmtPiPlain(arcCoeff, 'cm')}]].`
        ],
    visual: {
      type: 'meas-circle',
      mode: 'sector',
      rLabel: `r = ${c.r} cm`,
      alphaDeg: c.alpha,
      highlightArc: !askSectorArea,
      answerText: `${askSectorArea ? 'Pᵢ' : 'l'} = ${fmtPiPlain(correctCoeff, unit)}`
    },
    meta: { askSectorArea, r: c.r, alpha: c.alpha, arcCoeff, areaCoeff, correctCoeff }
  };
}

/**
 * MER-S2-4 (mc4, meas-circle ring): Površina kružnog prstena P = (R² − r²)π (zamka (R − r)²π!).
 */
function genMERS2_4() {
  const PAIRS = [
    [5, 3],
    [6, 4],
    [7, 5],
    [8, 6],
    [10, 6],
    [10, 8],
    [9, 5],
    [11, 7],
    [12, 8]
  ];
  const [R, r] = pick(PAIRS);
  const diffSq = R * R - r * r;
  const wrongSqOfDiff = (R - r) * (R - r);
  const wrongSumSq = R * R + r * r;
  const wrongLinearDiff = 2 * (R - r);

  const candidates = [
    {
      label: fmtPi(wrongSqOfDiff, 'cm²'),
      valueKey: `pi:${wrongSqOfDiff}`,
      mistakeNote: `Česta greška! Površina prstena je razlika KVADRATA [[(R² − r²)π = (${R * R} − ${r * r})π = ${diffSq}π cm²]], a NE kvadrat razlike [[(R − r)²π]]!`
    },
    {
      label: fmtPi(wrongSumSq, 'cm²'),
      valueKey: `pi:${wrongSumSq}`,
      mistakeNote: 'Od površine većeg kruga ODUZIMAMO površinu manjeg kruga: [[P = R²π − r²π]]!'
    },
    {
      label: fmtPi(wrongLinearDiff, 'cm²'),
      valueKey: `pi:${wrongLinearDiff}`,
      mistakeNote: 'Za površinu prstena kvadriramo poluprečnike: [[P = (R² − r²)π]].'
    },
    {
      label: fmtPi(R * R, 'cm²'),
      valueKey: `pi:${R * R}`,
      mistakeNote: `[[${R * R}π cm²]] je površina celog spoljašnjeg kruga — moraš oduzeti unutrašnji krug [[${r * r}π cm²]]!`
    },
    {
      label: fmtPi(diffSq + 4, 'cm²'),
      valueKey: `pi:${diffSq + 4}`,
      mistakeNote: `Proveri oduzimanje kvadrata: [[${R}² − ${r}² = ${R * R} − ${r * r} = ${diffSq}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtPi(diffSq, 'cm²'), valueKey: `pi:${diffSq}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'MER-S2-4'),
    topicId: TOPIC_2,
    archetype: 'MER-S2-4',
    kind: 'mc4',
    prompt: `Dve koncentrične kružnice imaju poluprečnike [[R = ${R} cm]] i [[r = ${r} cm]]. Kolika je površina kružnog prstena koji one ograničavaju?`,
    hint: 'Površina kružnog prstena jednaka je razlici površina većeg i manjeg kruga: [[P = R²π − r²π = (R² − r²)π]].',
    options,
    correctOptionId,
    answer: {
      numericValue: diffSq,
      display: fmtPiPlain(diffSq, 'cm²'),
      unit: 'cm²'
    },
    steps: [
      `Površina većeg kruga je [[P₁ = ${R}²π = ${R * R}π cm²]], a manjeg [[P₂ = ${r}²π = ${r * r}π cm²]].`,
      `Površina kružnog prstena je [[P = P₁ − P₂ = (${R * R} − ${r * r})π = ${diffSq}π cm²]].`
    ],
    visual: {
      type: 'meas-circle',
      mode: 'ring',
      RLabel: `R = ${R} cm`,
      rLabel: `r = ${r} cm`,
      answerText: `P = ${diffSq}π cm²`
    },
    meta: { R, r, diffSq }
  };
}

/* ============================================================================
 * TEMA 3: Površina i zapremina prave prizme (kocka, kvadar, trostrana, šestostrana) i valjka
 * ============================================================================ */

/**
 * MER-S3-1 (num, meas-solid cube / cuboid): Kocka (iz P u V) i kvadar (površina P ili zapremina akvarijuma u litrima).
 */
function genMERS3_1() {
  const variant = pick(['cubeFromArea', 'cuboidArea', 'aquariumLiters']);

  if (variant === 'cubeFromArea') {
    const a = pick([3, 4, 5, 6, 7, 8, 9]);
    const P = 6 * a * a;
    const V = a * a * a;
    return {
      id: nextTaskId(TOPIC_3, 'MER-S3-1'),
      topicId: TOPIC_3,
      archetype: 'MER-S3-1',
      kind: 'num',
      prompt: `Površina kocke iznosi [[P = ${fmtInt(P)} cm²]]. Izračunaj zapreminu te kocke.`,
      hint: 'Kocka ima 6 podudarnih kvadratnih strana ([[P = 6a²]]). Prvo izračunaj ivicu [[a]], pa onda [[V = a³]].',
      answer: {
        numericValue: V,
        display: `${fmtInt(V)}`,
        unit: 'cm³'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Iz [[6a² = ${fmtInt(P)}]] dobijamo [[a² = ${fmtInt(P)} : 6 = ${a * a}]], pa je ivica [[a = ${a} cm]].`,
        `Zapremina kocke je [[V = a³ = ${a} · ${a} · ${a} = ${fmtInt(V)} cm³]].`
      ],
      visual: {
        type: 'meas-solid',
        mode: 'cube',
        aLabel: `P = ${fmtInt(P)} cm²`,
        answerText: `a = ${a} cm, V = ${fmtInt(V)} cm³`
      },
      meta: { variant, a, P, V }
    };
  }

  if (variant === 'cuboidArea') {
    const CASES = [
      { a: 6, b: 4, c: 3 },
      { a: 8, b: 5, c: 4 },
      { a: 10, b: 6, c: 4 },
      { a: 9, b: 5, c: 3 },
      { a: 7, b: 5, c: 4 },
      { a: 12, b: 5, c: 3 }
    ];
    const d = pick(CASES);
    const P = 2 * (d.a * d.b + d.b * d.c + d.a * d.c);
    return {
      id: nextTaskId(TOPIC_3, 'MER-S3-1'),
      topicId: TOPIC_3,
      archetype: 'MER-S3-1',
      kind: 'num',
      prompt: `Ivice kvadra su [[a = ${d.a} cm]], [[b = ${d.b} cm]] i [[c = ${d.c} cm]]. Izračunaj površinu tog kvadra.`,
      hint: 'Kvadar ima 3 para naspramnih pravougaonika: [[P = 2 · (a · b + b · c + a · c)]].',
      answer: {
        numericValue: P,
        display: `${fmtInt(P)}`,
        unit: 'cm²'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Izračunamo površine tri različite strane: [[a · b = ${d.a * d.b}]], [[b · c = ${d.b * d.c}]], [[a · c = ${d.a * d.c}]].`,
        `Zbir je [[${d.a * d.b} + ${d.b * d.c} + ${d.a * d.c} = ${d.a * d.b + d.b * d.c + d.a * d.c}]].`,
        `Površina kvadra je [[P = 2 · ${d.a * d.b + d.b * d.c + d.a * d.c} = ${fmtInt(P)} cm²]].`
      ],
      visual: {
        type: 'meas-solid',
        mode: 'cuboid',
        aLabel: `${d.a} cm`,
        bLabel: `${d.b} cm`,
        cLabel: `${d.c} cm`,
        answerText: `P = ${fmtInt(P)} cm²`
      },
      meta: { variant, a: d.a, b: d.b, c: d.c, P }
    };
  }

  // variant === 'aquariumLiters': dimenzije u cm deljive sa 10 -> zapremina u litrima (1 dm³ = 1 l = 1 000 cm³)
  const CASES = [
    { a: 50, b: 30, c: 40 }, // 60 l
    { a: 60, b: 30, c: 40 }, // 72 l
    { a: 80, b: 40, c: 30 }, // 96 l
    { a: 50, b: 40, c: 40 }, // 80 l
    { a: 60, b: 40, c: 50 }, // 120 l
    { a: 70, b: 30, c: 40 }  // 84 l
  ];
  const d = pick(CASES);
  const liters = (d.a / 10) * (d.b / 10) * (d.c / 10);

  return {
    id: nextTaskId(TOPIC_3, 'MER-S3-1'),
    topicId: TOPIC_3,
    archetype: 'MER-S3-1',
    kind: 'num',
    prompt: `Akvarijum oblika kvadra ima dužinu [[${d.a} cm]], širinu [[${d.b} cm]] i visinu [[${d.c} cm]]. Koliko litara vode staje u potpuno pun akvarijum?`,
    hint: 'Najlakše je da prvo pretvoriš centimetre u decimetre ([[10 cm = 1 dm]]), jer je [[1 dm³ = 1 l]]!',
    answer: {
      numericValue: liters,
      display: `${fmtInt(liters)}`,
      unit: 'l'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Pretvorimo dimenzije u decimetre: [[${d.a / 10} dm]], [[${d.b / 10} dm]] i [[${d.c / 10} dm]].`,
      `Zapremina je [[V = ${d.a / 10} · ${d.b / 10} · ${d.c / 10} = ${fmtInt(liters)} dm³ = ${fmtInt(liters)} l]].`
    ],
    visual: {
      type: 'meas-solid',
      mode: 'cuboid',
      aLabel: `${d.a} cm`,
      bLabel: `${d.b} cm`,
      cLabel: `${d.c} cm`,
      answerText: `V = ${fmtInt(liters)} l`
    },
    meta: { variant, a: d.a, b: d.b, c: d.c, liters }
  };
}

/**
 * MER-S3-2 (num, meas-solid tri-prism): Prava trostrana prizma sa osnovom pravougli trougao (Pitagorina trojka) -> V ili P.
 */
function genMERS3_2() {
  const TRIPLES = [
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
    [9, 12, 15]
  ];
  const [a, b, c] = pick(TRIPLES);
  const H = pick([5, 6, 8, 10, 12]);
  const B = (a * b) / 2;
  const OB = a + b + c;
  const askArea = pick([true, false]);
  const V = B * H;
  const P = 2 * B + OB * H;

  return {
    id: nextTaskId(TOPIC_3, 'MER-S3-2'),
    topicId: TOPIC_3,
    archetype: 'MER-S3-2',
    kind: 'num',
    prompt: askArea
      ? `Osnova prave trostrane prizme je pravougli trougao sa katetama [[${a} cm]] i [[${b} cm]] (hipotenuza je [[${c} cm]]), a visina prizme iznosi [[H = ${H} cm]]. Izračunaj površinu te prizme.`
      : `Osnova prave trostrane prizme je pravougli trougao sa katetama [[${a} cm]] i [[${b} cm]], a visina prizme iznosi [[H = ${H} cm]]. Izračunaj zapreminu te prizme.`,
    hint: askArea
      ? 'Površina prizme je [[P = 2B + M]], gde je baza [[B = (a · b) / 2]], a omotač [[M = (a + b + c) · H]].'
      : 'Zapremina prizme je [[V = B · H]], gde je baza pravougli trougao površine [[B = (a · b) / 2]].',
    answer: {
      numericValue: askArea ? P : V,
      display: `${fmtInt(askArea ? P : V)}`,
      unit: askArea ? 'cm²' : 'cm³'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: askArea
      ? [
          `Površina osnove (pravouglog trougla) je [[B = (${a} · ${b}) / 2 = ${B} cm²]].`,
          `Obim osnove je [[O = ${a} + ${b} + ${c} = ${OB} cm]], pa je omotač [[M = ${OB} · ${H} = ${fmtInt(OB * H)} cm²]].`,
          `Ukupna površina je [[P = 2 · ${B} + ${fmtInt(OB * H)} = ${fmtInt(P)} cm²]].`
        ]
      : [
          `Površina osnove (pravouglog trougla) je [[B = (${a} · ${b}) / 2 = ${B} cm²]].`,
          `Zapremina prizme je [[V = B · H = ${B} · ${H} = ${fmtInt(V)} cm³]].`
        ],
    visual: {
      type: 'meas-solid',
      mode: 'tri-prism',
      aLabel: `${a} cm`,
      bLabel: `${b} cm`,
      cLabel: askArea ? `${c} cm` : '',
      HLabel: `H = ${H} cm`,
      answerText: askArea ? `P = ${fmtInt(P)} cm²` : `V = ${fmtInt(V)} cm³`
    },
    meta: { askArea, a, b, c, H, B, OB, P, V }
  };
}

/**
 * MER-S3-3 (mc4, meas-solid hex-prism): Pravilna šestostrana prizma — zapremina V = (3a²√3/2)·H ili omotač M = 6aH.
 */
function genMERS3_3() {
  const a = pick([2, 4, 6]);
  const H = pick([5, 6, 8, 10]);
  const askVolume = pick([true, false]);

  if (askVolume) {
    // B = 6 * (a²√3 / 4) = (3a²/2)√3; za paran a je bCoeff = (3 * a * a) / 2 uvek ceo broj!
    const bCoeff = (3 * a * a) / 2;
    const vCoeff = bCoeff * H;
    const wrongOneTri = ((a * a) / 4) * H; // samo 1 jednakostranični trougao umesto 6!
    const wrongNoDiv4 = 6 * a * a * H;
    const wrongDouble = 2 * vCoeff;

    const candidates = [
      {
        label: fmtRoot3(wrongOneTri, 'cm³'),
        valueKey: `r3:${wrongOneTri}`,
        mistakeNote: 'Pravilni šestougao se sastoji od 6 jednakostraničnih trouglova ([[B = 6 · (a²√3 / 4)]]), a ne samo jednog!'
      },
      {
        label: fmtRoot3(bCoeff, 'cm³'),
        valueKey: `r3:${bCoeff}`,
        mistakeNote: `[[${fmtRoot3Plain(bCoeff, 'cm²')}]] je samo površina baze [[B]] — za zapreminu pomnoži visinom [[H = ${H} cm]]!`
      },
      {
        label: fmtRoot3(wrongDouble, 'cm³'),
        valueKey: `r3:${wrongDouble}`,
        mistakeNote: `Proveri bazu pravilnog šestougla: [[B = (3a²√3) / 2 = ${fmtRoot3Plain(bCoeff, 'cm²')}]], pa [[V = B · ${H} = ${fmtRoot3Plain(vCoeff, 'cm³')}]].`
      },
      {
        label: fmtRoot3(wrongNoDiv4, 'cm³'),
        valueKey: `r3:${wrongNoDiv4}`,
        mistakeNote: 'Površina jednakostraničnog trougla je [[a²√3 / 4]], pa je šestougao [[6 · (a²√3 / 4) = (3a²√3) / 2]].'
      },
      {
        label: fmtRoot3(vCoeff + bCoeff, 'cm³'),
        valueKey: `r3:${vCoeff + bCoeff}`,
        mistakeNote: `Proveri množenje: [[${bCoeff} · ${H} = ${vCoeff}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtRoot3(vCoeff, 'cm³'), valueKey: `r3:${vCoeff}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'MER-S3-3'),
      topicId: TOPIC_3,
      archetype: 'MER-S3-3',
      kind: 'mc4',
      prompt: `Osnovna ivica pravilne šestostrane prizme je [[a = ${a} cm]], a njena visina [[H = ${H} cm]]. Kolika je zapremina te prizme?`,
      hint: 'Osnova je pravilni šestougao sastavljen od 6 jednakostraničnih trouglova: [[B = 6 · (a²√3 / 4)]], a [[V = B · H]].',
      options,
      correctOptionId,
      answer: {
        numericValue: vCoeff,
        display: fmtRoot3Plain(vCoeff, 'cm³'),
        unit: 'cm³'
      },
      steps: [
        `Površina osnove (pravilnog šestougla) je [[B = 6 · (${a}²√3 / 4) = (3 · ${a * a} · √3) / 2 = ${fmtRoot3Plain(bCoeff, 'cm²')}]].`,
        `Zapremina prizme je [[V = B · H = ${fmtRoot3Plain(bCoeff)} · ${H} = ${fmtRoot3Plain(vCoeff, 'cm³')}]].`
      ],
      visual: {
        type: 'meas-solid',
        mode: 'hex-prism',
        aLabel: `a = ${a} cm`,
        HLabel: `H = ${H} cm`,
        answerText: `V = ${fmtRoot3Plain(vCoeff, 'cm³')}`
      },
      meta: { askVolume: true, a, H, bCoeff, vCoeff }
    };
  }

  // Omotač pravilne šestostrane prizme M = 6aH (čist ceo broj)
  const M = 6 * a * H;
  const fmtCm2 = (v) => `[[${fmtInt(v)} cm²]]`;
  const candidates = [
    {
      label: fmtCm2(a * H),
      valueKey: `cm2:${a * H}`,
      mistakeNote: `[[${a * H} cm²]] je površina samo JEDNE bočne strane — pravilna šestostrana prizma ima [[6]] bočnih strana!`
    },
    {
      label: fmtCm2(4 * a * H),
      valueKey: `cm2:${4 * a * H}`,
      mistakeNote: 'Šestostrana prizma ima [[6]] bočnih strana ([[M = 6 · a · H]]), a ne 4!'
    },
    {
      label: fmtCm2(3 * a * H),
      valueKey: `cm2:${3 * a * H}`,
      mistakeNote: `Omotač se ne deli sa 2: [[M = 6 · ${a} · ${H} = ${fmtInt(M)} cm²]].`
    },
    {
      label: fmtCm2(M + 6 * a),
      valueKey: `cm2:${M + 6 * a}`,
      mistakeNote: `Proveri proizvod: [[6 · ${a} · ${H} = ${fmtInt(M)} cm²]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtCm2(M), valueKey: `cm2:${M}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'MER-S3-3'),
    topicId: TOPIC_3,
    archetype: 'MER-S3-3',
    kind: 'mc4',
    prompt: `Osnovna ivica pravilne šestostrane prizme je [[a = ${a} cm]], a njena visina [[H = ${H} cm]]. Kolika je površina omotača te prizme?`,
    hint: 'Omotač pravilne šestostrane prizme čini 6 podudarnih pravougaonika dimenzija [[a × H]]: [[M = 6 · a · H]].',
    options,
    correctOptionId,
    answer: {
      numericValue: M,
      display: `${fmtInt(M)} cm²`,
      unit: 'cm²'
    },
    steps: [
      `Obim osnove (pravilnog šestougla) je [[O = 6a = 6 · ${a} = ${6 * a} cm]].`,
      `Površina omotača je [[M = O · H = ${6 * a} · ${H} = ${fmtInt(M)} cm²]].`
    ],
    visual: {
      type: 'meas-solid',
      mode: 'hex-prism',
      aLabel: `a = ${a} cm`,
      HLabel: `H = ${H} cm`,
      answerText: `M = ${fmtInt(M)} cm²`
    },
    meta: { askVolume: false, a, H, M }
  };
}

/**
 * MER-S3-4 (mc4, meas-solid cylinder): Površina i zapremina pravog valjka (izraženo pomoću π).
 */
function genMERS3_4() {
  const askVolume = pick([true, false]);
  const r = pick([3, 4, 5, 6]);
  const H = pick([5, 6, 7, 8, 10]);
  const givenDiameter = pick([true, false]);
  const d = 2 * r;
  const unit = askVolume ? 'cm³' : 'cm²';

  const vCoeff = r * r * H;
  const pCoeff = 2 * r * r + 2 * r * H;
  const correctCoeff = askVolume ? vCoeff : pCoeff;

  const candidates = askVolume
    ? [
        {
          label: fmtPi(2 * r * H, unit),
          valueKey: `pi:${2 * r * H}`,
          mistakeNote: `[[${2 * r * H}π]] je koeficijent za OMOTAČ valjka ([[2rπH]]), a za zapreminu se poluprečnik kvadrira: [[V = r²πH]]!`
        },
        {
          label: fmtPi(d * d * H, unit),
          valueKey: `pi:${d * d * H}`,
          mistakeNote: givenDiameter
            ? `Dat je PREČNIK [[d = ${d} cm]], pa je poluprečnik [[r = ${r} cm]]! U formulu [[V = r²πH]] ide [[r]], ne [[d]]!`
            : `U formulu [[V = r²πH]] ide poluprečnik [[r = ${r} cm]], ne prečnik!`
        },
        {
          label: fmtPi(2 * r * r * H, unit),
          valueKey: `pi:${2 * r * r * H}`,
          mistakeNote: `Zapremina valjka je [[V = B · H = r²πH]] (sa jednom bazom, ne [[2r²πH]]!).`
        },
        {
          label: fmtPi(vCoeff + r * r, unit),
          valueKey: `pi:${vCoeff + r * r}`,
          mistakeNote: `Proveri proizvod: [[${r}² · ${H} = ${r * r} · ${H} = ${vCoeff}]].`
        },
        {
          label: fmtPi(Math.max(1, vCoeff - r * r), unit),
          valueKey: `pi:${Math.max(1, vCoeff - r * r)}`,
          mistakeNote: `Proveri proizvod: [[${r}² · ${H} = ${r * r} · ${H} = ${vCoeff}]].`
        }
      ]
    : [
        {
          label: fmtPi(r * r + 2 * r * H, unit),
          valueKey: `pi:${r * r + 2 * r * H}`,
          mistakeNote: 'Valjak ima DVE kružne osnove (donju i gornju): [[P = 2r²π + 2rπH]], ne samo jednu [[r²π]]!'
        },
        {
          label: fmtPi(2 * r * H, unit),
          valueKey: `pi:${2 * r * H}`,
          mistakeNote: `[[${2 * r * H}π cm²]] je samo OMOTAČ valjka ([[M = 2rπH]]) — dodaj i dve osnove [[2r²π = ${2 * r * r}π cm²]]!`
        },
        {
          label: fmtPi(2 * r * r + r * H, unit),
          valueKey: `pi:${2 * r * r + r * H}`,
          mistakeNote: 'Omotač valjka je [[M = 2rπH]] (obim kruga puta visina), ne [[rπH]]!'
        },
        {
          label: fmtPi(pCoeff + 2 * r, unit),
          valueKey: `pi:${pCoeff + 2 * r}`,
          mistakeNote: `Proveri račun: [[P = 2 · ${r}²π + 2 · ${r} · ${H}π = ${2 * r * r}π + ${2 * r * H}π = ${pCoeff}π cm²]].`
        },
        {
          label: fmtPi(pCoeff + 4 * r, unit),
          valueKey: `pi:${pCoeff + 4 * r}`,
          mistakeNote: `Proveri račun: [[P = ${2 * r * r}π + ${2 * r * H}π = ${pCoeff}π cm²]].`
        }
      ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtPi(correctCoeff, unit), valueKey: `pi:${correctCoeff}` },
    candidates
  );

  const dimPrompt = givenDiameter
    ? `prečnika osnove [[d = ${d} cm]]`
    : `poluprečnika osnove [[r = ${r} cm]]`;

  return {
    id: nextTaskId(TOPIC_3, 'MER-S3-4'),
    topicId: TOPIC_3,
    archetype: 'MER-S3-4',
    kind: 'mc4',
    prompt: `Kolika je ${askVolume ? 'zapremina' : 'površina'} pravog valjka ${dimPrompt} i visine [[H = ${H} cm]]?`,
    hint: askVolume
      ? `${givenDiameter ? `Prvo nađi poluprečnik [[r = d / 2 = ${r} cm]]. ` : ''}Zapremina valjka je [[V = B · H = r²πH]].`
      : `${givenDiameter ? `Prvo nađi poluprečnik [[r = d / 2 = ${r} cm]]. ` : ''}Površina valjka ima dve baze i omotač: [[P = 2r²π + 2rπH]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: correctCoeff,
      display: fmtPiPlain(correctCoeff, unit),
      unit
    },
    steps: askVolume
      ? [
          ...(givenDiameter ? [`Poluprečnik osnove je [[r = ${d} : 2 = ${r} cm]].`] : []),
          `Površina osnove je [[B = r²π = ${r * r}π cm²]].`,
          `Zapremina valjka je [[V = B · H = ${r * r}π · ${H} = ${fmtPiPlain(vCoeff, 'cm³')}]].`
        ]
      : [
          ...(givenDiameter ? [`Poluprečnik osnove je [[r = ${d} : 2 = ${r} cm]].`] : []),
          `Dve osnove imaju površinu [[2B = 2 · ${r}²π = ${2 * r * r}π cm²]], a omotač [[M = 2 · ${r} · ${H} · π = ${2 * r * H}π cm²]].`,
          `Ukupna površina je [[P = ${2 * r * r}π + ${2 * r * H}π = ${fmtPiPlain(pCoeff, 'cm²')}]].`
        ],
    visual: {
      type: 'meas-solid',
      mode: 'cylinder',
      showDiameter: givenDiameter,
      rLabel: givenDiameter ? `d = ${d} cm` : `r = ${r} cm`,
      HLabel: `H = ${H} cm`,
      answerText: `${askVolume ? 'V' : 'P'} = ${fmtPiPlain(correctCoeff, unit)}`
    },
    meta: { askVolume, givenDiameter, r, d, H, correctCoeff }
  };
}

/* ============================================================================
 * TEMA 4: Površina i zapremina pravilne piramide, kupe i lopte
 * ============================================================================ */

/**
 * MER-S4-1 (num, meas-solid pyramid): Pravilna četvorostrana piramida — zapremina V = (a² · H) / 3 i površina P = a² + 2ah.
 */
function genMERS4_1() {
  const askVolume = pick([true, false]);

  if (askVolume) {
    const CASES = [
      { a: 6, H: 8 },   // 96
      { a: 6, H: 10 },  // 120
      { a: 9, H: 7 },   // 189
      { a: 6, H: 5 },   // 60
      { a: 4, H: 9 },   // 48
      { a: 5, H: 9 },   // 75
      { a: 8, H: 6 },   // 128
      { a: 10, H: 9 }   // 300
    ];
    const c = pick(CASES);
    const V = (c.a * c.a * c.H) / 3;
    return {
      id: nextTaskId(TOPIC_4, 'MER-S4-1'),
      topicId: TOPIC_4,
      archetype: 'MER-S4-1',
      kind: 'num',
      prompt: `Osnovna ivica pravilne četvorostrane piramide je [[a = ${c.a} cm]], a njena visina iznosi [[H = ${c.H} cm]]. Izračunaj zapreminu te piramide.`,
      hint: 'Ne zaboravi deljenje sa [[3]] kod piramide: [[V = (B · H) / 3 = (a² · H) / 3]]!',
      answer: {
        numericValue: V,
        display: `${fmtInt(V)}`,
        unit: 'cm³'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Osnova je kvadrat površine [[B = a² = ${c.a}² = ${c.a * c.a} cm²]].`,
        `Zapremina piramide je [[V = (B · H) / 3 = (${c.a * c.a} · ${c.H}) / 3 = ${fmtInt(V)} cm³]].`
      ],
      visual: {
        type: 'meas-solid',
        mode: 'pyramid',
        aLabel: `a = ${c.a} cm`,
        HLabel: `H = ${c.H} cm`,
        showApothem: false,
        answerText: `V = ${fmtInt(V)} cm³`
      },
      meta: { askVolume: true, a: c.a, H: c.H, V }
    };
  }

  // Površina pravilne četvorostrane piramide P = a² + 4 · (a · h / 2) = a² + 2ah
  const CASES = [
    { a: 6, h: 5 },
    { a: 8, h: 5 },
    { a: 10, h: 13 },
    { a: 6, h: 7 },
    { a: 12, h: 10 },
    { a: 8, h: 9 }
  ];
  const c = pick(CASES);
  const B = c.a * c.a;
  const M = 2 * c.a * c.h;
  const P = B + M;

  return {
    id: nextTaskId(TOPIC_4, 'MER-S4-1'),
    topicId: TOPIC_4,
    archetype: 'MER-S4-1',
    kind: 'num',
    prompt: `Osnovna ivica pravilne četvorostrane piramide je [[a = ${c.a} cm]], a visina bočne strane (apotema) iznosi [[h = ${c.h} cm]]. Izračunaj površinu te piramide.`,
    hint: 'Površina piramide je zbir kvadratne baze [[B = a²]] i 4 bočna trougla: [[M = 4 · ((a · h) / 2) = 2 · a · h]].',
    answer: {
      numericValue: P,
      display: `${fmtInt(P)}`,
      unit: 'cm²'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Površina osnove (kvadrata) je [[B = ${c.a}² = ${B} cm²]].`,
      `Površina omotača (4 podudarna trougla) je [[M = 2 · a · h = 2 · ${c.a} · ${c.h} = ${M} cm²]].`,
      `Ukupna površina je [[P = B + M = ${B} + ${M} = ${fmtInt(P)} cm²]].`
    ],
    visual: {
      type: 'meas-solid',
      mode: 'pyramid',
      aLabel: `a = ${c.a} cm`,
      HLabel: `h = ${c.h} cm`,
      showApothem: true,
      answerText: `P = ${fmtInt(P)} cm²`
    },
    meta: { askVolume: false, a: c.a, h: c.h, B, M, P }
  };
}

/**
 * MER-S4-2 (mc4, meas-solid cone): Prava kružna kupa — zapremina V = (r²πH)/3 i površina P = r²π + rsπ (iz r, H Pitagorom ili r, s).
 */
function genMERS4_2() {
  const askVolume = pick([true, false]);
  // Pitagorine trojke (r, H, s) gde je bar r ili H deljivo sa 3 za čist ceo broj u V!
  const CASES = [
    { r: 3, H: 4, s: 5 },
    { r: 6, H: 8, s: 10 },
    { r: 5, H: 12, s: 13 },
    { r: 9, H: 12, s: 15 },
    { r: 4, H: 3, s: 5 },
    { r: 8, H: 6, s: 10 },
    { r: 8, H: 15, s: 17 }
  ];
  const c = pick(CASES);
  const unit = askVolume ? 'cm³' : 'cm²';

  if (askVolume) {
    const vCoeff = (c.r * c.r * c.H) / 3;
    const wrongNoDiv3 = c.r * c.r * c.H;
    const wrongUseS = Math.round((c.r * c.r * c.s) / 3) || vCoeff + c.r;
    const wrongHalf = Math.floor(wrongNoDiv3 / 2);

    const candidates = [
      {
        label: fmtPi(wrongNoDiv3, unit),
        valueKey: `pi:${wrongNoDiv3}`,
        mistakeNote: 'Zaboravio si deljenje sa [[3]]! Zapremina kupe je TREĆINA zapremine valjka: [[V = (r²πH) / 3]]!'
      },
      {
        label: fmtPi(c.r * c.H, unit),
        valueKey: `pi:${c.r * c.H}`,
        mistakeNote: `U formuli [[V = (r²πH) / 3]] poluprečnik [[r = ${c.r} cm]] mora da se kvadrira!`
      },
      {
        label: fmtPi(wrongHalf, unit),
        valueKey: `pi:${wrongHalf}`,
        mistakeNote: 'Zapremina kupe se deli sa [[3]], a ne sa [[2]]!'
      },
      {
        label: fmtPi(wrongUseS, unit),
        valueKey: `pi:${wrongUseS}`,
        mistakeNote: `Proveri račun: [[V = (${c.r}² · ${c.H} · π) / 3 = ${fmtPiPlain(vCoeff, 'cm³')}]].`
      },
      {
        label: fmtPi(vCoeff + c.r, unit),
        valueKey: `pi:${vCoeff + c.r}`,
        mistakeNote: `Proveri račun: [[V = (${c.r}² · ${c.H} · π) / 3 = ${fmtPiPlain(vCoeff, 'cm³')}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtPi(vCoeff, unit), valueKey: `pi:${vCoeff}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_4, 'MER-S4-2'),
      topicId: TOPIC_4,
      archetype: 'MER-S4-2',
      kind: 'mc4',
      prompt: `Poluprečnik osnove prave kupe je [[r = ${c.r} cm]], a njena visina [[H = ${c.H} cm]]. Kolika je zapremina te kupe?`,
      hint: 'Zapremina kupe je trećina proizvoda površine osnove i visine: [[V = (r²π · H) / 3]].',
      options,
      correctOptionId,
      answer: {
        numericValue: vCoeff,
        display: fmtPiPlain(vCoeff, unit),
        unit
      },
      steps: [
        `Površina osnove je [[B = r²π = ${c.r}²π = ${c.r * c.r}π cm²]].`,
        `Zapremina kupe je [[V = (B · H) / 3 = (${c.r * c.r} · ${c.H} · π) / 3 = ${fmtPiPlain(vCoeff, 'cm³')}]].`
      ],
      visual: {
        type: 'meas-solid',
        mode: 'cone',
        rLabel: `r = ${c.r} cm`,
        HLabel: `H = ${c.H} cm`,
        sLabel: '',
        answerText: `V = ${fmtPiPlain(vCoeff, 'cm³')}`
      },
      meta: { askVolume: true, r: c.r, H: c.H, s: c.s, vCoeff }
    };
  }

  // Površina kupe: dati r i H -> Pitagorom s -> P = r²π + rsπ (ili direktno dati r i s)
  const usePythagoras = pick([true, false]);
  const pCoeff = c.r * c.r + c.r * c.s;
  const wrongOnlyLateral = c.r * c.s;
  const wrongUseH = c.r * c.r + c.r * c.H;
  const wrongTwoBases = 2 * c.r * c.r + c.r * c.s;

  const candidates = [
    {
      label: fmtPi(wrongOnlyLateral, unit),
      valueKey: `pi:${wrongOnlyLateral}`,
      mistakeNote: `[[${wrongOnlyLateral}π cm²]] je samo OMOTAČ kupe ([[M = rπs]]) — dodaj i kružnu osnovu [[B = r²π = ${c.r * c.r}π cm²]]!`
    },
    {
      label: fmtPi(wrongUseH, unit),
      valueKey: `pi:${wrongUseH}`,
      mistakeNote: `U formulu za omotač kupe ide IZVOĐNICA [[s = ${c.s} cm]] ([[M = rπs]]), a ne visina [[H = ${c.H} cm]]!`
    },
    {
      label: fmtPi(wrongTwoBases, unit),
      valueKey: `pi:${wrongTwoBases}`,
      mistakeNote: 'Kupa ima samo JEDNU kružnu osnovu (za razliku od valjka), pa je [[P = r²π + rπs]]!'
    },
    {
      label: fmtPi(pCoeff + c.r, unit),
      valueKey: `pi:${pCoeff + c.r}`,
      mistakeNote: `Proveri zbir: [[${c.r * c.r}π + ${c.r * c.s}π = ${pCoeff}π cm²]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtPi(pCoeff, unit), valueKey: `pi:${pCoeff}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'MER-S4-2'),
    topicId: TOPIC_4,
    archetype: 'MER-S4-2',
    kind: 'mc4',
    prompt: usePythagoras
      ? `Poluprečnik osnove prave kupe je [[r = ${c.r} cm]], a njena visina [[H = ${c.H} cm]]. Kolika je površina te kupe?`
      : `Poluprečnik osnove prave kupe je [[r = ${c.r} cm]], a njena izvodnica [[s = ${c.s} cm]]. Kolika je površina te kupe?`,
    hint: usePythagoras
      ? 'Prvo Pitagorinom teoremom nađi izvodnicu [[s = √(r² + H²)]], a zatim izračunaj [[P = r²π + rπs]].'
      : 'Površina kupe je zbir osnove i omotača: [[P = r²π + rπs]].',
    options,
    correctOptionId,
    answer: {
      numericValue: pCoeff,
      display: fmtPiPlain(pCoeff, unit),
      unit
    },
    steps: [
      ...(usePythagoras
        ? [`Izvodnica kupe je [[s = √(r² + H²) = √(${c.r}² + ${c.H}²) = √${c.s * c.s} = ${c.s} cm]].`]
        : []),
      `Osnova je [[B = ${c.r}²π = ${c.r * c.r}π cm²]], a omotač [[M = ${c.r} · ${c.s} · π = ${c.r * c.s}π cm²]].`,
      `Ukupna površina kupe je [[P = ${c.r * c.r}π + ${c.r * c.s}π = ${fmtPiPlain(pCoeff, 'cm²')}]].`
    ],
    visual: {
      type: 'meas-solid',
      mode: 'cone',
      rLabel: `r = ${c.r} cm`,
      HLabel: usePythagoras ? `H = ${c.H} cm` : '',
      sLabel: usePythagoras ? 's = ?' : `s = ${c.s} cm`,
      answerText: `P = ${fmtPiPlain(pCoeff, 'cm²')}`
    },
    meta: { askVolume: false, usePythagoras, r: c.r, H: c.H, s: c.s, pCoeff }
  };
}

/**
 * MER-S4-3 (mc4, meas-solid sphere): Površina lopte P = 4r²π i zapremina lopte V = (4/3)r³π.
 */
function genMERS4_3() {
  const askVolume = pick([true, false]);
  const r = askVolume ? pick([3, 6, 9]) : pick([2, 3, 4, 5, 6, 7, 8]);
  const givenDiameter = pick([true, false]);
  const d = 2 * r;
  const unit = askVolume ? 'cm³' : 'cm²';

  const correctCoeff = askVolume ? (4 * r * r * r) / 3 : 4 * r * r;

  const candidates = askVolume
    ? [
        {
          label: fmtPi(4 * r * r * r, unit),
          valueKey: `pi:${4 * r * r * r}`,
          mistakeNote: 'Ne zaboravi deljenje sa [[3]] u formuli za zapreminu lopte: [[V = (4/3) · r³π]]!'
        },
        {
          label: fmtPi(4 * r * r, unit),
          valueKey: `pi:${4 * r * r}`,
          mistakeNote: `[[${4 * r * r}π]] je koeficijent za POVRŠINU lopte ([[4r²π]]), dok je zapremina [[V = (4/3)r³π]]!`
        },
        {
          label: fmtPi((4 * d * d * d) / 3, unit),
          valueKey: `pi:${(4 * d * d * d) / 3}`,
          mistakeNote: givenDiameter
            ? `Dat je PREČNIK [[d = ${d} cm]], pa je poluprečnik [[r = ${r} cm]]!`
            : `U formulu [[V = (4/3)r³π]] ide poluprečnik [[r = ${r} cm]], ne prečnik!`
        },
        {
          label: fmtPi((2 * r * r * r) / 3, unit),
          valueKey: `pi:${(2 * r * r * r) / 3}`,
          mistakeNote: 'To je zapremina POLULOPTE — cela lopta ima formulu [[V = (4/3)r³π]]!'
        }
      ]
    : [
        {
          label: fmtPi(r * r, unit),
          valueKey: `pi:${r * r}`,
          mistakeNote: `[[${r * r}π cm²]] je površina velikog KRUGA, a površina LOPTE je 4 puta veća: [[P = 4r²π]]!`
        },
        {
          label: fmtPi(2 * r * r, unit),
          valueKey: `pi:${2 * r * r}`,
          mistakeNote: 'Površina lopte je [[P = 4r²π]] (četiri površine velikog kruga), ne [[2r²π]]!'
        },
        {
          label: fmtPi(4 * d * d, unit),
          valueKey: `pi:${4 * d * d}`,
          mistakeNote: givenDiameter
            ? `Dat je PREČNIK [[d = ${d} cm]], pa je poluprečnik duplo manji: [[r = ${r} cm]]!`
            : `U formulu [[P = 4r²π]] ide poluprečnik [[r = ${r} cm]], ne prečnik!`
        },
        {
          label: fmtPi(4 * r, unit),
          valueKey: `pi:${4 * r}`,
          mistakeNote: `U formuli [[P = 4r²π]] poluprečnik mora da se kvadrira: [[4 · ${r}²π = ${4 * r * r}π cm²]]!`
        }
      ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtPi(correctCoeff, unit), valueKey: `pi:${correctCoeff}` },
    candidates
  );

  const dimPrompt = givenDiameter ? `prečnika [[d = ${d} cm]]` : `poluprečnika [[r = ${r} cm]]`;

  return {
    id: nextTaskId(TOPIC_4, 'MER-S4-3'),
    topicId: TOPIC_4,
    archetype: 'MER-S4-3',
    kind: 'mc4',
    prompt: `Kolika je ${askVolume ? 'zapremina' : 'površina'} lopte ${dimPrompt}?`,
    hint: askVolume
      ? `${givenDiameter ? `Poluprečnik je [[r = d / 2 = ${r} cm]]. ` : ''}Koristi formulu [[V = (4/3) · r³π]].`
      : `${givenDiameter ? `Poluprečnik je [[r = d / 2 = ${r} cm]]. ` : ''}Koristi formulu [[P = 4r²π]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: correctCoeff,
      display: fmtPiPlain(correctCoeff, unit),
      unit
    },
    steps: askVolume
      ? [
          givenDiameter
            ? `Iz prečnika dobijamo poluprečnik lopte: [[r = ${d} : 2 = ${r} cm]].`
            : `Za loptu poluprečnika [[r = ${r} cm]] koristimo formulu za zapreminu [[V = (4r³π) / 3]].`,
          `Primenimo formulu: [[V = (4 · ${r}³ · π) / 3 = (4 · ${r * r * r} · π) / 3 = ${fmtPiPlain(correctCoeff, 'cm³')}]].`
        ]
      : [
          givenDiameter
            ? `Iz prečnika dobijamo poluprečnik lopte: [[r = ${d} : 2 = ${r} cm]].`
            : `Za loptu poluprečnika [[r = ${r} cm]] koristimo formulu za površinu [[P = 4r²π]].`,
          `Primenimo formulu: [[P = 4 · ${r}² · π = 4 · ${r * r} · π = ${fmtPiPlain(correctCoeff, 'cm²')}]].`
        ],
    visual: {
      type: 'meas-solid',
      mode: 'sphere',
      showDiameter: givenDiameter,
      rLabel: givenDiameter ? `d = ${d} cm` : `r = ${r} cm`,
      answerText: `${askVolume ? 'V' : 'P'} = ${fmtPiPlain(correctCoeff, unit)}`
    },
    meta: { askVolume, givenDiameter, r, d, correctCoeff }
  };
}

/* ============================================================================
 * TEMA 5: Obim i površina složenih ravanskih figura rastavljanjem ili dopunjavanjem
 * ============================================================================ */

/**
 * MER-S5-1 (num, meas-composite l-shape): L-figura (dopunjavanje do pravougaonika ili rastavljanje) -> P ili O.
 */
function genMERS5_1() {
  const CASES = [
    { W: 12, H: 10, cutW: 5, cutH: 4 },
    { W: 14, H: 9, cutW: 6, cutH: 4 },
    { W: 15, H: 10, cutW: 6, cutH: 5 },
    { W: 11, H: 8, cutW: 4, cutH: 3 },
    { W: 16, H: 11, cutW: 7, cutH: 5 },
    { W: 13, H: 9, cutW: 5, cutH: 3 },
    { W: 18, H: 12, cutW: 8, cutH: 5 }
  ];
  const c = pick(CASES);
  const askPerimeter = pick([true, false]);
  const area = c.W * c.H - c.cutW * c.cutH;
  const perim = 2 * (c.W + c.H);
  const topW = c.W - c.cutW;
  const rightH = c.H - c.cutH;

  return {
    id: nextTaskId(TOPIC_5, 'MER-S5-1'),
    topicId: TOPIC_5,
    archetype: 'MER-S5-1',
    kind: 'num',
    prompt: askPerimeter
      ? `Izračunaj OBIM figure prikazane na slici (svi uglovi su pravi, a dimenzije su date u centimetrima).`
      : `Izračunaj POVRŠINU osenčene figure prikazane na slici (svi uglovi su pravi, a dimenzije su date u centimetrima).`,
    hint: askPerimeter
      ? 'Odredi dužine dve neobeležene stranice oduzimanjem, ili primeti da guranjem uvučenih ivica ka spolja dobijaš obim celog pravougaonika!'
      : 'Dopuni figuru do celog pravougaonika, pa oduzmi površinu isečenog ugaonog pravougaonika!',
    answer: {
      numericValue: askPerimeter ? perim : area,
      display: `${fmtInt(askPerimeter ? perim : area)}`,
      unit: askPerimeter ? 'cm' : 'cm²'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: askPerimeter
      ? [
          `Neobeležene uvučene ivice imaju dužine [[${c.W} − ${topW} = ${c.cutW} cm]] i [[${c.H} − ${rightH} = ${c.cutH} cm]].`,
          `Sabiranjem svih 6 stranica dobijamo [[O = ${c.W} + ${c.H} + ${topW} + ${c.cutH} + ${c.cutW} + ${rightH} = ${perim} cm]] (isto kao [[2 · (${c.W} + ${c.H})]]).`
        ]
      : [
          `Ceo opisan pravougaonik ima površinu [[P₁ = ${c.W} · ${c.H} = ${fmtInt(c.W * c.H)} cm²]].`,
          `Isečeni ugao ima dimenzije [[(${c.W} − ${topW}) × (${c.H} − ${rightH}) = ${c.cutW} × ${c.cutH}]], tj. površinu [[P₂ = ${c.cutW * c.cutH} cm²]].`,
          `Površina osenčene figure je [[P = ${fmtInt(c.W * c.H)} − ${c.cutW * c.cutH} = ${fmtInt(area)} cm²]].`
        ],
    visual: {
      type: 'meas-composite',
      mode: 'l-shape',
      W: c.W,
      H: c.H,
      topW,
      rightH,
      cutW: c.cutW,
      cutH: c.cutH,
      answerText: askPerimeter ? `O = ${perim} cm` : `P = ${fmtInt(area)} cm²`
    },
    meta: { askPerimeter, W: c.W, H: c.H, cutW: c.cutW, cutH: c.cutH, topW, rightH, area, perim }
  };
}

/**
 * MER-S5-2 (num, meas-composite frame): Površina staze / rama oko pravougaonog parka (zamka a + d umesto a + 2d!).
 */
function genMERS5_2() {
  const CASES = [
    { a: 10, b: 6, d: 2 },
    { a: 12, b: 8, d: 2 },
    { a: 14, b: 10, d: 1 },
    { a: 15, b: 9, d: 2 },
    { a: 16, b: 10, d: 3 },
    { a: 20, b: 12, d: 2 },
    { a: 18, b: 10, d: 1 },
    { a: 11, b: 7, d: 2 }
  ];
  const c = pick(CASES);
  const A = c.a + 2 * c.d;
  const B = c.b + 2 * c.d;
  const innerArea = c.a * c.b;
  const outerArea = A * B;
  const frameArea = outerArea - innerArea;

  return {
    id: nextTaskId(TOPIC_5, 'MER-S5-2'),
    topicId: TOPIC_5,
    archetype: 'MER-S5-2',
    kind: 'num',
    prompt: `Oko pravougaonog travnjaka dimenzija [[${c.a} m × ${c.b} m]] napravljena je sa svih strana popločana staza ravnomerne širine [[${c.d} m]]. Kolika je površina te staze?`,
    hint: `Pažljivo! Staza je sa OBE strane i po dužini i po širini, pa su spoljašnje dimenzije [[(${c.a} + 2 · ${c.d}) m]] i [[(${c.b} + 2 · ${c.d}) m]]!`,
    answer: {
      numericValue: frameArea,
      display: `${fmtInt(frameArea)}`,
      unit: 'm²'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Spoljašnje dimenzije (travnjak + staza sa obe strane) su [[${c.a} + 2 · ${c.d} = ${A} m]] i [[${c.b} + 2 · ${c.d} = ${B} m]].`,
      `Ukupna površina je [[${A} · ${B} = ${fmtInt(outerArea)} m²]], a površina travnjaka [[${c.a} · ${c.b} = ${fmtInt(innerArea)} m²]].`,
      `Površina staze je [[P = ${fmtInt(outerArea)} − ${fmtInt(innerArea)} = ${fmtInt(frameArea)} m²]].`
    ],
    visual: {
      type: 'meas-composite',
      mode: 'frame',
      innerWLabel: `${c.a} m`,
      innerHLabel: `${c.b} m`,
      borderLabel: `${c.d} m`,
      outerWLabel: `${A} m`,
      outerHLabel: `${B} m`,
      answerText: `P = ${fmtInt(frameArea)} m²`
    },
    meta: { a: c.a, b: c.b, d: c.d, A, B, innerArea, outerArea, frameArea }
  };
}

/**
 * MER-S5-3 (mc4, meas-composite square-minus-circle / stadium): Složena figura sa kvadratom/pravougaonikom i krugom/polukrugovima (izraženo preko π).
 */
function genMERS5_3() {
  const variant = pick(['squareMinusCircle', 'stadiumArea', 'stadiumPerimeter']);

  if (variant === 'squareMinusCircle') {
    const r = pick([3, 4, 5, 6, 7]);
    const a = 2 * r;
    const sq = a * a;
    const circ = r * r;
    const fmtExpr = (s, c, sign = '−') => `[[(${s} ${sign} ${c}π) cm²]]`;
    const fmtExprPlain = (s, c, sign = '−') => `(${s} ${sign} ${c}π) cm²`;

    const candidates = [
      {
        label: fmtExpr(sq, a * a),
        valueKey: `sq:${sq}-${a * a}`,
        mistakeNote: `Poluprečnik upisanog kruga je POLOVINA stranice kvadrata ([[r = ${a} / 2 = ${r} cm]]), pa je površina kruga [[${r}²π = ${circ}π cm²]], a ne [[${a * a}π cm²]]!`
      },
      {
        label: fmtExpr(sq, 2 * r),
        valueKey: `sq:${sq}-${2 * r}`,
        mistakeNote: `Oduzima se POVRŠINA kruga ([[r²π = ${circ}π]]), a ne njegov obim ([[2rπ = ${2 * r}π]])!`
      },
      {
        label: fmtExpr(sq, circ, '+'),
        valueKey: `sq:${sq}+${circ}`,
        mistakeNote: 'Krug je IZNUTRA (beo), pa njegovu površinu ODUZIMAMO od površine kvadrata!'
      },
      {
        label: fmtExpr(4 * a, circ),
        valueKey: `sq:${4 * a}-${circ}`,
        mistakeNote: `Površina kvadrata je [[a² = ${a}² = ${sq} cm²]], a ne obim [[4a = ${4 * a} cm]]!`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtExpr(sq, circ), valueKey: `sq:${sq}-${circ}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_5, 'MER-S5-3'),
      topicId: TOPIC_5,
      archetype: 'MER-S5-3',
      kind: 'mc4',
      prompt: `U kvadrat stranice [[a = ${a} cm]] upisan je krug kao na slici. Kolika je površina osenčenog dela (četiri ugla van kruga)?`,
      hint: `Prečnik upisanog kruga jednak je stranici kvadrata ([[r = a / 2 = ${r} cm]]). Oduzmi površinu kruga od površine kvadrata!`,
      options,
      correctOptionId,
      answer: {
        numericValue: sq - circ,
        display: fmtExprPlain(sq, circ),
        unit: 'cm²'
      },
      steps: [
        `Površina kvadrata je [[P₁ = a² = ${a}² = ${sq} cm²]].`,
        `Upisani krug ima poluprečnik [[r = ${a} : 2 = ${r} cm]], pa je njegova površina [[P₂ = ${r}²π = ${circ}π cm²]].`,
        `Osenčena površina je [[P = P₁ − P₂ = (${sq} − ${circ}π) cm²]].`
      ],
      visual: {
        type: 'meas-composite',
        mode: 'square-minus-circle',
        aLabel: `a = ${a} cm`,
        answerText: `P = (${sq} − ${circ}π) cm²`
      },
      meta: { variant, a, r, sq, circ }
    };
  }

  // Stadium: pravougaonik a × 2r + dva polukruga sa bočnih strana (zajedno 1 ceo krug poluprečnika r)
  const CASES = [
    { a: 10, r: 3 },
    { a: 12, r: 4 },
    { a: 15, r: 5 },
    { a: 14, r: 3 },
    { a: 16, r: 4 },
    { a: 20, r: 5 }
  ];
  const c = pick(CASES);
  const h = 2 * c.r;

  if (variant === 'stadiumArea') {
    const rectA = c.a * h;
    const circA = c.r * c.r;
    const fmtExpr = (s, k) => `[[(${s} + ${k}π) cm²]]`;
    const fmtExprPlain = (s, k) => `(${s} + ${k}π) cm²`;

    const candidates = [
      {
        label: fmtExpr(rectA, 2 * circA),
        valueKey: `stA:${rectA}+${2 * circA}`,
        mistakeNote: 'Dva POLUKRUGA zajedno čine JEDAN ceo krug površine [[r²π]], a ne dva cela kruga!'
      },
      {
        label: fmtExpr(rectA, h * h),
        valueKey: `stA:${rectA}+${h * h}`,
        mistakeNote: `Visina [[${h} cm]] je PREČNIK polukruga, pa je poluprečnik [[r = ${c.r} cm]], a površina kruga [[${c.r}²π = ${circA}π cm²]]!`
      },
      {
        label: fmtExpr(rectA, 2 * c.r),
        valueKey: `stA:${rectA}+${2 * c.r}`,
        mistakeNote: `Za površinu dva polukruga (= ceo krug) koristimo [[r²π = ${circA}π]], a ne obim [[2rπ]]!`
      },
      {
        label: fmtExpr(c.a * c.r, circA),
        valueKey: `stA:${c.a * c.r}+${circA}`,
        mistakeNote: `Pravougaonik ima dimenzije [[${c.a} cm × ${h} cm]], pa mu je površina [[${rectA} cm²]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtExpr(rectA, circA), valueKey: `stA:${rectA}+${circA}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_5, 'MER-S5-3'),
      topicId: TOPIC_5,
      archetype: 'MER-S5-3',
      kind: 'mc4',
      prompt: `Figura na slici (oblik atletske staze) sastoji se od pravougaonika dimenzija [[${c.a} cm × ${h} cm]] i dva polukruga na njegovim kraćim stranicama. Kolika je ukupna površina te figure?`,
      hint: `Dva podudarna polukruga prečnika [[${h} cm]] zajedno čine jedan ceo krug poluprečnika [[r = ${c.r} cm]]!`,
      options,
      correctOptionId,
      answer: {
        numericValue: rectA + circA,
        display: fmtExprPlain(rectA, circA),
        unit: 'cm²'
      },
      steps: [
        `Površina pravougaonika je [[P₁ = ${c.a} · ${h} = ${rectA} cm²]].`,
        `Dva polukruga prečnika [[${h} cm]] čine ceo krug poluprečnika [[r = ${c.r} cm]], površine [[P₂ = ${c.r}²π = ${circA}π cm²]].`,
        `Ukupna površina je [[P = (${rectA} + ${circA}π) cm²]].`
      ],
      visual: {
        type: 'meas-composite',
        mode: 'stadium',
        aLabel: `${c.a} cm`,
        hLabel: `${h} cm`,
        answerText: `P = (${rectA} + ${circA}π) cm²`
      },
      meta: { variant, a: c.a, r: c.r, h, rectA, circA }
    };
  }

  // variant === 'stadiumPerimeter': obim = 2a + 2rπ (dve ravne ivice + dva polukružna luka = 1 ceo krug!)
  const straight = 2 * c.a;
  const arc = 2 * c.r;
  const fmtExpr = (s, k) => `[[(${s} + ${k}π) cm]]`;
  const fmtExprPlain = (s, k) => `(${s} + ${k}π) cm`;

  const candidates = [
    {
      label: fmtExpr(2 * (c.a + h), arc),
      valueKey: `stP:${2 * (c.a + h)}+${arc}`,
      mistakeNote: `Unutrašnje isprekidane stranice dužine [[${h} cm]] NE pripadaju spoljašnjem obimu figure — u obim ulaze samo dve ravne stranice [[2 · ${c.a} = ${straight} cm]] i dva polukružna luka!`
    },
    {
      label: fmtExpr(straight, 2 * arc),
      valueKey: `stP:${straight}+${2 * arc}`,
      mistakeNote: 'Dva polukružna luka zajedno čine obim JEDNOG kruga ([[2rπ = dπ]]), a ne dva kruga!'
    },
    {
      label: fmtExpr(straight, c.r * c.r),
      valueKey: `stP:${straight}+${c.r * c.r}`,
      mistakeNote: `Za obim kruga koristimo [[2rπ = ${arc}π]], a ne [[r²π]]!`
    },
    {
      label: fmtExpr(c.a, arc),
      valueKey: `stP:${c.a}+${arc}`,
      mistakeNote: `Figura ima DVE ravne stranice dužine [[${c.a} cm]] (gornju i donju): [[2 · ${c.a} = ${straight} cm]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtExpr(straight, arc), valueKey: `stP:${straight}+${arc}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'MER-S5-3'),
    topicId: TOPIC_5,
    archetype: 'MER-S5-3',
    kind: 'mc4',
    prompt: `Figura na slici sastoji se od pravougaonika dimenzija [[${c.a} cm × ${h} cm]] i dva polukruga na njegovim kraćim stranicama. Koliki je OBIM te figure?`,
    hint: 'Obim čini samo spoljašnja granica: dve ravne stranice (gornja i donja) plus dva polukružna luka (zajedno obim jednog kruga prečnika [[d]]).',
    options,
    correctOptionId,
    answer: {
      numericValue: straight + arc,
      display: fmtExprPlain(straight, arc),
      unit: 'cm'
    },
    steps: [
      `Dve ravne spoljašnje ivice imaju ukupnu dužinu [[2 · ${c.a} = ${straight} cm]].`,
      `Dva polukružna luka prečnika [[d = ${h} cm]] čine jedan ceo krug obima [[d · π = ${arc}π cm]].`,
      `Ukupan obim figure je [[O = (${straight} + ${arc}π) cm]].`
    ],
    visual: {
      type: 'meas-composite',
      mode: 'stadium',
      aLabel: `${c.a} cm`,
      hLabel: `${h} cm`,
      answerText: `O = (${straight} + ${arc}π) cm`
    },
    meta: { variant, a: c.a, r: c.r, h, straight, arc }
  };
}

/* ============================================================================
 * REGISTRACIJA SVIH 18 GENERATORA ZA MERENJE — SREDNJI NIVO (MA.2.4)
 * ============================================================================ */

export const MERENJE_INTERMEDIATE_GENERATORS = {
  [TOPIC_1]: [
    { id: 'MER-S1-1', archetype: 'MER-S1-1', kind: 'num', generate: genMERS1_1 },
    { id: 'MER-S1-2', archetype: 'MER-S1-2', kind: 'mc4', generate: genMERS1_2 },
    { id: 'MER-S1-3', archetype: 'MER-S1-3', kind: 'num', generate: genMERS1_3 },
    { id: 'MER-S1-4', archetype: 'MER-S1-4', kind: 'mc4', generate: genMERS1_4 }
  ],
  [TOPIC_2]: [
    { id: 'MER-S2-1', archetype: 'MER-S2-1', kind: 'mc4', generate: genMERS2_1 },
    { id: 'MER-S2-2', archetype: 'MER-S2-2', kind: 'num', generate: genMERS2_2 },
    { id: 'MER-S2-3', archetype: 'MER-S2-3', kind: 'mc4', generate: genMERS2_3 },
    { id: 'MER-S2-4', archetype: 'MER-S2-4', kind: 'mc4', generate: genMERS2_4 }
  ],
  [TOPIC_3]: [
    { id: 'MER-S3-1', archetype: 'MER-S3-1', kind: 'num', generate: genMERS3_1 },
    { id: 'MER-S3-2', archetype: 'MER-S3-2', kind: 'num', generate: genMERS3_2 },
    { id: 'MER-S3-3', archetype: 'MER-S3-3', kind: 'mc4', generate: genMERS3_3 },
    { id: 'MER-S3-4', archetype: 'MER-S3-4', kind: 'mc4', generate: genMERS3_4 }
  ],
  [TOPIC_4]: [
    { id: 'MER-S4-1', archetype: 'MER-S4-1', kind: 'num', generate: genMERS4_1 },
    { id: 'MER-S4-2', archetype: 'MER-S4-2', kind: 'mc4', generate: genMERS4_2 },
    { id: 'MER-S4-3', archetype: 'MER-S4-3', kind: 'mc4', generate: genMERS4_3 }
  ],
  [TOPIC_5]: [
    { id: 'MER-S5-1', archetype: 'MER-S5-1', kind: 'num', generate: genMERS5_1 },
    { id: 'MER-S5-2', archetype: 'MER-S5-2', kind: 'num', generate: genMERS5_2 },
    { id: 'MER-S5-3', archetype: 'MER-S5-3', kind: 'mc4', generate: genMERS5_3 }
  ]
};

export const ALL_MERENJE_INTERMEDIATE_GENERATORS = Object.values(
  MERENJE_INTERMEDIATE_GENERATORS
).flat();

export function registerMerenjeIntermediateTasks() {
  for (const [topicId, generators] of Object.entries(MERENJE_INTERMEDIATE_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}
