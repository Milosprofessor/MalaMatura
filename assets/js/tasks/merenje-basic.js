/**
 * Faza 2 — Matematički generatori za oblast:
 * Merenje — Osnovni nivo (MA.1.4)
 *
 * Pokriva svih 5 tema (merenje:basic:1 .. 5) i svih 18 pedagoških arhetipova
 * (12 mc4 + 6 num, od čega 8 sa strukturiranim SVG visual objektima za measurement-svg.js).
 * Čist ES modul bez spoljnih zavisnosti i bez dinamičkog izvršavanja koda.
 * Celobrojna aritmetika (bez formatiranja pokretnog zareza i IEEE-754 grešaka).
 * Srpska notacija: decimalni zarez (,), razmak za hiljade (≥ 1 000), pravi minus (−),
 * tačka za množenje (·), dvotačka za deljenje (:), bez razmaka ispred ° i ' (35° 40'),
 * i [[...]] zaštita za SI jedinice i matematičke oznake pri preslovljavanju na ćirilicu.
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
 * Formatira ceo broj u srpskoj notaciji: pravi minus (−), razmak za hiljade (|n| >= 1 000), nikad −0.
 */
function fmtInt(n) {
  const clean = Object.is(n, -0) || n === 0 ? 0 : Math.trunc(n);
  const neg = clean < 0;
  const digits = String(Math.abs(clean));
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return neg ? `−${grouped}` : grouped;
}

function fmtThousands(n) {
  return fmtInt(n);
}

/**
 * Celobrojno formatira broj zadat u desetinama (tenths / 10) bez suvišnih nula (npr. 12 -> "1,2", 20 -> "2").
 */
function fmtDec1(tenths) {
  const clean = Math.trunc(tenths);
  const neg = clean < 0;
  const absVal = Math.abs(clean);
  const intPart = Math.floor(absVal / 10);
  const fracPart = absVal % 10;
  const body = fracPart === 0 ? fmtInt(intPart) : `${fmtInt(intPart)},${fracPart}`;
  return neg && absVal !== 0 ? `−${body}` : body;
}

/**
 * Celobrojno formatira broj zadat u stotinama (hundredths / 100) bez suvišnih nula (npr. 250 -> "2,5", 205 -> "2,05").
 */
function fmtDec2(hundredths) {
  const clean = Math.trunc(hundredths);
  const neg = clean < 0;
  const absVal = Math.abs(clean);
  const intPart = Math.floor(absVal / 100);
  const frac = absVal % 100;
  let body;
  if (frac === 0) {
    body = fmtInt(intPart);
  } else if (frac % 10 === 0) {
    body = `${fmtInt(intPart)},${Math.floor(frac / 10)}`;
  } else {
    body = `${fmtInt(intPart)},${String(frac).padStart(2, '0')}`;
  }
  return neg && absVal !== 0 ? `−${body}` : body;
}

/**
 * Formatira ugao u doslednoj srpskoj notaciji: bez razmaka ispred ° i ',
 * sa jednim razmakom između stepena i minuta, i bez 0' repa (npr. "35° 40'" ili "45°").
 */
function fmtAngle(deg, min = 0) {
  const d = Math.trunc(deg);
  const m = Math.trunc(min);
  if (m === 0) {
    return `${fmtInt(d)}°`;
  }
  return `${fmtInt(d)}° ${m}'`;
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
 * TEMA 1 (merenje:basic:1)
 * Pretvaranje osnovnih mernih jedinica za dužinu, masu, vreme i novac
 * ============================================================================ */

const TOPIC_1 = 'merenje:basic:1';

const LENGTH_B1_1_M = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const LENGTH_B1_1_CM = [4, 5, 6, 8, 9];
const LENGTH_B1_1_KM_TENTHS = [12, 15, 24, 25, 32, 35, 45, 55];

// MER-B1-1 (mc4): Pretvaranje dužine (a m b cm -> cm, ili X km -> m)
function genMerB1_1() {
  const variant = pick(['m_cm_to_cm', 'km_to_m']);

  if (variant === 'm_cm_to_cm') {
    const a = pick(LENGTH_B1_1_M);
    const b = pick(LENGTH_B1_1_CM);
    const ans = 100 * a + b;
    const d1 = 10 * a + b;
    const d2 = 100 * a + 10 * b;
    const d3 = 1000 * a + b;

    const correctLabel = `[[${fmtInt(ans)} cm]]`;
    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: ans },
      [
        {
          label: `[[${fmtInt(d1)} cm]]`,
          valueKey: d1,
          mistakeNote: `Jedan metar ima [[100 cm]], a ne [[10 cm]], pa je [[${a} m = ${fmtInt(100 * a)} cm]].`
        },
        {
          label: `[[${fmtInt(d2)} cm]]`,
          valueKey: d2,
          mistakeNote: `[[${b} cm]] je sabrano kao [[${b * 10} cm]] (zamenjeni su decimetri i centimetri).`
        },
        {
          label: `[[${fmtInt(d3)} cm]]`,
          valueKey: d3,
          mistakeNote: `Metar ima [[100 cm]], a ne [[1 000 cm]].`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_1, 'MER-B1-1'),
      topicId: TOPIC_1,
      archetype: 'MER-B1-1',
      kind: 'mc4',
      prompt: `Izrazi dužinu [[${a} m ${b} cm]] u centimetrima.`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: ans,
        unit: 'cm'
      },
      inputPlaceholder: '',
      hint: 'Seti se da je [[1 m = 100 cm]], pa prvo pretvori metre u centimetre, a zatim dodaj preostale centimetre.',
      steps: [
        `Pošto je [[1 m = 100 cm]], važi [[${a} m = ${a} · 100 cm = ${fmtInt(100 * a)} cm]].`,
        `Dodamo preostalih [[${b} cm]]: [[${fmtInt(100 * a)} cm + ${b} cm = ${fmtInt(ans)} cm]].`,
        `Tačan odgovor je ${correctLabel}.`
      ]
    };
  }

  const k = pick(LENGTH_B1_1_KM_TENTHS);
  const kmText = fmtDec1(k);
  const ans = k * 100;
  const wholeKm = Math.floor(k / 10);
  const decKm = k % 10;
  const d1 = k * 10;
  const d2 = k * 1000;
  const d3 = wholeKm * 1000 + decKm * 10;

  const correctLabel = `[[${fmtInt(ans)} m]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    [
      {
        label: `[[${fmtInt(d1)} m]]`,
        valueKey: d1,
        mistakeNote: `Kilometar ima [[1 000 m]], pa se decimalni zarez pomera za tri mesta udesno, ne za dva.`
      },
      {
        label: `[[${fmtInt(d2)} m]]`,
        valueKey: d2,
        mistakeNote: `Dodata je jedna nula viška: [[${kmText} km = ${kmText} · 1 000 m = ${fmtInt(ans)} m]].`
      },
      {
        label: `[[${fmtInt(d3)} m]]`,
        valueKey: d3,
        mistakeNote: `Decimalni deo [[0,${decKm} km]] iznosi [[${decKm * 100} m]], a ne [[${decKm * 10} m]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_1, 'MER-B1-1'),
    topicId: TOPIC_1,
    archetype: 'MER-B1-1',
    kind: 'mc4',
    prompt: `Izrazi rastojanje od [[${kmText} km]] u metrima.`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: 'm'
    },
    inputPlaceholder: '',
    hint: 'Jedan kilometar ima [[1 000 m]], pa broj kilometara pomnoži sa [[1 000]].',
    steps: [
      'Pošto je [[1 km = 1 000 m]], datu vrednost množimo sa [[1 000]].',
      `Pomeranjem decimalnog zareza za tri mesta udesno dobijamo: [[${kmText} · 1 000 = ${fmtInt(ans)}]].`,
      `Dakle, [[${kmText} km = ${fmtInt(ans)} m]].`
    ]
  };
}

