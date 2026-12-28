/**
 * Faza 2 — Matematički generatori za oblast:
 * Geometrija — Osnovni nivo (MA.1.3)
 *
 * Pokriva svih 5 tema (geometrija:basic:1 .. 5) i svih 18 pedagoških arhetipova
 * (12 mc4 + 6 num, od čega 16 sa strukturiranim SVG visual objektima za geometry-svg.js).
 * Čist ES modul bez spoljnih zavisnosti i bez dinamičkog izvršavanja koda.
 * Srpska notacija: decimalni zarez (,), pravi minus (−), tačka za množenje (·),
 * dvotačka za deljenje (:), bez razmaka ispred ° (60°), i [[...]] zaštita za ćirilicu.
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
 * Formatira ceo ili decimalni broj (sa najviše jednom decimalom, celobrojno skaliranje) u srpskoj notaciji.
 */
function fmtDec(val) {
  const clean = Object.is(val, -0) || val === 0 ? 0 : Math.round(val * 100) / 100;
  if (Number.isInteger(clean)) return fmtInt(clean);
  const neg = clean < 0;
  const absScaled = Math.round(Math.abs(clean) * 10);
  const intPart = Math.floor(absScaled / 10);
  const fracPart = absScaled % 10;
  const formatted = fracPart === 0 ? fmtInt(intPart) : `${fmtInt(intPart)},${fracPart}`;
  return neg ? `−${formatted}` : formatted;
}

/**
 * Srpska promena reči „polje“ za male prirodne brojeve (1 polje, 2–4 polja, 5+ polja).
 */
function fmtGridSteps(n) {
  const k = Math.abs(Math.trunc(n));
  return k === 1 ? `[[1]] polje` : `[[${k}]] polja`;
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

/* ============================================================================
 * TEMA 1 (geometrija:basic:1)
 * Vrste uglova, uporedni, unakrsni i uglovi sa paralelnim kracima
 * ============================================================================ */

const TOPIC_1 = 'geometrija:basic:1';

const ACUTE_ANGLES_B1_1 = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
const OBTUSE_ANGLES_B1_1 = [110, 115, 120, 125, 130, 135, 140, 145, 150, 155];

// GEO-B1-1 (mc4): Vrste uglova (Oštar, Prav, Tup, Opružen)
function genGeoB1_1() {
  const kindChoice = pick(['acute', 'right', 'obtuse', 'straight']);
  let angleDeg;
  let correctLabel;
  let ruleStep;

  if (kindChoice === 'acute') {
    angleDeg = pick(ACUTE_ANGLES_B1_1);
    correctLabel = 'Oštar';
    ruleStep = `Pošto važi [[0° < ${angleDeg}° < 90°]], ovaj ugao je oštar.`;
  } else if (kindChoice === 'right') {
    angleDeg = 90;
    correctLabel = 'Prav';
    ruleStep = 'Pošto ugao iznosi tačno [[90°]], on je prav ugao.';
  } else if (kindChoice === 'obtuse') {
    angleDeg = pick(OBTUSE_ANGLES_B1_1);
    correctLabel = 'Tup';
    ruleStep = `Pošto važi [[90° < ${angleDeg}° < 180°]], ovaj ugao je tup.`;
  } else {
    angleDeg = 180;
    correctLabel = 'Opružen';
    ruleStep = 'Pošto ugao iznosi tačno [[180°]] (kraci čine pravu), on je opružen ugao.';
  }

  const allKinds = [
    {
      valueKey: 'acute',
      label: 'Oštar',
      mistakeNote: `Oštar ugao je manji od [[90°]] (između [[0°]] i [[90°]]), a dati ugao ima [[${angleDeg}°]].`
    },
    {
      valueKey: 'right',
      label: 'Prav',
      mistakeNote: `Prav ugao iznosi tačno [[90°]], a dati ugao ima [[${angleDeg}°]].`
    },
    {
      valueKey: 'obtuse',
      label: 'Tup',
      mistakeNote: `Tup ugao je veći od [[90°]] i manji od [[180°]], a dati ugao ima [[${angleDeg}°]].`
    },
    {
      valueKey: 'straight',
      label: 'Opružen',
      mistakeNote: `Opružen ugao iznosi tačno [[180°]] (njegovi kraci čine pravu), a dati ugao ima [[${angleDeg}°]].`
    }
  ];

  const correctEntry = allKinds.find((k) => k.valueKey === kindChoice);
  const distractors = allKinds.filter((k) => k.valueKey !== kindChoice);

  const { options, correctOptionId } = buildMc4Options(
    { label: correctEntry.label, valueKey: correctEntry.valueKey },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_1, 'GEO-B1-1'),
    topicId: TOPIC_1,
    archetype: 'GEO-B1-1',
    kind: 'mc4',
    prompt: `Na slici je prikazan ugao čija je mera [[${angleDeg}°]]. Koje vrste je ovaj ugao?`,
    visual: {
      type: 'geo-angle',
      mode: 'single',
      angleDeg,
      showUnknown: false
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Uporedi datu meru ugla sa pravim uglom ([[90°]]) i opruženim uglom ([[180°]]).',
    steps: [
      'Podsetimo se podela uglova: oštar je manji od [[90°]], prav je tačno [[90°]], tup je između [[90°]] i [[180°]], a opružen je tačno [[180°]].',
      ruleStep,
      `Tačan odgovor je: ${correctLabel}.`
    ]
  };
}

const SUPP_ANGLES_B1_2 = [
  25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85,
  95, 100, 105, 110, 115, 120, 125, 130, 135, 140, 145, 150, 155
];

// GEO-B1-2 (num, unit: '°'): Uporedni uglovi
function genGeoB1_2() {
  const a = pick(SUPP_ANGLES_B1_2);
  const ans = 180 - a;

  return {
    id: nextTaskId(TOPIC_1, 'GEO-B1-2'),
    topicId: TOPIC_1,
    archetype: 'GEO-B1-2',
    kind: 'num',
    prompt: `Uglovi [[α]] i [[β]] na slici su uporedni. Ako je [[α = ${a}°]], izračunaj meru ugla [[β]].`,
    visual: {
      type: 'geo-angle',
      mode: 'supplementary',
      angleDeg: a,
      knownLabel: 'α',
      unknownLabel: 'β',
      showUnknown: true
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${ans}°]]`,
      numericValue: ans,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Dva uporedna ugla zajedno čine opružen ugao, pa je njihov zbir uvek [[180°]].',
    steps: [
      'Uporedni uglovi su suplementni, što znači da je [[α + β = 180°]].',
      `Zamenimo datu vrednost [[α = ${a}°]]: [[${a}° + β = 180°]].`,
      `Oduzimanjem dobijamo: [[β = 180° − ${a}° = ${ans}°]].`
    ]
  };
}

// Bez 45°, 60°, 90°, 120°, 135° — zagarantovano 0 poklapanja distraktora
const VERTICAL_ANGLES_B1_3 = [35, 40, 50, 55, 65, 70, 75, 110, 115, 125, 130, 140, 145];

// GEO-B1-3 (mc4): Unakrsni uglovi
function genGeoB1_3() {
  const a = pick(VERTICAL_ANGLES_B1_3);
  const supp = 180 - a;
  const diff90 = Math.abs(90 - a);
  const thirdDistractor = a < 90 ? 2 * a : 360 - 2 * a;

  const thirdNote =
    a < 90
      ? `[[${thirdDistractor}°]] je dvostruka mera ugla [[α]] ([[2 · ${a}°]]), ali unakrsni uglovi su jednaki, pa je [[β = ${a}°]].`
      : `[[${thirdDistractor}°]] je zbir oba susedna oštra ugla ([[360° − 2 · ${a}°]]), a traži se samo unakrsni ugao [[β = ${a}°]].`;

  const distractors = [
    {
      label: `[[${supp}°]]`,
      valueKey: supp,
      mistakeNote: `[[${supp}°]] je mera uporednog (susednog) ugla ([[180° − ${a}°]]), a uglovi [[α]] i [[β]] na slici su unakrsni i jednaki.`
    },
    {
      label: `[[${diff90}°]]`,
      valueKey: diff90,
      mistakeNote: `Unakrsni uglovi se ne dopunjuju do [[90°]] — oni su međusobno jednaki, pa je [[β = α = ${a}°]].`
    },
    {
      label: `[[${thirdDistractor}°]]`,
      valueKey: thirdDistractor,
      mistakeNote: thirdNote
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${a}°]]`, valueKey: a },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_1, 'GEO-B1-3'),
    topicId: TOPIC_1,
    archetype: 'GEO-B1-3',
    kind: 'mc4',
    prompt: `Dve prave na slici se seku, pri čemu je [[α = ${a}°]]. Kolika je mera unakrsnog ugla [[β]]?`,
    visual: {
      type: 'geo-angle',
      mode: 'vertical',
      angleDeg: a,
      knownLabel: 'α',
      unknownLabel: 'β',
      showUnknown: true
    },
    options,
    correctOptionId,
    answer: {
      display: `[[${a}°]]`,
      numericValue: a,
      unit: '°'
    },
    inputPlaceholder: '',
    hint: 'Unakrsni uglovi leže jedan naspram drugog u preseku dve prave i uvek su jednaki.',
    steps: [
      'Uglovi [[α]] i [[β]] su unakrsni uglovi jer su kraci jednog ugla produžeci krakova drugog.',
      'Svaka dva unakrsna ugla su jednaka: [[β = α]].',
      `Zato je [[β = ${a}°]].`
    ]
  };
}

const PARALLEL_ANGLES_B1_4 = [35, 40, 45, 50, 55, 60, 65, 70];

