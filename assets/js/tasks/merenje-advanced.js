/**
 * Generator zadataka: Merenje — Napredni nivo (MA.3.4).
 *
 * Pokriva svih 5 ZVKOV tema (merenje:advanced:1..5) kroz 18 arhetipova (8 mc4 + 10 num):
 *   Tema 1: Složeni problemi sa površinom i zapreminom tela uz Pitagorinu teoremu (MER-N1-1..4)
 *   Tema 2: Promena površine i zapremine pri proporcionalnoj promeni dimenzija k, k², k³ (MER-N2-1..3)
 *   Tema 3: Kombinovana i izdubljena tela, prelivanje tečnosti i praktični problemi (MER-N3-1..4)
 *   Tema 4: Obrtanje ravanskih figura oko ose i nastala obrtna tela (MER-N4-1..4)
 *   Tema 5: Određivanje nepoznatih dimenzija tela iz površine, zapremine ili mreže (MER-N5-1..3)
 *
 * Stroga pravila kvaliteta:
 * - 0 .toFixed(), 0 eval, 0 innerHTML, 0 emodžija.
 * - Egzaktna celobrojna aritmetika, srpski pravopis (zarez, minus −, razmak za >= 1 000, bez razmaka ispred %).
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

function fmtInt(n) {
  const neg = n < 0;
  const digits = String(Math.abs(n));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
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
 * TEMA 1: Složeni problemi sa površinom i zapreminom geometrijskih tela
 *         uz primenu Pitagorine teoreme (MA.3.4)
 * ============================================================================ */

const TOPIC_1 = 'merenje:advanced:1';

/**
 * MER-N1-1 (num, unit: 'cm²', visual: geo-space-section pyramid-section):
 * Površina pravilne četvorostrane piramide iz osnovne ivice a i visine piramide H.
 */