const MASS_B1_2_MAJOR = [1, 2, 3, 4];
const MASS_B1_2_MINOR = [50, 75, 120, 150, 200, 250, 300, 350, 400, 450, 500, 600, 650, 750];

// MER-B1-2 (num, unit: 'g' ili 'kg'): Pretvaranje mase (a kg b g -> g, ili a t b kg -> kg)
function genMerB1_2() {
  const variant = pick(['kg_g_to_g', 't_kg_to_kg']);
  const a = pick(MASS_B1_2_MAJOR);
  const b = pick(MASS_B1_2_MINOR);
  const ans = a * 1000 + b;

  if (variant === 'kg_g_to_g') {
    return {
      id: nextTaskId(TOPIC_1, 'MER-B1-2'),
      topicId: TOPIC_1,
      archetype: 'MER-B1-2',
      kind: 'num',
      prompt: `Izrazi masu od [[${a} kg ${b} g]] u gramima.`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${fmtInt(ans)} g]]`,
        numericValue: ans,
        unit: 'g'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Jedan kilogram ima [[1 000 g]]. Pretvori kilograme u grame, pa dodaj preostale grame.',
      steps: [
        `Pošto je [[1 kg = 1 000 g]], važi [[${a} kg = ${a} · 1 000 g = ${fmtInt(a * 1000)} g]].`,
        `Dodamo preostalih [[${b} g]]: [[${fmtInt(a * 1000)} g + ${b} g = ${fmtInt(ans)} g]].`
      ]
    };
  }

  return {
    id: nextTaskId(TOPIC_1, 'MER-B1-2'),
    topicId: TOPIC_1,
    archetype: 'MER-B1-2',
    kind: 'num',
    prompt: `Izrazi masu od [[${a} t ${b} kg]] u kilogramima.`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(ans)} kg]]`,
      numericValue: ans,
      unit: 'kg'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Jedna tona ima [[1 000 kg]]. Pretvori tone u kilograme, pa dodaj preostale kilograme.',
    steps: [
      `Pošto je [[1 t = 1 000 kg]], važi [[${a} t = ${a} · 1 000 kg = ${fmtInt(a * 1000)} kg]].`,
      `Dodamo preostalih [[${b} kg]]: [[${fmtInt(a * 1000)} kg + ${b} kg = ${fmtInt(ans)} kg]].`
    ]
  };
}

const TIME_B1_3_H = [1, 2, 3, 4, 5];
const TIME_B1_3_MIN = [10, 15, 20, 25, 30, 35, 40, 45, 50];

// MER-B1-3 (mc4): Pretvaranje vremena (h h m min -> min)
function genMerB1_3() {
  const h = pick(TIME_B1_3_H);
  const m = pick(TIME_B1_3_MIN);
  const ans = 60 * h + m;
  const d1 = 100 * h + m;
  const d2 = 60 * (h + 1) + m;
  const d3 = 60 * h - m;

  const correctLabel = `[[${fmtInt(ans)} min]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    [
      {
        label: `[[${fmtInt(d1)} min]]`,
        valueKey: d1,
        mistakeNote: `Jedan sat ima [[60 min]], a ne [[100 min]].`
      },
      {
        label: `[[${fmtInt(d2)} min]]`,
        valueKey: d2,
        mistakeNote: `Dodat je jedan sat viška: [[${h} h = ${fmtInt(60 * h)} min]], a ne [[${fmtInt(60 * (h + 1))} min]].`
      },
      {
        label: `[[${fmtInt(d3)} min]]`,
        valueKey: d3,
        mistakeNote: `Minuti se dodaju na sate, a ne oduzimaju: [[${fmtInt(60 * h)} + ${m} = ${fmtInt(ans)}]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_1, 'MER-B1-3'),
    topicId: TOPIC_1,
    archetype: 'MER-B1-3',
    kind: 'mc4',
    prompt: `Koliko minuta iznosi vreme [[${h} h ${m} min]]?`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: 'min'
    },
    inputPlaceholder: '',
    hint: 'Jedan sat ima [[60 min]]. Pomnoži broj sati sa [[60]], pa dodaj preostale minute.',
    steps: [
      `Pošto je [[1 h = 60 min]], računamo: [[${h} h = ${h} · 60 min = ${fmtInt(60 * h)} min]].`,
      `Dodamo još [[${m} min]]: [[${fmtInt(60 * h)} min + ${m} min = ${fmtInt(ans)} min]].`,
      `Tačan odgovor je ${correctLabel}.`
    ]
  };
}

const MONEY_B1_4_COUNTS = [5, 6, 7, 8];
const MONEY_B1_4_PRICES = [60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 135, 140, 145, 150];

// MER-B1-4 (num, unit: 'dinara'): Kupovina k svezaka po c dinara i kusur od 1 000 dinara
function genMerB1_4() {
  const k = pick(MONEY_B1_4_COUNTS);
  const allowedPrices = MONEY_B1_4_PRICES.filter((c) => k * c <= 900);
  const c = pick(allowedPrices);
  const paid = 1000;
  const bill = k * c;
  const ans = paid - bill;

  return {
    id: nextTaskId(TOPIC_1, 'MER-B1-4'),
    topicId: TOPIC_1,
    archetype: 'MER-B1-4',
    kind: 'num',
    prompt: `Učenik je kupio [[${k}]] istih svezaka po ceni od [[${c}]] dinara za jednu svesku. Platio je novčanicom od [[1 000]] dinara. Koliki kusur treba da dobije?`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(ans)}]] dinara`,
      numericValue: ans,
      unit: 'dinara'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Prvo izračunaj ukupan račun za sve sveske, a zatim ga oduzmi od [[1 000]] dinara.',
    steps: [
      `Ukupna cena za [[${k}]] svezaka iznosi: [[${k} · ${c} = ${fmtInt(bill)}]] dinara.`,
      `Kusur dobijamo oduzimanjem računa od datog novca: [[1 000 − ${fmtInt(bill)} = ${fmtInt(ans)}]] dinara.`
    ]
  };
}

/* ============================================================================
 * TEMA 2 (merenje:basic:2)
 * Merenje uglova i računanje sa stepenima, minutima i sekundama
 * ============================================================================ */

const TOPIC_2 = 'merenje:basic:2';

const PROTRACTOR_ANGLES_B2_1 = [
  25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75,
  105, 110, 115, 120, 125, 130, 135, 140, 145, 150, 155
];

// MER-B2-1 (mc4, visual: meas-protractor): Čitanje mere ugla na uglomeru
function genMerB2_1() {
  const angleDeg = pick(PROTRACTOR_ANGLES_B2_1);
  const supp = 180 - angleDeg;
  const plus10 = angleDeg + 10;
  const minus10 = angleDeg - 10;
  const kindWord = angleDeg < 90 ? 'oštar' : 'tup';

  const correctLabel = `[[${angleDeg}°]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: angleDeg },
    [
      {
        label: `[[${supp}°]]`,
        valueKey: supp,
        mistakeNote: `Pročitana je pogrešna skala na uglomeru ([[180° − ${angleDeg}° = ${supp}°]]). Ugao je ${kindWord}, pa kreni od [[0°]] na početnom kraku.`
      },
      {
        label: `[[${plus10}°]]`,
        valueKey: plus10,
        mistakeNote: `Pročitano je [[10°]] više od položaja drugog kraka na skali.`
      },
      {
        label: `[[${minus10}°]]`,
        valueKey: minus10,
        mistakeNote: `Pročitano je [[10°]] manje od položaja drugog kraka na skali.`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_2, 'MER-B2-1'),
    topicId: TOPIC_2,
    archetype: 'MER-B2-1',
    kind: 'mc4',
    prompt: 'Očitaj sa uglomera na slici meru prikazanog ugla [[∠AOB]].',
    visual: {
      type: 'meas-protractor',
      angleDeg
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: angleDeg,
      unit: '°'
    },
    inputPlaceholder: '',
    hint: 'Prvo proveri gde se nalazi [[0°]] na početnom kraku [[OA]] i proceni da li je ugao oštar (manji od [[90°]]) ili tup (veći od [[90°]]).',
    steps: [
      `Početni krak [[OA]] leži na oznaci [[0°]] skale uglomera, a prikazani ugao je ${kindWord}.`,
      `Prateći istu skalu od [[0°]] do drugog kraka [[OB]], očitavamo meru [[${angleDeg}°]].`,
      `Tačan odgovor je ${correctLabel}.`
    ]
  };
}