// GEO-B1-4 (num, unit: '°'): Uglovi na paralelnim pravama a ∥ b
function genGeoB1_4() {
  const a = pick(PARALLEL_ANGLES_B1_4);
  const variant = pick(['corresponding', 'alternate', 'cointerior']);

  let ans;
  let prompt;
  let hint;
  let steps;

  if (variant === 'corresponding') {
    ans = a;
    prompt = `Prave [[a]] i [[b]] na slici su paralelne ([[a ∥ b]]), a seče ih prava [[s]]. Ako je [[α = ${a}°]], izračunaj meru saglasnog ugla [[β]].`;
    hint = 'Saglasni uglovi koje gradi sečica sa paralelnim pravama uvek su jednaki.';
    steps = [
      'Pošto važi [[a ∥ b]], saglasni uglovi [[α]] i [[β]] su jednaki.',
      `Zato je [[β = α = ${a}°]].`
    ];
  } else if (variant === 'alternate') {
    ans = a;
    prompt = `Prave [[a]] i [[b]] na slici su paralelne ([[a ∥ b]]), a seče ih prava [[s]]. Ako je [[α = ${a}°]], izračunaj meru naizmeničnog ugla [[β]].`;
    hint = 'Naizmenični uglovi koje gradi sečica sa paralelnim pravama uvek su jednaki.';
    steps = [
      'Pošto važi [[a ∥ b]], naizmenični uglovi [[α]] i [[β]] su jednaki.',
      `Zato je [[β = α = ${a}°]].`
    ];
  } else {
    ans = 180 - a;
    prompt = `Prave [[a]] i [[b]] na slici su paralelne ([[a ∥ b]]), a seče ih prava [[s]]. Uglovi [[α]] i [[β]] su unutrašnji uglovi sa iste strane sečice. Ako je [[α = ${a}°]], izračunaj meru ugla [[β]].`;
    hint = 'Unutrašnji uglovi sa iste strane sečice paralelnih pravih su suplementni — njihov zbir je [[180°]].';
    steps = [
      'Pošto su prave paralelne ([[a ∥ b]]), unutrašnji uglovi sa iste strane sečice dopunjuju se do [[180°]]: [[α + β = 180°]].',
      `Zamenimo [[α = ${a}°]]: [[${a}° + β = 180°]].`,
      `Dobijamo [[β = 180° − ${a}° = ${ans}°]].`
    ];
  }

  return {
    id: nextTaskId(TOPIC_1, 'GEO-B1-4'),
    topicId: TOPIC_1,
    archetype: 'GEO-B1-4',
    kind: 'num',
    prompt,
    visual: {
      type: 'geo-angle',
      mode: 'parallel',
      angleDeg: a,
      variant,
      knownLabel: 'α',
      unknownLabel: 'β',
      showUnknown: true
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${ans}°]]`,
      numericValue: ans,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    hint,
    steps
  };
}

/* ============================================================================
 * TEMA 2 (geometrija:basic:2)
 * Osnovne osobine trougla i četvorougla
 * ============================================================================ */

const TOPIC_2 = 'geometrija:basic:2';

const RIGHT_ACUTE_B2_1 = [25, 30, 35, 40, 50, 55, 60, 65];
const ISOSCELES_BASE_B2_1 = [35, 40, 50, 55, 65, 70, 75];

const ANGLE_META_TRI = {
  a: { sym: 'α', vertex: 'A' },
  b: { sym: 'β', vertex: 'B' },
  c: { sym: 'γ', vertex: 'C' }
};

// GEO-B2-1 (num, unit: '°'): Zbir uglova trougla (opšti, pravougli, jednakokraki oba smera)
function genGeoB2_1() {
  const shape = pick(['triangle-general', 'triangle-right', 'triangle-isosceles']);

  if (shape === 'triangle-general') {
    let a = 50;
    let b = 60;
    let c = 70;
    for (let tries = 0; tries < 50; tries += 1) {
      const ca = randInt(6, 17) * 5; // 30..85
      const cb = randInt(6, 17) * 5; // 30..85
      const cc = 180 - ca - cb;
      if (cc >= 25 && cc <= 115 && ca !== cb && cb !== cc && ca !== cc && ca !== 90 && cb !== 90 && cc !== 90) {
        a = ca;
        b = cb;
        c = cc;
        break;
      }
    }

    const angles = { a, b, c };
    const unknownKey = pick(['a', 'b', 'c']);
    const knownKeys = ['a', 'b', 'c'].filter((k) => k !== unknownKey);
    const k1 = knownKeys[0];
    const k2 = knownKeys[1];
    const sumKnown = angles[k1] + angles[k2];
    const ans = angles[unknownKey];

    return {
      id: nextTaskId(TOPIC_2, 'GEO-B2-1'),
      topicId: TOPIC_2,
      archetype: 'GEO-B2-1',
      kind: 'num',
      prompt: `U trouglu [[ABC]] na slici poznata su dva unutrašnja ugla: [[${ANGLE_META_TRI[k1].sym} = ${angles[k1]}°]] i [[${ANGLE_META_TRI[k2].sym} = ${angles[k2]}°]]. Izračunaj meru ugla [[${ANGLE_META_TRI[unknownKey].sym}]].`,
      visual: {
        type: 'geo-polygon',
        shape: 'triangle-general',
        angles,
        unknownKey,
        showMarkings: true
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${ans}°]]`,
        numericValue: ans,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Zbir sva tri unutrašnja ugla svakog trougla uvek iznosi [[180°]].',
      steps: [
        'Zbir unutrašnjih uglova trougla je [[α + β + γ = 180°]].',
        `Saberemo dva poznata ugla: [[${angles[k1]}° + ${angles[k2]}° = ${sumKnown}°]].`,
        `Oduzmemo njihov zbir od [[180°]]: [[${ANGLE_META_TRI[unknownKey].sym} = 180° − ${sumKnown}° = ${ans}°]].`
      ]
    };
  }

  if (shape === 'triangle-right') {
    const a = pick(RIGHT_ACUTE_B2_1);
    const b = 90 - a;
    const angles = { a, b, c: 90 };
    const unknownKey = pick(['a', 'b']);
    const knownKey = unknownKey === 'a' ? 'b' : 'a';
    const knownVal = angles[knownKey];
    const ans = angles[unknownKey];

    return {
      id: nextTaskId(TOPIC_2, 'GEO-B2-1'),
      topicId: TOPIC_2,
      archetype: 'GEO-B2-1',
      kind: 'num',
      prompt: `Trougao [[ABC]] na slici je pravougli sa pravim uglom kod temena [[C]] ([[γ = 90°]]). Ako je [[${ANGLE_META_TRI[knownKey].sym} = ${knownVal}°]], izračunaj meru oštrog ugla [[${ANGLE_META_TRI[unknownKey].sym}]].`,
      visual: {
        type: 'geo-polygon',
        shape: 'triangle-right',
        angles,
        unknownKey,
        showMarkings: true
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${ans}°]]`,
        numericValue: ans,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'U pravouglom trouglu zbir dva oštra ugla uvek iznosi [[90°]].',
      steps: [
        'Pošto je [[γ = 90°]], zbir preostala dva oštra ugla iznosi [[α + β = 180° − 90° = 90°]].',
        `Zamenimo [[${ANGLE_META_TRI[knownKey].sym} = ${knownVal}°]]: [[${ANGLE_META_TRI[unknownKey].sym} = 90° − ${knownVal}° = ${ans}°]].`
      ]
    };
  }

  // triangle-isosceles: AC = BC -> uglovi na osnovici α = β, pri vrhu γ = 180° − 2α
  const base = pick(ISOSCELES_BASE_B2_1);
  const apex = 180 - 2 * base;
  const angles = { a: base, b: base, c: apex };
  const findApex = Math.random() < 0.5;

  if (findApex) {
    return {
      id: nextTaskId(TOPIC_2, 'GEO-B2-1'),
      topicId: TOPIC_2,
      archetype: 'GEO-B2-1',
      kind: 'num',
      prompt: `Trougao [[ABC]] na slici je jednakokraki sa jednakim kracima [[AC = BC]]. Ako je ugao na osnovici [[α = ${base}°]], izračunaj meru ugla pri vrhu [[γ]].`,
      visual: {
        type: 'geo-polygon',
        shape: 'triangle-isosceles',
        angles,
        unknownKey: 'c',
        showMarkings: true
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${apex}°]]`,
        numericValue: apex,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'U jednakokrakom trouglu uglovi na osnovici su jednaki ([[α = β]]), a zbir svih uglova je [[180°]].',
      steps: [
        `Pošto je [[AC = BC]], uglovi na osnovici su jednaki: [[α = β = ${base}°]].`,
        `Njihov zbir je [[${base}° + ${base}° = ${2 * base}°]].`,
        `Ugao pri vrhu je [[γ = 180° − ${2 * base}° = ${apex}°]].`
      ]
    };
  }

  const diffApex = 180 - apex;
  return {
    id: nextTaskId(TOPIC_2, 'GEO-B2-1'),
    topicId: TOPIC_2,
    archetype: 'GEO-B2-1',
    kind: 'num',
    prompt: `Trougao [[ABC]] na slici je jednakokraki sa jednakim kracima [[AC = BC]]. Ako je ugao pri vrhu [[γ = ${apex}°]], izračunaj meru ugla na osnovici [[α]].`,
    visual: {
      type: 'geo-polygon',
      shape: 'triangle-isosceles',
      angles,
      unknownKey: 'a',
      showMarkings: true
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${base}°]]`,
      numericValue: base,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Prvo oduzmi ugao pri vrhu [[γ]] od [[180°]], pa dobijenu vrednost podeli sa [[2]] jer su uglovi na osnovici jednaki.',
    steps: [
      'Pošto je [[AC = BC]], uglovi na osnovici su jednaki ([[α = β]]), pa važi [[2 · α + γ = 180°]].',
      `Oduzmemo ugao pri vrhu od [[180°]]: [[2 · α = 180° − ${apex}° = ${diffApex}°]].`,
      `Podelimo sa [[2]]: [[α = ${diffApex}° : 2 = ${base}°]].`
    ]
  };
}

// Bez Pitagorinih trojki, svaka zadovoljava nejednakost trougla (a + b > c)
const ISOSCELES_SIDE_PAIRS = [
  [5, 6], [5, 8], [6, 4], [6, 8], [7, 5], [7, 10],
  [8, 6], [8, 10], [9, 6], [9, 12], [10, 8], [10, 12]
];

const SCALENE_NON_PYTH_TRIPLES = [
  [4, 5, 6], [4, 5, 7], [4, 6, 7], [4, 6, 8],
  [5, 6, 8], [5, 7, 9], [5, 8, 10], [6, 7, 9],
  [6, 8, 11], [6, 9, 11], [7, 8, 10], [7, 9, 12],
  [7, 10, 12], [8, 9, 11], [8, 10, 13], [9, 10, 12]
];

const ACUTE_SCALENE_ANGLES = [
  [50, 60, 70], [45, 65, 70], [40, 65, 75], [55, 60, 65],
  [35, 70, 75], [45, 55, 80], [40, 60, 80], [35, 65, 80],
  [50, 55, 75], [30, 70, 80]
];

const RIGHT_SCALENE_ANGLES = [
  [20, 70, 90], [25, 65, 90], [30, 60, 90], [35, 55, 90], [40, 50, 90]
];

const OBTUSE_SCALENE_ANGLES = [
  [25, 35, 120], [20, 45, 115], [30, 40, 110], [25, 50, 105],
  [35, 45, 100], [20, 35, 125], [15, 35, 130], [30, 50, 100]
];

// GEO-B2-2 (mc4): Vrste trouglova (prema stranicama sa slikom | prema uglovima bez slike)
function genGeoB2_2() {
  const bySides = Math.random() < 0.5;

  if (bySides) {
    const kind = pick(['equilateral', 'isosceles', 'scalene']);
    let sides;
    let correctLabel;
    let reasonStep;

    if (kind === 'equilateral') {
      const s = randInt(4, 12);
      sides = [s, s, s];
      correctLabel = 'Jednakostranični';
      reasonStep = `Sve tri stranice imaju istu dužinu ([[${s} cm]]), pa je trougao jednakostranični.`;
    } else if (kind === 'isosceles') {
      const [leg, base] = pick(ISOSCELES_SIDE_PAIRS);
      sides = shuffle([leg, leg, base]);
      correctLabel = 'Jednakokraki';
      reasonStep = `Dve stranice imaju istu dužinu ([[${leg} cm]]), dok je treća različita ([[${base} cm]]), pa je trougao jednakokraki.`;
    } else {
      sides = shuffle(pick(SCALENE_NON_PYTH_TRIPLES));
      correctLabel = 'Raznostranični';
      reasonStep = `Sve tri stranice imaju različite dužine ([[${sides[0]} cm]], [[${sides[1]} cm]] i [[${sides[2]} cm]]), pa je trougao raznostranični.`;
    }

    const [s1, s2, s3] = sides;
    const allOpts = [
      {
        valueKey: 'equilateral',
        label: 'Jednakostranični',
        mistakeNote: 'Jednakostranični trougao mora imati sve tri stranice jednake dužine.'
      },
      {
        valueKey: 'isosceles',
        label: 'Jednakokraki',
        mistakeNote:
          kind === 'equilateral'
            ? `Ovaj trougao ima sve tri stranice jednake ([[${s1} cm]]), pa je najprecizniji naziv jednakostranični trougao.`
            : 'Jednakokraki trougao ima najmanje dve stranice jednake dužine, a ovde su sve tri stranice različite.'
      },
      {
        valueKey: 'scalene',
        label: 'Raznostranični',
        mistakeNote: 'Raznostranični trougao ima sve tri stranice različitih dužina.'
      },
      {
        valueKey: 'right',
        label: 'Pravougli',
        mistakeNote:
          '„Pravougli“ je podela trouglova prema uglovima, a osim toga za date stranice ne važi Pitagorina teorema (trougao nema prav ugao).'
      }
    ];

    const correctEntry = allOpts.find((o) => o.valueKey === kind);
    const distractors = allOpts.filter((o) => o.valueKey !== kind);
    const { options, correctOptionId } = buildMc4Options(
      { label: correctEntry.label, valueKey: correctEntry.valueKey },
      distractors
    );

    return {
      id: nextTaskId(TOPIC_2, 'GEO-B2-2'),
      topicId: TOPIC_2,
      archetype: 'GEO-B2-2',
      kind: 'mc4',
      prompt: `Stranice trougla prikazanog na slici imaju dužine [[${s1} cm]], [[${s2} cm]] i [[${s3} cm]]. Koje vrste je ovaj trougao prema dužinama stranica?`,
      visual: {
        type: 'geo-polygon',
        shape: 'triangle-sides',
        sides: [s1, s2, s3],
        showMarkings: false
      },
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: null,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Uporedi dužine sve tri stranice: da li su sve tri jednake, dve jednake ili sve tri različite?',
      steps: [
        `Date dužine stranica su [[${s1} cm]], [[${s2} cm]] i [[${s3} cm]].`,
        reasonStep,
        `Tačan odgovor je: ${correctLabel}.`
      ]
    };
  }

  // Podvarijanta: prema uglovima (visual: null da slika ne otkrije vrstu ugla!)
  const angleKind = pick(['acute', 'right', 'obtuse']);
  let g1;
  let g2;
  let g3;
  let correctLabel;
  let classifyStep;

  if (angleKind === 'acute') {
    const triple = shuffle(pick(ACUTE_SCALENE_ANGLES));
    [g1, g2, g3] = triple;
    correctLabel = 'Oštrougli';
    classifyStep = `Sva tri ugla ([[${g1}°]], [[${g2}°]] i [[${g3}°]]) manja su od [[90°]], pa je trougao oštrougli.`;
  } else if (angleKind === 'right') {
    const [a1, a2] = pick(RIGHT_SCALENE_ANGLES);
    const pair = shuffle([a1, a2]);
    g1 = pair[0];
    g2 = pair[1];
    g3 = 90;
    correctLabel = 'Pravougli';
    classifyStep = 'Pošto je treći ugao tačno [[90°]], trougao je pravougli.';
  } else {
    const [a1, a2, obt] = pick(OBTUSE_SCALENE_ANGLES);
    if (Math.random() < 0.7) {
      const pair = shuffle([a1, a2]);
      g1 = pair[0];
      g2 = pair[1];
      g3 = obt;
    } else {
      const pair = shuffle([obt, pick([a1, a2])]);
      g1 = pair[0];
      g2 = pair[1];
      g3 = 180 - g1 - g2;
    }
    correctLabel = 'Tupougli';
    const maxAngle = Math.max(g1, g2, g3);
    classifyStep = `Trougao ima jedan tup ugao ([[${maxAngle}° > 90°]]), pa je tupougli.`;
  }

  const sumTwo = g1 + g2;
  const allOpts = [
    {
      valueKey: 'acute',
      label: 'Oštrougli',
      mistakeNote: `Oštrougli trougao mora imati sva tri ugla manja od [[90°]], a ovde uglovi iznose [[${g1}°]], [[${g2}°]] i [[${g3}°]].`
    },
    {
      valueKey: 'right',
      label: 'Pravougli',
      mistakeNote: `Pravougli trougao ima jedan ugao od tačno [[90°]], a ovde uglovi iznose [[${g1}°]], [[${g2}°]] i [[${g3}°]].`
    },
    {
      valueKey: 'obtuse',
      label: 'Tupougli',
      mistakeNote: `Tupougli trougao ima jedan ugao veći od [[90°]], a ovde uglovi iznose [[${g1}°]], [[${g2}°]] i [[${g3}°]].`
    },
    {
      valueKey: 'equilateral',
      label: 'Jednakostranični',
      mistakeNote: 'Jednakostranični trougao ima sva tri ugla jednaka po [[60°]], što ovde nije slučaj.'
    }
  ];

  const correctEntry = allOpts.find((o) => o.valueKey === angleKind);
  const distractors = allOpts.filter((o) => o.valueKey !== angleKind);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctEntry.label, valueKey: correctEntry.valueKey },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_2, 'GEO-B2-2'),
    topicId: TOPIC_2,
    archetype: 'GEO-B2-2',
    kind: 'mc4',
    prompt: `Dva unutrašnja ugla jednog trougla iznose [[${g1}°]] i [[${g2}°]]. Koje vrste je taj trougao prema veličini uglova?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Prvo izračunaj treći ugao trougla pomoću zbira [[180°]], pa proveri da li je najveći ugao manji, jednak ili veći od [[90°]].',
    steps: [
      `Izračunamo treći ugao: [[180° − (${g1}° + ${g2}°) = 180° − ${sumTwo}° = ${g3}°]].`,
      classifyStep,
      `Tačan odgovor je: ${correctLabel}.`
    ]
  };
}