function genMERN1_1() {
  const CASES = [
    { halfA: 3, H: 4, h: 5 },   // a=6, B=36, M=60, P=96
    { halfA: 4, H: 3, h: 5 },   // a=8, B=64, M=80, P=144
    { halfA: 6, H: 8, h: 10 },  // a=12, B=144, M=240, P=384
    { halfA: 5, H: 12, h: 13 }, // a=10, B=100, M=260, P=360
    { halfA: 8, H: 15, h: 17 }, // a=16, B=256, M=544, P=800
    { halfA: 9, H: 12, h: 15 }  // a=18, B=324, M=540, P=864
  ];
  const cs = pick(CASES);
  const a = 2 * cs.halfA;
  const B = a * a;
  const M = 2 * a * cs.h;
  const P = B + M;

  return {
    id: nextTaskId(TOPIC_1, 'MER-N1-1'),
    topicId: TOPIC_1,
    archetype: 'MER-N1-1',
    kind: 'num',
    prompt: `Osnovna ivica pravilne četvorostrane piramide je [[a = ${a} cm]], a visina piramide je [[H = ${cs.H} cm]]. Izračunaj POVRŠINU te piramide (u [[cm²]]).`,
    hint: `Prvo izračunaj apotemu [[h]] iz pravouglog trougla sa katetama [[H]] i [[a / 2 = ${cs.halfA} cm]], pa saberi [[P = B + M = a² + 2ah]].`,
    answer: {
      numericValue: P,
      display: fmtInt(P),
      unit: 'cm²'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Polovina osnovne ivice je [[a / 2 = ${cs.halfA} cm]], pa je apotema [[h = √(${cs.H}² + ${cs.halfA}²) = √${cs.h * cs.h} = ${cs.h} cm]].`,
      `Površina osnove je [[B = ${a}² = ${fmtInt(B)} cm²]], a omotača [[M = 2 · ${a} · ${cs.h} = ${fmtInt(M)} cm²]].`,
      `Ukupna površina piramide je [[P = ${fmtInt(B)} + ${fmtInt(M)} = ${fmtInt(P)} cm²]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'pyramid-section',
      aLabel: `a = ${a} cm`,
      halfALabel: `a/2 = ${cs.halfA}`,
      HLabel: `H = ${cs.H}`,
      hLabel: 'h = ?'
    },
    meta: { a, ...cs, B, M, P }
  };
}

/**
 * MER-N1-2 (num, unit: 'cm³', visual: geo-space-section pyramid-section):
 * Zapremina pravilne četvorostrane piramide iz osnovne ivice a i apoteme h.
 */
function genMERN1_2() {
  const CASES = [
    { halfA: 3, H: 4, h: 5 },   // a=6, V = 36*4/3 = 48
    { halfA: 4, H: 3, h: 5 },   // a=8, V = 64*3/3 = 64
    { halfA: 6, H: 8, h: 10 },  // a=12, V = 144*8/3 = 384
    { halfA: 5, H: 12, h: 13 }, // a=10, V = 100*12/3 = 400
    { halfA: 8, H: 15, h: 17 }, // a=16, V = 256*15/3 = 1280
    { halfA: 9, H: 12, h: 15 }  // a=18, V = 324*12/3 = 1296
  ];
  const cs = pick(CASES);
  const a = 2 * cs.halfA;
  const B = a * a;
  const V = (B * cs.H) / 3;

  return {
    id: nextTaskId(TOPIC_1, 'MER-N1-2'),
    topicId: TOPIC_1,
    archetype: 'MER-N1-2',
    kind: 'num',
    prompt: `Osnovna ivica pravilne četvorostrane piramide je [[a = ${a} cm]], a njena apotema (visina bočne strane) iznosi [[h = ${cs.h} cm]]. Izračunaj ZAPREMINU te piramide (u [[cm³]]).`,
    hint: `Pažljivo! Za zapreminu ti treba VISINA piramide [[H]], a ne apotema [[h]]. Nađi [[H = √(h² − (a / 2)²)]], pa izračunaj [[V = (a² · H) / 3]].`,
    answer: {
      numericValue: V,
      display: fmtInt(V),
      unit: 'cm³'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Polovina osnovne ivice je [[a / 2 = ${cs.halfA} cm]], pa je visina piramide [[H = √(${cs.h}² − ${cs.halfA}²) = √${cs.H * cs.H} = ${cs.H} cm]].`,
      `Zapremina piramide je [[V = (B · H) / 3 = (${a}² · ${cs.H}) / 3 = (${fmtInt(B)} · ${cs.H}) / 3 = ${fmtInt(V)} cm³]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'pyramid-section',
      aLabel: `a = ${a} cm`,
      halfALabel: `a/2 = ${cs.halfA}`,
      HLabel: 'H = ?',
      hLabel: `h = ${cs.h} cm`
    },
    meta: { a, ...cs, B, V }
  };
}

/**
 * MER-N1-3 (mc4, visual: geo-space-section cone-axial):
 * Površina ili zapremina prave kupe (sa π) uz Pitagorinu teoremu.
 */
function genMERN1_3() {
  const variant = pick(['coneSurface', 'coneVolume']);
  const CASES = [
    { r: 3, H: 4, s: 5 },
    { r: 6, H: 8, s: 10 },
    { r: 5, H: 12, s: 13 },
    { r: 8, H: 15, s: 17 },
    { r: 9, H: 12, s: 15 }
  ];
  const cs = pick(CASES);

  if (variant === 'coneSurface') {
    const coeffP = cs.r * (cs.r + cs.s);
    const coeffM = cs.r * cs.s;
    const coeffWrongH = cs.r * (cs.r + cs.H);
    const coeffNoPi = coeffP;

    const candidates = [
      {
        label: `[[${fmtInt(coeffM)}π cm²]]`,
        valueKey: `M:${coeffM}`,
        mistakeNote: `[[${fmtInt(coeffM)}π cm²]] je samo površina OMOTAČA ([[M = rπs]]) — zaboravio si površinu osnove [[B = r²π = ${cs.r * cs.r}π cm²]]!`
      },
      {
        label: `[[${fmtInt(coeffWrongH)}π cm²]]`,
        valueKey: `H:${coeffWrongH}`,
        mistakeNote: `U formuli za omotač kupe stoji izvodnica [[s = ${cs.s} cm]], a ne visina [[H = ${cs.H} cm]]!`
      },
      {
        label: `[[${fmtInt(coeffNoPi)} cm²]]`,
        valueKey: `nopi:${coeffNoPi}`,
        mistakeNote: `Ne zaboravi faktor [[π]] u površini kupe: tačan odgovor je [[${fmtInt(coeffP)}π cm²]]!`
      },
      {
        label: `[[${fmtInt(coeffP + cs.r * cs.r)}π cm²]]`,
        valueKey: `extraB:${coeffP + cs.r * cs.r}`,
        mistakeNote: `Kupa ima samo JEDNU osnovu ([[B = r²π]]), a ne dve kao valjak!`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtInt(coeffP)}π cm²]]`, valueKey: `P:${coeffP}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'MER-N1-3'),
      topicId: TOPIC_1,
      archetype: 'MER-N1-3',
      kind: 'mc4',
      prompt: `Poluprečnik osnove prave kupe je [[r = ${cs.r} cm]], a njena visina iznosi [[H = ${cs.H} cm]]. Kolika je POVRŠINA te kupe?`,
      hint: 'Prvo izračunaj izvodnicu [[s = √(r² + H²)]], a zatim ukupnu površinu [[P = rπ(r + s)]].',
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${fmtInt(coeffP)}π cm²]]`,
        unit: ''
      },
      steps: [
        `Izvodnica kupe je [[s = √(${cs.r}² + ${cs.H}²) = √${cs.s * cs.s} = ${cs.s} cm]].`,
        `Površina kupe je [[P = rπ(r + s) = ${cs.r}π · (${cs.r} + ${cs.s}) = ${fmtInt(coeffP)}π cm²]].`
      ],
      visual: {
        type: 'geo-space-section',
        mode: 'cone-axial',
        rLabel: `r = ${cs.r} cm`,
        HLabel: `H = ${cs.H}`,
        sLabel: 's = ?'
      },
      meta: { variant, ...cs, coeffP }
    };
  }

  // variant === 'coneVolume': dati r i s -> H = √(s² − r²), V = (r²πH)/3
  const coeffV = (cs.r * cs.r * cs.H) / 3;
  const coeffNoDiv3 = cs.r * cs.r * cs.H;
  const coeffWrongS = Math.round((cs.r * cs.r * cs.s) / 3) === coeffV ? coeffV + 12 : Math.round((cs.r * cs.r * cs.s) / 3);
  const coeffHalf = coeffV % 2 === 0 ? coeffV / 2 : coeffV + 6;

  const candidates = [
    {
      label: `[[${fmtInt(coeffNoDiv3)}π cm³]]`,
      valueKey: `no3:${coeffNoDiv3}`,
      mistakeNote: `[[${fmtInt(coeffNoDiv3)}π cm³]] je zapremina VALJKA — zapremina kupe je tri puta manja ([[V = (r²πH) / 3 = ${fmtInt(coeffV)}π cm³]])!`
    },
    {
      label: `[[${fmtInt(coeffWrongS)}π cm³]]`,
      valueKey: `ws:${coeffWrongS}`,
      mistakeNote: `Za zapreminu kupe koristi se visina [[H = ${cs.H} cm]], a ne izvodnica [[s = ${cs.s} cm]]!`
    },
    {
      label: `[[${fmtInt(coeffHalf)}π cm³]]`,
      valueKey: `half:${coeffHalf}`,
      mistakeNote: `Proveri izračunavanje: [[V = (${cs.r}² · ${cs.H} · π) / 3 = ${fmtInt(coeffV)}π cm³]].`
    },
    {
      label: `[[${fmtInt(coeffV)} cm³]]`,
      valueKey: `nopi:${coeffV}`,
      mistakeNote: `Ne zaboravi faktor [[π]] u zapremini kupe: [[${fmtInt(coeffV)}π cm³]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(coeffV)}π cm³]]`, valueKey: `V:${coeffV}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'MER-N1-3'),
    topicId: TOPIC_1,
    archetype: 'MER-N1-3',
    kind: 'mc4',
    prompt: `Poluprečnik osnove prave kupe je [[r = ${cs.r} cm]], a njena izvodnica je [[s = ${cs.s} cm]]. Kolika je ZAPREMINA te kupe?`,
    hint: 'Prvo nađi visinu kupe [[H = √(s² − r²)]], pa primeni formulu [[V = (r²πH) / 3]].',
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${fmtInt(coeffV)}π cm³]]`,
      unit: ''
    },
    steps: [
      `Visina kupe je [[H = √(${cs.s}² − ${cs.r}²) = √${cs.H * cs.H} = ${cs.H} cm]].`,
      `Zapremina kupe je [[V = (r²πH) / 3 = (${cs.r}² · ${cs.H} · π) / 3 = ${fmtInt(coeffV)}π cm³]].`
    ],
    visual: {
      type: 'geo-space-section',
      mode: 'cone-axial',
      rLabel: `r = ${cs.r} cm`,
      HLabel: 'H = ?',
      sLabel: `s = ${cs.s} cm`
    },
    meta: { variant, ...cs, coeffV }
  };
}

/**
 * MER-N1-4 (mc4): Površina prave prizme čija je osnova romb (dijagonale d1, d2)
 * ili pravougli trougao (katete a, b), uz Pitagorinu teoremu.
 */
function genMERN1_4() {
  const variant = pick(['rhombusPrism', 'rightTriPrism']);

  if (variant === 'rhombusPrism') {
    const CASES = [
      { d1: 6, d2: 8, a: 5, H: 10 },
      { d1: 6, d2: 8, a: 5, H: 12 },
      { d1: 12, d2: 16, a: 10, H: 8 },
      { d1: 10, d2: 24, a: 13, H: 6 },
      { d1: 16, d2: 30, a: 17, H: 5 }
    ];
    const cs = pick(CASES);
    const B = (cs.d1 * cs.d2) / 2;
    const M = 4 * cs.a * cs.H;
    const P = 2 * B + M;

    const candidates = [
      {
        label: `[[${fmtInt(B + M)} cm²]]`,
        valueKey: `oneB:${B + M}`,
        mistakeNote: `Prizma ima DVE podudarne osnove ([[2B = ${fmtInt(2 * B)} cm²]]), a ti si sabrao samo jednu!`
      },
      {
        label: `[[${fmtInt(M)} cm²]]`,
        valueKey: `onlyM:${M}`,
        mistakeNote: `[[${fmtInt(M)} cm²]] je samo površina OMOTAČA — dodaj i dve osnove [[2B = ${fmtInt(2 * B)} cm²]]!`
      },
      {
        label: `[[${fmtInt(B * cs.H)} cm²]]`,
        valueKey: `vol:${B * cs.H}`,
        mistakeNote: `[[B · H]] je zapremina, a zadatak traži POVRŠINU prizme [[P = 2B + M = ${fmtInt(P)} cm²]]!`
      },
      {
        label: `[[${fmtInt(P + 20)} cm²]]`,
        valueKey: `off:${P + 20}`,
        mistakeNote: `Stranica romba je [[a = ${cs.a} cm]], pa je [[P = 2 · ${fmtInt(B)} + 4 · ${cs.a} · ${cs.H} = ${fmtInt(P)} cm²]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtInt(P)} cm²]]`, valueKey: `P:${P}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_1, 'MER-N1-4'),
      topicId: TOPIC_1,
      archetype: 'MER-N1-4',
      kind: 'mc4',
      prompt: `Osnova prave prizme je romb čije su dijagonale [[d₁ = ${cs.d1} cm]] i [[d₂ = ${cs.d2} cm]], a visina prizme iznosi [[H = ${cs.H} cm]]. Kolika je POVRŠINA te prizme?`,
      hint: 'Dijagonale romba se polove pod pravim uglom: stranica romba je [[a = √((d₁ / 2)² + (d₂ / 2)²)]]. Površina je [[P = 2B + M = d₁ · d₂ + 4aH]].',
      options,
      correctOptionId,
      answer: {
        numericValue: P,
        display: `[[${fmtInt(P)} cm²]]`,
        unit: ''
      },
      steps: [
        `Polovine dijagonala su [[${cs.d1 / 2} cm]] i [[${cs.d2 / 2} cm]], pa je stranica romba [[a = √(${cs.d1 / 2}² + ${cs.d2 / 2}²) = ${cs.a} cm]].`,
        `Dve osnove imaju površinu [[2B = d₁ · d₂ = ${cs.d1} · ${cs.d2} = ${fmtInt(2 * B)} cm²]], a omotač [[M = 4 · ${cs.a} · ${cs.H} = ${fmtInt(M)} cm²]].`,
        `Ukupna površina prizme je [[P = ${fmtInt(2 * B)} + ${fmtInt(M)} = ${fmtInt(P)} cm²]].`
      ],
      visual: null,
      meta: { variant, ...cs, B, M, P }
    };
  }

  // variant === 'rightTriPrism': prava trostrana prizma sa pravouglim trouglom u osnovi
  const CASES = [
    { a: 3, b: 4, c: 5, H: 10 },
    { a: 6, b: 8, c: 10, H: 7 },
    { a: 5, b: 12, c: 13, H: 8 },
    { a: 8, b: 15, c: 17, H: 5 }
  ];
  const cs = pick(CASES);
  const B = (cs.a * cs.b) / 2;
  const O = cs.a + cs.b + cs.c;
  const M = O * cs.H;
  const P = 2 * B + M;

  const candidates = [
    {
      label: `[[${fmtInt(B + M)} cm²]]`,
      valueKey: `oneB:${B + M}`,
      mistakeNote: `Prizma ima DVE osnove ([[2B = ${fmtInt(2 * B)} cm²]]), a ti si sabrao samo jednu!`
    },
    {
      label: `[[${fmtInt(M)} cm²]]`,
      valueKey: `onlyM:${M}`,
      mistakeNote: `[[${fmtInt(M)} cm²]] je samo omotač — dodaj i dve osnove [[2B = ${fmtInt(2 * B)} cm²]]!`
    },
    {
      label: `[[${fmtInt(B * cs.H)} cm²]]`,
      valueKey: `vol:${B * cs.H}`,
      mistakeNote: `[[B · H]] je zapremina, a traži se POVRŠINA prizme [[P = 2B + M = ${fmtInt(P)} cm²]]!`
    },
    {
      label: `[[${fmtInt(P - cs.c * cs.H)} cm²]]`,
      valueKey: `noC:${P - cs.c * cs.H}`,
      mistakeNote: `Ne zaboravi treću bočnu stranu nad hipotenuzom [[c = ${cs.c} cm]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(P)} cm²]]`, valueKey: `P:${P}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_1, 'MER-N1-4'),
    topicId: TOPIC_1,
    archetype: 'MER-N1-4',
    kind: 'mc4',
    prompt: `Osnova prave prizme je pravougli trougao sa katetama [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]], a visina prizme iznosi [[H = ${cs.H} cm]]. Kolika je POVRŠINA te prizme?`,
    hint: 'Prvo Pitagorinom teoremom izračunaj hipotenuzu [[c]], zatim obim osnove [[O = a + b + c]] i površinu [[P = 2B + O · H]].',
    options,
    correctOptionId,
    answer: {
      numericValue: P,
      display: `[[${fmtInt(P)} cm²]]`,
      unit: ''
    },
    steps: [
      `Hipotenuza pravouglog trougla u osnovi je [[c = √(${cs.a}² + ${cs.b}²) = ${cs.c} cm]], pa je obim osnove [[O = ${cs.a} + ${cs.b} + ${cs.c} = ${O} cm]].`,
      `Dve osnove imaju površinu [[2B = a · b = ${cs.a} · ${cs.b} = ${fmtInt(2 * B)} cm²]], a omotač [[M = ${O} · ${cs.H} = ${fmtInt(M)} cm²]].`,
      `Površina prizme iznosi [[P = ${fmtInt(2 * B)} + ${fmtInt(M)} = ${fmtInt(P)} cm²]].`
    ],
    visual: null,
    meta: { variant, ...cs, B, O, M, P }
  };
}

/* ============================================================================
 * TEMA 2: Promena površine i zapremine pri proporcionalnoj promeni dimenzija
 *         (faktor k, k², k³)
 * ============================================================================ */

const TOPIC_2 = 'merenje:advanced:2';

/**
 * MER-N2-1 (mc4): Skaliranje svih dimenzija tela (k -> k² za površinu, k³ za zapreminu, i obrnuto).
 */
function genMERN2_1() {
  const variant = pick(['fromLinear', 'fromVolumeToArea']);
  const k = pick([2, 3, 4, 5]);
  const k2 = k * k;
  const k3 = k * k * k;

  if (variant === 'fromLinear') {
    const askVol = pick([true, false]);
    const bodyText = pick([
      'Ako se ivica kocke poveća',
      'Ako se poluprečnik lopte poveća',
      'Ako se sve ivice piramide povećaju'
    ]);
    const ans = askVol ? k3 : k2;
    const other = askVol ? k2 : k3;

    const candidates = [
      {
        label: `[[${k}]] puta`,
        valueKey: `k:${k}`,
        mistakeNote: `Linearni faktor [[k = ${k}]] važi za DUŽINE i obime, dok se ${askVol ? `zapremina menja [[k³ = ${k3}]] puta` : `površina menja [[k² = ${k2}]] puta`}!`
      },
      {
        label: `[[${other}]] puta`,
        valueKey: `other:${other}`,
        mistakeNote: askVol
          ? `[[${k2} = ${k}²]] je promena POVRŠINE — za ZAPREMINU kubiramo faktor: [[${k}³ = ${k3}]] puta!`
          : `[[${k3} = ${k}³]] je promena ZAPREMINE — za POVRŠINU kvadriramo faktor: [[${k}² = ${k2}]] puta!`
      },
      {
        label: `[[${askVol ? 3 * k : 2 * k}]] puta`,
        valueKey: `mult:${askVol ? 3 * k : 2 * k}`,
        mistakeNote: `Faktor se stepenuje, ne množi se sa [[${askVol ? 3 : 2}]]: tačno je [[${k}${askVol ? '³' : '²'} = ${ans}]] puta!`
      },
      {
        label: `[[${ans + k}]] puta`,
        valueKey: `off:${ans + k}`,
        mistakeNote: `Primenimo pravilo sličnosti: [[${k}${askVol ? '³' : '²'} = ${ans}]] puta.`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${ans}]] puta`, valueKey: `ans:${ans}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_2, 'MER-N2-1'),
      topicId: TOPIC_2,
      archetype: 'MER-N2-1',
      kind: 'mc4',
      prompt: `${bodyText} [[${k}]] puta, koliko će se puta povećati njena ${askVol ? 'ZAPREMINA' : 'POVRŠINA'}?`,
      hint: askVol
        ? 'Kada se sve linearne dimenzije tela povećaju [[k]] puta, zapremina se povećava [[k³]] puta!'
        : 'Kada se sve linearne dimenzije tela povećaju [[k]] puta, površina se povećava [[k²]] puta!',
      options,
      correctOptionId,
      answer: {
        numericValue: ans,
        display: `[[${ans}]] puta`,
        unit: ''
      },
      steps: [
        `Koeficijent promene linearnih dimenzija je [[k = ${k}]].`,
        askVol
          ? `Zapremina se menja sa kubom koeficijenta: [[k³ = ${k}³ = ${k3}]] puta.`
          : `Površina se menja sa kvadratom koeficijenta: [[k² = ${k}² = ${k2}]] puta.`
      ],
      visual: null,
      meta: { variant, k, k2, k3, askVol, ans }
    };
  }

  // variant === 'fromVolumeToArea': zapremina se povećala k³ puta -> koliko puta se povećala površina (k²)?
  const candidates = [
    {
      label: `[[${k}]] puta`,
      valueKey: `k:${k}`,
      mistakeNote: `[[${k}]] puta se povećala IVICA ([[∛${k3} = ${k}]]), a POVRŠINA se povećala [[${k}² = ${k2}]] puta!`
    },
    {
      label: `[[${k3}]] puta`,
      valueKey: `k3:${k3}`,
      mistakeNote: `[[${k3}]] puta je porasla zapremina ([[k³]]), dok površina raste kao [[k² = ${k2}]] puta!`
    },
    {
      label: `[[${2 * k}]] puta`,
      valueKey: `twoK:${2 * k}`,
      mistakeNote: `Iz [[k = ${k}]] sledi da površina raste [[k² = ${k}² = ${k2}]] puta, a ne [[2k]] puta!`
    },
    {
      label: `[[${k2 + k}]] puta`,
      valueKey: `off:${k2 + k}`,
      mistakeNote: `Prvo nađi [[k = ∛${k3} = ${k}]], pa kvadriraj: [[k² = ${k2}]] puta.`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${k2}]] puta`, valueKey: `k2:${k2}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_2, 'MER-N2-1'),
    topicId: TOPIC_2,
    archetype: 'MER-N2-1',
    kind: 'mc4',
    prompt: `Zapremina kocke povećala se [[${k3}]] puta. Koliko se puta povećala njena POVRŠINA?`,
    hint: `Iz odnosa zapremina [[k³ = ${k3}]] prvo odredi koliko se puta povećala ivica [[k]], a zatim izračunaj [[k²]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: k2,
      display: `[[${k2}]] puta`,
      unit: ''
    },
    steps: [
      `Iz [[k³ = ${k3}]] dobijamo da se ivica kocke povećala [[k = ${k}]] puta.`,
      `Površina se tada povećava [[k² = ${k}² = ${k2}]] puta.`
    ],
    visual: null,
    meta: { variant, k, k2, k3, ans: k2 }
  };
}