const DEG_B2_2 = [1, 2, 3, 4, 5];
const MIN_B2_2 = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

// MER-B2-2 (num, unit: "'"): Pretvaranje a° b' u minute
function genMerB2_2() {
  const a = pick(DEG_B2_2);
  const b = pick(MIN_B2_2);
  const ans = 60 * a + b;
  const angleText = fmtAngle(a, b);

  return {
    id: nextTaskId(TOPIC_2, 'MER-B2-2'),
    topicId: TOPIC_2,
    archetype: 'MER-B2-2',
    kind: 'num',
    prompt: `Izrazi meru ugla [[${angleText}]] u minutima.`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(ans)}']]`,
      numericValue: ans,
      unit: "'"
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Jedan stepen ima [[60']] ([[1° = 60']]). Pomnoži broj stepeni sa [[60]], pa dodaj minute.`,
    steps: [
      `Pošto je [[1° = 60']], važi [[${a}° = ${a} · 60' = ${fmtInt(60 * a)}']].`,
      `Dodamo preostalih [[${b}']]: [[${fmtInt(60 * a)}' + ${b}' = ${fmtInt(ans)}']].`
    ]
  };
}

const ADD_DEG1_B2_3 = [15, 20, 25, 28, 32, 35, 38, 42, 45, 48, 52, 55];
const ADD_DEG2_B2_3 = [12, 16, 18, 22, 24, 27, 31, 34, 36, 41, 44, 47];
const ADD_MIN_PAIRS_B2_3 = [];
for (const m1 of [25, 30, 35, 40, 45, 50, 55]) {
  for (const m2 of [25, 30, 35, 40, 45, 50, 55]) {
    const sum = m1 + m2;
    if (sum >= 70 && sum <= 95) {
      ADD_MIN_PAIRS_B2_3.push([m1, m2]);
    }
  }
}

