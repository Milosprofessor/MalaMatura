/**
 * Faza 2 — Matematički generatori za oblast:
 * Geometrija — Napredni nivo (MA.3.3)
 *
 * Pokriva svih 5 tema (geometrija:advanced:1 .. 5) i tačno 18 pedagoških arhetipova
 * (GEO-N1-1 .. GEO-N5-3: 8 mc4 + 10 num).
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

/* ============================================================================
 * TEMA 1: Višestepena primena Pitagorine teoreme u složenim ravanskim
 *         figurama i koordinatnom sistemu (MA.3.3)
 * ============================================================================ */

const TOPIC_1 = 'geometrija:advanced:1';

/**
 * GEO-N1-1 (num, visual: coordinate-plane): Rastojanje dve tačke u koordinatnom sistemu.
 */
function genGEON1_1() {
  const CASES = [
    { x1: -2, y1: -1, x2: 1, y2: 3, dx: 3, dy: 4, d: 5 },
    { x1: -3, y1: 2, x2: 1, y2: -1, dx: 4, dy: 3, d: 5 },
    { x1: -4, y1: -3, x2: 2, y2: 5, dx: 6, dy: 8, d: 10 },
    { x1: -3, y1: 4, x2: 5, y2: -2, dx: 8, dy: 6, d: 10 },
    { x1: -2, y1: -4, x2: 2, y2: -1, dx: 4, dy: 3, d: 5 },
    { x1: -5, y1: -2, x2: 3, y2: 4, dx: 8, dy: 6, d: 10 }
  ];
  const c = pick(CASES);

  return {
    id: nextTaskId(TOPIC_1, 'GEO-N1-1'),
    topicId: TOPIC_1,
    archetype: 'GEO-N1-1',
    kind: 'num',
    prompt: `U pravouglom koordinatnom sistemu date su tačke [[A(${fmtInt(c.x1)}, ${fmtInt(c.y1)})]] i [[B(${fmtInt(c.x2)}, ${fmtInt(c.y2)})]]. Izračunaj dužinu duži [[AB]] (rastojanje između tačaka [[A]] i [[B]]).`,
    hint: 'Primeni formulu za rastojanje (Pitagorinu teoremu): [[d = √((x₂ − x₁)² + (y₂ − y₁)²)]].',
    answer: {
      numericValue: c.d,
      display: `${c.d}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izračunamo katete (razlike koordinata): [[|x₂ − x₁| = |${fmtInt(c.x2)} − (${fmtInt(c.x1)})| = ${c.dx}]] i [[|y₂ − y₁| = |${fmtInt(c.y2)} − (${fmtInt(c.y1)})| = ${c.dy}]].`,
      `Po Pitagorinoj teoremi: [[AB = √(${c.dx}² + ${c.dy}²) = √(${c.dx * c.dx} + ${c.dy * c.dy}) = √${c.d * c.d} = ${c.d}]].`
    ],
    visual: {
      type: 'coordinate-plane',
      minX: -6,
      maxX: 6,
      minY: -6,
      maxY: 6,
      lines: [
        { x1: c.x1, y1: c.y1, x2: c.x2, y2: c.y2, color: '#C8432E', points: [] }
      ],
      points: [
        { x: c.x1, y: c.y1, label: 'A' },
        { x: c.x2, y: c.y2, label: 'B' }
      ]
    },
    meta: { ...c }
  };
}

/**
 * GEO-N1-2 (num, unit: 'cm'): Višestepena Pitagora u pravouglom ili jednakokrakom trapezu (obim ili dijagonala).
 */
function genGEON1_2() {
  const variant = pick(['rightTrapPerim', 'isoTrapDiag']);

  if (variant === 'rightTrapPerim') {
    const CASES = [
      { a: 14, b: 8, h: 8, c: 10 },  // dx=6, h=8 -> c=10, O=40
      { a: 17, b: 5, h: 5, c: 13 },  // dx=12, h=5 -> c=13, O=40
      { a: 15, b: 7, h: 15, c: 17 }, // dx=8, h=15 -> c=17, O=54
      { a: 13, b: 9, h: 3, c: 5 },   // dx=4, h=3 -> c=5, O=30
      { a: 22, b: 10, h: 9, c: 15 }, // dx=12, h=9 -> c=15, O=56
      { a: 20, b: 8, h: 16, c: 20 }  // dx=12, h=16 -> c=20, O=64
    ];
    const cs = pick(CASES);
    const dx = cs.a - cs.b;
    const perim = cs.a + cs.b + cs.h + cs.c;

    return {
      id: nextTaskId(TOPIC_1, 'GEO-N1-2'),
      topicId: TOPIC_1,
      archetype: 'GEO-N1-2',
      kind: 'num',
      prompt: `Osnovice pravouglog trapeza su [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]], a njegova visina iznosi [[h = ${cs.h} cm]]. Izračunaj OBIM tog trapeza (u [[cm]]).`,
      hint: 'Spuštanjem visine dobijaš pravougli trougao sa katetama [[h]] i [[a − b]]. Prvo nađi kosi krak [[c]], pa saberi sve četiri stranice (ne zaboravi da je jedan krak jednak visini [[h]]!).',
      answer: {
        numericValue: perim,
        display: `${perim}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Razlika osnovica je [[a − b = ${cs.a} − ${cs.b} = ${dx} cm]].`,
        `Kosi krak računamo Pitagorinom teoremom: [[c = √(${cs.h}² + ${dx}²) = √${cs.c * cs.c} = ${cs.c} cm]].`,
        `Obim pravouglog trapeza je [[O = a + b + h + c = ${cs.a} + ${cs.b} + ${cs.h} + ${cs.c} = ${perim} cm]].`
      ],
      visual: null,
      meta: { variant, ...cs, dx, perim }
    };
  }

  // variant === 'isoTrapDiag': jednakokraki trapez (a, b, h) -> dijagonala d = √(((a+b)/2)² + h²)
  const CASES = [
    { a: 12, b: 4, h: 6, m: 8, d: 10 },   // m=8, h=6 -> d=10
    { a: 16, b: 8, h: 5, m: 12, d: 13 },  // m=12, h=5 -> d=13
    { a: 18, b: 6, h: 9, m: 12, d: 15 },  // m=12, h=9 -> d=15
    { a: 20, b: 10, h: 8, m: 15, d: 17 }, // m=15, h=8 -> d=17
    { a: 22, b: 10, h: 12, m: 16, d: 20 } // m=16, h=12 -> d=20
  ];
  const cs = pick(CASES);

  return {
    id: nextTaskId(TOPIC_1, 'GEO-N1-2'),
    topicId: TOPIC_1,
    archetype: 'GEO-N1-2',
    kind: 'num',
    prompt: `Osnovice jednakokrakog trapeza su [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]], a njegova visina je [[h = ${cs.h} cm]]. Izračunaj dužinu dijagonale [[d]] tog trapeza (u [[cm]]).`,
    hint: 'Visina spuštena iz temena kraće osnovice deli veću osnovicu na odsečke [[(a − b)/2]] i [[(a + b)/2]]. Dijagonala je hipotenuza pravouglog trougla sa katetama [[(a + b)/2]] i [[h]]!',
    answer: {
      numericValue: cs.d,
      display: `${cs.d}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Projekcija dijagonale na veću osnovicu jednaka je srednjoj liniji: [[m = (a + b) / 2 = (${cs.a} + ${cs.b}) / 2 = ${cs.m} cm]].`,
      `Primenimo Pitagorinu teoremu: [[d = √(${cs.m}² + ${cs.h}²) = √(${cs.m * cs.m} + ${cs.h * cs.h}) = √${cs.d * cs.d} = ${cs.d} cm]].`
    ],
    visual: null,
    meta: { variant, ...cs }
  };
}

/**
 * GEO-N1-3 (num, unit: 'cm'): Visina na hipotenuzu pravouglog trougla h_c = (a·b)/c
 * ili dvostruka Pitagora u oštrouglom trouglu (13-14-15 i srodni).
 */