/**
 * MER-N2-2 (mc4): Asimetrična promena dimenzija valjka/kupe (V' = m² / n · V).
 */
function genMERN2_2() {
  const CASES = [
    {
      body: 'valjka',
      rDesc: 'poveća [[2]] puta',
      hDesc: 'smanji [[4]] puta',
      rNum: 2, rDen: 1, hNum: 1, hDen: 4,
      ansLabel: 'Ostaje nepromenjena',
      ansKey: 'same',
      stepCalc: 'V₂ = (2r)² · π · (H / 4) = 4r²π · (H / 4) = r²πH = V₁',
      wrongs: [
        { label: 'Smanji se [[2]] puta', valueKey: 'dec2', mistakeNote: 'Zaboravio si da se poluprečnik KVADRIRA: [[2² = 4]], pa se [[4]] i [[4]] potiru!' },
        { label: 'Poveća se [[2]] puta', valueKey: 'inc2', mistakeNote: 'Poluprečnik donosi faktor [[2² = 4]], a visina deli sa [[4]] — ukupno [[4 / 4 = 1]] (ostaje ista)!' },
        { label: 'Poveća se [[4]] puta', valueKey: 'inc4', mistakeNote: 'Visina se smanjila [[4]] puta, što poništava faktor [[2² = 4]] od poluprečnika!' }
      ]
    },
    {
      body: 'valjka',
      rDesc: 'poveća [[2]] puta',
      hDesc: 'smanji [[2]] puta',
      rNum: 2, rDen: 1, hNum: 1, hDen: 2,
      ansLabel: 'Poveća se [[2]] puta',
      ansKey: 'inc2',
      stepCalc: 'V₂ = (2r)² · π · (H / 2) = 4r²π · (H / 2) = 2V₁',
      wrongs: [
        { label: 'Ostaje nepromenjena', valueKey: 'same', mistakeNote: 'Česta zamka! U formuli za zapreminu stoji [[r²]] (ne [[r]]), pa [[2² / 2 = 2]] puta veća!' },
        { label: 'Poveća se [[4]] puta', valueKey: 'inc4', mistakeNote: 'Poluprečnik daje [[4]] puta veću zapreminu, ali se visina smanjila [[2]] puta: [[4 : 2 = 2]] puta!' },
        { label: 'Smanji se [[2]] puta', valueKey: 'dec2', mistakeNote: 'Kvadrat poluprečnika ([[2² = 4]]) jači je od smanjenja visine ([[2]]) — zapremina se povećava [[2]] puta!' }
      ]
    },
    {
      body: 'kupe',
      rDesc: 'poveća [[3]] puta',
      hDesc: 'smanji [[3]] puta',
      rNum: 3, rDen: 1, hNum: 1, hDen: 3,
      ansLabel: 'Poveća se [[3]] puta',
      ansKey: 'inc3',
      stepCalc: 'V₂ = ((3r)² · π · (H / 3)) / 3 = (9 / 3) · V₁ = 3V₁',
      wrongs: [
        { label: 'Ostaje nepromenjena', valueKey: 'same', mistakeNote: 'Poluprečnik se kvadrira ([[3² = 9]]), pa nakon deljenja visine sa [[3]] ostaje [[9 : 3 = 3]] puta veća zapremina!' },
        { label: 'Poveća se [[9]] puta', valueKey: 'inc9', mistakeNote: 'Zaboravio si da se visina smanjila [[3]] puta: [[9 : 3 = 3]] puta!' },
        { label: 'Smanji se [[3]] puta', valueKey: 'dec3', mistakeNote: 'Zbog [[r²]] dobija se faktor [[9 / 3 = 3]] (povećanje, ne smanjenje)!' }
      ]
    },
    {
      body: 'valjka',
      rDesc: 'poveća [[2]] puta',
      hDesc: 'poveća [[3]] puta',
      rNum: 2, rDen: 1, hNum: 3, hDen: 1,
      ansLabel: 'Poveća se [[12]] puta',
      ansKey: 'inc12',
      stepCalc: 'V₂ = (2r)² · π · (3H) = 4 · 3 · r²πH = 12V₁',
      wrongs: [
        { label: 'Poveća se [[6]] puta', valueKey: 'inc6', mistakeNote: 'Zaboravio si kvadrat poluprečnika! Faktor nije [[2 · 3 = 6]], nego [[2² · 3 = 12]]!' },
        { label: 'Poveća se [[18]] puta', valueKey: 'inc18', mistakeNote: 'Kvadrira se poluprečnik [[r]] ([[2² = 4]]), a ne visina [[H]]: [[4 · 3 = 12]] puta!' },
        { label: 'Poveća se [[5]] puta', valueKey: 'inc5', mistakeNote: 'Faktori se množe, ne sabiraju: [[2² · 3 = 12]] puta!' }
      ]
    },
    {
      body: 'kupe',
      rDesc: 'smanji [[2]] puta',
      hDesc: 'poveća [[4]] puta',
      rNum: 1, rDen: 2, hNum: 4, hDen: 1,
      ansLabel: 'Ostaje nepromenjena',
      ansKey: 'same',
      stepCalc: 'V₂ = ((r / 2)² · π · 4H) / 3 = (4 / 4) · V₁ = V₁',
      wrongs: [
        { label: 'Poveća se [[2]] puta', valueKey: 'inc2', mistakeNote: 'Smanjenje poluprečnika [[2]] puta smanjuje zapreminu [[2² = 4]] puta, što se tačno potire sa [[4H]]!' },
        { label: 'Smanji se [[2]] puta', valueKey: 'dec2', mistakeNote: 'Faktor promene je [[(1 / 2)² · 4 = (1 / 4) · 4 = 1]] — zapremina ostaje ista!' },
        { label: 'Poveća se [[4]] puta', valueKey: 'inc4', mistakeNote: 'Nisi uračunao smanjenje poluprečnika [[(1 / 2)² = 1 / 4]]!' }
      ]
    }
  ];

  const c = pick(CASES);
  const { options, correctOptionId } = buildMc4Options(
    { label: c.ansLabel, valueKey: c.ansKey },
    c.wrongs
  );

  return {
    id: nextTaskId(TOPIC_2, 'MER-N2-2'),
    topicId: TOPIC_2,
    archetype: 'MER-N2-2',
    kind: 'mc4',
    prompt: `Kako se menja ZAPREMINA pravog ${c.body} ako se poluprečnik njegove osnove ${c.rDesc}, a visina ${c.hDesc}?`,
    hint: `U formuli za zapreminu poluprečnik stoji na KVADRAT ([[r²]]), a visina na prvi stepen ([[H]]). Zameni nove dimenzije i izračunaj ukupni faktor promene!`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: c.ansLabel,
      unit: ''
    },
    steps: [
      `Uvrstimo nove dimenzije u formulu za zapreminu: [[${c.stepCalc}]].`,
      `Zaključak: ${c.ansLabel.toLowerCase()}.`
    ],
    visual: null,
    meta: { ...c }
  };
}

/**
 * MER-N2-3 (num): Procentualno povećanje površine pri povećanju ivice za p%
 * ili zapremina većeg sličnog tela V2 = k³ · V1.
 */