// MER-B2-3 (mc4): Sabiranje uglova sa prenosom preko 60'
function genMerB2_3() {
  const a1 = pick(ADD_DEG1_B2_3);
  const a2 = pick(ADD_DEG2_B2_3);
  const [b1, b2] = pick(ADD_MIN_PAIRS_B2_3);
  const degSum = a1 + a2;
  const minSum = b1 + b2;
  const ansDeg = degSum + 1;
  const ansMin = minSum - 60;

  const correctText = fmtAngle(ansDeg, ansMin);
  const correctLabel = `[[${correctText}]]`;

  const d1Text = fmtAngle(degSum, ansMin);
  const d2Text = fmtAngle(ansDeg, ansMin + 10);
  const d3Text = fmtAngle(degSum + 2, ansMin);

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `${ansDeg}:${ansMin}` },
    [
      {
        label: `[[${d1Text}]]`,
        valueKey: `${degSum}:${ansMin}`,
        mistakeNote: `Zaboravljeno je da se [[60']] prenese kao [[+1°]] na stepene ([[${degSum}° + 1° = ${ansDeg}°]]).`
      },
      {
        label: `[[${d2Text}]]`,
        valueKey: `${ansDeg}:${ansMin + 10}`,
        mistakeNote: `Greška pri svođenju minuta: [[${minSum}' − 60' = ${ansMin}']], a ne [[${ansMin + 10}']].`
      },
      {
        label: `[[${d3Text}]]`,
        valueKey: `${degSum + 2}:${ansMin}`,
        mistakeNote: `Dodat je jedan stepen viška: [[${minSum}' = 1° ${ansMin}']], pa je zbir [[${ansDeg}° ${ansMin}']].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_2, 'MER-B2-3'),
    topicId: TOPIC_2,
    archetype: 'MER-B2-3',
    kind: 'mc4',
    prompt: `Izračunaj zbir uglova [[${fmtAngle(a1, b1)} + ${fmtAngle(a2, b2)}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Saberi posebno stepene i posebno minute. Kada zbir minuta pređe [[60']], pretvori [[60']] u [[1°]].`,
    steps: [
      `Saberemo posebno stepene i minute: [[${a1}° + ${a2}° = ${degSum}°]] i [[${b1}' + ${b2}' = ${minSum}']].`,
      `Pošto je [[${minSum}' = 60' + ${ansMin}' = 1° ${ansMin}']], prenosimo [[1°]] na stepene.`,
      `Dobijamo: [[${degSum}° + 1° ${ansMin}' = ${correctText}]].`
    ]
  };
}

const SUB_WHOLE_DEG_B2_4 = [60, 70, 80, 90, 180];
const SUB_MIN_B2_4 = [10, 15, 20, 25, 35, 40, 45, 50]; // strogo bez 30'

// MER-B2-4 (mc4): Oduzimanje ugla od celog stepena sa pozajmicom (A° - a° b')
function genMerB2_4() {
  const A = pick(SUB_WHOLE_DEG_B2_4);
  const b = pick(SUB_MIN_B2_4);
  const a = randInt(12, A - 15);

  const degAns = A - 1 - a;
  const minAns = 60 - b;
  const correctText = fmtAngle(degAns, minAns);
  const correctLabel = `[[${correctText}]]`;

  const d1Text = fmtAngle(A - a, minAns);
  const d2Text = fmtAngle(degAns, b);
  const d3Text = fmtAngle(A - a, b);

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `${degAns}:${minAns}` },
    [
      {
        label: `[[${d1Text}]]`,
        valueKey: `${A - a}:${minAns}`,
        mistakeNote: `Zaboravljena je pozajmica jednog stepena: [[${A}° = ${A - 1}° 60']], pa je [[${A - 1}° − ${a}° = ${degAns}°]].`
      },
      {
        label: `[[${d2Text}]]`,
        valueKey: `${degAns}:${b}`,
        mistakeNote: `Minuti se oduzimaju od [[60']]: [[60' − ${b}' = ${minAns}']], a ne [[${b}']].`
      },
      {
        label: `[[${d3Text}]]`,
        valueKey: `${A - a}:${b}`,
        mistakeNote: `Pre oduzimanja mora se pozajmiti [[1° = 60']] od [[${A}°]], pa zatim oduzeti i stepeni i minuti.`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_2, 'MER-B2-4'),
    topicId: TOPIC_2,
    archetype: 'MER-B2-4',
    kind: 'mc4',
    prompt: `Izračunaj razliku uglova [[${A}° − ${fmtAngle(a, b)}]].`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: null,
      unit: ''
    },
    inputPlaceholder: '',
    hint: `Zapiši [[${A}°]] kao [[${A - 1}° 60']], a zatim posebno oduzmi stepene i posebno minute.`,
    steps: [
      `Pozajmimo [[1° = 60']] od [[${A}°]], pa dobijamo zapis [[${A}° = ${A - 1}° 60']].`,
      `Oduzmemo stepene: [[${A - 1}° − ${a}° = ${degAns}°]], i minute: [[60' − ${b}' = ${minAns}']].`,
      `Tačan rezultat je [[${correctText}]].`
    ]
  };
}

/* ============================================================================
 * TEMA 3 (merenje:basic:3)
 * Obim i površina kvadrata, pravougaonika i trougla
 * ============================================================================ */

const TOPIC_3 = 'merenje:basic:3';

const SQUARE_SIDES_B3_1 = [5, 6, 7, 8, 9, 11, 12]; // strogo bez a = 2 i a = 4

// MER-B3-1 (mc4, visual: meas-figure square): Obim ili površina kvadrata
function genMerB3_1() {
  const a = pick(SQUARE_SIDES_B3_1);
  const target = pick(['area', 'perimeter']);
  const area = a * a;
  const perimeter = 4 * a;

  if (target === 'area') {
    const correctLabel = `[[${fmtInt(area)} cm²]]`;
    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: area },
      [
        {
          label: `[[${fmtInt(perimeter)} cm²]]`,
          valueKey: perimeter,
          mistakeNote: `Izračunat je obim kvadrata ([[4 · ${a} = ${fmtInt(perimeter)}]]), a traži se površina ([[P = a · a]]).`
        },
        {
          label: `[[${fmtInt(2 * a)} cm²]]`,
          valueKey: 2 * a,
          mistakeNote: `Površina kvadrata je [[a · a]], a ne [[2 · a]].`
        },
        {
          label: `[[${fmtInt(area + a)} cm²]]`,
          valueKey: area + a,
          mistakeNote: `Proveri množenje: [[${a} · ${a} = ${fmtInt(area)}]].`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_3, 'MER-B3-1'),
      topicId: TOPIC_3,
      archetype: 'MER-B3-1',
      kind: 'mc4',
      prompt: `Izračunaj površinu kvadrata čija je stranica [[a = ${a} cm]] (kao na slici).`,
      visual: {
        type: 'meas-figure',
        shape: 'square',
        a,
        unit: 'cm',
        target: 'area'
      },
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: area,
        unit: 'cm²'
      },
      inputPlaceholder: '',
      hint: 'Površina kvadrata računa se po formuli [[P = a · a]] i izražava se u kvadratnim centimetrima ([[cm²]]).',
      steps: [
        'Formula za površinu kvadrata stranice [[a]] je [[P = a · a]].',
        `Zamenimo [[a = ${a} cm]]: [[P = ${a} · ${a} = ${fmtInt(area)} cm²]].`,
        `Tačan odgovor je ${correctLabel}.`
      ]
    };
  }

  const correctLabel = `[[${fmtInt(perimeter)} cm]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: perimeter },
    [
      {
        label: `[[${fmtInt(area)} cm]]`,
        valueKey: area,
        mistakeNote: `Izračunata je površina kvadrata ([[${a} · ${a} = ${fmtInt(area)}]]), a traži se obim ([[O = 4 · a]]).`
      },
      {
        label: `[[${fmtInt(2 * a)} cm]]`,
        valueKey: 2 * a,
        mistakeNote: `Kvadrat ima [[4]] jednake stranice, a ne [[2]]: [[O = 4 · ${a} = ${fmtInt(perimeter)} cm]].`
      },
      {
        label: `[[${fmtInt(3 * a)} cm]]`,
        valueKey: 3 * a,
        mistakeNote: `Sabrane su samo tri stranice kvadrata umesto sve četiri.`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_3, 'MER-B3-1'),
    topicId: TOPIC_3,
    archetype: 'MER-B3-1',
    kind: 'mc4',
    prompt: `Izračunaj obim kvadrata čija je stranica [[a = ${a} cm]] (kao na slici).`,
    visual: {
      type: 'meas-figure',
      shape: 'square',
      a,
      unit: 'cm',
      target: 'perimeter'
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: perimeter,
      unit: 'cm'
    },
    inputPlaceholder: '',
    hint: 'Obim kvadrata je zbir sve četiri njegove jednake stranice: [[O = 4 · a]].',
    steps: [
      'Formula za obim kvadrata stranice [[a]] je [[O = 4 · a]].',
      `Zamenimo [[a = ${a} cm]]: [[O = 4 · ${a} = ${fmtInt(perimeter)} cm]].`,
      `Tačan odgovor je ${correctLabel}.`
    ]
  };
}

const RECT_PAIRS_B3_2 = [];
for (let a = 6; a <= 14; a += 1) {
  for (let b = 3; b <= 9; b += 1) {
    if (a > b && !(a === 6 && b === 3)) {
      RECT_PAIRS_B3_2.push([a, b]);
    }
  }
}

// MER-B3-2 (mc4, visual: meas-figure rectangle): Obim ili površina pravougaonika
function genMerB3_2() {
  const [a, b] = pick(RECT_PAIRS_B3_2);
  const target = pick(['area', 'perimeter']);
  const area = a * b;
  const perimeter = 2 * (a + b);

  if (target === 'area') {
    const correctLabel = `[[${fmtInt(area)} cm²]]`;
    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: area },
      [
        {
          label: `[[${fmtInt(perimeter)} cm²]]`,
          valueKey: perimeter,
          mistakeNote: `Izračunat je obim pravougaonika ([[2 · (${a} + ${b}) = ${fmtInt(perimeter)}]]), a traži se površina ([[P = a · b]]).`
        },
        {
          label: `[[${fmtInt(a + b)} cm²]]`,
          valueKey: a + b,
          mistakeNote: `Stranice su sabrane umesto pomnožene: za površinu važi [[P = a · b]].`
        },
        {
          label: `[[${fmtInt(2 * area)} cm²]]`,
          valueKey: 2 * area,
          mistakeNote: `Proizvod stranica se ne množi sa [[2]]: [[P = ${a} · ${b} = ${fmtInt(area)} cm²]].`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_3, 'MER-B3-2'),
      topicId: TOPIC_3,
      archetype: 'MER-B3-2',
      kind: 'mc4',
      prompt: `Izračunaj površinu pravougaonika čije su stranice [[a = ${a} cm]] i [[b = ${b} cm]] (kao na slici).`,
      visual: {
        type: 'meas-figure',
        shape: 'rectangle',
        a,
        b,
        unit: 'cm',
        target: 'area'
      },
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: area,
        unit: 'cm²'
      },
      inputPlaceholder: '',
      hint: 'Površina pravougaonika jednaka je proizvodu njegovih susednih stranica: [[P = a · b]].',
      steps: [
        'Formula za površinu pravougaonika je [[P = a · b]].',
        `Zamenimo [[a = ${a} cm]] i [[b = ${b} cm]]: [[P = ${a} · ${b} = ${fmtInt(area)} cm²]].`,
        `Tačan odgovor je ${correctLabel}.`
      ]
    };
  }

  const correctLabel = `[[${fmtInt(perimeter)} cm]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: perimeter },
    [
      {
        label: `[[${fmtInt(a + b)} cm]]`,
        valueKey: a + b,
        mistakeNote: `Sabrane su samo dve stranice ([[${a} + ${b}]]), a pravougaonik ima po dve jednake naspramne stranice.`
      },
      {
        label: `[[${fmtInt(area)} cm]]`,
        valueKey: area,
        mistakeNote: `Izračunata je površina pravougaonika ([[${a} · ${b} = ${fmtInt(area)}]]), a traži se obim.`
      },
      {
        label: `[[${fmtInt(2 * a + b)} cm]]`,
        valueKey: 2 * a + b,
        mistakeNote: `Udvostručena je samo stranica [[a]], a zaboravljena druga stranica [[b]]: treba [[2 · a + 2 · b]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_3, 'MER-B3-2'),
    topicId: TOPIC_3,
    archetype: 'MER-B3-2',
    kind: 'mc4',
    prompt: `Izračunaj obim pravougaonika čije su stranice [[a = ${a} cm]] i [[b = ${b} cm]] (kao na slici).`,
    visual: {
      type: 'meas-figure',
      shape: 'rectangle',
      a,
      b,
      unit: 'cm',
      target: 'perimeter'
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: perimeter,
      unit: 'cm'
    },
    inputPlaceholder: '',
    hint: 'Pravougaonik ima dve stranice dužine [[a]] i dve stranice dužine [[b]], pa je [[O = 2 · (a + b)]].',
    steps: [
      'Formula za obim pravougaonika je [[O = 2 · (a + b)]].',
      `Prvo saberemo stranice: [[${a} + ${b} = ${a + b}]].`,
      `Zatim pomnožimo sa [[2]]: [[O = 2 · ${a + b} = ${fmtInt(perimeter)} cm]].`
    ]
  };
}

const RIGHT_TRI_PAIRS_B3_3 = [
  [5, 8],
  [6, 8],
  [6, 10],
  [5, 12],
  [7, 10],
  [8, 9],
  [7, 12],
  [8, 12],
  [9, 10]
];

// MER-B3-3 (mc4, visual: meas-figure right-triangle): Površina pravouglog trougla iz kateta
function genMerB3_3() {
  const [a, b] = pick(RIGHT_TRI_PAIRS_B3_3);
  const prod = a * b;
  const area = prod / 2;
  const sum = a + b;
  const rectPerim = 2 * sum;

  const correctLabel = `[[${fmtInt(area)} cm²]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: area },
    [
      {
        label: `[[${fmtInt(prod)} cm²]]`,
        valueKey: prod,
        mistakeNote: `Zaboravljeno je deljenje sa [[2]]: površina pravouglog trougla je polovina proizvoda kateta, [[P = (a · b) : 2]].`
      },
      {
        label: `[[${fmtInt(sum)} cm²]]`,
        valueKey: sum,
        mistakeNote: `Katete su sabrane umesto da se pomnože i podele sa [[2]].`
      },
      {
        label: `[[${fmtInt(rectPerim)} cm²]]`,
        valueKey: rectPerim,
        mistakeNote: `Izračunat je obim pravougaonika stranica [[a]] i [[b]] umesto površine pravouglog trougla.`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_3, 'MER-B3-3'),
    topicId: TOPIC_3,
    archetype: 'MER-B3-3',
    kind: 'mc4',
    prompt: `Izračunaj površinu pravouglog trougla čije su katete [[a = ${a} cm]] i [[b = ${b} cm]] (kao na slici).`,
    visual: {
      type: 'meas-figure',
      shape: 'right-triangle',
      a,
      b,
      unit: 'cm',
      target: 'area'
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: area,
      unit: 'cm²'
    },
    inputPlaceholder: '',
    hint: 'Površina pravouglog trougla jednaka je polovini proizvoda njegovih kateta: [[P = (a · b) : 2]].',
    steps: [
      'Formula za površinu pravouglog trougla sa katetama [[a]] i [[b]] je [[P = (a · b) : 2]].',
      `Pomnožimo katete: [[${a} · ${b} = ${fmtInt(prod)}]].`,
      `Podelimo sa [[2]]: [[P = ${fmtInt(prod)} : 2 = ${fmtInt(area)} cm²]].`
    ]
  };
}

const TRI_HEIGHT_PAIRS_B3_4 = [];
for (const a of [8, 10, 12, 14, 16]) {
  for (let h = 4; h <= 9; h += 1) {
    if (a > h && (a * h) % 2 === 0) {
      TRI_HEIGHT_PAIRS_B3_4.push([a, h]);
    }
  }
}

// MER-B3-4 (num, unit: 'cm²', visual: meas-figure triangle-height): Površina opšteg trougla
function genMerB3_4() {
  const [a, h] = pick(TRI_HEIGHT_PAIRS_B3_4);
  const prod = a * h;
  const ans = prod / 2;

  return {
    id: nextTaskId(TOPIC_3, 'MER-B3-4'),
    topicId: TOPIC_3,
    archetype: 'MER-B3-4',
    kind: 'num',
    prompt: `Izračunaj površinu trougla na slici čija je stranica [[a = ${a} cm]], a odgovarajuća visina [[h = ${h} cm]].`,
    visual: {
      type: 'meas-figure',
      shape: 'triangle-height',
      a,
      h,
      unit: 'cm',
      target: 'area'
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(ans)} cm²]]`,
      numericValue: ans,
      unit: 'cm²'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Površina trougla jednaka je polovini proizvoda stranice i njoj odgovarajuće visine: [[P = (a · h) : 2]].',
    steps: [
      'Formula za površinu trougla je [[P = (a · h) : 2]].',
      `Zamenimo [[a = ${a} cm]] i [[h = ${h} cm]]: [[${a} · ${h} = ${fmtInt(prod)}]].`,
      `Podelimo sa [[2]]: [[P = ${fmtInt(prod)} : 2 = ${fmtInt(ans)} cm²]].`
    ]
  };
}

/* ============================================================================
 * TEMA 4 (merenje:basic:4)
 * Pretvaranje jedinica za površinu (ar, hektar) i zapreminu (1 dm³ = 1 l)
 * ============================================================================ */

const TOPIC_4 = 'merenje:basic:4';

const AREA_CONV_B4_1_TENTHS = [12, 15, 24, 25, 32, 35, 45, 54, 65, 75, 85];

// MER-B4-1 (mc4): Pretvaranje kvadratnih jedinica (X m² -> dm² ili X dm² -> cm²)
function genMerB4_1() {
  const k = pick(AREA_CONV_B4_1_TENTHS);
  const xText = fmtDec1(k);
  const wholePart = Math.floor(k / 10);
  const decPart = k % 10;
  const pair = pick([
    { from: 'm²', to: 'dm²', toWords: 'kvadratnim decimetrima' },
    { from: 'dm²', to: 'cm²', toWords: 'kvadratnim centimetrima' }
  ]);

  const ans = k * 10;
  const d1 = k;
  const d2 = k * 100;
  const d3 = wholePart * 100 + decPart;

  const correctLabel = `[[${fmtInt(ans)} ${pair.to}]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    [
      {
        label: `[[${fmtInt(d1)} ${pair.to}]]`,
        valueKey: d1,
        mistakeNote: `Za kvadratne jedinice prelaz je [[100]], a ne [[10]]: [[1 ${pair.from} = 100 ${pair.to}]].`
      },
      {
        label: `[[${fmtInt(d2)} ${pair.to}]]`,
        valueKey: d2,
        mistakeNote: `Pomnoženo je sa [[1 000]] umesto sa [[100]]: [[1 ${pair.from} = 100 ${pair.to}]].`
      },
      {
        label: `[[${fmtInt(d3)} ${pair.to}]]`,
        valueKey: d3,
        mistakeNote: `Decimalni deo [[0,${decPart} ${pair.from}]] iznosi [[${decPart * 10} ${pair.to}]], a ne [[${decPart} ${pair.to}]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_4, 'MER-B4-1'),
    topicId: TOPIC_4,
    archetype: 'MER-B4-1',
    kind: 'mc4',
    prompt: `Izrazi površinu od [[${xText} ${pair.from}]] u ${pair.toWords} ([[${pair.to}]]).`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: pair.to
    },
    inputPlaceholder: '',
    hint: `Kod susednih kvadratnih jedinica odnos je [[100]]: [[1 ${pair.from} = 100 ${pair.to}]].`,
    steps: [
      `Pošto je [[1 ${pair.from} = 100 ${pair.to}]], datu površinu množimo sa [[100]].`,
      `Pomeranjem decimalnog zareza za dva mesta udesno dobijamo: [[${xText} · 100 = ${fmtInt(ans)}]].`,
      `Dakle, [[${xText} ${pair.from} = ${fmtInt(ans)} ${pair.to}]].`
    ]
  };
}

const ARI_B4_2_A = [5, 6, 7, 8, 9];
const ARI_B4_2_M2 = [15, 20, 25, 30, 35, 40, 45, 50, 60, 65, 75, 80, 85];
const HA_B4_2_TENTHS = [15, 25, 35, 45, 55, 65, 75, 85];

// MER-B4-2 (num, unit: 'm²' ili 'a'): Ari i kvadratni metri -> m², ili X ha -> a
function genMerB4_2() {
  const variant = pick(['a_m2_to_m2', 'ha_to_a']);

  if (variant === 'a_m2_to_m2') {
    const a = pick(ARI_B4_2_A);
    const m = pick(ARI_B4_2_M2);
    const ans = a * 100 + m;

    return {
      id: nextTaskId(TOPIC_4, 'MER-B4-2'),
      topicId: TOPIC_4,
      archetype: 'MER-B4-2',
      kind: 'num',
      prompt: `Izrazi površinu placa od [[${a}]] ari i [[${m}]] kvadratnih metara u kvadratnim metrima ([[m²]]).`,
      visual: null,
      options: null,
      correctOptionId: null,
      answer: {
        display: `[[${fmtInt(ans)} m²]]`,
        numericValue: ans,
        unit: 'm²'
      },
      inputPlaceholder: 'Upiši broj...',
      hint: 'Jedan ar ima [[100 m²]] ([[1 a = 100 m²]]). Pretvori are u kvadratne metre i dodaj ostatak.',
      steps: [
        `Pošto je [[1 a = 100 m²]], važi [[${a} a = ${a} · 100 m² = ${fmtInt(a * 100)} m²]].`,
        `Dodamo preostalih [[${m} m²]]: [[${fmtInt(a * 100)} m² + ${m} m² = ${fmtInt(ans)} m²]].`
      ]
    };
  }

  const k = pick(HA_B4_2_TENTHS);
  const haText = fmtDec1(k);
  const ans = k * 10;

  return {
    id: nextTaskId(TOPIC_4, 'MER-B4-2'),
    topicId: TOPIC_4,
    archetype: 'MER-B4-2',
    kind: 'num',
    prompt: `Izrazi površinu njive od [[${haText} ha]] u arima ([[a]]).`,
    visual: null,
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(ans)} a]]`,
      numericValue: ans,
      unit: 'a'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: 'Jedan hektar ima [[100]] ari ([[1 ha = 100 a]]). Pomnoži broj hektara sa [[100]].',
    steps: [
      'Pošto je [[1 ha = 100 a]], broj hektara množimo sa [[100]].',
      `Pomeranjem decimalnog zareza za dva mesta udesno dobijamo: [[${haText} · 100 = ${fmtInt(ans)}]].`,
      `Dakle, [[${haText} ha = ${fmtInt(ans)} a]].`
    ]
  };
}

const VOL_DM3_B4_3 = [8, 12, 15, 18, 24, 35, 42, 65];
const VOL_M3_B4_3_TENTHS = [12, 15, 24, 25, 32, 35, 45, 55];
const VOL_CM3_B4_3 = [500, 1200, 1500, 2000, 2500, 3000, 3500, 4500];

// MER-B4-3 (mc4): Zapremina i tečnost (v dm³ -> l, X m³ -> l, v cm³ -> l)
function genMerB4_3() {
  const variant = pick(['dm3_to_l', 'm3_to_l', 'cm3_to_l']);

  if (variant === 'dm3_to_l') {
    const v = pick(VOL_DM3_B4_3);
    const correctLabel = `[[${fmtInt(v)} l]]`;

    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: `exact:${v}` },
      [
        {
          label: `[[${fmtInt(v * 10)} l]]`,
          valueKey: `x10:${v * 10}`,
          mistakeNote: 'Važi direktna jednakost [[1 dm³ = 1 l]], pa se vrednost ne množi sa [[10]].'
        },
        {
          label: `[[${fmtInt(v * 1000)} l]]`,
          valueKey: `x1000:${v * 1000}`,
          mistakeNote: '[[1 m³ = 1 000 l]], dok za kubne decimetre važi [[1 dm³ = 1 l]].'
        },
        {
          label: `[[${fmtDec1(v)} l]]`,
          valueKey: `d10:${v}`,
          mistakeNote: 'Pošto je [[1 dm³ = 1 l]], vrednost ostaje ista i ne deli se sa [[10]].'
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_4, 'MER-B4-3'),
      topicId: TOPIC_4,
      archetype: 'MER-B4-3',
      kind: 'mc4',
      prompt: `Koliko litara tečnosti staje u posudu zapremine [[${fmtInt(v)} dm³]]?`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: v,
        unit: 'l'
      },
      inputPlaceholder: '',
      hint: 'Zapamti osnovnu vezu između zapremine i tečnosti: [[1 dm³ = 1 l]].',
      steps: [
        'Jedan kubni decimetar jednak je jednom litru: [[1 dm³ = 1 l]].',
        `Zato u posudu zapremine [[${fmtInt(v)} dm³]] staje tačno [[${fmtInt(v)} l]] tečnosti.`
      ]
    };
  }

  if (variant === 'm3_to_l') {
    const k = pick(VOL_M3_B4_3_TENTHS);
    const xText = fmtDec1(k);
    const ans = k * 100;
    const correctLabel = `[[${fmtInt(ans)} l]]`;

    const { options, correctOptionId } = buildMc4Options(
      { label: correctLabel, valueKey: ans },
      [
        {
          label: `[[${fmtInt(k * 10)} l]]`,
          valueKey: k * 10,
          mistakeNote: '[[1 m³ = 1 000 dm³ = 1 000 l]], pa se množi sa [[1 000]], a ne sa [[100]].'
        },
        {
          label: `[[${fmtInt(k)} l]]`,
          valueKey: k,
          mistakeNote: 'Kubni metar ima [[1 000]] litara, a ne [[10]].'
        },
        {
          label: `[[${fmtInt(k * 1000)} l]]`,
          valueKey: k * 1000,
          mistakeNote: `Dodata je jedna nula viška: [[${xText} · 1 000 = ${fmtInt(ans)}]].`
        }
      ]
    );

    return {
      id: nextTaskId(TOPIC_4, 'MER-B4-3'),
      topicId: TOPIC_4,
      archetype: 'MER-B4-3',
      kind: 'mc4',
      prompt: `Izrazi zapreminu rezervoara od [[${xText} m³]] u litrima ([[l]]).`,
      visual: null,
      options,
      correctOptionId,
      answer: {
        display: correctLabel,
        numericValue: ans,
        unit: 'l'
      },
      inputPlaceholder: '',
      hint: 'Pošto je [[1 m³ = 1 000 dm³]] i [[1 dm³ = 1 l]], važi [[1 m³ = 1 000 l]].',
      steps: [
        'Koristimo vezu [[1 m³ = 1 000 dm³ = 1 000 l]].',
        `Množenjem sa [[1 000]] dobijamo: [[${xText} · 1 000 = ${fmtInt(ans)}]].`,
        `Dakle, [[${xText} m³ = ${fmtInt(ans)} l]].`
      ]
    };
  }

  const v = pick(VOL_CM3_B4_3);
  const ansTenths = v / 100; // npr. 1500 cm³ -> 15 desetina = 1,5 l
  const ansText = fmtDec1(ansTenths);
  const correctLabel = `[[${ansText} l]]`;

  const d1 = v / 100; // podeljeno sa 100 umesto 1 000
  const d2 = v / 10; // podeljeno sa 10 umesto 1 000
  const d3Hundredths = v / 100; // v / 10 000 u stotinama (npr. 1500 -> 15 stotina = 0,15)

  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `l:${ansTenths}` },
    [
      {
        label: `[[${fmtInt(d1)} l]]`,
        valueKey: `d100:${d1}`,
        mistakeNote: '[[1 l = 1 000 cm³]], pa se zapremina deli sa [[1 000]], a ne sa [[100]].'
      },
      {
        label: `[[${fmtInt(d2)} l]]`,
        valueKey: `d10:${d2}`,
        mistakeNote: '[[1 l = 1 000 cm³]], pa se zapremina deli sa [[1 000]], a ne sa [[10]].'
      },
      {
        label: `[[${fmtDec2(d3Hundredths)} l]]`,
        valueKey: `d10000:${d3Hundredths}`,
        mistakeNote: 'Decimalni zarez je pomeren za jedno mesto previše ulevo: pri deljenju sa [[1 000]] pomera se za tri mesta.'
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_4, 'MER-B4-3'),
    topicId: TOPIC_4,
    archetype: 'MER-B4-3',
    kind: 'mc4',
    prompt: `Izrazi zapreminu posude od [[${fmtInt(v)} cm³]] u litrima ([[l]]).`,
    visual: null,
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: { num: ansTenths, den: 10 },
      unit: 'l'
    },
    inputPlaceholder: '',
    hint: 'Pošto je [[1 l = 1 dm³ = 1 000 cm³]], podeli broj kubnih centimetara sa [[1 000]].',
    steps: [
      'Koristimo vezu [[1 l = 1 dm³ = 1 000 cm³]].',
      `Podelimo datu zapreminu sa [[1 000]]: [[${fmtInt(v)} : 1 000 = ${ansText}]].`,
      `Dakle, [[${fmtInt(v)} cm³ = ${ansText} l]].`
    ]
  };
}