// GEO-B2-3 (mc4): Prepoznavanje četvorouglova po osobinama i oznakama (5 vizuelnih + 1 dijagonale pravougaonika)
const QUAD_SCENARIOS_B2_3 = [
  {
    key: 'rhombus',
    shape: 'rhombus',
    prompt:
      'Četvorougao na slici ima sve četiri stranice jednake dužine, a njegovi uglovi nisu pravi. Kako se naziva ovaj četvorougao?',
    correct: { label: 'Romb', valueKey: 'rhombus' },
    distractors: [
      {
        label: 'Kvadrat',
        valueKey: 'square',
        mistakeNote: 'Kvadrat osim četiri jednake stranice mora imati i sva četiri prava ugla.'
      },
      {
        label: 'Pravougaonik',
        valueKey: 'rectangle',
        mistakeNote: 'Pravougaonik ima sva četiri prava ugla, što ovde nije slučaj.'
      },
      {
        label: 'Trapez',
        valueKey: 'trapezoid',
        mistakeNote: 'Trapez ima tačno jedan par paralelnih stranica, dok figura na slici ima sve četiri stranice jednake (dva para paralelnih stranica).'
      }
    ],
    hint: 'Obrati pažnju na oznake: sve četiri stranice su jednake, ali uglovi nisu [[90°]].',
    steps: [
      'Četvorougao sa slike ima sve četiri stranice jednake dužine.',
      'Pošto mu uglovi nisu pravi, to nije kvadrat već romb.',
      'Tačan odgovor je: Romb.'
    ]
  },
  {
    key: 'trapezoid',
    shape: 'trapezoid',
    prompt:
      'Četvorougao na slici ima tačno jedan par paralelnih stranica. Kako se naziva ovaj četvorougao?',
    correct: { label: 'Trapez', valueKey: 'trapezoid' },
    distractors: [
      {
        label: 'Paralelogram',
        valueKey: 'parallelogram',
        mistakeNote: 'Paralelogram ima dva para paralelnih stranica, a četvorougao na slici ima samo jedan par.'
      },
      {
        label: 'Romb',
        valueKey: 'rhombus',
        mistakeNote: 'Romb ima dva para paralelnih stranica i sve četiri stranice jednake dužine.'
      },
      {
        label: 'Pravougaonik',
        valueKey: 'rectangle',
        mistakeNote: 'Pravougaonik ima dva para paralelnih stranica i četiri prava ugla.'
      }
    ],
    hint: 'Prebroj koliko parova paralelnih stranica je označeno na slici.',
    steps: [
      'Na slici su paralelne samo dve naspramne stranice (osnovice), dok druge dve nisu paralelne.',
      'Četvorougao koji ima jedan par paralelnih stranica naziva se trapez.',
      'Tačan odgovor je: Trapez.'
    ]
  },
  {
    key: 'rectangle',
    shape: 'rectangle',
    prompt:
      'Četvorougao na slici ima sva četiri ugla prava, a susedne stranice mu nisu jednake dužine. Kako se naziva ovaj četvorougao?',
    correct: { label: 'Pravougaonik', valueKey: 'rectangle' },
    distractors: [
      {
        label: 'Kvadrat',
        valueKey: 'square',
        mistakeNote: 'Kvadrat ima sve četiri stranice jednake dužine, a ovde su susedne stranice različite.'
      },
      {
        label: 'Romb',
        valueKey: 'rhombus',
        mistakeNote: 'Romb ima sve četiri stranice jednake dužine, što ovde nije ispunjeno.'
      },
      {
        label: 'Trapez',
        valueKey: 'trapezoid',
        mistakeNote: 'Figura na slici ima dva para paralelnih stranica i sva četiri prava ugla — to je pravougaonik.'
      }
    ],
    hint: 'Pogledaj oznake pravih uglova i uporedi dužine susednih stranica.',
    steps: [
      'Sva četiri ugla četvorougla iznose [[90°]], a naspramne stranice su jednake.',
      'Pošto susedne stranice nisu jednake dužine, to je pravougaonik (koji nije kvadrat).',
      'Tačan odgovor je: Pravougaonik.'
    ]
  },
  {
    key: 'square',
    shape: 'square',
    prompt:
      'Koji od ponuđenih četvorouglova UVEK ima i sve četiri stranice jednake dužine i sva četiri ugla prava (kao figura na slici)?',
    correct: { label: 'Kvadrat', valueKey: 'square' },
    distractors: [
      {
        label: 'Romb',
        valueKey: 'rhombus',
        mistakeNote: 'Romb uvek ima četiri jednake stranice, ali njegovi uglovi ne moraju biti pravi.'
      },
      {
        label: 'Pravougaonik',
        valueKey: 'rectangle',
        mistakeNote: 'Pravougaonik uvek ima četiri prava ugla, ali njegove susedne stranice ne moraju biti jednake.'
      },
      {
        label: 'Trapez',
        valueKey: 'trapezoid',
        mistakeNote: 'Trapez u opštem slučaju nema ni četiri jednake stranice ni četiri prava ugla.'
      }
    ],
    hint: 'Tražimo četvorougao koji spaja osobine i pravougaonika (svi uglovi [[90°]]) i romba (sve stranice jednake).',
    steps: [
      'Na slici su označene četiri jednake stranice i četiri prava ugla ([[90°]]).',
      'Jedini četvorougao koji po definiciji uvek ima obe ove osobine jeste kvadrat.',
      'Tačan odgovor je: Kvadrat.'
    ]
  },
  {
    key: 'parallelogram',
    shape: 'parallelogram',
    prompt:
      'Četvorougao na slici ima dva para paralelnih stranica, njegove susedne stranice nisu jednake, a uglovi mu nisu pravi. Kako se naziva ovaj četvorougao?',
    correct: { label: 'Paralelogram', valueKey: 'parallelogram' },
    distractors: [
      {
        label: 'Pravougaonik',
        valueKey: 'rectangle',
        mistakeNote: 'Pravougaonik mora imati sve uglove prave ([[90°]]), a ovde uglovi nisu pravi.'
      },
      {
        label: 'Romb',
        valueKey: 'rhombus',
        mistakeNote: 'Romb mora imati sve četiri stranice jednake dužine, a ovde susedne stranice nisu jednake.'
      },
      {
        label: 'Kvadrat',
        valueKey: 'square',
        mistakeNote: 'Kvadrat ima i sve četiri jednake stranice i sve prave uglove.'
      }
    ],
    hint: 'Četvorougao sa dva para paralelnih stranica bez dodatnih ograničenja na prave uglove ili jednake susedne stranice.',
    steps: [
      'Naspramne stranice četvorougla su paralelne i jednake (dva para paralelnih stranica).',
      'Pošto uglovi nisu pravi i susedne stranice nisu jednake, to je opšti paralelogram.',
      'Tačan odgovor je: Paralelogram.'
    ]
  },
  {
    key: 'rectangle-diagonals',
    shape: 'rectangle',
    prompt:
      'Koja tvrdnja je tačna za dijagonale svakog pravougaonika (prikazanog na slici)?',
    correct: {
      label: 'Jednake su dužine i međusobno se polove',
      valueKey: 'rect-diag-correct'
    },
    distractors: [
      {
        label: 'Uvek se seku pod pravim uglom',
        valueKey: 'rect-diag-perp',
        mistakeNote: 'Dijagonale pravougaonika seku se pod pravim uglom samo kada je pravougaonik kvadrat.'
      },
      {
        label: 'Uvek polove unutrašnje uglove pravougaonika',
        valueKey: 'rect-diag-bisect-angle',
        mistakeNote: 'Dijagonale polove unutrašnje uglove kod romba i kvadrata, ali ne kod svakog pravougaonika.'
      },
      {
        label: 'Različite su dužine i ne seku se u sredini',
        valueKey: 'rect-diag-unequal',
        mistakeNote: 'Pravougaonik je paralelogram čije su dijagonale jednake dužine i uzajamno se polove.'
      }
    ],
    hint: 'Pravougaonik je specijalan paralelogram — seti se šta važi za dužinu i tačku preseka njegovih dijagonala.',
    steps: [
      'Kao kod svakog paralelograma, dijagonale pravougaonika se međusobno polove.',
      'Pored toga, zbog pravih uglova, obe dijagonale pravougaonika su jednake dužine.',
      'Tačan odgovor je: Jednake su dužine i međusobno se polove.'
    ]
  }
];