function genGEON1_3() {
  const variant = pick(['hypHeight', 'doublePyth']);

  if (variant === 'hypHeight') {
    const CASES = [
      { a: 15, b: 20, c: 25, hc: 12 },
      { a: 30, b: 40, c: 50, hc: 24 },
      { a: 45, b: 60, c: 75, hc: 36 },
      { a: 60, b: 80, c: 100, hc: 48 }
    ];
    const cs = pick(CASES);

    return {
      id: nextTaskId(TOPIC_1, 'GEO-N1-3'),
      topicId: TOPIC_1,
      archetype: 'GEO-N1-3',
      kind: 'num',
      prompt: `Katete pravouglog trougla su [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]]. Izračunaj dužinu visine [[h]] spuštene na hipotenuzu (u [[cm]]).`,
      hint: 'Prvo izračunaj hipotenuzu [[c]] Pitagorinom teoremom, pa izjednači površinu trougla na dva načina: [[(a · b) / 2 = (c · h) / 2]].',
      answer: {
        numericValue: cs.hc,
        display: `${cs.hc}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Hipotenuza je [[c = √(${cs.a}² + ${cs.b}²) = √${cs.c * cs.c} = ${cs.c} cm]].`,
        `Iz [[a · b = c · h]] sledi [[h = (${cs.a} · ${cs.b}) / ${cs.c} = ${cs.a * cs.b} / ${cs.c} = ${cs.hc} cm]].`
      ],
      visual: null,
      meta: { variant, ...cs }
    };
  }

  // variant === 'doublePyth': Oštrougli trougao sa stranicama a, b i visinom h -> osnovica c = x1 + x2
  const CASES = [
    { a: 13, b: 15, h: 12, x1: 5, x2: 9 },   // c = 14
    { a: 10, b: 17, h: 8, x1: 6, x2: 15 },   // c = 21
    { a: 20, b: 13, h: 12, x1: 16, x2: 5 },  // c = 21
    { a: 25, b: 26, h: 24, x1: 7, x2: 10 },  // c = 17
    { a: 15, b: 20, h: 12, x1: 9, x2: 16 }   // c = 25
  ];
  const cs = pick(CASES);
  const baseC = cs.x1 + cs.x2;

  return {
    id: nextTaskId(TOPIC_1, 'GEO-N1-3'),
    topicId: TOPIC_1,
    archetype: 'GEO-N1-3',
    kind: 'num',
    prompt: `U oštrouglom trouglu [[ABC]] stranice su [[AC = ${cs.a} cm]] i [[BC = ${cs.b} cm]], a visina spuštena iz temena [[C]] na stranicu [[AB]] iznosi [[h = ${cs.h} cm]]. Izračunaj dužinu stranice [[AB]] (u [[cm]]).`,
    hint: 'Visina deli trougao na dva pravougla trougla — primeni Pitagorinu teoremu na svaki od njih i saberi dobijene odsečke osnovice.',
    answer: {
      numericValue: baseC,
      display: `${baseC}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `U levom pravouglom trouglu: [[x₁ = √(${cs.a}² − ${cs.h}²) = √${cs.x1 * cs.x1} = ${cs.x1} cm]].`,
      `U desnom pravouglom trouglu: [[x₂ = √(${cs.b}² − ${cs.h}²) = √${cs.x2 * cs.x2} = ${cs.x2} cm]].`,
      `Cela stranica je [[AB = ${cs.x1} + ${cs.x2} = ${baseC} cm]].`
    ],
    visual: null,
    meta: { variant, ...cs, baseC }
  };
}

/**
 * GEO-N1-4 (mc4): Poluprečnik opisane i upisane kružnice pravouglog i jednakostraničnog trougla.
 */
function genGEON1_4() {
  const variant = pick(['rightIncircle', 'equilateralCircle']);

  if (variant === 'rightIncircle') {
    const CASES = [
      { a: 6, b: 8, c: 10 },   // r = 2, R = 5
      { a: 9, b: 12, c: 15 },  // r = 3, R = 7,5
      { a: 12, b: 16, c: 20 }, // r = 4, R = 10
      { a: 5, b: 12, c: 13 },  // r = 2, R = 6,5
      { a: 8, b: 15, c: 17 },  // r = 3, R = 8,5
      { a: 10, b: 24, c: 26 }  // r = 4, R = 13
    ];
    const cs = pick(CASES);
    const r = (cs.a + cs.b - cs.c) / 2;

    const candidates = [
      {
        label: `[[${cs.c / 2 === Math.floor(cs.c / 2) ? cs.c / 2 : `${Math.floor(cs.c / 2)},5`} cm]]`,
        valueKey: `R:${cs.c}`,
        mistakeNote: `[[c / 2]] je poluprečnik OPISANE kružnice ([[R]]), a zadatak traži poluprečnik UPISANE kružnice [[r = (a + b − c) / 2]]!`
      },
      {
        label: `[[${2 * r} cm]]`,
        valueKey: `d:${2 * r}`,
        mistakeNote: `[[a + b − c = ${2 * r} cm]] je PREČNIK upisane kružnice — za poluprečnik podeli sa [[2]]: [[r = ${r} cm]]!`
      },
      {
        label: `[[${r + 1} cm]]`,
        valueKey: `off:${r + 1}`,
        mistakeNote: `Primeni formulu [[r = (${cs.a} + ${cs.b} − ${cs.c}) / 2 = ${r} cm]].`
      },
      {
        label: `[[${Math.max(1, r - 1)} cm]]`,
        valueKey: `off2:${Math.max(1, r - 1)}`,
        mistakeNote: `Proveri izračunavanje: [[r = (${cs.a} + ${cs.b} − ${cs.c}) / 2 = ${r} cm]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${r} cm]]`, valueKey: `r:${r}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'GEO-N1-4'),
      topicId: TOPIC_1,
      archetype: 'GEO-N1-4',
      kind: 'mc4',
      prompt: `Katete pravouglog trougla su [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]]. Koliki je poluprečnik [[r]] kružnice UPISANE u taj trougao?`,
      hint: 'Prvo nađi hipotenuzu [[c]] Pitagorinom teoremom, pa primeni formulu [[r = (a + b − c) / 2]].',
      options,
      correctOptionId,
      answer: {
        numericValue: r,
        display: `[[${r} cm]]`,
        unit: ''
      },
      steps: [
        `Hipotenuza pravouglog trougla je [[c = √(${cs.a}² + ${cs.b}²) = ${cs.c} cm]].`,
        `Poluprečnik upisane kružnice iznosi [[r = (a + b − c) / 2 = (${cs.a} + ${cs.b} − ${cs.c}) / 2 = ${r} cm]].`
      ],
      visual: null,
      meta: { variant, ...cs, r }
    };
  }

  // variant === 'equilateralCircle': R = (a√3)/3 ili r = (a√3)/6 za a umnožak 6
  const a = pick([6, 12, 18, 24]);
  const askR = pick([true, false]);
  const coeffR = a / 3;
  const coeffr = a / 6;
  const ansCoeff = askR ? coeffR : coeffr;
  const otherCoeff = askR ? coeffr : coeffR;
  const ansStr = `${ansCoeff}√3 cm`;

  const candidates = [
    {
      label: `[[${otherCoeff}√3 cm]]`,
      valueKey: `other:${otherCoeff}`,
      mistakeNote: askR
        ? `[[${otherCoeff}√3 cm]] je poluprečnik UPISANE kružnice ([[r = h / 3]]), a opisani je dvostruko veći ([[R = 2h / 3 = ${ansStr}]])!`
        : `[[${otherCoeff}√3 cm]] je poluprečnik OPISANE kružnice ([[R = 2h / 3]]), a upisani je dvostruko manji ([[r = h / 3 = ${ansStr}]])!`
    },
    {
      label: `[[${a / 2}√3 cm]]`,
      valueKey: `h:${a / 2}`,
      mistakeNote: `[[${a / 2}√3 cm]] je cela VISINA jednakostraničnog trougla ([[h = (a√3)/2]]), a ne poluprečnik kružnice!`
    },
    {
      label: `[[${ansCoeff} cm]]`,
      valueKey: `noRoot:${ansCoeff}`,
      mistakeNote: `Ne zaboravi faktor [[√3]] iz visine jednakostraničnog trougla: tačan odgovor je [[${ansStr}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: `ans:${ansCoeff}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'GEO-N1-4'),
    topicId: TOPIC_1,
    archetype: 'GEO-N1-4',
    kind: 'mc4',
    prompt: `Stranica jednakostraničnog trougla je [[a = ${a} cm]]. Koliki je poluprečnik kružnice ${askR ? 'OPISANE oko' : 'UPISANE u'} taj trougao?`,
    hint: askR
      ? 'Za jednakostranični trougao važi [[R = (2/3) · h = (a√3) / 3]].'
      : 'Za jednakostranični trougao važi [[r = (1/3) · h = (a√3) / 6]].',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: [
      `Visina jednakostraničnog trougla je [[h = (${a}√3) / 2 = ${a / 2}√3 cm]].`,
      askR
        ? `Poluprečnik opisane kružnice je [[R = (2 · h) / 3 = ${ansStr}]].`
        : `Poluprečnik upisane kružnice je [[r = h / 3 = ${ansStr}]].`
    ],
    visual: null,
    meta: { variant, a, askR, ansCoeff }
  };
}

/* ============================================================================
 * TEMA 2: Kombinovanje sličnosti trouglova, podudarnosti i osobina
 *         četvorouglova i kružnice u zaključivanju i dokazima
 * ============================================================================ */

const TOPIC_2 = 'geometrija:advanced:2';

/**
 * GEO-N2-1 (num, unit: 'cm'): Tetiva i rastojanje od centra kružnice ((t/2)² + d² = r²).
 */
