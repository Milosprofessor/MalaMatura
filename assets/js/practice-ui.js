/**
 * Studio za vežbanje (Faza 2) — taktilni radni list za rešavanje zadataka.
 * Isključivo bezbedne DOM operacije (createElement, createElementNS, textContent).
 * Nula innerHTML / outerHTML / insertAdjacentHTML.
 */

import { DOMAINS, LEVELS } from '../../data/curriculum.js';
import { UI_STRINGS } from '../../data/ui-strings.js';
import { t, parseRichSegments } from './transliterate.js';
import { getTopicStatus } from './state.js';
import { createLevelStepsIcon, createUiIcon } from './icons.js';
import { buildGeometryVisualSvg } from './geometry-svg.js';
import { buildMeasurementVisualSvg } from './measurement-svg.js';
import { buildDataVisualElement } from './data-visuals.js';
import {
  generateTopicSession,
  generateLevelSession,
  checkTaskAnswer
} from './tasks/registry.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const TOPIC_SESSION_COUNT = 5;
const LEVEL_SESSION_COUNT = 10;

export const SI_AND_SYMBOL_UNITS = new Set([
  'cm',
  'mm',
  'dm',
  'm',
  'km',
  'cm²',
  'dm²',
  'm²',
  'a',
  'ha',
  'cm³',
  'dm³',
  'm³',
  'g',
  'kg',
  't',
  'l',
  'ml',
  'dl',
  '°',
  "'",
  '°C',
  '%'
]);

const MC_LETTERS_LATN = ['A', 'B', 'V', 'G'];
const MC_LETTERS_CYRL = ['А', 'Б', 'В', 'Г'];

const PURE_FRACTION_REGEX = /^(−|-)?(\d+)\/(\d+)$/;
const UNIT_RATE_SLASH_REGEX = /^(?:km\/h|m\/s|cm\/s|m\/min|l\/min|km\/min|din\/kg|din\/l|din\/kom)(?![A-Za-zÀ-žА-я])/i;
const SUPERSCRIPT_CHAR_REGEX = /^[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]$/;
const MATH_ATOM_CHAR_REGEX = /^[0-9A-Za-zα-ωΑ-Ωπ°%₀₁₂₃₄₅₆₇₈₉ₙ⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]$/;

function h(tag, className = '', attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  return node;
}

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  if (text !== null) {
    node.textContent = String(text);
  }
  return node;
}