function genGeoB2_3() {
  const sc = pick(QUAD_SCENARIOS_B2_3);
  const { options, correctOptionId } = buildMc4Options(sc.correct, sc.distractors);

  return {
    id: nextTaskId(TOPIC_2, 'GEO-B2-3'),
    topicId: TOPIC_2,
    archetype: 'GEO-B2-3',
    kind: 'mc4',
    prompt: sc.prompt,
    visual: {
      type: 'geo-polygon',
      shape: sc.shape,
      showMarkings: true
    },
    options,
    correctOptionId,
    answer: {
      display: sc.correct.label,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: sc.hint,
    steps: sc.steps
  };
}

const QUAD_ANGLE_POOL_B2_4 = [65, 70, 75, 80, 85, 95, 100, 105, 110, 115];
const PARA_ANGLE_POOL_B2_4 = [45, 50, 55, 60, 65, 70, 75, 80, 100, 105, 110, 115, 120, 125, 130, 135];

// GEO-B2-4 (num, unit: '°'): Zbir uglova četvorougla (360°) ili susedni ugao paralelograma (180°)
function genGeoB2_4() {
  const useParallelogram = Math.random() < 0.5;

  if (!useParallelogram) {
    let a = 80;
    let b = 95;
    let c = 110;
    let d = 75;

    for (let tries = 0; tries < 60; tries += 1) {
      const ca = pick(QUAD_ANGLE_POOL_B2_4);
      const cb = pick(QUAD_ANGLE_POOL_B2_4);
      const cc = pick(QUAD_ANGLE_POOL_B2_4);
      const cd = 360 - ca - cb - cc;
      if (cd >= 55 && cd <= 135 && !(ca === cc && cb === cd)) {
        a = ca;
        b = cb;
        c = cc;
        d = cd;
        break;
      }
    }

    const sum3 = a + b + c;
    return {
      id: nextTaskId(TOPIC_2, 'GEO-B2-4'),
      topicId: TOPIC_2,
      archetype: 'GEO-B2-4',
      kind: 'num',
      prompt: `Tri unutrašnja ugla konveksnog četvorougla [[ABCD]] na slici iznose [[α = ${a}°]], [[β = ${b}°]] i [[γ = ${c}°]]. Izračunaj meru četvrtog ugla [[δ]].`,
      visual: {
        type: 'geo-polygon',
        shape: 'quad-general',
        angles: { a, b, c, d },
        unknownKey: 'd',
        showMarkings: true
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${d}°]]`,
        numericValue: d,
        unit: '°'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Zbir sva četiri unutrašnja ugla svakog konveksnog četvorougla iznosi [[360°]].',
      steps: [
        'Zbir unutrašnjih uglova četvorougla je [[α + β + γ + δ = 360°]].',
        `Saberemo tri poznata ugla: [[${a}° + ${b}° + ${c}° = ${sum3}°]].`,
        `Oduzmemo od [[360°]]: [[δ = 360° − ${sum3}° = ${d}°]].`
      ]
    };
  }

  const a = pick(PARA_ANGLE_POOL_B2_4);
  const b = 180 - a;

  return {
    id: nextTaskId(TOPIC_2, 'GEO-B2-4'),
    topicId: TOPIC_2,
    archetype: 'GEO-B2-4',
    kind: 'num',
    prompt: `U paralelogramu [[ABCD]] na slici mera ugla kod temena [[A]] iznosi [[α = ${a}°]]. Izračunaj meru susednog ugla [[β]] kod temena [[B]].`,
    visual: {
      type: 'geo-polygon',
      shape: 'parallelogram',
      angles: { a, b, c: a, d: b },
      unknownKey: 'b',
      showMarkings: true
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${b}°]]`,
      numericValue: b,
      unit: '°'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Susedni uglovi na istoj stranici paralelograma su suplementni — njihov zbir je [[180°]].',
    steps: [
      'Kod svakog paralelograma zbir dva susedna ugla iznosi [[180°]]: [[α + β = 180°]].',
      `Zamenimo [[α = ${a}°]]: [[${a}° + β = 180°]].`,
      `Dobijamo [[β = 180° − ${a}° = ${b}°]].`
    ]
  };
}

/* ============================================================================
 * TEMA 3 (geometrija:basic:3)
 * Osna i centralna simetrija i translacija
 * ============================================================================ */

const TOPIC_3 = 'geometrija:basic:3';

const SYMMETRY_SHAPES_B3_1 = [
  {
    shape: 'rectangle',
    phrase: 'pravougaonik (koji nije kvadrat)',
    correct: { label: '[[2]]', valueKey: '2' },
    distractors: [
      {
        label: '[[4]]',
        valueKey: '4',
        mistakeNote:
          'Pažnja! Dijagonala pravougaonika koji nije kvadrat NIJE osa simetrije. Pravougaonik ima samo [[2]] ose simetrije — simetrale njegovih stranica.'
      },
      {
        label: '[[1]]',
        valueKey: '1',
        mistakeNote: 'Pravougaonik ima dve ose simetrije: jednu horizontalnu i jednu vertikalnu (kroz sredine naspramnih stranica).'
      },
      {
        label: '[[0]]',
        valueKey: '0',
        mistakeNote: 'Pravougaonik je osnosimetrična figura i ima [[2]] ose simetrije.'
      }
    ],
    hint: 'Zamisli presavijanje pravougaonika na pola — pazi da proveriš da li se temena poklapaju duž dijagonale!',
    steps: [
      'Prave koje prolaze kroz sredine naspramnih stranica dele pravougaonik na dva simetrična dela (to su [[2]] ose).',
      'Dijagonala pravougaonika (koji nije kvadrat) NIJE osa simetrije jer se pri presavijanju temena ne poklapaju.',
      'Dakle, pravougaonik ima tačno [[2]] ose simetrije.'
    ]
  },
  {
    shape: 'square',
    phrase: 'kvadrat',
    correct: { label: '[[4]]', valueKey: '4' },
    distractors: [
      {
        label: '[[2]]',
        valueKey: '2',
        mistakeNote: 'Kod kvadrata su ose simetrije ne samo simetrale stranica ([[2]]), već i obe njegove dijagonale (još [[2]]), ukupno [[4]].'
      },
      {
        label: '[[1]]',
        valueKey: '1',
        mistakeNote: 'Kvadrat ima [[4]] ose simetrije: dve kroz sredine stranica i dve duž dijagonala.'
      },
      {
        label: 'Beskonačno mnogo',
        valueKey: 'inf',
        mistakeNote: 'Beskonačno mnogo osa simetrije ima krug, dok kvadrat ima tačno [[4]] ose simetrije.'
      }
    ],
    hint: 'Proveri prave kroz sredine naspramnih stranica, ali i obe dijagonale kvadrata.',
    steps: [
      'Kvadrat ima [[2]] ose simetrije koje prolaze kroz sredine naspramnih stranica.',
      'Pošto su mu sve stranice jednake i uglovi pravi, obe njegove dijagonale su takođe ose simetrije (još [[2]]).',
      'Ukupno kvadrat ima [[2 + 2 = 4]] ose simetrije.'
    ]
  },
  {
    shape: 'equilateral-triangle',
    phrase: 'jednakostranični trougao',
    correct: { label: '[[3]]', valueKey: '3' },
    distractors: [
      {
        label: '[[1]]',
        valueKey: '1',
        mistakeNote: 'Jednu osu simetrije ima jednakokraki trougao koji nije jednakostranični; jednakostranični ima [[3]].'
      },
      {
        label: '[[2]]',
        valueKey: '2',
        mistakeNote: 'Kroz svako od tri temena jednakostraničnog trougla prolazi po jedna osa simetrije — ukupno [[3]].'
      },
      {
        label: '[[6]]',
        valueKey: '6',
        mistakeNote: 'Prava kroz teme i sredinu naspramne stranice je jedna ista osa — jednakostranični trougao ima [[3]] ose simetrije.'
      }
    ],
    hint: 'Svaka prava koja prolazi kroz jedno teme i sredinu naspramne stranice jeste osa simetrije.',
    steps: [
      'Jednakostranični trougao ima tri jednake stranice i tri jednaka ugla.',
      'Kroz svako teme i sredinu naspramne stranice prolazi po jedna osa simetrije.',
      'Zato jednakostranični trougao ima tačno [[3]] ose simetrije.'
    ]
  },
  {
    shape: 'isosceles-triangle',
    phrase: 'jednakokraki trougao (koji nije jednakostranični)',
    correct: { label: '[[1]]', valueKey: '1' },
    distractors: [
      {
        label: '[[2]]',
        valueKey: '2',
        mistakeNote: 'Samo prava koja prolazi kroz vrh između jednakih krakova i sredinu osnovice jeste osa simetrije — ukupno [[1]].'
      },
      {
        label: '[[3]]',
        valueKey: '3',
        mistakeNote: 'Tri ose simetrije ima jednakostranični trougao, a jednakokraki (koji nije jednakostranični) ima samo [[1]].'
      },
      {
        label: '[[0]]',
        valueKey: '0',
        mistakeNote: 'Jednakokraki trougao je osnosimetričan i ima [[1]] osu simetrije.'
      }
    ],
    hint: 'Pronađi pravu koja prolazi kroz vrh između dva jednaka kraka i sredinu osnovice.',
    steps: [
      'Simetrala osnovice jednakokrakog trougla prolazi kroz vrh naspram osnovice i deli trougao na dva podudarna, simetrična dela.',
      'Nijedna druga prava ne preslikava trougao u samog sebe jer osnovica nije jednaka kracima.',
      'Dakle, jednakokraki trougao (koji nije jednakostranični) ima tačno [[1]] osu simetrije.'
    ]
  },
  {
    shape: 'parallelogram',
    phrase: 'paralelogram (koji nije pravougaonik ni romb)',
    correct: { label: '[[0]]', valueKey: '0' },
    distractors: [
      {
        label: '[[2]]',
        valueKey: '2',
        mistakeNote:
          'Pažnja! Dijagonala opšteg paralelograma NIJE osa simetrije — pri presavijanju duž dijagonale temena se ne poklapaju. Opšti paralelogram ima [[0]] osa simetrije.'
      },
      {
        label: '[[1]]',
        valueKey: '1',
        mistakeNote:
          'Opšti paralelogram nema nijednu osu simetrije (ima centar simetrije, ali nije osnosimetričan).'
      },
      {
        label: '[[4]]',
        valueKey: '4',
        mistakeNote: 'Četiri ose simetrije ima kvadrat, dok opšti paralelogram ima [[0]] osa simetrije.'
      }
    ],
    hint: 'Pazi na čestu zamku: paralelogram jeste centralnosimetričan, ali proveri da li postoji prava duž koje se presavijanjem poklapa sa samim sobom!',
    steps: [
      'Ako opšti paralelogram presavijemo duž dijagonale, suprotna temena se NE poklapaju (dijagonala nije osa simetrije).',
      'Ni prave kroz sredine naspramnih stranica nisu ose simetrije jer su uglovi kosi.',
      'Dakle, opšti paralelogram ima [[0]] osa simetrije.'
    ]
  },
  {
    shape: 'rhombus',
    phrase: 'romb (koji nije kvadrat)',
    correct: { label: '[[2]]', valueKey: '2' },
    distractors: [
      {
        label: '[[4]]',
        valueKey: '4',
        mistakeNote: 'Romb koji nije kvadrat ima samo [[2]] ose simetrije (svoje dijagonale), a ne [[4]] kao kvadrat.'
      },
      {
        label: '[[0]]',
        valueKey: '0',
        mistakeNote: 'Opšti paralelogram ima [[0]] osa simetrije, ali kod romba su obe dijagonale ose simetrije ([[2]]).'
      },
      {
        label: '[[1]]',
        valueKey: '1',
        mistakeNote: 'Kod romba su i kraća i duža dijagonala ose simetrije — ukupno [[2]].'
      }
    ],
    hint: 'Razmisli o dijagonalama romba: one su normalne jedna na drugu i polove uglove romba.',
    steps: [
      'Kod romba su obe dijagonale ose simetrije jer se pri presavijanju duž svake dijagonale stranice i temena tačno poklapaju.',
      'Prave kroz sredine naspramnih stranica nisu ose simetrije jer uglovi romba nisu pravi.',
      'Zato romb (koji nije kvadrat) ima tačno [[2]] ose simetrije.'
    ]
  },
  {
    shape: 'isosceles-trapezoid',
    phrase: 'jednakokraki trapez',
    correct: { label: '[[1]]', valueKey: '1' },
    distractors: [
      {
        label: '[[2]]',
        valueKey: '2',
        mistakeNote: 'Osnovice trapeza su različitih dužina, pa prava paralelna osnovicama nije osa simetrije. Jednakokraki trapez ima samo [[1]] osu.'
      },
      {
        label: '[[0]]',
        valueKey: '0',
        mistakeNote: 'Jednakokraki trapez jeste osnosimetričan: prava kroz sredine obe osnovice jeste njegova osa simetrije ([[1]]).'
      },
      {
        label: '[[4]]',
        valueKey: '4',
        mistakeNote: 'Jednakokraki trapez ima samo [[1]] osu simetrije (zajedničku simetralu njegovih osnovica).'
      }
    ],
    hint: 'Proveri pravu koja spaja sredine gornje i donje osnovice.',
    steps: [
      'Zajednička simetrala dve osnovice deli jednakokraki trapez na dva simetrična dela.',
      'Pošto osnovice nisu jednake dužine, ne postoji druga osa simetrije.',
      'Dakle, jednakokraki trapez ima tačno [[1]] osu simetrije.'
    ]
  },
  {
    shape: 'circle',
    phrase: 'krug',
    correct: { label: 'Beskonačno mnogo', valueKey: 'inf' },
    distractors: [
      {
        label: '[[4]]',
        valueKey: '4',
        mistakeNote: 'Svaka prava koja prolazi kroz centar kruga (nosilac bilo kog prečnika) jeste osa simetrije — takvih pravih ima beskonačno mnogo.'
      },
      {
        label: '[[2]]',
        valueKey: '2',
        mistakeNote: 'Kroz centar kruga može se povući beskonačno mnogo različitih prečnika, pa krug ima beskonačno mnogo osa simetrije.'
      },
      {
        label: '[[0]]',
        valueKey: '0',
        mistakeNote: 'Krug je najpravilnija osnosimetrična figura i ima beskonačno mnogo osa simetrije.'
      }
    ],
    hint: 'Svaka prava koja prolazi kroz centar kruga deli ga na dva jednaka polukruga.',
    steps: [
      'Bilo koja prava koja prolazi kroz centar kruga jeste njegova osa simetrije.',
      'Kroz jednu tačku (centar kruga) prolazi beskonačno mnogo pravih.',
      'Dakle, krug ima beskonačno mnogo osa simetrije.'
    ]
  }
];

// GEO-B3-1 (mc4): Broj osa simetrije figure
function genGeoB3_1() {
  const item = pick(SYMMETRY_SHAPES_B3_1);
  const { options, correctOptionId } = buildMc4Options(item.correct, item.distractors);

  return {
    id: nextTaskId(TOPIC_3, 'GEO-B3-1'),
    topicId: TOPIC_3,
    archetype: 'GEO-B3-1',
    kind: 'mc4',
    prompt: `Koliko osa simetrije ima ${item.phrase} prikazan na slici?`,
    visual: {
      type: 'geo-symmetry-shape',
      shape: item.shape
    },
    options,
    correctOptionId,
    answer: {
      display: item.correct.label,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: item.hint,
    steps: item.steps
  };
}

const GRID_COLS = 10;
const GRID_ROWS = 8;

function inGridInterior(pt) {
  return pt && pt.x >= 1 && pt.x <= GRID_COLS - 1 && pt.y >= 1 && pt.y <= GRID_ROWS - 1;
}

function ptKey(pt) {
  return `${pt.x},${pt.y}`;
}

/**
 * Gradi 4 jedinstvena kandidata (tačan + 3 distraktora) na mreži 10×8, strogo u [1..9]×[1..7],
 * međusobno različita i različita od zabranjenih tačaka (npr. A i O).
 */
function buildGridCandidates(correctPt, preferredDistractors, forbiddenPts) {
  const used = new Set(forbiddenPts.map(ptKey));
  used.add(ptKey(correctPt));

  const pickedDistractors = [];
  for (const d of preferredDistractors) {
    if (pickedDistractors.length >= 3) break;
    if (!inGridInterior(d)) continue;
    const k = ptKey(d);
    if (used.has(k)) continue;
    used.add(k);
    pickedDistractors.push({ x: d.x, y: d.y, note: d.note });
  }

  // Deterministički fallback u okolini tačne tačke ako je neki preferirani ispao van granice
  const offsets = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
    [2, 0], [-2, 0], [0, 2], [0, -2]
  ];
  for (const [dx, dy] of offsets) {
    if (pickedDistractors.length >= 3) break;
    const cand = { x: correctPt.x + dx, y: correctPt.y + dy };
    if (!inGridInterior(cand)) continue;
    const k = ptKey(cand);
    if (used.has(k)) continue;
    used.add(k);
    pickedDistractors.push({
      x: cand.x,
      y: cand.y,
      note: 'Pažljivo prebroj kvadratiće na mreži u oba pravca da pronađeš tačan položaj slike.'
    });
  }

  const labels = shuffle(['M', 'N', 'P', 'Q']);
  const correctLabel = labels[0];
  const rawList = [
    { x: correctPt.x, y: correctPt.y, label: correctLabel, isCorrect: true, note: null },
    ...pickedDistractors.map((d, i) => ({
      x: d.x,
      y: d.y,
      label: labels[i + 1],
      isCorrect: false,
      note: d.note
    }))
  ];

  // Sortiraj po labeli (M, N, P, Q) za uredan prikaz u visual.candidates
  const candidates = rawList
    .slice()
    .sort((u, v) => u.label.localeCompare(v.label))
    .map(({ x, y, label }) => ({ x, y, label }));

  const correctEntry = { label: `Tačka [[${correctLabel}]]`, valueKey: correctLabel };
  const distractorOpts = rawList
    .filter((item) => !item.isCorrect)
    .map((item) => ({
      label: `Tačka [[${item.label}]]`,
      valueKey: item.label,
      mistakeNote: item.note.replace(/\{LBL\}/g, `[[${item.label}]]`)
    }));

  return { candidates, correctLabel, correctEntry, distractorOpts };
}

// GEO-B3-2 (mc4): Osnosimetrična ili centralnosimetrična slika tačke A na mreži 10×8
function genGeoB3_2() {
  const mode = pick(['axial', 'central']);

  if (mode === 'axial') {
    const orientation = pick(['v', 'h']);
    if (orientation === 'v') {
      const pos = 5;
      const ax = pick([2, 3, 4, 6, 7, 8]);
      const ay = pick([2, 3, 4, 5, 6]);
      const pointA = { x: ax, y: ay };
      const dist = Math.abs(pos - ax);
      const correctPt = { x: 2 * pos - ax, y: ay };
      const dir = correctPt.x > pos ? 1 : -1;

      const preferred = [
        {
          x: correctPt.x + dir,
          y: ay,
          note: `Tačka {LBL} je za jedno polje predaleko od ose [[s]] — slika mora biti na istom rastojanju od ose kao i tačka [[A]] (${fmtGridSteps(dist)}).`
        },
        {
          x: correctPt.x - dir,
          y: ay,
          note: `Tačka {LBL} je bliža osi [[s]] nego tačka [[A]] — obe moraju biti udaljene tačno ${fmtGridSteps(dist)} od ose.`
        },
        {
          x: correctPt.x,
          y: ay <= 4 ? ay + 1 : ay - 1,
          note: 'Osnosimetrična slika tačke u odnosu na vertikalnu osu [[s]] ostaje u istom horizontalnom redu kao tačka [[A]].'
        },
        {
          x: correctPt.x,
          y: 8 - ay,
          note: 'Osnosimetrična slika u odnosu na vertikalnu osu ne menja visinu tačke — ostaje na istoj horizontalnoj liniji kao [[A]].'
        }
      ];

      const { candidates, correctLabel, correctEntry, distractorOpts } = buildGridCandidates(
        correctPt,
        preferred,
        [pointA]
      );
      const { options, correctOptionId } = buildMc4Options(correctEntry, distractorOpts);

      return {
        id: nextTaskId(TOPIC_3, 'GEO-B3-2'),
        topicId: TOPIC_3,
        archetype: 'GEO-B3-2',
        kind: 'mc4',
        prompt:
          'Na kvadratnoj mreži data je tačka [[A]] i osa simetrije [[s]]. Koja od označenih tačaka je osnosimetrična slika tačke [[A]] u odnosu na pravu [[s]]?',
        visual: {
          type: 'geo-grid',
          mode: 'axial',
          cols: GRID_COLS,
          rows: GRID_ROWS,
          pointA,
          axis: { orientation: 'v', pos },
          candidates,
          correctLabel
        },
        options,
        correctOptionId,
        answer: {
          display: `Tačka [[${correctLabel}]]`,
          numericValue: null,
          unit: ''
        },
        inputPlaceholder: '',
        hint: 'Spusti normalu iz tačke [[A]] na osu [[s]] i na drugu stranu prenesi tačno isti broj kvadratića.',
        steps: [
          `Tačka [[A]] udaljena je od vertikalne ose [[s]] za ${fmtGridSteps(dist)}.`,
          `Sa druge strane ose [[s]], u istom redu i na rastojanju od ${fmtGridSteps(dist)}, nalazi se tačka [[${correctLabel}]].`,
          `Tačan odgovor je: Tačka [[${correctLabel}]].`
        ]
      };
    }

    // Horizontalna osa y = 4
    const pos = 4;
    const ax = pick([2, 3, 4, 5, 6, 7, 8]);
    const ay = pick([2, 3, 5, 6]);
    const pointA = { x: ax, y: ay };
    const dist = Math.abs(pos - ay);
    const correctPt = { x: ax, y: 2 * pos - ay };
    const dir = correctPt.y > pos ? 1 : -1;

    const preferred = [
      {
        x: ax,
        y: correctPt.y + dir,
        note: `Tačka {LBL} nije na istom rastojanju od ose [[s]] kao tačka [[A]] (${fmtGridSteps(dist)}).`
      },
      {
        x: ax,
        y: correctPt.y - dir,
        note: `Tačka {LBL} je bliža osi [[s]] nego tačka [[A]] — rastojanje mora biti jednako (${fmtGridSteps(dist)}).`
      },
      {
        x: ax <= 5 ? ax + 1 : ax - 1,
        y: correctPt.y,
        note: 'Osnosimetrična slika u odnosu na horizontalnu osu [[s]] ostaje u istoj vertikalnoj koloni kao tačka [[A]].'
      },
      {
        x: ax <= 5 ? ax + 2 : ax - 2,
        y: correctPt.y,
        note: 'Spuštanjem normale na horizontalnu osu [[s]] ostajemo na istoj vertikalnoj liniji kao tačka [[A]].'
      }
    ];

    const { candidates, correctLabel, correctEntry, distractorOpts } = buildGridCandidates(
      correctPt,
      preferred,
      [pointA]
    );
    const { options, correctOptionId } = buildMc4Options(correctEntry, distractorOpts);

    return {
      id: nextTaskId(TOPIC_3, 'GEO-B3-2'),
      topicId: TOPIC_3,
      archetype: 'GEO-B3-2',
      kind: 'mc4',
      prompt:
        'Na kvadratnoj mreži data je tačka [[A]] i osa simetrije [[s]]. Koja od označenih tačaka je osnosimetrična slika tačke [[A]] u odnosu na pravu [[s]]?',
      visual: {
        type: 'geo-grid',
        mode: 'axial',
        cols: GRID_COLS,
        rows: GRID_ROWS,
        pointA,
        axis: { orientation: 'h', pos },
        candidates,
        correctLabel
      },
      options,
      correctOptionId,
      answer: {
        display: `Tačka [[${correctLabel}]]`,
        numericValue: null,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Odmeri koliko polja ima vertikalno od tačke [[A]] do ose [[s]], pa isti broj polja prenesi na drugu stranu ose.',
      steps: [
        `Tačka [[A]] udaljena je od horizontalne ose [[s]] za ${fmtGridSteps(dist)}.`,
        `U istoj vertikalnoj koloni, na rastojanju od ${fmtGridSteps(dist)} sa druge strane ose [[s]], nalazi se tačka [[${correctLabel}]].`,
        `Tačan odgovor je: Tačka [[${correctLabel}]].`
      ]
    };
  }

  // Centralna simetrija u odnosu na O(5, 4)
  const centerO = { x: 5, y: 4 };
  const ax = pick([2, 3, 4, 6, 7, 8]);
  const ay = pick([2, 3, 5, 6]);
  const pointA = { x: ax, y: ay };
  const dx = centerO.x - ax; // ne-nula
  const dy = centerO.y - ay; // ne-nula
  const correctPt = { x: centerO.x + dx, y: centerO.y + dy };

  const horizWord = dx > 0 ? 'udesno' : 'ulevo';
  const vertWord = dy > 0 ? 'naviše' : 'naniže';

  const preferred = [
    {
      x: correctPt.x,
      y: ay,
      note: 'Tačka {LBL} je osnosimetrična slika tačke [[A]] u odnosu na vertikalnu pravu kroz [[O]], a ne centralnosimetrična slika.'
    },
    {
      x: ax,
      y: correctPt.y,
      note: 'Tačka {LBL} je osnosimetrična slika tačke [[A]] u odnosu na horizontalnu pravu kroz [[O]], a ne centralnosimetrična slika.'
    },
    {
      x: correctPt.x + Math.sign(dx),
      y: correctPt.y,
      note: 'Tačka [[O]] mora biti tačno na sredini duži između [[A]] i njene slike — proveri broj kvadratića od [[O]] do {LBL}.'
    },
    {
      x: correctPt.x,
      y: correctPt.y + Math.sign(dy),
      note: 'Tačka [[O]] mora biti tačno na sredini duži između [[A]] i njene slike — proveri vertikalni pomeraj od [[O]] do {LBL}.'
    }
  ];

  const { candidates, correctLabel, correctEntry, distractorOpts } = buildGridCandidates(
    correctPt,
    preferred,
    [pointA, centerO]
  );
  const { options, correctOptionId } = buildMc4Options(correctEntry, distractorOpts);

  return {
    id: nextTaskId(TOPIC_3, 'GEO-B3-2'),
    topicId: TOPIC_3,
    archetype: 'GEO-B3-2',
    kind: 'mc4',
    prompt:
      'Na kvadratnoj mreži data je tačka [[A]] i centar simetrije [[O]]. Koja od označenih tačaka je centralnosimetrična slika tačke [[A]] u odnosu na tačku [[O]]?',
    visual: {
      type: 'geo-grid',
      mode: 'central',
      cols: GRID_COLS,
      rows: GRID_ROWS,
      pointA,
      centerO,
      candidates,
      correctLabel
    },
    options,
    correctOptionId,
    answer: {
      display: `Tačka [[${correctLabel}]]`,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Odredi za koliko polja levo/desno i gore/dole ideš od [[A]] do [[O]], pa ponovi potpuno isti korak od [[O]] dalje.',
    steps: [
      `Od tačke [[A]] do centra [[O]] pomeramo se za ${fmtGridSteps(dx)} ${horizWord} i ${fmtGridSteps(dy)} ${vertWord}.`,
      `Ponovimo isti pomeraj počevši od [[O]] (${fmtGridSteps(dx)} ${horizWord} i ${fmtGridSteps(dy)} ${vertWord}) i stižemo u tačku [[${correctLabel}]].`,
      `Tačan odgovor je: Tačka [[${correctLabel}]].`
    ]
  };
}

// Asimetrični L-oblici u mreži 10×8 (nikad simetrični, jednoznačno razlikuju sva 4 preslikavanja!)
const L_SHAPE_VERTICAL = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 1 },
  { x: 1, y: 1 },
  { x: 1, y: 3 },
  { x: 0, y: 3 }
];

const L_SHAPE_HORIZONTAL = [
  { x: 0, y: 0 },
  { x: 3, y: 0 },
  { x: 3, y: 1 },
  { x: 1, y: 1 },
  { x: 1, y: 2 },
  { x: 0, y: 2 }
];

function shiftPolygon(poly, dx, dy) {
  return poly.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}

// GEO-B3-3 (mc4): Translacija tačke na mreži ili prepoznavanje izometrije (translacija / osna / centralna)
function genGeoB3_3() {
  const useTranslationPoint = Math.random() < 0.5;

  if (useTranslationPoint) {
    const dx = pick([-4, -3, -2, 2, 3, 4]);
    const dy = pick([-3, -2, -1, 1, 2, 3]);

    const minAx = Math.max(1, 1 - dx);
    const maxAx = Math.min(GRID_COLS - 1, GRID_COLS - 1 - dx);
    const minAy = Math.max(1, 1 - dy);
    const maxAy = Math.min(GRID_ROWS - 1, GRID_ROWS - 1 - dy);

    const ax = randInt(minAx, maxAx);
    const ay = randInt(minAy, maxAy);
    const pointA = { x: ax, y: ay };
    const correctPt = { x: ax + dx, y: ay + dy };

    const horizWord = dx > 0 ? 'udesno' : 'ulevo';
    const vertWord = dy > 0 ? 'naviše' : 'naniže';

    const preferred = [
      {
        x: ax + dx,
        y: ay - dy,
        note: `Proveri vertikalni smer vektora [[v]]: treba ići ${fmtGridSteps(dy)} ${vertWord}, a ne u suprotnom smeru.`
      },
      {
        x: ax - dx,
        y: ay + dy,
        note: `Proveri horizontalni smer vektora [[v]]: treba ići ${fmtGridSteps(dx)} ${horizWord}, a ne u suprotnom smeru.`
      },
      {
        x: correctPt.x - Math.sign(dx),
        y: correctPt.y,
        note: `Prebroj ponovo horizontalni pomeraj: vektor [[v]] pomera tačku za ${fmtGridSteps(dx)} ${horizWord}.`
      },
      {
        x: correctPt.x,
        y: correctPt.y - Math.sign(dy),
        note: `Prebroj ponovo vertikalni pomeraj: vektor [[v]] pomera tačku za ${fmtGridSteps(dy)} ${vertWord}.`
      },
      {
        x: ax + dx,
        y: ay,
        note: `Zaboravio si vertikalni pomeraj: osim ${fmtGridSteps(dx)} ${horizWord}, treba se pomeriti i za ${fmtGridSteps(dy)} ${vertWord}.`
      }
    ];

    const { candidates, correctLabel, correctEntry, distractorOpts } = buildGridCandidates(
      correctPt,
      preferred,
      [pointA]
    );
    const { options, correctOptionId } = buildMc4Options(correctEntry, distractorOpts);

    // Postavi strelicu vektora v u slobodan deo mreže [1..9]×[1..7] bez preklapanja sa A i kandidatima
    const occupied = new Set([ptKey(pointA), ...candidates.map(ptKey)]);
    let vecFrom = { x: minAx, y: minAy };
    let vecTo = { x: minAx + dx, y: minAy + dy };
    outer: for (let vx = minAx; vx <= maxAx; vx += 1) {
      for (let vy = minAy; vy <= maxAy; vy += 1) {
        const f = { x: vx, y: vy };
        const to = { x: vx + dx, y: vy + dy };
        if (!occupied.has(ptKey(f)) && !occupied.has(ptKey(to))) {
          vecFrom = f;
          vecTo = to;
          break outer;
        }
      }
    }

    return {
      id: nextTaskId(TOPIC_3, 'GEO-B3-3'),
      topicId: TOPIC_3,
      archetype: 'GEO-B3-3',
      kind: 'mc4',
      prompt: `Na kvadratnoj mreži data je tačka [[A]] i vektor translacije [[v]] (${fmtGridSteps(dx)} ${horizWord} i ${fmtGridSteps(dy)} ${vertWord}). Koja od označenih tačaka je slika tačke [[A]] pri ovoj translaciji?`,
      visual: {
        type: 'geo-grid',
        mode: 'translation',
        cols: GRID_COLS,
        rows: GRID_ROWS,
        pointA,
        vector: {
          from: vecFrom,
          to: vecTo,
          dx,
          dy,
          label: 'v'
        },
        candidates,
        correctLabel
      },
      options,
      correctOptionId,
      answer: {
        display: `Tačka [[${correctLabel}]]`,
        numericValue: null,
        unit: ''
      },
      inputPlaceholder: '',
      hint: `Kreni iz tačke [[A]], pomeri se za ${fmtGridSteps(dx)} ${horizWord}, a zatim za ${fmtGridSteps(dy)} ${vertWord}.`,
      steps: [
        `Vektor [[v]] zadaje pomeraj za ${fmtGridSteps(dx)} ${horizWord} i ${fmtGridSteps(dy)} ${vertWord}.`,
        `Primenom tog pomeraja na tačku [[A]] dolazimo tačno u tačku [[${correctLabel}]].`,
        `Tačan odgovor je: Tačka [[${correctLabel}]].`
      ]
    };
  }

  // Podvarijanta: identify-transform (L-oblik F -> F' na mreži 10×8)
  const transformType = pick(['translation', 'axial', 'central']);
  let shapeF;
  let shapeFPrime;
  let extraVisual = {};
  let correctLabel;
  let explainStep;

  if (transformType === 'translation') {
    const x0 = pick([1, 2]);
    const y0 = pick([1, 2]);
    const dx = x0 === 1 ? pick([4, 5]) : 4;
    const dy = y0 === 1 ? pick([1, 2]) : 1;
    shapeF = shiftPolygon(L_SHAPE_VERTICAL, x0, y0);
    shapeFPrime = shiftPolygon(shapeF, dx, dy);
    extraVisual = { translationVector: { dx, dy } };
    correctLabel = 'Translacija';
    explainStep = `Figura [[F']] ima isti položaj i orijentaciju kao figura [[F]] — sve njene tačke su paralelno pomerene za ${fmtGridSteps(dx)} udesno i ${fmtGridSteps(dy)} naviše.`;
  } else if (transformType === 'axial') {
    const orientation = pick(['v', 'h']);
    if (orientation === 'v') {
      const pos = 5;
      const x0 = pick([1, 2]);
      const y0 = pick([2, 3]);
      shapeF = shiftPolygon(L_SHAPE_VERTICAL, x0, y0);
      shapeFPrime = shapeF.map((p) => ({ x: 2 * pos - p.x, y: p.y }));
      extraVisual = { axis: { orientation: 'v', pos } };
      explainStep = 'Figura [[F\']] je lik u ogledalu figure [[F]] u odnosu na vertikalnu osu simetrije (na sredini između figura).';
    } else {
      const pos = 4;
      const x0 = pick([2, 3, 4]);
      const y0 = 1;
      shapeF = shiftPolygon(L_SHAPE_HORIZONTAL, x0, y0);
      shapeFPrime = shapeF.map((p) => ({ x: p.x, y: 2 * pos - p.y }));
      extraVisual = { axis: { orientation: 'h', pos } };
      explainStep = 'Figura [[F\']] je lik u ogledalu figure [[F]] u odnosu na horizontalnu osu simetrije (na sredini između figura).';
    }
    correctLabel = 'Osna simetrija';
  } else {
    const centerO = { x: 5, y: 4 };
    const x0 = pick([1, 2]);
    const y0 = pick([1, 2]);
    shapeF = shiftPolygon(L_SHAPE_VERTICAL, x0, y0);
    shapeFPrime = shapeF.map((p) => ({ x: 2 * centerO.x - p.x, y: 2 * centerO.y - p.y }));
    extraVisual = { centerO };
    correctLabel = 'Centralna simetrija';
    explainStep = 'Figura [[F\']] je zaokrenuta za [[180°]] u odnosu na tačku na sredini mreže — svaka tačka i njena slika leže na istoj pravoj kroz centar simetrije.';
  }

  const allTransforms = [
    {
      valueKey: 'translation',
      label: 'Translacija',
      mistakeNote: 'Pri translaciji figura zadržava isti smer i orijentaciju (ne okreće se i ne preslikava kao u ogledalu).'
    },
    {
      valueKey: 'axial',
      label: 'Osna simetrija',
      mistakeNote: 'Pri osnoj simetriji figura se preslikava kao u ogledalu u odnosu na jednu pravu (osu simetrije).'
    },
    {
      valueKey: 'central',
      label: 'Centralna simetrija',
      mistakeNote: 'Pri centralnoj simetriji figura se okreće za [[180°]] oko jedne tačke (centra simetrije).'
    },
    {
      valueKey: 'rot90',
      label: 'Rotacija za [[90°]]',
      mistakeNote: 'Pri rotaciji za [[90°]] uspravni delovi figure bi postali položeni (horizontalni), što na slici nije slučaj.'
    }
  ];

  const correctEntry = allTransforms.find((item) => item.valueKey === transformType);
  const distractors = allTransforms.filter((item) => item.valueKey !== transformType);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctEntry.label, valueKey: correctEntry.valueKey },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_3, 'GEO-B3-3'),
    topicId: TOPIC_3,
    archetype: 'GEO-B3-3',
    kind: 'mc4',
    prompt:
      "Na kvadratnoj mreži prikazana je figura [[F]] i njena slika [[F']]. Kojim preslikavanjem je figura [[F]] preslikana u figuru [[F']]?",
    visual: {
      type: 'geo-grid',
      mode: 'identify-transform',
      cols: GRID_COLS,
      rows: GRID_ROWS,
      shapeF,
      shapeFPrime,
      transformType,
      ...extraVisual
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: "Uporedi orijentaciju figure [[F]] i njene slike [[F']]: da li je samo pomerena, preslikana kao u ogledalu ili okrenuta za [[180°]]?",
    steps: [
      "Posmatramo kako su okrenuti kraci L-figure [[F]] i njene slike [[F']].",
      explainStep,
      `Tačan odgovor je: ${correctLabel}.`
    ]
  };
}

