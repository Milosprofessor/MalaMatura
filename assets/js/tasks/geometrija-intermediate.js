/**
 * Faza 2 — Matematički generatori za oblast:
 * Geometrija — Srednji nivo (MA.2.3)
 *
 * Pokriva svih 5 tema (geometrija:intermediate:1 .. 5) i tačno 18 pedagoških arhetipova
 * (GEO-S1-1 .. GEO-S5-4: 11 mc4 + 7 num).
 * Čist ES modul bez spoljnih zavisnosti, bez .toFixed(), bez float grešaka u računici,
 * bez eval/innerHTML.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), bez razmaka ispred °, koren √ i [[...]] zaštita za ćirilicu.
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

function fmtHalfFromDoubled(doubledInt) {
  const clean = Object.is(doubledInt, -0) || doubledInt === 0 ? 0 : Math.trunc(doubledInt);
  if (clean % 2 === 0) return fmtInt(clean / 2);
  const neg = clean < 0;
  const absHalfInt = Math.floor(Math.abs(clean) / 2);
  return `${neg ? '−' : ''}${fmtInt(absHalfInt)},5`;
}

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
// TEMA 1: Podudarnost trouglova i osobine jednakokrakog i jednakostraničnog
//         trougla (geometrija:intermediate:1)
// ============================================================================

const TOPIC_1 = 'geometrija:intermediate:1';

/**
 * GEO-S1-1 (mc4, sa geo-congruence SVG): Stav podudarnosti trouglova (SSS, SUS, USU, SSU).
 */
function genGEOS1_1() {
  const CRITERIA = [
    {
      code: 'SSS',
      desc: 'sve tri odgovarajuće stranice oba trougla su jednake',
      hint: 'Prebroj koliko parova jednakih stranica, a koliko jednakih uglova je obeleženo na slici.'
    },
    {
      code: 'SUS',
      desc: 'dve stranice i ugao ZAHVAĆEN njima jednaki su u oba trougla',
      hint: 'Obrati pažnju da li je obeleženi ugao smešten IZMEĐU dve obeležene stranice.'
    },
    {
      code: 'USU',
      desc: 'jedna stranica i oba na nju nalegla ugla jednaki su u oba trougla',
      hint: 'Pogledaj koliko jednakih uglova leži na istoj obeleženoj stranici.'
    },
    {
      code: 'SSU',
      desc: 'dve stranice i ugao naspram VEĆE od njih jednaki su u oba trougla',
      hint: 'Obeleženi ugao nije između dve jednake stranice, već leži naspram duže od njih!'
    }
  ];

  const target = pick(CRITERIA);
  const distractors = CRITERIA.filter((c) => c.code !== target.code).map((c) => ({
    label: `[[${c.code}]]`,
    valueKey: c.code,
    mistakeNote: `Stav [[${c.code}]] traži da ${c.desc}, a na slici vidimo da ${target.desc}.`
  }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${target.code}]]`, valueKey: target.code },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_1, 'GEO-S1-1'),
    topicId: TOPIC_1,
    archetype: 'GEO-S1-1',
    kind: 'mc4',
    prompt:
      'Na osnovu označenih jednakih stranica i uglova na slici, po kom stavu podudarnosti su trouglovi [[△ABC]] i [[△DEF]] podudarni?',
    hint: target.hint,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: target.code,
      unit: ''
    },
    steps: [
      `Na skici upoređujemo jednake crte na stranicama i lukove na uglovima.`,
      `Uočavamo da ${target.desc}.`,
      `Dakle, trouglovi su podudarni po stavu [[${target.code}]].`
    ],
    visual: {
      type: 'geo-congruence',
      criterion: target.code
    },
    meta: { criterion: target.code }
  };
}

/**
 * GEO-S1-2 (num): Uglovi jednakokrakog trougla (unutrašnji i spoljašnji ugao).
 */
function genGEOS1_2() {
  const variant = pick(['fromVertex', 'fromBase', 'fromExtVertex']);

  if (variant === 'fromVertex') {
    const gamma = pick([24, 32, 36, 44, 52, 68, 76, 84, 96, 108, 116, 124, 132]);
    const alpha = (180 - gamma) / 2;
    return {
      id: nextTaskId(TOPIC_1, 'GEO-S1-2'),
      topicId: TOPIC_1,
      archetype: 'GEO-S1-2',
      kind: 'num',
      prompt: `Ugao pri vrhu jednakokrakog trougla iznosi [[${gamma}°]]. Koliki je ugao na osnovici tog trougla?`,
      hint: 'Uglovi na osnovici jednakokrakog trougla su jednaki, a zbir sva tri ugla je [[180°]].',
      answer: {
        numericValue: alpha,
        display: `${alpha}°`,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Uglovi na osnovici su jednaki: [[2α + ${gamma}° = 180°]].`,
        `Oduzimamo ugao pri vrhu: [[2α = 180° − ${gamma}° = ${180 - gamma}°]].`,
        `Delimo sa [[2]]: [[α = ${180 - gamma}° : 2 = ${alpha}°]].`
      ],
      visual: null,
      meta: { variant, gamma, alpha }
    };
  }

  if (variant === 'fromBase') {
    const alpha = pick([25, 32, 38, 42, 48, 54, 62, 67, 72, 76]);
    const gamma = 180 - 2 * alpha;
    return {
      id: nextTaskId(TOPIC_1, 'GEO-S1-2'),
      topicId: TOPIC_1,
      archetype: 'GEO-S1-2',
      kind: 'num',
      prompt: `Ugao na osnovici jednakokrakog trougla iznosi [[${alpha}°]]. Koliki je ugao pri vrhu tog trougla?`,
      hint: 'Oba ugla na osnovici su jednaka, pa ih saberi i oduzmi od [[180°]].',
      answer: {
        numericValue: gamma,
        display: `${gamma}°`,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Oba ugla na osnovici imaju po [[${alpha}°]], pa je njihov zbir [[2 · ${alpha}° = ${2 * alpha}°]].`,
        `Ugao pri vrhu je [[γ = 180° − ${2 * alpha}° = ${gamma}°]].`
      ],
      visual: null,
      meta: { variant, alpha, gamma }
    };
  }

  // variant === 'fromExtVertex': spoljašnji ugao pri vrhu jednak je zbiru dva ugla na osnovici (γ₁ = 2α)!
  const alpha = pick([34, 42, 48, 53, 58, 64, 68, 72]);
  const extGamma = 2 * alpha;
  return {
    id: nextTaskId(TOPIC_1, 'GEO-S1-2'),
    topicId: TOPIC_1,
    archetype: 'GEO-S1-2',
    kind: 'num',
    prompt: `Spoljašnji ugao pri vrhu jednakokrakog trougla iznosi [[${extGamma}°]]. Koliki je unutrašnji ugao na osnovici tog trougla?`,
    hint: 'Spoljašnji ugao trougla jednak je zbiru dva nesusedna unutrašnja ugla — a ovde su to dva jednaka ugla na osnovici!',
    answer: {
      numericValue: alpha,
      display: `${alpha}°`,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Spoljašnji ugao pri vrhu jednak je zbiru oba jednaka ugla na osnovici: [[α + α = ${extGamma}°]].`,
      `Delimo sa [[2]]: [[α = ${extGamma}° : 2 = ${alpha}°]].`
    ],
    visual: null,
    meta: { variant, extGamma, alpha }
  };
}

/**
 * GEO-S1-3 (mc4): Stranice i obim jednakokrakog trougla (uključujući nejednakost trougla a < 2b!).
 */