function genGEON2_1() {
  const CASES = [
    { halfT: 4, d: 3, r: 5 },
    { halfT: 3, d: 4, r: 5 },
    { halfT: 8, d: 6, r: 10 },
    { halfT: 12, d: 5, r: 13 },
    { halfT: 15, d: 8, r: 17 },
    { halfT: 24, d: 7, r: 25 },
    { halfT: 9, d: 12, r: 15 }
  ];
  const c = pick(CASES);
  const fullT = 2 * c.halfT;
  const askChord = pick([true, false]);

  if (askChord) {
    return {
      id: nextTaskId(TOPIC_2, 'GEO-N2-1'),
      topicId: TOPIC_2,
      archetype: 'GEO-N2-1',
      kind: 'num',
      prompt: `Poluprečnik kružnice je [[r = ${c.r} cm]], a tetiva [[AB]] nalazi se na rastojanju [[d = ${c.d} cm]] od centra kružnice. Izračunaj dužinu tetive [[AB]] (u [[cm]]).`,
      hint: 'Normala iz centra na tetivu polovi tetivu! Primeni Pitagorinu teoremu na trougao sa katetama [[d]] i [[AB / 2]] i hipotenuzom [[r]], pa dobijenu polovinu pomnoži sa [[2]].',
      answer: {
        numericValue: fullT,
        display: `${fullT}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Polovina tetive je [[t / 2 = √(${c.r}² − ${c.d}²) = √(${c.r * c.r} − ${c.d * c.d}) = √${c.halfT * c.halfT} = ${c.halfT} cm]].`,
        `Cela dužina tetive je [[AB = 2 · ${c.halfT} = ${fullT} cm]].`
      ],
      visual: null,
      meta: { askChord, ...c, fullT }
    };
  }

  return {
    id: nextTaskId(TOPIC_2, 'GEO-N2-1'),
    topicId: TOPIC_2,
    archetype: 'GEO-N2-1',
    kind: 'num',
    prompt: `U kružnici poluprečnika [[r = ${c.r} cm]] povučena je tetiva dužine [[t = ${fullT} cm]]. Na kom rastojanju [[d]] od centra kružnice se nalazi ta tetiva (u [[cm]])?`,
    hint: `Prvo podeli tetivu napola ([[t / 2 = ${c.halfT} cm]]), pa primeni Pitagorinu teoremu sa poluprečnikom [[r = ${c.r} cm]] kao hipotenuzom.`,
    answer: {
      numericValue: c.d,
      display: `${c.d}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Polovina tetive je [[t / 2 = ${fullT} : 2 = ${c.halfT} cm]].`,
      `Rastojanje od centra je [[d = √(${c.r}² − ${c.halfT}²) = √${c.d * c.d} = ${c.d} cm]].`
    ],
    visual: null,
    meta: { askChord, ...c, fullT }
  };
}

/**
 * GEO-N2-2 (mc4): Tetivni četvorougao (α + γ = 180°) i tangentni jednakokraki trapez (2c = a + b).
 */
function genGEON2_2() {
  const variant = pick(['cyclicRatio', 'tangentTrap']);

  if (variant === 'cyclicRatio') {
    const CASES = [
      { p: 2, q: 3 }, // 72°, 108°
      { p: 1, q: 3 }, // 45°, 135°
      { p: 2, q: 7 }, // 40°, 140°
      { p: 4, q: 5 }, // 80°, 100°
      { p: 3, q: 7 }, // 54°, 126°
      { p: 5, q: 7 }  // 75°, 105°
    ];
    const c = pick(CASES);
    const unit = 180 / (c.p + c.q);
    const alpha = c.p * unit;
    const gamma = c.q * unit;
    const askLarger = pick([true, false]);
    const ans = askLarger ? gamma : alpha;
    const other = askLarger ? alpha : gamma;

    const candidates = [
      {
        label: `[[${other}°]]`,
        valueKey: `deg:${other}`,
        mistakeNote: `[[${other}°]] je ${askLarger ? 'manji' : 'veći'} od dva naspramna ugla, a zadatak traži ${askLarger ? 'VEĆI' : 'MANJI'}!`
      },
      {
        label: `[[${Math.round((ans * 2))}°]]`,
        valueKey: `deg2:${ans * 2}`,
        mistakeNote: 'Zbir naspramnih uglova tetivnog četvorougla je [[180°]], a ne [[360°]]!'
      },
      {
        label: `[[${ans - 10}°]]`,
        valueKey: `off:${ans - 10}`,
        mistakeNote: `Iz [[${c.p}k + ${c.q}k = 180°]] dobijamo [[k = ${unit}°]], pa je traženi ugao [[${ans}°]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ans}°]]`, valueKey: `deg:${ans}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'GEO-N2-2'),
      topicId: TOPIC_2,
      archetype: 'GEO-N2-2',
      kind: 'mc4',
      prompt: `Dva naspramna ugla tetivnog četvorougla (četvorougla upisanog u kružnicu) odnose se kao [[${c.p} : ${c.q}]]. Koliki je ${askLarger ? 'VEĆI' : 'MANJI'} od ta dva ugla?`,
      hint: 'U svakom tetivnom četvorouglu zbir naspramnih uglova iznosi [[180°]].',
      options,
      correctOptionId,
      answer: {
        numericValue: ans,
        display: `[[${ans}°]]`,
        unit: ''
      },
      steps: [
        `Zbir naspramnih uglova tetivnog četvorougla je [[180°]]: [[${c.p}k + ${c.q}k = 180°]] ⇒ [[${c.p + c.q}k = 180°]] ⇒ [[k = ${unit}°]].`,
        `Uglovi su [[${alpha}°]] i [[${gamma}°]], pa je traženi ugao [[${ans}°]].`
      ],
      visual: null,
      meta: { variant, ...c, alpha, gamma, ans }
    };
  }

  // variant === 'tangentTrap': jednakokraki trapez opisan oko kružnice -> 2c = a + b, O = 2(a + b)
  const a = pick([10, 12, 14, 16, 18]);
  const b = pick([4, 6, 8]);
  const leg = (a + b) / 2;
  const perim = 2 * (a + b);

  const candidates = [
    {
      label: `[[${a + b} cm]]`,
      valueKey: `ab:${a + b}`,
      mistakeNote: `[[${a + b} cm]] je samo zbir dve osnovice — u tangentnom četvorouglu i zbir krakova je [[${a + b} cm]], pa je obim [[${perim} cm]]!`
    },
    {
      label: `[[${leg} cm]]`,
      valueKey: `leg:${leg}`,
      mistakeNote: `[[${leg} cm]] je dužina jednog kraka, a zadatak traži ceo OBIM trapeza ([[${perim} cm]])!`
    },
    {
      label: `[[${perim - 4} cm]]`,
      valueKey: `off:${perim - 4}`,
      mistakeNote: `U tangentnom četvorouglu važi [[a + b = 2c]], pa je [[O = 2(a + b) = ${perim} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${perim} cm]]`, valueKey: `O:${perim}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'GEO-N2-2'),
    topicId: TOPIC_2,
    archetype: 'GEO-N2-2',
    kind: 'mc4',
    prompt: `Oko kružnice je opisan jednakokraki trapez čije su osnovice [[a = ${a} cm]] i [[b = ${b} cm]]. Koliki je OBIM tog trapeza?`,
    hint: 'U svakom tangentnom četvorouglu zbir naspramnih stranica je jednak: [[a + b = c + c = 2c]].',
    options,
    correctOptionId,
    answer: {
      numericValue: perim,
      display: `[[${perim} cm]]`,
      unit: ''
    },
    steps: [
      `Po svojstvu tangentnog četvorougla: [[2c = a + b = ${a} + ${b} = ${a + b} cm]] (svaki krak je [[c = ${leg} cm]]).`,
      `Obim trapeza je [[O = a + b + 2c = ${a + b} + ${a + b} = ${perim} cm]].`
    ],
    visual: null,
    meta: { variant, a, b, leg, perim }
  };
}

/**
 * GEO-N2-3 (num, unit: 'cm'): Sličnost trouglova (dijagonale trapeza a/b = OA/OC ili Euklidova teorema h² = p·q).
 */
function genGEON2_3() {
  const variant = pick(['euclidHeight', 'trapDiags']);

  if (variant === 'euclidHeight') {
    const CASES = [
      { p: 4, q: 9, h: 6 },
      { p: 2, q: 8, h: 4 },
      { p: 4, q: 16, h: 8 },
      { p: 9, q: 16, h: 12 },
      { p: 3, q: 12, h: 6 },
      { p: 5, q: 20, h: 10 },
      { p: 8, q: 18, h: 12 }
    ];
    const cs = pick(CASES);

    return {
      id: nextTaskId(TOPIC_2, 'GEO-N2-3'),
      topicId: TOPIC_2,
      archetype: 'GEO-N2-3',
      kind: 'num',
      prompt: `Visina pravouglog trougla spuštena na hipotenuzu deli hipotenuzu na odsečke dužina [[p = ${cs.p} cm]] i [[q = ${cs.q} cm]]. Izračunaj dužinu te visine [[h]] (u [[cm]]).`,
      hint: 'Visina deli pravougli trougao na dva slična pravougla trougla iz čega sledi [[p : h = h : q]], odnosno [[h² = p · q]].',
      answer: {
        numericValue: cs.h,
        display: `${cs.h}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Iz sličnosti pravouglih trouglova sledi Euklidova relacija [[h² = p · q = ${cs.p} · ${cs.q} = ${cs.p * cs.q}]].`,
        `Korenovanjem dobijamo [[h = √${cs.p * cs.q} = ${cs.h} cm]].`
      ],
      visual: null,
      meta: { variant, ...cs }
    };
  }

  // variant === 'trapDiags': dijagonale trapeza osnovica a, b seku se u O -> ΔAOB ~ ΔCOD => OA/OC = a/b
  const CASES = [
    { a: 12, b: 8, oc: 6, oa: 9 },
    { a: 15, b: 10, oc: 4, oa: 6 },
    { a: 18, b: 12, oc: 8, oa: 12 },
    { a: 14, b: 7, oc: 5, oa: 10 },
    { a: 20, b: 8, oc: 6, oa: 15 },
    { a: 16, b: 12, oc: 9, oa: 12 }
  ];
  const cs = pick(CASES);

  return {
    id: nextTaskId(TOPIC_2, 'GEO-N2-3'),
    topicId: TOPIC_2,
    archetype: 'GEO-N2-3',
    kind: 'num',
    prompt: `U trapezu [[ABCD]] sa osnovicama [[AB = ${cs.a} cm]] i [[CD = ${cs.b} cm]], dijagonale [[AC]] i [[BD]] seku se u tački [[O]]. Ako je [[OC = ${cs.oc} cm]], izračunaj dužinu odsečka [[OA]] (u [[cm]]).`,
    hint: 'Trouglovi [[ΔAOB]] i [[ΔCOD]] su slični (imaju jednake uglove na paralelnim osnovicama), pa je [[OA / OC = AB / CD]].',
    answer: {
      numericValue: cs.oa,
      display: `${cs.oa}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz sličnosti [[ΔAOB ∼ ΔCOD]] sledi proporcija [[OA / ${cs.oc} = ${cs.a} / ${cs.b}]].`,
      `Izračunamo [[OA = (${cs.a} · ${cs.oc}) / ${cs.b} = ${cs.oa} cm]].`
    ],
    visual: null,
    meta: { variant, ...cs }
  };
}

/**
 * GEO-N2-4 (mc4): Dve tangente PA i PB iz spoljašnje tačke P na kružnicu — ugao ∠APB i centralni/periferijski ugao.
 */
function genGEON2_4() {
  const phi = pick([40, 50, 60, 70, 80, 100]);
  const central = 180 - phi;
  const periph = central / 2;
  const askPeriph = pick([true, false]);
  const ans = askPeriph ? periph : central;

  const candidates = [
    {
      label: `[[${askPeriph ? central : periph}°]]`,
      valueKey: `other:${askPeriph ? central : periph}`,
      mistakeNote: askPeriph
        ? `[[${central}°]] je CENTRALNI ugao [[∠AOB]], a periferijski ugao nad lukom [[AB]] je upola manji ([[${periph}°]])!`
        : `[[${periph}°]] je periferijski ugao, dok je centralni ugao [[∠AOB = 180° − ${phi}° = ${central}°]]!`
    },
    {
      label: `[[${phi}°]]`,
      valueKey: `phi:${phi}`,
      mistakeNote: `U četvorouglu [[OAPB]] dva ugla u dodirnim tačkama su po [[90°]], pa je [[∠AOB + ∠APB = 180°]]!`
    },
    {
      label: `[[${central - 20}°]]`,
      valueKey: `off:${central - 20}`,
      mistakeNote: `Zbir uglova [[∠AOB + ∠APB = 180°]] daje [[∠AOB = ${central}°]]${askPeriph ? `, a periferijski [[${periph}°]]` : ''}.`
    },
    {
      label: `[[${ans + 15}°]]`,
      valueKey: `plus15:${ans + 15}`,
      mistakeNote: `Proveri izračunavanje: centralni ugao je [[180° − ${phi}° = ${central}°]], a periferijski je njegova polovina ([[${periph}°]]).`
    },
    {
      label: `[[${Math.max(10, ans - 15)}°]]`,
      valueKey: `minus15:${Math.max(10, ans - 15)}`,
      mistakeNote: `Prvo nađi centralni ugao [[180° − ${phi}° = ${central}°]]${askPeriph ? `, pa ga podeli sa [[2]] da dobiješ [[${periph}°]]` : ''}.`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ans}°]]`, valueKey: `ans:${ans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'GEO-N2-4'),
    topicId: TOPIC_2,
    archetype: 'GEO-N2-4',
    kind: 'mc4',
    prompt: askPeriph
      ? `Iz tačke [[P]] van kružnice povučene su tangente [[PA]] i [[PB]] koje zaklapaju ugao [[∠APB = ${phi}°]]. Koliki je oštar periferijski ugao nad manjim lukom [[AB]]?`
      : `Iz tačke [[P]] van kružnice sa centrom [[O]] povučene su tangente [[PA]] i [[PB]] koje zaklapaju ugao [[∠APB = ${phi}°]]. Koliki je centralni ugao [[∠AOB]]?`,
    hint: 'Poluprečnici [[OA]] i [[OB]] su normalni na tangente (po [[90°]]), pa u četvorouglu [[OAPB]] važi [[∠AOB + ∠APB = 180°]].',
    options,
    correctOptionId,
    answer: {
      numericValue: ans,
      display: `[[${ans}°]]`,
      unit: ''
    },
    steps: [
      `U četvorouglu [[OAPB]] uglovi kod [[A]] i [[B]] su po [[90°]], pa je centralni ugao [[∠AOB = 180° − ${phi}° = ${central}°]].`,
      askPeriph
        ? `Periferijski ugao nad istim lukom je polovina centralnog: [[${central}° : 2 = ${periph}°]].`
        : `Dakle, centralni ugao iznosi [[∠AOB = ${central}°]].`
    ],
    visual: null,
    meta: { phi, central, periph, askPeriph, ans }
  };
}