/* ============================================================================
 * TEMA 4 (geometrija:basic:4)
 * Elementi kruga/kružnice i položaj prave i kružnice
 * ============================================================================ */

const TOPIC_4 = 'geometrija:basic:4';

const CIRCLE_ELEMENTS_B4_1 = [
  {
    element: 'radius',
    correct: { label: 'Poluprečnik', valueKey: 'radius' },
    distractors: [
      {
        label: 'Prečnik',
        valueKey: 'diameter',
        mistakeNote: 'Prečnik spaja dve tačke kružnice prolazeći kroz centar, dok istaknuta duž spaja centar [[O]] sa jednom tačkom kružnice.'
      },
      {
        label: 'Tetiva',
        valueKey: 'chord',
        mistakeNote: 'Tetiva spaja dve tačke na samoj kružnici, a ne centar sa kružnicom.'
      },
      {
        label: 'Tangenta',
        valueKey: 'tangent',
        mistakeNote: 'Tangenta je prava koja spolja dodiruje kružnicu u tačno jednoj tački.'
      }
    ],
    hint: 'Pogledaj krajeve crvene duži: jedan kraj je u centru [[O]], a drugi na kružnici.',
    steps: [
      'Istaknuta duž spaja centar kružnice [[O]] sa jednom tačkom na kružnici.',
      'Takva duž naziva se poluprečnik kružnice.',
      'Tačan odgovor je: Poluprečnik.'
    ]
  },
  {
    element: 'diameter',
    correct: { label: 'Prečnik', valueKey: 'diameter' },
    // Strogo BEZ opcije „Tetiva“ jer je prečnik specijalna tetiva!
    distractors: [
      {
        label: 'Poluprečnik',
        valueKey: 'radius',
        mistakeNote: 'Poluprečnik ide samo od centra [[O]] do kružnice, dok istaknuta duž spaja dve tačke kružnice kroz centar.'
      },
      {
        label: 'Tangenta',
        valueKey: 'tangent',
        mistakeNote: 'Tangenta je prava koja dodiruje kružnicu u jednoj tački spolja.'
      },
      {
        label: 'Sečica',
        valueKey: 'secant',
        mistakeNote: 'Sečica je neograničena prava koja seče kružnicu u dve tačke, dok je ovde istaknuta duž čiji su krajevi na kružnici i prolazi kroz centar [[O]].'
      }
    ],
    hint: 'Ova duž spaja dve tačke kružnice i prolazi tačno kroz njen centar [[O]].',
    steps: [
      'Istaknuta duž ima oba kraja na kružnici i prolazi kroz njen centar [[O]].',
      'Duž koja prolazi kroz centar kružnice i spaja dve njene tačke naziva se prečnik.',
      'Tačan odgovor je: Prečnik.'
    ]
  },
  {
    element: 'chord',
    correct: { label: 'Tetiva', valueKey: 'chord' },
    distractors: [
      {
        label: 'Prečnik',
        valueKey: 'diameter',
        mistakeNote: 'Prečnik mora prolaziti kroz centar [[O]], a istaknuta duž ne prolazi kroz centar.'
      },
      {
        label: 'Poluprečnik',
        valueKey: 'radius',
        mistakeNote: 'Poluprečnik spaja centar [[O]] sa jednom tačkom kružnice, dok ova duž spaja dve tačke kružnice.'
      },
      {
        label: 'Tangenta',
        valueKey: 'tangent',
        mistakeNote: 'Tangenta dodiruje kružnicu u samo jednoj tački, a istaknuta duž spaja dve tačke kružnice.'
      }
    ],
    hint: 'Istaknuta duž spaja dve tačke na kružnici i ne prolazi kroz centar [[O]].',
    steps: [
      'Oba kraja crvene duži nalaze se na kružnici, a duž ne prolazi kroz centar [[O]].',
      'Duž koja spaja dve tačke kružnice naziva se tetiva.',
      'Tačan odgovor je: Tetiva.'
    ]
  },
  {
    element: 'tangent',
    correct: { label: 'Tangenta', valueKey: 'tangent' },
    distractors: [
      {
        label: 'Sečica',
        valueKey: 'secant',
        mistakeNote: 'Sečica seče kružnicu u dve tačke, dok prava na slici dodiruje kružnicu u tačno jednoj tački.'
      },
      {
        label: 'Tetiva',
        valueKey: 'chord',
        mistakeNote: 'Tetiva je duž unutar kruga koja spaja dve tačke kružnice, a ovde je prikazana prava spolja.'
      },
      {
        label: 'Poluprečnik',
        valueKey: 'radius',
        mistakeNote: 'Poluprečnik je duž od centra [[O]] do kružnice, a ovde je istaknuta prava koja dodiruje kružnicu.'
      }
    ],
    hint: 'Prebroj u koliko tačaka crvena prava dodiruje kružnicu.',
    steps: [
      'Istaknuta prava ima sa kružnicom tačno jednu zajedničku tačku (tačku dodira).',
      'Prava koja dodiruje kružnicu u jednoj tački naziva se tangenta.',
      'Tačan odgovor je: Tangenta.'
    ]
  },
  {
    element: 'secant',
    correct: { label: 'Sečica', valueKey: 'secant' },
    distractors: [
      {
        label: 'Tangenta',
        valueKey: 'tangent',
        mistakeNote: 'Tangenta ima samo jednu zajedničku tačku sa kružnicom, a crvena prava seče kružnicu u dve tačke.'
      },
      {
        label: 'Tetiva',
        valueKey: 'chord',
        mistakeNote: 'Tetiva je samo ograničena duž između dve tačke kružnice, dok je na slici istaknuta cela prava koja izlazi van kružnice.'
      },
      {
        label: 'Prečnik',
        valueKey: 'diameter',
        mistakeNote: 'Prečnik je duž koja prolazi kroz centar [[O]], a ovde je istaknuta neograničena prava koja seče kružnicu.'
      }
    ],
    hint: 'Obrati pažnju da je istaknuta cela prava koja prolazi kroz kružnicu i seče je u dve tačke.',
    steps: [
      'Istaknuta prava seče kružnicu u dve različite tačke i nastavlja se van kružnice.',
      'Prava koja seče kružnicu u dve tačke naziva se sečica.',
      'Tačan odgovor je: Sečica.'
    ]
  }
];