function genMERN2_3() {
  const variant = pick(['percentArea', 'scaledVolume']);

  if (variant === 'percentArea') {
    const CASES = [
      { p: 10, deltaP: 21 },
      { p: 20, deltaP: 44 },
      { p: 30, deltaP: 69 },
      { p: 50, deltaP: 125 },
      { p: 100, deltaP: 300 }
    ];
    const cs = pick(CASES);
    const shape = pick(['kocke', 'lopte', 'kvadrata']);
    const dimWord = shape === 'lopte' ? 'poluprečnik' : shape === 'kocke' ? 'ivica' : 'stranica';

    return {
      id: nextTaskId(TOPIC_2, 'MER-N2-3'),
      topicId: TOPIC_2,
      archetype: 'MER-N2-3',
      kind: 'num',
      prompt: `Ako se ${dimWord} ${shape} poveća za [[${cs.p}%]], za koliko procenata ([[%]]) će se povećati njena POVRŠINA?`,
      hint: `Nova dimenzija iznosi [[${100 + cs.p}%]] stare (faktor [[(${100 + cs.p}) / 100]]). Kvadriraj taj faktor i oduzmi [[100%]]!`,
      answer: {
        numericValue: cs.deltaP,
        display: `${cs.deltaP}`,
        unit: '%'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Povećanje dimenzije za [[${cs.p}%]] znači da se dimenzija množi sa [[${100 + cs.p} / 100]].`,
        `Površina se množi kvadratom tog faktora: [[(${100 + cs.p} / 100)² = ${((100 + cs.p) * (100 + cs.p)) / 100} / 100]], što je [[${100 + cs.deltaP}%]] početne površine.`,
        `Površina se povećala za [[${100 + cs.deltaP}% − 100% = ${cs.deltaP}%]].`
      ],
      visual: null,
      meta: { variant, ...cs }
    };
  }

  // variant === 'scaledVolume': slična tela sa koeficijentom k
  const k = pick([2, 3]);
  const v1 = pick([15, 20, 25, 30, 40, 50]);
  const v2 = k * k * k * v1;

  return {
    id: nextTaskId(TOPIC_2, 'MER-N2-3'),
    topicId: TOPIC_2,
    archetype: 'MER-N2-3',
    kind: 'num',
    prompt: `Dve slične piramide imaju ivice u razmeri [[1 : ${k}]]. Ako je zapremina manje piramide [[V₁ = ${v1} cm³]], izračunaj zapreminu veće piramide [[V₂]] (u [[cm³]]).`,
    hint: `Zapremine sličnih tela odnose se kao KUB koeficijenta sličnosti: [[V₂ = ${k}³ · V₁]].`,
    answer: {
      numericValue: v2,
      display: fmtInt(v2),
      unit: 'cm³'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Odnos zapremina sličnih tela jednak je [[k³ = ${k}³ = ${k * k * k}]].`,
      `Zapremina veće piramide je [[V₂ = ${k * k * k} · ${v1} = ${fmtInt(v2)} cm³]].`
    ],
    visual: null,
    meta: { variant, k, v1, v2 }
  };
}

/* ============================================================================
 * TEMA 3: Kombinovana i izdubljena tela, prelivanje tečnosti i praktični
 *         problemi (pakovanje, krečenje, kapacitet)
 * ============================================================================ */

const TOPIC_3 = 'merenje:advanced:3';

/**
 * MER-N3-1 (num, unit: 'm²' ili 'l', visual: meas-liquid-solid open-pool):
 * Bazen bez poklopca (pločice = dno + 4 zida) ili kapacitet akvarijuma u litrima.
 */
function genMERN3_1() {
  const variant = pick(['poolTiles', 'aquariumLiters']);

  if (variant === 'poolTiles') {
    const CASES = [
      { a: 10, b: 6, c: 2 },
      { a: 12, b: 5, c: 2 },
      { a: 8, b: 5, c: 2 },
      { a: 15, b: 8, c: 2 },
      { a: 10, b: 4, c: 3 },
      { a: 9, b: 6, c: 2 }
    ];
    const cs = pick(CASES);
    const floor = cs.a * cs.b;
    const walls = 2 * (cs.a + cs.b) * cs.c;
    const area = floor + walls;

    return {
      id: nextTaskId(TOPIC_3, 'MER-N3-1'),
      topicId: TOPIC_3,
      archetype: 'MER-N3-1',
      kind: 'num',
      prompt: `Bazen oblika kvadra (bez gornjeg poklopca) ima dužinu [[a = ${cs.a} m]], širinu [[b = ${cs.b} m]] i dubinu [[c = ${cs.c} m]]. Koliko kvadratnih metara ([[m²]]) pločica je potrebno da se oblože dno i svi bočni zidovi bazena?`,
      hint: 'Bazen nema poklopac! Saberi površinu JEDNOG dna [[a · b]] i četiri bočna zida [[2 · (a + b) · c]].',
      answer: {
        numericValue: area,
        display: fmtInt(area),
        unit: 'm²'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Površina dna bazena je [[B = ${cs.a} · ${cs.b} = ${floor} m²]].`,
        `Površina četiri bočna zida je [[M = 2 · (${cs.a} + ${cs.b}) · ${cs.c} = ${walls} m²]].`,
        `Ukupna površina za oblaganje pločicama je [[P = ${floor} + ${walls} = ${area} m²]].`
      ],
      visual: {
        type: 'meas-liquid-solid',
        mode: 'open-pool',
        openNote: 'Bazen bez poklopca (5 strana)',
        aLabel: `a = ${cs.a} m`,
        bLabel: `b = ${cs.b} m`,
        cLabel: `c = ${cs.c} m`,
        answerText: `P = ${area} m²`
      },
      meta: { variant, ...cs, floor, walls, area }
    };
  }

  // variant === 'aquariumLiters': akvarijum u cm -> litri (1 l = 1 000 cm³)
  const CASES = [
    { a: 60, b: 40, c: 50, h: 40 }, // 96 l
    { a: 80, b: 50, c: 45, h: 35 }, // 140 l
    { a: 50, b: 30, c: 40, h: 30 }, // 45 l
    { a: 100, b: 40, c: 50, h: 45 }, // 180 l
    { a: 60, b: 50, c: 40, h: 32 }, // 96 l
    { a: 80, b: 40, c: 50, h: 40 }  // 128 l
  ];
  const cs = pick(CASES);
  const volCm3 = cs.a * cs.b * cs.h;
  const liters = volCm3 / 1000;

  return {
    id: nextTaskId(TOPIC_3, 'MER-N3-1'),
    topicId: TOPIC_3,
    archetype: 'MER-N3-1',
    kind: 'num',
    prompt: `Akvarijum oblika kvadra ima dužinu [[${cs.a} cm]], širinu [[${cs.b} cm]] i visinu [[${cs.c} cm]]. Ako se voda sipa do visine od [[${cs.h} cm]] ([[${cs.c - cs.h} cm]] ispod gornje ivice), koliko litara ([[l]]) vode se nalazi u akvarijumu?`,
    hint: `Koristi visinu VODE [[h = ${cs.h} cm]] (ne ukupnu visinu akvarijuma!), pa dobijene [[cm³]] podeli sa [[1 000]] jer je [[1 l = 1 dm³ = 1 000 cm³]].`,
    answer: {
      numericValue: liters,
      display: fmtInt(liters),
      unit: 'l'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Zapremina vode je [[V = ${cs.a} · ${cs.b} · ${cs.h} = ${fmtInt(volCm3)} cm³]].`,
      `Kako je [[1 l = 1 000 cm³]], u akvarijumu ima [[${fmtInt(volCm3)} : 1 000 = ${liters} l]] vode.`
    ],
    visual: {
      type: 'meas-liquid-solid',
      mode: 'open-pool',
      openNote: `Nivo vode [[h = ${cs.h} cm]]`,
      aLabel: `a = ${cs.a} cm`,
      bLabel: `b = ${cs.b} cm`,
      cLabel: `h = ${cs.h} cm`,
      answerText: `V = ${liters} l`
    },
    meta: { variant, ...cs, volCm3, liters }
  };
}

/**
 * MER-N3-2 (num, unit: 'cm', visual: meas-liquid-solid liquid-transfer):
 * Uranjanje kocke u akvarijum (porast nivoa Δh) ili prelivanje vode iz jedne posude u drugu.
 */
function genMERN3_2() {
  const variant = pick(['submergeRise', 'pourContainer']);

  if (variant === 'submergeRise') {
    const CASES = [
      { a: 16, b: 16, s: 8, dh: 2 },   // 512 / 256 = 2
      { a: 25, b: 20, s: 10, dh: 2 },  // 1000 / 500 = 2
      { a: 18, b: 12, s: 6, dh: 1 },   // 216 / 216 = 1
      { a: 24, b: 18, s: 12, dh: 4 },  // 1728 / 432 = 4
      { a: 20, b: 10, s: 10, dh: 5 },  // 1000 / 200 = 5
      { a: 16, b: 8, s: 8, dh: 4 }     // 512 / 128 = 4
    ];
    const cs = pick(CASES);
    const vCube = cs.s * cs.s * cs.s;
    const baseArea = cs.a * cs.b;

    return {
      id: nextTaskId(TOPIC_3, 'MER-N3-2'),
      topicId: TOPIC_3,
      archetype: 'MER-N3-2',
      kind: 'num',
      prompt: `U posudu oblika kvadra čija osnova ima dimenzije [[${cs.a} cm × ${cs.b} cm]] sipana je voda. Kada se u vodu potpuno potopi metalna kocka ivice [[s = ${cs.s} cm]] (bez prelivanja), za koliko centimetara ([[cm]]) će se podići nivo vode?`,
      hint: 'Zapremina istisnute vode jednaka je zapremini kocke: [[a · b · Δh = s³]], odakle je [[Δh = s³ / (a · b)]].',
      answer: {
        numericValue: cs.dh,
        display: `${cs.dh}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Zapremina potopljene kocke je [[V = ${cs.s}³ = ${fmtInt(vCube)} cm³]].`,
        `Površina osnove posude iznosi [[B = ${cs.a} · ${cs.b} = ${fmtInt(baseArea)} cm²]].`,
        `Nivo vode se podigne za [[Δh = ${fmtInt(vCube)} : ${fmtInt(baseArea)} = ${cs.dh} cm]].`
      ],
      visual: {
        type: 'meas-liquid-solid',
        mode: 'liquid-transfer',
        topNote: 'Arhimedov princip: [[ΔV = s³]]',
        baseLabel: `Osnova: ${cs.a} cm × ${cs.b} cm`,
        submergedLabel: `s = ${cs.s}`,
        deltaLabel: 'Δh = ?',
        answerText: `Δh = ${cs.dh} cm`
      },
      meta: { variant, ...cs, vCube, baseArea }
    };
  }

  // variant === 'pourContainer': prelivanje iz posude (a1×b1×h1) u posudu (a2×b2)
  const CASES = [
    { a1: 20, b1: 15, h1: 12, a2: 30, b2: 20, h2: 6 },
    { a1: 18, b1: 10, h1: 15, a2: 15, b2: 12, h2: 15 },
    { a1: 24, b1: 10, h1: 15, a2: 20, b2: 12, h2: 15 },
    { a1: 16, b1: 15, h1: 10, a2: 20, b2: 15, h2: 8 },
    { a1: 25, b1: 12, h1: 14, a2: 30, b2: 14, h2: 10 },
    { a1: 20, b1: 12, h1: 18, a2: 24, b2: 15, h2: 12 }
  ];
  const cs = pick(CASES);
  const vol = cs.a1 * cs.b1 * cs.h1;
  const base2 = cs.a2 * cs.b2;

  return {
    id: nextTaskId(TOPIC_3, 'MER-N3-2'),
    topicId: TOPIC_3,
    archetype: 'MER-N3-2',
    kind: 'num',
    prompt: `Voda iz posude osnove [[${cs.a1} cm × ${cs.b1} cm]] u kojoj je nivo vode [[${cs.h1} cm]] prelivena je u praznu posudu osnove [[${cs.a2} cm × ${cs.b2} cm]]. Do koje visine (u [[cm]]) će dostići voda u drugoj posudi?`,
    hint: 'Zapremina vode ostaje ista pri prelivanju: [[a₁ · b₁ · h₁ = a₂ · b₂ · h₂]].',
    answer: {
      numericValue: cs.h2,
      display: `${cs.h2}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Zapremina vode je [[V = ${cs.a1} · ${cs.b1} · ${cs.h1} = ${fmtInt(vol)} cm³]].`,
      `Površina osnove druge posude je [[B₂ = ${cs.a2} · ${cs.b2} = ${fmtInt(base2)} cm²]].`,
      `Visina vode u drugoj posudi iznosi [[h₂ = ${fmtInt(vol)} : ${fmtInt(base2)} = ${cs.h2} cm]].`
    ],
    visual: {
      type: 'meas-liquid-solid',
      mode: 'liquid-transfer',
      topNote: 'Zapremina vode ostaje ista',
      baseLabel: `Druga posuda: ${cs.a2} cm × ${cs.b2} cm`,
      deltaLabel: 'h₂ = ?',
      answerText: `h₂ = ${cs.h2} cm`
    },
    meta: { variant, ...cs, vol, base2 }
  };
}

/**
 * MER-N3-3 (num, unit: 'cm³', visual: meas-liquid-solid hollow-solid):
 * Zapremina izdubljenog tela (kvadar sa prorezanim kanalom kroz celu dubinu).
 */
function genMERN3_3() {
  const CASES = [
    { A: 12, B: 8, C: 10, w: 4, h: 4 },  // 960 - 160 = 800
    { A: 10, B: 10, C: 10, w: 4, h: 4 }, // 1000 - 160 = 840
    { A: 14, B: 6, C: 10, w: 6, h: 4 },  // 840 - 144 = 696
    { A: 15, B: 8, C: 12, w: 5, h: 6 },  // 1440 - 240 = 1200
    { A: 16, B: 10, C: 8, w: 6, h: 4 },  // 1280 - 240 = 1040
    { A: 10, B: 6, C: 8, w: 4, h: 3 }    // 480 - 72 = 408
  ];
  const cs = pick(CASES);
  const vOuter = cs.A * cs.B * cs.C;
  const vHole = cs.w * cs.h * cs.B; // kanal ide celom dubinom B!
  const vRem = vOuter - vHole;

  return {
    id: nextTaskId(TOPIC_3, 'MER-N3-3'),
    topicId: TOPIC_3,
    archetype: 'MER-N3-3',
    kind: 'num',
    prompt: `Kroz drveni blok oblika kvadra (širine [[${cs.A} cm]], visine [[${cs.C} cm]] i dubine [[${cs.B} cm]]) celom dubinom od [[${cs.B} cm]] izdubljen je pravougaoni kanal preseka [[${cs.w} cm × ${cs.h} cm]]. Izračunaj zapreminu preostalog dela bloka (u [[cm³]]).`,
    hint: 'Od ukupne zapremine spoljašnjeg kvadra ([[V₁]]) oduzmi zapreminu izdubljenog kanala ([[V₂]]): [[V = V₁ − V₂]].',
    answer: {
      numericValue: vRem,
      display: fmtInt(vRem),
      unit: 'cm³'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Zapremina celog kvadra je [[V₁ = ${cs.A} · ${cs.B} · ${cs.C} = ${fmtInt(vOuter)} cm³]].`,
      `Zapremina izdubljenog kanala je [[V₂ = ${cs.w} · ${cs.h} · ${cs.B} = ${fmtInt(vHole)} cm³]].`,
      `Preostala zapremina iznosi [[V = ${fmtInt(vOuter)} − ${fmtInt(vHole)} = ${fmtInt(vRem)} cm³]].`
    ],
    visual: {
      type: 'meas-liquid-solid',
      mode: 'hollow-solid',
      topNote: 'Kanal prolazi celom dubinom',
      outerLabel: `a = ${cs.A} cm`,
      depthLabel: `b = ${cs.B} cm`,
      heightLabel: `c = ${cs.C} cm`,
      holeLabel: `${cs.w} × ${cs.h}`,
      answerText: `V = ${fmtInt(vRem)} cm³`
    },
    meta: { ...cs, vOuter, vHole, vRem }
  };
}

/**
 * MER-N3-4 (mc4): Praktični problemi pakovanja kockica bez sečenja (celobrojno deljenje po osama)
 * i krečenja sobe (zaokruživanje broja kanti boje naviše).
 */
function genMERN3_4() {
  const variant = pick(['packingBoxes', 'paintCans']);

  if (variant === 'packingBoxes') {
    const CASES = [
      { A: 10, B: 12, C: 7, k: 3 },  // floor: 3*4*2 = 24; naive: floor(840/27)=31
      { A: 11, B: 8, C: 6, k: 2 },   // floor: 5*4*3 = 60; naive: floor(528/8)=66
      { A: 15, B: 10, C: 9, k: 4 },  // floor: 3*2*2 = 12; naive: floor(1350/64)=21
      { A: 13, B: 10, C: 6, k: 3 },  // floor: 4*3*2 = 24; naive: floor(780/27)=28
      { A: 14, B: 9, C: 7, k: 3 }    // floor: 4*3*2 = 24; naive: floor(882/27)=32
    ];
    const cs = pick(CASES);
    const nx = Math.floor(cs.A / cs.k);
    const ny = Math.floor(cs.B / cs.k);
    const nz = Math.floor(cs.C / cs.k);
    const exactCount = nx * ny * nz;
    const naiveVol = Math.floor((cs.A * cs.B * cs.C) / (cs.k * cs.k * cs.k));
    const ceilCount = Math.ceil(cs.A / cs.k) * Math.ceil(cs.B / cs.k) * Math.ceil(cs.C / cs.k);

    const candidates = [
      {
        label: `[[${naiveVol}]]`,
        valueKey: `naive:${naiveVol}`,
        mistakeNote: `Zamka pakovanja! Ne možeš deliti ukupnu zapreminu sa [[${cs.k}³]] jer se kockice ne mogu seći — prebroj posebno po dužini, širini i visini: [[${nx} · ${ny} · ${nz} = ${exactCount}]]!`
      },
      {
        label: `[[${ceilCount}]]`,
        valueKey: `ceil:${ceilCount}`,
        mistakeNote: `Zaokružio si naviše umesto naniže — višak prostora manji od [[${cs.k} cm]] ne može da primi još jednu kocku!`
      },
      {
        label: `[[${nx + ny + nz}]]`,
        valueKey: `sum:${nx + ny + nz}`,
        mistakeNote: `Broj kockica po osama se MNOŽI, a ne sabira: [[${nx} · ${ny} · ${nz} = ${exactCount}]]!`
      },
      {
        label: `[[${exactCount + 4}]]`,
        valueKey: `off:${exactCount + 4}`,
        mistakeNote: `Po dimenzijama staje [[${nx}]], [[${ny}]] i [[${nz}]] kockica, pa ukupno [[${exactCount}]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${exactCount}]]`, valueKey: `ans:${exactCount}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_3, 'MER-N3-4'),
      topicId: TOPIC_3,
      archetype: 'MER-N3-4',
      kind: 'mc4',
      prompt: `Koliko NAJVIŠE drvenih kockica ivice [[${cs.k} cm]] može da stane (bez sečenja) u kutiju unutrašnjih dimenzija [[${cs.A} cm × ${cs.B} cm × ${cs.C} cm]]?`,
      hint: `Odredi koliko celih kockica ivice [[${cs.k} cm]] staje uz svaku ivicu kutije posebno (zaokruži naniže), pa pomnoži ta tri broja!`,
      options,
      correctOptionId,
      answer: {
        numericValue: exactCount,
        display: `[[${exactCount}]]`,
        unit: ''
      },
      steps: [
        `Po dužini staje [[${nx}]] (iz [[${cs.A} : ${cs.k}]]), po širini [[${ny}]] (iz [[${cs.B} : ${cs.k}]]), a po visini [[${nz}]] (iz [[${cs.C} : ${cs.k}]]) cele kockice.`,
        `Ukupno može stati najviše [[${nx} · ${ny} · ${nz} = ${exactCount}]] kockica.`
      ],
      visual: null,
      meta: { variant, ...cs, nx, ny, nz, exactCount, naiveVol }
    };
  }

  // variant === 'paintCans': krečenje sobe (4 zida + plafon - otvori), kante se zaokružuju naviše!
  const CASES = [
    { a: 5, b: 4, h: 3, openings: 6, cov: 20 },  // 20 + 54 - 6 = 68 m² -> 4 kante (68/20=3,4)
    { a: 6, b: 4, h: 3, openings: 8, cov: 25 },  // 24 + 60 - 8 = 76 m² -> 4 kante (76/25=3,04)
    { a: 5, b: 3, h: 3, openings: 5, cov: 18 },  // 15 + 48 - 5 = 58 m² -> 4 kante (58/18=3,22)
    { a: 6, b: 5, h: 3, openings: 10, cov: 25 }, // 30 + 66 - 10 = 86 m² -> 4 kante (86/25=3,44)
    { a: 4, b: 4, h: 3, openings: 4, cov: 20 }   // 16 + 48 - 4 = 60? ne, hoćemo ostatak! stavimo openings: 3 -> 61 -> 4 kante
  ];
  CASES[4].openings = 3; // 16 + 48 - 3 = 61 m² -> 4 kante (61/20 = 3,05)
  const cs = pick(CASES);
  const ceiling = cs.a * cs.b;
  const walls = 2 * (cs.a + cs.b) * cs.h;
  const area = ceiling + walls - cs.openings;
  const cans = Math.ceil(area / cs.cov);
  const floorCans = Math.floor(area / cs.cov);
  const withFloorCans = Math.ceil((area + ceiling) / cs.cov);

  const candidates = [
    {
      label: `[[${floorCans}]] ${pluralSr(floorCans, 'kanta', 'kante', 'kanti')}`,
      valueKey: `floor:${floorCans}`,
      mistakeNote: `[[${floorCans}]] kante pokrivaju samo [[${floorCans * cs.cov} m²]], a treba okrečiti [[${area} m²]] — broj kanti se uvek zaokružuje NAVIŠE ([[${cans}]])!`
    },
    {
      label: `[[${withFloorCans === cans ? cans + 1 : withFloorCans}]] ${pluralSr(withFloorCans === cans ? cans + 1 : withFloorCans, 'kanta', 'kante', 'kanti')}`,
      valueKey: `extra:${withFloorCans === cans ? cans + 1 : withFloorCans}`,
      mistakeNote: `Pod se ne kreči, a otvori od [[${cs.openings} m²]] se oduzimaju — površina za krečenje je [[${area} m²]], pa su dovoljne [[${cans}]] kante!`
    },
    {
      label: `[[${cans + 2}]] ${pluralSr(cans + 2, 'kanta', 'kante', 'kanti')}`,
      valueKey: `plus2:${cans + 2}`,
      mistakeNote: `Izračunaj pažljivo: [[${ceiling} + ${walls} − ${cs.openings} = ${area} m²]], pa je potrebno [[${cans}]] kante.`
    },
    {
      label: `[[${Math.max(1, floorCans - 1)}]] ${pluralSr(Math.max(1, floorCans - 1), 'kanta', 'kante', 'kanti')}`,
      valueKey: `low:${Math.max(1, floorCans - 1)}`,
      mistakeNote: `Površina zidova i plafona (bez otvora) je [[${area} m²]], što zahteva najmanje [[${cans}]] kante boje.`
    }
  ];

  const ansLabel = `[[${cans}]] ${pluralSr(cans, 'kanta', 'kante', 'kanti')}`;
  const { options, correctOptionId } = buildMc4Options(
    { label: ansLabel, valueKey: `ans:${cans}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_3, 'MER-N3-4'),
    topicId: TOPIC_3,
    archetype: 'MER-N3-4',
    kind: 'mc4',
    prompt: `Soba dimenzija [[${cs.a} m × ${cs.b} m]] i visine [[${cs.h} m]] treba da se okreči (četiri zida i plafon). Vrata i prozori zauzimaju [[${cs.openings} m²]]. Ako jedna kanta boje pokriva [[${cs.cov} m²]], koliko NAJMANJE celih kanti boje treba kupiti?`,
    hint: 'Izračunaj površinu plafona + 4 zida, oduzmi otvore, pa podeli sa površinom koju pokriva jedna kanta i zaokruži NAVIŠE!',
    options,
    correctOptionId,
    answer: {
      numericValue: cans,
      display: ansLabel,
      unit: ''
    },
    steps: [
      `Plafon ima [[${cs.a} · ${cs.b} = ${ceiling} m²]], a 4 zida [[2 · (${cs.a} + ${cs.b}) · ${cs.h} = ${walls} m²]].`,
      `Nakon oduzimanja otvora: [[P = ${ceiling} + ${walls} − ${cs.openings} = ${area} m²]].`,
      `Kako [[${floorCans} · ${cs.cov} = ${floorCans * cs.cov} m² < ${area} m²]], potrebno je kupiti najmanje [[${cans}]] cele kante boje.`
    ],
    visual: null,
    meta: { variant, ...cs, ceiling, walls, area, cans }
  };
}

/* ============================================================================
 * TEMA 4: Obrtanje ravanskih figura oko ose i izračunavanje površine
 *         i zapremine nastalih obrtnih tela
 * ============================================================================ */

const TOPIC_4 = 'merenje:advanced:4';

/**
 * MER-N4-1 (mc4, visual: meas-revolution rect-rotate):
 * Obrtanje pravougaonika stranica a i b oko jedne stranice -> valjak (P ili V).
 */
function genMERN4_1() {
  const CASES = [
    { a: 4, b: 7 },
    { a: 3, b: 8 },
    { a: 5, b: 6 },
    { a: 4, b: 9 },
    { a: 3, b: 10 },
    { a: 5, b: 8 }
  ];
  const cs = pick(CASES);
  const rotateAroundLong = pick([true, false]);
  const H = rotateAroundLong ? cs.b : cs.a;
  const r = rotateAroundLong ? cs.a : cs.b;
  const askVolume = pick([true, false]);

  if (askVolume) {
    const V = r * r * H;
    const swappedV = H * H * r;
    const latM = 2 * r * H;

    const candidates = [
      {
        label: `[[${fmtInt(swappedV)}π cm³]]`,
        valueKey: `swap:${swappedV}`,
        mistakeNote: `Zamenio si poluprečnik i visinu! Stranica oko koje se pravougaonik obrće je VISINA ([[H = ${H} cm]]), a druga stranica je poluprečnik ([[r = ${r} cm]])!`
      },
      {
        label: `[[${fmtInt(latM)}π cm³]]`,
        valueKey: `M:${latM}`,
        mistakeNote: `[[2rHπ]] je površina omotača — zapremina valjka je [[V = r²πH = ${r}² · ${H}π = ${fmtInt(V)}π cm³]]!`
      },
      {
        label: `[[${fmtInt(V)} cm³]]`,
        valueKey: `nopi:${V}`,
        mistakeNote: `Ne zaboravi faktor [[π]] u zapremini valjka: [[${fmtInt(V)}π cm³]]!`
      },
      {
        label: `[[${fmtInt(V + r * H)}π cm³]]`,
        valueKey: `off:${V + r * H}`,
        mistakeNote: `Zapremina dobijenog valjka iznosi [[V = ${r}² · ${H} · π = ${fmtInt(V)}π cm³]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtInt(V)}π cm³]]`, valueKey: `V:${V}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_4, 'MER-N4-1'),
      topicId: TOPIC_4,
      archetype: 'MER-N4-1',
      kind: 'mc4',
      prompt: `Pravougaonik stranica [[${cs.a} cm]] i [[${cs.b} cm]] obrće se oko svoje ${rotateAroundLong ? 'DUŽE' : 'KRAĆE'} stranice ([[${H} cm]]). Kolika je ZAPREMINA dobijenog obrtnog tela?`,
      hint: `Obrtanjem pravougaonika oko stranice [[${H} cm]] nastaje valjak visine [[H = ${H} cm]] i poluprečnika osnove [[r = ${r} cm]].`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${fmtInt(V)}π cm³]]`,
        unit: ''
      },
      steps: [
        `Dobijeno telo je prav valjak čija je visina osa rotacije [[H = ${H} cm]], a poluprečnik druga stranica [[r = ${r} cm]].`,
        `Zapremina valjka je [[V = r²πH = ${r}² · ${H} · π = ${fmtInt(V)}π cm³]].`
      ],
      visual: {
        type: 'meas-revolution',
        mode: 'rect-rotate',
        topNote: 'Obrtanje oko ose',
        axisLabel: `H = ${H} cm`,
        radiusLabel: `r = ${r} cm`,
        answerText: `V = ${fmtInt(V)}π cm³`
      },
      meta: { ...cs, rotateAroundLong, r, H, askVolume, ansCoeff: V }
    };
  }

  // askSurface: P = 2rπ(r + H)
  const P = 2 * r * (r + H);
  const swappedP = 2 * H * (r + H);
  const onlyM = 2 * r * H;

  const candidates = [
    {
      label: `[[${fmtInt(swappedP)}π cm²]]`,
      valueKey: `swap:${swappedP}`,
      mistakeNote: `Zamenio si [[r]] i [[H]]! Poluprečnik je [[r = ${r} cm]], a visina je stranica oko koje se obrće ([[H = ${H} cm]])!`
    },
    {
      label: `[[${fmtInt(onlyM)}π cm²]]`,
      valueKey: `M:${onlyM}`,
      mistakeNote: `[[${fmtInt(onlyM)}π cm²]] je samo omotač valjka — dodaj i dve kružne osnove [[2r²π = ${2 * r * r}π cm²]]!`
    },
    {
      label: `[[${fmtInt(P - r * r)}π cm²]]`,
      valueKey: `oneB:${P - r * r}`,
      mistakeNote: `Valjak ima DVE osnove ([[2r²π]]), a ne jednu!`
    },
    {
      label: `[[${fmtInt(P)} cm²]]`,
      valueKey: `nopi:${P}`,
      mistakeNote: `Ne zaboravi faktor [[π]]: tačna površina je [[${fmtInt(P)}π cm²]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(P)}π cm²]]`, valueKey: `P:${P}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'MER-N4-1'),
    topicId: TOPIC_4,
    archetype: 'MER-N4-1',
    kind: 'mc4',
    prompt: `Pravougaonik stranica [[${cs.a} cm]] i [[${cs.b} cm]] obrće se oko svoje ${rotateAroundLong ? 'DUŽE' : 'KRAĆE'} stranice ([[${H} cm]]). Kolika je POVRŠINA dobijenog valjka?`,
    hint: `Osa rotacije je visina valjka [[H = ${H} cm]], a druga stranica poluprečnik [[r = ${r} cm]]. Formula je [[P = 2rπ(r + H)]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${fmtInt(P)}π cm²]]`,
      unit: ''
    },
    steps: [
      `Nastaje prav valjak sa visinom [[H = ${H} cm]] i poluprečnikom [[r = ${r} cm]].`,
      `Površina valjka je [[P = 2rπ(r + H) = 2 · ${r}π · (${r} + ${H}) = ${fmtInt(P)}π cm²]].`
    ],
    visual: {
      type: 'meas-revolution',
      mode: 'rect-rotate',
      topNote: 'Obrtanje oko ose',
      axisLabel: `H = ${H} cm`,
      radiusLabel: `r = ${r} cm`,
      answerText: `P = ${fmtInt(P)}π cm²`
    },
    meta: { ...cs, rotateAroundLong, r, H, askVolume, ansCoeff: P }
  };
}