function genGEOS1_3() {
  const variant = pick(['triangleInequality', 'perimeterRelation']);

  if (variant === 'triangleInequality') {
    // 2*p <= q, pa p NE može biti krak — krak MORA biti q!
    const PAIRS = [
      [3, 7],
      [3, 8],
      [4, 9],
      [4, 10],
      [5, 11],
      [5, 12],
      [6, 13],
      [6, 14],
      [7, 15]
    ];
    const [p, q] = pick(PAIRS);
    const ans = 2 * q + p;
    const wrongSmallLegs = 2 * p + q; // nemoguć trougao!
    const wrongSum = p + q;
    const wrongThreeQ = 3 * q;

    const fmtCm = (v) => `[[${v} cm]]`;

    const candidates = [
      {
        label: fmtCm(wrongSmallLegs),
        valueKey: `cm:${wrongSmallLegs}`,
        mistakeNote: `Stranice [[${p} cm]], [[${p} cm]] i [[${q} cm]] NE mogu činiti trougao jer je [[${p} + ${p} = ${2 * p} ≤ ${q}]] (narušena je nejednakost trougla)!`
      },
      {
        label: fmtCm(wrongSum),
        valueKey: `cm:${wrongSum}`,
        mistakeNote: 'Trougao ima tri stranice — obim jednakokrakog trougla je [[a + 2b]], a ne zbir dve stranice.'
      },
      {
        label: fmtCm(wrongThreeQ),
        valueKey: `cm:${wrongThreeQ}`,
        mistakeNote: `Jedna stranica ima dužinu [[${p} cm]], a dve jednake stranice (kraci) imaju po [[${q} cm]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtCm(ans), valueKey: `cm:${ans}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'GEO-S1-3'),
      topicId: TOPIC_1,
      archetype: 'GEO-S1-3',
      kind: 'mc4',
      prompt: `Dve stranice jednakokrakog trougla imaju dužine [[${p} cm]] i [[${q} cm]]. Koliki je obim tog trougla?`,
      hint: 'Proveri nejednakost trougla: zbir bilo koje dve stranice mora biti STROGO VEĆI od treće stranice!',
      options,
      correctOptionId,
      answer: {
        numericValue: ans,
        display: `${ans} cm`,
        unit: 'cm'
      },
      steps: [
        `Ako bi kraci bili po [[${p} cm]], važilo bi [[${p} + ${p} = ${2 * p} ≤ ${q}]], što nije moguće.`,
        `Zato kraci moraju biti po [[${q} cm]], a osnovica [[${p} cm]] (jer je [[${q} + ${q} > ${p}]]).`,
        `Obim trougla je [[O = ${p} + 2 · ${q} = ${ans} cm]].`
      ],
      visual: null,
      meta: { variant, p, q, ans }
    };
  }

  // variant === 'perimeterRelation': obim O i krak za d duži od osnovice
  const a = randInt(6, 16);
  const d = randInt(2, 7);
  const b = a + d;
  const O = a + 2 * b;
  const askLeg = pick([true, false]);
  const ans = askLeg ? b : a;
  const fmtCm = (v) => `[[${v} cm]]`;

  const candidates = [
    {
      label: fmtCm(askLeg ? a : b),
      valueKey: `cm:${askLeg ? a : b}`,
      mistakeNote: `To je dužina ${askLeg ? 'osnovice' : 'kraka'}, a zadatak traži dužinu ${askLeg ? 'kraka' : 'osnovice'}!`
    },
    {
      label: fmtCm(Math.round((O - d) / 3)),
      valueKey: `cm:${Math.round((O - d) / 3)}`,
      mistakeNote: `Jednakokraki trougao ima DVA jednaka kraka ([[b = a + ${d}]]), pa je [[O = a + 2(a + ${d}) = 3a + ${2 * d}]].`
    },
    {
      label: fmtCm(ans + 2),
      valueKey: `cm:${ans + 2}`,
      mistakeNote: `Iz [[3a + ${2 * d} = ${O}]] dobijamo [[a = ${a} cm]] i [[b = ${b} cm]].`
    },
    {
      label: fmtCm(Math.max(1, ans - 2)),
      valueKey: `cm:${Math.max(1, ans - 2)}`,
      mistakeNote: `Iz [[3a + ${2 * d} = ${O}]] dobijamo [[a = ${a} cm]] i [[b = ${b} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtCm(ans), valueKey: `cm:${ans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'GEO-S1-3'),
    topicId: TOPIC_1,
    archetype: 'GEO-S1-3',
    kind: 'mc4',
    prompt: `Obim jednakokrakog trougla je [[${O} cm]], a njegov krak je za [[${d} cm]] duži od osnovice. Kolika je dužina ${askLeg ? 'kraka' : 'osnovice'} tog trougla?`,
    hint: `Označi osnovicu sa [[a]], a svaki od dva jednaka kraka sa [[a + ${d}]], pa postavi jednačinu za obim.`,
    options,
    correctOptionId,
    answer: {
      numericValue: ans,
      display: `${ans} cm`,
      unit: 'cm'
    },
    steps: [
      `Postavljamo jednačinu: [[a + 2(a + ${d}) = ${O}]] ⇒ [[3a + ${2 * d} = ${O}]].`,
      `Rešavamo: [[3a = ${O - 2 * d}]] ⇒ [[a = ${a} cm]] (osnovica).`,
      `Krak iznosi [[b = ${a} + ${d} = ${b} cm]].`
    ],
    visual: null,
    meta: { variant, a, b, d, O, askLeg, ans }
  };
}

/**
 * GEO-S1-4 (mc4): Primena podudarnosti trouglova i osobina jednakostraničnog trougla.
 */
function genGEOS1_4() {
  const variant = pick(['congruentPerimeter', 'equilateralSquare']);

  if (variant === 'congruentPerimeter') {
    const a = randInt(5, 11);
    const b = randInt(6, 12);
    const c = randInt(Math.max(4, Math.abs(a - b) + 2), a + b - 2);
    const O = a + b + c;
    const fmtCm = (v) => `[[${v} cm]]`;

    const candidates = [
      {
        label: fmtCm(a + b),
        valueKey: `cm:${a + b}`,
        mistakeNote: `[[${a + b} cm]] je zbir dve poznate stranice — oduzmi ga od obima [[${O} cm]]!`
      },
      {
        label: fmtCm(c + 2),
        valueKey: `cm:${c + 2}`,
        mistakeNote: `Podudarni trouglovi imaju jednake obime i odgovarajuće stranice: [[DF = AC = ${O} − (${a} + ${b}) = ${c} cm]].`
      },
      {
        label: fmtCm(Math.max(1, c - 2)),
        valueKey: `cm:${Math.max(1, c - 2)}`,
        mistakeNote: `Podudarni trouglovi imaju jednake obime i odgovarajuće stranice: [[DF = AC = ${O} − (${a} + ${b}) = ${c} cm]].`
      },
      {
        label: fmtCm(Math.abs(a - b) || c + 3),
        valueKey: `cm:${Math.abs(a - b) || c + 3}`,
        mistakeNote: `Treću stranicu dobijamo oduzimanjem zbira prve dve stranice od obima.`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtCm(c), valueKey: `cm:${c}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'GEO-S1-4'),
      topicId: TOPIC_1,
      archetype: 'GEO-S1-4',
      kind: 'mc4',
      prompt: `Trouglovi [[△ABC]] i [[△DEF]] su podudarni ([[△ABC ≅ △DEF]]). Ako je [[AB = ${a} cm]], [[BC = ${b} cm]], a obim trougla [[△DEF]] iznosi [[${O} cm]], kolika je dužina stranice [[DF]]?`,
      hint: 'Podudarni trouglovi imaju jednake odgovarajuće stranice i jednake obime: [[DE = AB]], [[EF = BC]], [[DF = AC]].',
      options,
      correctOptionId,
      answer: {
        numericValue: c,
        display: `${c} cm`,
        unit: 'cm'
      },
      steps: [
        `Iz podudarnosti [[△ABC ≅ △DEF]] sledi [[DE = AB = ${a} cm]] i [[EF = BC = ${b} cm]].`,
        `Obim trougla [[△DEF]] je [[DE + EF + DF = ${O} cm]].`,
        `Zato je [[DF = ${O} − (${a} + ${b}) = ${c} cm]].`
      ],
      visual: null,
      meta: { variant, a, b, c, O }
    };
  }

  // variant === 'equilateralSquare': stranica jednakostraničnog trougla = stranica kvadrata datog obima
  const side = randInt(4, 15);
  const oSquare = 4 * side;
  const oTri = 3 * side;
  const fmtCm = (v) => `[[${v} cm]]`;

  const candidates = [
    {
      label: fmtCm(side),
      valueKey: `cm:${side}`,
      mistakeNote: `[[${side} cm]] je dužina JEDNE stranice — obim jednakostraničnog trougla je [[3 · ${side} = ${oTri} cm]].`
    },
    {
      label: fmtCm(oSquare),
      valueKey: `cm:${oSquare}`,
      mistakeNote: 'Kvadrat ima 4 jednake stranice, a jednakostranični trougao 3, pa njihovi obimi nisu jednaki.'
    },
    {
      label: fmtCm(oTri + side),
      valueKey: `cm:${oTri + side}`,
      mistakeNote: `Obim jednakostraničnog trougla je [[O = 3a = ${oTri} cm]].`
    },
    {
      label: fmtCm(2 * side),
      valueKey: `cm:${2 * side}`,
      mistakeNote: `Jednakostranični trougao ima tri jednake stranice: [[O = 3 · ${side} = ${oTri} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtCm(oTri), valueKey: `cm:${oTri}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'GEO-S1-4'),
    topicId: TOPIC_1,
    archetype: 'GEO-S1-4',
    kind: 'mc4',
    prompt: `Stranica jednakostraničnog trougla jednaka je stranici kvadrata čiji je obim [[${oSquare} cm]]. Koliki je obim tog jednakostraničnog trougla?`,
    hint: 'Prvo iz obima kvadrata ([[O = 4a]]) izračunaj dužinu stranice [[a]], pa izračunaj obim jednakostraničnog trougla ([[3a]]).',
    options,
    correctOptionId,
    answer: {
      numericValue: oTri,
      display: `${oTri} cm`,
      unit: 'cm'
    },
    steps: [
      `Stranica kvadrata je [[a = ${oSquare} : 4 = ${side} cm]].`,
      `Stranica jednakostraničnog trougla je takođe [[a = ${side} cm]].`,
      `Obim jednakostraničnog trougla je [[O = 3 · ${side} = ${oTri} cm]].`
    ],
    visual: null,
    meta: { variant, side, oSquare, oTri }
  };
}

// ============================================================================
// TEMA 2: Primena Pitagorine teoreme (geometrija:intermediate:2)
// ============================================================================

const TOPIC_2 = 'geometrija:intermediate:2';

const PYTH_TRIPLES = [
  [3, 4, 5],
  [6, 8, 10],
  [9, 12, 15],
  [12, 16, 20],
  [5, 12, 13],
  [10, 24, 26],
  [8, 15, 17],
  [7, 24, 25],
  [15, 20, 25]
];

/**
 * GEO-S2-1 (num, sa geo-pythagoras right-tri): Pravougli trougao — hipotenuza ili kateta.
 */
function genGEOS2_1() {
  const [a, b, c] = pick(PYTH_TRIPLES);
  const findHyp = pick([true, false]);

  if (findHyp) {
    return {
      id: nextTaskId(TOPIC_2, 'GEO-S2-1'),
      topicId: TOPIC_2,
      archetype: 'GEO-S2-1',
      kind: 'num',
      prompt: `Katete pravouglog trougla imaju dužine [[${a} cm]] i [[${b} cm]]. Izračunaj dužinu hipotenuze.`,
      hint: 'Hipotenuza je najduža stranica naspram ugla od [[90°]]: [[c² = a² + b²]].',
      answer: {
        numericValue: c,
        display: `${c}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Primenimo Pitagorinu teoremu: [[c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}]].`,
        `Korenujemo: [[c = √${c * c} = ${c} cm]].`
      ],
      visual: {
        type: 'geo-pythagoras',
        mode: 'right-tri',
        aLabel: `${a} cm`,
        bLabel: `${b} cm`,
        cLabel: '?',
        unknown: 'c',
        answerLabel: `${c} cm`
      },
      meta: { a, b, c, findHyp: true }
    };
  }

  return {
    id: nextTaskId(TOPIC_2, 'GEO-S2-1'),
    topicId: TOPIC_2,
    archetype: 'GEO-S2-1',
    kind: 'num',
    prompt: `Hipotenuza pravouglog trougla iznosi [[${c} cm]], a jedna kateta [[${a} cm]]. Izračunaj dužinu druge katete.`,
    hint: 'Pošto je data hipotenuza (naspram ugla od [[90°]]), kvadrat nepoznate katete dobijamo ODUZIMANJEM: [[b² = c² − a²]].',
    answer: {
      numericValue: b,
      display: `${b}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz Pitagorine teoreme [[a² + b² = c²]] sledi [[b² = ${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}]].`,
      `Korenujemo: [[b = √${b * b} = ${b} cm]].`
    ],
    visual: {
      type: 'geo-pythagoras',
      mode: 'right-tri',
      aLabel: `${a} cm`,
      bLabel: '?',
      cLabel: `${c} cm`,
      unknown: 'b',
      answerLabel: `${b} cm`
    },
    meta: { a, b, c, findHyp: false }
  };
}

/**
 * GEO-S2-2 (num, sa geo-pythagoras isosceles): Visina, krak ili osnovica jednakokrakog trougla.
 */
function genGEOS2_2() {
  // (halfBase, h, leg) je Pitagorina trojka => base = 2 * halfBase
  const ISO_CASES = [
    { halfBase: 3, h: 4, leg: 5 },
    { halfBase: 6, h: 8, leg: 10 },
    { halfBase: 8, h: 6, leg: 10 },
    { halfBase: 5, h: 12, leg: 13 },
    { halfBase: 12, h: 5, leg: 13 },
    { halfBase: 8, h: 15, leg: 17 },
    { halfBase: 15, h: 8, leg: 17 },
    { halfBase: 9, h: 12, leg: 15 },
    { halfBase: 12, h: 9, leg: 15 }
  ];
  const ic = pick(ISO_CASES);
  const base = 2 * ic.halfBase;
  const askWhat = pick(['h', 'leg', 'base']);

  if (askWhat === 'h') {
    return {
      id: nextTaskId(TOPIC_2, 'GEO-S2-2'),
      topicId: TOPIC_2,
      archetype: 'GEO-S2-2',
      kind: 'num',
      prompt: `Osnovica jednakokrakog trougla iznosi [[${base} cm]], a njegov krak [[${ic.leg} cm]]. Izračunaj dužinu visine koja odgovara osnovici.`,
      hint: `Visina na osnovicu deli osnovicu na dva jednaka dela po [[${ic.halfBase} cm]] i gradi pravougli trougao sa krakom [[${ic.leg} cm]] kao hipotenuzom!`,
      answer: {
        numericValue: ic.h,
        display: `${ic.h}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Polovina osnovice iznosi [[a/2 = ${base} : 2 = ${ic.halfBase} cm]].`,
        `Primenimo Pitagorinu teoremu: [[h² = ${ic.leg}² − ${ic.halfBase}² = ${ic.leg * ic.leg} − ${ic.halfBase * ic.halfBase} = ${ic.h * ic.h}]].`,
        `Visina je [[h = √${ic.h * ic.h} = ${ic.h} cm]].`
      ],
      visual: {
        type: 'geo-pythagoras',
        mode: 'isosceles',
        baseLabel: `${base} cm`,
        legLabel: `${ic.leg} cm`,
        hLabel: '?',
        unknown: 'h',
        answerLabel: `${ic.h} cm`
      },
      meta: { ...ic, base, askWhat }
    };
  }

  if (askWhat === 'leg') {
    return {
      id: nextTaskId(TOPIC_2, 'GEO-S2-2'),
      topicId: TOPIC_2,
      archetype: 'GEO-S2-2',
      kind: 'num',
      prompt: `Osnovica jednakokrakog trougla iznosi [[${base} cm]], a visina na osnovicu [[${ic.h} cm]]. Izračunaj dužinu kraka tog trougla.`,
      hint: `U polovini jednakokrakog trougla katete su [[${ic.halfBase} cm]] (polovina osnovice) i visina [[${ic.h} cm]], a krak je hipotenuza.`,
      answer: {
        numericValue: ic.leg,
        display: `${ic.leg}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Polovina osnovice je [[a/2 = ${base} : 2 = ${ic.halfBase} cm]].`,
        `Pitagorina teorema za krak [[b]]: [[b² = ${ic.halfBase}² + ${ic.h}² = ${ic.halfBase * ic.halfBase} + ${ic.h * ic.h} = ${ic.leg * ic.leg}]].`,
        `Dužina kraka je [[b = √${ic.leg * ic.leg} = ${ic.leg} cm]].`
      ],
      visual: {
        type: 'geo-pythagoras',
        mode: 'isosceles',
        baseLabel: `${base} cm`,
        legLabel: '?',
        hLabel: `${ic.h} cm`,
        unknown: 'leg',
        answerLabel: `${ic.leg} cm`
      },
      meta: { ...ic, base, askWhat }
    };
  }

  // askWhat === 'base'
  return {
    id: nextTaskId(TOPIC_2, 'GEO-S2-2'),
    topicId: TOPIC_2,
    archetype: 'GEO-S2-2',
    kind: 'num',
    prompt: `Krak jednakokrakog trougla iznosi [[${ic.leg} cm]], a visina na osnovicu [[${ic.h} cm]]. Izračunaj dužinu cele osnovice tog trougla.`,
    hint: 'Pitagorinom teoremom prvo izračunaj POLOVINU osnovice [[a/2]], pa rezultat pomnoži sa [[2]]!',
    answer: {
      numericValue: base,
      display: `${base}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz pravouglog trougla dobijamo polovinu osnovice: [[(a/2)² = ${ic.leg}² − ${ic.h}² = ${ic.leg * ic.leg} − ${ic.h * ic.h} = ${ic.halfBase * ic.halfBase}]].`,
      `Dakle [[a/2 = ${ic.halfBase} cm]], pa je cela osnovica [[a = 2 · ${ic.halfBase} = ${base} cm]].`
    ],
    visual: {
      type: 'geo-pythagoras',
      mode: 'isosceles',
      baseLabel: '?',
      legLabel: `${ic.leg} cm`,
      hLabel: `${ic.h} cm`,
      unknown: 'base',
      answerLabel: `${base} cm`
    },
    meta: { ...ic, base, askWhat }
  };
}

/**
 * GEO-S2-3 (mc4, sa geo-pythagoras rectangle ili rhombus): Pitagorina teorema u pravougaoniku i rombu.
 */
function genGEOS2_3() {
  const isRhombus = pick([true, false]);
  const fmtCm = (v) => `[[${v} cm]]`;

  if (!isRhombus) {
    const [b, a, d] = pick([
      [3, 4, 5],
      [6, 8, 10],
      [9, 12, 15],
      [5, 12, 13],
      [8, 15, 17],
      [7, 24, 25]
    ]);
    const findDiag = pick([true, false]);

    if (findDiag) {
      const candidates = [
        {
          label: fmtCm(a + b),
          valueKey: `cm:${a + b}`,
          mistakeNote: 'Dijagonala pravougaonika se računa Pitagorinom teoremom [[d² = a² + b²]], a ne prostim sabiranjem stranica!'
        },
        {
          label: fmtCm(d + 2),
          valueKey: `cm:${d + 2}`,
          mistakeNote: `Proveri koren: [[√(${a * a} + ${b * b}) = √${d * d} = ${d} cm]].`
        },
        {
          label: fmtCm(Math.max(1, d - 2)),
          valueKey: `cm:${Math.max(1, d - 2)}`,
          mistakeNote: `Proveri koren: [[√(${a * a} + ${b * b}) = √${d * d} = ${d} cm]].`
        },
        {
          label: fmtCm(d + 1),
          valueKey: `cm:${d + 1}`,
          mistakeNote: `Proveri koren: [[√(${a * a} + ${b * b}) = √${d * d} = ${d} cm]].`
        },
        {
          label: fmtCm(d + 3),
          valueKey: `cm:${d + 3}`,
          mistakeNote: `Proveri koren: [[√(${a * a} + ${b * b}) = √${d * d} = ${d} cm]].`
        }
      ];

      const { options, correctOptionId } = buildMc4Options(
        { label: fmtCm(d), valueKey: `cm:${d}` },
        candidates
      );

      return {
        id: nextTaskId(TOPIC_2, 'GEO-S2-3'),
        topicId: TOPIC_2,
        archetype: 'GEO-S2-3',
        kind: 'mc4',
        prompt: `Stranice pravougaonika su [[${a} cm]] i [[${b} cm]]. Kolika je dužina dijagonale tog pravougaonika?`,
        hint: 'Dijagonala deli pravougaonik na dva podudarna pravougla trougla čije su katete stranice [[a]] i [[b]].',
        options,
        correctOptionId,
        answer: {
          numericValue: d,
          display: `${d} cm`,
          unit: 'cm'
        },
        steps: [
          `Primenimo Pitagorinu teoremu: [[d² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${d * d}]].`,
          `Dijagonala je [[d = √${d * d} = ${d} cm]].`
        ],
        visual: {
          type: 'geo-pythagoras',
          mode: 'rectangle',
          aLabel: `${a} cm`,
          bLabel: `${b} cm`,
          dLabel: '?',
          unknown: 'd',
          answerLabel: `${d} cm`
        },
        meta: { isRhombus: false, findDiag: true, a, b, d }
      };
    }

    // Data dijagonala d i stranica a -> traži se druga stranica b
    const candidates = [
      {
        label: fmtCm(d - a),
        valueKey: `cm:${d - a}`,
        mistakeNote: 'Ne oduzimamo same dužine već njihove KVADRATE: [[b² = d² − a²]]!'
      },
      {
        label: fmtCm(b + 2),
        valueKey: `cm:${b + 2}`,
        mistakeNote: `Proveri račun: [[b² = ${d * d} − ${a * a} = ${b * b}]] ⇒ [[b = ${b} cm]].`
      },
      {
        label: fmtCm(Math.max(1, b - 2)),
        valueKey: `cm:${Math.max(1, b - 2)}`,
        mistakeNote: `Proveri račun: [[b² = ${d * d} − ${a * a} = ${b * b}]] ⇒ [[b = ${b} cm]].`
      },
      {
        label: fmtCm(b + 1),
        valueKey: `cm:${b + 1}`,
        mistakeNote: `Proveri račun: [[b² = ${d * d} − ${a * a} = ${b * b}]] ⇒ [[b = ${b} cm]].`
      },
      {
        label: fmtCm(b + 3),
        valueKey: `cm:${b + 3}`,
        mistakeNote: `Proveri račun: [[b² = ${d * d} − ${a * a} = ${b * b}]] ⇒ [[b = ${b} cm]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtCm(b), valueKey: `cm:${b}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'GEO-S2-3'),
      topicId: TOPIC_2,
      archetype: 'GEO-S2-3',
      kind: 'mc4',
      prompt: `Dijagonala pravougaonika iznosi [[${d} cm]], a jedna njegova stranica [[${a} cm]]. Kolika je dužina druge stranice?`,
      hint: 'Dijagonala je hipotenuza pravouglog trougla, pa je [[b² = d² − a²]].',
      options,
      correctOptionId,
      answer: {
        numericValue: b,
        display: `${b} cm`,
        unit: 'cm'
      },
      steps: [
        `Iz [[a² + b² = d²]] sledi [[b² = ${d}² − ${a}² = ${d * d} − ${a * a} = ${b * b}]].`,
        `Druga stranica je [[b = √${b * b} = ${b} cm]].`
      ],
      visual: {
        type: 'geo-pythagoras',
        mode: 'rectangle',
        aLabel: `${a} cm`,
        bLabel: '?',
        dLabel: `${d} cm`,
        unknown: 'b',
        answerLabel: `${b} cm`
      },
      meta: { isRhombus: false, findDiag: false, a, b, d }
    };
  }

  // Romb sa dijagonalama d1 i d2 -> stranica a (ili obim 4a)
  const [h1, h2, side] = pick([
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
    [8, 15, 17],
    [9, 12, 15]
  ]);
  const d1 = 2 * h1;
  const d2 = 2 * h2;
  const askPerimeter = pick([true, false]);
  const ans = askPerimeter ? 4 * side : side;

  const wrongNoHalf = askPerimeter ? 4 * (2 * side) : 2 * side;
  const wrongHalfSum = askPerimeter ? 2 * (d1 + d2) : h1 + h2;

  const candidates = [
    {
      label: fmtCm(wrongNoHalf),
      valueKey: `cm:${wrongNoHalf}`,
      mistakeNote: 'Dijagonale romba se POLOVE pod pravim uglom! U Pitagorinu teoremu ulaze POLOVINE dijagonala [[d₁/2]] i [[d₂/2]], a ne cele dijagonale!'
    },
    {
      label: fmtCm(askPerimeter ? side : 4 * side),
      valueKey: `cm:${askPerimeter ? side : 4 * side}`,
      mistakeNote: askPerimeter
        ? `[[${side} cm]] je jedna stranica romba — obim romba je [[4 · ${side} = ${4 * side} cm]]!`
        : `[[${4 * side} cm]] je obim romba, a zadatak traži dužinu JEDNE stranice!`
    },
    {
      label: fmtCm(wrongHalfSum),
      valueKey: `cm:${wrongHalfSum}`,
      mistakeNote: `Stranica romba je hipotenuza trougla sa katetama [[${h1} cm]] i [[${h2} cm]]: [[a = √(${h1 * h1} + ${h2 * h2}) = ${side} cm]].`
    },
    {
      label: fmtCm(ans + 2),
      valueKey: `cm:${ans + 2}`,
      mistakeNote: `Proveri račun sa polovinama dijagonala [[${h1} cm]] i [[${h2} cm]]: [[a = ${side} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtCm(ans), valueKey: `cm:${ans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'GEO-S2-3'),
    topicId: TOPIC_2,
    archetype: 'GEO-S2-3',
    kind: 'mc4',
    prompt: `Dijagonale romba imaju dužine [[${d1} cm]] i [[${d2} cm]]. Koliki je ${askPerimeter ? 'obim' : 'dužina stranice'} tog romba?`.replace(
      'Koliki je dužina',
      'Kolika je dužina'
    ),
    hint: `Dijagonale romba su uzajamno normalne i polove se: katete malog pravouglog trougla su [[${h1} cm]] i [[${h2} cm]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: ans,
      display: `${ans} cm`,
      unit: 'cm'
    },
    steps: [
      `Polovine dijagonala su [[d₁/2 = ${h1} cm]] i [[d₂/2 = ${h2} cm]].`,
      `Stranica romba je hipotenuza: [[a² = ${h1}² + ${h2}² = ${h1 * h1} + ${h2 * h2} = ${side * side}]] ⇒ [[a = ${side} cm]].`,
      ...(askPerimeter ? [`Obim romba je [[O = 4a = 4 · ${side} = ${4 * side} cm]].`] : [])
    ],
    visual: {
      type: 'geo-pythagoras',
      mode: 'rhombus',
      aLabel: '?',
      d1Label: `d₁=${d1}`,
      d2Label: `d₂=${d2}`,
      unknown: 'a',
      answerLabel: `${side} cm`
    },
    meta: { isRhombus: true, d1, d2, h1, h2, side, askPerimeter, ans }
  };
}

/**
 * GEO-S2-4 (mc4): Dijagonala kvadrata (d = a√2) i visina jednakostraničnog trougla (h = a√3/2).
 */
function genGEOS2_4() {
  const mode = pick(['squareDiag', 'equilateralHeight']);

  if (mode === 'squareDiag') {
    const a = pick([4, 5, 6, 7, 8, 9, 10, 12]);
    const correctLabel = `[[${a}√2 cm]]`;

    const candidates = [
      {
        label: `[[${a}√3 cm]]`,
        valueKey: `sq:${a}r3`,
        mistakeNote: 'Za dijagonalu kvadrata važi [[d = a√2]], dok se [[√3]] javlja kod jednakostraničnog trougla!'
      },
      {
        label: `[[${2 * a} cm]]`,
        valueKey: `sq:${2 * a}`,
        mistakeNote: `Dijagonala kvadrata je [[√(a² + a²) = √(2a²) = a√2]], a ne [[2a]].`
      },
      {
        label: `[[${a / 2 === Math.floor(a / 2) ? a / 2 : a + 2}√2 cm]]`,
        valueKey: `sq:alt`,
        mistakeNote: `Kod kvadrata stranice [[a = ${a} cm]] dijagonala je direktno [[d = ${a}√2 cm]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: `sq:${a}r2` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'GEO-S2-4'),
      topicId: TOPIC_2,
      archetype: 'GEO-S2-4',
      kind: 'mc4',
      prompt: `Stranica kvadrata iznosi [[${a} cm]]. Kolika je dužina dijagonale tog kvadrata?`,
      hint: 'Primeni Pitagorinu teoremu na dve stranice kvadrata ([[d² = a² + a² = 2a²]]) ili formulu [[d = a√2]].',
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `${a}√2 cm`,
        unit: 'cm'
      },
      steps: [
        `Pitagorina teorema za kvadrat stranice [[a = ${a} cm]]: [[d² = a² + a² = 2a²]].`,
        `Korenovanjem dobijamo [[d = a√2 = ${a}√2 cm]].`
      ],
      visual: null,
      meta: { mode, a }
    };
  }

  // mode === 'equilateralHeight': h = (a√3)/2 za parno a
  const a = pick([4, 6, 8, 10, 12, 14, 16]);
  const half = a / 2;
  const correctLabel = `[[${half}√3 cm]]`;

  const candidates = [
    {
      label: `[[${a}√3 cm]]`,
      valueKey: `eq:${a}r3`,
      mistakeNote: `Ne zaboravi deljenje sa [[2]] u formuli za visinu jednakostraničnog trougla: [[h = (a√3)/2 = ${half}√3 cm]]!`
    },
    {
      label: `[[${half}√2 cm]]`,
      valueKey: `eq:${half}r2`,
      mistakeNote: 'Kod jednakostraničnog trougla u visini stoji [[√3]], dok [[√2]] pripada dijagonali kvadrata!'
    },
    {
      label: `[[${half} cm]]`,
      valueKey: `eq:${half}`,
      mistakeNote: `[[${half} cm]] je polovina stranice, a visina jednakostraničnog trougla je [[h = ${half}√3 cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `eq:${half}r3` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'GEO-S2-4'),
    topicId: TOPIC_2,
    archetype: 'GEO-S2-4',
    kind: 'mc4',
    prompt: `Stranica jednakostraničnog trougla iznosi [[${a} cm]]. Kolika je dužina njegove visine?`,
    hint: 'Visina jednakostraničnog trougla računa se formulom [[h = (a√3)/2]].',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `${half}√3 cm`,
      unit: 'cm'
    },
    steps: [
      `Formula za visinu jednakostraničnog trougla je [[h = (a√3)/2]].`,
      `Uvrstimo [[a = ${a} cm]]: [[h = (${a}√3)/2 = ${half}√3 cm]].`
    ],
    visual: null,
    meta: { mode, a, half }
  };
}

// ============================================================================
// TEMA 3: Mnogougao — zbir uglova, broj dijagonala i pravilni mnogougao
//         (geometrija:intermediate:3)
// ============================================================================

const TOPIC_3 = 'geometrija:intermediate:3';

const POLY_NAMES = {
  5: { nom: 'petougao', gen: 'petougla' },
  6: { nom: 'šestougao', gen: 'šestougla' },
  7: { nom: 'sedmougao', gen: 'sedmougla' },
  8: { nom: 'osmougao', gen: 'osmougla' },
  9: { nom: 'devetougao', gen: 'devetougla' },
  10: { nom: 'desetougao', gen: 'desetougla' },
  12: { nom: 'dvanaestougao', gen: 'dvanaestougla' }
};

/**
 * GEO-S3-1 (num): Zbir unutrašnjih uglova Sₙ = (n − 2) · 180° ili određivanje n iz zbira uglova.
 */
function genGEOS3_1() {
  const findN = pick([true, false]);

  if (!findN) {
    const n = pick([5, 6, 7, 8, 9, 10, 12]);
    const sum = (n - 2) * 180;
    return {
      id: nextTaskId(TOPIC_3, 'GEO-S3-1'),
      topicId: TOPIC_3,
      archetype: 'GEO-S3-1',
      kind: 'num',
      prompt: `Izračunaj zbir svih unutrašnjih uglova konveksnog ${POLY_NAMES[n].gen}.`,
      hint: `Primenjujemo formulu [[Sₙ = (n − 2) · 180°]] za [[n = ${n}]].`,
      answer: {
        numericValue: sum,
        display: `${fmtInt(sum)}°`,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Za ${POLY_NAMES[n].nom} je broj stranica [[n = ${n}]].`,
        `Zbir unutrašnjih uglova je [[S = (${n} − 2) · 180° = ${n - 2} · 180° = ${fmtInt(sum)}°]].`
      ],
      visual: null,
      meta: { findN: false, n, sum }
    };
  }

  const n = pick([5, 6, 7, 8, 9, 10, 12, 14, 15]);
  const sum = (n - 2) * 180;
  return {
    id: nextTaskId(TOPIC_3, 'GEO-S3-1'),
    topicId: TOPIC_3,
    archetype: 'GEO-S3-1',
    kind: 'num',
    prompt: `Zbir unutrašnjih uglova konveksnog mnogougla iznosi [[${fmtInt(sum)}°]]. Koliko stranica ima taj mnogougao?`,
    hint: `Iz formule [[(n − 2) · 180° = ${fmtInt(sum)}°]] prvo podeli sa [[180°]], a zatim dodaj [[2]]!`,
    answer: {
      numericValue: n,
      display: `${n}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Postavljamo jednačinu: [[(n − 2) · 180° = ${fmtInt(sum)}°]].`,
      `Delimo sa [[180°]]: [[n − 2 = ${fmtInt(sum)} : 180 = ${n - 2}]].`,
      `Dodajemo [[2]]: [[n = ${n - 2} + 2 = ${n}]] stranica.`
    ],
    visual: null,
    meta: { findN: true, n, sum }
  };
}

/**
 * GEO-S3-2 (mc4): Broj dijagonala mnogougla Dₙ = n(n − 3)/2 i dijagonale iz jednog temena d₁ = n − 3.
 */
function genGEOS3_2() {
  const variant = pick(['totalFromName', 'totalFromVertexCount']);

  if (variant === 'totalFromName') {
    const n = pick([5, 6, 7, 8, 9, 10, 12]);
    const totalDiag = (n * (n - 3)) / 2;
    const forgotDiv2 = n * (n - 3);
    const onlyOneVertex = n - 3;
    const wrongAllChords = (n * (n - 1)) / 2;

    const candidates = [
      {
        label: `[[${forgotDiv2}]]`,
        valueKey: `d:${forgotDiv2}`,
        mistakeNote: 'Ne zaboravi deljenje sa [[2]] u formuli [[D = n(n − 3)/2]] — svaka dijagonala spaja dva temena, pa je inače brojiš dvaput!'
      },
      {
        label: `[[${onlyOneVertex}]]`,
        valueKey: `d:${onlyOneVertex}`,
        mistakeNote: `[[${onlyOneVertex}]] je broj dijagonala samo iz JEDNOG temena ([[n − 3]]), a zadatak traži UKUPAN broj dijagonala!`
      },
      {
        label: `[[${wrongAllChords}]]`,
        valueKey: `d:${wrongAllChords}`,
        mistakeNote: 'Iz jednog temena polazi [[n − 3]] dijagonala (izuzimamo samo teme i dve susedne stranice), a ne [[n − 1]]!'
      },
      {
        label: `[[${totalDiag + n}]]`,
        valueKey: `d:${totalDiag + n}`,
        mistakeNote: `Proveri formulu: [[D = (${n} · ${n - 3}) / 2 = ${totalDiag}]].`
      },
      {
        label: `[[${totalDiag + 2}]]`,
        valueKey: `d:${totalDiag + 2}`,
        mistakeNote: `Proveri formulu: [[D = (${n} · ${n - 3}) / 2 = ${totalDiag}]].`
      },
      {
        label: `[[${totalDiag + 3}]]`,
        valueKey: `d:${totalDiag + 3}`,
        mistakeNote: `Proveri formulu: [[D = (${n} · ${n - 3}) / 2 = ${totalDiag}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${totalDiag}]]`, valueKey: `d:${totalDiag}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'GEO-S3-2'),
      topicId: TOPIC_3,
      archetype: 'GEO-S3-2',
      kind: 'mc4',
      prompt: `Koliko ukupno dijagonala ima konveksni ${POLY_NAMES[n].nom}?`,
      hint: `Primeni formulu [[Dₙ = n(n − 3) / 2]] za [[n = ${n}]].`,
      options,
      correctOptionId,
      answer: {
        numericValue: totalDiag,
        display: `${totalDiag}`,
        unit: ''
      },
      steps: [
        `Broj stranica je [[n = ${n}]], pa iz svakog temena polazi [[${n} − 3 = ${n - 3}]] ${pluralSr(n - 3, 'dijagonala', 'dijagonale', 'dijagonala')}.`,
        `Ukupan broj dijagonala je [[D = (${n} · ${n - 3}) / 2 = ${totalDiag}]].`
      ],
      visual: null,
      meta: { variant, n, totalDiag }
    };
  }

  // variant === 'totalFromVertexCount': iz jednog temena k dijagonala -> koliko ukupno?
  const n = pick([6, 7, 8, 9, 10, 12]);
  const k = n - 3;
  const totalDiag = (n * k) / 2;

  const wrongNoPlus3 = (k * (k - 3)) / 2 || k + 2;
  const wrongForgotDiv2 = n * k;
  const wrongN = n;

  const candidates = [
    {
      label: `[[${wrongForgotDiv2}]]`,
      valueKey: `d:${wrongForgotDiv2}`,
      mistakeNote: 'U formuli [[D = n(n − 3) / 2]] proizvod mora da se podeli sa [[2]]!'
    },
    {
      label: `[[${wrongN}]]`,
      valueKey: `d:${wrongN}`,
      mistakeNote: `[[${wrongN}]] je broj stranica ([[n = ${k} + 3]]), a zadatak traži ukupan broj dijagonala!`
    },
    {
      label: `[[${wrongNoPlus3}]]`,
      valueKey: `d:${wrongNoPlus3}`,
      mistakeNote: `Prvo odredi broj stranica iz [[n − 3 = ${k}]] ⇒ [[n = ${n}]], pa tek onda računaj [[D = n(n − 3)/2]].`
    },
    {
      label: `[[${totalDiag + 3}]]`,
      valueKey: `d:${totalDiag + 3}`,
      mistakeNote: `Proveri formulu: [[D = (${n} · ${k}) / 2 = ${totalDiag}]].`
    },
    {
      label: `[[${Math.max(1, totalDiag - 3)}]]`,
      valueKey: `d:${Math.max(1, totalDiag - 3)}`,
      mistakeNote: `Proveri formulu: [[D = (${n} · ${k}) / 2 = ${totalDiag}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${totalDiag}]]`, valueKey: `d:${totalDiag}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'GEO-S3-2'),
    topicId: TOPIC_3,
    archetype: 'GEO-S3-2',
    kind: 'mc4',
    prompt: `Iz jednog temena konveksnog mnogougla može se povući tačno [[${k}]] ${pluralSr(k, 'dijagonala', 'dijagonale', 'dijagonala')}. Koliko ukupno dijagonala ima taj mnogougao?`,
    hint: `Iz jednog temena polazi [[n − 3]] dijagonala — prvo nađi broj stranica [[n]], pa izračunaj [[D = n(n − 3)/2]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: totalDiag,
      display: `${totalDiag}`,
      unit: ''
    },
    steps: [
      `Iz [[n − 3 = ${k}]] sledi da mnogougao ima [[n = ${k} + 3 = ${n}]] stranica.`,
      `Ukupan broj dijagonala je [[D = (${n} · ${k}) / 2 = ${totalDiag}]].`
    ],
    visual: null,
    meta: { variant, n, k, totalDiag }
  };
}

/**
 * GEO-S3-3 (mc4): Unutrašnji i spoljašnji ugao pravilnog mnogougla (α₁ = 360°/n, α = 180° − α₁).
 */
function genGEOS3_3() {
  const variant = pick(['interiorFromN', 'nFromInterior', 'nFromExterior']);

  if (variant === 'interiorFromN') {
    const n = pick([5, 6, 8, 9, 10, 12]);
    const ext = 360 / n;
    const intr = 180 - ext;

    const candidates = [
      {
        label: `[[${ext}°]]`,
        valueKey: `deg:${ext}`,
        mistakeNote: `[[${ext}°]] je SPOLJAŠNJI ugao ([[360° : ${n}]]), a unutrašnji ugao je [[180° − ${ext}° = ${intr}°]]!`
      },
      {
        label: `[[${intr - 12}°]]`,
        valueKey: `deg:${intr - 12}`,
        mistakeNote: `Spoljašnji ugao je [[360° : ${n} = ${ext}°]], pa je unutrašnji [[180° − ${ext}° = ${intr}°]].`
      },
      {
        label: `[[${intr + 12}°]]`,
        valueKey: `deg:${intr + 12}`,
        mistakeNote: `Spoljašnji ugao je [[360° : ${n} = ${ext}°]], pa je unutrašnji [[180° − ${ext}° = ${intr}°]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${intr}°]]`, valueKey: `deg:${intr}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'GEO-S3-3'),
      topicId: TOPIC_3,
      archetype: 'GEO-S3-3',
      kind: 'mc4',
      prompt: `Koliki je jedan unutrašnji ugao pravilnog ${POLY_NAMES[n].gen}?`,
      hint: `Najbrže je preko spoljašnjeg ugla: izračunaj [[α₁ = 360° : ${n}]], pa oduzmi od [[180°]]!`,
      options,
      correctOptionId,
      answer: {
        numericValue: intr,
        display: `${intr}°`,
        unit: '°'
      },
      steps: [
        `Spoljašnji ugao pravilnog ${POLY_NAMES[n].gen} je [[α₁ = 360° : ${n} = ${ext}°]].`,
        `Unutrašnji ugao je dopuna do [[180°]]: [[α = 180° − ${ext}° = ${intr}°]].`
      ],
      visual: null,
      meta: { variant, n, ext, intr }
    };
  }

  const n = pick([5, 6, 8, 9, 10, 12, 15, 18, 20]);
  const ext = 360 / n;
  const intr = 180 - ext;
  const givenIsInt = variant === 'nFromInterior';

  const candidates = [
    {
      label: `[[${n - 2}]]`,
      valueKey: `n:${n - 2}`,
      mistakeNote: `Broj stranica dobijamo deljenjem [[360° : ${ext}° = ${n}]].`
    },
    {
      label: `[[${n + 2}]]`,
      valueKey: `n:${n + 2}`,
      mistakeNote: `Broj stranica dobijamo deljenjem [[360° : ${ext}° = ${n}]].`
    },
    {
      label: `[[${Math.max(3, Math.round(180 / ext))}]]`,
      valueKey: `n:${Math.max(3, Math.round(180 / ext))}`,
      mistakeNote: 'Zbir svih SPOLJAŠNJIH uglova svakog konveksnog mnogougla je [[360°]], a ne [[180°]]!'
    },
    {
      label: `[[${n + 4}]]`,
      valueKey: `n:${n + 4}`,
      mistakeNote: `Proveri deljenje: [[360° : ${ext}° = ${n}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${n}]]`, valueKey: `n:${n}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'GEO-S3-3'),
    topicId: TOPIC_3,
    archetype: 'GEO-S3-3',
    kind: 'mc4',
    prompt: givenIsInt
      ? `Unutrašnji ugao pravilnog mnogougla iznosi [[${intr}°]]. Koliko stranica ima taj mnogougao?`
      : `Spoljašnji ugao pravilnog mnogougla iznosi [[${ext}°]]. Koliko stranica ima taj mnogougao?`,
    hint: givenIsInt
      ? `Prvo nađi spoljašnji ugao ([[α₁ = 180° − ${intr}°]]), pa podeli [[360°]] tim uglom!`
      : 'Zbir svih spoljašnjih uglova je uvek [[360°]], pa je [[n = 360° : α₁]].',
    options,
    correctOptionId,
    answer: {
      numericValue: n,
      display: `${n}`,
      unit: ''
    },
    steps: givenIsInt
      ? [
          `Spoljašnji ugao je [[α₁ = 180° − ${intr}° = ${ext}°]].`,
          `Broj stranica je [[n = 360° : ${ext}° = ${n}]].`
        ]
      : [
          'Zbir svih spoljašnjih uglova svakog pravilnog mnogougla uvek je [[360°]].',
          `Broj stranica dobijamo deljenjem: [[n = 360° : ${ext}° = ${n}]].`
        ],
    visual: null,
    meta: { variant, n, ext, intr }
  };
}

// ============================================================================
// TEMA 4: Centralni i periferijski ugao i tangenta kružnice
//         (geometrija:intermediate:4)
// ============================================================================

const TOPIC_4 = 'geometrija:intermediate:4';

/**
 * GEO-S4-1 (num, sa geo-circle-angle central-inscribed): Centralni i periferijski ugao nad istim lukom.
 */
function genGEOS4_1() {
  const periph = randInt(22, 74);
  const central = 2 * periph;
  const ask = pick(['peripheral', 'central']);

  if (ask === 'peripheral') {
    return {
      id: nextTaskId(TOPIC_4, 'GEO-S4-1'),
      topicId: TOPIC_4,
      archetype: 'GEO-S4-1',
      kind: 'num',
      prompt: `Centralni ugao [[∠AOB]] nad lukom [[AB]] iznosi [[${central}°]]. Koliki je odgovarajući periferijski ugao [[∠ACB]] nad istim lukom?`,
      hint: 'Periferijski ugao je DVA PUTA MANJI od centralnog ugla nad istim kružnim lukom.',
      answer: {
        numericValue: periph,
        display: `${periph}°`,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        'Oba ugla stoje nad istim kružnim lukom [[AB]].',
        `Periferijski ugao je polovina centralnog: [[∠ACB = ${central}° : 2 = ${periph}°]].`
      ],
      visual: {
        type: 'geo-circle-angle',
        mode: 'central-inscribed',
        centralDeg: central,
        ask: 'peripheral'
      },
      meta: { central, periph, ask }
    };
  }

  return {
    id: nextTaskId(TOPIC_4, 'GEO-S4-1'),
    topicId: TOPIC_4,
    archetype: 'GEO-S4-1',
    kind: 'num',
    prompt: `Periferijski ugao [[∠ACB]] nad lukom [[AB]] iznosi [[${periph}°]]. Koliki je odgovarajući centralni ugao [[∠AOB]] nad istim lukom?`,
    hint: 'Centralni ugao je DVA PUTA VEĆI od periferijskog ugla nad istim kružnim lukom.',
    answer: {
      numericValue: central,
      display: `${central}°`,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      'Oba ugla stoje nad istim kružnim lukom [[AB]].',
      `Centralni ugao je dvostruko veći od periferijskog: [[∠AOB = 2 · ${periph}° = ${central}°]].`
    ],
    visual: {
      type: 'geo-circle-angle',
      mode: 'central-inscribed',
      centralDeg: central,
      ask: 'central'
    },
    meta: { central, periph, ask }
  };
}

/**
 * GEO-S4-2 (mc4, sa geo-circle-angle thales-semicircle): Periferijski ugao nad prečnikom (90°).
 */
function genGEOS4_2() {
  const alpha = pick([20, 25, 30, 32, 35, 38, 40, 50, 55, 58, 60, 65, 68, 70]);
  const beta = 90 - alpha;

  const candidates = [
    {
      label: `[[${180 - alpha}°]]`,
      valueKey: `deg:${180 - alpha}`,
      mistakeNote: 'Ne zaboravi da je ugao kod temena [[C]] (nad prečnikom [[AB]]) prav ugao od [[90°]], pa je zbir oštrih uglova [[90°]], a ne [[180°]]!'
    },
    {
      label: `[[${alpha}°]]`,
      valueKey: `deg:${alpha}`,
      mistakeNote: `Oštri uglovi pravouglog trougla [[△ABC]] su komplementni: [[∠ABC = 90° − ${alpha}° = ${beta}°]].`
    },
    {
      label: `[[${Math.min(175, 2 * alpha)}°]]`,
      valueKey: `deg:${Math.min(175, 2 * alpha)}`,
      mistakeNote: 'Ugao [[∠ABC]] je oštar ugao pravouglog trougla nad prečnikom, ne centralni ugao.'
    },
    {
      label: `[[90°]]`,
      valueKey: 'deg:90',
      mistakeNote: 'Prav ugao od [[90°]] je ugao [[∠ACB]] (kod tačke na kružnici), dok je [[∠ABC]] oštar ugao!'
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${beta}°]]`, valueKey: `deg:${beta}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'GEO-S4-2'),
    topicId: TOPIC_4,
    archetype: 'GEO-S4-2',
    kind: 'mc4',
    prompt: `Duž [[AB]] je prečnik kružnice sa centrom [[O]], a tačka [[C]] pripada kružnici. Ako je [[∠BAC = ${alpha}°]], koliki je ugao [[∠ABC]]?`,
    hint: 'Svaki periferijski ugao nad prečnikom kružnice je PRAV UGAO ([[90°]])!',
    options,
    correctOptionId,
    answer: {
      numericValue: beta,
      display: `${beta}°`,
      unit: '°'
    },
    steps: [
      'Pošto je [[AB]] prečnik kružnice, periferijski ugao nad njim je prav: [[∠ACB = 90°]].',
      `U pravouglom trouglu [[△ABC]] zbir oštrih uglova je [[90°]]: [[∠ABC = 90° − ${alpha}° = ${beta}°]].`
    ],
    visual: {
      type: 'geo-circle-angle',
      mode: 'thales-semicircle',
      alphaDeg: alpha
    },
    meta: { alpha, beta }
  };
}

/**
 * GEO-S4-3 (mc4, sa geo-circle-angle tangent): Tangenta kružnice (OT ⊥ t) i Pitagorina teorema u △OTP.
 */
function genGEOS4_3() {
  const [r, pt, op] = pick([
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
    [8, 15, 17],
    [9, 12, 15],
    [7, 24, 25]
  ]);
  const findPT = pick([true, false]);
  const ans = findPT ? pt : op;
  const fmtCm = (v) => `[[${v} cm]]`;

  if (findPT) {
    const candidates = [
      {
        label: fmtCm(op - r),
        valueKey: `cm:${op - r}`,
        mistakeNote: `[[${op - r} cm]] je rastojanje tačke [[P]] do same kružnice, dok se tangentna duž [[PT]] računa Pitagorinom teoremom iz [[OT ⊥ t]]!`
      },
      {
        label: fmtCm(pt + 2),
        valueKey: `cm:${pt + 2}`,
        mistakeNote: `U pravouglom trouglu [[△OTP]] ([[∠OTP = 90°]]) važi [[PT² = OP² − OT² = ${op * op} − ${r * r} = ${pt * pt}]].`
      },
      {
        label: fmtCm(Math.max(1, pt - 2)),
        valueKey: `cm:${Math.max(1, pt - 2)}`,
        mistakeNote: `U pravouglom trouglu [[△OTP]] ([[∠OTP = 90°]]) važi [[PT² = OP² − OT² = ${op * op} − ${r * r} = ${pt * pt}]].`
      },
      {
        label: fmtCm(pt + 1),
        valueKey: `cm:${pt + 1}`,
        mistakeNote: `U pravouglom trouglu [[△OTP]] ([[∠OTP = 90°]]) važi [[PT² = OP² − OT² = ${op * op} − ${r * r} = ${pt * pt}]].`
      },
      {
        label: fmtCm(pt + 3),
        valueKey: `cm:${pt + 3}`,
        mistakeNote: `U pravouglom trouglu [[△OTP]] ([[∠OTP = 90°]]) važi [[PT² = OP² − OT² = ${op * op} − ${r * r} = ${pt * pt}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtCm(pt), valueKey: `cm:${pt}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_4, 'GEO-S4-3'),
      topicId: TOPIC_4,
      archetype: 'GEO-S4-3',
      kind: 'mc4',
      prompt: `Prava [[t]] je tangenta kružnice sa centrom [[O]] i poluprečnikom [[r = ${r} cm]] u dodirnoj tački [[T]]. Tačka [[P]] na tangenti udaljena je [[OP = ${op} cm]] od centra. Kolika je dužina tangentne duži [[PT]]?`,
      hint: 'Tangenta je uvek normalna na poluprečnik u dodirnoj tački ([[∠OTP = 90°]]), pa je [[OP]] hipotenuza trougla [[△OTP]]!',
      options,
      correctOptionId,
      answer: {
        numericValue: pt,
        display: `${pt} cm`,
        unit: 'cm'
      },
      steps: [
        'Poluprečnik [[OT]] normalan je na tangentu [[t]] u tački dodira [[T]], pa je [[△OTP]] pravougli sa hipotenuzom [[OP]].',
        `Primenimo Pitagorinu teoremu: [[PT² = ${op}² − ${r}² = ${op * op} − ${r * r} = ${pt * pt}]].`,
        `Dužina tangentne duži je [[PT = √${pt * pt} = ${pt} cm]].`
      ],
      visual: {
        type: 'geo-circle-angle',
        mode: 'tangent',
        rLabel: `${r} cm`,
        ptLabel: '?',
        opLabel: `${op} cm`,
        answerLabel: `${pt} cm`
      },
      meta: { r, pt, op, findPT: true }
    };
  }

  const candidates = [
    {
      label: fmtCm(r + pt),
      valueKey: `cm:${r + pt}`,
      mistakeNote: 'Dužina [[OP]] je hipotenuza pravouglog trougla [[△OTP]], pa se računa kao [[√(r² + PT²)]], a ne kao zbir [[r + PT]]!'
    },
    {
      label: fmtCm(op + 2),
      valueKey: `cm:${op + 2}`,
      mistakeNote: `Proveri Pitagorinu teoremu: [[OP² = ${r * r} + ${pt * pt} = ${op * op}]] ⇒ [[OP = ${op} cm]].`
    },
    {
      label: fmtCm(Math.max(1, op - 2)),
      valueKey: `cm:${Math.max(1, op - 2)}`,
      mistakeNote: `Proveri Pitagorinu teoremu: [[OP² = ${r * r} + ${pt * pt} = ${op * op}]] ⇒ [[OP = ${op} cm]].`
    },
    {
      label: fmtCm(op + 1),
      valueKey: `cm:${op + 1}`,
      mistakeNote: `Proveri Pitagorinu teoremu: [[OP² = ${r * r} + ${pt * pt} = ${op * op}]] ⇒ [[OP = ${op} cm]].`
    },
    {
      label: fmtCm(op + 3),
      valueKey: `cm:${op + 3}`,
      mistakeNote: `Proveri Pitagorinu teoremu: [[OP² = ${r * r} + ${pt * pt} = ${op * op}]] ⇒ [[OP = ${op} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtCm(op), valueKey: `cm:${op}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'GEO-S4-3'),
    topicId: TOPIC_4,
    archetype: 'GEO-S4-3',
    kind: 'mc4',
    prompt: `Prava [[t]] dodiruje kružnicu sa centrom [[O]] i poluprečnikom [[r = ${r} cm]] u tački [[T]]. Ako je [[PT = ${pt} cm]], kolika je udaljenost [[OP]] tačke [[P]] od centra kružnice?`,
    hint: 'Pošto je [[OT ⊥ PT]], trougao [[△OTP]] je pravougli i [[OP]] je njegova hipotenuza.',
    options,
    correctOptionId,
    answer: {
      numericValue: op,
      display: `${op} cm`,
      unit: 'cm'
    },
    steps: [
      'U tački dodira važi [[∠OTP = 90°]], pa primenjujemo Pitagorinu teoremu na [[△OTP]].',
      `[[OP² = ${r}² + ${pt}² = ${r * r} + ${pt * pt} = ${op * op}]] ⇒ [[OP = ${op} cm]].`
    ],
    visual: {
      type: 'geo-circle-angle',
      mode: 'tangent',
      rLabel: `${r} cm`,
      ptLabel: `${pt} cm`,
      opLabel: '?',
      answerLabel: `${op} cm`
    },
    meta: { r, pt, op, findPT: false }
  };
}

// ============================================================================
// TEMA 5: Sličnost trouglova, koeficijent sličnosti i Talesova teorema
//         (geometrija:intermediate:5)
// ============================================================================

const TOPIC_5 = 'geometrija:intermediate:5';

/**
 * GEO-S5-1 (num, sa geo-thales two-similar): Slični trouglovi — nepoznata stranica preko koeficijenta sličnosti.
 */
function genGEOS5_1() {
  const CASES = [
    { ab1: 4, ac1: 6, ab2: 6, ac2: 9, kStr: '3/2' },
    { ab1: 6, ac1: 4, ab2: 9, ac2: 6, kStr: '3/2' },
    { ab1: 4, ac1: 5, ab2: 8, ac2: 10, kStr: '2' },
    { ab1: 5, ac1: 7, ab2: 10, ac2: 14, kStr: '2' },
    { ab1: 4, ac1: 6, ab2: 10, ac2: 15, kStr: '2,5' },
    { ab1: 6, ac1: 8, ab2: 9, ac2: 12, kStr: '1,5' },
    { ab1: 3, ac1: 5, ab2: 9, ac2: 15, kStr: '3' },
    { ab1: 4, ac1: 7, ab2: 12, ac2: 21, kStr: '3' },
    { ab1: 6, ac1: 9, ab2: 8, ac2: 12, kStr: '4/3' }
  ];
  const c = pick(CASES);
  const askAc2 = pick([true, false]);
  const ans = askAc2 ? c.ac2 : c.ac1;

  return {
    id: nextTaskId(TOPIC_5, 'GEO-S5-1'),
    topicId: TOPIC_5,
    archetype: 'GEO-S5-1',
    kind: 'num',
    prompt: askAc2
      ? `Trouglovi [[△ABC]] i [[△A₁B₁C₁]] su slični ([[△ABC ~ △A₁B₁C₁]]). Ako je [[AB = ${c.ab1} cm]], [[AC = ${c.ac1} cm]] i [[A₁B₁ = ${c.ab2} cm]], izračunaj dužinu odgovarajuće stranice [[A₁C₁]].`
      : `Trouglovi [[△ABC]] i [[△A₁B₁C₁]] su slični ([[△ABC ~ △A₁B₁C₁]]). Ako je [[AB = ${c.ab1} cm]], [[A₁B₁ = ${c.ab2} cm]] i [[A₁C₁ = ${c.ac2} cm]], izračunaj dužinu odgovarajuće stranice [[AC]].`,
    hint: 'Kod sličnih trouglova odnosi odgovarajućih stranica su jednaki: [[AB : A₁B₁ = AC : A₁C₁]].',
    answer: {
      numericValue: ans,
      display: `${ans}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Postavljamo proporciju odgovarajućih stranica: [[${c.ab1} : ${c.ab2} = ${askAc2 ? `${c.ac1} : x` : `x : ${c.ac2}`}]] (koeficijent sličnosti [[${c.kStr}]]).`,
      askAc2
        ? `Rešavamo: [[x = (${c.ac1} · ${c.ab2}) : ${c.ab1} = ${c.ac2} cm]].`
        : `Rešavamo: [[x = (${c.ab1} · ${c.ac2}) : ${c.ab2} = ${c.ac1} cm]].`
    ],
    visual: {
      type: 'geo-thales',
      mode: 'two-similar',
      ab1: `${c.ab1} cm`,
      ac1: askAc2 ? `${c.ac1} cm` : 'x',
      ab2: `${c.ab2} cm`,
      ac2: askAc2 ? 'x' : `${c.ac2} cm`,
      answerLabel: `${ans} cm`
    },
    meta: { ...c, askAc2, ans }
  };
}

/**
 * GEO-S5-2 (mc4): Odnos obima (k) i odnos površina (k²!) sličnih trouglova.
 */
function genGEOS5_2() {
  const isArea = pick([true, true, false]);
  const RATIOS = [
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 5],
    [3, 4]
  ];
  const [p, q] = pick(RATIOS);

  if (isArea) {
    const unitArea = pick([2, 3, 4, 5]);
    const p1 = p * p * unitArea;
    const p2 = q * q * unitArea;

    // #1 greška: množiti sa q/p umesto sa (q/p)²!
    const wrongLinear = Math.round((p1 * q) / p);
    const wrongDouble = p1 * 2;
    const wrongDiff = p2 + unitArea * 2;

    const fmtCm2 = (v) => `[[${fmtInt(v)} cm²]]`;

    const candidates = [
      {
        label: fmtCm2(wrongLinear),
        valueKey: `a:${wrongLinear}`,
        mistakeNote: `Česta zamka! Površine sličnih trouglova odnose se kao KVADRAT odnosa stranica ([[${p}² : ${q}² = ${p * p} : ${q * q}]]), a ne kao [[${p} : ${q}]]!`
      },
      {
        label: fmtCm2(wrongDouble),
        valueKey: `a:${wrongDouble}`,
        mistakeNote: `Odnos površina je [[${p * p} : ${q * q}]], pa je [[P₂ = (${p1} · ${q * q}) : ${p * p} = ${p2} cm²]].`
      },
      {
        label: fmtCm2(wrongDiff),
        valueKey: `a:${wrongDiff}`,
        mistakeNote: `Proveri proporciju za površine: [[${p1} : P₂ = ${p * p} : ${q * q}]] ⇒ [[P₂ = ${p2} cm²]].`
      },
      {
        label: fmtCm2(p2 - unitArea),
        valueKey: `a:${p2 - unitArea}`,
        mistakeNote: `Proveri proporciju za površine: [[${p1} : P₂ = ${p * p} : ${q * q}]] ⇒ [[P₂ = ${p2} cm²]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: fmtCm2(p2), valueKey: `a:${p2}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_5, 'GEO-S5-2'),
      topicId: TOPIC_5,
      archetype: 'GEO-S5-2',
      kind: 'mc4',
      prompt: `Odnos odgovarajućih stranica dva slična trougla je [[${p} : ${q}]]. Ako je površina manjeg trougla [[${fmtInt(p1)} cm²]], kolika je površina većeg trougla?`,
      hint: `Zapamti ključno pravilo: odnos POVRŠINA sličnih figura jednak je KVADRATU koeficijenta sličnosti ([[${p}² : ${q}²]])!`,
      options,
      correctOptionId,
      answer: {
        numericValue: p2,
        display: `${fmtInt(p2)} cm²`,
        unit: 'cm²'
      },
      steps: [
        `Odnos površina sličnih trouglova je [[P₁ : P₂ = ${p}² : ${q}² = ${p * p} : ${q * q}]].`,
        `Postavljamo proporciju: [[${p1} : P₂ = ${p * p} : ${q * q}]].`,
        `Rešavamo: [[P₂ = (${p1} · ${q * q}) : ${p * p} = ${fmtInt(p2)} cm²]].`
      ],
      visual: null,
      meta: { isArea: true, p, q, p1, p2 }
    };
  }

  // Odnos obima (p : q)
  const unitPer = pick([6, 8, 10, 12]);
  const o1 = p * unitPer;
  const o2 = q * unitPer;
  const wrongSq = Math.round((o1 * q * q) / (p * p));

  const fmtCm = (v) => `[[${fmtInt(v)} cm]]`;

  const candidates = [
    {
      label: fmtCm(wrongSq),
      valueKey: `o:${wrongSq}`,
      mistakeNote: `Obimi sličnih trouglova odnose se kao same stranice ([[${p} : ${q}]]), dok se kvadrira samo kod površina!`
    },
    {
      label: fmtCm(o2 + unitPer),
      valueKey: `o:${o2 + unitPer}`,
      mistakeNote: `Iz proporcije [[${o1} : O₂ = ${p} : ${q}]] dobijamo [[O₂ = ${o2} cm]].`
    },
    {
      label: fmtCm(Math.max(3, o2 - unitPer)),
      valueKey: `o:${Math.max(3, o2 - unitPer)}`,
      mistakeNote: `Iz proporcije [[${o1} : O₂ = ${p} : ${q}]] dobijamo [[O₂ = ${o2} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtCm(o2), valueKey: `o:${o2}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'GEO-S5-2'),
    topicId: TOPIC_5,
    archetype: 'GEO-S5-2',
    kind: 'mc4',
    prompt: `Dva trougla su slična i odnos njihovih odgovarajućih stranica iznosi [[${p} : ${q}]]. Ako je obim manjeg trougla [[${o1} cm]], koliki je obim većeg trougla?`,
    hint: `Odnos obima sličnih trouglova jednak je odnosu njihovih stranica: [[O₁ : O₂ = ${p} : ${q}]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: o2,
      display: `${o2} cm`,
      unit: 'cm'
    },
    steps: [
      `Obimi sličnih trouglova su u istom odnosu kao odgovarajuće stranice: [[${o1} : O₂ = ${p} : ${q}]].`,
      `Rešavamo: [[O₂ = (${o1} · ${q}) : ${p} = ${o2} cm]].`
    ],
    visual: null,
    meta: { isArea: false, p, q, o1, o2 }
  };
}

/**
 * GEO-S5-3 (num, sa geo-thales triangle-parallel): Talesova teorema u trouglu (DE ∥ BC).
 */
function genGEOS5_3() {
  const variant = pick(['sideSegments', 'parallelBases']);

  if (variant === 'sideSegments') {
    // AD : DB = AE : EC
    const CASES = [
      { ad: 4, db: 6, ae: 6, ec: 9 },
      { ad: 6, db: 4, ae: 9, ec: 6 },
      { ad: 3, db: 6, ae: 4, ec: 8 },
      { ad: 5, db: 10, ae: 6, ec: 12 },
      { ad: 6, db: 9, ae: 4, ec: 6 },
      { ad: 4, db: 8, ae: 5, ec: 10 },
      { ad: 8, db: 4, ae: 10, ec: 5 },
      { ad: 9, db: 6, ae: 12, ec: 8 }
    ];
    const c = pick(CASES);

    return {
      id: nextTaskId(TOPIC_5, 'GEO-S5-3'),
      topicId: TOPIC_5,
      archetype: 'GEO-S5-3',
      kind: 'num',
      prompt: `U trouglu [[△ABC]] povučena je duž [[DE]] paralelna stranici [[BC]] ([[DE ∥ BC]]). Ako je [[AD = ${c.ad} cm]], [[DB = ${c.db} cm]] i [[AE = ${c.ae} cm]], izračunaj dužinu odsečka [[EC]].`,
      hint: 'Po Talesovoj teoremi važi proporcija [[AD : DB = AE : EC]].',
      answer: {
        numericValue: c.ec,
        display: `${c.ec}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Pošto je [[DE ∥ BC]], po Talesovoj teoremi važi [[AD : DB = AE : EC]].`,
        `Uvrstimo poznate dužine: [[${c.ad} : ${c.db} = ${c.ae} : x]].`,
        `Rešavamo: [[x = (${c.db} · ${c.ae}) : ${c.ad} = ${c.ec} cm]].`
      ],
      visual: {
        type: 'geo-thales',
        mode: 'triangle-parallel',
        cutRatio: c.ad / (c.ad + c.db),
        adLabel: `${c.ad}`,
        dbLabel: `${c.db}`,
        aeLabel: `${c.ae}`,
        ecLabel: 'x',
        answerLabel: `${c.ec}`
      },
      meta: { variant, ...c }
    };
  }

  // variant === 'parallelBases': AD : AB = DE : BC (gde je AB = AD + DB!)
  const CASES = [
    { ad: 4, db: 2, de: 6, bc: 9 },
    { ad: 6, db: 3, de: 8, bc: 12 },
    { ad: 3, db: 6, de: 5, bc: 15 },
    { ad: 4, db: 4, de: 7, bc: 14 },
    { ad: 5, db: 5, de: 6, bc: 12 },
    { ad: 6, db: 4, de: 9, bc: 15 },
    { ad: 8, db: 4, de: 10, bc: 15 },
    { ad: 4, db: 6, de: 6, bc: 15 }
  ];
  const c = pick(CASES);
  const ab = c.ad + c.db;

  return {
    id: nextTaskId(TOPIC_5, 'GEO-S5-3'),
    topicId: TOPIC_5,
    archetype: 'GEO-S5-3',
    kind: 'num',
    prompt: `U trouglu [[△ABC]] važi [[DE ∥ BC]]. Ako je [[AD = ${c.ad} cm]], [[DB = ${c.db} cm]] i [[DE = ${c.de} cm]], izračunaj dužinu stranice [[BC]].`,
    hint: `Pažljivo! Za paralelne duži [[DE]] i [[BC]] poredimo mali trougao [[△ADE]] sa CELIM trouglom [[△ABC]], pa koristimo [[AB = AD + DB = ${ab} cm]]!`,
    answer: {
      numericValue: c.bc,
      display: `${c.bc}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izračunamo celu stranicu [[AB = AD + DB = ${c.ad} + ${c.db} = ${ab} cm]].`,
      `Pošto je [[△ADE ~ △ABC]], važi [[AD : AB = DE : BC]] ⇒ [[${c.ad} : ${ab} = ${c.de} : x]].`,
      `Rešavamo: [[x = (${ab} · ${c.de}) : ${c.ad} = ${c.bc} cm]].`
    ],
    visual: {
      type: 'geo-thales',
      mode: 'triangle-parallel',
      cutRatio: c.ad / ab,
      adLabel: `${c.ad}`,
      dbLabel: `${c.db}`,
      deLabel: `${c.de}`,
      bcLabel: 'x',
      answerLabel: `${c.bc}`
    },
    meta: { variant, ...c, ab }
  };
}

/**
 * GEO-S5-4 (mc4): Primena sličnosti trouglova u realnoj situaciji (visina drveta / zgrade preko senke).
 */
function genGEOS5_4() {
  // h1 (u desetima m), s1 (u desetima m), s2 (u desetima m) -> H (tačan ceo broj m)
  const CASES = [
    { h1Str: '1,5', h1_10: 15, s1Str: '2', s1_10: 20, s2Str: '12', s2_10: 120, H: 9, obj: 'drveta' },
    { h1Str: '1,6', h1_10: 16, s1Str: '2', s1_10: 20, s2Str: '15', s2_10: 150, H: 12, obj: 'zgrade' },
    { h1Str: '1,8', h1_10: 18, s1Str: '1,2', s1_10: 12, s2Str: '8', s2_10: 80, H: 12, obj: 'bandere' },
    { h1Str: '1,5', h1_10: 15, s1Str: '2,5', s1_10: 25, s2Str: '10', s2_10: 100, H: 6, obj: 'drveta' },
    { h1Str: '2', h1_10: 20, s1Str: '1,5', s1_10: 15, s2Str: '9', s2_10: 90, H: 12, obj: 'zgrade' },
    { h1Str: '1,8', h1_10: 18, s1Str: '3', s1_10: 30, s2Str: '15', s2_10: 150, H: 9, obj: 'drveta' },
    { h1Str: '1,5', h1_10: 15, s1Str: '1,2', s1_10: 12, s2Str: '8', s2_10: 80, H: 10, obj: 'zgrade' },
    { h1Str: '1,6', h1_10: 16, s1Str: '2,4', s1_10: 24, s2Str: '12', s2_10: 120, H: 8, obj: 'drveta' },
    { h1Str: '2', h1_10: 20, s1Str: '2,5', s1_10: 25, s2Str: '20', s2_10: 200, H: 16, obj: 'zgrade' }
  ];
  const c = pick(CASES);
  const fmtM = (v) => `[[${v} m]]`;
  const wrongDiff = Math.max(2, Math.round((c.s2_10 - c.s1_10 + c.h1_10) / 10));

  const candidates = [
    {
      label: fmtM(wrongDiff),
      valueKey: `m:${wrongDiff}`,
      mistakeNote: 'Visina i dužina senke su proporcionalne (slični pravougli trouglovi), ne sabira se razlika dužina!'
    },
    {
      label: fmtM(c.H + 3),
      valueKey: `m:${c.H + 3}`,
      mistakeNote: `Iz proporcije [[H : ${c.h1Str} = ${c.s2Str} : ${c.s1Str}]] dobijamo [[H = ${c.H} m]].`
    },
    {
      label: fmtM(Math.max(2, c.H - 2)),
      valueKey: `m:${Math.max(2, c.H - 2)}`,
      mistakeNote: `Iz proporcije [[H : ${c.h1Str} = ${c.s2Str} : ${c.s1Str}]] dobijamo [[H = ${c.H} m]].`
    },
    {
      label: fmtM(c.H + 4),
      valueKey: `m:${c.H + 4}`,
      mistakeNote: `Iz proporcije [[H : ${c.h1Str} = ${c.s2Str} : ${c.s1Str}]] dobijamo [[H = ${c.H} m]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: fmtM(c.H), valueKey: `m:${c.H}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'GEO-S5-4'),
    topicId: TOPIC_5,
    archetype: 'GEO-S5-4',
    kind: 'mc4',
    prompt: `U istom trenutku štap visine [[${c.h1Str} m]] baca senku dužine [[${c.s1Str} m]], dok jedno drvo ili objekat (${c.obj === 'drveta' ? 'drvo' : c.obj === 'zgrade' ? 'zgrada' : 'bandera'}) baca senku dužine [[${c.s2Str} m]]. Kolika je visina ${c.obj}?`.replace(
      'jedno drvo ili objekat (drvo)',
      'drvo'
    ).replace('jedno drvo ili objekat (zgrada)', 'zgrada').replace('jedno drvo ili objekat (bandera)', 'bandera'),
    hint: 'Sunčevi zraci padaju pod istim uglom, pa štap sa svojom senkom i objekat sa svojom senkom obrazuju dva slična pravougla trougla!',
    options,
    correctOptionId,
    answer: {
      numericValue: c.H,
      display: `${c.H} m`,
      unit: 'm'
    },
    steps: [
      `Zbog sličnosti pravouglih trouglova važi proporcija: [[H : ${c.h1Str} = ${c.s2Str} : ${c.s1Str}]].`,
      `Rešavamo: [[H = (${c.h1Str} · ${c.s2Str}) : ${c.s1Str} = ${c.H} m]].`
    ],
    visual: null,
    meta: c
  };
}

// ============================================================================
// IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA ZA MA.2.3
// ============================================================================

export const GEOMETRIJA_INTERMEDIATE_GENERATORS = {
  [TOPIC_1]: [
    { id: 'GEO-S1-1', archetype: 'GEO-S1-1', kind: 'mc4', generate: genGEOS1_1 },
    { id: 'GEO-S1-2', archetype: 'GEO-S1-2', kind: 'num', generate: genGEOS1_2 },
    { id: 'GEO-S1-3', archetype: 'GEO-S1-3', kind: 'mc4', generate: genGEOS1_3 },
    { id: 'GEO-S1-4', archetype: 'GEO-S1-4', kind: 'mc4', generate: genGEOS1_4 }
  ],
  [TOPIC_2]: [
    { id: 'GEO-S2-1', archetype: 'GEO-S2-1', kind: 'num', generate: genGEOS2_1 },
    { id: 'GEO-S2-2', archetype: 'GEO-S2-2', kind: 'num', generate: genGEOS2_2 },
    { id: 'GEO-S2-3', archetype: 'GEO-S2-3', kind: 'mc4', generate: genGEOS2_3 },
    { id: 'GEO-S2-4', archetype: 'GEO-S2-4', kind: 'mc4', generate: genGEOS2_4 }
  ],
  [TOPIC_3]: [
    { id: 'GEO-S3-1', archetype: 'GEO-S3-1', kind: 'num', generate: genGEOS3_1 },
    { id: 'GEO-S3-2', archetype: 'GEO-S3-2', kind: 'mc4', generate: genGEOS3_2 },
    { id: 'GEO-S3-3', archetype: 'GEO-S3-3', kind: 'mc4', generate: genGEOS3_3 }
  ],
  [TOPIC_4]: [
    { id: 'GEO-S4-1', archetype: 'GEO-S4-1', kind: 'num', generate: genGEOS4_1 },
    { id: 'GEO-S4-2', archetype: 'GEO-S4-2', kind: 'mc4', generate: genGEOS4_2 },
    { id: 'GEO-S4-3', archetype: 'GEO-S4-3', kind: 'mc4', generate: genGEOS4_3 }
  ],
  [TOPIC_5]: [
    { id: 'GEO-S5-1', archetype: 'GEO-S5-1', kind: 'num', generate: genGEOS5_1 },
    { id: 'GEO-S5-2', archetype: 'GEO-S5-2', kind: 'mc4', generate: genGEOS5_2 },
    { id: 'GEO-S5-3', archetype: 'GEO-S5-3', kind: 'num', generate: genGEOS5_3 },
    { id: 'GEO-S5-4', archetype: 'GEO-S5-4', kind: 'mc4', generate: genGEOS5_4 }
  ]
};

export const ALL_GEOMETRIJA_INTERMEDIATE_GENERATORS = Object.values(
  GEOMETRIJA_INTERMEDIATE_GENERATORS
).flat();

export function registerGeometrijaIntermediateTasks() {
  for (const [topicId, generators] of Object.entries(GEOMETRIJA_INTERMEDIATE_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}