// GEO-B4-1 (mc4): Prepoznavanje crveno istaknutog elementa kružnice
function genGeoB4_1() {
  const item = pick(CIRCLE_ELEMENTS_B4_1);
  const { options, correctOptionId } = buildMc4Options(item.correct, item.distractors);

  return {
    id: nextTaskId(TOPIC_4, 'GEO-B4-1'),
    topicId: TOPIC_4,
    archetype: 'GEO-B4-1',
    kind: 'mc4',
    prompt: 'Koji element u vezi sa kružnicom (centar [[O]]) je istaknut crvenom bojom na slici?',
    visual: {
      type: 'geo-circle',
      mode: 'element',
      element: item.element
    },
    options,
    correctOptionId,
    answer: {
      display: item.correct.label,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: item.hint,
    steps: item.steps
  };
}

const RADIUS_POOL_B4_2 = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 3.5, 4.5, 5.5, 6.5, 7.5];
const DIAMETER_POOL_B4_2 = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 7, 9, 11, 13, 15];

// GEO-B4-2 (num, unit: 'cm'): Veza d = 2 · r i dve spolja dodirne kružnice
function genGeoB4_2() {
  const mode = pick(['radius', 'diameter', 'tangent-circles']);

  if (mode === 'radius') {
    const r = pick(RADIUS_POOL_B4_2);
    const d = 2 * r;
    const rText = fmtDec(r);
    const dText = fmtDec(d);

    return {
      id: nextTaskId(TOPIC_4, 'GEO-B4-2'),
      topicId: TOPIC_4,
      archetype: 'GEO-B4-2',
      kind: 'num',
      prompt: `Poluprečnik kružnice na slici iznosi [[r = ${rText} cm]]. Izračunaj dužinu njenog prečnika [[d]] (u [[cm]]).`,
      visual: {
        type: 'geo-circle',
        mode: 'radius',
        rLabel: `${rText} cm`
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${dText} cm]]`,
        numericValue: d,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Prečnik kružnice je dva puta duži od poluprečnika ([[d = 2 · r]]).',
      steps: [
        'Veza između prečnika i poluprečnika kružnice je [[d = 2 · r]].',
        `Zamenimo [[r = ${rText} cm]]: [[d = 2 · ${rText} cm = ${dText} cm]].`
      ]
    };
  }

  if (mode === 'diameter') {
    const d = pick(DIAMETER_POOL_B4_2);
    const r = d / 2;
    const dText = fmtDec(d);
    const rText = fmtDec(r);

    return {
      id: nextTaskId(TOPIC_4, 'GEO-B4-2'),
      topicId: TOPIC_4,
      archetype: 'GEO-B4-2',
      kind: 'num',
      prompt: `Prečnik kružnice na slici iznosi [[d = ${dText} cm]]. Izračunaj dužinu njenog poluprečnika [[r]] (u [[cm]]).`,
      visual: {
        type: 'geo-circle',
        mode: 'diameter',
        dLabel: `${dText} cm`
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${rText} cm]]`,
        numericValue: r,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Poluprečnik kružnice je polovina njenog prečnika ([[r = d : 2]]).',
      steps: [
        'Pošto je [[d = 2 · r]], poluprečnik dobijamo deljenjem prečnika sa [[2]]: [[r = d : 2]].',
        `Zamenimo [[d = ${dText} cm]]: [[r = ${dText} : 2 = ${rText} cm]].`
      ]
    };
  }

  // Spolja dodirne kružnice: O₁O₂ = r₁ + r₂ ili d₁/2 + r₂
  const giveDiameterForFirst = Math.random() < 0.45;

  if (!giveDiameterForFirst) {
    const r1 = randInt(3, 9);
    let r2 = randInt(2, 8);
    while (r2 === r1) r2 = randInt(2, 8);
    const ans = r1 + r2;

    return {
      id: nextTaskId(TOPIC_4, 'GEO-B4-2'),
      topicId: TOPIC_4,
      archetype: 'GEO-B4-2',
      kind: 'num',
      prompt: `Dve kružnice na slici dodiruju se spolja. Njihovi poluprečnici su [[r₁ = ${r1} cm]] i [[r₂ = ${r2} cm]]. Izračunaj rastojanje između njihovih centara [[O₁O₂]] (u [[cm]]).`,
      visual: {
        type: 'geo-circle',
        mode: 'tangent-circles',
        r1Label: `${r1} cm`,
        r2Label: `${r2} cm`
      },
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${ans} cm]]`,
        numericValue: ans,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Kada se dve kružnice dodiruju spolja, rastojanje između njihovih centara jednako je zbiru poluprečnika.',
      steps: [
        'Kod dve kružnice koje se dodiruju spolja, centri i tačka dodira leže na istoj pravoj, pa je [[O₁O₂ = r₁ + r₂]].',
        `Saberemo poluprečnike: [[O₁O₂ = ${r1} cm + ${r2} cm = ${ans} cm]].`
      ]
    };
  }

  const r1 = randInt(3, 8);
  const d1 = 2 * r1;
  let r2 = randInt(2, 8);
  while (r2 === r1) r2 = randInt(2, 8);
  const ans = r1 + r2;

  return {
    id: nextTaskId(TOPIC_4, 'GEO-B4-2'),
    topicId: TOPIC_4,
    archetype: 'GEO-B4-2',
    kind: 'num',
    prompt: `Dve kružnice na slici dodiruju se spolja. Prva kružnica ima prečnik [[d₁ = ${d1} cm]], a druga ima poluprečnik [[r₂ = ${r2} cm]]. Izračunaj rastojanje između njihovih centara [[O₁O₂]] (u [[cm]]).`,
    visual: {
      type: 'geo-circle',
      mode: 'tangent-circles',
      r1Label: 'r₁',
      r2Label: `${r2} cm`
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${ans} cm]]`,
      numericValue: ans,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Prvo od prečnika [[d₁]] izračunaj poluprečnik [[r₁ = d₁ : 2]], pa saberi [[r₁ + r₂]].',
    steps: [
      `Izračunamo poluprečnik prve kružnice: [[r₁ = d₁ : 2 = ${d1} : 2 = ${r1} cm]].`,
      'Pošto se kružnice dodiruju spolja, rastojanje između centara je [[O₁O₂ = r₁ + r₂]].',
      `Saberemo: [[O₁O₂ = ${r1} cm + ${r2} cm = ${ans} cm]].`
    ]
  };
}