/**
 * MER-N4-2 (mc4, visual: meas-revolution tri-rotate):
 * Obrtanje pravouglog trougla kateta a i b oko jedne katete -> kupa (P ili V).
 */
function genMERN4_2() {
  const CASES = [
    { a: 3, b: 4, s: 5 },
    { a: 6, b: 8, s: 10 },
    { a: 5, b: 12, s: 13 },
    { a: 8, b: 15, s: 17 },
    { a: 9, b: 12, s: 15 }
  ];
  const cs = pick(CASES);
  // Uvek biramo r i H tako da 3 | r²H (kod svih ovih trojki 3 | a ili 3 | b!)
  const aroundLong = pick([true, false]);
  const H = aroundLong ? cs.b : cs.a;
  const r = aroundLong ? cs.a : cs.b;
  const canVol = (r * r * H) % 3 === 0;
  const askVolume = canVol ? pick([true, false]) : false;

  if (askVolume) {
    const V = (r * r * H) / 3;
    const noDiv3 = r * r * H;
    const swappedV = (H * H * r) % 3 === 0 ? (H * H * r) / 3 : V + 10;

    const candidates = [
      {
        label: `[[${fmtInt(noDiv3)}π cm³]]`,
        valueKey: `no3:${noDiv3}`,
        mistakeNote: `Obrtanjem trougla nastaje KUPA, a ne valjak — zapreminu moraš podeliti sa [[3]]: [[V = ${fmtInt(V)}π cm³]]!`
      },
      {
        label: `[[${fmtInt(swappedV)}π cm³]]`,
        valueKey: `swap:${swappedV}`,
        mistakeNote: `Kateta oko koje se obrće je VISINA [[H = ${H} cm]], a druga kateta je poluprečnik [[r = ${r} cm]]!`
      },
      {
        label: `[[${fmtInt(r * (r + cs.s))}π cm³]]`,
        valueKey: `surf:${r * (r + cs.s)}`,
        mistakeNote: `To je koeficijent za POVRŠINU kupe — zapremina je [[V = (r²πH) / 3 = ${fmtInt(V)}π cm³]]!`
      },
      {
        label: `[[${fmtInt(V)} cm³]]`,
        valueKey: `nopi:${V}`,
        mistakeNote: `Ne zaboravi faktor [[π]]: [[V = ${fmtInt(V)}π cm³]]!`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtInt(V)}π cm³]]`, valueKey: `V:${V}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_4, 'MER-N4-2'),
      topicId: TOPIC_4,
      archetype: 'MER-N4-2',
      kind: 'mc4',
      prompt: `Pravougli trougao sa katetama [[${cs.a} cm]] i [[${cs.b} cm]] obrće se oko ${aroundLong ? 'DUŽE' : 'KRAĆE'} katete ([[${H} cm]]). Kolika je ZAPREMINA dobijene kupe?`,
      hint: `Kateta oko koje se obrće je visina kupe [[H = ${H} cm]], druga kateta poluprečnik [[r = ${r} cm]], a zapremina [[V = (r²πH) / 3]].`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${fmtInt(V)}π cm³]]`,
        unit: ''
      },
      steps: [
        `Dobijena kupa ima visinu [[H = ${H} cm]] i poluprečnik osnove [[r = ${r} cm]].`,
        `Zapremina kupe je [[V = (${r}² · ${H} · π) / 3 = ${fmtInt(V)}π cm³]].`
      ],
      visual: {
        type: 'meas-revolution',
        mode: 'tri-rotate',
        axisLabel: `H = ${H} cm`,
        radiusLabel: `r = ${r} cm`,
        slantLabel: `s = ${cs.s} cm`,
        answerText: `V = ${fmtInt(V)}π cm³`
      },
      meta: { ...cs, aroundLong, r, H, askVolume, ansCoeff: V }
    };
  }

  // askSurface: P = rπ(r + s)
  const P = r * (r + cs.s);
  const swappedP = H * (H + cs.s);
  const onlyM = r * cs.s;

  const candidates = [
    {
      label: `[[${fmtInt(swappedP)}π cm²]]`,
      valueKey: `swap:${swappedP}`,
      mistakeNote: `Zamenio si katete! Poluprečnik osnove je [[r = ${r} cm]], a visina je [[H = ${H} cm]]!`
    },
    {
      label: `[[${fmtInt(onlyM)}π cm²]]`,
      valueKey: `M:${onlyM}`,
      mistakeNote: `[[${fmtInt(onlyM)}π cm²]] je samo omotač kupe — dodaj i kružnu osnovu [[B = r²π = ${r * r}π cm²]]!`
    },
    {
      label: `[[${fmtInt(r * (r + H))}π cm²]]`,
      valueKey: `useH:${r * (r + H)}`,
      mistakeNote: `Za omotač kupe koristi se hipotenuza (izvodnica [[s = ${cs.s} cm]]), a ne visina [[H = ${H} cm]]!`
    },
    {
      label: `[[${fmtInt(P)} cm²]]`,
      valueKey: `nopi:${P}`,
      mistakeNote: `Ne zaboravi faktor [[π]]: [[P = ${fmtInt(P)}π cm²]]!`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${fmtInt(P)}π cm²]]`, valueKey: `P:${P}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_4, 'MER-N4-2'),
    topicId: TOPIC_4,
    archetype: 'MER-N4-2',
    kind: 'mc4',
    prompt: `Pravougli trougao sa katetama [[${cs.a} cm]] i [[${cs.b} cm]] obrće se oko ${aroundLong ? 'DUŽE' : 'KRAĆE'} katete ([[${H} cm]]). Kolika je POVRŠINA dobijene kupe?`,
    hint: `Hipotenuza trougla postaje izvodnica kupe [[s = √(${cs.a}² + ${cs.b}²)]], a poluprečnik je druga kateta [[r = ${r} cm]]. Formula je [[P = rπ(r + s)]].`,
    options,
    correctOptionId,
    answer: {
      numericValue: null,
      display: `[[${fmtInt(P)}π cm²]]`,
      unit: ''
    },
    steps: [
      `Izvodnica kupe je hipotenuza trougla: [[s = √(${cs.a}² + ${cs.b}²) = ${cs.s} cm]].`,
      `Poluprečnik osnove je [[r = ${r} cm]], pa je površina [[P = rπ(r + s) = ${r}π · (${r} + ${cs.s}) = ${fmtInt(P)}π cm²]].`
    ],
    visual: {
      type: 'meas-revolution',
      mode: 'tri-rotate',
      axisLabel: `H = ${H} cm`,
      radiusLabel: `r = ${r} cm`,
      slantLabel: 's = ?',
      answerText: `P = ${fmtInt(P)}π cm²`
    },
    meta: { ...cs, aroundLong, r, H, askVolume, ansCoeff: P }
  };
}

/**
 * MER-N4-3 (num, unit: '', visual: meas-revolution rect-rotate):
 * Odnos zapremina dva valjka nastala obrtanjem istog pravougaonika oko kraće vs. duže stranice (V₁ : V₂ = a : b).
 */
function genMERN4_3() {
  const CASES = [
    { a: 6, b: 3, ratio: 2 },
    { a: 8, b: 4, ratio: 2 },
    { a: 12, b: 6, ratio: 2 },
    { a: 9, b: 3, ratio: 3 },
    { a: 12, b: 4, ratio: 3 },
    { a: 15, b: 5, ratio: 3 },
    { a: 8, b: 2, ratio: 4 },
    { a: 12, b: 3, ratio: 4 },
    { a: 10, b: 2, ratio: 5 }
  ];
  const cs = pick(CASES);
  const vShortAxis = cs.a * cs.a * cs.b;
  const vLongAxis = cs.b * cs.b * cs.a;

  return {
    id: nextTaskId(TOPIC_4, 'MER-N4-3'),
    topicId: TOPIC_4,
    archetype: 'MER-N4-3',
    kind: 'num',
    prompt: `Pravougaonik stranica [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]] jednom se obrće oko KRAĆE stranice (nastaje valjak zapremine [[V₁]]), a drugi put oko DUŽE stranice (nastaje valjak zapremine [[V₂]]). Koliko je puta zapremina [[V₁]] VEĆA od zapremine [[V₂]]?`,
    hint: `Izračunaj obe zapremine i podeli ih: [[V₁ / V₂ = (a² · b · π) / (b² · a · π) = a / b]]!`,
    answer: {
      numericValue: cs.ratio,
      display: `${cs.ratio}`,
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Pri obrtanju oko kraće stranice ([[H = ${cs.b}]], [[r = ${cs.a}]]): [[V₁ = ${cs.a}² · ${cs.b}π = ${fmtInt(vShortAxis)}π cm³]].`,
      `Pri obrtanju oko duže stranice ([[H = ${cs.a}]], [[r = ${cs.b}]]): [[V₂ = ${cs.b}² · ${cs.a}π = ${fmtInt(vLongAxis)}π cm³]].`,
      `Odnos zapremina je [[V₁ / V₂ = ${fmtInt(vShortAxis)} / ${fmtInt(vLongAxis)} = ${cs.a} / ${cs.b} = ${cs.ratio}]].`
    ],
    visual: {
      type: 'meas-revolution',
      mode: 'rect-rotate',
      topNote: '[[V₁]] (oko kraće) : [[V₂]] (oko duže)',
      axisLabel: `b = ${cs.b} cm`,
      radiusLabel: `a = ${cs.a} cm`,
      answerText: `V₁ / V₂ = ${cs.ratio}`
    },
    meta: { ...cs, vShortAxis, vLongAxis }
  };
}