function findMatchingParen(str, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < str.length; i += 1) {
    if (str[i] === '(') depth += 1;
    else if (str[i] === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function astHasFraction(nodes) {
  for (const node of nodes) {
    if (node.type === 'frac') return true;
    if ((node.type === 'paren' || node.type === 'sqrt') && astHasFraction(node.children)) {
      return true;
    }
  }
  return false;
}

function astHasSqrt(nodes) {
  for (const node of nodes) {
    if (node.type === 'sqrt') return true;
    if (node.type === 'paren' && astHasSqrt(node.children)) return true;
    if (node.type === 'frac' && (astHasSqrt(node.num) || astHasSqrt(node.den))) return true;
  }
  return false;
}

function trimAstSpaces(nodes) {
  let start = 0;
  let end = nodes.length;
  while (start < end && nodes[start].type === 'space') start += 1;
  while (end > start && nodes[end - 1].type === 'space') end -= 1;
  return nodes.slice(start, end);
}

function isFractionOperand(node) {
  return (
    node &&
    (node.type === 'atom' ||
      node.type === 'paren' ||
      node.type === 'sqrt' ||
      node.type === 'frac')
  );
}

function unwrapOperandForFraction(node) {
  if (node.type === 'paren') {
    return trimAstSpaces(node.children);
  }
  return [node];
}

/**
 * Parsira matematički izraz iz [[...]] u lagani AST sa štampanim razlomcima,
 * pravim kvadratnim korenima sa nadvučenom potkorenom veličinom i visokim zagradama
 * (čuva jedinice brzine poput km/h).
 */
function parseMathAst(src) {
  const raw = [];
  let i = 0;

  while (i < src.length) {
    const prevCh = i > 0 ? src[i - 1] : '';
    const slice = src.slice(i);

    // Sačuvaj jedinice brzine/stope (npr. km/h, m/s) kao običan tekst
    if (!/[A-Za-zÀ-žА-я]/.test(prevCh)) {
      const unitM = UNIT_RATE_SLASH_REGEX.exec(slice);
      if (unitM) {
        raw.push({ type: 'text', value: unitM[0] });
        i += unitM[0].length;
        continue;
      }
    }

    // Kvadratni koren sa zagradom: √(...) — crta korena obuhvata celu potkorenu veličinu bez suvišnih zagrada
    if (src[i] === '√' && src[i + 1] === '(') {
      const closeIdx = findMatchingParen(src, i + 1);
      if (closeIdx !== -1) {
        const inner = parseMathAst(src.slice(i + 2, closeIdx));
        raw.push({ type: 'sqrt', children: inner, atomic: false });
        i = closeIdx + 1;
        continue;
      }
    }

    // Atomski kvadratni koren: √64, √0,25, √3, √a, √b, √N, √x₁, √a²
    if (src[i] === '√') {
      const rest = src.slice(i + 1);
      const numM = /^[0-9]+(?:,[0-9]+)?[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]*/.exec(rest);
      if (numM) {
        raw.push({ type: 'sqrt', children: [{ type: 'atom', value: numM[0] }], atomic: true });
        i += 1 + numM[0].length;
        continue;
      }
      const varM = /^[A-Za-zα-ωΑ-Ωπ][₀₁₂₃₄₅₆₇₈₉ₙ]*[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]*/.exec(rest);
      if (varM) {
        raw.push({ type: 'sqrt', children: [{ type: 'atom', value: varM[0] }], atomic: true });
        i += 1 + varM[0].length;
        continue;
      }
    }

    // Zagradna grupa (...)
    if (src[i] === '(') {
      const closeIdx = findMatchingParen(src, i);
      if (closeIdx !== -1) {
        const inner = parseMathAst(src.slice(i + 1, closeIdx));
        raw.push({ type: 'paren', children: inner });
        i = closeIdx + 1;
        continue;
      }
    }

    // Razlomačka crta /
    if (src[i] === '/') {
      raw.push({ type: 'slash' });
      i += 1;
      continue;
    }

    // Razmaci
    if (/\s/.test(src[i])) {
      let j = i + 1;
      while (j < src.length && /\s/.test(src[j])) j += 1;
      raw.push({ type: 'space', value: src.slice(i, j) });
      i = j;
      continue;
    }

    // Eksponent odmah posle zagrade (npr. (a/2)² ili ((a − b)/2)²)
    const prevNode = raw[raw.length - 1];
    if (prevNode && prevNode.type === 'paren' && SUPERSCRIPT_CHAR_REGEX.test(src[i])) {
      let j = i + 1;
      while (j < src.length && SUPERSCRIPT_CHAR_REGEX.test(src[j])) j += 1;
      raw.push({ type: 'sup', value: src.slice(i, j) });
      i = j;
      continue;
    }

    // Kompaktan matematički atom (broj, promenljiva, a², d₁, 360°, 0,8)
    if (MATH_ATOM_CHAR_REGEX.test(src[i])) {
      let j = i;
      while (j < src.length) {
        const ch = src[j];
        if (MATH_ATOM_CHAR_REGEX.test(ch)) {
          j += 1;
          continue;
        }
        // Decimalni zarez samo između cifara (npr. 0,8)
        if (ch === ',' && j > i && j + 1 < src.length && /\d/.test(src[j - 1]) && /\d/.test(src[j + 1])) {
          j += 1;
          continue;
        }
        break;
      }
      if (j > i) {
        raw.push({ type: 'atom', value: src.slice(i, j) });
        i = j;
        continue;
      }
    }

    // Operatori i ostali znaci (+, −, ·, :, =, <, >, ≈, ...)
    raw.push({ type: 'op', value: src[i] });
    i += 1;
  }

  // Pretvori operand / operand u čvor { type: 'frac', num, den }
  const collapsed = [];
  for (let idx = 0; idx < raw.length; idx += 1) {
    const cur = raw[idx];
    if (cur.type !== 'slash') {
      collapsed.push(cur);
      continue;
    }

    // Nađi levi operand (uz preskakanje najviše jednog razmaka ispred /)
    let leftIdx = collapsed.length - 1;
    let skippedLeftSpace = null;
    if (leftIdx >= 0 && collapsed[leftIdx].type === 'space') {
      skippedLeftSpace = collapsed[leftIdx];
      leftIdx -= 1;
    }
    const leftNode = leftIdx >= 0 ? collapsed[leftIdx] : null;

    // Nađi desni operand (uz preskakanje najviše jednog razmaka posle / i opcionog unarnog minusa npr. a / −6)
    let rightIdx = idx + 1;
    if (rightIdx < raw.length && raw[rightIdx].type === 'space') {
      rightIdx += 1;
    }
    let rightUnarySign = null;
    if (
      rightIdx + 1 < raw.length &&
      raw[rightIdx].type === 'op' &&
      (raw[rightIdx].value === '−' || raw[rightIdx].value === '-') &&
      isFractionOperand(raw[rightIdx + 1])
    ) {
      rightUnarySign = raw[rightIdx];
      rightIdx += 1;
    }
    const rightNode = rightIdx < raw.length ? raw[rightIdx] : null;

    if (isFractionOperand(leftNode) && isFractionOperand(rightNode)) {
      if (skippedLeftSpace) collapsed.pop();
      collapsed.pop(); // ukloni leftNode

      // Poseban slučaj implicitnog množenja neposredno ispred zagrade ili korena: n(n − 3)/2, a√3/2
      let numNodes;
      if (
        (leftNode.type === 'paren' || leftNode.type === 'sqrt') &&
        collapsed.length > 0 &&
        collapsed[collapsed.length - 1].type === 'atom'
      ) {
        const coeffAtom = collapsed.pop();
        numNodes = [coeffAtom, leftNode];
      } else {
        numNodes = unwrapOperandForFraction(leftNode);
      }

      const denNodes = rightUnarySign
        ? [rightUnarySign, ...unwrapOperandForFraction(rightNode)]
        : unwrapOperandForFraction(rightNode);
      collapsed.push({ type: 'frac', num: numNodes, den: denNodes });
      idx = rightIdx;
    } else {
      collapsed.push({ type: 'op', value: '/' });
    }
  }

  // Ukloni suvišne spoljašnje zagrade oko samostalnog pozitivnog razlomka
  // (npr. (5/100) · 200 -> 5/100 · 200, ali ZADRŽI kod (a/2)² i ((a − b)/2)²)
  const cleaned = [];
  for (let idx = 0; idx < collapsed.length; idx += 1) {
    const node = collapsed[idx];
    const nextNode = collapsed[idx + 1];
    if (node.type === 'paren' && (!nextNode || nextNode.type !== 'sup')) {
      const trimmedInner = trimAstSpaces(node.children);
      if (trimmedInner.length === 1 && trimmedInner[0].type === 'frac') {
        cleaned.push(trimmedInner[0]);
        continue;
      }
    }
    cleaned.push(node);
  }

  return cleaned;
}

function buildMathSqrtEl(node) {
  const isTall = astHasFraction(node.children);
  const wrap = h('span', isTall ? 'math-sqrt math-sqrt--tall' : 'math-sqrt');
  const radicalSvg = svgEl('svg', {
    class: 'math-sqrt-svg',
    viewBox: isTall ? '0 0 14 36' : '0 0 13 24',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    focusable: 'false'
  });
  radicalSvg.appendChild(
    svgEl('polyline', {
      points: isTall
        ? '0.7,21.5 3.4,19.8 6.8,34.4 13.3,0.75 14.5,0.75'
        : '0.6,13.5 3.1,12.0 6.2,22.5 12.2,0.9 13.5,0.9',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.65',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'vector-effect': 'non-scaling-stroke'
    })
  );

  const srOpen = h('span', 'sr-only');
  srOpen.textContent = node.atomic ? '√' : '√(';
  const rad = h('span', 'math-sqrt-radicand');
  appendMathAstNodes(rad, node.children);

  if (node.atomic) {
    wrap.append(radicalSvg, srOpen, rad);
  } else {
    const srClose = h('span', 'sr-only');
    srClose.textContent = ')';
    wrap.append(radicalSvg, srOpen, rad, srClose);
  }
  return wrap;
}

function appendMathAstNodes(parent, nodes) {
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    const prev = i > 0 ? nodes[i - 1] : null;
    const isUnaryMinus =
      node.type === 'op' &&
      (node.value === '−' || node.value === '-') &&
      (!prev || prev.type === 'space' || prev.type === 'op');

    // Priveži unarni minus i/ili koeficijent neposredno uz koren (npr. −√7, −2√3, a²√3)
    if (isUnaryMinus && nodes[i + 1] && nodes[i + 1].type === 'sqrt') {
      const term = h('span', 'math-sqrt-term');
      term.append(document.createTextNode(node.value), buildMathSqrtEl(nodes[i + 1]));
      parent.appendChild(term);
      i += 1;
      continue;
    }
    if (
      isUnaryMinus &&
      nodes[i + 1] &&
      nodes[i + 1].type === 'atom' &&
      nodes[i + 2] &&
      nodes[i + 2].type === 'sqrt'
    ) {
      const term = h('span', 'math-sqrt-term');
      term.append(
        document.createTextNode(`${node.value}${nodes[i + 1].value}`),
        buildMathSqrtEl(nodes[i + 2])
      );
      parent.appendChild(term);
      i += 2;
      continue;
    }
    if (node.type === 'atom' && nodes[i + 1] && nodes[i + 1].type === 'sqrt') {
      const term = h('span', 'math-sqrt-term');
      term.append(document.createTextNode(node.value), buildMathSqrtEl(nodes[i + 1]));
      parent.appendChild(term);
      i += 1;
      continue;
    }

    if (node.type === 'frac') {
      const frac = h('span', 'math-frac');
      const num = h('span', 'math-frac-num');
      appendMathAstNodes(num, node.num);
      const srSlash = h('span', 'sr-only');
      srSlash.textContent = '/';
      const den = h('span', 'math-frac-den');
      appendMathAstNodes(den, node.den);
      frac.append(num, srSlash, den);
      parent.appendChild(frac);
    } else if (node.type === 'sqrt') {
      parent.appendChild(buildMathSqrtEl(node));
    } else if (node.type === 'paren') {
      if (astHasFraction(node.children)) {
        const group = h('span', 'math-paren-group');
        const openP = h('span', 'math-paren');
        openP.textContent = '(';
        const inner = h('span', 'math-paren-inner');
        appendMathAstNodes(inner, node.children);
        const closeP = h('span', 'math-paren');
        closeP.textContent = ')';
        group.append(openP, inner, closeP);
        // Ako odmah sledi eksponent (npr. (a/2)²), prilepi ga uz grupu da se ne prelomi
        if (nodes[i + 1] && nodes[i + 1].type === 'sup') {
          const sup = h('span', 'math-sup');
          sup.textContent = nodes[i + 1].value;
          group.appendChild(sup);
          i += 1;
        }
        parent.appendChild(group);
      } else {
        parent.appendChild(document.createTextNode('('));
        appendMathAstNodes(parent, node.children);
        parent.appendChild(document.createTextNode(')'));
      }
    } else if (node.type === 'sup') {
      parent.appendChild(document.createTextNode(node.value));
    } else {
      parent.appendChild(document.createTextNode(node.value));
    }
  }
}

/**
 * Renderuje bogat tekst sa [[...]] matematičkim tokenima.
 * Sve razlomke (samostalne, u složenim izrazima, jednačinama, formulama i pod korenom)
 * prikazuje kao prave vertikalne školske razlomke, a sve kvadratne korene sa pravom
 * koren-crtom iznad cele potkorene veličine.
 */
export function renderPracticeRichText(container, text, script = 'latn', options = {}) {
  container.replaceChildren();
  let source = typeof text === 'string' ? text : '';

  // Za prikaz tačnog/korisničkog odgovora bez [[...]] (npr. "2/3", "y = −1/2·x + 2", "√17")
  if (
    options &&
    options.autoWrapMath &&
    source &&
    !source.includes('[[') &&
    (/\d\s*\/\s*\d/.test(source) || source.includes('√')) &&
    !UNIT_RATE_SLASH_REGEX.test(source.trim())
  ) {
    source = `[[${source}]]`;
  }

  const segments = parseRichSegments(source);

  for (const seg of segments) {
    if (seg.type === 'math') {
      const trimmed = seg.value.trim();
      const fracMatch = PURE_FRACTION_REGEX.exec(trimmed);

      if (fracMatch) {
        const wrapper = h('span', 'math-token math-token--frac', { translate: 'no' });
        if (fracMatch[1]) {
          const sign = h('span', 'math-frac-sign');
          sign.textContent = '−';
          wrapper.appendChild(sign);
        }
        const frac = h('span', 'math-frac');
        const num = h('span', 'math-frac-num');
        num.textContent = fracMatch[2];
        const srSlash = h('span', 'sr-only');
        srSlash.textContent = '/';
        const den = h('span', 'math-frac-den');
        den.textContent = fracMatch[3];
        frac.append(num, srSlash, den);
        wrapper.appendChild(frac);
        container.appendChild(wrapper);
      } else if (seg.value.includes('/') || seg.value.includes('√')) {
        const ast = parseMathAst(seg.value);
        if (astHasFraction(ast) || astHasSqrt(ast)) {
          const exprSpan = h('span', 'math-token math-token--expr', { translate: 'no' });
          appendMathAstNodes(exprSpan, ast);
          container.appendChild(exprSpan);
        } else {
          const span = h('span', 'math-token', { translate: 'no' });
          span.textContent = seg.value;
          container.appendChild(span);
        }
      } else {
        const span = h('span', 'math-token', { translate: 'no' });
        span.textContent = seg.value;
        container.appendChild(span);
      }
    } else {
      const converted = t(seg.value, script);
      container.appendChild(document.createTextNode(converted));
    }
  }
}

/**
 * Formatira ceo broj na brojevnoj pravoj sa pravim minusom (−).
 */
function formatAxisInteger(n) {
  if (n === 0) return '0';
  return n < 0 ? `−${Math.abs(n)}` : String(n);
}

/**
 * Ručno stilizovana SVG brojevna prava za vizuelne zadatke (createElementNS).
 */
function buildNumberLineSvg(visual, script) {
  const min = Number(visual.min);
  const max = Number(visual.max);
  const subdivisions = Math.max(1, Math.floor(Number(visual.subdivisions) || 1));
  const pointValue = Number(visual.pointValue);
  const pointLabel = typeof visual.pointLabel === 'string' && visual.pointLabel ? visual.pointLabel : 'A';

  const width = 640;
  const height = 132;
  const padLeft = 44;
  const padRight = 64;
  const trackWidth = width - padLeft - padRight;
  const axisY = 76;
  const span = max - min || 1;

  const xFor = (val) => padLeft + ((val - min) / span) * trackWidth;

  const ariaLabel = `${t(UI_STRINGS.practice.numberLineAriaPrefix, script)} ${formatAxisInteger(min)} ${t(UI_STRINGS.practice.numberLineAriaTo, script)} ${formatAxisInteger(max)} ${t(UI_STRINGS.practice.numberLineAriaPoint, script)} ${pointLabel}.`;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-number-line-svg',
    role: 'img',
    'aria-label': ariaLabel
  });

  // Suptilna papir-podloga unutar SVG-a
  svg.appendChild(
    svgEl('rect', {
      x: 2,
      y: 2,
      width: width - 4,
      height: height - 4,
      rx: 10,
      fill: '#FFFDF8',
      stroke: '#DDD4C3',
      'stroke-width': 1.5
    })
  );

  // Horizontalna tuš-linija ose sa strelicom na desnom kraju
  const lineStartX = padLeft - 22;
  const lineEndX = width - padRight + 32;
  svg.appendChild(
    svgEl('line', {
      x1: lineStartX,
      y1: axisY,
      x2: lineEndX,
      y2: axisY,
      stroke: '#182026',
      'stroke-width': 2.2,
      'stroke-linecap': 'round'
    })
  );

  // Strelica na desnom kraju
  svg.appendChild(
    svgEl('polyline', {
      points: `${lineEndX - 10},${axisY - 6} ${lineEndX},${axisY} ${lineEndX - 10},${axisY + 6}`,
      fill: 'none',
      stroke: '#182026',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );

  // Manji ravnomerni podeoci (polovine / četvrtine)
  if (subdivisions > 1) {
    for (let i = min; i < max; i += 1) {
      for (let s = 1; s < subdivisions; s += 1) {
        const sx = xFor(i + s / subdivisions);
        svg.appendChild(
          svgEl('line', {
            x1: sx.toFixed(2),
            y1: axisY - 6,
            x2: sx.toFixed(2),
            y2: axisY + 6,
            stroke: '#636F7A',
            'stroke-width': 1.6,
            'stroke-linecap': 'round'
          })
        );
      }
    }
  }

  // Glavni podeoci za cele brojeve od min do max
  for (let i = min; i <= max; i += 1) {
    const x = xFor(i);
    const isZero = i === 0;

    if (isZero) {
      // Blago istaknuta nula
      svg.appendChild(
        svgEl('rect', {
          x: (x - 14).toFixed(2),
          y: axisY + 15,
          width: 28,
          height: 24,
          rx: 5,
          fill: '#E6F0FF',
          stroke: '#1D56B8',
          'stroke-width': 1.4
        })
      );
    }

    svg.appendChild(
      svgEl('line', {
        x1: x.toFixed(2),
        y1: isZero ? axisY - 14 : axisY - 10,
        x2: x.toFixed(2),
        y2: isZero ? axisY + 14 : axisY + 10,
        stroke: isZero ? '#1D56B8' : '#182026',
        'stroke-width': isZero ? 2.8 : 2.2,
        'stroke-linecap': 'round'
      })
    );

    svg.appendChild(
      svgEl(
        'text',
        {
          x: x.toFixed(2),
          y: axisY + 32,
          'text-anchor': 'middle',
          fill: isZero ? '#174391' : '#182026',
          'font-family': 'IBM Plex Mono, monospace',
          'font-size': isZero ? 16 : 15,
          'font-weight': 700
        },
        formatAxisInteger(i)
      )
    );
  }

  // Precizno pozicionirana tačka A (pointValue)
  const px = xFor(pointValue);

  // Kratka vodilja od oznake do tačke
  svg.appendChild(
    svgEl('line', {
      x1: px.toFixed(2),
      y1: axisY - 22,
      x2: px.toFixed(2),
      y2: axisY - 9,
      stroke: '#C8432E',
      'stroke-width': 1.8,
      'stroke-dasharray': '2.5 2.5',
      'stroke-linecap': 'round'
    })
  );

  // Oznaka tačke u malom papir-pečatu iznad tačke
  svg.appendChild(
    svgEl('rect', {
      x: (px - 15).toFixed(2),
      y: axisY - 52,
      width: 30,
      height: 27,
      rx: 6,
      fill: '#FCEAE6',
      stroke: '#182026',
      'stroke-width': 2
    })
  );

  svg.appendChild(
    svgEl(
      'text',
      {
        x: px.toFixed(2),
        y: axisY - 33,
        'text-anchor': 'middle',
        fill: '#9E3120',
        'font-family': 'Bitter, Georgia, serif',
        'font-size': 16,
        'font-weight': 800
      },
      pointLabel
    )
  );

  // Jarki tuš-kružić sa tamnim okvirom i belim centrom
  svg.appendChild(
    svgEl('circle', {
      cx: px.toFixed(2),
      cy: axisY,
      r: 8,
      fill: '#C8432E',
      stroke: '#182026',
      'stroke-width': 2.2
    })
  );

  svg.appendChild(
    svgEl('circle', {
      cx: px.toFixed(2),
      cy: axisY,
      r: 2.7,
      fill: '#FFFDF8'
    })
  );

  return svg;
}

/**
 * Ručno stilizovana SVG brojevna prava za skup rešenja linearne nejednačine
 * (osenčeni poluprava + pun kružić za ≤/≥ ili prazan kružić za </>).
 */
function buildInequalityLineSvg(visual, script) {
  const min = Number(visual.min);
  const max = Number(visual.max);
  const boundary = Number(visual.boundary);
  const direction = visual.direction === 'left' ? 'left' : 'right';
  const inclusive = Boolean(visual.inclusive);

  const width = 640;
  const height = 132;
  const padLeft = 44;
  const padRight = 64;
  const trackWidth = width - padLeft - padRight;
  const axisY = 78;
  const span = max - min || 1;
  const xFor = (val) => padLeft + ((val - min) / span) * trackWidth;

  const dirText = direction === 'left' ? 'ulevo od' : 'udesno od';
  const incText = inclusive ? 'uključujući granicu (pun kružić)' : 'bez granice (prazan kružić)';
  const ariaLabel = t(
    `Brojevna prava od ${formatAxisInteger(min)} do ${formatAxisInteger(max)}, osenčena ${dirText} ${formatAxisInteger(boundary)}, ${incText}.`,
    script
  );

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-number-line-svg',
    role: 'img',
    'aria-label': ariaLabel
  });

  // Papir-podloga
  svg.appendChild(
    svgEl('rect', {
      x: 2,
      y: 2,
      width: width - 4,
      height: height - 4,
      rx: 10,
      fill: '#FFFDF8',
      stroke: '#DDD4C3',
      'stroke-width': 1.5
    })
  );

  const lineStartX = padLeft - 22;
  const lineEndX = width - padRight + 32;
  const bx = xFor(boundary);
  const shadeStart = direction === 'left' ? lineStartX + 4 : bx;
  const shadeEnd = direction === 'left' ? bx : lineEndX - 10;
  const shadeW = Math.max(0, shadeEnd - shadeStart);

  // Osenčeni pojas iznad brojevne prave sa dijagonalnim šrafurama (autentičan školski prikaz)
  if (shadeW > 0) {
    svg.appendChild(
      svgEl('rect', {
        x: shadeStart.toFixed(2),
        y: (axisY - 26).toFixed(2),
        width: shadeW.toFixed(2),
        height: 26,
        fill: '#FCEAE6',
        'fill-opacity': 0.85
      })
    );
    const hatchStep = 12;
    for (let hx = shadeStart + 6; hx < shadeEnd - 4; hx += hatchStep) {
      svg.appendChild(
        svgEl('line', {
          x1: hx.toFixed(2),
          y1: axisY.toFixed(2),
          x2: Math.min(shadeEnd, hx + 10).toFixed(2),
          y2: (axisY - 24).toFixed(2),
          stroke: '#C8432E',
          'stroke-opacity': 0.45,
          'stroke-width': 1.5,
          'stroke-linecap': 'round'
        })
      );
    }
    svg.appendChild(
      svgEl('line', {
        x1: shadeStart.toFixed(2),
        y1: (axisY - 26).toFixed(2),
        x2: shadeEnd.toFixed(2),
        y2: (axisY - 26).toFixed(2),
        stroke: '#C8432E',
        'stroke-width': 1.6,
        'stroke-dasharray': '5 4'
      })
    );
  }

  // Osnovna horizontalna tuš-linija ose
  svg.appendChild(
    svgEl('line', {
      x1: lineStartX,
      y1: axisY,
      x2: lineEndX,
      y2: axisY,
      stroke: '#182026',
      'stroke-width': 2.2,
      'stroke-linecap': 'round'
    })
  );

  // Strelica ose na desnom kraju
  svg.appendChild(
    svgEl('polyline', {
      points: `${lineEndX - 10},${axisY - 6} ${lineEndX},${axisY} ${lineEndX - 10},${axisY + 6}`,
      fill: 'none',
      stroke: '#182026',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );

  // Podeoci i celi brojevi
  for (let i = min; i <= max; i += 1) {
    const x = xFor(i);
    const isZero = i === 0;
    const isBound = i === boundary;

    if (isZero) {
      svg.appendChild(
        svgEl('rect', {
          x: (x - 14).toFixed(2),
          y: axisY + 15,
          width: 28,
          height: 24,
          rx: 5,
          fill: '#E6F0FF',
          stroke: '#1D56B8',
          'stroke-width': 1.4
        })
      );
    }

    svg.appendChild(
      svgEl('line', {
        x1: x.toFixed(2),
        y1: isZero ? axisY - 13 : axisY - 9,
        x2: x.toFixed(2),
        y2: isZero ? axisY + 13 : axisY + 9,
        stroke: isZero ? '#1D56B8' : '#182026',
        'stroke-width': isZero ? 2.6 : 2,
        'stroke-linecap': 'round'
      })
    );

    svg.appendChild(
      svgEl(
        'text',
        {
          x: x.toFixed(2),
          y: axisY + 32,
          'text-anchor': 'middle',
          fill: isBound ? '#9E3120' : isZero ? '#174391' : '#182026',
          'font-family': 'IBM Plex Mono, monospace',
          'font-size': isBound || isZero ? 16 : 15,
          'font-weight': 700
        },
        formatAxisInteger(i)
      )
    );
  }

  // Istaknuti crveni poluprava po osi
  svg.appendChild(
    svgEl('line', {
      x1: shadeStart.toFixed(2),
      y1: axisY,
      x2: shadeEnd.toFixed(2),
      y2: axisY,
      stroke: '#C8432E',
      'stroke-width': 4.2,
      'stroke-linecap': 'round'
    })
  );

  // Vertikalni granični oslonac do visine šrafure
  svg.appendChild(
    svgEl('line', {
      x1: bx.toFixed(2),
      y1: axisY,
      x2: bx.toFixed(2),
      y2: (axisY - 26).toFixed(2),
      stroke: '#C8432E',
      'stroke-width': 2.2,
      'stroke-linecap': 'round'
    })
  );

  // Pun (≤/≥) ili prazan (</>) granični kružić
  svg.appendChild(
    svgEl('circle', {
      cx: bx.toFixed(2),
      cy: axisY,
      r: 8,
      fill: inclusive ? '#C8432E' : '#FFFDF8',
      stroke: inclusive ? '#182026' : '#C8432E',
      'stroke-width': inclusive ? 2.4 : 3.2
    })
  );

  return svg;
}

/**
 * Određuje pametan pomeraj oznake tačke u koordinatnom sistemu
 * tako da oznaka nikad ne preklapa ose ni brojeve na osama.
 */
function getCoordLabelOffset(vx, vy) {
  if (vy === 0 && vx !== 0) {
    // Tačka na x-osi: brojevi su ispod ose, pa oznaka ide iznad
    return { dx: 0, dy: -20 };
  }
  if (vx === 0 && vy !== 0) {
    // Tačka na y-osi: brojevi su levo od ose, pa oznaka ide desno
    return { dx: 20, dy: 0 };
  }
  if (vx === 0 && vy === 0) {
    return { dx: 18, dy: -18 };
  }
  // Tačka u kvadrantu: dijagonalno od koordinatnog početka (dalje od obe ose)
  return {
    dx: vx > 0 ? 16 : -16,
    dy: vy > 0 ? -16 : 16
  };
}

/**
 * Ručno stilizovan pravougli koordinatni sistem (createElementNS, 1:1 odnos osa,
 * srpska školska konvencija sa strelicama isključivo na pozitivnim smerovima).
 */
function buildCoordinatePlaneSvg(visual, script, showSolution = false) {
  const minX = Number.isFinite(Number(visual.minX)) ? Number(visual.minX) : -6;
  const maxX = Number.isFinite(Number(visual.maxX)) ? Number(visual.maxX) : 6;
  const minY = Number.isFinite(Number(visual.minY)) ? Number(visual.minY) : -6;
  const maxY = Number.isFinite(Number(visual.maxY)) ? Number(visual.maxY) : 6;
  const points = Array.isArray(visual.points) ? visual.points : [];
  const line = visual.line && typeof visual.line === 'object' ? visual.line : null;
  const linePoints = Array.isArray(visual.linePoints) ? visual.linePoints : [];
  const projection =
    showSolution && visual.solutionProjection && typeof visual.solutionProjection === 'object'
      ? visual.solutionProjection
      : null;

  const size = 420;
  const pad = 36;
  const plotSize = size - pad * 2; // 348px za tačan 1:1 kvadrat
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const unitPx = plotSize / Math.max(spanX, spanY);
  const gridW = spanX * unitPx;
  const gridH = spanY * unitPx;
  const originLeft = (size - gridW) / 2;
  const originTop = (size - gridH) / 2;

  const xFor = (vx) => originLeft + (vx - minX) * unitPx;
  const yFor = (vy) => originTop + (maxY - vy) * unitPx;
  const axisX = xFor(0);
  const axisY = yFor(0);

  // Opisni aria-label na izabranom pismu
  const ariaParts = [t(UI_STRINGS.practice.coordinatePlaneAria, script)];
  if (points.length > 0) {
    const labels = points
      .map((p) => (typeof p.label === 'string' && p.label ? p.label : ''))
      .filter(Boolean);
    if (labels.length > 0) {
      ariaParts.push(labels.join(', '));
    }
  }
  const ariaLabel = `${ariaParts.join(' — ')}.`;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${size} ${size}`,
    class: 'practice-coord-svg',
    role: 'img',
    'aria-label': ariaLabel
  });

  // 1. Topla papir-podloga u stilu radne sveske
  svg.appendChild(
    svgEl('rect', {
      x: 2,
      y: 2,
      width: size - 4,
      height: size - 4,
      rx: 12,
      fill: '#FFFDF8',
      stroke: '#DDD4C3',
      'stroke-width': 1.5
    })
  );

  // 2. Celobrojna kvadratna mreža (1:1)
  const gridGroup = svgEl('g', { 'aria-hidden': 'true' });
  for (let gx = Math.ceil(minX); gx <= Math.floor(maxX); gx += 1) {
    const px = xFor(gx);
    gridGroup.appendChild(
      svgEl('line', {
        x1: px.toFixed(2),
        y1: originTop.toFixed(2),
        x2: px.toFixed(2),
        y2: (originTop + gridH).toFixed(2),
        stroke: '#E3DAC7',
        'stroke-width': 1
      })
    );
  }
  for (let gy = Math.ceil(minY); gy <= Math.floor(maxY); gy += 1) {
    const py = yFor(gy);
    gridGroup.appendChild(
      svgEl('line', {
        x1: originLeft.toFixed(2),
        y1: py.toFixed(2),
        x2: (originLeft + gridW).toFixed(2),
        y2: py.toFixed(2),
        stroke: '#E3DAC7',
        'stroke-width': 1
      })
    );
  }
  svg.appendChild(gridGroup);

  // 3. Koordinatne ose po srpskoj školskoj konvenciji (strelice SAMO na pozitivnim smerovima)
  const axesGroup = svgEl('g', { 'aria-hidden': 'true' });

  const xAxisStart = originLeft - 8;
  const xAxisEnd = originLeft + gridW + 14;
  const yAxisBottom = originTop + gridH + 8;
  const yAxisTop = originTop - 14;

  // x-osa
  if (minY <= 0 && maxY >= 0) {
    axesGroup.appendChild(
      svgEl('line', {
        x1: xAxisStart.toFixed(2),
        y1: axisY.toFixed(2),
        x2: xAxisEnd.toFixed(2),
        y2: axisY.toFixed(2),
        stroke: '#182026',
        'stroke-width': 2,
        'stroke-linecap': 'round'
      })
    );
    // Strelica nadesno (pozitivan smer x)
    axesGroup.appendChild(
      svgEl('polyline', {
        points: `${(xAxisEnd - 9).toFixed(2)},${(axisY - 5).toFixed(2)} ${xAxisEnd.toFixed(2)},${axisY.toFixed(2)} ${(xAxisEnd - 9).toFixed(2)},${(axisY + 5).toFixed(2)}`,
        fill: 'none',
        stroke: '#182026',
        'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    );
    // Kurzivno x pored strelice
    axesGroup.appendChild(
      svgEl(
        'text',
        {
          x: (xAxisEnd - 2).toFixed(2),
          y: (axisY + 18).toFixed(2),
          'text-anchor': 'end',
          fill: '#182026',
          'font-family': 'Bitter, Georgia, serif',
          'font-style': 'italic',
          'font-size': 16,
          'font-weight': 700
        },
        'x'
      )
    );
  }

  // y-osa
  if (minX <= 0 && maxX >= 0) {
    axesGroup.appendChild(
      svgEl('line', {
        x1: axisX.toFixed(2),
        y1: yAxisBottom.toFixed(2),
        x2: axisX.toFixed(2),
        y2: yAxisTop.toFixed(2),
        stroke: '#182026',
        'stroke-width': 2,
        'stroke-linecap': 'round'
      })
    );
    // Strelica naviše (pozitivan smer y)
    axesGroup.appendChild(
      svgEl('polyline', {
        points: `${(axisX - 5).toFixed(2)},${(yAxisTop + 9).toFixed(2)} ${axisX.toFixed(2)},${yAxisTop.toFixed(2)} ${(axisX + 5).toFixed(2)},${(yAxisTop + 9).toFixed(2)}`,
        fill: 'none',
        stroke: '#182026',
        'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    );
    // Kurzivno y pored strelice
    axesGroup.appendChild(
      svgEl(
        'text',
        {
          x: (axisX + 11).toFixed(2),
          y: (yAxisTop + 9).toFixed(2),
          'text-anchor': 'start',
          fill: '#182026',
          'font-family': 'Bitter, Georgia, serif',
          'font-style': 'italic',
          'font-size': 16,
          'font-weight': 700
        },
        'y'
      )
    );
  }

  // Oznaka koordinatnog početka O (dole-levo bez preklapanja sa brojevima)
  if (minX <= 0 && maxX >= 0 && minY <= 0 && maxY >= 0) {
    axesGroup.appendChild(
      svgEl(
        'text',
        {
          x: (axisX - 7).toFixed(2),
          y: (axisY + 15).toFixed(2),
          'text-anchor': 'end',
          fill: '#3B4650',
          'font-family': 'Bitter, Georgia, serif',
          'font-style': 'italic',
          'font-size': 13,
          'font-weight': 700,
          'paint-order': 'stroke',
          stroke: '#FFFDF8',
          'stroke-width': 3,
          'stroke-linejoin': 'round'
        },
        'O'
      )
    );
  }

  // Podeoci i celobrojni brojevi na x-osi (bez duplirane nule i bez gušenja strelica na krajnjim ivicama)
  if (minY <= 0 && maxY >= 0) {
    for (let ix = Math.ceil(minX); ix <= Math.floor(maxX); ix += 1) {
      if (ix === 0) continue;
      const px = xFor(ix);
      axesGroup.appendChild(
        svgEl('line', {
          x1: px.toFixed(2),
          y1: (axisY - 4).toFixed(2),
          x2: px.toFixed(2),
          y2: (axisY + 4).toFixed(2),
          stroke: '#182026',
          'stroke-width': 1.5,
          'stroke-linecap': 'round'
        })
      );
      if (ix > minX && ix < maxX) {
        axesGroup.appendChild(
          svgEl(
            'text',
            {
              x: px.toFixed(2),
              y: (axisY + 17).toFixed(2),
              'text-anchor': 'middle',
              fill: '#3B4650',
              'font-family': 'IBM Plex Mono, monospace',
              'font-size': 11.5,
              'font-weight': 600,
              'paint-order': 'stroke',
              stroke: '#FFFDF8',
              'stroke-width': 3,
              'stroke-linejoin': 'round'
            },
            formatAxisInteger(ix)
          )
        );
      }
    }
  }

  // Podeoci i celobrojni brojevi na y-osi
  if (minX <= 0 && maxX >= 0) {
    for (let iy = Math.ceil(minY); iy <= Math.floor(maxY); iy += 1) {
      if (iy === 0) continue;
      const py = yFor(iy);
      axesGroup.appendChild(
        svgEl('line', {
          x1: (axisX - 4).toFixed(2),
          y1: py.toFixed(2),
          x2: (axisX + 4).toFixed(2),
          y2: py.toFixed(2),
          stroke: '#182026',
          'stroke-width': 1.5,
          'stroke-linecap': 'round'
        })
      );
      if (iy > minY && iy < maxY) {
        axesGroup.appendChild(
          svgEl(
            'text',
            {
              x: (axisX - 8).toFixed(2),
              y: (py + 4).toFixed(2),
              'text-anchor': 'end',
              fill: '#3B4650',
              'font-family': 'IBM Plex Mono, monospace',
              'font-size': 11.5,
              'font-weight': 600,
              'paint-order': 'stroke',
              stroke: '#FFFDF8',
              'stroke-width': 3,
              'stroke-linejoin': 'round'
            },
            formatAxisInteger(iy)
          )
        );
      }
    }
  }

  svg.appendChild(axesGroup);

  // 4. Prava ili više pravih (grafici linearnih funkcija) + celobrojni čvorovi
  const multiLines = Array.isArray(visual.lines) ? visual.lines : [];
  if (line || multiLines.length > 0) {
    const lineGroup = svgEl('g', { 'aria-hidden': 'true' });
    const DEFAULT_LINE_COLORS = ['#C8432E', '#1F5B8C', '#1A7557'];
    const allLines = line ? [{ ...line, color: line.color || '#C8432E', points: linePoints }] : [];
    multiLines.forEach((ln, idx) => {
      if (ln && typeof ln === 'object') {
        allLines.push({
          ...ln,
          color: ln.color || DEFAULT_LINE_COLORS[idx % DEFAULT_LINE_COLORS.length],
          points: Array.isArray(ln.points) ? ln.points : []
        });
      }
    });

    for (const ln of allLines) {
      const lx1 = xFor(Number(ln.x1));
      const ly1 = yFor(Number(ln.y1));
      const lx2 = xFor(Number(ln.x2));
      const ly2 = yFor(Number(ln.y2));
      lineGroup.appendChild(
        svgEl('line', {
          x1: lx1.toFixed(2),
          y1: ly1.toFixed(2),
          x2: lx2.toFixed(2),
          y2: ly2.toFixed(2),
          stroke: ln.color,
          'stroke-width': 2.6,
          'stroke-linecap': 'round',
          ...(ln.dashed ? { 'stroke-dasharray': '6 4' } : {})
        })
      );

      for (const lp of ln.points) {
        lineGroup.appendChild(
          svgEl('circle', {
            cx: xFor(Number(lp.x)).toFixed(2),
            cy: yFor(Number(lp.y)).toFixed(2),
            r: 2.8,
            fill: ln.color,
            stroke: '#FFFDF8',
            'stroke-width': 1.2
          })
        );
      }

      if (ln.label && Number.isFinite(Number(ln.labelX)) && Number.isFinite(Number(ln.labelY))) {
        lineGroup.appendChild(
          svgEl(
            'text',
            {
              x: xFor(Number(ln.labelX)).toFixed(2),
              y: yFor(Number(ln.labelY)).toFixed(2),
              'text-anchor': 'middle',
              fill: ln.color,
              'font-family': 'Bitter, Georgia, serif',
              'font-style': 'italic',
              'font-size': 15,
              'font-weight': 700,
              'paint-order': 'stroke',
              stroke: '#FFFDF8',
              'stroke-width': 4,
              'stroke-linejoin': 'round'
            },
            ln.label
          )
        );
      }
    }

    svg.appendChild(lineGroup);
  }

  // 5. Projekcione linije za vizuelno rešenje (posle provere odgovora)
  if (projection) {
    const px = xFor(Number(projection.x));
    const py = yFor(Number(projection.y));
    const projGroup = svgEl('g', { 'aria-hidden': 'true' });

    if (Number(projection.y) !== 0 && minY <= 0 && maxY >= 0) {
      projGroup.appendChild(
        svgEl('line', {
          x1: px.toFixed(2),
          y1: py.toFixed(2),
          x2: px.toFixed(2),
          y2: axisY.toFixed(2),
          stroke: '#1A7557',
          'stroke-width': 2,
          'stroke-dasharray': '4 4',
          'stroke-linecap': 'round'
        })
      );
      projGroup.appendChild(
        svgEl('circle', {
          cx: px.toFixed(2),
          cy: axisY.toFixed(2),
          r: 3.2,
          fill: '#1A7557'
        })
      );
    }

    if (Number(projection.x) !== 0 && minX <= 0 && maxX >= 0) {
      projGroup.appendChild(
        svgEl('line', {
          x1: px.toFixed(2),
          y1: py.toFixed(2),
          x2: axisX.toFixed(2),
          y2: py.toFixed(2),
          stroke: '#1A7557',
          'stroke-width': 2,
          'stroke-dasharray': '4 4',
          'stroke-linecap': 'round'
        })
      );
      projGroup.appendChild(
        svgEl('circle', {
          cx: axisX.toFixed(2),
          cy: py.toFixed(2),
          r: 3.2,
          fill: '#1A7557'
        })
      );
    }

    svg.appendChild(projGroup);
  }

  // 6. Ucrtane tačke i pametni čitljivi bedževi za slova (A, B, C, D, M)
  const isSinglePoint = points.length === 1;
  const pointsGroup = svgEl('g', { 'aria-hidden': 'true' });

  for (const pt of points) {
    const vx = Number(pt.x);
    const vy = Number(pt.y);
    const px = xFor(vx);
    const py = yFor(vy);

    pointsGroup.appendChild(
      svgEl('circle', {
        cx: px.toFixed(2),
        cy: py.toFixed(2),
        r: 5.5,
        fill: isSinglePoint ? '#C8432E' : '#182026',
        stroke: '#FFFDF8',
        'stroke-width': 2
      })
    );

    if (typeof pt.label === 'string' && pt.label) {
      const { dx, dy } = getCoordLabelOffset(vx, vy);
      const badgeW = 20;
      const badgeH = 20;
      const bx = Math.max(16, Math.min(size - 16, px + dx));
      const by = Math.max(16, Math.min(size - 16, py + dy));

      pointsGroup.appendChild(
        svgEl('rect', {
          x: (bx - badgeW / 2).toFixed(2),
          y: (by - badgeH / 2).toFixed(2),
          width: badgeW,
          height: badgeH,
          rx: 5,
          fill: '#FFFDF8',
          'fill-opacity': 0.94,
          stroke: '#182026',
          'stroke-width': 1.4
        })
      );

      pointsGroup.appendChild(
        svgEl(
          'text',
          {
            x: bx.toFixed(2),
            y: (by + 4.5).toFixed(2),
            'text-anchor': 'middle',
            fill: isSinglePoint ? '#9E3120' : '#182026',
            'font-family': 'Bitter, Georgia, serif',
            'font-size': 12.5,
            'font-weight': 800
          },
          pt.label
        )
      );
    }
  }
  svg.appendChild(pointsGroup);

  // 7. Istaknuti zeleni prsten oko tačke rešenja (posle provere odgovora)
  if (projection) {
    const vx = Number(projection.x);
    const vy = Number(projection.y);
    const px = xFor(vx);
    const py = yFor(vy);
    const hasPointAtProjection = points.some(
      (p) => Number(p.x) === vx && Number(p.y) === vy
    );

    const ringGroup = svgEl('g', { 'aria-hidden': 'true' });
    ringGroup.appendChild(
      svgEl('circle', {
        cx: px.toFixed(2),
        cy: py.toFixed(2),
        r: 11.5,
        fill: 'rgba(26, 117, 87, 0.16)',
        stroke: '#1A7557',
        'stroke-width': 2.3
      })
    );

    if (!hasPointAtProjection) {
      ringGroup.appendChild(
        svgEl('circle', {
          cx: px.toFixed(2),
          cy: py.toFixed(2),
          r: 5,
          fill: '#1A7557',
          stroke: '#FFFDF8',
          'stroke-width': 1.8
        })
      );
    }

    svg.appendChild(ringGroup);
  }

  return svg;
}

/**
 * Ručno stilizovan linijski grafikon (prvi kvadrant, createElementNS)
 * za čitanje vrednosti, maksimuma/minimuma i intervala rasta/opadanja.
 */
function buildLineChartSvg(visual, script, showSolution = false) {
  const xTicks = Array.isArray(visual.xTicks) ? visual.xTicks.map(Number) : [];
  const points = Array.isArray(visual.points) ? visual.points : [];
  const yMin = Number.isFinite(Number(visual.yMin)) ? Number(visual.yMin) : 0;
  const yMax = Number.isFinite(Number(visual.yMax)) ? Number(visual.yMax) : 24;
  const yStep = Math.max(1, Number(visual.yStep) || 2);

  const xLabelText = t(visual.xLabel || '', script);
  const yLabelText = t(visual.yLabel || '', script);

  const highlightPoint =
    showSolution &&
    visual.highlightPointOnSolution &&
    typeof visual.highlightPointOnSolution === 'object'
      ? visual.highlightPointOnSolution
      : null;

  const highlightSegment =
    showSolution &&
    visual.highlightSegmentOnSolution &&
    typeof visual.highlightSegmentOnSolution === 'object'
      ? visual.highlightSegmentOnSolution
      : null;

  const width = 600;
  const height = 320;
  const plotLeft = 66;
  const plotRight = 556;
  const plotTop = 44;
  const plotBottom = 264;
  const xTrackStart = plotLeft + 38;
  const xTrackEnd = plotRight - 24;

  const xMin = xTicks.length > 0 ? xTicks[0] : 0;
  const xMax = xTicks.length > 1 ? xTicks[xTicks.length - 1] : xMin + 1;
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;

  const xFor = (vx) => xTrackStart + ((vx - xMin) / xSpan) * (xTrackEnd - xTrackStart);
  const yFor = (vy) => plotBottom - ((vy - yMin) / ySpan) * (plotBottom - plotTop);

  const ariaLabel = `${t(UI_STRINGS.practice.lineChartAria, script)}: ${yLabelText} / ${xLabelText}.`;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-chart-svg',
    role: 'img',
    'aria-label': ariaLabel
  });

  // 1. Papir-podloga u stilu radne sveske
  svg.appendChild(
    svgEl('rect', {
      x: 2,
      y: 2,
      width: width - 4,
      height: height - 4,
      rx: 12,
      fill: '#FFFDF8',
      stroke: '#DDD4C3',
      'stroke-width': 1.5
    })
  );

  // 2. Mreža grafikona (sve xTicks vertikale + svi y koraci)
  const gridGroup = svgEl('g', { 'aria-hidden': 'true' });
  for (let yv = yMin; yv <= yMax + 1e-9; yv += yStep) {
    const py = yFor(yv);
    gridGroup.appendChild(
      svgEl('line', {
        x1: plotLeft.toFixed(2),
        y1: py.toFixed(2),
        x2: plotRight.toFixed(2),
        y2: py.toFixed(2),
        stroke: '#E3DAC7',
        'stroke-width': 1
      })
    );
  }
  for (const xt of xTicks) {
    const px = xFor(xt);
    gridGroup.appendChild(
      svgEl('line', {
        x1: px.toFixed(2),
        y1: plotTop.toFixed(2),
        x2: px.toFixed(2),
        y2: plotBottom.toFixed(2),
        stroke: '#E3DAC7',
        'stroke-width': 1
      })
    );
  }
  svg.appendChild(gridGroup);

  // 3. Blaga zelena traka ispod istaknutog segmenta (vizuelno rešenje za interval)
  if (highlightSegment) {
    const pFrom = points[highlightSegment.fromIndex];
    const pTo = points[highlightSegment.toIndex];
    if (pFrom && pTo) {
      const x1 = xFor(Number(pFrom.x));
      const y1 = yFor(Number(pFrom.y));
      const x2 = xFor(Number(pTo.x));
      const y2 = yFor(Number(pTo.y));

      svg.appendChild(
        svgEl('polygon', {
          points: `${x1.toFixed(2)},${y1.toFixed(2)} ${x2.toFixed(2)},${y2.toFixed(2)} ${x2.toFixed(2)},${plotBottom.toFixed(2)} ${x1.toFixed(2)},${plotBottom.toFixed(2)}`,
          fill: 'rgba(26, 117, 87, 0.14)',
          stroke: 'none',
          'aria-hidden': 'true'
        })
      );

      // Blage vertikalne vodilje do x-ose za početak i kraj intervala
      svg.appendChild(
        svgEl('line', {
          x1: x1.toFixed(2),
          y1: y1.toFixed(2),
          x2: x1.toFixed(2),
          y2: plotBottom.toFixed(2),
          stroke: '#1A7557',
          'stroke-opacity': 0.5,
          'stroke-width': 1.6,
          'stroke-dasharray': '3 3',
          'aria-hidden': 'true'
        })
      );
      svg.appendChild(
        svgEl('line', {
          x1: x2.toFixed(2),
          y1: y2.toFixed(2),
          x2: x2.toFixed(2),
          y2: plotBottom.toFixed(2),
          stroke: '#1A7557',
          'stroke-opacity': 0.5,
          'stroke-width': 1.6,
          'stroke-dasharray': '3 3',
          'aria-hidden': 'true'
        })
      );
    }
  }

  // 4. Ose sa strelicama isključivo na pozitivnim krajevima
  const axesGroup = svgEl('g', { 'aria-hidden': 'true' });
  const xAxisEnd = plotRight + 16;
  const yAxisTop = plotTop - 18;

  // x-osa
  axesGroup.appendChild(
    svgEl('line', {
      x1: plotLeft.toFixed(2),
      y1: plotBottom.toFixed(2),
      x2: xAxisEnd.toFixed(2),
      y2: plotBottom.toFixed(2),
      stroke: '#182026',
      'stroke-width': 2,
      'stroke-linecap': 'round'
    })
  );
  axesGroup.appendChild(
    svgEl('polyline', {
      points: `${(xAxisEnd - 9).toFixed(2)},${(plotBottom - 5).toFixed(2)} ${xAxisEnd.toFixed(2)},${plotBottom.toFixed(2)} ${(xAxisEnd - 9).toFixed(2)},${(plotBottom + 5).toFixed(2)}`,
      fill: 'none',
      stroke: '#182026',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );

  // y-osa
  axesGroup.appendChild(
    svgEl('line', {
      x1: plotLeft.toFixed(2),
      y1: plotBottom.toFixed(2),
      x2: plotLeft.toFixed(2),
      y2: yAxisTop.toFixed(2),
      stroke: '#182026',
      'stroke-width': 2,
      'stroke-linecap': 'round'
    })
  );
  axesGroup.appendChild(
    svgEl('polyline', {
      points: `${(plotLeft - 5).toFixed(2)},${(yAxisTop + 9).toFixed(2)} ${plotLeft.toFixed(2)},${yAxisTop.toFixed(2)} ${(plotLeft + 5).toFixed(2)},${(yAxisTop + 9).toFixed(2)}`,
      fill: 'none',
      stroke: '#182026',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );

  // Podeoci i oznake na y-osi
  for (let yv = yMin; yv <= yMax + 1e-9; yv += yStep) {
    const py = yFor(yv);
    axesGroup.appendChild(
      svgEl('line', {
        x1: (plotLeft - 4).toFixed(2),
        y1: py.toFixed(2),
        x2: (plotLeft + 3).toFixed(2),
        y2: py.toFixed(2),
        stroke: '#182026',
        'stroke-width': 1.5,
        'stroke-linecap': 'round'
      })
    );
    axesGroup.appendChild(
      svgEl(
        'text',
        {
          x: (plotLeft - 10).toFixed(2),
          y: (py + 4).toFixed(2),
          'text-anchor': 'end',
          fill: '#3B4650',
          'font-family': 'IBM Plex Mono, monospace',
          'font-size': 11.5,
          'font-weight': 600
        },
        formatAxisInteger(Math.round(yv))
      )
    );
  }

  // Podeoci i oznake na x-osi
  for (const xt of xTicks) {
    const px = xFor(xt);
    axesGroup.appendChild(
      svgEl('line', {
        x1: px.toFixed(2),
        y1: (plotBottom - 3).toFixed(2),
        x2: px.toFixed(2),
        y2: (plotBottom + 5).toFixed(2),
        stroke: '#182026',
        'stroke-width': 1.5,
        'stroke-linecap': 'round'
      })
    );
    axesGroup.appendChild(
      svgEl(
        'text',
        {
          x: px.toFixed(2),
          y: (plotBottom + 20).toFixed(2),
          'text-anchor': 'middle',
          fill: '#3B4650',
          'font-family': 'IBM Plex Mono, monospace',
          'font-size': 12,
          'font-weight': 700
        },
        formatAxisInteger(xt)
      )
    );
  }

  // Jasni transliterovani nazivi osa
  if (yLabelText) {
    axesGroup.appendChild(
      svgEl(
        'text',
        {
          x: (plotLeft + 14).toFixed(2),
          y: 26,
          'text-anchor': 'start',
          fill: '#182026',
          'font-family': 'Bitter, Georgia, serif',
          'font-size': 13,
          'font-weight': 700
        },
        yLabelText
      )
    );
  }

  if (xLabelText) {
    axesGroup.appendChild(
      svgEl(
        'text',
        {
          x: ((plotLeft + plotRight) / 2).toFixed(2),
          y: height - 13,
          'text-anchor': 'middle',
          fill: '#182026',
          'font-family': 'Bitter, Georgia, serif',
          'font-size': 13,
          'font-weight': 700
        },
        xLabelText
      )
    );
  }

  svg.appendChild(axesGroup);

  // 5. Vodilje za istaknutu tačku (vizuelno rešenje)
  if (highlightPoint) {
    const hx = xFor(Number(highlightPoint.x));
    const hy = yFor(Number(highlightPoint.y));
    const guideGroup = svgEl('g', { 'aria-hidden': 'true' });

    guideGroup.appendChild(
      svgEl('line', {
        x1: hx.toFixed(2),
        y1: hy.toFixed(2),
        x2: hx.toFixed(2),
        y2: plotBottom.toFixed(2),
        stroke: '#1A7557',
        'stroke-width': 2,
        'stroke-dasharray': '4 4',
        'stroke-linecap': 'round'
      })
    );
    guideGroup.appendChild(
      svgEl('line', {
        x1: hx.toFixed(2),
        y1: hy.toFixed(2),
        x2: plotLeft.toFixed(2),
        y2: hy.toFixed(2),
        stroke: '#1A7557',
        'stroke-width': 2,
        'stroke-dasharray': '4 4',
        'stroke-linecap': 'round'
      })
    );
    guideGroup.appendChild(
      svgEl('circle', {
        cx: hx.toFixed(2),
        cy: plotBottom.toFixed(2),
        r: 3.2,
        fill: '#1A7557'
      })
    );
    guideGroup.appendChild(
      svgEl('circle', {
        cx: plotLeft.toFixed(2),
        cy: hy.toFixed(2),
        r: 3.2,
        fill: '#1A7557'
      })
    );
    svg.appendChild(guideGroup);
  }

  // 6. Izlomljena linija u boji terakote
  if (points.length > 0) {
    const polyPts = points
      .map((pt) => `${xFor(Number(pt.x)).toFixed(2)},${yFor(Number(pt.y)).toFixed(2)}`)
      .join(' ');
    svg.appendChild(
      svgEl('polyline', {
        points: polyPts,
        fill: 'none',
        stroke: '#C8432E',
        'stroke-width': 2.8,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true'
      })
    );
  }

  // 7. Podebljani zeleni segment za vizuelno rešenje intervala
  if (highlightSegment) {
    const pFrom = points[highlightSegment.fromIndex];
    const pTo = points[highlightSegment.toIndex];
    if (pFrom && pTo) {
      svg.appendChild(
        svgEl('line', {
          x1: xFor(Number(pFrom.x)).toFixed(2),
          y1: yFor(Number(pFrom.y)).toFixed(2),
          x2: xFor(Number(pTo.x)).toFixed(2),
          y2: yFor(Number(pTo.y)).toFixed(2),
          stroke: '#1A7557',
          'stroke-width': 4.8,
          'stroke-linecap': 'round',
          'aria-hidden': 'true'
        })
      );
    }
  }

  // 8. Čvorovi na izlomljenoj liniji
  const nodesGroup = svgEl('g', { 'aria-hidden': 'true' });
  points.forEach((pt, idx) => {
    const px = xFor(Number(pt.x));
    const py = yFor(Number(pt.y));
    const isHighlightedNode =
      (highlightPoint &&
        Number(pt.x) === Number(highlightPoint.x) &&
        Number(pt.y) === Number(highlightPoint.y)) ||
      (highlightSegment &&
        (idx === highlightSegment.fromIndex || idx === highlightSegment.toIndex));

    nodesGroup.appendChild(
      svgEl('circle', {
        cx: px.toFixed(2),
        cy: py.toFixed(2),
        r: 5,
        fill: isHighlightedNode ? '#1A7557' : '#C8432E',
        stroke: '#FFFDF8',
        'stroke-width': 2
      })
    );
  });
  svg.appendChild(nodesGroup);

  // 9. Istaknuti zeleni prsten oko tačke rešenja
  if (highlightPoint) {
    const hx = xFor(Number(highlightPoint.x));
    const hy = yFor(Number(highlightPoint.y));
    svg.appendChild(
      svgEl('circle', {
        cx: hx.toFixed(2),
        cy: hy.toFixed(2),
        r: 11,
        fill: 'rgba(26, 117, 87, 0.16)',
        stroke: '#1A7557',
        'stroke-width': 2.3,
        'aria-hidden': 'true'
      })
    );
  }

  return svg;
}

/**
 * Pronalazi metapodatke (oblast, nivo, tema, indeks teme) za zadati topicId.
 */
function findTopicMeta(topicId) {
  for (const domain of DOMAINS) {
    for (const level of LEVELS) {
      const levelData = domain.levels[level.id];
      const idx = levelData.topics.findIndex((item) => item.id === topicId);
      if (idx !== -1) {
        return {
          domain,
          level,
          levelCode: levelData.code,
          topic: levelData.topics[idx],
          topicIndex: idx + 1
        };
      }
    }
  }
  return null;
}

function findDomainLevelMeta(domainId, levelId) {
  const domain = DOMAINS.find((d) => d.id === domainId);
  const level = LEVELS.find((l) => l.id === levelId);
  if (!domain || !level) return null;
  const levelData = domain.levels[level.id];
  if (!levelData) return null;
  return {
    domain,
    level,
    levelCode: levelData.code
  };
}

/**
 * Proverava da li expectedDisplay već sadrži mernu jedinicu da izbegnemo dupliranje (npr. "25% %").
 */
export function shouldAppendUnit(expectedDisplay, unit) {
  if (!unit || typeof unit !== 'string') return false;
  const cleanUnit = unit.trim().toLowerCase();
  if (!cleanUnit) return false;
  const plainDisplay = String(expectedDisplay || '')
    .replace(/\[\[|\]\]/g, '')
    .trim()
    .toLowerCase();
  return !plainDisplay.endsWith(cleanUnit);
}

/**
 * Gradi gotov DOM čvor za vizuelni prikaz zadatka (SVG ili tabela/dijagram)
 * bez ikakvog innerHTML poziva. Deljeno između Studija za vežbanje i Testa nivoa.
 */
export function buildTaskVisualNode(task, script = 'latn', showSolution = false) {
  if (!task || !task.visual || typeof task.visual !== 'object') return null;
  const visual = task.visual;
  if (visual.type === 'number-line') {
    return buildNumberLineSvg(visual, script);
  }
  if (visual.type === 'inequality-line') {
    return buildInequalityLineSvg(visual, script);
  }
  if (visual.type === 'coordinate-plane') {
    return buildCoordinatePlaneSvg(visual, script, showSolution);
  }
  if (visual.type === 'line-chart') {
    return buildLineChartSvg(visual, script, showSolution);
  }
  if (typeof visual.type === 'string' && visual.type.startsWith('geo-')) {
    return buildGeometryVisualSvg(visual, script, showSolution);
  }
  if (typeof visual.type === 'string' && visual.type.startsWith('meas-')) {
    return buildMeasurementVisualSvg(visual, script, showSolution);
  }
  if (typeof visual.type === 'string' && visual.type.startsWith('data-')) {
    return buildDataVisualElement(visual, script, showSolution);
  }
  return null;
}

function getFocusableElements(container) {
  if (!container) return [];
  const selector = [
    'button:not([disabled])',
    'input:not([disabled])',
    'a[href]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');
  return Array.from(container.querySelectorAll(selector)).filter((el) => {
    return el.offsetParent !== null || el === document.activeElement;
  });
}

/**
 * Kreira kontroler za modalni Studio za vežbanje.
 */
export function createPracticeController(callbacks) {
  const {
    getState,
    onScriptChange,
    onRecordPractice,
    onRecordTaskAttempt,
    onSetTopicStatus,
    onOpenFormulas,
    onAnnounce
  } = callbacks;

  let session = null;
  let triggerEl = null;
  let triggerSelector = null;
  let keydownBound = false;
  let renderVersion = 0;

  function getRoot() {
    return document.getElementById('practice-modal-root');
  }

  function setBackgroundInert(hidden) {
    const regions = document.querySelectorAll('header.topbar, main#main-content, footer.site-footer');
    for (const region of regions) {
      if (hidden) {
        region.setAttribute('aria-hidden', 'true');
      } else {
        region.removeAttribute('aria-hidden');
      }
    }
  }

  function isOpen() {
    return session !== null;
  }

  function getCurrentTask() {
    if (!session || session.finished) return null;
    return session.tasks[session.currentIndex] || null;
  }

  function countCorrectSoFar() {
    if (!session) return 0;
    return session.results.reduce((acc, item) => acc + (item.isCorrect ? 1 : 0), 0);
  }

  function canCheckCurrentTask() {
    const task = getCurrentTask();
    if (!task || session.checkedResult) return false;
    if (task.kind === 'mc4') {
      return Boolean(session.selectedOptionId);
    }
    if (task.kind === 'num') {
      return session.inputValue.trim().length > 0;
    }
    return false;
  }

  function startSession(config) {
    const tasks =
      config.mode === 'topic'
        ? generateTopicSession(config.topic.id, TOPIC_SESSION_COUNT)
        : generateLevelSession(config.domain.id, config.level.id, LEVEL_SESSION_COUNT);

    if (!tasks || tasks.length === 0) return;

    session = {
      mode: config.mode,
      domain: config.domain,
      level: config.level,
      levelCode: config.levelCode,
      topic: config.topic || null,
      topicIndex: config.topicIndex || null,
      tasks,
      currentIndex: 0,
      selectedOptionId: null,
      inputValue: '',
      inputError: null,
      hintOpen: false,
      checkedResult: null,
      results: [],
      finished: false,
      recorded: false,
      statusApplied: null
    };

    document.documentElement.classList.add('practice-modal-open');
    document.body.classList.add('practice-modal-open');
    setBackgroundInert(true);

    if (!keydownBound) {
      document.addEventListener('keydown', handleKeydown);
      keydownBound = true;
    }

    render({ focusTarget: 'auto' });

    const script = getState().script;
    const titleText =
      session.mode === 'topic'
        ? t(session.topic.title, script)
        : `${t(UI_STRINGS.practice.mixedTitlePrefix, script)} · ${t(session.level.name, script)}`;
    onAnnounce(`${t(UI_STRINGS.practice.dialogLabel, script)}: ${titleText}`);
  }

  function openTopicSession(topicId, sourceEl = null) {
    const meta = findTopicMeta(topicId);
    if (!meta) return;
    triggerEl = sourceEl || document.activeElement;
    triggerSelector = `[data-practice-topic="${CSS.escape(topicId)}"]`;
    startSession({
      mode: 'topic',
      domain: meta.domain,
      level: meta.level,
      levelCode: meta.levelCode,
      topic: meta.topic,
      topicIndex: meta.topicIndex
    });
  }

  function openLevelSession(domainId, levelId, sourceEl = null) {
    const meta = findDomainLevelMeta(domainId, levelId);
    if (!meta) return;
    triggerEl = sourceEl || document.activeElement;
    triggerSelector = `[data-practice-level="${CSS.escape(`${domainId}:${levelId}`)}"]`;
    startSession({
      mode: 'level',
      domain: meta.domain,
      level: meta.level,
      levelCode: meta.levelCode,
      topic: null,
      topicIndex: null
    });
  }

  function close() {
    if (!session) return;
    session = null;

    const root = getRoot();
    if (root) {
      root.replaceChildren();
    }

    document.documentElement.classList.remove('practice-modal-open');
    document.body.classList.remove('practice-modal-open');
    setBackgroundInert(false);

    if (keydownBound) {
      document.removeEventListener('keydown', handleKeydown);
      keydownBound = false;
    }

    // Vrati fokus na dugme koje je otvorilo vežbu (ili sveže re-renderovano dugme ako se DOM menjao)
    const fallbackEl = triggerSelector ? document.querySelector(triggerSelector) : null;
    const targetToFocus = triggerEl && triggerEl.isConnected ? triggerEl : fallbackEl;
    triggerEl = null;
    triggerSelector = null;

    if (targetToFocus && typeof targetToFocus.focus === 'function') {
      targetToFocus.focus({ preventScroll: true });
    }
  }

  function checkCurrentAnswer() {
    const task = getCurrentTask();
    if (!task || session.checkedResult) return;

    const rawAnswer = task.kind === 'mc4' ? session.selectedOptionId : session.inputValue;
    if (task.kind === 'mc4' && !rawAnswer) return;
    if (task.kind === 'num' && String(rawAnswer).trim() === '') return;

    const result = checkTaskAnswer(task, rawAnswer);
    const trimmedNum = task.kind === 'num' ? String(rawAnswer).trim() : '';
    const isLoneSign = task.kind === 'num' && /^[-−]+$/.test(trimmedNum);

    if (result.invalidFormat || isLoneSign) {
      const errorMsg =
        result.feedback || 'Unos mora biti broj (npr. [[12]], [[−4]] ili [[3,5]]).';
      session.inputError = errorMsg;
      render({ focusTarget: 'num-input', preserveScroll: true });
      onAnnounce(t(errorMsg, getState().script));
      return;
    }

    session.inputError = null;
    session.checkedResult = result;
    session.results.push({
      taskId: task.id,
      topicId: task.topicId,
      isCorrect: result.isCorrect
    });

    if (typeof onRecordTaskAttempt === 'function') {
      onRecordTaskAttempt({
        topicId: task.topicId,
        domainId: task.domainId || (session.domain ? session.domain.id : null),
        isCorrect: Boolean(result.isCorrect)
      });
    }

    render({ focusTarget: 'feedback', preserveScroll: true });

    const script = getState().script;
    const praise = UI_STRINGS.practice.correctPraises[session.currentIndex % UI_STRINGS.practice.correctPraises.length];
    onAnnounce(
      result.isCorrect
        ? t(praise, script)
        : `${t(UI_STRINGS.practice.wrongTitlePrefix, script)} ${t(result.expectedDisplay, script)}`
    );
  }

  function finishSession() {
    session.finished = true;

    if (!session.recorded) {
      session.recorded = true;
      const entries = [];

      if (session.mode === 'topic' && session.topic) {
        entries.push({
          topicId: session.topic.id,
          correct: countCorrectSoFar(),
          total: session.tasks.length
        });
      } else {
        // Grupisanje rezultata po pojedinačnim temama za mešovitu sesiju
        const grouped = new Map();
        for (const r of session.results) {
          const prev = grouped.get(r.topicId) || { topicId: r.topicId, correct: 0, total: 0 };
          prev.total += 1;
          if (r.isCorrect) prev.correct += 1;
          grouped.set(r.topicId, prev);
        }
        for (const entry of grouped.values()) {
          entries.push(entry);
        }
      }

      if (entries.length > 0 && typeof onRecordPractice === 'function') {
        onRecordPractice(entries);
      }
    }

    render({ focusTarget: 'summary' });

    const script = getState().script;
    onAnnounce(
      `${t(UI_STRINGS.practice.summaryTitle, script)} ${countCorrectSoFar()} / ${session.tasks.length}`
    );
  }

  function goToNextTask() {
    if (!session || !session.checkedResult) return;
    if (session.currentIndex + 1 >= session.tasks.length) {
      finishSession();
      return;
    }

    session.currentIndex += 1;
    session.selectedOptionId = null;
    session.inputValue = '';
    session.inputError = null;
    session.hintOpen = false;
    session.checkedResult = null;
    render({ focusTarget: 'auto' });
  }

  function restartRound() {
    if (!session) return;
    startSession({
      mode: session.mode,
      domain: session.domain,
      level: session.level,
      levelCode: session.levelCode,
      topic: session.topic,
      topicIndex: session.topicIndex
    });
  }

  function selectMcOption(optionId) {
    const task = getCurrentTask();
    if (!task || task.kind !== 'mc4' || session.checkedResult) return;
    session.selectedOptionId = optionId;

    // Ažuriraj selekciju i stanje dugmeta „Proveri“ bez punog rušenja DOM-a
    const root = getRoot();
    if (!root) return;
    const buttons = root.querySelectorAll('[data-practice-option]');
    for (const btn of buttons) {
      const isSelected = btn.getAttribute('data-practice-option') === optionId;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.classList.toggle('is-selected', isSelected);
    }

    const checkBtn = root.querySelector('[data-practice-check]');
    if (checkBtn) {
      checkBtn.disabled = false;
    }
  }

  function handleKeydown(event) {
    if (!session) return;
    if (
      document.documentElement.classList.contains('formulas-modal-open') ||
      document.documentElement.classList.contains('calendar-modal-open')
    ) {
      return;
    }

    const root = getRoot();
    const dialog = root?.querySelector('.practice-sheet');

    // Escape zatvara modal
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    // Focus trap (Tab / Shift+Tab ostaje unutar modala)
    if (event.key === 'Tab' && dialog) {
      const focusables = getFocusableElements(dialog);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
          return;
        }
        if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
          return;
        }
      }
      return;
    }

    if (session.finished) return;
    const task = getCurrentTask();
    if (!task) return;

    const activeTag = document.activeElement?.tagName;
    const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

    // Tasteri 1–4 biraju opciju u mc4 dok odgovor nije proveren
    if (
      task.kind === 'mc4' &&
      !session.checkedResult &&
      !isTypingInInput &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const keyIdx = ['1', '2', '3', '4'].indexOf(event.key);
      if (keyIdx !== -1 && task.options?.[keyIdx]) {
        event.preventDefault();
        const optId = task.options[keyIdx].id;
        selectMcOption(optId);
        const optBtn = root?.querySelector(`[data-practice-option="${CSS.escape(optId)}"]`);
        if (optBtn) optBtn.focus({ preventScroll: true });
        return;
      }
    }

    // Enter proverava odgovor ili prelazi na sledeći zadatak
    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
      // Ne presreći Enter ako je fokus na pomoćnom dugmetu (Zatvori, Nagoveštaj, Pismo, brzi tasteri)
      if (
        document.activeElement &&
        document.activeElement.matches(
          '[data-practice-close], [data-practice-hint], [data-practice-script], [data-practice-formulas], [data-practice-mark-status], [data-practice-toggle-sign], [data-practice-insert-comma]'
        )
      ) {
        return;
      }

      // Ako je fokus na mc4 opciji koja još nije izabrana, pusti Enter da je prvo nativno izabere
      if (
        document.activeElement &&
        document.activeElement.matches('[data-practice-option]') &&
        document.activeElement.getAttribute('data-practice-option') !== session.selectedOptionId
      ) {
        return;
      }

      if (!session.checkedResult) {
        if (canCheckCurrentTask()) {
          event.preventDefault();
          checkCurrentAnswer();
        }
      } else {
        event.preventDefault();
        goToNextTask();
      }
    }
  }

  /**
   * Gradi zaglavlje sesije (oznaka oblasti/nivoa, naslov, pismo, zatvori, progres-traka).
   */
  function buildHeader(script) {
    const header = h('header', 'practice-header');

    const topRow = h('div', 'practice-header-top');

    const metaWrap = h('div', 'practice-header-meta');
    const codeBadge = h('span', 'practice-code-badge');
    codeBadge.append(
      createLevelStepsIcon(session.level.steps, 'level-steps-svg'),
      document.createTextNode(`${session.levelCode} · ${t(session.level.name, script)}`)
    );

    const title = h('h2', 'practice-title', { id: 'practice-dialog-title' });
    if (session.mode === 'topic' && session.topic) {
      renderPracticeRichText(title, session.topic.title, script);
    } else {
      title.textContent = `${t(UI_STRINGS.practice.mixedTitlePrefix, script)} · ${t(session.level.name, script)}`;
    }
    metaWrap.append(codeBadge, title);

    const rightControls = h('div', 'practice-header-controls');

    if (typeof onOpenFormulas === 'function') {
      const formulasBtn = h('button', 'practice-formulas-btn', {
        type: 'button',
        'data-practice-formulas': 'true',
        'aria-label': t(UI_STRINGS.formulas.topbarAria, script)
      });
      formulasBtn.append(
        createUiIcon('compass', 'ui-svg'),
        document.createTextNode(t(UI_STRINGS.formulas.topbarBtn, script))
      );
      formulasBtn.addEventListener('click', () => {
        const domId = session?.domain?.id || '';
        const defaultTab =
          domId === 'merenje'
            ? 'piramida'
            : domId === 'geometrija'
              ? 'prizma'
              : 'algebra';
        onOpenFormulas(defaultTab, formulasBtn);
      });
      rightControls.appendChild(formulasBtn);
    }

    // Sinhronizovani prekidač pisma Lat | Ћир
    const scriptGroup = h('div', 'script-switch practice-script-switch', {
      role: 'group',
      'aria-label': t(UI_STRINGS.scriptSwitchLabel, script)
    });

    const latnBtn = h('button', 'script-btn', {
      type: 'button',
      'data-practice-script': 'latn',
      'aria-pressed': String(script === 'latn'),
      lang: 'sr-Latn'
    });
    latnBtn.textContent = 'Lat';
    latnBtn.addEventListener('click', () => {
      if (getState().script !== 'latn') {
        const beforeVersion = renderVersion;
        onScriptChange('latn');
        if (renderVersion === beforeVersion) {
          render({ focusTarget: 'script-latn', preserveScroll: true });
        }
      }
    });

    const cyrlBtn = h('button', 'script-btn', {
      type: 'button',
      'data-practice-script': 'cyrl',
      'aria-pressed': String(script === 'cyrl'),
      lang: 'sr-Cyrl'
    });
    cyrlBtn.textContent = 'Ћир';
    cyrlBtn.addEventListener('click', () => {
      if (getState().script !== 'cyrl') {
        const beforeVersion = renderVersion;
        onScriptChange('cyrl');
        if (renderVersion === beforeVersion) {
          render({ focusTarget: 'script-cyrl', preserveScroll: true });
        }
      }
    });

    scriptGroup.append(latnBtn, cyrlBtn);

    const closeBtn = h('button', 'practice-close-btn', {
      type: 'button',
      'data-practice-close': 'true',
      'aria-label': t(UI_STRINGS.practice.closeAria, script)
    });
    closeBtn.append(
      createUiIcon('close', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.practice.closeBtn, script))
    );
    closeBtn.addEventListener('click', () => close());

    rightControls.append(scriptGroup, closeBtn);
    topRow.append(metaWrap, rightControls);

    // Live progres-traka + brojač tačnih
    const total = session.tasks.length;
    const completedCount = session.finished
      ? total
      : session.checkedResult
        ? session.currentIndex + 1
        : session.currentIndex;
    const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    const correctSoFar = countCorrectSoFar();

    const statusBar = h('div', 'practice-status-bar');
    const counterText = h('span', 'practice-task-counter');
    counterText.textContent = session.finished
      ? `${t(UI_STRINGS.practice.summaryTitle, script)} (${total} / ${total})`
      : `${t(UI_STRINGS.practice.taskCounterWord, script)} ${session.currentIndex + 1} / ${total}`;

    const correctBadge = h('span', 'practice-correct-badge');
    correctBadge.textContent = `${t(UI_STRINGS.practice.correctCounterPrefix, script)} ${correctSoFar}`;

    const barTrack = h('div', 'practice-progress-track', {
      role: 'progressbar',
      'aria-valuemin': '0',
      'aria-valuemax': String(total),
      'aria-valuenow': String(completedCount)
    });
    const barFill = h('div', 'practice-progress-fill');
    barFill.style.width = `${progressPct}%`;
    barTrack.appendChild(barFill);

    statusBar.append(counterText, barTrack, correctBadge);

    header.append(topRow, statusBar);
    return header;
  }

  /**
   * Gradi telo aktivnog zadatka (prompt, opciona brojevna prava, mc4/num unos, nagoveštaj, povratna informacija i koraci).
   */
  function buildTaskBody(task, script) {
    const body = h('div', 'practice-body');

    // U mešovitom režimu prikaži kratku oznaku teme zadatka
    if (session.mode === 'level') {
      const tMeta = findTopicMeta(task.topicId);
      if (tMeta) {
        const topicTag = h('p', 'practice-mixed-topic-tag');
        topicTag.textContent = `${t(UI_STRINGS.practice.topicTagPrefix, script)} 0${tMeta.topicIndex} · ${t(tMeta.topic.title, script)}`;
        body.appendChild(topicTag);
      }
    }

    // Tekst zadatka
    const promptBox = h('div', 'practice-prompt-box');
    const promptEl = h('p', 'practice-prompt');
    renderPracticeRichText(promptEl, task.prompt, script);
    promptBox.appendChild(promptEl);
    body.appendChild(promptBox);

    // Vizuelni prikaz zadatka (brojevna prava, koordinatni sistem, linijski grafikon, geometrija, merenje ili obrada podataka)
    if (task.visual) {
      const showSolution = Boolean(session.checkedResult);
      const visualNode = buildTaskVisualNode(task, script, showSolution);
      if (visualNode) {
        const visualWrap = h('div', 'practice-visual-box');
        visualWrap.appendChild(visualNode);
        body.appendChild(visualWrap);
      }
    }

    // Prostor za odgovor (mc4 ili num)
    if (task.kind === 'mc4') {
      body.appendChild(buildMc4Input(task, script));
    } else {
      body.appendChild(buildNumInput(task, script));
    }

    // Kartica sa nagoveštajem (pre provere, ako je otvorena)
    if (session.hintOpen && task.hint && !session.checkedResult) {
      const hintCard = h('aside', 'practice-hint-card', { 'aria-live': 'polite' });
      const hintHead = h('p', 'practice-hint-title');
      hintHead.textContent = t(UI_STRINGS.practice.hintCardTitle, script);
      const hintBody = h('p', 'practice-hint-text');
      renderPracticeRichText(hintBody, task.hint, script);
      hintCard.append(hintHead, hintBody);
      body.appendChild(hintCard);
    }

    // Akciona traka (pre provere: Nagoveštaj + Proveri odgovor)
    if (!session.checkedResult) {
      const actionRow = h('div', 'practice-action-row');

      if (task.hint) {
        const hintBtn = h('button', 'btn btn-secondary practice-hint-btn', {
          type: 'button',
          'data-practice-hint': 'true',
          'aria-expanded': String(session.hintOpen)
        });
        hintBtn.append(
          createUiIcon('hint', 'ui-svg'),
          document.createTextNode(
            t(session.hintOpen ? UI_STRINGS.practice.hintHideBtn : UI_STRINGS.practice.hintShowBtn, script)
          )
        );
        hintBtn.addEventListener('click', () => {
          session.hintOpen = !session.hintOpen;
          render({ focusTarget: 'hint-btn', preserveScroll: true });
        });
        actionRow.appendChild(hintBtn);
      }

      const checkBtn = h('button', 'btn btn-primary practice-check-btn', {
        type: 'button',
        'data-practice-check': 'true'
      });
      checkBtn.disabled = !canCheckCurrentTask();
      checkBtn.append(
        createUiIcon('check', 'ui-svg'),
        document.createTextNode(t(UI_STRINGS.practice.checkBtn, script))
      );
      checkBtn.addEventListener('click', () => checkCurrentAnswer());

      actionRow.appendChild(checkBtn);
      body.appendChild(actionRow);

      // Diskretan savet za prečice na tastaturi (na desktopu)
      const kbTip = h('p', 'practice-kb-tip');
      kbTip.textContent = t(
        task.kind === 'mc4' ? UI_STRINGS.practice.keyboardTipMc : UI_STRINGS.practice.keyboardTipNum,
        script
      );
      body.appendChild(kbTip);
    } else {
      // Povratna traka + koraci rešenja + dugme „Sledeći zadatak →“
      body.appendChild(buildFeedbackAndSteps(task, session.checkedResult, script));
    }

    return body;
  }

  function buildMc4Input(task, script) {
    const letters = script === 'cyrl' ? MC_LETTERS_CYRL : MC_LETTERS_LATN;
    const grid = h('div', 'practice-mc-grid', {
      role: 'group',
      'aria-label': t(UI_STRINGS.practice.mcGroupLabel, script)
    });

    const isChecked = Boolean(session.checkedResult);
    const options = Array.isArray(task.options) ? task.options : [];

    options.forEach((opt, idx) => {
      const isSelected = session.selectedOptionId === opt.id;
      const isCorrectOpt = opt.id === task.correctOptionId;

      let stateClass = '';
      let stateSymbol = '';
      if (isChecked) {
        if (isCorrectOpt) {
          stateClass = 'is-correct';
          stateSymbol = '✓';
        } else if (isSelected && !isCorrectOpt) {
          stateClass = 'is-wrong';
          stateSymbol = '✕';
        } else {
          stateClass = 'is-muted';
        }
      } else if (isSelected) {
        stateClass = 'is-selected';
      }

      const btn = h('button', `practice-mc-btn ${stateClass}`.trim(), {
        type: 'button',
        'data-practice-option': opt.id,
        'aria-pressed': String(isSelected)
      });
      if (isChecked) {
        btn.disabled = true;
      }

      const badge = h('span', 'practice-mc-letter', { 'aria-hidden': 'true' });
      badge.textContent = letters[idx] || String(idx + 1);

      const content = h('span', 'practice-mc-label');
      renderPracticeRichText(content, opt.label, script);

      btn.append(badge, content);

      if (stateSymbol) {
        const mark = h('span', 'practice-mc-mark', { 'aria-hidden': 'true' });
        mark.textContent = stateSymbol;
        btn.appendChild(mark);
      }

      if (!isChecked) {
        btn.addEventListener('click', () => selectMcOption(opt.id));
      }

      grid.appendChild(btn);
    });

    return grid;
  }

  function buildNumInput(task, script) {
    const isChecked = Boolean(session.checkedResult);
    const hasError = !isChecked && Boolean(session.inputError);
    const wrap = h('div', 'practice-num-block');

    const label = h('label', 'practice-num-label', { for: 'practice-num-input' });
    label.textContent = t(UI_STRINGS.practice.inputLabel, script);

    const row = h('div', 'practice-num-row');

    const inputWrap = h(
      'div',
      `practice-num-input-wrap${
        isChecked
          ? session.checkedResult.isCorrect
            ? ' is-correct'
            : ' is-wrong'
          : hasError
            ? ' is-invalid'
            : ''
      }`
    );

    const inputAttrs = {
      id: 'practice-num-input',
      type: 'text',
      inputmode: 'text',
      autocomplete: 'off',
      autocapitalize: 'off',
      autocorrect: 'off',
      enterkeyhint: 'done',
      spellcheck: 'false',
      placeholder: t(task.inputPlaceholder || UI_STRINGS.practice.inputPlaceholderFallback, script)
    };
    if (hasError) {
      inputAttrs['aria-invalid'] = 'true';
      inputAttrs['aria-describedby'] = 'practice-num-error';
    }

    const input = h('input', 'practice-num-input', inputAttrs);
    input.value = session.inputValue;
    if (isChecked) {
      input.readOnly = true;
      input.setAttribute('aria-readonly', 'true');
    }

    const syncCheckBtnState = () => {
      const checkBtn = getRoot()?.querySelector('[data-practice-check]');
      if (checkBtn) {
        checkBtn.disabled = session.inputValue.trim().length === 0;
      }
    };

    const clearInlineError = () => {
      if (!session.inputError) return;
      session.inputError = null;
      inputWrap.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      const errNode = wrap.querySelector('#practice-num-error');
      if (errNode) {
        errNode.remove();
      }
    };

    const focusInputAtEnd = () => {
      input.focus({ preventScroll: true });
      const endPos = input.value.length;
      if (typeof input.setSelectionRange === 'function') {
        input.setSelectionRange(endPos, endPos);
      }
    };

    input.addEventListener('input', (event) => {
      if (session.checkedResult) return;
      session.inputValue = event.target.value;
      clearInlineError();
      syncCheckBtnState();
    });

    inputWrap.appendChild(input);

    if (isChecked) {
      const mark = h('span', 'practice-num-mark', { 'aria-hidden': 'true' });
      mark.textContent = session.checkedResult.isCorrect ? '✓' : '✕';
      inputWrap.appendChild(mark);
    }

    row.appendChild(inputWrap);

    if (task.answer?.unit) {
      const rawUnit = String(task.answer.unit);
      const keepRaw = SI_AND_SYMBOL_UNITS.has(rawUnit);
      const unitBadge = h('span', 'practice-num-unit', keepRaw ? { translate: 'no' } : {});
      unitBadge.textContent = keepRaw ? rawUnit : t(rawUnit, script);
      row.appendChild(unitBadge);
    }

    if (!isChecked) {
      const quickbar = h('div', 'practice-num-quickbar', {
        role: 'group',
        'aria-label': t(UI_STRINGS.practice.quickInputHint, script)
      });

      const signBtn = h('button', 'practice-sign-btn', {
        type: 'button',
        'data-practice-toggle-sign': 'true',
        'aria-label': t(UI_STRINGS.practice.toggleSignAria, script)
      });
      signBtn.textContent = t(UI_STRINGS.practice.toggleSignLabel, script);
      signBtn.addEventListener('click', () => {
        if (session.checkedResult) return;
        const raw = session.inputValue;
        const nextValue = /^\s*[-−]/.test(raw)
          ? raw.replace(/^\s*[-−]/, '')
          : `-${raw.trimStart()}`;
        session.inputValue = nextValue;
        input.value = nextValue;
        clearInlineError();
        syncCheckBtnState();
        focusInputAtEnd();
      });

      const commaBtn = h('button', 'practice-sign-btn practice-comma-btn', {
        type: 'button',
        'data-practice-insert-comma': 'true',
        'aria-label': t(UI_STRINGS.practice.commaBtnAria, script)
      });
      commaBtn.textContent = ',';
      commaBtn.addEventListener('click', () => {
        if (session.checkedResult) return;
        if (!session.inputValue.includes(',') && !session.inputValue.includes('.')) {
          const nextValue = `${session.inputValue},`;
          session.inputValue = nextValue;
          input.value = nextValue;
          clearInlineError();
          syncCheckBtnState();
        }
        focusInputAtEnd();
      });

      quickbar.append(signBtn, commaBtn);
      row.appendChild(quickbar);
    }

    wrap.append(label, row);

    if (hasError) {
      const errEl = h('p', 'practice-num-error', {
        id: 'practice-num-error',
        role: 'alert'
      });
      renderPracticeRichText(errEl, session.inputError, script);
      wrap.appendChild(errEl);
    }

    return wrap;
  }

  function buildFeedbackAndSteps(task, result, script) {
    const frag = document.createDocumentFragment();
    const isCorrect = result.isCorrect;

    // 1. Povratna kartica (zelena za tačno / terakota za netačno)
    const fbCard = h(
      'div',
      `practice-feedback-card ${isCorrect ? 'practice-feedback-card--correct' : 'practice-feedback-card--wrong'}`,
      { role: 'status', 'aria-live': 'polite', tabindex: '-1' }
    );

    const fbHead = h('div', 'practice-feedback-head');
    const fbIcon = h('span', 'practice-feedback-icon', { 'aria-hidden': 'true' });
    fbIcon.textContent = isCorrect ? '✓' : '✕';

    const fbHeading = h('p', 'practice-feedback-title');
    if (isCorrect) {
      const praises = UI_STRINGS.practice.correctPraises;
      const praiseText = praises[session.currentIndex % praises.length];
      fbHeading.textContent = t(praiseText, script);
    } else {
      fbHeading.appendChild(document.createTextNode(`${t(UI_STRINGS.practice.wrongTitlePrefix, script)} `));
      const ansSpan = h('span', 'practice-feedback-expected');
      renderPracticeRichText(ansSpan, result.expectedDisplay, script, { autoWrapMath: true });
      fbHeading.appendChild(ansSpan);
      if (shouldAppendUnit(result.expectedDisplay, task.answer?.unit)) {
        fbHeading.appendChild(document.createTextNode(` ${t(task.answer.unit, script)}`));
      }
      fbHeading.appendChild(document.createTextNode('.'));
    }

    fbHead.append(fbIcon, fbHeading);
    fbCard.appendChild(fbHead);

    if (isCorrect) {
      const ansLine = h('p', 'practice-feedback-detail');
      ansLine.appendChild(document.createTextNode(`${t(UI_STRINGS.practice.correctAnswerLabel, script)} `));
      const ansVal = h('span');
      renderPracticeRichText(ansVal, result.expectedDisplay, script, { autoWrapMath: true });
      ansLine.appendChild(ansVal);
      if (shouldAppendUnit(result.expectedDisplay, task.answer?.unit)) {
        ansLine.appendChild(document.createTextNode(` ${t(task.answer.unit, script)}`));
      }
      fbCard.appendChild(ansLine);
    } else if (result.feedback) {
      const noteLine = h('p', 'practice-feedback-detail');
      renderPracticeRichText(noteLine, result.feedback, script);
      fbCard.appendChild(noteLine);
    }

    frag.appendChild(fbCard);

    // 2. Korak-po-korak objašnjenje
    if (Array.isArray(task.steps) && task.steps.length > 0) {
      const stepsCard = h('section', 'practice-steps-card');
      const stepsTitle = h('h3', 'practice-steps-title');
      stepsTitle.textContent = t(UI_STRINGS.practice.stepsTitle, script);

      const ol = h('ol', 'practice-steps-list');
      task.steps.forEach((stepText, idx) => {
        const li = h('li', 'practice-step-item');
        const num = h('span', 'practice-step-num', { 'aria-hidden': 'true' });
        num.textContent = String(idx + 1);
        const textSpan = h('span', 'practice-step-text');
        renderPracticeRichText(textSpan, stepText, script);
        li.append(num, textSpan);
        ol.appendChild(li);
      });

      stepsCard.append(stepsTitle, ol);
      frag.appendChild(stepsCard);
    }

    // 3. Dugme „Sledeći zadatak →“ ili „Pogledaj rezultat“
    const nextRow = h('div', 'practice-action-row practice-action-row--end');
    const isLast = session.currentIndex + 1 >= session.tasks.length;

    const nextBtn = h('button', 'btn btn-primary practice-next-btn', {
      type: 'button',
      'data-practice-next': 'true'
    });
    nextBtn.append(
      document.createTextNode(
        t(isLast ? UI_STRINGS.practice.finishBtn : UI_STRINGS.practice.nextBtn, script)
      ),
      createUiIcon('arrow-right', 'ui-svg')
    );
    nextBtn.addEventListener('click', () => goToNextTask());

    nextRow.appendChild(nextBtn);
    frag.appendChild(nextRow);

    return frag;
  }

  /**
   * Gradi završni ekran rezultata sesije.
   */
  function buildSummaryBody(script) {
    const body = h('div', 'practice-body practice-summary');

    const total = session.tasks.length;
    const correct = countCorrectSoFar();
    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;

    let msgKey = 'keepGoing';
    let tone = 'keep';
    if (percent === 100) {
      msgKey = 'perfect';
      tone = 'high';
    } else if (percent >= 80) {
      msgKey = 'great';
      tone = 'high';
    } else if (percent >= 60) {
      msgKey = 'good';
      tone = 'mid';
    }

    const stamp = h('div', `practice-stamp practice-stamp--${tone}`);
    const stampScore = h('div', 'practice-stamp-score');
    stampScore.textContent = `${correct} / ${total}`;
    const stampPct = h('div', 'practice-stamp-pct');
    stampPct.textContent = `${percent}% ${t(UI_STRINGS.practice.accuracyLabel, script)}`;
    stamp.append(stampScore, stampPct);

    const heading = h('h3', 'practice-summary-title', { tabindex: '-1' });
    heading.textContent = t(UI_STRINGS.practice.summaryTitle, script);

    const msg = h('p', 'practice-summary-msg');
    msg.textContent = t(UI_STRINGS.practice.summaryMessages[msgKey], script);

    const sub = h('p', 'practice-summary-sub');
    sub.textContent = t(
      session.mode === 'topic'
        ? UI_STRINGS.practice.summarySubtitleTopic
        : UI_STRINGS.practice.summarySubtitleLevel,
      script
    );

    // Vizuelna traka rezultata po zadacima (1 ✓, 2 ✕, ...)
    const dotsRow = h('div', 'practice-summary-dots', {
      'aria-label': `${correct} / ${total}`
    });
    session.results.forEach((res, idx) => {
      const chip = h(
        'span',
        `practice-result-chip ${res.isCorrect ? 'practice-result-chip--ok' : 'practice-result-chip--no'}`
      );
      chip.textContent = `${idx + 1} ${res.isCorrect ? '✓' : '✕'}`;
      dotsRow.appendChild(chip);
    });

    body.append(stamp, heading, msg, sub, dotsRow);

    // Ponuda za ažuriranje statusa teme u ček-listi (samo kod vežbe pojedinačne teme)
    if (session.mode === 'topic' && session.topic) {
      const currentStatus = getTopicStatus(getState(), session.topic.id);

      if (session.statusApplied === 'mastered') {
        const donePill = h('p', 'practice-status-applied practice-status-applied--mastered');
        donePill.textContent = t(UI_STRINGS.practice.markMasteredDone, script);
        body.appendChild(donePill);
      } else if (session.statusApplied === 'practicing') {
        const donePill = h('p', 'practice-status-applied practice-status-applied--practicing');
        donePill.textContent = t(UI_STRINGS.practice.markPracticingDone, script);
        body.appendChild(donePill);
      } else if (percent >= 80 && currentStatus !== 'mastered') {
        const markBtn = h('button', 'btn practice-mark-status-btn practice-mark-status-btn--mastered', {
          type: 'button',
          'data-practice-mark-status': 'mastered'
        });
        markBtn.textContent = t(UI_STRINGS.practice.markMasteredBtn, script);
        markBtn.addEventListener('click', () => {
          session.statusApplied = 'mastered';
          onSetTopicStatus(session.topic.id, 'mastered');
          render({ focusTarget: 'new-round' });
        });
        body.appendChild(markBtn);
      } else if (percent < 80 && currentStatus === 'todo') {
        const markBtn = h('button', 'btn practice-mark-status-btn practice-mark-status-btn--practicing', {
          type: 'button',
          'data-practice-mark-status': 'practicing'
        });
        markBtn.textContent = t(UI_STRINGS.practice.markPracticingBtn, script);
        markBtn.addEventListener('click', () => {
          session.statusApplied = 'practicing';
          onSetTopicStatus(session.topic.id, 'practicing');
          render({ focusTarget: 'new-round' });
        });
        body.appendChild(markBtn);
      }
    }

    // Glavna dugmad na kraju sesije
    const actions = h('div', 'practice-summary-actions');

    const newRoundBtn = h('button', 'btn btn-primary', {
      type: 'button',
      'data-practice-new-round': 'true'
    });
    newRoundBtn.append(
      createUiIcon('reset', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.practice.newRoundBtn, script))
    );
    newRoundBtn.addEventListener('click', () => restartRound());

    const backBtn = h('button', 'btn btn-secondary', {
      type: 'button',
      'data-practice-back': 'true'
    });
    backBtn.append(
      createUiIcon('arrow-left', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.practice.backToMapBtn, script))
    );
    backBtn.addEventListener('click', () => close());

    actions.append(newRoundBtn, backBtn);
    body.appendChild(actions);

    return body;
  }

  function applyFocus(focusTarget) {
    const root = getRoot();
    if (!root) return;

    if (focusTarget === 'num-input') {
      const numInput = root.querySelector('#practice-num-input');
      if (numInput && !numInput.readOnly) {
        numInput.focus({ preventScroll: true });
        const endPos = numInput.value.length;
        if (typeof numInput.setSelectionRange === 'function') {
          numInput.setSelectionRange(endPos, endPos);
        }
        return;
      }
    }

    if (focusTarget === 'feedback') {
      const fbCard = root.querySelector('.practice-feedback-card');
      if (fbCard) {
        fbCard.focus({ preventScroll: true });
        if (typeof fbCard.scrollIntoView === 'function') {
          fbCard.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
    }

    if (focusTarget === 'next-btn') {
      const nextBtn = root.querySelector('[data-practice-next]');
      if (nextBtn) {
        nextBtn.focus({ preventScroll: false });
        return;
      }
    }

    if (focusTarget === 'hint-btn') {
      const hintBtn = root.querySelector('[data-practice-hint]');
      if (hintBtn) {
        hintBtn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'script-latn') {
      const btn = root.querySelector('[data-practice-script="latn"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'script-cyrl') {
      const btn = root.querySelector('[data-practice-script="cyrl"]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'new-round') {
      const btn = root.querySelector('[data-practice-new-round]');
      if (btn) {
        btn.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'summary') {
      const heading = root.querySelector('.practice-summary-title');
      if (heading) {
        heading.focus({ preventScroll: true });
        return;
      }
    }

    if (focusTarget === 'auto') {
      const numInput = root.querySelector('#practice-num-input');
      if (numInput && !numInput.readOnly) {
        numInput.focus({ preventScroll: true });
        return;
      }
      const dialog = root.querySelector('.practice-sheet');
      if (dialog) {
        dialog.focus({ preventScroll: true });
      }
    }
  }

  function render({ focusTarget = null, preserveScroll = false } = {}) {
    const root = getRoot();
    if (!root) return;

    renderVersion += 1;

    if (!session) {
      root.replaceChildren();
      return;
    }

    const prevScrollTop = preserveScroll
      ? root.querySelector('.practice-backdrop')?.scrollTop || 0
      : 0;

    const script = getState().script;
    root.replaceChildren();

    const backdrop = h('div', 'practice-backdrop');
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        close();
      }
    });

    const dialog = h('section', 'practice-sheet', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'practice-dialog-title',
      tabindex: '-1',
      'data-domain-color': session.domain.colorKey,
      'data-level': session.level.id
    });

    dialog.appendChild(buildHeader(script));

    if (session.finished) {
      dialog.appendChild(buildSummaryBody(script));
    } else {
      const task = getCurrentTask();
      if (task) {
        dialog.appendChild(buildTaskBody(task, script));
      }
    }

    backdrop.appendChild(dialog);
    root.appendChild(backdrop);

    if (preserveScroll && prevScrollTop > 0) {
      backdrop.scrollTop = prevScrollTop;
    }

    if (focusTarget) {
      applyFocus(focusTarget);
    }
  }

  function syncScript() {
    if (!session) return;
    const activeScriptBtn = document.activeElement?.getAttribute?.('data-practice-script');
    const focusTarget =
      activeScriptBtn === 'latn'
        ? 'script-latn'
        : activeScriptBtn === 'cyrl'
          ? 'script-cyrl'
          : null;
    render({ focusTarget, preserveScroll: true });
  }

  return {
    openTopicSession,
    openLevelSession,
    close,
    isOpen,
    syncScript
  };
}