/* ============================================================================
 * TEMA 3: Karakteristični preseci geometrijskih tela
 *         (dijagonalni, osni i poprečni presek)
 * ============================================================================ */

const TOPIC_3 = 'geometrija:advanced:3';

/**
 * GEO-N3-1 (num, unit: 'cm²', visual: geo-space-section): Površina osnog preseka valjka i kupe.
 */
function genGEON3_1() {
  const variant = pick(['coneAxial', 'cylinderAxial']);

  if (variant === 'coneAxial') {
    const CASES = [
      { r: 3, H: 4, s: 5 },
      { r: 6, H: 8, s: 10 },
      { r: 5, H: 12, s: 13 },
      { r: 8, H: 15, s: 17 },
      { r: 9, H: 12, s: 15 },
      { r: 7, H: 24, s: 25 }
    ];
    const cs = pick(CASES);
    const area = cs.r * cs.H; // P = (2r · H) / 2 = r · H

    return {
      id: nextTaskId(TOPIC_3, 'GEO-N3-1'),
      topicId: TOPIC_3,
      archetype: 'GEO-N3-1',
      kind: 'num',
      prompt: `Poluprečnik osnove prave kupe je [[r = ${cs.r} cm]], a njena izvodnica je [[s = ${cs.s} cm]]. Izračunaj površinu OSNOG PRESEKA te kupe (u [[cm²]]).`,
      hint: 'Osni presek kupe je jednakokraki trougao osnovice [[2r]] i visine [[H]]. Prvo izračunaj [[H]] iz [[H² = s² − r²]], pa površinu [[P = (2r · H) / 2 = r · H]].',
      answer: {
        numericValue: area,
        display: `${area}`,
        unit: 'cm²'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Iz pravouglog trougla u osnom preseku: [[H = √(${cs.s}² − ${cs.r}²) = √${cs.H * cs.H} = ${cs.H} cm]].`,
        `Površina osnog preseka je [[P = (2r · H) / 2 = r · H = ${cs.r} · ${cs.H} = ${area} cm²]].`
      ],
      visual: {
        type: 'geo-space-section',
        mode: 'cone-axial',
        rLabel: `r = ${cs.r} cm`,
        HLabel: 'H = ?',
        sLabel: `s = ${cs.s} cm`
      },
      meta: { variant, ...cs, area }
    };
  }

  // variant === 'cylinderAxial': valjak sa poluprečnikom r i dijagonalom osnog preseka D -> H, pa P = 2r·H
  const CASES = [
    { r: 3, H: 8, D: 10 },   // 2r=6, H=8, D=10 -> P=48
    { r: 4, H: 6, D: 10 },   // 2r=8, H=6, D=10 -> P=48
    { r: 6, H: 5, D: 13 },   // 2r=12, H=5, D=13 -> P=60
    { r: 5, H: 24, D: 26 },  // 2r=10, H=24, D=26 -> P=240
    { r: 4, H: 15, D: 17 },  // 2r=8, H=15, D=17 -> P=120
    { r: 6, H: 16, D: 20 }   // 2r=12, H=16, D=20 -> P=192
  ];
  const cs = pick(CASES);
  const diam = 2 * cs.r;
  const area = diam * cs.H;

  return {
    id: nextTaskId(TOPIC_3, 'GEO-N3-1'),
    topicId: TOPIC_3,
    archetype: 'GEO-N3-1',
    kind: 'num',
    prompt: `Poluprečnik osnove pravog valjka je [[r = ${cs.r} cm]], a dijagonala njegovog osnog preseka iznosi [[D = ${cs.D} cm]]. Izračunaj površinu OSNOG PRESEKA tog valjka (u [[cm²]]).`,
    hint: `Osni presek valjka je pravougaonik stranica [[2r = ${diam} cm]] i [[H]]. Izračunaj [[H]] iz [[H² = D² − (2r)²]], pa [[P = 2r · H]].`,
    answer: {
      numericValue: area,
      display: `${area}`,
      unit: 'cm²'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Osnovica pravougaonog osnog preseka je prečnik [[2r = ${diam} cm]], pa je visina [[H = √(${cs.D}² − ${diam}²) = √${cs.H * cs.H} = ${cs.H} cm]].`,
      `Površina osnog preseka je [[P = 2r · H = ${diam} · ${cs.H} = ${area} cm²]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'cylinder-axial',
      rLabel: `2r = ${diam} cm`,
      HLabel: 'H = ?',
      diagLabel: `D = ${cs.D} cm`
    },
    meta: { variant, ...cs, diam, area }
  };
}

/**
 * GEO-N3-2 (mc4, visual: geo-space-section): Površina dijagonalnog preseka kocke (a²√2) i kvadratne prizme (aH√2).
 */
function genGEON3_2() {
  const variant = pick(['cubeDiagSec', 'prismDiagSec']);

  if (variant === 'cubeDiagSec') {
    const a = pick([4, 5, 6, 7, 8, 10]);
    const a2 = a * a;
    const ansStr = `${a2}√2 cm²`;

    const candidates = [
      {
        label: `[[${a2} cm²]]`,
        valueKey: `sq:${a2}`,
        mistakeNote: `[[${a2} cm²]] je površina jedne STRANE kocke — dijagonalni presek ima stranice [[a]] i [[a√2]], pa mu je površina [[${ansStr}]]!`
      },
      {
        label: `[[${a2}√3 cm²]]`,
        valueKey: `sq3:${a2}`,
        mistakeNote: '[[a√3]] je PROSTORNA dijagonala, dok je stranica dijagonalnog preseka dijagonala osnove [[d = a√2]]!'
      },
      {
        label: `[[${2 * a2} cm²]]`,
        valueKey: `sq2:${2 * a2}`,
        mistakeNote: `Dijagonalni presek je pravougaonik dimenzija [[${a} cm]] i [[${a}√2 cm]], pa je [[P = ${ansStr}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ansStr}]]`, valueKey: `ans:${a2}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'GEO-N3-2'),
      topicId: TOPIC_3,
      archetype: 'GEO-N3-2',
      kind: 'mc4',
      prompt: `Ivica kocke je [[a = ${a} cm]]. Kolika je površina njenog DIJAGONALNOG preseka?`,
      hint: 'Dijagonalni presek kocke je pravougaonik čije su stranice ivica kocke [[a]] i dijagonala osnove [[d = a√2]].',
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${ansStr}]]`,
        unit: ''
      },
      steps: [
        `Dijagonala osnove kocke je [[d = a√2 = ${a}√2 cm]].`,
        `Dijagonalni presek je pravougaonik stranica [[${a} cm]] i [[${a}√2 cm]], pa mu je površina [[P = ${a} · ${a}√2 = ${ansStr}]].`
      ],
      visual: {
        type: 'geo-space-section',
        mode: 'cuboid-diag',
        aLabel: `a = ${a} cm`,
        bLabel: `a = ${a} cm`,
        cLabel: `a = ${a} cm`,
        dBaseLabel: 'd = a√2'
      },
      meta: { variant, a, a2 }
    };
  }

  // variant === 'prismDiagSec': pravilna četvorostrana prizma (a, H) -> P_d = a·H·√2
  const a = pick([4, 5, 6, 8]);
  const H = pick([5, 7, 9, 10]);
  const prod = a * H;
  const ansStr = `${prod}√2 cm²`;

  const candidates = [
    {
      label: `[[${prod} cm²]]`,
      valueKey: `p:${prod}`,
      mistakeNote: `[[${prod} cm²]] je površina jedne bočne strane — dijagonalni presek ima osnovu [[d = a√2]], pa je [[P = ${ansStr}]]!`
    },
    {
      label: `[[${prod}√3 cm²]]`,
      valueKey: `p3:${prod}`,
      mistakeNote: 'Dijagonala kvadratne osnove je [[a√2]], a ne [[a√3]]!'
    },
    {
      label: `[[${2 * prod} cm²]]`,
      valueKey: `p2:${2 * prod}`,
      mistakeNote: `Osnova dijagonalnog preseka je [[${a}√2 cm]], a visina [[${H} cm]], pa je [[P = ${ansStr}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: `ans:${prod}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'GEO-N3-2'),
    topicId: TOPIC_3,
    archetype: 'GEO-N3-2',
    kind: 'mc4',
    prompt: `Osnovna ivica pravilne četvorostrane prizme je [[a = ${a} cm]], a njena visina iznosi [[H = ${H} cm]]. Kolika je površina dijagonalnog preseka te prizme?`,
    hint: 'Dijagonalni presek pravilne četvorostrane prizme je pravougaonik stranica [[d = a√2]] i [[H]].',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: [
      `Dijagonala kvadratne osnove je [[d = a√2 = ${a}√2 cm]].`,
      `Površina dijagonalnog preseka je [[P = d · H = ${a}√2 · ${H} = ${ansStr}]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'cuboid-diag',
      aLabel: `a = ${a} cm`,
      bLabel: `a = ${a} cm`,
      cLabel: `H = ${H} cm`,
      dBaseLabel: 'd = a√2'
    },
    meta: { variant, a, H, prod }
  };
}