/**
 * MER-N4-4 (num, unit: '', visual: meas-revolution tri-rotate isosceles):
 * Obrtanje jednakokrakog trougla osnovice 2r i kraka s oko ose simetrije -> kupa, nađi koeficijent k u V = kπ.
 */
function genMERN4_4() {
  const CASES = [
    { r: 3, H: 4, s: 5 },   // osnovica=6, V = 12π
    { r: 6, H: 8, s: 10 },  // osnovica=12, V = 96π
    { r: 5, H: 12, s: 13 }, // osnovica=10, V = 100π
    { r: 8, H: 15, s: 17 }, // osnovica=16, V = 320π
    { r: 9, H: 12, s: 15 }  // osnovica=18, V = 324π
  ];
  const cs = pick(CASES);
  const baseA = 2 * cs.r;
  const coeffV = (cs.r * cs.r * cs.H) / 3;

  return {
    id: nextTaskId(TOPIC_4, 'MER-N4-4'),
    topicId: TOPIC_4,
    archetype: 'MER-N4-4',
    kind: 'num',
    prompt: `Jednakokraki trougao osnovice [[a = ${baseA} cm]] i kraka [[b = ${cs.s} cm]] obrće se oko svoje ose simetrije (visine spuštene na osnovicu). Zapremina nastale kupe zapisana je u obliku [[V = kπ cm³]]. Izračunaj broj [[k]].`,
    hint: `Pažljivo! Poluprečnik osnove kupe je POLOVINA osnovice trougla ([[r = a / 2 = ${cs.r} cm]]), visina je [[H = √(b² − r²)]], a [[k = (r² · H) / 3]].`,
    answer: {
      numericValue: coeffV,
      display: fmtInt(coeffV),
      unit: ''
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Poluprečnik osnove kupe je [[r = ${baseA} : 2 = ${cs.r} cm]], a izvodnica je krak [[s = ${cs.s} cm]].`,
      `Visina kupe je [[H = √(${cs.s}² − ${cs.r}²) = √${cs.H * cs.H} = ${cs.H} cm]].`,
      `Zapremina je [[V = (${cs.r}² · ${cs.H} · π) / 3 = ${fmtInt(coeffV)}π cm³]], pa je [[k = ${fmtInt(coeffV)}]].`
    ],
    visual: {
      type: 'meas-revolution',
      mode: 'tri-rotate',
      isosceles: true,
      axisLabel: 'H = ?',
      radiusLabel: `a = ${baseA} cm`,
      slantLabel: `b = ${cs.s} cm`,
      answerText: `k = ${fmtInt(coeffV)}`
    },
    meta: { baseA, ...cs, coeffV }
  };
}

/* ============================================================================
 * TEMA 5: Određivanje nepoznatih dimenzija tela na osnovu date površine,
 *         zapremine ili mreže
 * ============================================================================ */

const TOPIC_5 = 'merenje:advanced:5';

/**
 * MER-N5-1 (num, unit: 'cm'): Nepoznata ivica kocke iz površine P = 6a²
 * ili nepoznata visina kvadra c iz date površine P i ivica osnove a, b.
 */
function genMERN5_1() {
  const variant = pick(['cubeEdgeFromP', 'cuboidHeightFromP']);

  if (variant === 'cubeEdgeFromP') {
    const a = pick([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const P = 6 * a * a;

    return {
      id: nextTaskId(TOPIC_5, 'MER-N5-1'),
      topicId: TOPIC_5,
      archetype: 'MER-N5-1',
      kind: 'num',
      prompt: `Površina kocke iznosi [[P = ${fmtInt(P)} cm²]]. Izračunaj dužinu ivice [[a]] te kocke (u [[cm]]).`,
      hint: 'Kocka ima [[6]] podudarnih kvadratnih strana: iz [[6a² = P]] prvo podeli sa [[6]] da dobiješ [[a²]], pa korenuješ.',
      answer: {
        numericValue: a,
        display: `${a}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Iz formule [[P = 6a²]] dobijamo [[a² = ${fmtInt(P)} : 6 = ${a * a} cm²]].`,
        `Ivica kocke je [[a = √${a * a} = ${a} cm]].`
      ],
      visual: null,
      meta: { variant, a, P }
    };
  }

  // variant === 'cuboidHeightFromP': P = 2(ab + ac + bc) -> c = (P - 2ab) / (2(a+b))
  const CASES = [
    { a: 6, b: 4, c: 5 },
    { a: 8, b: 5, c: 4 },
    { a: 7, b: 3, c: 6 },
    { a: 10, b: 4, c: 5 },
    { a: 9, b: 6, c: 4 },
    { a: 8, b: 4, c: 7 }
  ];
  const cs = pick(CASES);
  const P = 2 * (cs.a * cs.b + cs.a * cs.c + cs.b * cs.c);
  const twoBase = 2 * cs.a * cs.b;
  const perimBase = 2 * (cs.a + cs.b);

  return {
    id: nextTaskId(TOPIC_5, 'MER-N5-1'),
    topicId: TOPIC_5,
    archetype: 'MER-N5-1',
    kind: 'num',
    prompt: `Ivice osnove kvadra su [[a = ${cs.a} cm]] i [[b = ${cs.b} cm]], a njegova ukupna površina iznosi [[P = ${fmtInt(P)} cm²]]. Izračunaj visinu [[c]] tog kvadra (u [[cm]]).`,
    hint: 'Od ukupne površine [[P]] oduzmi dve osnove [[2ab]] da dobiješ omotač [[M = 2(a + b) · c]], pa podeli sa obimom osnove [[2(a + b)]].',
    answer: {
      numericValue: cs.c,
      display: `${cs.c}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Površina dve osnove je [[2ab = 2 · ${cs.a} · ${cs.b} = ${twoBase} cm²]], pa je omotač [[M = ${fmtInt(P)} − ${twoBase} = ${P - twoBase} cm²]].`,
      `Obim osnove je [[O = 2(${cs.a} + ${cs.b}) = ${perimBase} cm]], pa je visina [[c = ${P - twoBase} : ${perimBase} = ${cs.c} cm]].`
    ],
    visual: null,
    meta: { variant, ...cs, P, twoBase, perimBase }
  };
}

/**
 * MER-N5-2 (num, unit: 'cm'): Nepoznata dimenzija valjka ili kupe iz date V ili M.
 */
function genMERN5_2() {
  const variant = pick(['cylHeightFromV', 'cylRadiusFromM', 'coneHeightFromV']);

  if (variant === 'cylHeightFromV') {
    const r = pick([3, 4, 5, 6, 7]);
    const H = pick([4, 5, 6, 8, 9, 10]);
    const coeffV = r * r * H;

    return {
      id: nextTaskId(TOPIC_5, 'MER-N5-2'),
      topicId: TOPIC_5,
      archetype: 'MER-N5-2',
      kind: 'num',
      prompt: `Zapremina pravog valjka iznosi [[V = ${fmtInt(coeffV)}π cm³]], a poluprečnik njegove osnove je [[r = ${r} cm]]. Izračunaj visinu [[H]] tog valjka (u [[cm]]).`,
      hint: 'Iz formule [[V = r²πH]] skrati [[π]] sa obe strane, pa podeli sa [[r²]].',
      answer: {
        numericValue: H,
        display: `${H}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Uvrstimo [[r = ${r}]] u [[V = r²πH]]: [[${fmtInt(coeffV)}π = ${r * r}π · H]].`,
        `Podelimo obe strane sa [[${r * r}π]]: [[H = ${fmtInt(coeffV)} : ${r * r} = ${H} cm]].`
      ],
      visual: null,
      meta: { variant, r, H, coeffV }
    };
  }

  if (variant === 'cylRadiusFromM') {
    const r = pick([3, 4, 5, 6, 7, 8]);
    const H = pick([5, 6, 7, 8, 9, 10]);
    const coeffM = 2 * r * H;

    return {
      id: nextTaskId(TOPIC_5, 'MER-N5-2'),
      topicId: TOPIC_5,
      archetype: 'MER-N5-2',
      kind: 'num',
      prompt: `Površina omotača pravog valjka je [[M = ${fmtInt(coeffM)}π cm²]], a njegova visina iznosi [[H = ${H} cm]]. Izračunaj poluprečnik osnove [[r]] (u [[cm]]).`,
      hint: 'Iz formule za omotač [[M = 2rπH]] dobijamo [[r = M / (2πH)]]. Ne zaboravi dvojku u imeniocu!',
      answer: {
        numericValue: r,
        display: `${r}`,
        unit: 'cm'
      },
      inputPlaceholder: 'Upiši broj...',
      steps: [
        `Uvrstimo [[H = ${H}]] u [[M = 2rπH]]: [[${fmtInt(coeffM)}π = ${2 * H}π · r]].`,
        `Poluprečnik osnove iznosi [[r = ${fmtInt(coeffM)} : ${2 * H} = ${r} cm]].`
      ],
      visual: null,
      meta: { variant, r, H, coeffM }
    };
  }

  // variant === 'coneHeightFromV': V = (r²πH)/3 -> H = 3·(V/π) / r²
  const CASES = [
    { r: 3, H: 5 },
    { r: 3, H: 8 },
    { r: 6, H: 7 },
    { r: 6, H: 10 },
    { r: 4, H: 9 },
    { r: 5, H: 12 },
    { r: 2, H: 15 }
  ];
  const cs = pick(CASES);
  const coeffV = (cs.r * cs.r * cs.H) / 3;

  return {
    id: nextTaskId(TOPIC_5, 'MER-N5-2'),
    topicId: TOPIC_5,
    archetype: 'MER-N5-2',
    kind: 'num',
    prompt: `Zapremina prave kupe je [[V = ${fmtInt(coeffV)}π cm³]], a poluprečnik njene osnove iznosi [[r = ${cs.r} cm]]. Izračunaj visinu [[H]] te kupe (u [[cm]]).`,
    hint: 'Iz [[V = (r²πH) / 3]] prvo pomnoži zapreminu sa [[3]], pa podeli sa [[r²π]]!',
    answer: {
      numericValue: cs.H,
      display: `${cs.H}`,
      unit: 'cm'
    },
    inputPlaceholder: 'Upiši broj...',
    steps: [
      `Iz [[(r²πH) / 3 = ${fmtInt(coeffV)}π]] množenjem sa [[3]] dobijamo [[${cs.r * cs.r} · H = ${fmtInt(3 * coeffV)}]].`,
      `Visina kupe je [[H = ${fmtInt(3 * coeffV)} : ${cs.r * cs.r} = ${cs.H} cm]].`
    ],
    visual: null,
    meta: { variant, ...cs, coeffV }
  };
}

/**
 * MER-N5-3 (mc4): Određivanje dimenzija/zapremine iz ravanske mreže tela
 * (razvijeni omotač valjka -> V, ili polukružni omotač kupe -> poluprečnik osnove r = s/2).
 */
function genMERN5_3() {
  const variant = pick(['cylinderFromNet', 'coneFromSemicircle']);

  if (variant === 'cylinderFromNet') {
    const r = pick([3, 4, 5, 6]);
    const H = pick([5, 7, 8, 10]);
    const widthPi = 2 * r;
    const coeffV = r * r * H;
    const wrongUseDiam = widthPi * widthPi * H;
    const wrongArea = widthPi * H;

    const candidates = [
      {
        label: `[[${fmtInt(wrongUseDiam)}π cm³]]`,
        valueKey: `diam:${wrongUseDiam}`,
        mistakeNote: `[[${widthPi}π cm]] je OBIM osnove ([[2rπ]]), pa je poluprečnik [[r = ${r} cm]], a ne [[${widthPi} cm]]!`
      },
      {
        label: `[[${fmtInt(wrongArea)}π cm³]]`,
        valueKey: `area:${wrongArea}`,
        mistakeNote: `[[${fmtInt(wrongArea)}π]] je površina OMOTAČA — zapremina je [[V = r²πH = ${r}² · ${H}π = ${fmtInt(coeffV)}π cm³]]!`
      },
      {
        label: `[[${fmtInt(coeffV)} cm³]]`,
        valueKey: `nopi:${coeffV}`,
        mistakeNote: `Ne zaboravi faktor [[π]] u zapremini valjka: [[${fmtInt(coeffV)}π cm³]]!`
      },
      {
        label: `[[${fmtInt(2 * coeffV)}π cm³]]`,
        valueKey: `two:${2 * coeffV}`,
        mistakeNote: `Iz [[2rπ = ${widthPi}π]] sledi [[r = ${r} cm]], pa je [[V = ${r}² · ${H}π = ${fmtInt(coeffV)}π cm³]].`
      }
    ];

    const { options, correctOptionId } = buildMc4Options(
      { label: `[[${fmtInt(coeffV)}π cm³]]`, valueKey: `V:${coeffV}` },
      candidates
    );

    return {
      id: nextTaskId(TOPIC_5, 'MER-N5-3'),
      topicId: TOPIC_5,
      archetype: 'MER-N5-3',
      kind: 'mc4',
      prompt: `Omotač pravog valjka razvijen u ravan jeste pravougaonik čija je jedna stranica [[${widthPi}π cm]], a druga jednaka visini valjka [[H = ${H} cm]]. Kolika je ZAPREMINA tog valjka?`,
      hint: `Prvo iz obima osnove [[2rπ = ${widthPi}π]] odredi poluprečnik [[r]], a zatim izračunaj [[V = r²πH]].`,
      options,
      correctOptionId,
      answer: {
        numericValue: null,
        display: `[[${fmtInt(coeffV)}π cm³]]`,
        unit: ''
      },
      steps: [
        `Iz [[2rπ = ${widthPi}π cm]] dobijamo poluprečnik osnove [[r = ${r} cm]].`,
        `Zapremina valjka je [[V = r²πH = ${r}² · ${H} · π = ${fmtInt(coeffV)}π cm³]].`
      ],
      visual: null,
      meta: { variant, r, H, widthPi, coeffV }
    };
  }

  // variant === 'coneFromSemicircle': omotač kupe je polukrug poluprečnika s -> obim osnove 2rπ = sπ => r = s/2
  const s = pick([6, 8, 10, 12, 14, 16, 18, 20]);
  const r = s / 2;

  const candidates = [
    {
      label: `[[${s} cm]]`,
      valueKey: `s:${s}`,
      mistakeNote: `[[${s} cm]] je IZVODNICA kupe (poluprečnik polukruga mreže), dok je luk polukruga [[sπ]] jednak obimu osnove [[2rπ]], pa je [[r = ${r} cm]]!`
    },
    {
      label: `[[${s / 4 === Math.floor(s / 4) ? s / 4 : r + 2} cm]]`,
      valueKey: `q:${s / 4 === Math.floor(s / 4) ? s / 4 : r + 2}`,
      mistakeNote: `Luk polukruga ima dužinu [[sπ]] (polovina punog kruga [[2sπ]]), pa iz [[2rπ = ${s}π]] sledi [[r = ${r} cm]]!`
    },
    {
      label: `[[${2 * s} cm]]`,
      valueKey: `2s:${2 * s}`,
      mistakeNote: `Poluprečnik osnove kupe je uvek MANJI od izvodnice [[s = ${s} cm]]: [[r = s / 2 = ${r} cm]]!`
    },
    {
      label: `[[${r + 1} cm]]`,
      valueKey: `off:${r + 1}`,
      mistakeNote: `Iz jednakosti luka polukruga i obima osnove [[${s}π = 2rπ]] sledi [[r = ${r} cm]].`
    }
  ];

  const { options, correctOptionId } = buildMc4Options(
    { label: `[[${r} cm]]`, valueKey: `r:${r}` },
    candidates
  );

  return {
    id: nextTaskId(TOPIC_5, 'MER-N5-3'),
    topicId: TOPIC_5,
    archetype: 'MER-N5-3',
    kind: 'mc4',
    prompt: `Omotač prave kupe razvijen u ravan jeste POLUKRUG poluprečnika [[${s} cm]]. Koliki je poluprečnik osnove [[r]] te kupe?`,
    hint: `Poluprečnik polukruga je izvodnica kupe [[s = ${s} cm]], a dužina luka tog polukruga ([[sπ]]) jednaka je obimu kružne osnove kupe ([[2rπ]])!`,
    options,
    correctOptionId,
    answer: {
      numericValue: r,
      display: `[[${r} cm]]`,
      unit: ''
    },
    steps: [
      `Dužina luka polukruga poluprečnika [[${s} cm]] iznosi [[l = (2 · ${s}π) / 2 = ${s}π cm]].`,
      `Taj luk čini obim osnove kupe: [[2rπ = ${s}π]] ⇒ [[r = ${s} : 2 = ${r} cm]].`
    ],
    visual: null,
    meta: { variant, s, r }
  };
}

/* ============================================================================
 * IZVOZ I REGISTRACIJA SVIH 18 ARHETIPOVA (MA.3.4)
 * ============================================================================ */

export const MERENJE_ADVANCED_GENERATORS = {
  [TOPIC_1]: [
    { id: 'MER-N1-1', archetype: 'MER-N1-1', kind: 'num', generate: genMERN1_1 },
    { id: 'MER-N1-2', archetype: 'MER-N1-2', kind: 'num', generate: genMERN1_2 },
    { id: 'MER-N1-3', archetype: 'MER-N1-3', kind: 'mc4', generate: genMERN1_3 },
    { id: 'MER-N1-4', archetype: 'MER-N1-4', kind: 'mc4', generate: genMERN1_4 }
  ],
  [TOPIC_2]: [
    { id: 'MER-N2-1', archetype: 'MER-N2-1', kind: 'mc4', generate: genMERN2_1 },
    { id: 'MER-N2-2', archetype: 'MER-N2-2', kind: 'mc4', generate: genMERN2_2 },
    { id: 'MER-N2-3', archetype: 'MER-N2-3', kind: 'num', generate: genMERN2_3 }
  ],
  [TOPIC_3]: [
    { id: 'MER-N3-1', archetype: 'MER-N3-1', kind: 'num', generate: genMERN3_1 },
    { id: 'MER-N3-2', archetype: 'MER-N3-2', kind: 'num', generate: genMERN3_2 },
    { id: 'MER-N3-3', archetype: 'MER-N3-3', kind: 'num', generate: genMERN3_3 },
    { id: 'MER-N3-4', archetype: 'MER-N3-4', kind: 'mc4', generate: genMERN3_4 }
  ],
  [TOPIC_4]: [
    { id: 'MER-N4-1', archetype: 'MER-N4-1', kind: 'mc4', generate: genMERN4_1 },
    { id: 'MER-N4-2', archetype: 'MER-N4-2', kind: 'mc4', generate: genMERN4_2 },
    { id: 'MER-N4-3', archetype: 'MER-N4-3', kind: 'num', generate: genMERN4_3 },
    { id: 'MER-N4-4', archetype: 'MER-N4-4', kind: 'num', generate: genMERN4_4 }
  ],
  [TOPIC_5]: [
    { id: 'MER-N5-1', archetype: 'MER-N5-1', kind: 'num', generate: genMERN5_1 },
    { id: 'MER-N5-2', archetype: 'MER-N5-2', kind: 'num', generate: genMERN5_2 },
    { id: 'MER-N5-3', archetype: 'MER-N5-3', kind: 'mc4', generate: genMERN5_3 }
  ]
};

export const ALL_MERENJE_ADVANCED_GENERATORS = Object.values(MERENJE_ADVANCED_GENERATORS).flat();

let registered = false;

export function registerMerenjeAdvancedTasks() {
  if (registered) return;
  for (const [topicId, generators] of Object.entries(MERENJE_ADVANCED_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
  registered = true;
}
