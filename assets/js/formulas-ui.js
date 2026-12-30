/**
 * Podsetnik formula (5–8. razred) — bogato ilustrovani modalni priručnik sa istaknutim
 * Pitagorinim teoremama za prizmu, piramidu, obrtna tela i ravanske figure.
 * Dostupan sa glavne strane i tokom vežbanja tema (NIKAD tokom probnih testova).
 * Isključivo bezbedne DOM/SVG operacije (createElement, createElementNS, textContent).
 * Nula innerHTML / outerHTML / insertAdjacentHTML.
 */

import { UI_STRINGS } from '../../data/ui-strings.js';
import { t } from './transliterate.js';
import { createUiIcon } from './icons.js';
import { renderPracticeRichText } from './practice-ui.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PALETTE = {
  paper: '#FFFDF8',
  paperSoft: '#FBF7EE',
  ink: '#182026',
  inkSoft: '#4A5560',
  blue: '#1D56B8',
  blueSoft: '#E6F0FF',
  blueDark: '#174391',
  red: '#C8432E',
  redSoft: '#FCEAE6',
  redDark: '#9E3120',
  green: '#1A7557',
  greenSoft: '#E3F5EE',
  greenDark: '#135942',
  ochre: '#D98218',
  ochreSoft: '#FDF1DC',
  ochreDark: '#8A4E08',
  purple: '#6D3B8E',
  purpleSoft: '#F2E9F9'
};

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

function makeFormulaSvg(width, height, ariaLabel) {
  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'formula-svg',
    role: 'img',
    'aria-label': ariaLabel
  });
  svg.appendChild(
    svgEl('rect', {
      x: 2,
      y: 2,
      width: width - 4,
      height: height - 4,
      rx: 10,
      fill: PALETTE.paper,
      stroke: '#DDD4C3',
      'stroke-width': 1.5
    })
  );
  return svg;
}

function drawSvgLabel(svg, x, y, text, opts = {}) {
  const {
    fill = PALETTE.ink,
    size = 13,
    weight = 700,
    anchor = 'middle'
  } = opts;
  svg.appendChild(
    svgEl(
      'text',
      {
        x,
        y,
        'text-anchor': anchor,
        'dominant-baseline': 'central',
        fill,
        'font-family': "'IBM Plex Mono', monospace",
        'font-size': size,
        'font-weight': weight,
        'paint-order': 'stroke',
        stroke: PALETTE.paper,
        'stroke-width': 4,
        'stroke-linejoin': 'round'
      },
      text
    )
  );
}

/**
 * Srpski simbol pravog ugla (četvrtina kruga + tačka) na pravouglom trouglu.
 */
function drawRightAngleMark(svg, vx, vy, ux, uy, wx, wy, radius = 14, color = PALETTE.green) {
  const uLen = Math.hypot(ux, uy) || 1;
  const wLen = Math.hypot(wx, wy) || 1;
  const u1x = ux / uLen;
  const u1y = uy / uLen;
  const w1x = wx / wLen;
  const w1y = wy / wLen;

  const p1x = vx + u1x * radius;
  const p1y = vy + u1y * radius;
  const p2x = vx + w1x * radius;
  const p2y = vy + w1y * radius;

  const cross = u1x * w1y - u1y * w1x;
  const sweep = cross >= 0 ? 1 : 0;

  svg.appendChild(
    svgEl('path', {
      d: `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} A ${radius} ${radius} 0 0 ${sweep} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`,
      fill: 'none',
      stroke: color,
      'stroke-width': 1.8
    })
  );

  const bx = u1x + w1x;
  const by = u1y + w1y;
  const bLen = Math.hypot(bx, by) || 1;
  svg.appendChild(
    svgEl('circle', {
      cx: (vx + (bx / bLen) * radius * 0.56).toFixed(1),
      cy: (vy + (by / bLen) * radius * 0.56).toFixed(1),
      r: 1.9,
      fill: color
    })
  );
}

/* ============================================================================
 * INLINE SVG ILUSTRACIJE SA ISTAKNUTIM PITAGORINIM TEOREMAMA
 * ============================================================================ */