// GEO-B4-3 (mc4, visual: null): Položaj prave p i kružnice — strogo [[d(O, p)]] i dist >= 1
function genGeoB4_3() {
  const r = randInt(4, 11);
  const relation = pick(['secant', 'tangent', 'exterior']);
  let dist;

  if (relation === 'secant') {
    dist = randInt(1, r - 1); // strogo dist >= 1!
  } else if (relation === 'tangent') {
    dist = r;
  } else {
    dist = randInt(r + 1, r + 5);
  }

  const useDiameter = Math.random() < 0.4;
  const circleIntro = useDiameter
    ? `Prečnik kružnice sa centrom [[O]] iznosi [[${2 * r} cm]]`
    : `Poluprečnik kružnice sa centrom [[O]] iznosi [[r = ${r} cm]]`;

  const stepRadius = useDiameter
    ? `Prvo iz prečnika dobijamo poluprečnik kružnice: [[r = ${2 * r} : 2 = ${r} cm]].`
    : `Poluprečnik kružnice je [[r = ${r} cm]], a rastojanje centra od prave je [[d(O, p) = ${dist} cm]].`;

  const askPosition = Math.random() < 0.5;

  if (askPosition) {
    let correctKey;
    let compareStep;

    if (relation === 'secant') {
      correctKey = 'secant';
      compareStep = `Pošto je [[d(O, p) = ${dist} cm < ${r} cm = r]], prava [[p]] seče kružnicu u dve tačke (sečica).`;
    } else if (relation === 'tangent') {
      correctKey = 'tangent';
      compareStep = `Pošto je [[d(O, p) = ${dist} cm = r]], prava [[p]] dodiruje kružnicu u jednoj tački (tangenta).`;
    } else {
      correctKey = 'exterior';
      compareStep = `Pošto je [[d(O, p) = ${dist} cm > ${r} cm = r]], prava [[p]] i kružnica nemaju zajedničkih tačaka.`;
    }

    const allOpts = [
      {
        valueKey: 'secant',
        label: 'Prava [[p]] seče kružnicu (sečica)',
        mistakeNote: `Prava seče kružnicu samo kada je [[d(O, p) < r]], a ovde je [[d(O, p) = ${dist} cm]] i [[r = ${r} cm]].`
      },
      {
        valueKey: 'tangent',
        label: 'Prava [[p]] dodiruje kružnicu (tangenta)',
        mistakeNote: `Prava dodiruje kružnicu samo kada je [[d(O, p) = r]], a ovde je [[d(O, p) = ${dist} cm]] i [[r = ${r} cm]].`
      },
      {
        valueKey: 'exterior',
        label: 'Prava [[p]] i kružnica nemaju zajedničkih tačaka',
        mistakeNote: `Prava i kružnica nemaju zajedničkih tačaka samo kada je [[d(O, p) > r]], a ovde je [[d(O, p) = ${dist} cm]] i [[r = ${r} cm]].`
      },
      {
        valueKey: 'through-center',
        label: 'Prava [[p]] prolazi kroz centar kružnice',
        mistakeNote: `Da bi prava prolazila kroz centar [[O]], rastojanje bi moralo biti [[d(O, p) = 0 cm]], a ovde je [[d(O, p) = ${dist} cm]].`
      }
    ];

    const correctEntry = allOpts.find((o) => o.valueKey === correctKey);
    const distractors = allOpts.filter((o) => o.valueKey !== correctKey);
    const { options, correctOptionId } = buildMc4Options(
      { label: correctEntry.label, valueKey: correctEntry.valueKey },
      distractors
    );

    return {
      id: nextTaskId(TOPIC_4, 'GEO-B4-3'),
      topicId: TOPIC_4,
      archetype: 'GEO-B4-3',
      kind: 'mc4',
      prompt: `${circleIntro}, a rastojanje centra [[O]] od prave [[p]] iznosi [[d(O, p) = ${dist} cm]]. Kakav je uzajamni položaj prave [[p]] i te kružnice?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: correctEntry.label,
        numericValue: null,
        unit: ''
      },
      inputPlaceholder: '',
      hint: 'Uporedi rastojanje [[d(O, p)]] sa poluprečnikom [[r]]: ako je manje — seče; ako je jednako — dodiruje; ako je veće — nemaju zajedničkih tačaka.',
      steps: [
        stepRadius,
        compareStep,
        `Tačan odgovor je: ${correctEntry.label}.`
      ]
    };
  }

  // Podvarijanta: broj zajedničkih tačaka
  const expectedCount = relation === 'secant' ? '2' : relation === 'tangent' ? '1' : '0';
  const compareStep =
    relation === 'secant'
      ? `Pošto je [[d(O, p) = ${dist} cm < ${r} cm = r]], prava seče kružnicu i ima sa njom [[2]] zajedničke tačke.`
      : relation === 'tangent'
        ? `Pošto je [[d(O, p) = ${dist} cm = r]], prava je tangenta i ima sa kružnicom tačno [[1]] zajedničku tačku.`
        : `Pošto je [[d(O, p) = ${dist} cm > ${r} cm = r]], prava leži van kružnice i ima sa njom [[0]] zajedničkih tačaka.`;

  const allCountOpts = [
    {
      valueKey: '0',
      label: '[[0]]',
      mistakeNote: `Prava i kružnica imaju [[0]] zajedničkih tačaka samo kada je [[d(O, p) > r]], a ovde je [[d(O, p) = ${dist} cm]] i [[r = ${r} cm]].`
    },
    {
      valueKey: '1',
      label: '[[1]]',
      mistakeNote: `Jednu zajedničku tačku imaju samo kada je [[d(O, p) = r]], a ovde je [[d(O, p) = ${dist} cm]] i [[r = ${r} cm]].`
    },
    {
      valueKey: '2',
      label: '[[2]]',
      mistakeNote: `Dve zajedničke tačke imaju samo kada je [[d(O, p) < r]], a ovde je [[d(O, p) = ${dist} cm]] i [[r = ${r} cm]].`
    },
    {
      valueKey: 'inf',
      label: 'Beskonačno mnogo',
      mistakeNote: 'Prava i kružnica u ravni mogu imati najviše [[2]] zajedničke tačke (nikad beskonačno mnogo).'
    }
  ];

  const correctEntry = allCountOpts.find((o) => o.valueKey === expectedCount);
  const distractors = allCountOpts.filter((o) => o.valueKey !== expectedCount);
  const { options, correctOptionId } = buildMc4Options(
    { label: correctEntry.label, valueKey: correctEntry.valueKey },
    distractors
  );

  return {
    id: nextTaskId(TOPIC_4, 'GEO-B4-3'),
    topicId: TOPIC_4,
    archetype: 'GEO-B4-3',
    kind: 'mc4',
    prompt: `${circleIntro}, a rastojanje centra [[O]] od prave [[p]] iznosi [[d(O, p) = ${dist} cm]]. Koliko zajedničkih tačaka imaju prava [[p]] i ta kružnica?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctEntry.label,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: 'Uporedi [[d(O, p)]] sa poluprečnikom [[r]]: manje od [[r]] daje [[2]] tačke, jednako [[r]] daje [[1]] tačku, veće od [[r]] daje [[0]] tačaka.',
    steps: [
      stepRadius,
      compareStep,
      `Tačan odgovor je: ${correctEntry.label}.`
    ]
  };
}

/* ============================================================================
 * TEMA 5 (geometrija:basic:5)
 * Geometrijska tela, elementi i mreže
 * ============================================================================ */

const TOPIC_5 = 'geometrija:basic:5';

const SOLIDS_B5_1 = [
  {
    solid: 'cube',
    correct: { label: 'Kocka', valueKey: 'cube' },
    // Strogo BEZ distraktora „Kvadar“ jer je kocka specijalan kvadar!
    distractors: [
      {
        label: 'Četvorostrana piramida',
        valueKey: 'pyramid-4',
        mistakeNote: 'Piramida ima samo jednu osnovu i sužava se u jedan vrh, dok telo na slici ima [[6]] jednakih kvadratnih strana.'
      },
      {
        label: 'Trostrana prizma',
        valueKey: 'prism-3',
        mistakeNote: 'Trostrana prizma ima trouglaste osnove, dok su sve strane tela na slici kvadrati.'
      },
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Valjak je oblo telo sa kružnim osnovama, a na slici je poliedar čije su sve strane kvadrati.'
      }
    ],
    hint: 'Pogledaj oblik svih strana ovog tela — sve su jednaki kvadrati.',
    steps: [
      'Telo na slici je ograničeno sa [[6]] podudarnih kvadrata i sve njegove ivice su jednake.',
      'Takvo geometrijsko telo naziva se kocka.'
    ]
  },
  {
    solid: 'cuboid',
    correct: { label: 'Kvadar', valueKey: 'cuboid' },
    distractors: [
      {
        label: 'Kocka',
        valueKey: 'cube',
        mistakeNote: 'Kod kocke su sve ivice jednake dužine, a ovde telo ima pravougaone strane različitih dimenzija.'
      },
      {
        label: 'Četvorostrana piramida',
        valueKey: 'pyramid-4',
        mistakeNote: 'Piramida ima bočne strane u obliku trouglova koje se spajaju u jednom vrhu.'
      },
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Valjak ima kružne osnove i zakrivljeni omotač, dok su ovde sve strane pravougaonici.'
      }
    ],
    hint: 'Sve strane tela su pravougaonici, a ivice nisu sve iste dužine.',
    steps: [
      'Telo na slici je prava četvorostrana prizma čije su sve strane pravougaonici različitih dužina ivica.',
      'Takvo geometrijsko telo naziva se kvadar.'
    ]
  },
  {
    solid: 'prism-3',
    correct: { label: 'Trostrana prizma', valueKey: 'prism-3' },
    distractors: [
      {
        label: 'Trostrana piramida',
        valueKey: 'pyramid-3',
        mistakeNote: 'Piramida ima samo jednu osnovu i jedan vrh, dok telo na slici ima dve paralelne trouglaste osnove i pravougaone bočne strane.'
      },
      {
        label: 'Četvorostrana piramida',
        valueKey: 'pyramid-4',
        mistakeNote: 'Četvorostrana piramida ima četvorougaonu osnovu i sužava se u jedan vrh.'
      },
      {
        label: 'Kvadar',
        valueKey: 'cuboid',
        mistakeNote: 'Kvadar ima pravougaone osnove, dok telo na slici ima trouglaste osnove.'
      }
    ],
    hint: 'Prebroj stranice osnove i pogledaj da li telo ima dve paralelne osnove ili jedan vrh.',
    steps: [
      'Telo ima dve podudarne paralelne osnove u obliku trougla i tri pravougaone bočne strane.',
      'Takvo telo je trostrana prizma.'
    ]
  },
  {
    solid: 'pyramid-4',
    correct: { label: 'Četvorostrana piramida', valueKey: 'pyramid-4' },
    distractors: [
      {
        label: 'Trostrana prizma',
        valueKey: 'prism-3',
        mistakeNote: 'Prizma ima dve paralelne osnove, dok se telo na slici sužava ka jednom vrhu.'
      },
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Kupa ima kružnu osnovu i zakrivljeni omotač, a telo na slici ima ravne trouglaste bočne strane i četvorougaonu osnovu.'
      },
      {
        label: 'Kvadar',
        valueKey: 'cuboid',
        mistakeNote: 'Kvadar ima dve paralelne osnove i pravougaone bočne strane.'
      }
    ],
    hint: 'Obrati pažnju na osnovu (četvorougao) i na to da se sve bočne strane spajaju u jednom vrhu.',
    steps: [
      'Telo ima jednu četvorougaonu osnovu, a četiri trouglaste bočne strane spajaju se u zajedničkom vrhu.',
      'To je četvorostrana piramida.'
    ]
  },
  {
    solid: 'cylinder',
    correct: { label: 'Valjak', valueKey: 'cylinder' },
    distractors: [
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Kupa ima samo jednu kružnu osnovu i jedan vrh, dok telo na slici ima dve paralelne kružne osnove.'
      },
      {
        label: 'Lopta',
        valueKey: 'sphere',
        mistakeNote: 'Lopta nema nijednu ravnu osnovu, a valjak ima dve ravne kružne osnove.'
      },
      {
        label: 'Kvadar',
        valueKey: 'cuboid',
        mistakeNote: 'Kvadar je poliedar ograničen pravougaonicima, dok telo na slici ima kružne osnove i zakrivljeni omotač.'
      }
    ],
    hint: 'Ovo oblo telo ima dve jednake paralelne kružne osnove.',
    steps: [
      'Telo na slici ima dve podudarne paralelne kružne osnove i zakrivljeni omotač.',
      'Takvo oblo telo naziva se valjak.'
    ]
  },
  {
    solid: 'cone',
    correct: { label: 'Kupa', valueKey: 'cone' },
    distractors: [
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Valjak ima dve paralelne kružne osnove, dok se telo na slici sužava u jedan vrh.'
      },
      {
        label: 'Četvorostrana piramida',
        valueKey: 'pyramid-4',
        mistakeNote: 'Piramida ima mnogougaonu osnovu i ravne bočne strane, a ovde je osnova krug i omotač je zakrivljen.'
      },
      {
        label: 'Lopta',
        valueKey: 'sphere',
        mistakeNote: 'Lopta nema ni ravnu osnovu ni vrh.'
      }
    ],
    hint: 'Ovo oblo telo ima jednu kružnu osnovu i sužava se u jedan vrh.',
    steps: [
      'Telo na slici ima jednu kružnu osnovu i zakrivljeni omotač koji se spaja u jednom vrhu.',
      'Takvo oblo telo naziva se kupa.'
    ]
  },
  {
    solid: 'sphere',
    correct: { label: 'Lopta', valueKey: 'sphere' },
    distractors: [
      {
        label: 'Krug',
        valueKey: 'circle',
        mistakeNote: 'Krug je ravna figura (u ravni), dok je na slici prikazano trodimenzionalno geometrijsko telo — lopta.'
      },
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Valjak ima dve ravne kružne osnove, a telo na slici nema ravne strane.'
      },
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Kupa ima ravnu kružnu osnovu i vrh, dok je telo na slici potpuno oblo.'
      }
    ],
    hint: 'Obrati pažnju da se traži naziv trodimenzionalnog geometrijskog tela bez ravnih strana i ivica.',
    steps: [
      'Telo na slici je ograničeno jednom zakrivljenom površi (sferom) bez ravnih strana, ivica i temena.',
      'Takvo geometrijsko telo naziva se lopta.'
    ]
  }
];