/**
 * GEO-N3-3 (mc4): Poprečni presek piramide/kupe paralelan osnovi (sličnost k -> odnos površina k²).
 */
function genGEON3_3() {
  const CASES = [
    { fracText: 'na polovini visine ([[1/2]] od vrha)', p: 1, q: 2, B: 64 },   // P = 16
    { fracText: 'na polovini visine ([[1/2]] od vrha)', p: 1, q: 2, B: 100 },  // P = 25
    { fracText: 'na trećini visine od vrha ([[1/3]] od vrha)', p: 1, q: 3, B: 72 }, // P = 8
    { fracText: 'na trećini visine od vrha ([[1/3]] od vrha)', p: 1, q: 3, B: 90 }, // P = 10
    { fracText: 'na [[2/3]] visine od vrha', p: 2, q: 3, B: 81 },              // P = 36
    { fracText: 'na [[3/4]] visine od vrha', p: 3, q: 4, B: 64 }               // P = 36
  ];
  const c = pick(CASES);
  const ans = (c.B * c.p * c.p) / (c.q * c.q);
  const wrongLinear = Math.round((c.B * c.p) / c.q);
  const wrongHalf = Math.max(1, ans / 2 === Math.floor(ans / 2) ? ans / 2 : ans + 6);
  const wrongOther = ans + 8;
  const bodyName = pick(['piramida', 'kupa']);

  const candidates = [
    {
      label: `[[${wrongLinear} cm²]]`,
      valueKey: `lin:${wrongLinear}`,
      mistakeNote: `Zamka sličnosti! Dužine se smanjuju u odnosu [[${c.p}/${c.q}]], ali POVRŠINE se odnose kao KVADRAT koeficijenta: [[(${c.p}/${c.q})² = ${c.p * c.p}/${c.q * c.q}]]!`
    },
    {
      label: `[[${wrongHalf} cm²]]`,
      valueKey: `half:${wrongHalf}`,
      mistakeNote: `Površina poprečnog preseka je [[(${c.p}/${c.q})² · ${c.B} = (${c.p * c.p}/${c.q * c.q}) · ${c.B} = ${ans} cm²]].`
    },
    {
      label: `[[${wrongOther} cm²]]`,
      valueKey: `off:${wrongOther}`,
      mistakeNote: `Proveri kvadriranje koeficijenta sličnosti: [[${c.B} · (${c.p * c.p}/${c.q * c.q}) = ${ans} cm²]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ans} cm²]]`, valueKey: `ans:${ans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'GEO-N3-3'),
    topicId: TOPIC_3,
    archetype: 'GEO-N3-3',
    kind: 'mc4',
    prompt: `Prava ${bodyName} čija osnova ima površinu [[B = ${c.B} cm²]] presečena je ravni paralelnom osnovi ${c.fracText}. Kolika je površina tog poprečnog preseka?`,
    hint: `Poprečni presek paralelan osnovi je sličan osnovi sa koeficijentom sličnosti [[k = ${c.p}/${c.q}]]. Odnos površina jednak je [[k²]]!`,
    options,
    correctOptionId,
    answer: {
      numericValue: ans,
      display: `[[${ans} cm²]]`,
      unit: ''
    },
    steps: [
      `Koeficijent sličnosti preseka i osnove je [[k = ${c.p}/${c.q}]], pa je odnos površina [[k² = (${c.p}/${c.q})² = ${c.p * c.p}/${c.q * c.q}]].`,
      `Površina preseka iznosi [[P = ${c.B} · (${c.p * c.p}/${c.q * c.q}) = ${ans} cm²]].`
    ],
    visual: null,
    meta: { ...c, ans }
  };
}

/* ============================================================================
 * TEMA 4: Primena Pitagorine teoreme u prostoru
 *         (prostorna dijagonala, bočna ivica, apotema, izvodnica)
 * ============================================================================ */

const TOPIC_4 = 'geometrija:advanced:4';

/**
 * GEO-N4-1 (num, unit: 'cm', visual: geo-space-section cuboid-diag): Prostorna dijagonala kvadra D = √(a² + b² + c²).
 */
function genGEON4_1() {
  const CASES = [
    { a: 2, b: 3, c: 6, D: 7 },
    { a: 3, b: 4, c: 12, D: 13 },
    { a: 4, b: 4, c: 7, D: 9 },
    { a: 6, b: 6, c: 7, D: 11 },
    { a: 2, b: 6, c: 9, D: 11 },
    { a: 3, b: 6, c: 6, D: 9 },
    { a: 4, b: 8, c: 8, D: 12 },
    { a: 6, b: 8, c: 24, D: 26 }
  ];
  const cs = pick(CASES);
  const askHeight = pick([true, false]);

  if (askHeight) {
    return {
      id: nextTaskId(TOPIC_4, 'GEO-N4-1'),
      topicId: TOPIC_4,
      archetype: 'GEO-N4-1',
      kind: 'num',
      prompt: `Ivice osnove kvadra su [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]], a njegova prostorna dijagonala iznosi [[D = ${cs.D} cm]]. Izračunaj visinu [[c]] tog kvadra (u [[cm]]).`,
      hint: 'Za prostornu dijagonalu kvadra važi [[D² = a² + b² + c²]], odakle je [[c² = D² − a² − b²]].',
      answer: {
        numericValue: cs.c,
        display: `${cs.c}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Iz [[D² = a² + b² + c²]] imamo [[c² = ${cs.D}² − ${cs.a}² − ${cs.b}² = ${cs.D * cs.D} − ${cs.a * cs.a} − ${cs.b * cs.b} = ${cs.c * cs.c}]].`,
        `Korenovanjem dobijamo visinu [[c = √${cs.c * cs.c} = ${cs.c} cm]].`
      ],
      visual: {
        type: 'geo-space-section',
        mode: 'cuboid-diag',
        aLabel: `a = ${cs.a} cm`,
        bLabel: `b = ${cs.b} cm`,
        cLabel: 'c = ?',
        diagLabel: `D = ${cs.D} cm`
      },
      meta: { askHeight, ...cs }
    };
  }

  return {
    id: nextTaskId(TOPIC_4, 'GEO-N4-1'),
    topicId: TOPIC_4,
    archetype: 'GEO-N4-1',
    kind: 'num',
    prompt: `Ivice kvadra su [[a = ${cs.a} cm]], [[b = ${cs.b} cm]] i [[c = ${cs.c} cm]]. Izračunaj dužinu prostorne dijagonale [[D]] tog kvadra (u [[cm]]).`,
    hint: 'Primeni prostornu Pitagorinu teoremu: [[D = √(a² + b² + c²)]].',
    answer: {
      numericValue: cs.D,
      display: `${cs.D}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Izračunamo zbir kvadrata ivica: [[D² = ${cs.a}² + ${cs.b}² + ${cs.c}² = ${cs.a * cs.a} + ${cs.b * cs.b} + ${cs.c * cs.c} = ${cs.D * cs.D}]].`,
      `Prostorna dijagonala iznosi [[D = √${cs.D * cs.D} = ${cs.D} cm]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'cuboid-diag',
      aLabel: `a = ${cs.a} cm`,
      bLabel: `b = ${cs.b} cm`,
      cLabel: `c = ${cs.c} cm`,
      diagLabel: 'D = ?'
    },
    meta: { askHeight, ...cs }
  };
}