/* ============================================================================
 * TEMA 5 (merenje:basic:5)
 * Razmera na geografskoj karti i planu u osnovnim situacijama
 * ============================================================================ */

const TOPIC_5 = 'merenje:basic:5';

const MAP_SCALE_KM_B5_1 = [1, 2, 3, 4, 5, 10];
const MAP_DIST_CM_B5_1 = [3, 4, 5, 6, 7, 8, 9];

// MER-B5-1 (mc4, visual: meas-map): Karta 1 : S -> stvarno rastojanje u km
function genMerB5_1() {
  const scaleKm = pick(MAP_SCALE_KM_B5_1);
  const d = pick(MAP_DIST_CM_B5_1);
  const S = scaleKm * 100000;
  const scaleText = `1 : ${fmtThousands(S)}`;
  const ans = d * scaleKm;

  const correctLabel = `[[${fmtInt(ans)} km]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: `km:${ans}` },
    [
      {
        label: `[[${fmtInt(ans * 10)} km]]`,
        valueKey: `x10:${ans * 10}`,
        mistakeNote: 'Pri pretvaranju centimetara u kilometre deli se sa [[100 000]] (briše se pet nula, ne četiri).'
      },
      {
        label: `[[${fmtInt(ans * 100)} km]]`,
        valueKey: `x100:${ans * 100}`,
        mistakeNote: '[[1 km = 100 000 cm]], a ne [[1 000 cm]].'
      },
      {
        label: `[[${fmtDec1(ans)} km]]`,
        valueKey: `d10:${ans}`,
        mistakeNote: 'Obrisana je jedna nula previše pri pretvaranju centimetara u kilometre.'
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_5, 'MER-B5-1'),
    topicId: TOPIC_5,
    archetype: 'MER-B5-1',
    kind: 'mc4',
    prompt: `Na geografskoj karti razmere [[${scaleText}]] rastojanje između mesta [[A]] i [[B]] iznosi [[${d} cm]]. Koliko je stvarno rastojanje između ta dva mesta u kilometrima?`,
    visual: {
      type: 'meas-map',
      mapLabel: `${d} cm`,
      realLabel: null,
      scaleText,
      unknownTarget: 'real',
      answerText: `${fmtInt(ans)} km`
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: 'km'
    },
    inputPlaceholder: '',
    hint: `Razmera [[${scaleText}]] znači da [[1 cm]] na karti odgovara [[${fmtThousands(S)} cm]], odnosno [[${scaleKm} km]] u prirodi.`,
    steps: [
      `Pošto je [[1 km = 100 000 cm]], razmera [[${scaleText}]] znači da [[1 cm]] na karti predstavlja [[${scaleKm} km]] u prirodi.`,
      `Za rastojanje od [[${d} cm]] na karti računamo: [[${d} · ${scaleKm} km = ${fmtInt(ans)} km]].`,
      `Tačan odgovor je ${correctLabel}.`
    ]
  };
}

const FLOORPLAN_CASES_B5_2 = [
  // 1 : 50 -> 1 cm = 0,5 m -> parno d daje lep ceo broj metara
  { S: 50, d: 6, ans: 3, roomTitle: 'Plan sobe' },
  { S: 50, d: 8, ans: 4, roomTitle: 'Plan sobe' },
  { S: 50, d: 10, ans: 5, roomTitle: 'Plan sobe' },
  { S: 50, d: 12, ans: 6, roomTitle: 'Plan sobe' },
  { S: 50, d: 14, ans: 7, roomTitle: 'Plan učionice' },
  { S: 50, d: 16, ans: 8, roomTitle: 'Plan učionice' },
  // 1 : 100 -> 1 cm = 1 m
  { S: 100, d: 4, ans: 4, roomTitle: 'Plan sobe' },
  { S: 100, d: 5, ans: 5, roomTitle: 'Plan sobe' },
  { S: 100, d: 6, ans: 6, roomTitle: 'Plan sobe' },
  { S: 100, d: 7, ans: 7, roomTitle: 'Plan učionice' },
  { S: 100, d: 8, ans: 8, roomTitle: 'Plan učionice' },
  { S: 100, d: 9, ans: 9, roomTitle: 'Plan učionice' },
  { S: 100, d: 10, ans: 10, roomTitle: 'Plan učionice' },
  // 1 : 200 -> 1 cm = 2 m
  { S: 200, d: 2, ans: 4, roomTitle: 'Plan sobe' },
  { S: 200, d: 3, ans: 6, roomTitle: 'Plan sobe' },
  { S: 200, d: 4, ans: 8, roomTitle: 'Plan učionice' },
  { S: 200, d: 5, ans: 10, roomTitle: 'Plan učionice' },
  { S: 200, d: 6, ans: 12, roomTitle: 'Plan učionice' }
];

// MER-B5-2 (num, unit: 'm', visual: meas-floorplan): Plan sobe/učionice -> stvarna dužina zida u m
function genMerB5_2() {
  const { S, d, ans, roomTitle } = pick(FLOORPLAN_CASES_B5_2);
  const scaleText = `1 : ${S}`;
  const realCm = d * S;
  const placeGenitive = roomTitle === 'Plan sobe' ? 'sobe' : 'učionice';

  return {
    id: nextTaskId(TOPIC_5, 'MER-B5-2'),
    topicId: TOPIC_5,
    archetype: 'MER-B5-2',
    kind: 'num',
    prompt: `Na planu ${placeGenitive} urađenom u razmeri [[${scaleText}]] dužina jednog zida iznosi [[${d} cm]]. Kolika je stvarna dužina tog zida u metrima?`,
    visual: {
      type: 'meas-floorplan',
      roomTitle,
      wallLabel: `${d} cm`,
      scaleText,
      answerText: `${fmtInt(ans)} m`
    },
    options: null,
    correctOptionId: null,
    answer: {
      display: `[[${fmtInt(ans)} m]]`,
      numericValue: ans,
      unit: 'm'
    },
    inputPlaceholder: 'Upiši broj...',
    hint: `Pomnoži dužinu na planu sa [[${S}]] da dobiješ stvarnu dužinu u centimetrima, a zatim podeli sa [[100]] da pretvoriš u metre.`,
    steps: [
      `U razmeri [[${scaleText}]] stvarna dužina je [[${S}]] puta veća od dužine na planu: [[${d} cm · ${S} = ${fmtInt(realCm)} cm]].`,
      `Pretvorimo centimetre u metre ([[1 m = 100 cm]]): [[${fmtInt(realCm)} cm = ${fmtInt(ans)} m]].`
    ]
  };
}

const MAP_SCALE_KM_B5_3 = [2, 3, 4, 5];
const MAP_ANS_CM_B5_3 = [2, 3, 4, 5, 6, 7, 8, 9];

// MER-B5-3 (mc4, visual: meas-map): Stvarno rastojanje u km -> dužina na karti u cm
function genMerB5_3() {
  const scaleKm = pick(MAP_SCALE_KM_B5_3);
  const ans = pick(MAP_ANS_CM_B5_3);
  const S = scaleKm * 100000;
  const scaleText = `1 : ${fmtThousands(S)}`;
  const D = ans * scaleKm;

  const correctLabel = `[[${fmtInt(ans)} cm]]`;
  const { options, correctOptionId } = buildMc4Options(
    { label: correctLabel, valueKey: ans },
    [
      {
        label: `[[${fmtInt(D * scaleKm)} cm]]`,
        valueKey: D * scaleKm,
        mistakeNote: `Umesto da se stvarno rastojanje podeli sa [[${scaleKm}]], ono je pomnoženo.`
      },
      {
        label: `[[${fmtInt(ans * 10)} cm]]`,
        valueKey: ans * 10,
        mistakeNote: 'Greška za jednu nulu pri pretvaranju kilometara u centimetre ([[1 km = 100 000 cm]]).'
      },
      {
        label: `[[${fmtInt(D)} cm]]`,
        valueKey: D,
        mistakeNote: `Na ovoj karti [[1 cm]] predstavlja [[${scaleKm} km]], a ne [[1 km]], pa treba podeliti sa [[${scaleKm}]].`
      }
    ]
  );

  return {
    id: nextTaskId(TOPIC_5, 'MER-B5-3'),
    topicId: TOPIC_5,
    archetype: 'MER-B5-3',
    kind: 'mc4',
    prompt: `Stvarno rastojanje između mesta [[A]] i [[B]] iznosi [[${fmtInt(D)} km]]. Koliko centimetara iznosi to rastojanje na karti razmere [[${scaleText}]]?`,
    visual: {
      type: 'meas-map',
      mapLabel: '? cm',
      realLabel: `${fmtInt(D)} km`,
      scaleText,
      unknownTarget: 'map',
      answerText: `${fmtInt(ans)} cm`
    },
    options,
    correctOptionId,
    answer: {
      display: correctLabel,
      numericValue: ans,
      unit: 'cm'
    },
    inputPlaceholder: '',
    hint: `Prvo odredi koliko kilometara predstavlja [[1 cm]] na karti razmere [[${scaleText}]], pa podeli stvarno rastojanje tim brojem.`,
    steps: [
      `Pošto je [[1 km = 100 000 cm]], razmera [[${scaleText}]] znači da [[1 cm]] na karti predstavlja [[${scaleKm} km]] u prirodi.`,
      `Podelimo stvarno rastojanje sa [[${scaleKm} km]]: [[${fmtInt(D)} : ${scaleKm} = ${fmtInt(ans)}]].`,
      `Dakle, rastojanje na karti iznosi [[${fmtInt(ans)} cm]].`
    ]
  };
}

/* ============================================================================
 * MAPA GENERATORA I REGISTRACIJA (5 tema × 18 arhetipova)
 * ============================================================================ */

export const MERENJE_BASIC_GENERATORS = {
  [TOPIC_1]: [
    { id: 'merenje-basic-B1-1', archetype: 'MER-B1-1', kind: 'mc4', generate: genMerB1_1 },
    { id: 'merenje-basic-B1-2', archetype: 'MER-B1-2', kind: 'num', generate: genMerB1_2 },
    { id: 'merenje-basic-B1-3', archetype: 'MER-B1-3', kind: 'mc4', generate: genMerB1_3 },
    { id: 'merenje-basic-B1-4', archetype: 'MER-B1-4', kind: 'num', generate: genMerB1_4 }
  ],
  [TOPIC_2]: [
    { id: 'merenje-basic-B2-1', archetype: 'MER-B2-1', kind: 'mc4', generate: genMerB2_1 },
    { id: 'merenje-basic-B2-2', archetype: 'MER-B2-2', kind: 'num', generate: genMerB2_2 },
    { id: 'merenje-basic-B2-3', archetype: 'MER-B2-3', kind: 'mc4', generate: genMerB2_3 },
    { id: 'merenje-basic-B2-4', archetype: 'MER-B2-4', kind: 'mc4', generate: genMerB2_4 }
  ],
  [TOPIC_3]: [
    { id: 'merenje-basic-B3-1', archetype: 'MER-B3-1', kind: 'mc4', generate: genMerB3_1 },
    { id: 'merenje-basic-B3-2', archetype: 'MER-B3-2', kind: 'mc4', generate: genMerB3_2 },
    { id: 'merenje-basic-B3-3', archetype: 'MER-B3-3', kind: 'mc4', generate: genMerB3_3 },
    { id: 'merenje-basic-B3-4', archetype: 'MER-B3-4', kind: 'num', generate: genMerB3_4 }
  ],
  [TOPIC_4]: [
    { id: 'merenje-basic-B4-1', archetype: 'MER-B4-1', kind: 'mc4', generate: genMerB4_1 },
    { id: 'merenje-basic-B4-2', archetype: 'MER-B4-2', kind: 'num', generate: genMerB4_2 },
    { id: 'merenje-basic-B4-3', archetype: 'MER-B4-3', kind: 'mc4', generate: genMerB4_3 }
  ],
  [TOPIC_5]: [
    { id: 'merenje-basic-B5-1', archetype: 'MER-B5-1', kind: 'mc4', generate: genMerB5_1 },
    { id: 'merenje-basic-B5-2', archetype: 'MER-B5-2', kind: 'num', generate: genMerB5_2 },
    { id: 'merenje-basic-B5-3', archetype: 'MER-B5-3', kind: 'mc4', generate: genMerB5_3 }
  ]
};

export const ALL_MERENJE_BASIC_GENERATORS = Object.values(MERENJE_BASIC_GENERATORS).flat();

/**
 * Registruje sve generatore za MA.1.4 (merenje:basic:1..5) u centralni registar.
 * Idempotentno: može se bezbedno pozvati više puta.
 */
export function registerMerenjeBasicTasks() {
  for (const [topicId, generators] of Object.entries(MERENJE_BASIC_GENERATORS)) {
    registerTopicGenerators(topicId, generators);
  }
}

// Automatska registracija pri uvozu modula
registerMerenjeBasicTasks();