function buildPrismPythagorasSvg(script) {
  const svg = makeFormulaSvg(
    370,
    210,
    t('Prizma sa istaknutim Pitagorinim teoremama za prostornu i bočnu dijagonalu', script)
  );

  // Prava četvorostrana prizma (prednja strana + dubina) — pomerena levo da desna legenda ima čist prostor
  const A = [38, 174];
  const B = [148, 174];
  const C = [194, 144];
  const D = [84, 144];
  const A1 = [38, 58];
  const B1 = [148, 58];
  const C1 = [194, 28];
  const D1 = [84, 28];

  // Obojeni pravougli trougao 1 (zeleni): prostorna dijagonala A–C–C₁ (D² = d² + H²)
  svg.appendChild(
    svgEl('polygon', {
      points: `${A[0]},${A[1]} ${C[0]},${C[1]} ${C1[0]},${C1[1]}`,
      fill: PALETTE.greenSoft,
      'fill-opacity': 0.78,
      stroke: 'none'
    })
  );

  // Obojeni pravougli trougao 2 (plavi): bočna strana A–B–B₁ (d₁² = a² + H²)
  svg.appendChild(
    svgEl('polygon', {
      points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${B1[0]},${B1[1]}`,
      fill: PALETTE.blueSoft,
      'fill-opacity': 0.55,
      stroke: 'none'
    })
  );

  // Skrivene ivice
  const dashed = [
    [A, D],
    [D, C],
    [D, D1]
  ];
  for (const [p, q] of dashed) {
    svg.appendChild(
      svgEl('line', {
        x1: p[0], y1: p[1], x2: q[0], y2: q[1],
        stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4'
      })
    );
  }

  // Vidljive ivice prizme
  const solid = [
    [A, B], [B, C], [A1, B1], [B1, C1], [C1, D1], [D1, A1],
    [A, A1], [B, B1], [C, C1]
  ];
  for (const [p, q] of solid) {
    svg.appendChild(
      svgEl('line', {
        x1: p[0], y1: p[1], x2: q[0], y2: q[1],
        stroke: PALETTE.ink, 'stroke-width': 2.1, 'stroke-linejoin': 'round'
      })
    );
  }

  // Dijagonala osnove d (A–C) i prostorna dijagonala D (A–C₁)
  svg.appendChild(svgEl('line', { x1: A[0], y1: A[1], x2: C[0], y2: C[1], stroke: PALETTE.green, 'stroke-width': 2.3, 'stroke-dasharray': '5 3' }));
  svg.appendChild(svgEl('line', { x1: A[0], y1: A[1], x2: C1[0], y2: C1[1], stroke: PALETTE.greenDark, 'stroke-width': 2.7 }));
  svg.appendChild(svgEl('line', { x1: C[0], y1: C[1], x2: C1[0], y2: C1[1], stroke: PALETTE.green, 'stroke-width': 2.7 }));

  // Bočna dijagonala d₁ (A–B₁)
  svg.appendChild(svgEl('line', { x1: A[0], y1: A[1], x2: B1[0], y2: B1[1], stroke: PALETTE.blue, 'stroke-width': 2.5 }));

  // Pravi uglovi u C (za D² = d² + H²) i B (za d₁² = a² + H²)
  drawRightAngleMark(svg, C[0], C[1], A[0] - C[0], A[1] - C[1], C1[0] - C[0], C1[1] - C[1], 14, PALETTE.green);
  drawRightAngleMark(svg, B[0], B[1], A[0] - B[0], A[1] - B[1], B1[0] - B[0], B1[1] - B[1], 14, PALETTE.blue);

  drawSvgLabel(svg, 93, 189, 'a', { fill: PALETTE.blueDark, size: 13.5 });
  drawSvgLabel(svg, 208, 88, 'H', { fill: PALETTE.greenDark, size: 14 });
  drawSvgLabel(svg, 82, 116, 'd₁', { fill: PALETTE.blueDark, size: 13 });
  drawSvgLabel(svg, 130, 94, 'D', { fill: PALETTE.greenDark, size: 14.5 });
  drawSvgLabel(svg, 136, 158, 'd', { fill: PALETTE.greenDark, size: 13 });

  // Desna legenda dve Pitagorine teoreme (poravnata levo na x=232 sa čistim razmakom od H i desne ivice)
  drawSvgLabel(svg, 232, 62, '1) D² = d² + H²', { fill: PALETTE.greenDark, size: 11.5, anchor: 'start' });
  drawSvgLabel(svg, 232, 86, '2) d₁² = a² + H²', { fill: PALETTE.blueDark, size: 11.5, anchor: 'start' });
  drawSvgLabel(svg, 232, 134, t('[[B]] = osnova', script), { fill: PALETTE.inkSoft, size: 11, anchor: 'start' });
  drawSvgLabel(svg, 232, 152, 'M = O · H', { fill: PALETTE.inkSoft, size: 11, anchor: 'start' });

  return svg;
}

function buildCubeCuboidSvg(script) {
  const svg = makeFormulaSvg(
    360,
    185,
    t('Kvadar i kocka sa prostornom dijagonalom D i dijagonalom osnove d', script)
  );

  const A = [56, 152];
  const B = [180, 152];
  const C = [228, 124];
  const D = [104, 124];
  const A1 = [56, 52];
  const B1 = [180, 52];
  const C1 = [228, 24];
  const D1 = [104, 24];

  // Trougao u osnovi (d² = a² + b²)
  svg.appendChild(
    svgEl('polygon', {
      points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`,
      fill: PALETTE.ochreSoft,
      'fill-opacity': 0.72
    })
  );

  // Vertikalni trougao za prostornu dijagonalu (D² = d² + c²)
  svg.appendChild(
    svgEl('polygon', {
      points: `${A[0]},${A[1]} ${C[0]},${C[1]} ${C1[0]},${C1[1]}`,
      fill: PALETTE.redSoft,
      'fill-opacity': 0.75
    })
  );

  for (const [p, q] of [[A, D], [D, C], [D, D1]]) {
    svg.appendChild(svgEl('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: PALETTE.inkSoft, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
  }
  for (const [p, q] of [[A, B], [B, C], [A1, B1], [B1, C1], [C1, D1], [D1, A1], [A, A1], [B, B1], [C, C1]]) {
    svg.appendChild(svgEl('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: PALETTE.ink, 'stroke-width': 2 }));
  }

  svg.appendChild(svgEl('line', { x1: A[0], y1: A[1], x2: C[0], y2: C[1], stroke: PALETTE.ochreDark, 'stroke-width': 2.2, 'stroke-dasharray': '5 3' }));
  svg.appendChild(svgEl('line', { x1: A[0], y1: A[1], x2: C1[0], y2: C1[1], stroke: PALETTE.red, 'stroke-width': 2.7 }));
  svg.appendChild(svgEl('line', { x1: C[0], y1: C[1], x2: C1[0], y2: C1[1], stroke: PALETTE.red, 'stroke-width': 2.5 }));

  drawRightAngleMark(svg, C[0], C[1], A[0] - C[0], A[1] - C[1], C1[0] - C[0], C1[1] - C[1], 13, PALETTE.red);

  drawSvgLabel(svg, 118, 166, 'a', { fill: PALETTE.ink, size: 13.5 });
  drawSvgLabel(svg, 214, 144, 'b', { fill: PALETTE.ochreDark, size: 13.5 });
  drawSvgLabel(svg, 242, 74, 'c', { fill: PALETTE.redDark, size: 13.5 });
  drawSvgLabel(svg, 148, 134, 'd', { fill: PALETTE.ochreDark, size: 13 });
  drawSvgLabel(svg, 140, 82, 'D', { fill: PALETTE.redDark, size: 14.5 });

  drawSvgLabel(svg, 300, 62, 'd² = a² + b²', { fill: PALETTE.ochreDark, size: 11.5 });
  drawSvgLabel(svg, 300, 86, 'D² = d² + c²', { fill: PALETTE.redDark, size: 11.5 });
  drawSvgLabel(svg, 300, 112, 'a = b = c →', { fill: PALETTE.inkSoft, size: 11 });
  drawSvgLabel(svg, 300, 130, 'D = a√3', { fill: PALETTE.ink, size: 12.5 });

  return svg;
}

function buildPyramidInternalPythagorasSvg(script) {
  const svg = makeFormulaSvg(
    360,
    220,
    t('Pravilna piramida sa istaknutim Pitagorinim teoremama za apotemu h i bočnu ivicu s', script)
  );

  // Pravilna četvorostrana piramida: osnova ABCD, centar O, vrh V, sredina ivice BC = M
  const A = [44, 184];
  const B = [166, 184];
  const C = [220, 144];
  const D = [98, 144];
  const O = [132, 164];
  const M = [193, 164]; // sredina BC
  const V = [132, 34];

  // Trougao 1 (zeleni): V–O–M => h² = H² + r²
  svg.appendChild(
    svgEl('polygon', {
      points: `${V[0]},${V[1]} ${O[0]},${O[1]} ${M[0]},${M[1]}`,
      fill: PALETTE.greenSoft,
      'fill-opacity': 0.85
    })
  );

  // Trougao 2 (plavi): V–O–B => s² = H² + R²
  svg.appendChild(
    svgEl('polygon', {
      points: `${V[0]},${V[1]} ${O[0]},${O[1]} ${B[0]},${B[1]}`,
      fill: PALETTE.blueSoft,
      'fill-opacity': 0.55
    })
  );

  // Skrivene ivice
  for (const [p, q] of [[A, D], [D, C], [V, D]]) {
    svg.appendChild(svgEl('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: PALETTE.inkSoft, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
  }

  // Vidljive ivice piramide
  for (const [p, q] of [[A, B], [B, C], [V, A], [V, B], [V, C]]) {
    svg.appendChild(svgEl('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: PALETTE.ink, 'stroke-width': 2.1, 'stroke-linejoin': 'round' }));
  }

  // Visina H (V–O), r (O–M), apotema h (V–M), R (O–B), bočna ivica s (V–B)
  svg.appendChild(svgEl('line', { x1: V[0], y1: V[1], x2: O[0], y2: O[1], stroke: PALETTE.red, 'stroke-width': 2.5 }));
  svg.appendChild(svgEl('line', { x1: O[0], y1: O[1], x2: M[0], y2: M[1], stroke: PALETTE.green, 'stroke-width': 2.3 }));
  svg.appendChild(svgEl('line', { x1: V[0], y1: V[1], x2: M[0], y2: M[1], stroke: PALETTE.greenDark, 'stroke-width': 2.6 }));
  svg.appendChild(svgEl('line', { x1: O[0], y1: O[1], x2: B[0], y2: B[1], stroke: PALETTE.blue, 'stroke-width': 2.2, 'stroke-dasharray': '4 3' }));
  svg.appendChild(svgEl('line', { x1: V[0], y1: V[1], x2: B[0], y2: B[1], stroke: PALETTE.blueDark, 'stroke-width': 2.4 }));

  // Pravi ugao u O između H i r
  drawRightAngleMark(svg, O[0], O[1], M[0] - O[0], M[1] - O[1], V[0] - O[0], V[1] - O[1], 14, PALETTE.green);

  drawSvgLabel(svg, 121, 104, 'H', { fill: PALETTE.redDark, size: 14 });
  drawSvgLabel(svg, 165, 155, 'r', { fill: PALETTE.greenDark, size: 13 });
  drawSvgLabel(svg, 173, 100, 'h', { fill: PALETTE.greenDark, size: 14 });
  drawSvgLabel(svg, 146, 178, 'R', { fill: PALETTE.blueDark, size: 12.5 });
  drawSvgLabel(svg, 148, 122, 's', { fill: PALETTE.blueDark, size: 13.5 });
  drawSvgLabel(svg, 98, 198, 'a', { fill: PALETTE.ink, size: 13.5 });

  // Desno: 3. Pitagora na izdvojenoj bočnoj strani (s² = h² + (a/2)²)
  const Ttop = [292, 52];
  const Tleft = [246, 164];
  const Tright = [338, 164];
  const Tmid = [292, 164];

  svg.appendChild(
    svgEl('polygon', {
      points: `${Ttop[0]},${Ttop[1]} ${Tleft[0]},${Tleft[1]} ${Tright[0]},${Tright[1]}`,
      fill: PALETTE.paperSoft,
      stroke: PALETTE.ink,
      'stroke-width': 1.9,
      'stroke-linejoin': 'round'
    })
  );
  svg.appendChild(
    svgEl('polygon', {
      points: `${Ttop[0]},${Ttop[1]} ${Tmid[0]},${Tmid[1]} ${Tright[0]},${Tright[1]}`,
      fill: PALETTE.ochreSoft,
      'fill-opacity': 0.85
    })
  );
  svg.appendChild(svgEl('line', { x1: Ttop[0], y1: Ttop[1], x2: Tmid[0], y2: Tmid[1], stroke: PALETTE.greenDark, 'stroke-width': 2.2 }));
  svg.appendChild(svgEl('line', { x1: Ttop[0], y1: Ttop[1], x2: Tright[0], y2: Tright[1], stroke: PALETTE.ochreDark, 'stroke-width': 2.4 }));
  drawRightAngleMark(svg, Tmid[0], Tmid[1], 1, 0, 0, -1, 12, PALETTE.ochreDark);

  drawSvgLabel(svg, 292, 30, t('Bočna strana', script), { fill: PALETTE.inkSoft, size: 11 });
  drawSvgLabel(svg, 282, 114, 'h', { fill: PALETTE.greenDark, size: 13 });
  drawSvgLabel(svg, 324, 108, 's', { fill: PALETTE.ochreDark, size: 13.5 });
  drawSvgLabel(svg, 315, 178, 'a/2', { fill: PALETTE.ochreDark, size: 12 });

  // Dno legende
  drawSvgLabel(svg, 292, 200, 's² = h² + (a/2)²', { fill: PALETTE.ochreDark, size: 11.5 });

  return svg;
}

function buildTetrahedronSvg(script) {
  const svg = makeFormulaSvg(
    360,
    180,
    t('Pravilni tetraedar sa svim jednakim ivicama a i visinom H', script)
  );

  const A = [64, 152];
  const B = [184, 152];
  const C = [138, 116];
  const O = [128, 140];
  const V = [128, 30];

  svg.appendChild(
    svgEl('polygon', {
      points: `${V[0]},${V[1]} ${O[0]},${O[1]} ${B[0]},${B[1]}`,
      fill: PALETTE.purpleSoft,
      'fill-opacity': 0.85
    })
  );

  for (const [p, q] of [[A, C], [C, B], [V, C]]) {
    svg.appendChild(svgEl('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: PALETTE.inkSoft, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
  }
  for (const [p, q] of [[A, B], [V, A], [V, B]]) {
    svg.appendChild(svgEl('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: PALETTE.ink, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
  }

  svg.appendChild(svgEl('line', { x1: V[0], y1: V[1], x2: O[0], y2: O[1], stroke: PALETTE.purple, 'stroke-width': 2.5 }));
  svg.appendChild(svgEl('line', { x1: O[0], y1: O[1], x2: B[0], y2: B[1], stroke: PALETTE.purple, 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
  drawRightAngleMark(svg, O[0], O[1], B[0] - O[0], B[1] - O[1], V[0] - O[0], V[1] - O[1], 12, PALETTE.purple);

  drawSvgLabel(svg, 116, 88, 'H', { fill: PALETTE.purple, size: 14 });
  drawSvgLabel(svg, 166, 88, 'a', { fill: PALETTE.ink, size: 13.5 });
  drawSvgLabel(svg, 122, 165, 'a', { fill: PALETTE.ink, size: 13.5 });
  drawSvgLabel(svg, 158, 142, 'R', { fill: PALETTE.purple, size: 12 });

  drawSvgLabel(svg, 282, 54, 'P = a²√3', { fill: PALETTE.ink, size: 13 });
  drawSvgLabel(svg, 282, 82, 'V = (a³√2)/12', { fill: PALETTE.purple, size: 12.5 });
  drawSvgLabel(svg, 282, 112, 'H² = a² − R²', { fill: PALETTE.inkSoft, size: 11.5 });
  drawSvgLabel(svg, 282, 134, 'H = (a√6)/3', { fill: PALETTE.purple, size: 12 });

  return svg;
}

function buildConeCylinderSvg(script) {
  const svg = makeFormulaSvg(
    360,
    185,
    t('Valjak i kupa sa istaknutim pravouglim trouglom u osnom preseku', script)
  );

  // Levo: Valjak sa osnim presekom i dijagonalom d² = (2r)² + H²
  const cx1 = 96;
  const rx1 = 48;
  const ry1 = 13;
  const topY = 44;
  const botY = 148;

  svg.appendChild(svgEl('rect', { x: cx1 - rx1, y: topY, width: rx1 * 2, height: botY - topY, fill: PALETTE.blueSoft, 'fill-opacity': 0.45 }));
  svg.appendChild(svgEl('ellipse', { cx: cx1, cy: topY, rx: rx1, ry: ry1, fill: PALETTE.paper, stroke: PALETTE.ink, 'stroke-width': 2 }));
  svg.appendChild(svgEl('path', { d: `M ${cx1 - rx1} ${botY} A ${rx1} ${ry1} 0 0 0 ${cx1 + rx1} ${botY}`, fill: 'none', stroke: PALETTE.ink, 'stroke-width': 2 }));
  svg.appendChild(svgEl('path', { d: `M ${cx1 - rx1} ${botY} A ${rx1} ${ry1} 0 0 1 ${cx1 + rx1} ${botY}`, fill: 'none', stroke: PALETTE.inkSoft, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }));
  svg.appendChild(svgEl('line', { x1: cx1 - rx1, y1: topY, x2: cx1 - rx1, y2: botY, stroke: PALETTE.ink, 'stroke-width': 2 }));
  svg.appendChild(svgEl('line', { x1: cx1 + rx1, y1: topY, x2: cx1 + rx1, y2: botY, stroke: PALETTE.ink, 'stroke-width': 2 }));
  svg.appendChild(svgEl('line', { x1: cx1 - rx1, y1: botY, x2: cx1 + rx1, y2: topY, stroke: PALETTE.blue, 'stroke-width': 2.4 }));
  svg.appendChild(svgEl('line', { x1: cx1 - rx1, y1: botY, x2: cx1 + rx1, y2: botY, stroke: PALETTE.blueDark, 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
  drawRightAngleMark(svg, cx1 + rx1, botY, -1, 0, 0, -1, 12, PALETTE.blue);

  drawSvgLabel(svg, cx1, 20, t('Valjak', script), { fill: PALETTE.ink, size: 12.5 });
  drawSvgLabel(svg, cx1 + rx1 + 12, 98, 'H', { fill: PALETTE.blueDark, size: 13 });
  drawSvgLabel(svg, cx1, botY + 21, '2r', { fill: PALETTE.blueDark, size: 12.5 });
  drawSvgLabel(svg, cx1 - 8, 92, 'd', { fill: PALETTE.blue, size: 13.5 });

  // Desno: Kupa sa pravouglim trouglom (H, r, s) => s² = r² + H²
  const cx2 = 264;
  const rx2 = 54;
  const ry2 = 14;
  const apexY = 38;

  svg.appendChild(svgEl('polygon', { points: `${cx2},${apexY} ${cx2},${botY} ${cx2 + rx2},${botY}`, fill: PALETTE.redSoft, 'fill-opacity': 0.8 }));
  svg.appendChild(svgEl('path', { d: `M ${cx2 - rx2} ${botY} A ${rx2} ${ry2} 0 0 0 ${cx2 + rx2} ${botY}`, fill: 'none', stroke: PALETTE.ink, 'stroke-width': 2 }));
  svg.appendChild(svgEl('path', { d: `M ${cx2 - rx2} ${botY} A ${rx2} ${ry2} 0 0 1 ${cx2 + rx2} ${botY}`, fill: 'none', stroke: PALETTE.inkSoft, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }));
  svg.appendChild(svgEl('line', { x1: cx2, y1: apexY, x2: cx2 - rx2, y2: botY, stroke: PALETTE.ink, 'stroke-width': 2 }));
  svg.appendChild(svgEl('line', { x1: cx2, y1: apexY, x2: cx2 + rx2, y2: botY, stroke: PALETTE.red, 'stroke-width': 2.5 }));
  svg.appendChild(svgEl('line', { x1: cx2, y1: apexY, x2: cx2, y2: botY, stroke: PALETTE.redDark, 'stroke-width': 2.3 }));
  svg.appendChild(svgEl('line', { x1: cx2, y1: botY, x2: cx2 + rx2, y2: botY, stroke: PALETTE.redDark, 'stroke-width': 2.3 }));
  drawRightAngleMark(svg, cx2, botY, 1, 0, 0, -1, 13, PALETTE.red);

  drawSvgLabel(svg, cx2, 20, t('Kupa', script), { fill: PALETTE.ink, size: 12.5 });
  drawSvgLabel(svg, cx2 - 12, 98, 'H', { fill: PALETTE.redDark, size: 13.5 });
  drawSvgLabel(svg, cx2 + rx2 / 2, botY + 21, 'r', { fill: PALETTE.redDark, size: 13.5 });
  drawSvgLabel(svg, cx2 + rx2 / 2 + 14, 90, 's', { fill: PALETTE.red, size: 14 });

  return svg;
}

/* ============================================================================
 * PODACI ZA 5 SEKCIJA PODSETNIKA FORMULA
 * ============================================================================ */

const FORMULA_TABS = [
  {
    id: 'prizma',
    label: 'Prizma, kocka, kvadar',
    cards: [
      {
        title: 'Prava prizma (opšte formule preko [[B]] i [[M]])',
        accent: 'd3',
        svgBuilder: buildPrismPythagorasSvg,
        items: [
          { label: 'Površina', formula: '[[P = 2B + M]]', note: 'Dve podudarne osnove ([[B]]) + omotač ([[M]]).' },
          { label: 'Zapremina', formula: '[[V = B · H]]', note: 'Površina osnove puta visina prizme [[H]].' },
          { label: 'Omotač', formula: '[[M = O · H]]', note: 'Obim osnove [[O]] pomnožen visinom prizme [[H]].' },
          { label: 'Pitagora 1 (prostorna dijagonala)', formula: '[[D² = d² + H²]]', note: 'Pravougli trougao: dijagonala osnove [[d]] i visina prizme [[H]].' },
          { label: 'Pitagora 2 (bočna dijagonala)', formula: '[[d₁² = a² + H²]]', note: 'Pravougli trougao u bočnoj strani: osnovna ivica [[a]] i visina [[H]].' }
        ],
        table: {
          headers: ['Pravilna prizma (ivica [[a]])', 'Osnova [[B]]', 'Omotač [[M]]', 'Dijagonala osnove [[d]]'],
          rows: [
            ['Trostrana', '[[B = (a²√3)/4]]', '[[M = 3aH]]', 'nema (visina [[h = (a√3)/2]])'],
            ['Četvorostrana', '[[B = a²]]', '[[M = 4aH]]', '[[d = a√2]]'],
            ['Šestostrana', '[[B = (3a²√3)/2]]', '[[M = 6aH]]', 'veća [[2a]], manja [[a√3]]']
          ]
        }
      },
      {
        title: 'Kocka i kvadar (konačne formule)',
        accent: 'd1',
        svgBuilder: buildCubeCuboidSvg,
        items: [
          { label: 'Kocka — površina i zapremina', formula: '[[P = 6a²]],  [[V = a³]]', note: 'Svih 6 strana su podudarni kvadrati ivice [[a]].' },
          { label: 'Kocka — dijagonale (Pitagora)', formula: '[[d = a√2]],  [[D = a√3]]', note: 'Iz [[d² = a² + a²]] i [[D² = d² + a² = 3a²]].' },
          { label: 'Kvadar — površina', formula: '[[P = 2(ab + ac + bc)]]', note: 'Zbir površina sva tri para naspramnih pravougaonika.' },
          { label: 'Kvadar — zapremina', formula: '[[V = a · b · c]]', note: 'Proizvod dužine, širine i visine.' },
          { label: 'Kvadar — Pitagora za dijagonale', formula: '[[d² = a² + b²]],  [[D² = a² + b² + c²]]', note: 'Dijagonala osnove [[d]] i prostorna dijagonala [[D]] ([[D² = d² + c²]]).' }
        ]
      }
    ]
  },
  {
    id: 'piramida',
    label: 'Piramida i tetraedar',
    cards: [
      {
        title: 'Pravilna piramida (preko [[B]] i [[M]] + 3 Pitagorine teoreme)',
        accent: 'd4',
        svgBuilder: buildPyramidInternalPythagorasSvg,
        items: [
          { label: 'Površina', formula: '[[P = B + M]]', note: 'Jedna osnova [[B]] + omotač [[M]] (bočni trouglovi).' },
          { label: 'Zapremina', formula: '[[V = (B · H)/3]]', note: 'Trećina zapremine prizme iste osnove [[B]] i visine [[H]].' },
          { label: 'Omotač pravilne piramide', formula: '[[M = (O · h)/2]]', note: 'Gde je [[O]] obim osnove, a [[h]] apotema (visina bočne strane).' },
          { label: 'Pitagora 1 (unutrašnji trougao)', formula: '[[h² = H² + r²]]', note: 'Povezuje visinu [[H]], apotemu [[h]] i poluprečnik upisanog kruga osnove [[r]].' },
          { label: 'Pitagora 2 (dijagonalni trougao)', formula: '[[s² = H² + R²]]', note: 'Povezuje visinu [[H]], bočnu ivicu [[s]] i poluprečnik opisanog kruga [[R]].' },
          { label: 'Pitagora 3 (bočna strana)', formula: '[[s² = h² + (a/2)²]]', note: 'U jednom bočnom trouglu: apotema [[h]], pola ivice [[a/2]] i bočna ivica [[s]].' }
        ],
        table: {
          headers: ['Pravilna piramida (ivica [[a]])', 'Osnova [[B]]', 'Omotač [[M]]', '[[r]] (upisani)', '[[R]] (opisani)'],
          rows: [
            ['Četvorostrana', '[[a²]]', '[[2ah]]', '[[a/2]]', '[[(a√2)/2]]'],
            ['Trostrana', '[[(a²√3)/4]]', '[[(3ah)/2]]', '[[(a√3)/6]]', '[[(a√3)/3]]'],
            ['Šestostrana', '[[(3a²√3)/2]]', '[[3ah]]', '[[(a√3)/2]]', '[[a]]']
          ]
        }
      },
      {
        title: 'Pravilni tetraedar (konačne formule)',
        accent: 'd5',
        svgBuilder: buildTetrahedronSvg,
        items: [
          { label: 'Površina (4 jednakostranična trougla)', formula: '[[P = a²√3]]', note: 'Sve 4 strane su podudarni jednakostranični trouglovi ivice [[a]].' },
          { label: 'Zapremina', formula: '[[V = (a³√2)/12]]', note: 'Konačna formula dobijena iz [[V = (B · H)/3]].' },
          { label: 'Apotema (visina strane)', formula: '[[h = (a√3)/2]]', note: 'Visina jednakostraničnog trougla ivice [[a]].' },
          { label: 'Visina tetraedra (Pitagora)', formula: '[[H = (a√6)/3]]', note: 'Iz pravouglog trougla [[H² = a² − R²]], gde je [[R = (a√3)/3]].' }
        ]
      }
    ]
  },
  {
    id: 'obrtna',
    label: 'Valjak, kupa, lopta',
    cards: [
      {
        title: 'Valjak i kupa (preko [[B]] i [[M]] + osni presek)',
        accent: 'd2',
        svgBuilder: buildConeCylinderSvg,
        items: [
          { label: 'Valjak — osnova i omotač', formula: '[[B = r²π]],  [[M = 2rπH]]', note: 'Razvijeni omotač valjka je pravougaonik stranica [[2rπ]] i [[H]].' },
          { label: 'Valjak — površina i zapremina', formula: '[[P = 2B + M = 2rπ(r + H)]],  [[V = B · H = r²πH]]', note: 'Osni presek je pravougaonik [[2r × H]]; dijagonala: [[d² = (2r)² + H²]].' },
          { label: 'Kupa — osnova i omotač', formula: '[[B = r²π]],  [[M = rπs]]', note: 'Gde je [[s]] izvodnica (krak osnog preseka).' },
          { label: 'Kupa — površina i zapremina', formula: '[[P = B + M = rπ(r + s)]],  [[V = (B · H)/3 = (r²πH)/3]]', note: 'Zapremina kupe je trećina zapremine valjka istih [[r]] i [[H]].' },
          { label: 'Kupa — Pitagora u osnom preseku', formula: '[[s² = r² + H²]]', note: 'Osni presek je jednakokraki trougao osnovice [[2r]] i kraka [[s]].' }
        ]
      },
      {
        title: 'Lopta',
        accent: 'd1',
        items: [
          { label: 'Površina lopte', formula: '[[P = 4r²π]]', note: 'Četiri puta površina velikog kruga lopte.' },
          { label: 'Zapremina lopte', formula: '[[V = (4r³π)/3]]', note: 'Ako je dat prečnik [[d]], uvek prvo podeli sa 2: [[r = d/2]].' }
        ]
      }
    ]
  },
  {
    id: 'ravan',
    label: 'Ravanske figure',
    cards: [
      {
        title: 'Trougao, Pitagora i četvorouglovi',
        accent: 'd3',
        items: [
          { label: 'Pitagorina teorema', formula: '[[c² = a² + b²]]', note: 'Najčešće trojke: [[(3, 4, 5)]], [[(5, 12, 13)]], [[(8, 15, 17)]], [[(7, 24, 25)]].' },
          { label: 'Trougao (opšti i pravougli)', formula: '[[P = (a · hₐ)/2]],  [[P = (a · b)/2]]', note: 'Za pravougli trougao važi [[P = (a · b)/2]] (katete [[a, b]]). Zbir uglova je [[180°]].' },
          { label: 'Jednakostranični trougao', formula: '[[h = (a√3)/2]],  [[P = (a²√3)/4]]', note: 'Svaki ugao iznosi [[60°]].' },
          { label: 'Romb i deltoid', formula: '[[P = (d₁ · d₂)/2]],  [[a² = (d₁/2)² + (d₂/2)²]]', note: 'Površina važi za oba, a Pitagorina relacija važi za romb (dijagonale se polove pod pravim uglom).' },
          { label: 'Trapez', formula: '[[P = ((a + b)/2) · h]],  [[m = (a + b)/2]]', note: 'Srednja linija [[m]] jednaka je poluzbiru osnovica.' }
        ]
      },
      {
        title: 'Krug i pravilni mnogougao',
        accent: 'd4',
        items: [
          { label: 'Krug (obim i površina)', formula: '[[O = 2rπ = dπ]],  [[P = r²π]]', note: 'Približna vrednost kada zadatak traži: [[π ≈ 3,14]].' },
          { label: 'Kružni luk i isečak (ugao α)', formula: '[[l = (rπα)/180°]],  [[Pᵢ = (r²πα)/360°]]', note: 'Deo kruga koji odgovara centralnom uglu [[α]].' },
          { label: 'Uglovi i dijagonale [[n]]-tougla', formula: '[[Sₙ = (n − 2) · 180°]],  [[Dₙ = (n(n − 3))/2]]', note: 'Spoljašnji ugao pravilnog [[n]]-tougla: [[α₁ = 360°/n]].' }
        ]
      }
    ]
  },
  {
    id: 'algebra',
    label: 'Algebra, jedinice, podaci',
    cards: [
      {
        title: 'Algebarske formule i linearna funkcija',
        accent: 'd2',
        items: [
          { label: 'Kvadrat binoma', formula: '[[(a ± b)² = a² ± 2ab + b²]]', note: 'Ne zaboravi dvostruki proizvod [[±2ab]]!' },
          { label: 'Razlika kvadrata', formula: '[[a² − b² = (a − b)(a + b)]]', note: 'Odlično za brzo računanje i skraćivanje razlomaka.' },
          { label: 'Linearna funkcija', formula: '[[y = kx + n]]', note: '[[k > 0]] rastuća, [[k < 0]] opadajuća; paralelne prave imaju [[k₁ = k₂]]; presek sa [[y]]-osom je [[(0, n)]].' },
          { label: 'Koren i stepen', formula: '[[√(a · b) = √a · √b]],  [[√(a²) = |a|]]', note: 'Prva formula važi za [[a, b ≥ 0]]; koren kvadrata daje apsolutnu vrednost (uvek nenegativan broj).' }
        ]
      },
      {
        title: 'Merne jedinice i obrada podataka',
        accent: 'd5',
        items: [
          { label: 'Zapremina i tečnost', formula: '[[1 dm³ = 1 l]],  [[1 m³ = 1 000 l]],  [[1 l = 1 000 ml]]', note: 'Svaki korak kod kubnih jedinica množi ili deli sa [[1 000]].' },
          { label: 'Površina zemljišta', formula: '[[1 a = 100 m²]],  [[1 ha = 100 a = 10 000 m²]]', note: 'Kod kvadratnih jedinica korak je [[100]] ([[1 m² = 10 000 cm²]]).' },
          { label: 'Brzina i procenti', formula: '[[v = s/t]],  [[1 m/s = 3,6 km/h]]', note: 'Povećanje za [[p%]] množi sa [[1 + p/100]], sniženje sa [[1 − p/100]].' },
          { label: 'Prosek, medijana i verovatnoća', formula: '[[x̄ = (x₁ + ... + xₙ)/n]],  [[p = m/n]]', note: 'Za medijanu podatke OBAVEZNO prvo poređaj od najmanjeg ka najvećem!' }
        ]
      }
    ]
  }
];

function getFocusableElements(container) {
  if (!container) return [];
  const selector = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll(selector)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

/**
 * Kreira kontroler za modal „Podsetnik formula“.
 */
export function createFormulasController(callbacks) {
  const { getState, onScriptChange, onAnnounce } = callbacks;

  let open = false;
  let activeTab = 'prizma';
  let triggerEl = null;
  let keydownBound = false;

  function getRoot() {
    return document.getElementById('formulas-modal-root');
  }

  function isOpen() {
    return open;
  }

  function openFormulas(initialTab = null, sourceEl = null) {
    if (initialTab && FORMULA_TABS.some((tab) => tab.id === initialTab)) {
      activeTab = initialTab;
    }
    triggerEl = sourceEl || document.activeElement;
    open = true;

    document.documentElement.classList.add('formulas-modal-open');
    document.body.classList.add('formulas-modal-open');

    if (!keydownBound) {
      document.addEventListener('keydown', handleKeydown);
      keydownBound = true;
    }

    render({ focusTarget: 'close-btn' });
    if (typeof onAnnounce === 'function') {
      onAnnounce(t(UI_STRINGS.formulas.dialogTitle, getState().script));
    }
  }

  function close() {
    if (!open) return;
    open = false;

    const root = getRoot();
    if (root) root.replaceChildren();

    document.documentElement.classList.remove('formulas-modal-open');
    document.body.classList.remove('formulas-modal-open');

    if (keydownBound) {
      document.removeEventListener('keydown', handleKeydown);
      keydownBound = false;
    }

    const toFocus = triggerEl && triggerEl.isConnected ? triggerEl : document.getElementById('btn-open-formulas');
    triggerEl = null;
    if (toFocus && typeof toFocus.focus === 'function') {
      toFocus.focus({ preventScroll: true });
    }
  }

  function handleKeydown(event) {
    if (!open) return;
    const dialog = getRoot()?.querySelector('.formulas-sheet');
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    if (event.key === 'Tab' && dialog) {
      const focusables = getFocusableElements(dialog);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    }
  }

  function render({ focusTarget = null } = {}) {
    const root = getRoot();
    if (!root) return;
    if (!open) {
      root.replaceChildren();
      return;
    }

    const script = getState().script;
    root.replaceChildren();

    const backdrop = h('div', 'practice-backdrop formulas-backdrop');
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });

    const dialog = h('section', 'practice-sheet formulas-sheet', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'formulas-dialog-title',
      tabindex: '-1'
    });

    // Zaglavlje
    const header = h('header', 'practice-header formulas-header');
    const topRow = h('div', 'practice-header-top');

    const meta = h('div', 'practice-header-meta');
    const badge = h('span', 'practice-code-badge formulas-code-badge');
    badge.append(
      createUiIcon('compass', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.formulas.eyebrow, script))
    );
    const title = h('h2', 'practice-title', { id: 'formulas-dialog-title' });
    title.textContent = t(UI_STRINGS.formulas.dialogTitle, script);
    meta.append(badge, title);

    const controls = h('div', 'practice-header-controls');
    const scriptGroup = h('div', 'script-switch practice-script-switch', {
      role: 'group',
      'aria-label': t(UI_STRINGS.scriptSwitchLabel, script)
    });
    const latBtn = h('button', 'script-btn', {
      type: 'button',
      'data-formulas-script': 'latn',
      'aria-pressed': String(script === 'latn'),
      lang: 'sr-Latn'
    });
    latBtn.textContent = 'Lat';
    latBtn.addEventListener('click', () => {
      if (getState().script !== 'latn') onScriptChange('latn');
    });
    const cyrBtn = h('button', 'script-btn', {
      type: 'button',
      'data-formulas-script': 'cyrl',
      'aria-pressed': String(script === 'cyrl'),
      lang: 'sr-Cyrl'
    });
    cyrBtn.textContent = 'Ћир';
    cyrBtn.addEventListener('click', () => {
      if (getState().script !== 'cyrl') onScriptChange('cyrl');
    });
    scriptGroup.append(latBtn, cyrBtn);

    const closeBtn = h('button', 'practice-close-btn', {
      type: 'button',
      'data-formulas-close': 'true',
      'aria-label': t(UI_STRINGS.formulas.closeAria, script)
    });
    closeBtn.append(
      createUiIcon('close', 'ui-svg'),
      document.createTextNode(t(UI_STRINGS.formulas.closeBtn, script))
    );
    closeBtn.addEventListener('click', () => close());

    controls.append(scriptGroup, closeBtn);
    topRow.append(meta, controls);
    header.appendChild(topRow);

    // Tabovi po celinama
    const tabsBar = h('div', 'formulas-tabs', { role: 'tablist', 'aria-label': t(UI_STRINGS.formulas.tabsAria, script) });
    for (const tab of FORMULA_TABS) {
      const isSelected = tab.id === activeTab;
      const tabBtn = h('button', `formulas-tab-btn${isSelected ? ' is-active' : ''}`, {
        type: 'button',
        role: 'tab',
        'aria-selected': String(isSelected),
        'data-formula-tab': tab.id
      });
      tabBtn.textContent = t(tab.label, script);
      tabBtn.addEventListener('click', () => {
        if (activeTab === tab.id) return;
        activeTab = tab.id;
        render({ focusTarget: `tab-${tab.id}` });
      });
      tabsBar.appendChild(tabBtn);
    }
    header.appendChild(tabsBar);

    // Telo aktivnog taba
    const body = h('div', 'practice-body formulas-body');
    const noteBar = h('p', 'formulas-intro-note');
    noteBar.textContent = t(UI_STRINGS.formulas.practiceOnlyNote, script);
    body.appendChild(noteBar);

    const tabObj = FORMULA_TABS.find((tb) => tb.id === activeTab) || FORMULA_TABS[0];
    for (const cardDef of tabObj.cards) {
      const card = h('article', 'formula-card', { 'data-domain-color': cardDef.accent || 'd1' });
      const cardHead = h('h3', 'formula-card-title');
      cardHead.textContent = t(cardDef.title, script);
      card.appendChild(cardHead);

      if (typeof cardDef.svgBuilder === 'function') {
        const svgWrap = h('div', 'formula-svg-wrap');
        svgWrap.appendChild(cardDef.svgBuilder(script));
        card.appendChild(svgWrap);
      }

      const list = h('div', 'formula-items-list');
      for (const item of cardDef.items) {
        const row = h('div', 'formula-item-row');
        const labelEl = h('div', 'formula-item-label');
        labelEl.textContent = t(item.label, script);

        const exprEl = h('div', 'formula-item-expr');
        renderPracticeRichText(exprEl, item.formula, script);

        const noteEl = h('div', 'formula-item-note');
        renderPracticeRichText(noteEl, item.note, script);

        row.append(labelEl, exprEl, noteEl);
        list.appendChild(row);
      }
      card.appendChild(list);

      if (cardDef.table) {
        const tblWrap = h('div', 'formula-table-wrap');
        const table = h('table', 'formula-ref-table');
        const thead = h('thead');
        const trH = h('tr');
        for (const hText of cardDef.table.headers) {
          const th = h('th');
          renderPracticeRichText(th, hText, script);
          trH.appendChild(th);
        }
        thead.appendChild(trH);

        const tbody = h('tbody');
        for (const rCells of cardDef.table.rows) {
          const tr = h('tr');
          rCells.forEach((cellText, cIdx) => {
            const td = h(cIdx === 0 ? 'th' : 'td', cIdx === 0 ? 'formula-ref-rowhead' : '');
            renderPracticeRichText(td, cellText, script);
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        }
        table.append(thead, tbody);
        tblWrap.appendChild(table);
        card.appendChild(tblWrap);
      }

      body.appendChild(card);
    }

    dialog.append(header, body);
    backdrop.appendChild(dialog);
    root.appendChild(backdrop);

    if (focusTarget === 'close-btn') {
      closeBtn.focus({ preventScroll: true });
    } else if (focusTarget && focusTarget.startsWith('tab-')) {
      const targetTab = root.querySelector(`[data-formula-tab="${CSS.escape(focusTarget.slice(4))}"]`);
      if (targetTab) targetTab.focus({ preventScroll: true });
    }
  }

  function syncScript() {
    if (!open) return;
    render();
  }

  return {
    openFormulas,
    close,
    isOpen,
    syncScript
  };
}

export { FORMULA_TABS };