/**
 * GEO-N4-2 (mc4, visual: geo-space-section cuboid-diag): Prostorna dijagonala kocke D = a√3 i prelaz d <-> D.
 */
function genGEON4_2() {
  const a = pick([3, 4, 5, 6, 7, 8, 9, 10]);
  const fromFaceDiag = pick([true, false]);
  const ansStr = `${a}√3 cm`;

  const candidates = [
    {
      label: `[[${a}√2 cm]]`,
      valueKey: `f2:${a}`,
      mistakeNote: `[[${a}√2 cm]] je dijagonala JEDNE STRANE (kvadrata), dok je prostorna dijagonala kocke [[D = a√3 = ${ansStr}]]!`
    },
    {
      label: `[[${3 * a} cm]]`,
      valueKey: `f3:${3 * a}`,
      mistakeNote: 'Ne množi se ivica sa [[3]], nego sa [[√3]]: [[D = √(a² + a² + a²) = √(3a²) = a√3]]!'
    },
    {
      label: `[[${a}√6 cm]]`,
      valueKey: `f6:${a}`,
      mistakeNote: `Iz [[d = ${a}√2 cm]] sledi ivica [[a = ${a} cm]], pa je [[D = ${ansStr}]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${ansStr}]]`, valueKey: `ans:${a}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'GEO-N4-2'),
    topicId: TOPIC_4,
    archetype: 'GEO-N4-2',
    kind: 'mc4',
    prompt: fromFaceDiag
      ? `Dijagonala jedne strane kocke iznosi [[d = ${a}√2 cm]]. Kolika je dužina PROSTORNE dijagonale [[D]] te kocke?`
      : `Ivica kocke iznosi [[a = ${a} cm]]. Kolika je dužina njene PROSTORNE dijagonale [[D]]?`,
    hint: fromFaceDiag
      ? 'Iz dijagonale strane [[d = a√2]] očitaj ivicu [[a]], a zatim primeni formulu za prostornu dijagonalu kocke [[D = a√3]].'
      : 'Za kocku ivice [[a]] važi [[D = √(a² + a² + a²) = a√3]].',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${ansStr}]]`,
      unit: ''
    },
    steps: fromFaceDiag
      ? [
          `Iz [[d = a√2 = ${a}√2 cm]] dobijamo da je ivica kocke [[a = ${a} cm]].`,
          `Prostorna dijagonala kocke je [[D = a√3 = ${ansStr}]].`
        ]
      : [
          `Dijagonala osnove (kvadrata) iznosi [[d = a√2 = ${a}√2 cm]].`,
          `Primenom prostorne Pitagorine teoreme dobijamo [[D = √(${a}² + ${a}² + ${a}²) = √(3 · ${a}²) = ${ansStr}]].`
        ],
    visual: {
      type: 'geo-space-section',
      mode: 'cuboid-diag',
      aLabel: fromFaceDiag ? 'a' : `a = ${a} cm`,
      cLabel: fromFaceDiag ? 'a' : `a = ${a} cm`,
      dBaseLabel: fromFaceDiag ? `d = ${a}√2` : 'd = a√2',
      diagLabel: 'D = ?'
    },
    meta: { a, fromFaceDiag }
  };
}

/**
 * GEO-N4-3 (num, unit: 'cm', visual: geo-space-section pyramid-section):
 * Pravilna četvorostrana piramida — veza H, a/2 i apoteme h (h² = H² + (a/2)²).
 */