// GEO-B5-1 (mc4): Prepoznavanje geometrijskog tela
function genGeoB5_1() {
  const item = pick(SOLIDS_B5_1);
  const { options, correctOptionId } = buildMc4Options(item.correct, item.distractors);

  return {
    id: nextTaskId(TOPIC_5, 'GEO-B5-1'),
    topicId: TOPIC_5,
    archetype: 'GEO-B5-1',
    kind: 'mc4',
    prompt: 'Koje geometrijsko telo je prikazano na slici?',
    visual: {
      type: 'geo-solid',
      solid: item.solid
    },
    options,
    correctOptionId,
    answer: {
      display: item.correct.label,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: item.hint,
    steps: item.steps
  };
}

// Strogo poliedri — za svaki važi Ojlerova formula V − E + F = 2!
const POLYHEDRA_B5_2 = [
  { solid: 'cube', family: 'prism', n: 4, nameNom: 'kocka', participle: 'prikazana', V: 8, E: 12, F: 6 },
  { solid: 'cuboid', family: 'prism', n: 4, nameNom: 'kvadar', participle: 'prikazan', V: 8, E: 12, F: 6 },
  { solid: 'prism-3', family: 'prism', n: 3, nameNom: 'trostrana prizma', participle: 'prikazana', V: 6, E: 9, F: 5 },
  { solid: 'prism-4', family: 'prism', n: 4, nameNom: 'četvorostrana prizma', participle: 'prikazana', V: 8, E: 12, F: 6 },
  { solid: 'prism-5', family: 'prism', n: 5, nameNom: 'petostrana prizma', participle: 'prikazana', V: 10, E: 15, F: 7 },
  { solid: 'prism-6', family: 'prism', n: 6, nameNom: 'šestostrana prizma', participle: 'prikazana', V: 12, E: 18, F: 8 },
  { solid: 'pyramid-3', family: 'pyramid', n: 3, nameNom: 'trostrana piramida', participle: 'prikazana', V: 4, E: 6, F: 4 },
  { solid: 'pyramid-4', family: 'pyramid', n: 4, nameNom: 'četvorostrana piramida', participle: 'prikazana', V: 5, E: 8, F: 5 },
  { solid: 'pyramid-5', family: 'pyramid', n: 5, nameNom: 'petostrana piramida', participle: 'prikazana', V: 6, E: 10, F: 6 },
  { solid: 'pyramid-6', family: 'pyramid', n: 6, nameNom: 'šestostrana piramida', participle: 'prikazana', V: 7, E: 12, F: 7 }
];

// GEO-B5-2 (num, unit: ''): Broj temena (V), ivica (E) ili strana (F) poliedra
function genGeoB5_2() {
  const poly = pick(POLYHEDRA_B5_2);
  const ask = pick(['V', 'E', 'F']);
  const ans = poly[ask];
  const n = poly.n;

  let askWord;
  let hint;
  let calcStep;

  const iviceWord = n <= 4 ? 'ivice' : 'ivica';
  const bocneIviceWord = n <= 4 ? 'bočne ivice' : 'bočnih ivica';
  const bocneStraneWord = n <= 4 ? 'bočne strane' : 'bočnih strana';
  const bocniTrougloviWord = n <= 4 ? 'bočna trougla' : 'bočnih trouglova';

  if (ask === 'V') {
    askWord = 'temena';
    if (poly.family === 'prism') {
      hint = `Prebroj temena u donjoj osnovi ([[${n}]]) i dodaj isti broj temena u gornjoj osnovi.`;
      calcStep = `Donja osnova ima [[${n}]] temena i gornja osnova ima [[${n}]] temena: [[V = 2 · ${n} = ${ans}]].`;
    } else {
      hint = `Prebroj temena u osnovi ([[${n}]]) i ne zaboravi zajednički vrh piramide.`;
      calcStep = `Osnova ima [[${n}]] temena, plus [[1]] vrh piramide: [[V = ${n} + 1 = ${ans}]].`;
    }
  } else if (ask === 'E') {
    askWord = 'ivica';
    if (poly.family === 'prism') {
      hint = `Saberi ivice donje osnove ([[${n}]]), gornje osnove ([[${n}]]) i bočne ivice ([[${n}]]).`;
      calcStep = `Imamo [[${n}]] ${iviceWord} u donjoj osnovi, [[${n}]] u gornjoj osnovi i [[${n}]] ${bocneIviceWord}: [[E = 3 · ${n} = ${ans}]].`;
    } else {
      hint = `Saberi ivice osnove ([[${n}]]) i bočne ivice koje idu ka vrhu ([[${n}]]).`;
      calcStep = `Imamo [[${n}]] ${iviceWord} osnove i [[${n}]] ${bocneIviceWord}: [[E = 2 · ${n} = ${ans}]].`;
    }
  } else {
    askWord = 'strana';
    if (poly.family === 'prism') {
      hint = `Uz [[${n}]] ${bocneStraneWord} ne zaboravi da ubrojiš i obe osnove (donju i gornju).`;
      calcStep = `Telo ima [[2]] osnove i [[${n}]] ${bocneStraneWord}: [[F = ${n} + 2 = ${ans}]].`;
    } else {
      hint = `Uz [[${n}]] ${bocniTrougloviWord} ne zaboravi da ubrojiš i osnovu piramide.`;
      calcStep = `Telo ima [[1]] osnovu i [[${n}]] ${bocneStraneWord}: [[F = ${n} + 1 = ${ans}]].`;
    }
  }

  return {
    id: nextTaskId(TOPIC_5, 'GEO-B5-2'),
    topicId: TOPIC_5,
    archetype: 'GEO-B5-2',
    kind: 'num',
    prompt: `Koliko ukupno ${askWord} ima ${poly.nameNom} ${poly.participle} na slici?`,
    visual: {
      type: 'geo-solid',
      solid: poly.solid
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(ans)}]]`,
      numericValue: ans,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    hint,
    steps: [
      `Posmatramo osnovu: ${poly.nameNom} ima osnovu sa [[${n}]] temena i [[${n}]] ${iviceWord}.`,
      calcStep,
      `Provera Ojlerovom formulom za poliedre: [[V − E + F = ${poly.V} − ${poly.E} + ${poly.F} = 2]].`
    ]
  };
}

const NETS_B5_3 = [
  {
    net: 'cube',
    correct: { label: 'Kocka', valueKey: 'cube' },
    // Strogo BEZ „Kvadar“ jer je kocka specijalan kvadar!
    distractors: [
      {
        label: 'Četvorostrana piramida',
        valueKey: 'pyramid-4',
        mistakeNote: 'Mreža piramide sadrži trouglove, a na slici je [[6]] podudarnih kvadrata.'
      },
      {
        label: 'Trostrana prizma',
        valueKey: 'prism-3',
        mistakeNote: 'Mreža trostrane prizme ima dva trougla i tri pravougaonika, a ne [[6]] kvadrata.'
      },
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Mreža valjka sastoji se od pravougaonika i dva kruga.'
      }
    ],
    hint: 'Prebroj figure na mreži: svih [[6]] strana su podudarni kvadrati.',
    steps: [
      'Mreža se sastoji od [[6]] jednakih kvadrata raspoređenih tako da pri savijanju zatvaraju poliedar.',
      'Savijanjem ove mreže dobija se kocka.'
    ]
  },
  {
    net: 'cuboid',
    correct: { label: 'Kvadar', valueKey: 'cuboid' },
    distractors: [
      {
        label: 'Kocka',
        valueKey: 'cube',
        mistakeNote: 'Mreža kocke sastoji se od [[6]] jednakih kvadrata, dok ovde imamo tri para različitih pravougaonika.'
      },
      {
        label: 'Trostrana prizma',
        valueKey: 'prism-3',
        mistakeNote: 'Mreža trostrane prizme ima dve trouglaste osnove, a na slici su svi delovi pravougaonici.'
      },
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Mreža valjka mora sadržati dva kruga (osnove).'
      }
    ],
    hint: 'Na mreži je [[6]] pravougaonika (po dva jednaka za svaku dimenziju).',
    steps: [
      'Mreža se sastoji od [[6]] pravougaonika koji čine tri para podudarnih naspramnih strana.',
      'Savijanjem ove mreže dobija se kvadar.'
    ]
  },
  {
    net: 'prism-3',
    correct: { label: 'Trostrana prizma', valueKey: 'prism-3' },
    distractors: [
      {
        label: 'Četvorostrana piramida',
        valueKey: 'pyramid-4',
        mistakeNote: 'Mreža četvorostrane piramide ima jedan kvadrat i četiri trougla, a ovde su tri pravougaonika i dva trougla.'
      },
      {
        label: 'Kvadar',
        valueKey: 'cuboid',
        mistakeNote: 'Mreža kvadra ima [[6]] pravougaonika i nema trouglove.'
      },
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Mreža kupe sastoji se od kruga i kružnog isečka.'
      }
    ],
    hint: 'Prebroj pravougaonike (bočne strane) i trouglove (dve osnove).',
    steps: [
      'Mreža se sastoji od [[3]] pravougaonika (bočne strane) i [[2]] podudarna trougla (dve osnove).',
      'Savijanjem ove mreže dobija se trostrana prizma.'
    ]
  },
  {
    net: 'pyramid-4',
    correct: { label: 'Četvorostrana piramida', valueKey: 'pyramid-4' },
    distractors: [
      {
        label: 'Kocka',
        valueKey: 'cube',
        mistakeNote: 'Mreža kocke sastoji se od [[6]] kvadrata, dok ovde imamo jedan kvadrat i četiri trougla.'
      },
      {
        label: 'Trostrana prizma',
        valueKey: 'prism-3',
        mistakeNote: 'Mreža trostrane prizme ima tri pravougaonika i dva trougla.'
      },
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Mreža kupe ima kružnu osnovu i kružni isečak, a ne kvadrat i trouglove.'
      }
    ],
    hint: 'U sredini mreže je četvorougao (osnova), a oko njega su četiri trougla.',
    steps: [
      'Mreža ima jednu kvadratnu osnovu i [[4]] trouglaste bočne strane koje se savijanjem spajaju u zajednički vrh.',
      'Savijanjem ove mreže dobija se četvorostrana piramida.'
    ]
  },
  {
    net: 'cylinder',
    correct: { label: 'Valjak', valueKey: 'cylinder' },
    distractors: [
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Mreža kupe ima samo jedan krug i kružni isečak, a na slici su dva kruga i pravougaonik.'
      },
      {
        label: 'Kvadar',
        valueKey: 'cuboid',
        mistakeNote: 'Mreža kvadra sadrži isključivo pravougaonike (bez krugova).'
      },
      {
        label: 'Lopta',
        valueKey: 'sphere',
        mistakeNote: 'Lopta se ne može razviti u ravnu mrežu bez izobličenja, dok mreža na slici pripada valjku.'
      }
    ],
    hint: 'Pogledaj delove mreže: pravougaonik (omotač) i dva jednaka kruga (osnove).',
    steps: [
      'Mreža se sastoji od jednog pravougaonika (koji savijanjem čini zakrivljeni omotač) i [[2]] jednaka kruga (osnove).',
      'Savijanjem ove mreže dobija se valjak.'
    ]
  },
  {
    net: 'cone',
    correct: { label: 'Kupa', valueKey: 'cone' },
    distractors: [
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Mreža valjka ima dva kruga i pravougaonik, dok ovde imamo jedan krug i kružni isečak.'
      },
      {
        label: 'Četvorostrana piramida',
        valueKey: 'pyramid-4',
        mistakeNote: 'Mreža piramide ima ravne mnogouglove (kvadrat i trouglove), a ne krug i kružni isečak.'
      },
      {
        label: 'Lopta',
        valueKey: 'sphere',
        mistakeNote: 'Lopta nema kružnu osnovu ni vrh — ova mreža pripada kupi.'
      }
    ],
    hint: 'Mreža se sastoji od jednog kruga (osnova) i kružnog isečka (omotač).',
    steps: [
      'Mreža ima jedan krug (osnovu) i jedan kružni isečak koji savijanjem gradi omotač sa vrhom.',
      'Savijanjem ove mreže dobija se kupa.'
    ]
  }
];

// GEO-B5-3 (mc4): Prepoznavanje tela na osnovu validne 2D mreže
function genGeoB5_3() {
  const item = pick(NETS_B5_3);
  const visual =
    item.net === 'cube'
      ? { type: 'geo-net', net: 'cube', cubeVariant: pick([0, 1, 2]) }
      : { type: 'geo-net', net: item.net };

  const { options, correctOptionId } = buildMc4Options(item.correct, item.distractors);

  return {
    id: nextTaskId(TOPIC_5, 'GEO-B5-3'),
    topicId: TOPIC_5,
    archetype: 'GEO-B5-3',
    kind: 'mc4',
    prompt:
      'Na slici je prikazana mreža jednog geometrijskog tela. Koje telo se dobija savijanjem ove mreže?',
    visual,
    options,
    correctOptionId,
    answer: {
      display: item.correct.label,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: item.hint,
    steps: item.steps
  };
}

// GEO-B5-4 (mc4): Obrtna tela (3 sa geo-revolve) + 3 konceptualna pitanja o telima (visual: null)
const REVOLVE_AND_CONCEPT_B5_4 = [
  {
    visual: { type: 'geo-revolve', profile: 'rectangle' },
    prompt:
      'Koje geometrijsko telo nastaje obrtanjem pravougaonika prikazanog na slici oko jedne njegove stranice?',
    correct: { label: 'Valjak', valueKey: 'cylinder' },
    distractors: [
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Kupa nastaje obrtanjem pravouglog trougla oko katete, a ne pravougaonika.'
      },
      {
        label: 'Lopta',
        valueKey: 'sphere',
        mistakeNote: 'Lopta nastaje obrtanjem polukruga oko njegovog prečnika.'
      },
      {
        label: 'Kvadar',
        valueKey: 'cuboid',
        mistakeNote: 'Obrtanjem oko ose nastaje oblo telo sa kružnim osnovama (valjak), a ne poliedar.'
      }
    ],
    hint: 'Zamisli koju putanju opisuju gornja i donja stranica pravougaonika dok se obrće oko ose — obe opisuju jednake krugove.',
    steps: [
      'Dve stranice normalne na osu obrtanja opisuju dva jednaka paralelna kruga (osnove).',
      'Stranica paralelna osi opisuje zakrivljeni omotač, pa nastaje valjak.'
    ]
  },
  {
    visual: { type: 'geo-revolve', profile: 'right-triangle' },
    prompt:
      'Koje geometrijsko telo nastaje obrtanjem pravouglog trougla prikazanog na slici oko jedne njegove katete?',
    correct: { label: 'Kupa', valueKey: 'cone' },
    distractors: [
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Valjak nastaje obrtanjem pravougaonika oko jedne njegove stranice.'
      },
      {
        label: 'Lopta',
        valueKey: 'sphere',
        mistakeNote: 'Lopta nastaje obrtanjem polukruga oko prečnika.'
      },
      {
        label: 'Trostrana piramida',
        valueKey: 'pyramid-3',
        mistakeNote: 'Obrtanjem trougla oko ose dobija se oblo telo sa kružnom osnovom (kupa), a ne piramida.'
      }
    ],
    hint: 'Druga kateta opisuje kružnu osnovu, a hipotenuza opisuje omotač koji se spaja u vrhu.',
    steps: [
      'Kateta normalna na osu obrtanja opisuje jedan krug (osnovu).',
      'Hipotenuza opisuje zakrivljeni omotač sa jednim vrhom na osi, pa nastaje kupa.'
    ]
  },
  {
    visual: { type: 'geo-revolve', profile: 'semicircle' },
    prompt:
      'Koje geometrijsko telo nastaje obrtanjem polukruga prikazanog na slici oko njegovog prečnika?',
    correct: { label: 'Lopta', valueKey: 'sphere' },
    distractors: [
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Valjak nastaje obrtanjem pravougaonika oko njegove stranice.'
      },
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Kupa nastaje obrtanjem pravouglog trougla oko jedne njegove katete.'
      },
      {
        label: 'Krug',
        valueKey: 'circle',
        mistakeNote: 'Krug je ravna figura u ravni, a obrtanjem polukruga u prostoru nastaje geometrijsko telo — lopta.'
      }
    ],
    hint: 'Svaka tačka polukružnice ostaje na istom rastojanju od centra dok se obrće u prostoru.',
    steps: [
      'Obrtanjem polukruga oko njegovog prečnika sve tačke granične površi jednako su udaljene od centra.',
      'Tako u prostoru nastaje lopta.'
    ]
  },
  {
    visual: null,
    prompt: 'Kakvog oblika su bočne strane svake prave prizme?',
    correct: { label: 'Pravougaonici', valueKey: 'rectangles' },
    distractors: [
      {
        label: 'Trouglovi',
        valueKey: 'triangles',
        mistakeNote: 'Trouglovi su bočne strane svake piramide, dok su bočne strane prave prizme pravougaonici.'
      },
      {
        label: 'Krugovi',
        valueKey: 'circles',
        mistakeNote: 'Krugovi su osnove valjka i kupe, a prizma je poliedar ograničen mnogouglovima.'
      },
      {
        label: 'Trapezi',
        valueKey: 'trapezoids',
        mistakeNote: 'Kod prave prizme bočne ivice su normalne na osnove i jednake dužine, pa su sve bočne strane pravougaonici.'
      }
    ],
    hint: 'Kod prave prizme bočne ivice su paralelne, jednake i normalne na ravni osnova.',
    steps: [
      'Bočne ivice prave prizme stoje pod uglom od [[90°]] u odnosu na ivice osnova.',
      'Zato je svaka bočna strana prave prizme pravougaonik (uključujući i kvadrat kao poseban pravougaonik).'
    ]
  },
  {
    visual: null,
    prompt: 'Kakvog oblika su bočne strane svake piramide?',
    correct: { label: 'Trouglovi', valueKey: 'triangles' },
    distractors: [
      {
        label: 'Pravougaonici',
        valueKey: 'rectangles',
        mistakeNote: 'Pravougaonici su bočne strane prave prizme, dok se kod piramide bočne ivice spajaju u jednom vrhu.'
      },
      {
        label: 'Kvadrati',
        valueKey: 'squares',
        mistakeNote: 'Kvadrat može biti osnova četvorostrane piramide, ali bočne strane su uvek trouglovi.'
      },
      {
        label: 'Trapezi',
        valueKey: 'trapezoids',
        mistakeNote: 'Bočne strane piramide spajaju ivicu osnove sa jednim vrhom, pa su uvek trouglovi.'
      }
    ],
    hint: 'Svaka bočna strana piramide povezuje jednu ivicu osnove sa zajedničkim vrhom piramide.',
    steps: [
      'Svaka bočna strana piramide ima dva temena na osnovi i treće teme u vrhu piramide.',
      'Mnogougao sa tri temena je trougao, pa su sve bočne strane piramide trouglovi.'
    ]
  },
  {
    visual: null,
    prompt: 'Koje od ponuđenih geometrijskih tela nema nijednu ravnu stranu niti ivicu?',
    correct: { label: 'Lopta', valueKey: 'sphere' },
    distractors: [
      {
        label: 'Valjak',
        valueKey: 'cylinder',
        mistakeNote: 'Valjak ima dve ravne kružne osnove.'
      },
      {
        label: 'Kupa',
        valueKey: 'cone',
        mistakeNote: 'Kupa ima jednu ravnu kružnu osnovu i vrh.'
      },
      {
        label: 'Kocka',
        valueKey: 'cube',
        mistakeNote: 'Kocka je poliedar sa [[6]] ravnih kvadratnih strana i [[12]] ivica.'
      }
    ],
    hint: 'Uporedi osnove ponuđenih tela: valjak ima dve ravne osnove, kupa jednu, a jedno telo nema nijednu.',
    steps: [
      'Kocka ima [[6]] ravnih strana, valjak ima [[2]] ravne kružne osnove, a kupa ima [[1]] ravnu kružnu osnovu.',
      'Jedino lopta nema nijednu ravnu stranu niti ivicu.'
    ]
  }
];

function genGeoB5_4() {
  const item = pick(REVOLVE_AND_CONCEPT_B5_4);
  const { options, correctOptionId } = buildMc4Options(item.correct, item.distractors);

  return {
    id: nextTaskId(TOPIC_5, 'GEO-B5-4'),
    topicId: TOPIC_5,
    archetype: 'GEO-B5-4',
    kind: 'mc4',
    prompt: item.prompt,
    visual: item.visual ? { ...item.visual } : null,
    options,
    correctOptionId,
    answer: {
      display: item.correct.label,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: item.hint,
    steps: item.steps
  };
}

/* ============================================================================
 * MAPA GENERATORA I REGISTRACIJA (5 tema × 18 arhetipova)
 * ============================================================================ */

export const GEOMETRIJA_BASIC_GENERATORS = {
  [TOPIC_1]: [
    { id: 'geometrija-basic-B1-1', archetype: 'GEO-B1-1', kind: 'mc4', generate: genGeoB1_1 },
    { id: 'geometrija-basic-B1-2', archetype: 'GEO-B1-2', kind: 'num', generate: genGeoB1_2 },
    { id: 'geometrija-basic-B1-3', archetype: 'GEO-B1-3', kind: 'mc4', generate: genGeoB1_3 },
    { id: 'geometrija-basic-B1-4', archetype: 'GEO-B1-4', kind: 'num', generate: genGeoB1_4 }
  ],
  [TOPIC_2]: [
    { id: 'geometrija-basic-B2-1', archetype: 'GEO-B2-1', kind: 'num', generate: genGeoB2_1 },
    { id: 'geometrija-basic-B2-2', archetype: 'GEO-B2-2', kind: 'mc4', generate: genGeoB2_2 },
    { id: 'geometrija-basic-B2-3', archetype: 'GEO-B2-3', kind: 'mc4', generate: genGeoB2_3 },
    { id: 'geometrija-basic-B2-4', archetype: 'GEO-B2-4', kind: 'num', generate: genGeoB2_4 }
  ],
  [TOPIC_3]: [
    { id: 'geometrija-basic-B3-1', archetype: 'GEO-B3-1', kind: 'mc4', generate: genGeoB3_1 },
    { id: 'geometrija-basic-B3-2', archetype: 'GEO-B3-2', kind: 'mc4', generate: genGeoB3_2 },
    { id: 'geometrija-basic-B3-3', archetype: 'GEO-B3-3', kind: 'mc4', generate: genGeoB3_3 }
  ],
  [TOPIC_4]: [
    { id: 'geometrija-basic-B4-1', archetype: 'GEO-B4-1', kind: 'mc4', generate: genGeoB4_1 },
    { id: 'geometrija-basic-B4-2', archetype: 'GEO-B4-2', kind: 'num', generate: genGeoB4_2 },
    { id: 'geometrija-basic-B4-3', archetype: 'GEO-B4-3', kind: 'mc4', generate: genGeoB4_3 }
  ],
  [TOPIC_5]: [
    { id: 'geometrija-basic-B5-1', archetype: 'GEO-B5-1', kind: 'mc4', generate: genGeoB5_1 },
    { id: 'geometrija-basic-B5-2', archetype: 'GEO-B5-2', kind: 'num', generate: genGeoB5_2 },
    { id: 'geometrija-basic-B5-3', archetype: 'GEO-B5-3', kind: 'mc4', generate: genGeoB5_3 },
    { id: 'geometrija-basic-B5-4', archetype: 'GEO-B5-4', kind: 'mc4', generate: genGeoB5_4 }
  ]
};

export const ALL_GEOMETRIJA_BASIC_GENERATORS = Object.values(GEOMETRIJA_BASIC_GENERATORS).flat();

/**
 * Registruje sve generatore za MA.1.3 (geometrija:basic:1..5) u centralni registar.
 * Idempotentno: može se bezbedno pozvati više puta.
 */
export function registerGeometrijaBasicTasks() {
  for (const [topicId, generators] of Object.entries(GEOMETRIJA_BASIC_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}

// Automatska registracija pri uvozu modula
registerGeometrijaBasicTasks();