function genGEON4_3() {
  const CASES = [
    { halfA: 3, H: 4, h: 5 },
    { halfA: 4, H: 3, h: 5 },
    { halfA: 6, H: 8, h: 10 },
    { halfA: 5, H: 12, h: 13 },
    { halfA: 8, H: 15, h: 17 },
    { halfA: 9, H: 12, h: 15 },
    { halfA: 7, H: 24, h: 25 }
  ];
  const cs = pick(CASES);
  const a = 2 * cs.halfA;
  const askH = pick([true, false]);

  if (askH) {
    return {
      id: nextTaskId(TOPIC_4, 'GEO-N4-3'),
      topicId: TOPIC_4,
      archetype: 'GEO-N4-3',
      kind: 'num',
      prompt: `Osnovna ivica pravilne četvorostrane piramide je [[a = ${a} cm]], a njena apotema (visina bočne strane) iznosi [[h = ${cs.h} cm]]. Izračunaj visinu piramide [[H]] (u [[cm]]).`,
      hint: `U karakterističnom pravouglom trouglu piramide katete su [[H]] i [[a / 2 = ${cs.halfA} cm]], a hipotenuza je apotema [[h = ${cs.h} cm]].`,
      answer: {
        numericValue: cs.H,
        display: `${cs.H}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Polovina osnovne ivice je [[a / 2 = ${a} : 2 = ${cs.halfA} cm]].`,
        `Iz pravouglog trougla [[H² + (a/2)² = h²]]: [[H = √(${cs.h}² − ${cs.halfA}²) = √${cs.H * cs.H} = ${cs.H} cm]].`
      ],
      visual: {
        type: 'geo-space-section',
        mode: 'pyramid-section',
        aLabel: `a = ${a} cm`,
        halfALabel: `a/2 = ${cs.halfA}`,
        HLabel: 'H = ?',
        hLabel: `h = ${cs.h} cm`
      },
      meta: { askH, a, ...cs }
    };
  }

  return {
    id: nextTaskId(TOPIC_4, 'GEO-N4-3'),
    topicId: TOPIC_4,
    archetype: 'GEO-N4-3',
    kind: 'num',
    prompt: `Osnovna ivica pravilne četvorostrane piramide je [[a = ${a} cm]], a visina piramide je [[H = ${cs.H} cm]]. Izračunaj dužinu apoteme [[h]] (visine bočne strane, u [[cm]]).`,
    hint: `Prvo izračunaj polovinu osnovne ivice [[a / 2 = ${cs.halfA} cm]], pa primeni Pitagorinu teoremu [[h² = H² + (a / 2)²]].`,
    answer: {
      numericValue: cs.h,
      display: `${cs.h}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Polovina osnovne ivice iznosi [[a / 2 = ${a} : 2 = ${cs.halfA} cm]].`,
      `Apotema je hipotenuza: [[h = √(${cs.H}² + ${cs.halfA}²) = √${cs.h * cs.h} = ${cs.h} cm]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'pyramid-section',
      aLabel: `a = ${a} cm`,
      halfALabel: `a/2 = ${cs.halfA}`,
      HLabel: `H = ${cs.H}`,
      hLabel: 'h = ?'
    },
    meta: { askH, a, ...cs }
  };
}

/**
 * GEO-N4-4 (num, unit: 'cm', visual: geo-space-section cone-axial): Kupa — Pitagora s² = r² + H².
 */
function genGEON4_4() {
  const CASES = [
    { r: 3, H: 4, s: 5 },
    { r: 6, H: 8, s: 10 },
    { r: 5, H: 12, s: 13 },
    { r: 8, H: 15, s: 17 },
    { r: 9, H: 12, s: 15 },
    { r: 7, H: 24, s: 25 },
    { r: 12, H: 16, s: 20 }
  ];
  const cs = pick(CASES);
  const askTarget = pick(['s', 'r']);

  if (askTarget === 's') {
    return {
      id: nextTaskId(TOPIC_4, 'GEO-N4-4'),
      topicId: TOPIC_4,
      archetype: 'GEO-N4-4',
      kind: 'num',
      prompt: `Poluprečnik osnove prave kupe je [[r = ${cs.r} cm]], a njena visina iznosi [[H = ${cs.H} cm]]. Izračunaj dužinu izvodnice [[s]] te kupe (u [[cm]]).`,
      hint: 'U pravouglom trouglu osnog preseka kupe katete su [[r]] i [[H]], a hipotenuza je izvodnica [[s]]: [[s² = r² + H²]].',
      answer: {
        numericValue: cs.s,
        display: `${cs.s}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Primenimo Pitagorinu teoremu: [[s² = ${cs.r}² + ${cs.H}² = ${cs.r * cs.r} + ${cs.H * cs.H} = ${cs.s * cs.s}]].`,
        `Izvodnica iznosi [[s = √${cs.s * cs.s} = ${cs.s} cm]].`
      ],
      visual: {
        type: 'geo-space-section',
        mode: 'cone-axial',
        rLabel: `r = ${cs.r} cm`,
        HLabel: `H = ${cs.H}`,
        sLabel: 's = ?'
      },
      meta: { askTarget, ...cs }
    };
  }

  return {
    id: nextTaskId(TOPIC_4, 'GEO-N4-4'),
    topicId: TOPIC_4,
    archetype: 'GEO-N4-4',
    kind: 'num',
    prompt: `Visina prave kupe je [[H = ${cs.H} cm]], a njena izvodnica iznosi [[s = ${cs.s} cm]]. Izračunaj poluprečnik osnove [[r]] (u [[cm]]).`,
    hint: 'Iz [[r² + H² = s²]] sledi [[r = √(s² − H²)]].',
    answer: {
      numericValue: cs.r,
      display: `${cs.r}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz pravouglog trougla u osnom preseku: [[r² = ${cs.s}² − ${cs.H}² = ${cs.s * cs.s} − ${cs.H * cs.H} = ${cs.r * cs.r}]].`,
      `Poluprečnik osnove je [[r = √${cs.r * cs.r} = ${cs.r} cm]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'cone-axial',
      rLabel: 'r = ?',
      HLabel: `H = ${cs.H}`,
      sLabel: `s = ${cs.s} cm`
    },
    meta: { askTarget, ...cs }
  };
}

/* ============================================================================
 * TEMA 5: Prostorne relacije pravih i ravni i povezivanje ravanskih mreža
 *         sa izgledom i dimenzijama tela
 * ============================================================================ */

const TOPIC_5 = 'geometrija:advanced:5';

/**
 * GEO-N5-1 (mc4): Prostorne relacije pravih na kocki ABCDA1B1C1D1 (mimoilazne, paralelne i sekuće ivice).
 */
function genGEON5_1() {
  const CASES = [
    {
      edge: 'AB',
      skew: 'CC₁',
      parallel1: 'CD',
      parallel2: 'A₁B₁',
      intersect: 'BC',
      noteP1: '[[CD]] leži u istoj donjoj osnovi i PARALELNA je sa [[AB]] (nije mimoilazna)!',
      noteP2: '[[A₁B₁]] leži u istoj prednjoj strani [[ABB₁A₁]] i PARALELNA je sa [[AB]]!',
      noteInt: '[[BC]] i [[AB]] imaju zajedničko teme [[B]], pa se SEKU!'
    },
    {
      edge: 'AB',
      skew: 'DD₁',
      parallel1: 'C₁D₁',
      parallel2: 'CD',
      intersect: 'AA₁',
      noteP1: '[[C₁D₁]] je PARALELNA sa [[AB]] (obe su paralelne sa [[CD]])!',
      noteP2: '[[CD]] je u istoj donjoj osnovi i PARALELNA sa [[AB]]!',
      noteInt: '[[AA₁]] i [[AB]] se SEKU u temenu [[A]]!'
    },
    {
      edge: 'AA₁',
      skew: 'BC',
      parallel1: 'BB₁',
      parallel2: 'CC₁',
      intersect: 'AB',
      noteP1: '[[BB₁]] je vertikalna ivica, pa je PARALELNA sa [[AA₁]]!',
      noteP2: '[[CC₁]] je takođe vertikalna ivica i PARALELNA je sa [[AA₁]]!',
      noteInt: '[[AB]] i [[AA₁]] se SEKU u temenu [[A]]!'
    },
    {
      edge: 'BC',
      skew: 'AA₁',
      parallel1: 'AD',
      parallel2: 'B₁C₁',
      intersect: 'CC₁',
      noteP1: '[[AD]] leži u istoj donjoj osnovi i PARALELNA je sa [[BC]]!',
      noteP2: '[[B₁C₁]] leži u istoj bočnoj strani i PARALELNA je sa [[BC]]!',
      noteInt: '[[CC₁]] i [[BC]] se SEKU u temenu [[C]]!'
    }
  ];

  const c = pick(CASES);
  const candidates = [
    { label: `[[${c.parallel1}]]`, valueKey: 'p1', mistakeNote: c.noteP1 },
    { label: `[[${c.parallel2}]]`, valueKey: 'p2', mistakeNote: c.noteP2 },
    { label: `[[${c.intersect}]]`, valueKey: 'int', mistakeNote: c.noteInt }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${c.skew}]]`, valueKey: 'skew' },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'GEO-N5-1'),
    topicId: TOPIC_5,
    archetype: 'GEO-N5-1',
    kind: 'mc4',
    prompt: `Data je kocka [[ABCDA₁B₁C₁D₁]] (sa donjom osnovom [[ABCD]] i gornjom osnovom [[A₁B₁C₁D₁]]). Koja od navedenih ivica je MIMOILAZNA sa ivicom [[${c.edge}]]?`,
    hint: 'Dve prave u prostoru su mimoilazne ako se NE SEKU i NISU PARALELNE (ne pripadaju istoj ravni).',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${c.skew}]]`,
      unit: ''
    },
    steps: [
      `Mimoilazne prave ne mogu imati zajedničku tačku (isključujemo [[${c.intersect}]]) niti biti paralelne (isključujemo [[${c.parallel1}]] i [[${c.parallel2}]]).`,
      `Jedina ivica koja nije ni paralelna ni sekuća sa [[${c.edge}]] jeste [[${c.skew}]].`
    ],
    visual: null,
    meta: { ...c }
  };
}

/**
 * GEO-N5-2 (mc4, visual: geo-cube-net-labels): Mreža kocke sa označenim stranama — koja je strana NASPRAM zadate.
 */
function genGEON5_2() {
  // 4 autentične mreže kocke sa egzaktno verifikovanim parovima naspramnih strana!
  const NETS = [
    {
      name: 'krst 1-4-1',
      //     [A]
      // [B][C][D][E]
      //     [F]
      cells: [
        { col: 1, row: 0, label: 'A' },
        { col: 0, row: 1, label: 'B' },
        { col: 1, row: 1, label: 'C' },
        { col: 2, row: 1, label: 'D' },
        { col: 3, row: 1, label: 'E' },
        { col: 1, row: 2, label: 'F' }
      ],
      pairs: [['A', 'F'], ['B', 'D'], ['C', 'E']]
    },
    {
      name: 'pomereni 1-4-1',
      // [A]
      // [B][C][D][E]
      //       [F]
      cells: [
        { col: 0, row: 0, label: 'A' },
        { col: 0, row: 1, label: 'B' },
        { col: 1, row: 1, label: 'C' },
        { col: 2, row: 1, label: 'D' },
        { col: 3, row: 1, label: 'E' },
        { col: 2, row: 2, label: 'F' }
      ],
      pairs: [['A', 'F'], ['B', 'D'], ['C', 'E']]
    },
    {
      name: '2-3-1',
      // [A][B]
      //    [C][D][E]
      //       [F]
      cells: [
        { col: 0, row: 0, label: 'A' },
        { col: 1, row: 0, label: 'B' },
        { col: 1, row: 1, label: 'C' },
        { col: 2, row: 1, label: 'D' },
        { col: 3, row: 1, label: 'E' },
        { col: 2, row: 2, label: 'F' }
      ],
      // Savijanjem (C=dno): B=gore(sever), D=desno(istok), E=vrh(suprotno C!), F=dole(jug, suprotno B!), A=levo(zapad, suprotno D!)
      pairs: [['C', 'E'], ['B', 'F'], ['A', 'D']]
    },
    {
      name: 'stepenice 2-2-2',
      // [A][B]
      //    [C][D]
      //       [E][F]
      cells: [
        { col: 0, row: 0, label: 'A' },
        { col: 1, row: 0, label: 'B' },
        { col: 1, row: 1, label: 'C' },
        { col: 2, row: 1, label: 'D' },
        { col: 2, row: 2, label: 'E' },
        { col: 3, row: 2, label: 'F' }
      ],
      // Savijanjem (C=dno): B=sever, A=zapad, D=istok(suprotno A!), E=jug(suprotno B!), F=vrh(suprotno C!)
      pairs: [['A', 'D'], ['B', 'E'], ['C', 'F']]
    }
  ];

  const net = pick(NETS);
  const chosenPair = pick(net.pairs);
  const flip = pick([true, false]);
  const target = flip ? chosenPair[0] : chosenPair[1];
  const opposite = flip ? chosenPair[1] : chosenPair[0];

  const others = net.cells
    .map((x) => x.label)
    .filter((l) => l !== target && l !== opposite);
  const wrongThree = shuffle(others).slice(0, 3);

  const candidates = wrongThree.map((lbl) => ({
    label: `[[${lbl}]]`,
    valueKey: `f:${lbl}`,
    mistakeNote: `Strana [[${lbl}]] dodiruje stranu [[${target}]] po zajedničkoj ivici (susedna je), dok je naspramna strana [[${opposite}]]!`
  }));

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${opposite}]]`, valueKey: `f:${opposite}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'GEO-N5-2'),
    topicId: TOPIC_5,
    archetype: 'GEO-N5-2',
    kind: 'mc4',
    prompt: `Na slici je prikazana mreža kocke sa označenim stranama. Kada se ova mreža savije u kocku, koja će strana biti NASPRAM obojene strane [[${target}]]?`,
    hint: 'Zamisli jednu od srednjih strana kao dno kocke i mentalno savij sve okolne kvadrate za [[90°]] naviše — naspramne strane nemaju zajedničku ivicu ni teme!',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${opposite}]]`,
      unit: ''
    },
    steps: [
      `Savijanjem mreže (${net.name}) u kocku, naspramni parovi strana su: ${net.pairs.map(([u, v]) => `[[${u}]] i [[${v}]]`).join(', ')}.`,
      `Zato je naspram strane [[${target}]] tačno strana [[${opposite}]].`
    ],
    visual: {
      type: 'geo-cube-net-labels',
      cells: net.cells,
      targetLabel: target,
      oppositeLabel: opposite
    },
    meta: { netName: net.name, target, opposite, pairs: net.pairs }
  };
}

/**
 * GEO-N5-3 (num, unit: 'cm'): Povezivanje ravanske mreže sa dimenzijama tela
 * (obim mreže kocke 14a, zbir ivica kvadra, ili kvadratni omotač valjka 2rπ = H).
 */
function genGEON5_3() {
  const variant = pick(['cubeNetPerim', 'cylinderNetRadius']);

  if (variant === 'cubeNetPerim') {
    const a = pick([3, 4, 5, 6, 7, 8, 9, 10]);
    const perim = 14 * a;

    return {
      id: nextTaskId(TOPIC_5, 'GEO-N5-3'),
      topicId: TOPIC_5,
      archetype: 'GEO-N5-3',
      kind: 'num',
      prompt: `Kocka ivice [[a = ${a} cm]] razvijena je u ravansku mrežu od [[6]] kvadrata. Izračunaj OBIM te ravanske mreže (dužinu spoljašnje ivice po kojoj se mreža seče makazama, u [[cm]]).`,
      hint: 'Šest odvojenih kvadrata ima ukupno [[24]] stranice, ali u svakoj mreži kocke tačno [[5]] parova stranica je spojeno unutra ([[24 − 10 = 14]] spoljašnjih ivica)!',
      answer: {
        numericValue: perim,
        display: `${perim}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        'Svaka mreža kocke sastoji se od [[6]] kvadrata povezanih preko [[5]] unutrašnjih linija savijanja, pa spoljašnji rub uvek čini [[6 · 4 − 2 · 5 = 14]] ivica dužine [[a]].',
        `Obim mreže je [[O = 14 · ${a} = ${perim} cm]].`
      ],
      visual: null,
      meta: { variant, a, perim }
    };
  }

  // variant === 'cylinderNetRadius': razvijeni omotač valjka je pravougaonik širine 2rπ i visine H -> nađi r!
  const r = pick([3, 4, 5, 6, 7, 8, 9]);
  const H = pick([10, 12, 14, 15, 18]);
  const widthPi = 2 * r;

  return {
    id: nextTaskId(TOPIC_5, 'GEO-N5-3'),
    topicId: TOPIC_5,
    archetype: 'GEO-N5-3',
    kind: 'num',
    prompt: `Omotač pravog valjka visine [[H = ${H} cm]] razvijen u ravan jeste pravougaonik čija je jedna stranica [[${widthPi}π cm]], a druga jednaka visini valjka [[${H} cm]]. Izračunaj poluprečnik osnove [[r]] tog valjka (u [[cm]]).`,
    hint: 'Dužina pravougaonika razvijenog omotača jednaka je obimu kružne osnove valjka: [[2rπ]].',
    answer: {
      numericValue: r,
      display: `${r}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Stranica razvijenog omotača jednaka je obimu osnove valjka: [[2rπ = ${widthPi}π cm]].`,
      `Podelimo obe strane sa [[2π]]: [[r = ${widthPi} : 2 = ${r} cm]].`
    ],
    visual: null,
    meta: { variant, r, H, widthPi }
  };
}

/* ============================================================================
 * IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA (MA.3.3)
 * ============================================================================ */

export const GEOMETRIJA_ADVANCED_GENERATORS = {
  [TOPIC_1]: [
    { id: 'GEO-N1-1', archetype: 'GEO-N1-1', kind: 'num', generate: genGEON1_1 },
    { id: 'GEO-N1-2', archetype: 'GEO-N1-2', kind: 'num', generate: genGEON1_2 },
    { id: 'GEO-N1-3', archetype: 'GEO-N1-3', kind: 'num', generate: genGEON1_3 },
    { id: 'GEO-N1-4', archetype: 'GEO-N1-4', kind: 'mc4', generate: genGEON1_4 }
  ],
  [TOPIC_2]: [
    { id: 'GEO-N2-1', archetype: 'GEO-N2-1', kind: 'num', generate: genGEON2_1 },
    { id: 'GEO-N2-2', archetype: 'GEO-N2-2', kind: 'mc4', generate: genGEON2_2 },
    { id: 'GEO-N2-3', archetype: 'GEO-N2-3', kind: 'num', generate: genGEON2_3 },
    { id: 'GEO-N2-4', archetype: 'GEO-N2-4', kind: 'mc4', generate: genGEON2_4 }
  ],
  [TOPIC_3]: [
    { id: 'GEO-N3-1', archetype: 'GEO-N3-1', kind: 'num', generate: genGEON3_1 },
    { id: 'GEO-N3-2', archetype: 'GEO-N3-2', kind: 'mc4', generate: genGEON3_2 },
    { id: 'GEO-N3-3', archetype: 'GEO-N3-3', kind: 'mc4', generate: genGEON3_3 }
  ],
  [TOPIC_4]: [
    { id: 'GEO-N4-1', archetype: 'GEO-N4-1', kind: 'num', generate: genGEON4_1 },
    { id: 'GEO-N4-2', archetype: 'GEO-N4-2', kind: 'mc4', generate: genGEON4_2 },
    { id: 'GEO-N4-3', archetype: 'GEO-N4-3', kind: 'num', generate: genGEON4_3 },
    { id: 'GEO-N4-4', archetype: 'GEO-N4-4', kind: 'num', generate: genGEON4_4 }
  ],
  [TOPIC_5]: [
    { id: 'GEO-N5-1', archetype: 'GEO-N5-1', kind: 'mc4', generate: genGEON5_1 },
    { id: 'GEO-N5-2', archetype: 'GEO-N5-2', kind: 'mc4', generate: genGEON5_2 },
    { id: 'GEO-N5-3', archetype: 'GEO-N5-3', kind: 'num', generate: genGEON5_3 }
  ]
};

export const ALL_GEOMETRIJA_ADVANCED_GENERATORS = Object.values(GEOMETRIJA_ADVANCED_GENERATORS).flat();

let registered = false;

export function registerGeometrijaAdvancedTasks() {
  if (registered) return;
  for (const [topicId, generators] of Object.entries(GEOMETRIJA_ADVANCED_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
  registered = true;
}
