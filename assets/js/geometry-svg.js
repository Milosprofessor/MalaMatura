/**
 * Vizuelni SVG modul za oblast Geometrija — Osnovni nivo (MA.1.3).
 *
 * Podržava svih 8 tipova geometrijskih prikaza (geo-angle, geo-polygon,
 * geo-symmetry-shape, geo-grid, geo-circle, geo-solid, geo-net, geo-revolve)
 * u toplom taktilnom stilu radne sveske i po srpskim školskim standardima:
 * - pravi ugao isključivo kao kružni luk sa tačkom u sredini (nikada kvadratić),
 * - trigonometrijska vernost svih uglova i dužina stranica,
 * - isprekidane nevidljive ivice na 3D telima i unutrašnje linije savijanja na mrežama,
 * - isključivo bezbedne DOM operacije (createElementNS / textContent), bez innerHTML.
 */

import { UI_STRINGS } from '../../data/ui-strings.js';
import { t } from './transliterate.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PALETTE = {
  paper: '#FFFDF8',
  paperBorder: '#DDD4C3',
  paperTint: '#F4EDE0',
  paperShade: '#EAE0CD',
  ink: '#182026',
  inkMuted: '#4A5560',
  inkSoft: '#636F7A',
  green: '#1A7557',
  greenDark: '#135942',
  greenSoft: '#E3F5EE',
  blue: '#1D56B8',
  blueDark: '#174391',
  blueSoft: '#E6F0FF',
  red: '#C8432E',
  redDark: '#9E3120',
  redSoft: '#FCEAE6',
  gridLine: '#DDD4C3',
  gridFrame: '#B8AE9A'
};

const FONT_MONO = 'IBM Plex Mono, ui-monospace, monospace';
const FONT_SANS = 'IBM Plex Sans, -apple-system, sans-serif';

const DEG = Math.PI / 180;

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

function f(n) {
  return Number(n).toFixed(2);
}

function normDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Matematički polarni koordinatni sistem (0° desno, 90° gore, CCW) u SVG koordinate.
 */
function pointAt(cx, cy, r, deg) {
  const rad = deg * DEG;
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad)
  };
}

/**
 * Ugao vektora (p1 -> p2) u matematičkim stepenima [0, 360).
 */
function angleDegBetween(p1, p2) {
  return normDeg(Math.atan2(-(p2.y - p1.y), p2.x - p1.x) / DEG);
}

function createGeoSvg(width, height, ariaLabel) {
  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-geo-svg',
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
      stroke: PALETTE.paperBorder,
      'stroke-width': 1.5
    })
  );

  return svg;
}

/**
 * Čitljiva SVG tekstualna oznaka sa suptilnim papirnim haloom da nikada ne bude
 * nečitljiva ako je blizu linije.
 */
function drawLabel(svg, x, y, text, opts = {}) {
  const {
    fill = PALETTE.ink,
    size = 14,
    weight = 700,
    anchor = 'middle',
    baseline = 'central',
    font = FONT_MONO,
    halo = true,
    italic = false
  } = opts;

  const attrs = {
    x: f(x),
    y: f(y),
    'text-anchor': anchor,
    'dominant-baseline': baseline,
    fill,
    'font-family': font,
    'font-size': size,
    'font-weight': weight
  };
  if (italic) {
    attrs['font-style'] = 'italic';
  }
  if (halo) {
    attrs['paint-order'] = 'stroke';
    attrs.stroke = PALETTE.paper;
    attrs['stroke-width'] = 4;
    attrs['stroke-linejoin'] = 'round';
  }
  svg.appendChild(svgEl('text', attrs, text));
}

/**
 * Mali papirni pečat za slova tačaka na mreži (M, N, P, Q, A, O, s, v).
 */
function drawBadge(svg, x, y, text, opts = {}) {
  const {
    fill = PALETTE.paper,
    stroke = PALETTE.ink,
    textColor = PALETTE.ink,
    size = 13,
    padX = 6,
    height = 22
  } = opts;

  const charW = size * 0.64;
  const w = Math.max(22, Math.ceil(String(text).length * charW + padX * 2));
  svg.appendChild(
    svgEl('rect', {
      x: f(x - w / 2),
      y: f(y - height / 2),
      width: f(w),
      height: f(height),
      rx: 5,
      fill,
      stroke,
      'stroke-width': 1.5
    })
  );
  svg.appendChild(
    svgEl(
      'text',
      {
        x: f(x),
        y: f(y + 0.5),
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        fill: textColor,
        'font-family': FONT_MONO,
        'font-size': size,
        'font-weight': 700
      },
      text
    )
  );
}

/**
 * Kružni isečak + luk u matematičkom CCW smeru od startDeg do endDeg.
 */
function drawAngleSector(svg, cx, cy, r, startDeg, endDeg, opts = {}) {
  const {
    fill = PALETTE.blueSoft,
    fillOpacity = 0.85,
    stroke = PALETTE.blue,
    strokeWidth = 2.2
  } = opts;

  const span = normDeg(endDeg - startDeg);
  if (span < 0.5) return;

  const p1 = pointAt(cx, cy, r, startDeg);
  const p2 = pointAt(cx, cy, r, startDeg + span);
  const largeArc = span > 180 ? 1 : 0;

  if (fill && fill !== 'none') {
    svg.appendChild(
      svgEl('path', {
        d: `M ${f(cx)} ${f(cy)} L ${f(p1.x)} ${f(p1.y)} A ${f(r)} ${f(r)} 0 ${largeArc} 0 ${f(p2.x)} ${f(p2.y)} Z`,
        fill,
        'fill-opacity': fillOpacity,
        stroke: 'none'
      })
    );
  }

  svg.appendChild(
    svgEl('path', {
      d: `M ${f(p1.x)} ${f(p1.y)} A ${f(r)} ${f(r)} 0 ${largeArc} 0 ${f(p2.x)} ${f(p2.y)}`,
      fill: 'none',
      stroke,
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round'
    })
  );
}

/**
 * OBAVEZNI SRPSKI ŠKOLSKI STANDARD ZA PRAVI UGAO:
 * Isključivo kružni luk sa tačkom u sredini — nikada kvadratić!
 */
function drawRightAngleArcWithDot(svg, cx, cy, r, startDeg, endDeg, opts = {}) {
  const {
    fill = PALETTE.greenSoft,
    stroke = PALETTE.green,
    dotColor = stroke,
    strokeWidth = 2.2
  } = opts;

  const span = normDeg(endDeg - startDeg);
  drawAngleSector(svg, cx, cy, r, startDeg, startDeg + span, {
    fill,
    fillOpacity: 0.78,
    stroke,
    strokeWidth
  });

  const midDeg = startDeg + span / 2;
  const dot = pointAt(cx, cy, r * 0.54, midDeg);
  svg.appendChild(
    svgEl('circle', {
      cx: f(dot.x),
      cy: f(dot.y),
      r: 2.8,
      fill: dotColor
    })
  );
}

function drawPoint(svg, x, y, opts = {}) {
  const { r = 4, fill = PALETTE.ink, stroke = PALETTE.paper, strokeWidth = 1.6 } = opts;
  svg.appendChild(
    svgEl('circle', {
      cx: f(x),
      cy: f(y),
      r: f(r),
      fill,
      stroke,
      'stroke-width': strokeWidth
    })
  );
}

function drawArrowHead(svg, x1, y1, x2, y2, size = 9, color = PALETTE.ink, strokeWidth = 2.2) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const spread = 0.44;
  const p1x = x2 - size * Math.cos(angle - spread);
  const p1y = y2 - size * Math.sin(angle - spread);
  const p2x = x2 - size * Math.cos(angle + spread);
  const p2y = y2 - size * Math.sin(angle + spread);

  svg.appendChild(
    svgEl('polyline', {
      points: `${f(p1x)},${f(p1y)} ${f(x2)},${f(y2)} ${f(p2x)},${f(p2y)}`,
      fill: 'none',
      stroke: color,
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );
}

/**
 * Strelica(e) paralelnosti `>` na sredini duži (x1, y1) -> (x2, y2).
 */
function drawParallelArrow(svg, x1, y1, x2, y2, count = 1, color = PALETTE.green, posT = 0.5) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const size = 7;
  const spacing = 6;

  for (let i = 0; i < count; i += 1) {
    const offset = (i - (count - 1) / 2) * spacing;
    const mx = x1 + dx * posT + ux * offset;
    const my = y1 + dy * posT + uy * offset;
    const tipX = mx + ux * (size * 0.45);
    const tipY = my + uy * (size * 0.45);
    const backX = mx - ux * (size * 0.55);
    const backY = my - uy * (size * 0.55);
    svg.appendChild(
      svgEl('polyline', {
        points: `${f(backX + nx * size * 0.6)},${f(backY + ny * size * 0.6)} ${f(tipX)},${f(tipY)} ${f(backX - nx * size * 0.6)},${f(backY - ny * size * 0.6)}`,
        fill: 'none',
        stroke: color,
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    );
  }
}

/**
 * Crtica(e) jednakosti stranica na sredini duži.
 */
function drawTickMark(svg, x1, y1, x2, y2, count = 1, color = PALETTE.green) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const halfTick = 6.5;
  const spacing = 5.5;

  for (let i = 0; i < count; i += 1) {
    const offset = (i - (count - 1) / 2) * spacing;
    const mx = (x1 + x2) / 2 + ux * offset;
    const my = (y1 + y2) / 2 + uy * offset;
    svg.appendChild(
      svgEl('line', {
        x1: f(mx - nx * halfTick),
        y1: f(my - ny * halfTick),
        x2: f(mx + nx * halfTick),
        y2: f(my + ny * halfTick),
        stroke: color,
        'stroke-width': 2.2,
        'stroke-linecap': 'round'
      })
    );
  }
}

/**
 * Uniformno skalira i centrira skup tačaka iz matematičkog koordinatnog sistema
 * (y nagore) u zadati SVG pravougaonik { left, right, top, bottom }.
 */
function fitMathPointsToBox(pts, box) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const spanX = Math.max(1e-6, maxX - minX);
  const spanY = Math.max(1e-6, maxY - minY);
  const boxW = box.right - box.left;
  const boxH = box.bottom - box.top;
  const scale = Math.min(boxW / spanX, boxH / spanY);

  const drawnW = spanX * scale;
  const drawnH = spanY * scale;
  const offX = box.left + (boxW - drawnW) / 2;
  const offY = box.top + (boxH - drawnH) / 2;

  return pts.map((p) => ({
    x: offX + (p.x - minX) * scale,
    y: offY + (maxY - p.y) * scale
  }));
}

/**
 * Vraća unutrašnji raspon [startDeg, endDeg] (CCW, span <= 180) u temenu v između suseda pPrev i pNext.
 */
function interiorAngleSpan(v, pPrev, pNext) {
  const d1 = angleDegBetween(v, pPrev);
  const d2 = angleDegBetween(v, pNext);
  const ccw12 = normDeg(d2 - d1);
  if (ccw12 <= 180) {
    return { startDeg: d1, endDeg: d1 + ccw12, span: ccw12 };
  }
  const ccw21 = 360 - ccw12;
  return { startDeg: d2, endDeg: d2 + ccw21, span: ccw21 };
}

/* ============================================================================
 * 1. GEO-ANGLE (380 × 220): single, supplementary, vertical, parallel
 * ============================================================================ */

function renderGeoAngle(visual, ariaLabel, showSolution) {
  const width = 380;
  const height = 220;
  const svg = createGeoSvg(width, height, ariaLabel);
  const mode = visual.mode || 'single';
  const angleDeg = Number(visual.angleDeg) || 60;
  const knownSym = visual.knownLabel || 'α';
  const unknownSym = visual.unknownLabel || 'β';

  if (mode === 'single') {
    if (Math.abs(angleDeg - 180) < 0.5) {
      const ox = 190;
      const oy = 152;
      drawAngleSector(svg, ox, oy, 46, 0, 180, {
        fill: PALETTE.blueSoft,
        stroke: PALETTE.blue
      });
      svg.appendChild(
        svgEl('line', {
          x1: 44,
          y1: oy,
          x2: 336,
          y2: oy,
          stroke: PALETTE.ink,
          'stroke-width': 2.6,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, ox, oy, { r: 4.8, fill: PALETTE.ink });
      drawLabel(svg, ox, oy + 24, 'O', { size: 15, fill: PALETTE.ink });
      drawLabel(svg, ox, oy - 68, `${knownSym} = 180°`, { size: 15, fill: PALETTE.blueDark });
      return svg;
    }

    const isAcuteOrRight = angleDeg <= 90;
    const ox = isAcuteOrRight ? 112 : 206;
    const oy = 172;
    const ray1Len = isAcuteOrRight ? 196 : 132;
    const ray2Len = isAcuteOrRight ? 142 : 136;

    const p1 = pointAt(ox, oy, ray1Len, 0);
    const p2 = pointAt(ox, oy, ray2Len, angleDeg);

    if (Math.abs(angleDeg - 90) < 0.5) {
      drawRightAngleArcWithDot(svg, ox, oy, 38, 0, 90, {
        fill: PALETTE.blueSoft,
        stroke: PALETTE.blue
      });
    } else {
      const arcR = angleDeg < 40 ? 48 : 42;
      drawAngleSector(svg, ox, oy, arcR, 0, angleDeg, {
        fill: PALETTE.blueSoft,
        stroke: PALETTE.blue
      });
    }

    svg.appendChild(
      svgEl('line', {
        x1: f(ox),
        y1: f(oy),
        x2: f(p1.x),
        y2: f(p1.y),
        stroke: PALETTE.ink,
        'stroke-width': 2.6,
        'stroke-linecap': 'round'
      })
    );
    svg.appendChild(
      svgEl('line', {
        x1: f(ox),
        y1: f(oy),
        x2: f(p2.x),
        y2: f(p2.y),
        stroke: PALETTE.ink,
        'stroke-width': 2.6,
        'stroke-linecap': 'round'
      })
    );
    drawPoint(svg, ox, oy, { r: 4.5, fill: PALETTE.ink });
    drawLabel(svg, ox - 4, oy + 22, 'O', { size: 15, fill: PALETTE.ink });

    const mid = angleDeg / 2;
    const labelR = angleDeg <= 30 ? 96 : angleDeg <= 45 ? 82 : 68;
    const lp = pointAt(ox, oy, labelR, mid);
    drawLabel(svg, lp.x, Math.min(lp.y, oy - 14), `${knownSym} = ${angleDeg}°`, {
      size: 15,
      fill: PALETTE.blueDark
    });
    return svg;
  }

  if (mode === 'supplementary') {
    const ox = 190;
    const oy = 166;
    const rayLen = 132;
    const rayEnd = pointAt(ox, oy, rayLen, angleDeg);
    const suppDeg = 180 - angleDeg;

    // Desni ugao: poznati α (0° -> angleDeg)
    const rKnown = angleDeg <= 40 ? 44 : 38;
    drawAngleSector(svg, ox, oy, rKnown, 0, angleDeg, {
      fill: PALETTE.blueSoft,
      stroke: PALETTE.blue
    });

    // Levi ugao: nepoznati β (angleDeg -> 180°)
    const rUnk = suppDeg <= 40 ? 48 : 44;
    drawAngleSector(svg, ox, oy, rUnk, angleDeg, 180, {
      fill: showSolution ? PALETTE.greenSoft : PALETTE.redSoft,
      stroke: showSolution ? PALETTE.green : PALETTE.red
    });

    // Horizontalna prava + krak pod tačnim angleDeg
    svg.appendChild(
      svgEl('line', {
        x1: 36,
        y1: oy,
        x2: 344,
        y2: oy,
        stroke: PALETTE.ink,
        'stroke-width': 2.6,
        'stroke-linecap': 'round'
      })
    );
    svg.appendChild(
      svgEl('line', {
        x1: ox,
        y1: oy,
        x2: f(rayEnd.x),
        y2: f(rayEnd.y),
        stroke: PALETTE.ink,
        'stroke-width': 2.6,
        'stroke-linecap': 'round'
      })
    );

    drawPoint(svg, ox, oy, { r: 4.5, fill: PALETTE.ink });
    drawLabel(svg, ox, oy + 24, 'O', { size: 15, fill: PALETTE.ink });

    // Oznaka poznatog ugla α
    const knownMid = angleDeg / 2;
    const knownLabelR = angleDeg <= 35 ? 88 : angleDeg <= 55 ? 74 : 66;
    const kp = pointAt(ox, oy, knownLabelR, knownMid);
    drawLabel(svg, Math.min(336, kp.x), Math.min(oy - 16, kp.y), `${knownSym} = ${angleDeg}°`, {
      size: 14,
      fill: PALETTE.blueDark
    });

    // Oznaka nepoznatog ugla β
    const unkMid = angleDeg + suppDeg / 2;
    const unkLabelR = suppDeg <= 35 ? 92 : suppDeg <= 55 ? 78 : 70;
    const up = pointAt(ox, oy, unkLabelR, unkMid);
    const unkText = showSolution ? `${unknownSym} = ${suppDeg}°` : `${unknownSym} = ?`;
    drawLabel(svg, Math.max(46, up.x), Math.min(oy - 16, up.y), unkText, {
      size: 14,
      fill: showSolution ? PALETTE.greenDark : PALETTE.redDark
    });
    return svg;
  }

  if (mode === 'vertical') {
    const ox = 190;
    const oy = 112;
    const halfLen = 92;

    // Luk α: 0° -> angleDeg
    const arcR = angleDeg <= 45 || angleDeg >= 135 ? 36 : 34;
    drawAngleSector(svg, ox, oy, arcR, 0, angleDeg, {
      fill: PALETTE.blueSoft,
      stroke: PALETTE.blue
    });

    // Naspramni luk β: 180° -> 180° + angleDeg
    drawAngleSector(svg, ox, oy, arcR, 180, 180 + angleDeg, {
      fill: showSolution ? PALETTE.greenSoft : PALETTE.redSoft,
      stroke: showSolution ? PALETTE.green : PALETTE.red
    });

    // Prava p (horizontalna)
    svg.appendChild(
      svgEl('line', {
        x1: 42,
        y1: oy,
        x2: 338,
        y2: oy,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linecap': 'round'
      })
    );

    // Prava q pod tačnim uglom angleDeg
    const q1 = pointAt(ox, oy, halfLen, angleDeg);
    const q2 = pointAt(ox, oy, halfLen, angleDeg + 180);
    svg.appendChild(
      svgEl('line', {
        x1: f(q1.x),
        y1: f(q1.y),
        x2: f(q2.x),
        y2: f(q2.y),
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linecap': 'round'
      })
    );

    drawPoint(svg, ox, oy, { r: 4, fill: PALETTE.ink });

    // Oznake pravih p i q
    drawLabel(svg, 344, oy - 14, 'p', { size: 14, fill: PALETTE.inkMuted, italic: true });
    const qLabelPos = pointAt(ox, oy, halfLen + 4, angleDeg);
    drawLabel(svg, qLabelPos.x + (angleDeg < 90 ? 14 : -14), Math.max(20, qLabelPos.y + 4), 'q', {
      size: 14,
      fill: PALETTE.inkMuted,
      italic: true
    });

    // Oznaka α
    const rLbl = angleDeg <= 45 ? 74 : 62;
    const kp = pointAt(ox, oy, rLbl, angleDeg / 2);
    drawLabel(svg, kp.x, Math.max(24, kp.y), `${knownSym} = ${angleDeg}°`, {
      size: 14,
      fill: PALETTE.blueDark
    });

    // Oznaka β (naspramna)
    const up = pointAt(ox, oy, rLbl, 180 + angleDeg / 2);
    const unkText = showSolution ? `${unknownSym} = ${angleDeg}°` : `${unknownSym} = ?`;
    drawLabel(svg, up.x, Math.min(height - 20, up.y), unkText, {
      size: 14,
      fill: showSolution ? PALETTE.greenDark : PALETTE.redDark
    });

    return svg;
  }

  // mode === 'parallel' (a ∥ b sa sečicom s pod tačnim angleDeg)
  const variant = visual.variant || 'corresponding';
  const yTop = 74;
  const yBot = 152;
  const midY = (yTop + yBot) / 2;
  const midX = 190;
  const rad = angleDeg * DEG;
  const halfDy = (yBot - yTop) / 2;
  const halfDx = halfDy / Math.tan(rad);

  const pTop = { x: midX + halfDx, y: yTop };
  const pBot = { x: midX - halfDx, y: yBot };

  const ext = 42;
  const sTop = pointAt(pTop.x, pTop.y, ext, angleDeg);
  const sBot = pointAt(pBot.x, pBot.y, ext, angleDeg + 180);

  const unkFill = showSolution ? PALETTE.greenSoft : PALETTE.redSoft;
  const unkStroke = showSolution ? PALETTE.green : PALETTE.red;
  const unkTextFill = showSolution ? PALETTE.greenDark : PALETTE.redDark;

  const arcR = angleDeg <= 45 ? 30 : 27;

  // Iscrtavanje lukova prema varijanti pre linija
  let knownCenter;
  let knownStart;
  let knownEnd;
  let unkCenter;
  let unkStart;
  let unkEnd;
  let unkVal;

  if (variant === 'corresponding') {
    // Oba gornja-desna oštra ugla [0°, angleDeg]
    knownCenter = pTop;
    knownStart = 0;
    knownEnd = angleDeg;
    unkCenter = pBot;
    unkStart = 0;
    unkEnd = angleDeg;
    unkVal = angleDeg;
  } else if (variant === 'alternate') {
    // Naizmenični unutrašnji (oba oštra): na a donji-levi [180°, 180°+a], na b gornji-desni [0°, a]
    knownCenter = pTop;
    knownStart = 180;
    knownEnd = 180 + angleDeg;
    unkCenter = pBot;
    unkStart = 0;
    unkEnd = angleDeg;
    unkVal = angleDeg;
  } else {
    // cointerior (jednostrani unutrašnji sa desne strane):
    // donji-desni na pTop je tup [180+a, 360], gornji-desni na pBot je oštar [0, a]
    knownCenter = pBot;
    knownStart = 0;
    knownEnd = angleDeg;
    unkCenter = pTop;
    unkStart = 180 + angleDeg;
    unkEnd = 360;
    unkVal = 180 - angleDeg;
  }

  drawAngleSector(svg, knownCenter.x, knownCenter.y, arcR, knownStart, knownEnd, {
    fill: PALETTE.blueSoft,
    stroke: PALETTE.blue
  });
  drawAngleSector(svg, unkCenter.x, unkCenter.y, arcR, unkStart, unkEnd, {
    fill: unkFill,
    stroke: unkStroke
  });

  // Paralelne prave a i b
  svg.appendChild(
    svgEl('line', {
      x1: 42,
      y1: yTop,
      x2: 338,
      y2: yTop,
      stroke: PALETTE.ink,
      'stroke-width': 2.4,
      'stroke-linecap': 'round'
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: 42,
      y1: yBot,
      x2: 338,
      y2: yBot,
      stroke: PALETTE.ink,
      'stroke-width': 2.4,
      'stroke-linecap': 'round'
    })
  );

  // Strelice paralelnosti > na obe prave (na slobodnoj levoj strani)
  drawParallelArrow(svg, 42, yTop, 338, yTop, 1, PALETTE.green, 0.12);
  drawParallelArrow(svg, 42, yBot, 338, yBot, 1, PALETTE.green, 0.12);

  // Sečica s
  svg.appendChild(
    svgEl('line', {
      x1: f(sBot.x),
      y1: f(sBot.y),
      x2: f(sTop.x),
      y2: f(sTop.y),
      stroke: PALETTE.ink,
      'stroke-width': 2.4,
      'stroke-linecap': 'round'
    })
  );

  // Oznake pravih a, b, s
  drawLabel(svg, 28, yTop, 'a', { size: 15, fill: PALETTE.ink, italic: true });
  drawLabel(svg, 28, yBot, 'b', { size: 15, fill: PALETTE.ink, italic: true });
  drawLabel(svg, Math.min(352, sTop.x + 14), Math.max(22, sTop.y + 4), 's', {
    size: 15,
    fill: PALETTE.inkMuted,
    italic: true
  });

  // Pozicioniranje tekstualnih oznaka za α i β (bez preklapanja sa pravama)
  const placeParallelLabel = (center, startD, endD, text, color) => {
    const span = normDeg(endD - startD);
    const mid = startD + span / 2;
    const dist = span <= 45 ? 58 : span <= 75 ? 50 : 48;
    const pos = pointAt(center.x, center.y, dist, mid);
    const clampedX = Math.max(54, Math.min(width - 48, pos.x));
    const clampedY = Math.max(22, Math.min(height - 20, pos.y));
    drawLabel(svg, clampedX, clampedY, text, { size: 14, fill: color });
  };

  placeParallelLabel(knownCenter, knownStart, knownEnd, `${knownSym} = ${angleDeg}°`, PALETTE.blueDark);
  placeParallelLabel(
    unkCenter,
    unkStart,
    unkEnd,
    showSolution ? `${unknownSym} = ${unkVal}°` : `${unknownSym} = ?`,
    unkTextFill
  );

  // Tiha potvrda da je midY iskorišćen čisto
  void midY;
  return svg;
}

/* ============================================================================
 * 2. GEO-POLYGON (380 × 230): trouglovi i četvorouglovi
 * ============================================================================ */

function computeTriangleFromAngles(aDeg, bDeg, cDeg) {
  const aRad = aDeg * DEG;
  const bRad = bDeg * DEG;
  const cRad = cDeg * DEG;
  const sideAC = Math.sin(bRad) / Math.max(0.08, Math.sin(cRad));
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: sideAC * Math.cos(aRad), y: sideAC * Math.sin(aRad) }
  ];
}

function computeTriangleFromSides(s1, s2, s3) {
  // AB = s1, AC = s2, BC = s3
  const cosA = Math.max(-0.98, Math.min(0.98, (s1 * s1 + s2 * s2 - s3 * s3) / (2 * s1 * s2)));
  const sinA = Math.sqrt(Math.max(0.01, 1 - cosA * cosA));
  return [
    { x: 0, y: 0 },
    { x: s1, y: 0 },
    { x: s2 * cosA, y: s2 * sinA }
  ];
}

function computeConvexQuadFromAngles(aDeg, bDeg, cDeg) {
  const uA = { x: Math.cos(aDeg * DEG), y: Math.sin(aDeg * DEG) };
  const uB = { x: -Math.cos(bDeg * DEG), y: Math.sin(bDeg * DEG) };
  const dirCD = (360 - bDeg - cDeg) * DEG;
  const uC = { x: Math.cos(dirCD), y: Math.sin(dirCD) };

  const det = uA.x * (-uC.y) - uA.y * (-uC.x);
  const candidates = [0.78, 0.68, 0.88, 0.58, 0.98, 1.1, 0.48];
  let best = null;
  let bestScore = Infinity;

  if (Math.abs(det) > 1e-4) {
    for (const s of candidates) {
      const C = { x: 1 + s * uB.x, y: s * uB.y };
      const tA = (C.x * (-uC.y) - C.y * (-uC.x)) / det;
      const tC = (uA.x * C.y - uA.y * C.x) / det;
      if (tA > 0.35 && tC > 0.35 && C.y > 0.2) {
        const D = { x: tA * uA.x, y: tA * uA.y };
        if (D.y > 0.2) {
          const lens = [1, s, tC, tA];
          const ratio = Math.max(...lens) / Math.min(...lens);
          if (ratio < bestScore) {
            bestScore = ratio;
            best = [{ x: 0, y: 0 }, { x: 1, y: 0 }, C, D];
          }
        }
      }
    }
  }

  if (best) return best;
  return [
    { x: 0, y: 0 },
    { x: 1.2, y: 0 },
    { x: 1.05, y: 0.78 },
    { x: 0.18, y: 0.88 }
  ];
}

function renderGeoPolygon(visual, ariaLabel, showSolution) {
  const width = 380;
  const height = 230;
  const svg = createGeoSvg(width, height, ariaLabel);
  const shape = visual.shape || 'triangle-general';

  // --- TROUGLOVI SA UGLOVIMA ---
  if (shape === 'triangle-general' || shape === 'triangle-right' || shape === 'triangle-isosceles') {
    const angles = visual.angles || { a: 50, b: 60, c: 70 };
    const unknownKey = visual.unknownKey || 'c';
    const raw = computeTriangleFromAngles(angles.a, angles.b, angles.c);
    const pts = fitMathPointsToBox(raw, { left: 70, right: 310, top: 44, bottom: 184 });
    const [A, B, C] = pts;
    const centroid = {
      x: (A.x + B.x + C.x) / 3,
      y: (A.y + B.y + C.y) / 3
    };

    // Ispuna trougla
    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.paperTint,
        stroke: 'none'
      })
    );

    // Lukovi uglova
    const verts = [
      { key: 'a', v: A, prev: C, next: B, label: 'A', val: angles.a, sym: 'α' },
      { key: 'b', v: B, prev: A, next: C, label: 'B', val: angles.b, sym: 'β' },
      { key: 'c', v: C, prev: B, next: A, label: 'C', val: angles.c, sym: 'γ' }
    ];

    for (const item of verts) {
      const spanInfo = interiorAngleSpan(item.v, item.prev, item.next);
      const isRight = shape === 'triangle-right' && item.key === 'c';
      const isUnknown = item.key === unknownKey;
      // U jednakokrakom trouglu ne prikazuj broj na drugom osnovičnom uglu B pre provere
      const hideBaseB = shape === 'triangle-isosceles' && item.key === 'b' && !showSolution;

      if (isRight) {
        drawRightAngleArcWithDot(svg, item.v.x, item.v.y, 24, spanInfo.startDeg, spanInfo.endDeg, {
          fill: PALETTE.greenSoft,
          stroke: PALETTE.green
        });
      } else if (!hideBaseB) {
        const arcR = spanInfo.span <= 38 ? 22 : spanInfo.span <= 60 ? 26 : 28;
        const color = isUnknown
          ? showSolution
            ? { fill: PALETTE.greenSoft, stroke: PALETTE.green }
            : { fill: PALETTE.redSoft, stroke: PALETTE.red }
          : { fill: PALETTE.blueSoft, stroke: PALETTE.blue };
        drawAngleSector(svg, item.v.x, item.v.y, arcR, spanInfo.startDeg, spanInfo.endDeg, color);
      } else {
        // Suptilan prazan luk za β u jednakokrakom da ne otkriva broj
        drawAngleSector(svg, item.v.x, item.v.y, 24, spanInfo.startDeg, spanInfo.endDeg, {
          fill: 'none',
          stroke: PALETTE.inkSoft,
          strokeWidth: 1.5
        });
      }
    }

    // Kontura trougla
    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );

    // Oznake jednakih krakova AC = BC za jednakokraki trougao
    if (shape === 'triangle-isosceles' && visual.showMarkings !== false) {
      drawTickMark(svg, A.x, A.y, C.x, C.y, 1, PALETTE.green);
      drawTickMark(svg, B.x, B.y, C.x, C.y, 1, PALETTE.green);
    }

    // Temena i tekstualne oznake mera uglova
    for (const item of verts) {
      drawPoint(svg, item.v.x, item.v.y, { r: 3.5, fill: PALETTE.ink });

      // Slovo temena van trougla (u smeru od centroida)
      const dx = item.v.x - centroid.x;
      const dy = item.v.y - centroid.y;
      const dLen = Math.hypot(dx, dy) || 1;
      const vx = item.v.x + (dx / dLen) * 20;
      const vy = item.v.y + (dy / dLen) * 20;
      drawLabel(svg, Math.max(18, Math.min(width - 18, vx)), Math.max(18, Math.min(height - 16, vy)), item.label, {
        size: 15,
        fill: PALETTE.ink
      });

      const isRight = shape === 'triangle-right' && item.key === 'c';
      const isUnknown = item.key === unknownKey;
      const hideBaseB = shape === 'triangle-isosceles' && item.key === 'b' && !showSolution;
      if (isRight || hideBaseB) continue;

      const spanInfo = interiorAngleSpan(item.v, item.prev, item.next);
      const midDeg = spanInfo.startDeg + spanInfo.span / 2;
      const dist = spanInfo.span <= 36 ? 48 : spanInfo.span <= 55 ? 43 : 42;
      const lp = pointAt(item.v.x, item.v.y, dist, midDeg);

      const text = isUnknown
        ? showSolution
          ? `${item.sym} = ${item.val}°`
          : `${item.sym} = ?`
        : `${item.val}°`;
      const color = isUnknown
        ? showSolution
          ? PALETTE.greenDark
          : PALETTE.redDark
        : PALETTE.blueDark;

      drawLabel(svg, lp.x, lp.y, text, { size: 13.5, fill: color });
    }

    return svg;
  }

  // --- TROUGAO PO DUŽINAMA STRANICA ---
  if (shape === 'triangle-sides') {
    const [s1, s2, s3] = Array.isArray(visual.sides) ? visual.sides : [5, 6, 7];
    const raw = computeTriangleFromSides(s1, s2, s3);
    const pts = fitMathPointsToBox(raw, { left: 74, right: 306, top: 44, bottom: 180 });
    const [A, B, C] = pts;
    const centroid = {
      x: (A.x + B.x + C.x) / 3,
      y: (A.y + B.y + C.y) / 3
    };

    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.55,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );

    const edges = [
      { p1: A, p2: B, val: s1 },
      { p1: A, p2: C, val: s2 },
      { p1: B, p2: C, val: s3 }
    ];

    for (const edge of edges) {
      const mx = (edge.p1.x + edge.p2.x) / 2;
      const my = (edge.p1.y + edge.p2.y) / 2;
      const ex = edge.p2.x - edge.p1.x;
      const ey = edge.p2.y - edge.p1.y;
      const elen = Math.hypot(ex, ey) || 1;
      // Normala usmerena OD centroida ka spolja
      let nx = -ey / elen;
      let ny = ex / elen;
      if (nx * (mx - centroid.x) + ny * (my - centroid.y) < 0) {
        nx = -nx;
        ny = -ny;
      }
      const lx = Math.max(42, Math.min(width - 42, mx + nx * 20));
      const ly = Math.max(20, Math.min(height - 18, my + ny * 20));
      drawLabel(svg, lx, ly, `${edge.val} cm`, { size: 14, fill: PALETTE.ink });
    }

    for (const p of pts) {
      drawPoint(svg, p.x, p.y, { r: 3.5, fill: PALETTE.ink });
    }
    return svg;
  }

  // --- ČETVOROUGLOVI SA UGLOVIMA (quad-general ili parallelogram sa angles) ---
  if (visual.angles && (shape === 'quad-general' || shape === 'parallelogram')) {
    const angles = visual.angles;
    const unknownKey = visual.unknownKey || 'd';
    let raw;

    if (shape === 'parallelogram') {
      const aRad = (angles.a || 65) * DEG;
      const sideAB = 1.45;
      const sideAD = 0.92;
      const A0 = { x: 0, y: 0 };
      const B0 = { x: sideAB, y: 0 };
      const D0 = { x: sideAD * Math.cos(aRad), y: sideAD * Math.sin(aRad) };
      const C0 = { x: B0.x + D0.x, y: D0.y };
      raw = [A0, B0, C0, D0];
    } else {
      raw = computeConvexQuadFromAngles(angles.a, angles.b, angles.c);
    }

    const pts = fitMathPointsToBox(raw, { left: 66, right: 314, top: 44, bottom: 184 });
    const [A, B, C, D] = pts;
    const centroid = {
      x: (A.x + B.x + C.x + D.x) / 4,
      y: (A.y + B.y + C.y + D.y) / 4
    };

    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.paperTint,
        stroke: 'none'
      })
    );

    const quadVerts = [
      { key: 'a', v: A, prev: D, next: B, label: 'A', val: angles.a, sym: 'α' },
      { key: 'b', v: B, prev: A, next: C, label: 'B', val: angles.b, sym: 'β' },
      { key: 'c', v: C, prev: B, next: D, label: 'C', val: angles.c, sym: 'γ' },
      { key: 'd', v: D, prev: C, next: A, label: 'D', val: angles.d, sym: 'δ' }
    ];

    const visibleKeys =
      shape === 'parallelogram' ? new Set(['a', unknownKey]) : new Set(['a', 'b', 'c', 'd']);

    for (const item of quadVerts) {
      if (!visibleKeys.has(item.key)) continue;
      const spanInfo = interiorAngleSpan(item.v, item.prev, item.next);
      const isUnknown = item.key === unknownKey;
      const arcR = spanInfo.span <= 55 ? 24 : 26;

      if (!isUnknown && Math.abs(item.val - 90) < 0.5) {
        drawRightAngleArcWithDot(svg, item.v.x, item.v.y, 24, spanInfo.startDeg, spanInfo.endDeg, {
          fill: PALETTE.blueSoft,
          stroke: PALETTE.blue
        });
      } else {
        const style = isUnknown
          ? showSolution
            ? { fill: PALETTE.greenSoft, stroke: PALETTE.green }
            : { fill: PALETTE.redSoft, stroke: PALETTE.red }
          : { fill: PALETTE.blueSoft, stroke: PALETTE.blue };
        drawAngleSector(svg, item.v.x, item.v.y, arcR, spanInfo.startDeg, spanInfo.endDeg, style);
      }
    }

    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );

    if (shape === 'parallelogram') {
      drawParallelArrow(svg, A.x, A.y, B.x, B.y, 1, PALETTE.green);
      drawParallelArrow(svg, D.x, D.y, C.x, C.y, 1, PALETTE.green);
      drawParallelArrow(svg, A.x, A.y, D.x, D.y, 2, PALETTE.green);
      drawParallelArrow(svg, B.x, B.y, C.x, C.y, 2, PALETTE.green);
    }

    for (const item of quadVerts) {
      drawPoint(svg, item.v.x, item.v.y, { r: 3.5, fill: PALETTE.ink });
      const dx = item.v.x - centroid.x;
      const dy = item.v.y - centroid.y;
      const dLen = Math.hypot(dx, dy) || 1;
      drawLabel(
        svg,
        Math.max(18, Math.min(width - 18, item.v.x + (dx / dLen) * 20)),
        Math.max(18, Math.min(height - 16, item.v.y + (dy / dLen) * 20)),
        item.label,
        { size: 15, fill: PALETTE.ink }
      );

      if (!visibleKeys.has(item.key)) continue;
      const spanInfo = interiorAngleSpan(item.v, item.prev, item.next);
      const midDeg = spanInfo.startDeg + spanInfo.span / 2;
      const dist = spanInfo.span <= 55 ? 46 : 42;
      const lp = pointAt(item.v.x, item.v.y, dist, midDeg);
      const isUnknown = item.key === unknownKey;
      const text = isUnknown
        ? showSolution
          ? `${item.sym} = ${item.val}°`
          : `${item.sym} = ?`
        : `${item.val}°`;
      const color = isUnknown
        ? showSolution
          ? PALETTE.greenDark
          : PALETTE.redDark
        : PALETTE.blueDark;
      drawLabel(svg, lp.x, lp.y, text, { size: 13.5, fill: color });
    }

    return svg;
  }

  // --- PREPOZNAVANJE ČETVOROUGLOVA SA GEOMETRIJSKIM OZNAKAMA ---
  const markings = visual.showMarkings !== false;

  if (shape === 'rectangle') {
    const x = 80;
    const y = 60;
    const w = 220;
    const h = 110;
    const A = { x, y: y + h };
    const B = { x: x + w, y: y + h };
    const C = { x: x + w, y };
    const D = { x, y };

    svg.appendChild(svgEl('rect', { x, y, width: w, height: h, fill: PALETTE.blueSoft, 'fill-opacity': 0.5 }));
    if (markings) {
      drawRightAngleArcWithDot(svg, A.x, A.y, 20, 0, 90);
      drawRightAngleArcWithDot(svg, B.x, B.y, 20, 90, 180);
      drawRightAngleArcWithDot(svg, C.x, C.y, 20, 180, 270);
      drawRightAngleArcWithDot(svg, D.x, D.y, 20, 270, 360);
    }
    svg.appendChild(
      svgEl('rect', {
        x,
        y,
        width: w,
        height: h,
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );
    if (markings) {
      drawTickMark(svg, D.x, D.y, C.x, C.y, 1, PALETTE.green);
      drawTickMark(svg, A.x, A.y, B.x, B.y, 1, PALETTE.green);
      drawTickMark(svg, A.x, A.y, D.x, D.y, 2, PALETTE.blue);
      drawTickMark(svg, B.x, B.y, C.x, C.y, 2, PALETTE.blue);
    }
    return svg;
  }

  if (shape === 'square') {
    const s = 136;
    const x = (width - s) / 2;
    const y = (height - s) / 2;
    const A = { x, y: y + s };
    const B = { x: x + s, y: y + s };
    const C = { x: x + s, y };
    const D = { x, y };

    svg.appendChild(svgEl('rect', { x, y, width: s, height: s, fill: PALETTE.greenSoft, 'fill-opacity': 0.55 }));
    if (markings) {
      drawRightAngleArcWithDot(svg, A.x, A.y, 20, 0, 90);
      drawRightAngleArcWithDot(svg, B.x, B.y, 20, 90, 180);
      drawRightAngleArcWithDot(svg, C.x, C.y, 20, 180, 270);
      drawRightAngleArcWithDot(svg, D.x, D.y, 20, 270, 360);
    }
    svg.appendChild(
      svgEl('rect', {
        x,
        y,
        width: s,
        height: s,
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );
    if (markings) {
      drawTickMark(svg, A.x, A.y, B.x, B.y, 1, PALETTE.green);
      drawTickMark(svg, B.x, B.y, C.x, C.y, 1, PALETTE.green);
      drawTickMark(svg, C.x, C.y, D.x, D.y, 1, PALETTE.green);
      drawTickMark(svg, D.x, D.y, A.x, A.y, 1, PALETTE.green);
    }
    return svg;
  }

  if (shape === 'rhombus') {
    // Romb sa uglom 60° (sve 4 stranice tačno jednake = 116)
    const side = 116;
    const dx = side * Math.cos(60 * DEG); // 58
    const dy = side * Math.sin(60 * DEG); // 100.46
    const totalW = side + dx;
    const leftX = (width - totalW) / 2;
    const botY = (height + dy) / 2;
    const A = { x: leftX, y: botY };
    const B = { x: leftX + side, y: botY };
    const C = { x: leftX + side + dx, y: botY - dy };
    const D = { x: leftX + dx, y: botY - dy };

    svg.appendChild(
      svgEl('polygon', {
        points: [A, B, C, D].map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.5,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    if (markings) {
      drawTickMark(svg, A.x, A.y, B.x, B.y, 1, PALETTE.green);
      drawTickMark(svg, B.x, B.y, C.x, C.y, 1, PALETTE.green);
      drawTickMark(svg, C.x, C.y, D.x, D.y, 1, PALETTE.green);
      drawTickMark(svg, D.x, D.y, A.x, A.y, 1, PALETTE.green);
    }
    return svg;
  }

  if (shape === 'trapezoid') {
    // Opšti (nesimetrični) trapez sa tačno jednim parom paralelnih stranica
    const A = { x: 76, y: 174 };
    const B = { x: 304, y: 174 };
    const C = { x: 248, y: 62 };
    const D = { x: 118, y: 62 };

    svg.appendChild(
      svgEl('polygon', {
        points: [A, B, C, D].map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.paperTint,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    if (markings) {
      drawParallelArrow(svg, A.x, A.y, B.x, B.y, 1, PALETTE.green);
      drawParallelArrow(svg, D.x, D.y, C.x, C.y, 1, PALETTE.green);
    }
    return svg;
  }

  // Opšti paralelogram (bez uglova)
  const A = { x: 84, y: 172 };
  const B = { x: 246, y: 172 };
  const C = { x: 296, y: 62 };
  const D = { x: 134, y: 62 };

  svg.appendChild(
    svgEl('polygon', {
      points: [A, B, C, D].map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
      fill: PALETTE.paperTint,
      stroke: PALETTE.ink,
      'stroke-width': 2.5,
      'stroke-linejoin': 'round'
    })
  );
  if (markings) {
    drawParallelArrow(svg, A.x, A.y, B.x, B.y, 1, PALETTE.green);
    drawParallelArrow(svg, D.x, D.y, C.x, C.y, 1, PALETTE.green);
    drawParallelArrow(svg, A.x, A.y, D.x, D.y, 2, PALETTE.blue);
    drawParallelArrow(svg, B.x, B.y, C.x, C.y, 2, PALETTE.blue);
  }
  return svg;
}

/* ============================================================================
 * 3. GEO-SYMMETRY-SHAPE (340 × 220): 8 figura + ose simetrije pri showSolution
 * ============================================================================ */

function renderGeoSymmetryShape(visual, ariaLabel, showSolution) {
  const width = 340;
  const height = 220;
  const cx = 170;
  const cy = 110;
  const svg = createGeoSvg(width, height, ariaLabel);
  const shape = visual.shape || 'rectangle';

  const axes = [];
  let isCircle = false;

  const drawSymAxis = (x1, y1, x2, y2) => {
    svg.appendChild(
      svgEl('line', {
        x1: f(x1),
        y1: f(y1),
        x2: f(x2),
        y2: f(y2),
        stroke: PALETTE.green,
        'stroke-width': 2.1,
        'stroke-dasharray': '6 4',
        'stroke-linecap': 'round'
      })
    );
  };

  if (shape === 'rectangle') {
    const w = 204;
    const h = 110;
    svg.appendChild(
      svgEl('rect', {
        x: cx - w / 2,
        y: cy - h / 2,
        width: w,
        height: h,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );
    axes.push([cx - w / 2 - 22, cy, cx + w / 2 + 22, cy]);
    axes.push([cx, cy - h / 2 - 22, cx, cy + h / 2 + 22]);
  } else if (shape === 'square') {
    const s = 128;
    const half = s / 2;
    svg.appendChild(
      svgEl('rect', {
        x: cx - half,
        y: cy - half,
        width: s,
        height: s,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );
    axes.push([cx - half - 22, cy, cx + half + 22, cy]);
    axes.push([cx, cy - half - 22, cx, cy + half + 22]);
    axes.push([cx - half - 18, cy - half - 18, cx + half + 18, cy + half + 18]);
    axes.push([cx - half - 18, cy + half + 18, cx + half + 18, cy - half - 18]);
  } else if (shape === 'equilateral-triangle') {
    const R = 82;
    const tCy = cy + 16;
    const pts = [90, 210, 330].map((d) => pointAt(cx, tCy, R, d));
    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    for (const d of [90, 210, 330]) {
      const p1 = pointAt(cx, tCy, R + 16, d);
      const p2 = pointAt(cx, tCy, R * 0.5 + 18, d + 180);
      axes.push([p1.x, p1.y, p2.x, p2.y]);
    }
  } else if (shape === 'isosceles-triangle') {
    const top = { x: cx, y: 34 };
    const left = { x: cx - 58, y: 182 };
    const right = { x: cx + 58, y: 182 };
    svg.appendChild(
      svgEl('polygon', {
        points: [top, right, left].map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    axes.push([cx, 18, cx, 200]);
  } else if (shape === 'parallelogram') {
    const pts = [
      { x: 76, y: 162 },
      { x: 218, y: 162 },
      { x: 264, y: 58 },
      { x: 122, y: 58 }
    ];
    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    // Paralelogram ima 0 osa simetrije!
  } else if (shape === 'rhombus') {
    const rx = 104;
    const ry = 62;
    const pts = [
      { x: cx, y: cy - ry },
      { x: cx + rx, y: cy },
      { x: cx, y: cy + ry },
      { x: cx - rx, y: cy }
    ];
    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    axes.push([cx - rx - 20, cy, cx + rx + 20, cy]);
    axes.push([cx, cy - ry - 20, cx, cy + ry + 20]);
  } else if (shape === 'isosceles-trapezoid') {
    const pts = [
      { x: cx - 102, y: 168 },
      { x: cx + 102, y: 168 },
      { x: cx + 56, y: 54 },
      { x: cx - 56, y: 54 }
    ];
    svg.appendChild(
      svgEl('polygon', {
        points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    axes.push([cx, 32, cx, 190]);
  } else {
    // circle
    isCircle = true;
    const r = 72;
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );
    for (const deg of [0, 45, 90, 135]) {
      const p1 = pointAt(cx, cy, r + 16, deg);
      const p2 = pointAt(cx, cy, r + 16, deg + 180);
      axes.push([p1.x, p1.y, p2.x, p2.y]);
    }
  }

  if (showSolution) {
    for (const [x1, y1, x2, y2] of axes) {
      drawSymAxis(x1, y1, x2, y2);
    }
    if (isCircle) {
      drawPoint(svg, cx, cy, { r: 3.5, fill: PALETTE.green });
      drawBadge(svg, cx + 106, cy - 66, '∞', {
        fill: PALETTE.greenSoft,
        stroke: PALETTE.green,
        textColor: PALETTE.greenDark,
        size: 16
      });
    }
  }

  return svg;
}

/* ============================================================================
 * 4. GEO-GRID (420 × 340, 10×8, y ide ODOZDO NAGORE)
 * ============================================================================ */

function renderGeoGrid(visual, ariaLabel, showSolution) {
  const width = 420;
  const height = 340;
  const svg = createGeoSvg(width, height, ariaLabel);

  const cols = Number(visual.cols) || 10;
  const rows = Number(visual.rows) || 8;
  const cell = 34;
  const gridW = cols * cell;
  const gridH = rows * cell;
  const originX = (width - gridW) / 2;
  const topY = (height - gridH) / 2;
  const bottomY = topY + gridH;

  const toSvg = (pt) => ({
    x: originX + pt.x * cell,
    y: bottomY - pt.y * cell
  });

  // Pozadina kvadratne mreže
  svg.appendChild(
    svgEl('rect', {
      x: originX,
      y: topY,
      width: gridW,
      height: gridH,
      fill: PALETTE.paper,
      stroke: PALETTE.gridFrame,
      'stroke-width': 1.6
    })
  );

  // Vertikalne i horizontalne linije mreže
  for (let c = 1; c < cols; c += 1) {
    const x = originX + c * cell;
    svg.appendChild(
      svgEl('line', {
        x1: x,
        y1: topY,
        x2: x,
        y2: bottomY,
        stroke: PALETTE.gridLine,
        'stroke-width': 1.15
      })
    );
  }
  for (let r = 1; r < rows; r += 1) {
    const y = topY + r * cell;
    svg.appendChild(
      svgEl('line', {
        x1: originX,
        y1: y,
        x2: originX + gridW,
        y2: y,
        stroke: PALETTE.gridLine,
        'stroke-width': 1.15
      })
    );
  }

  const mode = visual.mode || 'axial';

  // --- PREPOZNAVANJE PRESLIKAVANJA (F -> F') ---
  if (mode === 'identify-transform') {
    const polyF = (visual.shapeF || []).map(toSvg);
    const polyFp = (visual.shapeFPrime || []).map(toSvg);

    const drawGridPoly = (pts, fill, stroke, label, labelColor) => {
      if (pts.length < 3) return;
      svg.appendChild(
        svgEl('polygon', {
          points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
          fill,
          'fill-opacity': 0.72,
          stroke,
          'stroke-width': 2.4,
          'stroke-linejoin': 'round'
        })
      );
      // Centar oznake unutar debljeg kraka L-oblika (prva tačka + pola ćelije ka centroidu)
      const cx = pts.reduce((acc, p) => acc + p.x, 0) / pts.length;
      const cy = pts.reduce((acc, p) => acc + p.y, 0) / pts.length;
      drawBadge(svg, cx, cy, label, {
        fill: PALETTE.paper,
        stroke,
        textColor: labelColor,
        size: 13
      });
    };

    drawGridPoly(polyF, PALETTE.blueSoft, PALETTE.blue, 'F', PALETTE.blueDark);
    drawGridPoly(polyFp, PALETTE.greenSoft, PALETTE.green, "F'", PALETTE.greenDark);

    if (showSolution) {
      if (visual.transformType === 'axial' && visual.axis) {
        if (visual.axis.orientation === 'v') {
          const axX = originX + visual.axis.pos * cell;
          svg.appendChild(
            svgEl('line', {
              x1: axX,
              y1: topY - 14,
              x2: axX,
              y2: bottomY + 14,
              stroke: PALETTE.green,
              'stroke-width': 2.6,
              'stroke-dasharray': '7 5'
            })
          );
          drawBadge(svg, axX + 18, topY - 10, 's', {
            fill: PALETTE.greenSoft,
            stroke: PALETTE.green,
            textColor: PALETTE.greenDark
          });
        } else {
          const axY = bottomY - visual.axis.pos * cell;
          svg.appendChild(
            svgEl('line', {
              x1: originX - 14,
              y1: axY,
              x2: originX + gridW + 14,
              y2: axY,
              stroke: PALETTE.green,
              'stroke-width': 2.6,
              'stroke-dasharray': '7 5'
            })
          );
          drawBadge(svg, originX + gridW + 16, axY, 's', {
            fill: PALETTE.greenSoft,
            stroke: PALETTE.green,
            textColor: PALETTE.greenDark
          });
        }
      } else if (visual.transformType === 'central' && visual.centerO) {
        const oPt = toSvg(visual.centerO);
        if (polyF.length > 0 && polyFp.length > 0) {
          svg.appendChild(
            svgEl('line', {
              x1: f(polyF[0].x),
              y1: f(polyF[0].y),
              x2: f(polyFp[0].x),
              y2: f(polyFp[0].y),
              stroke: PALETTE.green,
              'stroke-width': 2,
              'stroke-dasharray': '5 4'
            })
          );
        }
        drawPoint(svg, oPt.x, oPt.y, { r: 6, fill: PALETTE.green });
        drawBadge(svg, oPt.x + 20, oPt.y - 16, 'O', {
          fill: PALETTE.greenSoft,
          stroke: PALETTE.green,
          textColor: PALETTE.greenDark
        });
      } else if (visual.transformType === 'translation' && polyF.length > 0 && polyFp.length > 0) {
        const p0 = polyF[0];
        const p1 = polyFp[0];
        svg.appendChild(
          svgEl('line', {
            x1: f(p0.x),
            y1: f(p0.y),
            x2: f(p1.x),
            y2: f(p1.y),
            stroke: PALETTE.green,
            'stroke-width': 2.6,
            'stroke-linecap': 'round'
          })
        );
        drawArrowHead(svg, p0.x, p0.y, p1.x, p1.y, 10, PALETTE.green, 2.6);
      }
    }

    return svg;
  }

  // --- AXIAL / CENTRAL / TRANSLATION SA TAČKOM A I 4 KANDIDATA M, N, P, Q ---
  const ptA = visual.pointA ? toSvg(visual.pointA) : toSvg({ x: 2, y: 4 });
  const candidates = (visual.candidates || []).map((c) => ({
    ...c,
    svgPt: toSvg(c),
    isCorrect: c.label === visual.correctLabel
  }));
  const correctCand = candidates.find((c) => c.isCorrect) || null;

  // Osa simetrije za axial
  if (mode === 'axial' && visual.axis) {
    if (visual.axis.orientation === 'v') {
      const axX = originX + visual.axis.pos * cell;
      svg.appendChild(
        svgEl('line', {
          x1: axX,
          y1: topY - 14,
          x2: axX,
          y2: bottomY + 14,
          stroke: PALETTE.red,
          'stroke-width': 2.6,
          'stroke-dasharray': '7 5',
          'stroke-linecap': 'round'
        })
      );
      drawBadge(svg, axX, topY - 16, 's', {
        fill: PALETTE.redSoft,
        stroke: PALETTE.red,
        textColor: PALETTE.redDark
      });
    } else {
      const axY = bottomY - visual.axis.pos * cell;
      svg.appendChild(
        svgEl('line', {
          x1: originX - 14,
          y1: axY,
          x2: originX + gridW + 14,
          y2: axY,
          stroke: PALETTE.red,
          'stroke-width': 2.6,
          'stroke-dasharray': '7 5',
          'stroke-linecap': 'round'
        })
      );
      drawBadge(svg, originX + gridW + 18, axY, 's', {
        fill: PALETTE.redSoft,
        stroke: PALETTE.red,
        textColor: PALETTE.redDark
      });
    }
  }

  // Vektor za translation
  if (mode === 'translation' && visual.vector) {
    const vFrom = toSvg(visual.vector.from);
    const vTo = toSvg(visual.vector.to);
    svg.appendChild(
      svgEl('line', {
        x1: f(vFrom.x),
        y1: f(vFrom.y),
        x2: f(vTo.x),
        y2: f(vTo.y),
        stroke: PALETTE.blue,
        'stroke-width': 2.8,
        'stroke-linecap': 'round'
      })
    );
    drawArrowHead(svg, vFrom.x, vFrom.y, vTo.x, vTo.y, 10, PALETTE.blue, 2.8);
    drawPoint(svg, vFrom.x, vFrom.y, { r: 3.5, fill: PALETTE.blue });

    // Oznaka vektora v pomerena normalno od sredine strelice
    const vx = vTo.x - vFrom.x;
    const vy = vTo.y - vFrom.y;
    const vLen = Math.hypot(vx, vy) || 1;
    const nx = -vy / vLen;
    const ny = vx / vLen;
    const vMx = (vFrom.x + vTo.x) / 2 + nx * 18;
    const vMy = (vFrom.y + vTo.y) / 2 + ny * 18;
    drawBadge(
      svg,
      Math.max(24, Math.min(width - 24, vMx)),
      Math.max(20, Math.min(height - 20, vMy)),
      visual.vector.label || 'v',
      {
        fill: PALETTE.blueSoft,
        stroke: PALETTE.blue,
        textColor: PALETTE.blueDark
      }
    );
  }

  // Rešenje pri showSolution === true (spojnica / strelica + zeleni prsten)
  if (showSolution && correctCand) {
    const target = correctCand.svgPt;
    svg.appendChild(
      svgEl('line', {
        x1: f(ptA.x),
        y1: f(ptA.y),
        x2: f(target.x),
        y2: f(target.y),
        stroke: PALETTE.green,
        'stroke-width': 2.3,
        'stroke-dasharray': '6 4',
        'stroke-linecap': 'round'
      })
    );
    if (mode === 'translation') {
      drawArrowHead(svg, ptA.x, ptA.y, target.x, target.y, 10, PALETTE.green, 2.4);
    } else if (mode === 'axial' && visual.axis) {
      // Mali srpski znak pravog ugla na preseku spojnice i ose s
      const ix = visual.axis.orientation === 'v' ? originX + visual.axis.pos * cell : ptA.x;
      const iy = visual.axis.orientation === 'h' ? bottomY - visual.axis.pos * cell : ptA.y;
      drawRightAngleArcWithDot(svg, ix, iy, 13, 0, 90, {
        fill: PALETTE.greenSoft,
        stroke: PALETTE.green,
        strokeWidth: 1.6
      });
    }
    svg.appendChild(
      svgEl('circle', {
        cx: f(target.x),
        cy: f(target.y),
        r: 11,
        fill: 'none',
        stroke: PALETTE.green,
        'stroke-width': 2.6
      })
    );
  }

  // Centar O za centralnu simetriju
  const allPlacedPoints = [ptA, ...candidates.map((c) => c.svgPt)];
  let ptO = null;
  if (mode === 'central' && visual.centerO) {
    ptO = toSvg(visual.centerO);
    allPlacedPoints.push(ptO);
    const arm = 7;
    svg.appendChild(
      svgEl('line', {
        x1: f(ptO.x - arm),
        y1: f(ptO.y - arm),
        x2: f(ptO.x + arm),
        y2: f(ptO.y + arm),
        stroke: PALETTE.red,
        'stroke-width': 2.4,
        'stroke-linecap': 'round'
      })
    );
    svg.appendChild(
      svgEl('line', {
        x1: f(ptO.x + arm),
        y1: f(ptO.y - arm),
        x2: f(ptO.x - arm),
        y2: f(ptO.y + arm),
        stroke: PALETTE.red,
        'stroke-width': 2.4,
        'stroke-linecap': 'round'
      })
    );
    drawPoint(svg, ptO.x, ptO.y, { r: 3.5, fill: PALETTE.red });
  }

  // Pametno pozicioniranje papirnih bedževa bez preklapanja
  const placedBadges = [];
  const chooseBadgePos = (pt) => {
    const offsets = [
      [18, -18],
      [-18, -18],
      [18, 18],
      [-18, 18],
      [0, -24],
      [0, 24],
      [24, 0],
      [-24, 0]
    ];
    let bestPos = { x: pt.x + 18, y: pt.y - 18 };
    let bestScore = -Infinity;

    for (const [ox, oy] of offsets) {
      const bx = pt.x + ox;
      const by = pt.y + oy;
      if (bx < 18 || bx > width - 18 || by < 16 || by > height - 16) continue;
      let minD = Infinity;
      for (const other of allPlacedPoints) {
        if (other === pt) continue;
        const d = Math.hypot(bx - other.x, by - other.y);
        if (d < minD) minD = d;
      }
      for (const prevB of placedBadges) {
        const d = Math.hypot(bx - prevB.x, by - prevB.y) - 6;
        if (d < minD) minD = d;
      }
      if (mode === 'axial' && visual.axis) {
        const axisDist =
          visual.axis.orientation === 'v'
            ? Math.abs(bx - (originX + visual.axis.pos * cell))
            : Math.abs(by - (bottomY - visual.axis.pos * cell));
        if (axisDist < 16) minD -= 20;
      }
      if (minD > bestScore) {
        bestScore = minD;
        bestPos = { x: bx, y: by };
      }
    }
    placedBadges.push(bestPos);
    return bestPos;
  };

  // Tačka A + bedž A
  drawPoint(svg, ptA.x, ptA.y, { r: 6, fill: PALETTE.blue });
  const posA = chooseBadgePos(ptA);
  drawBadge(svg, posA.x, posA.y, 'A', {
    fill: PALETTE.blueSoft,
    stroke: PALETTE.blue,
    textColor: PALETTE.blueDark
  });

  if (ptO) {
    const posO = chooseBadgePos(ptO);
    drawBadge(svg, posO.x, posO.y, 'O', {
      fill: PALETTE.redSoft,
      stroke: PALETTE.red,
      textColor: PALETTE.redDark
    });
  }

  // Kandidati M, N, P, Q
  for (const cand of candidates) {
    const highlight = showSolution && cand.isCorrect;
    drawPoint(svg, cand.svgPt.x, cand.svgPt.y, {
      r: highlight ? 6 : 5,
      fill: highlight ? PALETTE.green : PALETTE.ink
    });
    const pos = chooseBadgePos(cand.svgPt);
    drawBadge(svg, pos.x, pos.y, cand.label, {
      fill: highlight ? PALETTE.greenSoft : PALETTE.paper,
      stroke: highlight ? PALETTE.green : PALETTE.ink,
      textColor: highlight ? PALETTE.greenDark : PALETTE.ink
    });
  }

  return svg;
}

/* ============================================================================
 * 5. GEO-CIRCLE (360 × 240): element, radius, diameter, tangent-circles
 * ============================================================================ */

function renderGeoCircle(visual, ariaLabel, showSolution) {
  const width = 360;
  const height = 240;
  const svg = createGeoSvg(width, height, ariaLabel);
  const mode = visual.mode || 'element';

  if (mode === 'element') {
    const element = visual.element || 'radius';
    const cx = element === 'tangent' ? 156 : 180;
    const cy = 122;
    const r = 76;

    // Kružnica
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.55,
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );

    if (element === 'radius') {
      const pA = pointAt(cx, cy, r, 32);
      svg.appendChild(
        svgEl('line', {
          x1: cx,
          y1: cy,
          x2: f(pA.x),
          y2: f(pA.y),
          stroke: PALETTE.red,
          'stroke-width': 3.2,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, pA.x, pA.y, { r: 4.5, fill: PALETTE.red });
      const lblA = pointAt(cx, cy, r + 16, 32);
      drawLabel(svg, lblA.x, lblA.y, 'A', { size: 15, fill: PALETTE.redDark });
    } else if (element === 'diameter') {
      const pA = pointAt(cx, cy, r, 200);
      const pB = pointAt(cx, cy, r, 20);
      svg.appendChild(
        svgEl('line', {
          x1: f(pA.x),
          y1: f(pA.y),
          x2: f(pB.x),
          y2: f(pB.y),
          stroke: PALETTE.red,
          'stroke-width': 3.2,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, pA.x, pA.y, { r: 4.5, fill: PALETTE.red });
      drawPoint(svg, pB.x, pB.y, { r: 4.5, fill: PALETTE.red });
      const lblA = pointAt(cx, cy, r + 16, 200);
      const lblB = pointAt(cx, cy, r + 16, 20);
      drawLabel(svg, lblA.x, lblA.y, 'A', { size: 15, fill: PALETTE.redDark });
      drawLabel(svg, lblB.x, lblB.y, 'B', { size: 15, fill: PALETTE.redDark });
    } else if (element === 'chord') {
      const pC = pointAt(cx, cy, r, 152);
      const pD = pointAt(cx, cy, r, 28);
      svg.appendChild(
        svgEl('line', {
          x1: f(pC.x),
          y1: f(pC.y),
          x2: f(pD.x),
          y2: f(pD.y),
          stroke: PALETTE.red,
          'stroke-width': 3.2,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, pC.x, pC.y, { r: 4.5, fill: PALETTE.red });
      drawPoint(svg, pD.x, pD.y, { r: 4.5, fill: PALETTE.red });
      const lblC = pointAt(cx, cy, r + 16, 152);
      const lblD = pointAt(cx, cy, r + 16, 28);
      drawLabel(svg, lblC.x, lblC.y, 'C', { size: 15, fill: PALETTE.redDark });
      drawLabel(svg, lblD.x, lblD.y, 'D', { size: 15, fill: PALETTE.redDark });
    } else if (element === 'tangent') {
      // Analitička tangenta u tački T pod 35° (bez zazora!)
      const degT = 35;
      const pT = pointAt(cx, cy, r, degT);
      const rad = degT * DEG;
      // Jedinični vektor duž tangente u SVG koordinatama (normalan na (cos, -sin))
      const tx = -Math.sin(rad);
      const ty = -Math.cos(rad);
      const halfT = 92;
      const t1 = { x: pT.x - tx * halfT, y: pT.y - ty * halfT };
      const t2 = { x: pT.x + tx * halfT, y: pT.y + ty * halfT };

      if (showSolution) {
        // Poluprečnik OT + srpski znak pravog ugla kod T
        const degTO = normDeg(degT + 180);
        const degTangDown = normDeg(degT - 90);
        drawRightAngleArcWithDot(svg, pT.x, pT.y, 20, degTO, degTangDown, {
          fill: PALETTE.greenSoft,
          stroke: PALETTE.green
        });
        svg.appendChild(
          svgEl('line', {
            x1: cx,
            y1: cy,
            x2: f(pT.x),
            y2: f(pT.y),
            stroke: PALETTE.green,
            'stroke-width': 2,
            'stroke-dasharray': '5 4'
          })
        );
      }

      svg.appendChild(
        svgEl('line', {
          x1: f(t1.x),
          y1: f(t1.y),
          x2: f(t2.x),
          y2: f(t2.y),
          stroke: PALETTE.red,
          'stroke-width': 3,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, pT.x, pT.y, { r: 4.5, fill: PALETTE.red });
      drawLabel(svg, pT.x + 16, pT.y - 6, 'T', { size: 15, fill: PALETTE.redDark });
      drawLabel(svg, Math.min(width - 20, t1.x + 12), Math.min(height - 18, t1.y - 6), 't', {
        size: 15,
        fill: PALETTE.redDark,
        italic: true
      });
    } else {
      // secant: prava p seče kružnicu u 2 tačke i jasno izlazi van nje
      const p1 = pointAt(cx, cy, r, 152);
      const p2 = pointAt(cx, cy, r, 18);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const ext = 46;
      const s1 = { x: p1.x - ux * ext, y: p1.y - uy * ext };
      const s2 = { x: p2.x + ux * ext, y: p2.y + uy * ext };

      svg.appendChild(
        svgEl('line', {
          x1: f(s1.x),
          y1: f(s1.y),
          x2: f(s2.x),
          y2: f(s2.y),
          stroke: PALETTE.red,
          'stroke-width': 3,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, p1.x, p1.y, { r: 4.5, fill: PALETTE.red });
      drawPoint(svg, p2.x, p2.y, { r: 4.5, fill: PALETTE.red });
      drawLabel(svg, Math.min(width - 20, s2.x + 10), Math.max(20, s2.y - 12), 'p', {
        size: 15,
        fill: PALETTE.redDark,
        italic: true
      });
    }

    drawPoint(svg, cx, cy, { r: 4.2, fill: PALETTE.ink });
    drawLabel(svg, cx - 14, cy + 16, 'O', { size: 15, fill: PALETTE.ink });
    return svg;
  }

  if (mode === 'radius' || mode === 'diameter') {
    const cx = 180;
    const cy = 122;
    const r = 78;

    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.55,
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );

    if (mode === 'radius') {
      const pEnd = pointAt(cx, cy, r, 22);
      svg.appendChild(
        svgEl('line', {
          x1: cx,
          y1: cy,
          x2: f(pEnd.x),
          y2: f(pEnd.y),
          stroke: PALETTE.blue,
          'stroke-width': 3,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, pEnd.x, pEnd.y, { r: 4, fill: PALETTE.blue });
      const label = visual.rLabel ? `r = ${visual.rLabel}` : 'r';
      drawLabel(svg, (cx + pEnd.x) / 2 + 4, (cy + pEnd.y) / 2 - 18, label, {
        size: 14,
        fill: PALETTE.blueDark
      });
    } else {
      const p1 = pointAt(cx, cy, r, 180);
      const p2 = pointAt(cx, cy, r, 0);
      svg.appendChild(
        svgEl('line', {
          x1: f(p1.x),
          y1: f(p1.y),
          x2: f(p2.x),
          y2: f(p2.y),
          stroke: PALETTE.blue,
          'stroke-width': 3,
          'stroke-linecap': 'round'
        })
      );
      drawPoint(svg, p1.x, p1.y, { r: 4, fill: PALETTE.blue });
      drawPoint(svg, p2.x, p2.y, { r: 4, fill: PALETTE.blue });
      const label = visual.dLabel ? `d = ${visual.dLabel}` : 'd';
      drawLabel(svg, cx, cy - 20, label, { size: 14, fill: PALETTE.blueDark });
    }

    drawPoint(svg, cx, cy, { r: 4.2, fill: PALETTE.ink });
    drawLabel(svg, cx, cy + 20, 'O', { size: 15, fill: PALETTE.ink });
    return svg;
  }

  // mode === 'tangent-circles'
  const r1 = 68;
  const r2 = 50;
  const o1 = { x: 124, y: 124 };
  const touch = { x: o1.x + r1, y: o1.y };
  const o2 = { x: touch.x + r2, y: o1.y };

  svg.appendChild(
    svgEl('circle', {
      cx: o1.x,
      cy: o1.y,
      r: r1,
      fill: PALETTE.blueSoft,
      'fill-opacity': 0.45,
      stroke: PALETTE.ink,
      'stroke-width': 2.4
    })
  );
  svg.appendChild(
    svgEl('circle', {
      cx: o2.x,
      cy: o2.y,
      r: r2,
      fill: PALETTE.greenSoft,
      'fill-opacity': 0.5,
      stroke: PALETTE.ink,
      'stroke-width': 2.4
    })
  );

  // Duž O₁T i TO₂
  svg.appendChild(
    svgEl('line', {
      x1: o1.x,
      y1: o1.y,
      x2: touch.x,
      y2: touch.y,
      stroke: PALETTE.blue,
      'stroke-width': 3,
      'stroke-linecap': 'round'
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: touch.x,
      y1: touch.y,
      x2: o2.x,
      y2: o2.y,
      stroke: PALETTE.green,
      'stroke-width': 3,
      'stroke-linecap': 'round'
    })
  );

  drawPoint(svg, o1.x, o1.y, { r: 4.2, fill: PALETTE.ink });
  drawPoint(svg, o2.x, o2.y, { r: 4.2, fill: PALETTE.ink });
  drawPoint(svg, touch.x, touch.y, { r: 4, fill: PALETTE.red });

  drawLabel(svg, o1.x, o1.y + 22, 'O₁', { size: 14, fill: PALETTE.ink });
  drawLabel(svg, o2.x, o2.y + 22, 'O₂', { size: 14, fill: PALETTE.ink });

  const r1Text = visual.r1Label === 'r₁' ? 'r₁' : visual.r1Label ? `r₁ = ${visual.r1Label}` : 'r₁';
  const r2Text = visual.r2Label === 'r₂' ? 'r₂' : visual.r2Label ? `r₂ = ${visual.r2Label}` : 'r₂';

  drawLabel(svg, (o1.x + touch.x) / 2 - 4, o1.y - 20, r1Text, { size: 13.5, fill: PALETTE.blueDark });
  drawLabel(svg, (touch.x + o2.x) / 2 + 4, o2.y - 20, r2Text, { size: 13.5, fill: PALETTE.greenDark });

  if (showSolution) {
    const braceY = 208;
    svg.appendChild(
      svgEl('line', {
        x1: o1.x,
        y1: braceY,
        x2: o2.x,
        y2: braceY,
        stroke: PALETTE.green,
        'stroke-width': 2.2
      })
    );
    drawArrowHead(svg, o2.x, braceY, o1.x, braceY, 7, PALETTE.green, 2.2);
    drawArrowHead(svg, o1.x, braceY, o2.x, braceY, 7, PALETTE.green, 2.2);
    drawLabel(svg, (o1.x + o2.x) / 2, braceY - 12, 'O₁O₂ = r₁ + r₂', {
      size: 13,
      fill: PALETTE.greenDark
    });
  }

  return svg;
}

/* ============================================================================
 * 6. GEO-SOLID (340 × 240): svih 13 tela sa isprekidanim nevidljivim ivicama
 * ============================================================================ */

function drawSolidEdgesAndVertices(svg, vertices, hiddenEdges, visibleEdges, fillPolys = []) {
  for (const poly of fillPolys) {
    svg.appendChild(
      svgEl('polygon', {
        points: poly.pts.map((idx) => `${f(vertices[idx].x)},${f(vertices[idx].y)}`).join(' '),
        fill: poly.fill,
        'fill-opacity': poly.opacity ?? 0.65,
        stroke: 'none'
      })
    );
  }

  // Prvo nevidljive (zadnje) ivice isprekidanom linijom
  for (const [u, v] of hiddenEdges) {
    svg.appendChild(
      svgEl('line', {
        x1: f(vertices[u].x),
        y1: f(vertices[u].y),
        x2: f(vertices[v].x),
        y2: f(vertices[v].y),
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.8,
        'stroke-dasharray': '5 4',
        'stroke-linecap': 'round'
      })
    );
  }

  // Zatim vidljive ivice punom tuš-linijom
  for (const [u, v] of visibleEdges) {
    svg.appendChild(
      svgEl('line', {
        x1: f(vertices[u].x),
        y1: f(vertices[u].y),
        x2: f(vertices[v].x),
        y2: f(vertices[v].y),
        stroke: PALETTE.ink,
        'stroke-width': 2.3,
        'stroke-linecap': 'round'
      })
    );
  }

  // Istaknuta temena za lakše brojanje (V)
  const hiddenVerts = new Set();
  for (const [u, v] of hiddenEdges) {
    hiddenVerts.add(u);
    hiddenVerts.add(v);
  }
  const visibleVerts = new Set();
  for (const [u, v] of visibleEdges) {
    visibleVerts.add(u);
    visibleVerts.add(v);
  }

  vertices.forEach((pt, idx) => {
    const isOnlyHidden = hiddenVerts.has(idx) && !visibleVerts.has(idx);
    drawPoint(svg, pt.x, pt.y, {
      r: isOnlyHidden ? 3.2 : 3.6,
      fill: isOnlyHidden ? PALETTE.inkSoft : PALETTE.ink,
      stroke: PALETTE.paper,
      strokeWidth: 1.4
    });
  });
}

function buildBoxSolid(svg, frontW, frontH, depthDx, depthDy) {
  const totalW = frontW + depthDx;
  const totalH = frontH + depthDy;
  const x0 = (340 - totalW) / 2;
  const y0 = (240 - totalH) / 2 + depthDy;

  // 0..3 prednja strana (dole-levo, dole-desno, gore-desno, gore-levo)
  // 4..7 zadnja strana (pomerena za +depthDx, -depthDy)
  const v = [
    { x: x0, y: y0 + frontH },
    { x: x0 + frontW, y: y0 + frontH },
    { x: x0 + frontW, y: y0 },
    { x: x0, y: y0 },
    { x: x0 + depthDx, y: y0 + frontH - depthDy },
    { x: x0 + frontW + depthDx, y: y0 + frontH - depthDy },
    { x: x0 + frontW + depthDx, y: y0 - depthDy },
    { x: x0 + depthDx, y: y0 - depthDy }
  ];

  const fillPolys = [
    { pts: [0, 1, 2, 3], fill: PALETTE.greenSoft, opacity: 0.72 },
    { pts: [3, 2, 6, 7], fill: PALETTE.blueSoft, opacity: 0.6 },
    { pts: [1, 5, 6, 2], fill: PALETTE.paperShade, opacity: 0.8 }
  ];

  const hiddenEdges = [
    [0, 4],
    [4, 5],
    [4, 7]
  ];
  const visibleEdges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [1, 5], [5, 6], [6, 2],
    [3, 7], [7, 6]
  ];

  drawSolidEdgesAndVertices(svg, v, hiddenEdges, visibleEdges, fillPolys);
}

/**
 * Gradi pravilnu n-stranu prizmu (n = 3, 5, 6) sa preciznom vidljivošću zadnjih ivica.
 */
function buildRegularPrism(svg, n, rx, ry, bodyH, phaseDeg) {
  const cx = 170;
  const botCy = 178;
  const topCy = botCy - bodyH;

  const bot = [];
  const top = [];
  for (let i = 0; i < n; i += 1) {
    const a = (phaseDeg + (360 * i) / n) * DEG;
    const x = cx + rx * Math.cos(a);
    const dy = ry * Math.sin(a); // > 0 je napred (dole u SVG), < 0 je nazad (gore u SVG)
    bot.push({ x, y: botCy + dy, back: dy < -2 });
    top.push({ x, y: topCy + dy, back: dy < -2 });
  }

  const v = [...bot, ...top];

  // Pronađi najlevlje i najdesnije teme za siluetu
  let minIdx = 0;
  let maxIdx = 0;
  for (let i = 1; i < n; i += 1) {
    if (bot[i].x < bot[minIdx].x) minIdx = i;
    if (bot[i].x > bot[maxIdx].x) maxIdx = i;
  }

  const isBackVertex = (i) => i !== minIdx && i !== maxIdx && bot[i].back;

  const hiddenEdges = [];
  const visibleEdges = [];

  // Gornja osnova je uvek u potpunosti vidljiva
  for (let i = 0; i < n; i += 1) {
    visibleEdges.push([n + i, n + ((i + 1) % n)]);
  }

  // Bočne ivice: zadnja temena (strogo iza najlevljeg/najdesnijeg) su nevidljiva
  for (let i = 0; i < n; i += 1) {
    if (isBackVertex(i)) {
      hiddenEdges.push([i, n + i]);
    } else {
      visibleEdges.push([i, n + i]);
    }
  }

  // Donja osnova: ivica je nevidljiva ako je bilo koje njeno teme strogo pozadi ili je sredina pozadi
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const midY = (bot[i].y + bot[j].y) / 2;
    if (isBackVertex(i) || isBackVertex(j) || midY < botCy - 1) {
      hiddenEdges.push([i, j]);
    } else {
      visibleEdges.push([i, j]);
    }
  }

  const fillPolys = [
    { pts: Array.from({ length: n }, (_, i) => n + i), fill: PALETTE.blueSoft, opacity: 0.65 }
  ];
  // Blago popuni prednje bočne strane
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const midY = (bot[i].y + bot[j].y) / 2;
    if (!isBackVertex(i) && !isBackVertex(j) && midY >= botCy - 2) {
      fillPolys.push({
        pts: [i, j, n + j, n + i],
        fill: i % 2 === 0 ? PALETTE.greenSoft : PALETTE.paperTint,
        opacity: 0.65
      });
    }
  }

  drawSolidEdgesAndVertices(svg, v, hiddenEdges, visibleEdges, fillPolys);
}

/**
 * Gradi n-stranu piramidu (n = 3, 4, 5, 6) sa preciznom vidljivošću zadnjih ivica.
 */
function buildRegularPyramid(svg, n, rx, ry, apexY, phaseDeg) {
  const cx = 170;
  const botCy = 180;
  const base = [];

  for (let i = 0; i < n; i += 1) {
    const a = (phaseDeg + (360 * i) / n) * DEG;
    const x = cx + rx * Math.cos(a);
    const dy = ry * Math.sin(a);
    base.push({ x, y: botCy + dy, back: dy < -2 });
  }

  const apexIdx = n;
  const v = [...base, { x: cx, y: apexY }];

  let minIdx = 0;
  let maxIdx = 0;
  for (let i = 1; i < n; i += 1) {
    if (base[i].x < base[minIdx].x) minIdx = i;
    if (base[i].x > base[maxIdx].x) maxIdx = i;
  }

  const isBackVertex = (i) => i !== minIdx && i !== maxIdx && base[i].back;

  const hiddenEdges = [];
  const visibleEdges = [];
  const fillPolys = [];

  for (let i = 0; i < n; i += 1) {
    if (isBackVertex(i)) {
      hiddenEdges.push([i, apexIdx]);
    } else {
      visibleEdges.push([i, apexIdx]);
    }
  }

  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const midY = (base[i].y + base[j].y) / 2;
    if (isBackVertex(i) || isBackVertex(j) || midY < botCy - 1) {
      hiddenEdges.push([i, j]);
    } else {
      visibleEdges.push([i, j]);
      fillPolys.push({
        pts: [i, j, apexIdx],
        fill: i % 2 === 0 ? PALETTE.greenSoft : PALETTE.paperTint,
        opacity: 0.65
      });
    }
  }

  drawSolidEdgesAndVertices(svg, v, hiddenEdges, visibleEdges, fillPolys);
}

function renderGeoSolid(visual, ariaLabel) {
  const width = 340;
  const height = 240;
  const svg = createGeoSvg(width, height, ariaLabel);
  const solid = visual.solid || 'cube';

  if (solid === 'cube') {
    buildBoxSolid(svg, 102, 102, 42, 32);
    return svg;
  }
  if (solid === 'cuboid') {
    buildBoxSolid(svg, 148, 82, 48, 34);
    return svg;
  }
  if (solid === 'prism-4') {
    buildBoxSolid(svg, 92, 118, 40, 28);
    return svg;
  }
  if (solid === 'prism-3') {
    buildRegularPrism(svg, 3, 74, 24, 114, 18);
    return svg;
  }
  if (solid === 'prism-5') {
    buildRegularPrism(svg, 5, 76, 26, 114, 16);
    return svg;
  }
  if (solid === 'prism-6') {
    buildRegularPrism(svg, 6, 78, 26, 112, 12);
    return svg;
  }
  if (solid === 'pyramid-3') {
    buildRegularPyramid(svg, 3, 76, 26, 38, 18);
    return svg;
  }
  if (solid === 'pyramid-4') {
    buildRegularPyramid(svg, 4, 84, 28, 36, 28);
    return svg;
  }
  if (solid === 'pyramid-5') {
    buildRegularPyramid(svg, 5, 80, 28, 36, 18);
    return svg;
  }
  if (solid === 'pyramid-6') {
    buildRegularPyramid(svg, 6, 82, 28, 36, 12);
    return svg;
  }

  if (solid === 'cylinder') {
    const cx = 170;
    const rx = 64;
    const ry = 22;
    const topY = 58;
    const botY = 182;

    // Omotač ispuna
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rx} ${topY} L ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY} L ${cx + rx} ${topY} Z`,
        fill: PALETTE.greenSoft,
        'fill-opacity': 0.55,
        stroke: 'none'
      })
    );
    // Gornja osnova
    svg.appendChild(
      svgEl('ellipse', {
        cx,
        cy: topY,
        rx,
        ry,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    // Zadnji (nevidljivi) luk donje osnove — OBAVEZNO isprekidan
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${botY}`,
        fill: 'none',
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.8,
        'stroke-dasharray': '5 4'
      })
    );
    // Prednji luk donje osnove — pun
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY}`,
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    // Bočne izvodnice
    svg.appendChild(
      svgEl('line', {
        x1: cx - rx,
        y1: topY,
        x2: cx - rx,
        y2: botY,
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    svg.appendChild(
      svgEl('line', {
        x1: cx + rx,
        y1: topY,
        x2: cx + rx,
        y2: botY,
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    return svg;
  }

  if (solid === 'cone') {
    const cx = 170;
    const apexY = 38;
    const botY = 184;
    const rx = 68;
    const ry = 22;

    // Ispuna kupe
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx} ${apexY} L ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY} Z`,
        fill: PALETTE.greenSoft,
        'fill-opacity': 0.6,
        stroke: 'none'
      })
    );
    // Zadnji luk osnove — OBAVEZNO isprekidan
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${botY}`,
        fill: 'none',
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.8,
        'stroke-dasharray': '5 4'
      })
    );
    // Prednji luk osnove — pun
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY}`,
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    // Dve izvodnice ka vrhu
    svg.appendChild(
      svgEl('polyline', {
        points: `${cx - rx},${botY} ${cx},${apexY} ${cx + rx},${botY}`,
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.3,
        'stroke-linejoin': 'round'
      })
    );
    drawPoint(svg, cx, apexY, { r: 3.4, fill: PALETTE.ink });
    return svg;
  }

  // sphere (lopta sa blagom 3D dubinom i ekvatorskom elipsom)
  const cx = 170;
  const cy = 120;
  const r = 76;
  const gradId = 'geo-sphere-grad';

  const defs = svgEl('defs');
  const grad = svgEl('radialGradient', { id: gradId, cx: '35%', cy: '32%', r: '68%' });
  grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': PALETTE.paper }));
  grad.appendChild(svgEl('stop', { offset: '55%', 'stop-color': PALETTE.greenSoft }));
  grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#BDDCCB' }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  svg.appendChild(
    svgEl('circle', {
      cx,
      cy,
      r,
      fill: `url(#${gradId})`,
      stroke: PALETTE.ink,
      'stroke-width': 2.4
    })
  );
  // Zadnji luk ekvatora (isprekidan)
  svg.appendChild(
    svgEl('path', {
      d: `M ${cx - r} ${cy} A ${r} 22 0 0 1 ${cx + r} ${cy}`,
      fill: 'none',
      stroke: PALETTE.inkSoft,
      'stroke-width': 1.7,
      'stroke-dasharray': '5 4'
    })
  );
  // Prednji luk ekvatora (pun)
  svg.appendChild(
    svgEl('path', {
      d: `M ${cx - r} ${cy} A ${r} 22 0 0 0 ${cx + r} ${cy}`,
      fill: 'none',
      stroke: PALETTE.greenDark,
      'stroke-width': 1.8
    })
  );
  return svg;
}

/* ============================================================================
 * 7. GEO-NET (380 × 240): 6 mreža (pune spoljašnje ivice, isprekidane savijanja)
 * ============================================================================ */

/**
 * Crta mrežu sastavljenu od skupa pravougaonika { x, y, w, h, fill? }.
 * Automatski razdvaja spoljašnje ivice (puna tuš-linija) od unutrašnjih
 * linija savijanja (isprekidana linija).
 */
function drawRectNet(svg, rects) {
  for (const rc of rects) {
    svg.appendChild(
      svgEl('rect', {
        x: f(rc.x),
        y: f(rc.y),
        width: f(rc.w),
        height: f(rc.h),
        fill: rc.fill || PALETTE.greenSoft,
        'fill-opacity': 0.72,
        stroke: 'none'
      })
    );
  }

  const edgeMap = new Map();
  const addEdge = (x1, y1, x2, y2) => {
    const rx1 = Math.round(x1 * 10);
    const ry1 = Math.round(y1 * 10);
    const rx2 = Math.round(x2 * 10);
    const ry2 = Math.round(y2 * 10);
    const forward = rx1 < rx2 || (rx1 === rx2 && ry1 <= ry2);
    const key = forward
      ? `${rx1},${ry1}-${rx2},${ry2}`
      : `${rx2},${ry2}-${rx1},${ry1}`;
    const existing = edgeMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      edgeMap.set(key, { x1, y1, x2, y2, count: 1 });
    }
  };

  for (const rc of rects) {
    addEdge(rc.x, rc.y, rc.x + rc.w, rc.y);
    addEdge(rc.x + rc.w, rc.y, rc.x + rc.w, rc.y + rc.h);
    addEdge(rc.x + rc.w, rc.y + rc.h, rc.x, rc.y + rc.h);
    addEdge(rc.x, rc.y + rc.h, rc.x, rc.y);
  }

  for (const edge of edgeMap.values()) {
    if (edge.count > 1) {
      svg.appendChild(
        svgEl('line', {
          x1: f(edge.x1),
          y1: f(edge.y1),
          x2: f(edge.x2),
          y2: f(edge.y2),
          stroke: PALETTE.inkMuted,
          'stroke-width': 1.6,
          'stroke-dasharray': '5 4'
        })
      );
    }
  }
  for (const edge of edgeMap.values()) {
    if (edge.count === 1) {
      svg.appendChild(
        svgEl('line', {
          x1: f(edge.x1),
          y1: f(edge.y1),
          x2: f(edge.x2),
          y2: f(edge.y2),
          stroke: PALETTE.ink,
          'stroke-width': 2.3,
          'stroke-linecap': 'round'
        })
      );
    }
  }
}

function renderGeoNet(visual, ariaLabel) {
  const width = 380;
  const height = 240;
  const svg = createGeoSvg(width, height, ariaLabel);
  const net = visual.net || 'cube';

  if (net === 'cube') {
    // 3 kanonske validne mreže kocke: 0 (krst 1-4-1), 1 (pomereni T 1-4-1), 2 (stepenasta 2-3-1)
    const variants = [
      [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [1, 2]],
      [[0, 1], [1, 1], [2, 1], [3, 1], [0, 0], [2, 2]],
      [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 2]]
    ];
    const idx = Number.isInteger(visual.cubeVariant) ? Math.abs(visual.cubeVariant) % variants.length : 0;
    const cells = variants[idx];
    const s = 48;
    const offX = (width - 4 * s) / 2;
    const offY = (height - 3 * s) / 2;

    const rects = cells.map(([c, r]) => ({
      x: offX + c * s,
      y: offY + r * s,
      w: s,
      h: s,
      fill: PALETTE.greenSoft
    }));
    drawRectNet(svg, rects);
    return svg;
  }

  if (net === 'cuboid') {
    // 3 jasno različite dimenzije: a = 72, b = 38, c = 56
    const a = 72;
    const b = 38;
    const c = 56;
    const totalW = a + b + a + b; // 220
    const totalH = b + c + b; // 132
    const x0 = (width - totalW) / 2;
    const y0 = (height - totalH) / 2;

    const rects = [
      { x: x0, y: y0 + b, w: a, h: c, fill: PALETTE.greenSoft },
      { x: x0 + a, y: y0 + b, w: b, h: c, fill: PALETTE.paperTint },
      { x: x0 + a + b, y: y0 + b, w: a, h: c, fill: PALETTE.greenSoft },
      { x: x0 + a + b + a, y: y0 + b, w: b, h: c, fill: PALETTE.paperTint },
      { x: x0, y: y0, w: a, h: b, fill: PALETTE.blueSoft },
      { x: x0, y: y0 + b + c, w: a, h: b, fill: PALETTE.blueSoft }
    ];
    drawRectNet(svg, rects);
    return svg;
  }

  if (net === 'prism-3') {
    const w = 58;
    const h = 88;
    const triH = (w * Math.sqrt(3)) / 2; // ~50.2
    const x0 = (width - 3 * w) / 2;
    const y0 = (height - h) / 2;

    // 3 pravougaonika
    svg.appendChild(
      svgEl('rect', {
        x: x0,
        y: y0,
        width: 3 * w,
        height: h,
        fill: PALETTE.greenSoft,
        'fill-opacity': 0.72,
        stroke: 'none'
      })
    );
    // 2 jednakostranična trougla iznad i ispod srednjeg pravougaonika
    const midL = x0 + w;
    const midR = x0 + 2 * w;
    const midC = x0 + 1.5 * w;
    const topApex = { x: midC, y: y0 - triH };
    const botApex = { x: midC, y: y0 + h + triH };

    svg.appendChild(
      svgEl('polygon', {
        points: `${f(midL)},${f(y0)} ${f(midR)},${f(y0)} ${f(topApex.x)},${f(topApex.y)}`,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.72,
        stroke: 'none'
      })
    );
    svg.appendChild(
      svgEl('polygon', {
        points: `${f(midL)},${f(y0 + h)} ${f(midR)},${f(y0 + h)} ${f(botApex.x)},${f(botApex.y)}`,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.72,
        stroke: 'none'
      })
    );

    // Unutrašnje isprekidane linije savijanja (4 duži)
    const folds = [
      [midL, y0, midL, y0 + h],
      [midR, y0, midR, y0 + h],
      [midL, y0, midR, y0],
      [midL, y0 + h, midR, y0 + h]
    ];
    for (const [x1, y1, x2, y2] of folds) {
      svg.appendChild(
        svgEl('line', {
          x1: f(x1),
          y1: f(y1),
          x2: f(x2),
          y2: f(y2),
          stroke: PALETTE.inkMuted,
          'stroke-width': 1.6,
          'stroke-dasharray': '5 4'
        })
      );
    }

    // Spoljašnja puna kontura
    const outline = [
      [x0, y0], [midL, y0], [topApex.x, topApex.y], [midR, y0],
      [x0 + 3 * w, y0], [x0 + 3 * w, y0 + h], [midR, y0 + h],
      [botApex.x, botApex.y], [midL, y0 + h], [x0, y0 + h]
    ];
    svg.appendChild(
      svgEl('polygon', {
        points: outline.map(([px, py]) => `${f(px)},${f(py)}`).join(' '),
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.3,
        'stroke-linejoin': 'round'
      })
    );
    return svg;
  }

  if (net === 'pyramid-4') {
    const cx = width / 2;
    const cy = height / 2;
    const s = 62;
    const half = s / 2;
    const triH = 60;

    // Osnova kvadrat
    svg.appendChild(
      svgEl('rect', {
        x: cx - half,
        y: cy - half,
        width: s,
        height: s,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.72,
        stroke: 'none'
      })
    );

    const tris = [
      [[cx - half, cy - half], [cx + half, cy - half], [cx, cy - half - triH]],
      [[cx + half, cy - half], [cx + half, cy + half], [cx + half + triH, cy]],
      [[cx + half, cy + half], [cx - half, cy + half], [cx, cy + half + triH]],
      [[cx - half, cy + half], [cx - half, cy - half], [cx - half - triH, cy]]
    ];

    for (const tri of tris) {
      svg.appendChild(
        svgEl('polygon', {
          points: tri.map(([px, py]) => `${f(px)},${f(py)}`).join(' '),
          fill: PALETTE.greenSoft,
          'fill-opacity': 0.72,
          stroke: 'none'
        })
      );
    }

    // Isprekidani kvadrat u sredini (linije savijanja)
    svg.appendChild(
      svgEl('rect', {
        x: cx - half,
        y: cy - half,
        width: s,
        height: s,
        fill: 'none',
        stroke: PALETTE.inkMuted,
        'stroke-width': 1.6,
        'stroke-dasharray': '5 4'
      })
    );

    // Spoljašnja zvezda od 8 punih ivica
    const star = [
      [cx - half, cy - half], [cx, cy - half - triH],
      [cx + half, cy - half], [cx + half + triH, cy],
      [cx + half, cy + half], [cx, cy + half + triH],
      [cx - half, cy + half], [cx - half - triH, cy]
    ];
    svg.appendChild(
      svgEl('polygon', {
        points: star.map(([px, py]) => `${f(px)},${f(py)}`).join(' '),
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.3,
        'stroke-linejoin': 'round'
      })
    );
    return svg;
  }

  if (net === 'cylinder') {
    const r = 30;
    const rectW = 190; // ≈ 2πr
    const rectH = 74;
    const rx = (width - rectW) / 2;
    const ry = (height - rectH) / 2;

    svg.appendChild(
      svgEl('rect', {
        x: rx,
        y: ry,
        width: rectW,
        height: rectH,
        fill: PALETTE.greenSoft,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    svg.appendChild(
      svgEl('circle', {
        cx: width / 2,
        cy: ry - r,
        r,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    svg.appendChild(
      svgEl('circle', {
        cx: width / 2,
        cy: ry + rectH + r,
        r,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    return svg;
  }

  // cone: kružni isečak + krug osnove koji dodiruje luk tačno na dnu
  const vx = width / 2;
  const vy = 26;
  const sectorR = 114;
  const halfAngle = 55; // ukupno 110° -> dužina luka ≈ 218.9 -> r ≈ 34.8
  const baseR = 35;

  const pLeft = pointAt(vx, vy, sectorR, -90 - halfAngle);
  const pRight = pointAt(vx, vy, sectorR, -90 + halfAngle);
  const arcBottomY = vy + sectorR;

  svg.appendChild(
    svgEl('path', {
      d: `M ${f(vx)} ${f(vy)} L ${f(pLeft.x)} ${f(pLeft.y)} A ${sectorR} ${sectorR} 0 0 0 ${f(pRight.x)} ${f(pRight.y)} Z`,
      fill: PALETTE.greenSoft,
      'fill-opacity': 0.72,
      stroke: PALETTE.ink,
      'stroke-width': 2.3,
      'stroke-linejoin': 'round'
    })
  );
  svg.appendChild(
    svgEl('circle', {
      cx: vx,
      cy: arcBottomY + baseR,
      r: baseR,
      fill: PALETTE.blueSoft,
      'fill-opacity': 0.72,
      stroke: PALETTE.ink,
      'stroke-width': 2.3
    })
  );
  return svg;
}

/* ============================================================================
 * 8. GEO-REVOLVE (320 × 230): osa obrtanja + zakrivljena strelica + profil
 * ============================================================================ */

function renderGeoRevolve(visual, ariaLabel, showSolution) {
  const width = 320;
  const height = 230;
  const svg = createGeoSvg(width, height, ariaLabel);
  const profile = visual.profile || 'rectangle';
  const axisX = 148;

  // Pri showSolution nacrtaj suptilnu isprekidanu 3D siluetu tela koje nastaje
  if (showSolution) {
    if (profile === 'rectangle') {
      svg.appendChild(
        svgEl('rect', {
          x: axisX - 78,
          y: 72,
          width: 78,
          height: 112,
          fill: PALETTE.greenSoft,
          'fill-opacity': 0.45,
          stroke: PALETTE.green,
          'stroke-width': 1.8,
          'stroke-dasharray': '5 4'
        })
      );
      svg.appendChild(
        svgEl('ellipse', {
          cx: axisX,
          cy: 72,
          rx: 78,
          ry: 16,
          fill: 'none',
          stroke: PALETTE.green,
          'stroke-width': 1.8,
          'stroke-dasharray': '5 4'
        })
      );
      svg.appendChild(
        svgEl('ellipse', {
          cx: axisX,
          cy: 184,
          rx: 78,
          ry: 16,
          fill: 'none',
          stroke: PALETTE.green,
          'stroke-width': 1.8,
          'stroke-dasharray': '5 4'
        })
      );
    } else if (profile === 'right-triangle') {
      svg.appendChild(
        svgEl('polygon', {
          points: `${axisX},66 ${axisX - 86},184 ${axisX},184`,
          fill: PALETTE.greenSoft,
          'fill-opacity': 0.45,
          stroke: PALETTE.green,
          'stroke-width': 1.8,
          'stroke-dasharray': '5 4'
        })
      );
      svg.appendChild(
        svgEl('ellipse', {
          cx: axisX,
          cy: 184,
          rx: 86,
          ry: 18,
          fill: 'none',
          stroke: PALETTE.green,
          'stroke-width': 1.8,
          'stroke-dasharray': '5 4'
        })
      );
    } else {
      svg.appendChild(
        svgEl('circle', {
          cx: axisX,
          cy: 128,
          r: 62,
          fill: PALETTE.greenSoft,
          'fill-opacity': 0.35,
          stroke: PALETTE.green,
          'stroke-width': 1.8,
          'stroke-dasharray': '5 4'
        })
      );
      svg.appendChild(
        svgEl('ellipse', {
          cx: axisX,
          cy: 128,
          rx: 62,
          ry: 18,
          fill: 'none',
          stroke: PALETTE.green,
          'stroke-width': 1.6,
          'stroke-dasharray': '5 4'
        })
      );
    }
  }

  // 2D figura prilepljena uz desnu stranu ose
  if (profile === 'rectangle') {
    svg.appendChild(
      svgEl('rect', {
        x: axisX,
        y: 72,
        width: 78,
        height: 112,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.85,
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );
    drawRightAngleArcWithDot(svg, axisX, 184, 18, 0, 90, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green
    });
  } else if (profile === 'right-triangle') {
    svg.appendChild(
      svgEl('polygon', {
        points: `${axisX},66 ${axisX + 86},184 ${axisX},184`,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.85,
        stroke: 'none'
      })
    );
    // Srpski znak pravog ugla (luk + tačka) kod temena na osi!
    drawRightAngleArcWithDot(svg, axisX, 184, 20, 0, 90, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green
    });
    svg.appendChild(
      svgEl('polygon', {
        points: `${axisX},66 ${axisX + 86},184 ${axisX},184`,
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
  } else {
    // semicircle
    const cy = 128;
    const r = 62;
    svg.appendChild(
      svgEl('path', {
        d: `M ${axisX} ${cy - r} A ${r} ${r} 0 0 1 ${axisX} ${cy + r} Z`,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.85,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
  }

  // Vertikalna crvena isprekidana osa obrtanja
  svg.appendChild(
    svgEl('line', {
      x1: axisX,
      y1: 22,
      x2: axisX,
      y2: 212,
      stroke: PALETTE.red,
      'stroke-width': 2.4,
      'stroke-dasharray': '7 5',
      'stroke-linecap': 'round'
    })
  );

  // Zakrivljena strelica rotacije oko vrha ose
  const rotY = 42;
  svg.appendChild(
    svgEl('path', {
      d: `M ${axisX - 24} ${rotY - 4} A 28 11 0 1 0 ${axisX + 24} ${rotY - 4}`,
      fill: 'none',
      stroke: PALETTE.red,
      'stroke-width': 2.4,
      'stroke-linecap': 'round'
    })
  );
  drawArrowHead(svg, axisX + 18, rotY + 4, axisX + 26, rotY - 5, 8, PALETTE.red, 2.3);

  return svg;
}

/* ============================================================================
 * 9. PODUDARNOST TROUGLOVA (MA.2.3: SSS, SUS, USU, SSU)
 * ============================================================================ */

function renderGeoCongruence(visual, baseAria) {
  const criterion = visual.criterion || 'SSS';
  const width = 440;
  const height = 220;
  const svg = createGeoSvg(width, height, `${baseAria} — podudarnost trouglova`);

  // Dva identična skalena trougla sa jasno različitim stranicama (a < b < c)
  // Trougao ABC (levo) i DEF (desno, blago pomeren)
  const makeTri = (ox, oy) => ({
    A: { x: ox, y: oy },
    B: { x: ox + 150, y: oy }, // najduža stranica AB (150)
    C: { x: ox + 48, y: oy - 104 } // AC ≈ 114.5, BC ≈ 145.6
  });

  const tri1 = makeTri(32, 178);
  const tri2 = makeTri(244, 178);
  const pairs = [
    { tri: tri1, names: ['A', 'B', 'C'] },
    { tri: tri2, names: ['D', 'E', 'F'] }
  ];

  const drawCornerArc = (tri, cornerKey, r, doubleArc, color, fillColor) => {
    const P = tri[cornerKey];
    const others = Object.keys(tri).filter((k) => k !== cornerKey);
    const d1 = angleDegBetween(P, tri[others[0]]);
    const d2 = angleDegBetween(P, tri[others[1]]);
    const diff = normDeg(d2 - d1);
    const start = diff <= 180 ? d1 : d2;
    const end = diff <= 180 ? d2 : d1;
    drawAngleSector(svg, P.x, P.y, r, start, end, {
      fill: fillColor,
      fillOpacity: 0.75,
      stroke: color,
      strokeWidth: 2.2
    });
    if (doubleArc) {
      drawAngleSector(svg, P.x, P.y, r + 5, start, end, {
        fill: 'none',
        stroke: color,
        strokeWidth: 1.8
      });
    }
  };

  for (const { tri, names } of pairs) {
    // Ispuna i obris trougla
    svg.appendChild(
      svgEl('polygon', {
        points: [tri.A, tri.B, tri.C].map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.paperTint,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );

    if (criterion === 'SSS') {
      drawTickMark(svg, tri.A.x, tri.A.y, tri.B.x, tri.B.y, 1, PALETTE.green);
      drawTickMark(svg, tri.B.x, tri.B.y, tri.C.x, tri.C.y, 2, PALETTE.blue);
      drawTickMark(svg, tri.A.x, tri.A.y, tri.C.x, tri.C.y, 3, PALETTE.red);
    } else if (criterion === 'SUS') {
      // Stranice AB i AC + ugao kod A (zahvaćeni ugao!)
      drawCornerArc(tri, 'A', 22, false, PALETTE.red, PALETTE.redSoft);
      drawTickMark(svg, tri.A.x, tri.A.y, tri.B.x, tri.B.y, 1, PALETTE.green);
      drawTickMark(svg, tri.A.x, tri.A.y, tri.C.x, tri.C.y, 2, PALETTE.blue);
    } else if (criterion === 'USU') {
      // Stranica AB + oba nalegla ugla A i B
      drawCornerArc(tri, 'A', 22, false, PALETTE.red, PALETTE.redSoft);
      drawCornerArc(tri, 'B', 24, true, PALETTE.blue, PALETTE.blueSoft);
      drawTickMark(svg, tri.A.x, tri.A.y, tri.B.x, tri.B.y, 1, PALETTE.green);
    } else {
      // SSU: najduža stranica AB (150), kraća AC (114.5) i ugao naspram najduže stranice (ugao C!)
      drawCornerArc(tri, 'C', 22, false, PALETTE.red, PALETTE.redSoft);
      drawTickMark(svg, tri.A.x, tri.A.y, tri.B.x, tri.B.y, 1, PALETTE.green);
      drawTickMark(svg, tri.A.x, tri.A.y, tri.C.x, tri.C.y, 2, PALETTE.blue);
    }

    // Oznake temena
    drawLabel(svg, tri.A.x - 12, tri.A.y + 12, names[0], { size: 14 });
    drawLabel(svg, tri.B.x + 12, tri.B.y + 12, names[1], { size: 14 });
    drawLabel(svg, tri.C.x, tri.C.y - 16, names[2], { size: 14 });
  }

  return svg;
}

/* ============================================================================
 * 10. PITAGORINA TEOREMA (MA.2.3: right-tri, isosceles, rectangle, rhombus)
 * ============================================================================ */

function renderGeoPythagoras(visual, baseAria, showSolution) {
  const mode = visual.mode || 'right-tri';
  const width = 420;
  const height = 240;
  const svg = createGeoSvg(width, height, `${baseAria} — Pitagorina teorema`);

  const labelOrAnswer = (givenText, unknownText, isUnknown) => {
    if (!isUnknown) return { text: givenText, color: PALETTE.ink };
    if (showSolution && unknownText) return { text: unknownText, color: PALETTE.greenDark };
    return { text: '?', color: PALETTE.redDark };
  };

  if (mode === 'right-tri') {
    const C = { x: 105, y: 192 };
    const B = { x: 315, y: 192 };
    const A = { x: 105, y: 52 };

    svg.appendChild(
      svgEl('polygon', {
        points: `${C.x},${C.y} ${B.x},${B.y} ${A.x},${A.y}`,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.45,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    drawRightAngleArcWithDot(svg, C.x, C.y, 24, 0, 90);

    const lblA = labelOrAnswer(visual.aLabel, visual.answerLabel, visual.unknown === 'a');
    const lblB = labelOrAnswer(visual.bLabel, visual.answerLabel, visual.unknown === 'b');
    const lblC = labelOrAnswer(visual.cLabel, visual.answerLabel, visual.unknown === 'c');

    // Istakni nepoznatu stranicu crvenom
    if (visual.unknown === 'c') {
      svg.appendChild(svgEl('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, stroke: showSolution ? PALETTE.green : PALETTE.red, 'stroke-width': 3.2 }));
    } else if (visual.unknown === 'a') {
      svg.appendChild(svgEl('line', { x1: C.x, y1: C.y, x2: A.x, y2: A.y, stroke: showSolution ? PALETTE.green : PALETTE.red, 'stroke-width': 3.2 }));
    } else if (visual.unknown === 'b') {
      svg.appendChild(svgEl('line', { x1: C.x, y1: C.y, x2: B.x, y2: B.y, stroke: showSolution ? PALETTE.green : PALETTE.red, 'stroke-width': 3.2 }));
    }

    drawLabel(svg, C.x - 14, (C.y + A.y) / 2, lblA.text, { fill: lblA.color, anchor: 'end', size: 14 });
    drawLabel(svg, (C.x + B.x) / 2, C.y + 20, lblB.text, { fill: lblB.color, size: 14 });
    drawLabel(svg, (A.x + B.x) / 2 + 24, (A.y + B.y) / 2 - 14, lblC.text, { fill: lblC.color, size: 14 });
    drawLabel(svg, C.x - 12, C.y + 14, 'C', { size: 13, fill: PALETTE.inkMuted });
    drawLabel(svg, B.x + 12, B.y + 12, 'B', { size: 13, fill: PALETTE.inkMuted });
    drawLabel(svg, A.x - 12, A.y - 10, 'A', { size: 13, fill: PALETTE.inkMuted });
    return svg;
  }

  if (mode === 'isosceles') {
    const A = { x: 96, y: 192 };
    const B = { x: 324, y: 192 };
    const C = { x: 210, y: 46 };
    const M = { x: 210, y: 192 };

    svg.appendChild(
      svgEl('polygon', {
        points: `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`,
        fill: PALETTE.greenSoft,
        'fill-opacity': 0.45,
        stroke: PALETTE.ink,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round'
      })
    );
    drawTickMark(svg, A.x, A.y, C.x, C.y, 1, PALETTE.green);
    drawTickMark(svg, B.x, B.y, C.x, C.y, 1, PALETTE.green);

    // Isprekidana visina h
    svg.appendChild(
      svgEl('line', {
        x1: C.x,
        y1: C.y,
        x2: M.x,
        y2: M.y,
        stroke: visual.unknown === 'h' ? (showSolution ? PALETTE.green : PALETTE.red) : PALETTE.blue,
        'stroke-width': 2.4,
        'stroke-dasharray': '6 4'
      })
    );
    drawRightAngleArcWithDot(svg, M.x, M.y, 20, 0, 90);

    const lblBase = labelOrAnswer(visual.baseLabel, visual.answerLabel, visual.unknown === 'base');
    const lblLeg = labelOrAnswer(visual.legLabel, visual.answerLabel, visual.unknown === 'leg');
    const lblH = labelOrAnswer(visual.hLabel, visual.answerLabel, visual.unknown === 'h');

    drawLabel(svg, (A.x + B.x) / 2, A.y + 22, lblBase.text, { fill: lblBase.color, size: 14 });
    drawLabel(svg, (A.x + C.x) / 2 - 22, (A.y + C.y) / 2 - 4, lblLeg.text, { fill: lblLeg.color, anchor: 'end', size: 14 });
    drawLabel(svg, (B.x + C.x) / 2 + 22, (B.y + C.y) / 2 - 4, lblLeg.text, { fill: lblLeg.color, anchor: 'start', size: 14 });
    drawLabel(svg, M.x + 12, (C.y + M.y) / 2, lblH.text, { fill: lblH.color, anchor: 'start', size: 14 });
    return svg;
  }

  if (mode === 'rectangle') {
    const x = 90;
    const y = 58;
    const w = 240;
    const h = 128;
    const A = { x, y: y + h };
    const B = { x: x + w, y: y + h };
    const C = { x: x + w, y };
    const D = { x, y };

    svg.appendChild(svgEl('rect', { x, y, width: w, height: h, fill: PALETTE.blueSoft, 'fill-opacity': 0.4 }));
    drawRightAngleArcWithDot(svg, B.x, B.y, 20, 90, 180);
    svg.appendChild(svgEl('rect', { x, y, width: w, height: h, fill: 'none', stroke: PALETTE.ink, 'stroke-width': 2.5 }));
    svg.appendChild(
      svgEl('line', {
        x1: A.x,
        y1: A.y,
        x2: C.x,
        y2: C.y,
        stroke: visual.unknown === 'd' ? (showSolution ? PALETTE.green : PALETTE.red) : PALETTE.red,
        'stroke-width': 2.6,
        'stroke-dasharray': visual.unknown === 'd' ? 'none' : '6 4'
      })
    );

    const lblA = labelOrAnswer(visual.aLabel, visual.answerLabel, visual.unknown === 'a');
    const lblB = labelOrAnswer(visual.bLabel, visual.answerLabel, visual.unknown === 'b');
    const lblD = labelOrAnswer(visual.dLabel, visual.answerLabel, visual.unknown === 'd');

    drawLabel(svg, x + w / 2, y + h + 20, lblA.text, { fill: lblA.color, size: 14 });
    drawLabel(svg, x + w + 14, y + h / 2, lblB.text, { fill: lblB.color, anchor: 'start', size: 14 });
    drawLabel(svg, x + w / 2 - 14, y + h / 2 - 14, lblD.text, { fill: lblD.color, size: 14 });
    return svg;
  }

  // mode === 'rhombus'
  const cx = 210;
  const cy = 122;
  const rx = 124;
  const ry = 76;
  const A = { x: cx - rx, y: cy };
  const B = { x: cx, y: cy + ry };
  const C = { x: cx + rx, y: cy };
  const D = { x: cx, y: cy - ry };

  svg.appendChild(
    svgEl('polygon', {
      points: [A, B, C, D].map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
      fill: PALETTE.paperTint,
      stroke: PALETTE.ink,
      'stroke-width': 2.5,
      'stroke-linejoin': 'round'
    })
  );
  svg.appendChild(svgEl('line', { x1: A.x, y1: A.y, x2: C.x, y2: C.y, stroke: PALETTE.blue, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
  svg.appendChild(svgEl('line', { x1: B.x, y1: B.y, x2: D.x, y2: D.y, stroke: PALETTE.blue, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
  drawRightAngleArcWithDot(svg, cx, cy, 18, 0, 90);
  drawTickMark(svg, A.x, A.y, D.x, D.y, 1, PALETTE.green);
  drawTickMark(svg, D.x, D.y, C.x, C.y, 1, PALETTE.green);

  const lblSide = labelOrAnswer(visual.aLabel, visual.answerLabel, visual.unknown === 'a');
  drawLabel(svg, (D.x + C.x) / 2 + 16, (D.y + C.y) / 2 - 12, lblSide.text, { fill: lblSide.color, anchor: 'start', size: 14 });
  if (visual.d1Label) drawLabel(svg, cx + rx / 2 + 6, cy + 16, visual.d1Label, { fill: PALETTE.blueDark, size: 12.5 });
  if (visual.d2Label) drawLabel(svg, cx - 12, cy - ry / 2, visual.d2Label, { fill: PALETTE.blueDark, anchor: 'end', size: 12.5 });
  return svg;
}

/* ============================================================================
 * 11. KRUŽNICA: CENTRALNI/PERIFERIJSKI UGAO, POLUKRUG I TANGENTA (MA.2.3)
 * ============================================================================ */

function renderGeoCircleAngle(visual, baseAria, showSolution) {
  const mode = visual.mode || 'central-inscribed';
  const width = 420;
  const height = 250;
  const svg = createGeoSvg(width, height, `${baseAria} — uglovi u kružnici i tangenta`);

  if (mode === 'central-inscribed') {
    const cx = 210;
    const cy = 128;
    const r = 88;
    const centralDeg = Math.max(36, Math.min(156, Number(visual.centralDeg) || 80));
    // Luk AB na dnu kružnice, simetričan oko 270°
    const degA = 270 - centralDeg / 2;
    const degB = 270 + centralDeg / 2;
    const degC = 112; // tačka C na gornjem većem luku

    const O = { x: cx, y: cy };
    const A = pointAt(cx, cy, r, degA);
    const B = pointAt(cx, cy, r, degB);
    const C = pointAt(cx, cy, r, degC);

    // Kružnica
    svg.appendChild(svgEl('circle', { cx, cy, r, fill: PALETTE.paperTint, 'fill-opacity': 0.35, stroke: PALETTE.ink, 'stroke-width': 2.2 }));

    // Istaknut zajednički kružni luk AB crvenom
    svg.appendChild(
      svgEl('path', {
        d: `M ${f(A.x)} ${f(A.y)} A ${r} ${r} 0 0 0 ${f(B.x)} ${f(B.y)}`,
        fill: 'none',
        stroke: PALETTE.red,
        'stroke-width': 4,
        'stroke-linecap': 'round'
      })
    );

    // Centralni ugao AOB
    drawAngleSector(svg, cx, cy, 26, degA, degB, {
      fill: PALETTE.redSoft,
      stroke: PALETTE.red,
      strokeWidth: 2
    });
    // Periferijski ugao ACB
    const cToA = angleDegBetween(C, A);
    const cToB = angleDegBetween(C, B);
    drawAngleSector(svg, C.x, C.y, 26, cToA, cToB, {
      fill: PALETTE.blueSoft,
      stroke: PALETTE.blue,
      strokeWidth: 2
    });

    // Kraci OA, OB, CA, CB
    const segs = [
      [O, A, PALETTE.redDark],
      [O, B, PALETTE.redDark],
      [C, A, PALETTE.blueDark],
      [C, B, PALETTE.blueDark]
    ];
    for (const [p1, p2, col] of segs) {
      svg.appendChild(svgEl('line', { x1: f(p1.x), y1: f(p1.y), x2: f(p2.x), y2: f(p2.y), stroke: col, 'stroke-width': 2 }));
    }

    drawPoint(svg, O.x, O.y, { r: 4 });
    drawPoint(svg, A.x, A.y, { r: 4, fill: PALETTE.red });
    drawPoint(svg, B.x, B.y, { r: 4, fill: PALETTE.red });
    drawPoint(svg, C.x, C.y, { r: 4, fill: PALETTE.blue });

    drawLabel(svg, O.x + 14, O.y - 8, 'O', { size: 13 });
    drawLabel(svg, A.x - 14, A.y + 12, 'A', { size: 13 });
    drawLabel(svg, B.x + 14, B.y + 12, 'B', { size: 13 });
    drawLabel(svg, C.x - 6, C.y - 16, 'C', { size: 13 });

    const centralText = visual.ask === 'central' ? (showSolution ? `${centralDeg}°` : '?') : `${centralDeg}°`;
    const periphText = visual.ask === 'peripheral' ? (showSolution ? `${centralDeg / 2}°` : '?') : `${centralDeg / 2}°`;
    drawLabel(svg, cx, cy + 40, centralText, {
      fill: visual.ask === 'central' ? (showSolution ? PALETTE.greenDark : PALETTE.redDark) : PALETTE.redDark,
      size: 13.5
    });
    const midC = pointAt(C.x, C.y, 46, (cToA + cToB) / 2);
    drawBadge(svg, midC.x, midC.y, periphText, {
      fill: PALETTE.paper,
      stroke: visual.ask === 'peripheral' ? (showSolution ? PALETTE.green : PALETTE.red) : PALETTE.blue,
      textColor: visual.ask === 'peripheral' ? (showSolution ? PALETTE.greenDark : PALETTE.redDark) : PALETTE.blueDark,
      size: 12.5
    });
    return svg;
  }

  if (mode === 'thales-semicircle') {
    const cx = 210;
    const cy = 128;
    const r = 88;
    const alpha = Math.max(20, Math.min(70, Number(visual.alphaDeg) || 35));
    const A = pointAt(cx, cy, r, 180);
    const B = pointAt(cx, cy, r, 0);
    // Ugao kod A je alpha => centralni ugao BOC = 2*alpha => ugao za C od centra je 2*alpha!
    const C = pointAt(cx, cy, r, 2 * alpha);

    svg.appendChild(svgEl('circle', { cx, cy, r, fill: PALETTE.paperTint, 'fill-opacity': 0.35, stroke: PALETTE.ink, 'stroke-width': 2.2 }));
    svg.appendChild(
      svgEl('polygon', {
        points: `${f(A.x)},${f(A.y)} ${f(B.x)},${f(B.y)} ${f(C.x)},${f(C.y)}`,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.4,
        stroke: PALETTE.ink,
        'stroke-width': 2.2,
        'stroke-linejoin': 'round'
      })
    );

    // Ugao kod A (dat)
    const aToC = angleDegBetween(A, C);
    drawAngleSector(svg, A.x, A.y, 28, 0, aToC, { fill: PALETTE.blueSoft, stroke: PALETTE.blue, strokeWidth: 2 });
    // Ugao kod B (tražen)
    const bToC = angleDegBetween(B, C);
    drawAngleSector(svg, B.x, B.y, 24, bToC, 180, { fill: PALETTE.redSoft, stroke: PALETTE.red, strokeWidth: 2 });

    // Pravi ugao kod C prikazati na rešenju (da ne odaje odgovor pre provere!)
    if (showSolution) {
      const cToA = angleDegBetween(C, A);
      const cToB = angleDegBetween(C, B);
      drawRightAngleArcWithDot(svg, C.x, C.y, 20, cToA, cToB);
    }

    drawPoint(svg, cx, cy, { r: 3.8 });
    drawPoint(svg, A.x, A.y, { r: 4 });
    drawPoint(svg, B.x, B.y, { r: 4 });
    drawPoint(svg, C.x, C.y, { r: 4 });

    drawLabel(svg, cx, cy + 16, 'O', { size: 13 });
    drawLabel(svg, A.x - 14, A.y + 4, 'A', { size: 13 });
    drawLabel(svg, B.x + 14, B.y + 4, 'B', { size: 13 });
    drawLabel(svg, C.x + 4, C.y - 16, 'C', { size: 13 });
    drawLabel(svg, A.x + 42, A.y - 12, `${alpha}°`, { fill: PALETTE.blueDark, size: 13 });
    drawLabel(svg, B.x - 36, B.y - 16, showSolution ? `${90 - alpha}°` : '?', {
      fill: showSolution ? PALETTE.greenDark : PALETTE.redDark,
      size: 13.5
    });
    return svg;
  }

  // mode === 'tangent': kružnica + tangenta u tački T + spoljašnja tačka P
  const cx = 148;
  const cy = 128;
  const r = 72;
  const O = { x: cx, y: cy };
  const T = { x: cx, y: cy - r }; // dodirna tačka na vrhu (tangenta je horizontalna!)
  const P = { x: 356, y: cy - r };

  svg.appendChild(svgEl('circle', { cx, cy, r, fill: PALETTE.paperTint, 'fill-opacity': 0.35, stroke: PALETTE.ink, 'stroke-width': 2.2 }));
  // Tangenta t
  svg.appendChild(svgEl('line', { x1: 62, y1: T.y, x2: 392, y2: T.y, stroke: PALETTE.blueDark, 'stroke-width': 2.2 }));
  drawLabel(svg, 386, T.y - 14, 't', { fill: PALETTE.blueDark, italic: true, size: 14 });

  // Trougao OTP
  svg.appendChild(svgEl('line', { x1: O.x, y1: O.y, x2: T.x, y2: T.y, stroke: PALETTE.ink, 'stroke-width': 2.4 }));
  svg.appendChild(svgEl('line', { x1: O.x, y1: O.y, x2: P.x, y2: P.y, stroke: PALETTE.red, 'stroke-width': 2.4 }));
  drawRightAngleArcWithDot(svg, T.x, T.y, 18, 270, 360);

  drawPoint(svg, O.x, O.y, { r: 4 });
  drawPoint(svg, T.x, T.y, { r: 4, fill: PALETTE.green });
  drawPoint(svg, P.x, P.y, { r: 4, fill: PALETTE.red });

  drawLabel(svg, O.x - 14, O.y + 12, 'O', { size: 13 });
  drawLabel(svg, T.x - 4, T.y - 15, 'T', { size: 13 });
  drawLabel(svg, P.x + 12, P.y - 12, 'P', { size: 13 });

  if (visual.rLabel) drawLabel(svg, O.x - 12, (O.y + T.y) / 2, visual.rLabel, { anchor: 'end', size: 13 });
  if (visual.ptLabel) {
    drawLabel(svg, (T.x + P.x) / 2, T.y - 15, visual.ptLabel === '?' && showSolution ? visual.answerLabel : visual.ptLabel, {
      fill: visual.ptLabel === '?' ? (showSolution ? PALETTE.greenDark : PALETTE.redDark) : PALETTE.ink,
      size: 13.5
    });
  }
  if (visual.opLabel) {
    drawLabel(svg, (O.x + P.x) / 2 + 12, (O.y + P.y) / 2 + 16, visual.opLabel === '?' && showSolution ? visual.answerLabel : visual.opLabel, {
      fill: visual.opLabel === '?' ? (showSolution ? PALETTE.greenDark : PALETTE.redDark) : PALETTE.redDark,
      size: 13.5
    });
  }
  return svg;
}

/* ============================================================================
 * 12. TALESOVA TEOREMA I SLIČNOST TROUGLOVA (MA.2.3)
 * ============================================================================ */

function renderGeoThales(visual, baseAria, showSolution) {
  const mode = visual.mode || 'triangle-parallel';
  const width = 440;
  const height = 240;
  const svg = createGeoSvg(width, height, `${baseAria} — sličnost trouglova i Talesova teorema`);

  if (mode === 'triangle-parallel') {
    const A = { x: 210, y: 34 };
    const B = { x: 84, y: 202 };
    const C = { x: 348, y: 202 };
    const ratio = Math.max(0.35, Math.min(0.68, Number(visual.cutRatio) || 0.52));
    const D = { x: A.x + (B.x - A.x) * ratio, y: A.y + (B.y - A.y) * ratio };
    const E = { x: A.x + (C.x - A.x) * ratio, y: A.y + (C.y - A.y) * ratio };

    svg.appendChild(
      svgEl('polygon', {
        points: `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.5,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );
    svg.appendChild(svgEl('line', { x1: f(D.x), y1: f(D.y), x2: f(E.x), y2: f(E.y), stroke: PALETTE.green, 'stroke-width': 2.6 }));
    drawParallelArrow(svg, D.x, D.y, E.x, E.y, 1, PALETTE.green);
    drawParallelArrow(svg, B.x, B.y, C.x, C.y, 1, PALETTE.green);

    drawLabel(svg, A.x, A.y - 14, 'A', { size: 13 });
    drawLabel(svg, B.x - 14, B.y + 8, 'B', { size: 13 });
    drawLabel(svg, C.x + 14, C.y + 8, 'C', { size: 13 });
    drawLabel(svg, D.x - 14, D.y - 2, 'D', { size: 13, fill: PALETTE.greenDark });
    drawLabel(svg, E.x + 14, E.y - 2, 'E', { size: 13, fill: PALETTE.greenDark });

    const fmtSeg = (val) => (val === 'x' && showSolution && visual.answerLabel ? visual.answerLabel : val);
    const colSeg = (val) => (val === 'x' ? (showSolution ? PALETTE.greenDark : PALETTE.redDark) : PALETTE.ink);

    if (visual.adLabel) drawLabel(svg, (A.x + D.x) / 2 - 14, (A.y + D.y) / 2 - 4, fmtSeg(visual.adLabel), { anchor: 'end', fill: colSeg(visual.adLabel), size: 13.5 });
    if (visual.dbLabel) drawLabel(svg, (D.x + B.x) / 2 - 14, (D.y + B.y) / 2 - 2, fmtSeg(visual.dbLabel), { anchor: 'end', fill: colSeg(visual.dbLabel), size: 13.5 });
    if (visual.aeLabel) drawLabel(svg, (A.x + E.x) / 2 + 14, (A.y + E.y) / 2 - 4, fmtSeg(visual.aeLabel), { anchor: 'start', fill: colSeg(visual.aeLabel), size: 13.5 });
    if (visual.ecLabel) drawLabel(svg, (E.x + C.x) / 2 + 14, (E.y + C.y) / 2 - 2, fmtSeg(visual.ecLabel), { anchor: 'start', fill: colSeg(visual.ecLabel), size: 13.5 });
    if (visual.deLabel) drawLabel(svg, (D.x + E.x) / 2, D.y - 14, fmtSeg(visual.deLabel), { fill: colSeg(visual.deLabel), size: 13.5 });
    if (visual.bcLabel) drawLabel(svg, (B.x + C.x) / 2, B.y + 18, fmtSeg(visual.bcLabel), { fill: colSeg(visual.bcLabel), size: 13.5 });
    return svg;
  }

  // mode === 'two-similar': dva slična trougla ABC ~ A1B1C1
  const t1 = { A: { x: 38, y: 186 }, B: { x: 146, y: 186 }, C: { x: 74, y: 108 } };
  const t2 = { A: { x: 214, y: 186 }, B: { x: 394, y: 186 }, C: { x: 274, y: 56 } };

  for (const [tri, names, fillCol] of [
    [t1, ['A', 'B', 'C'], PALETTE.blueSoft],
    [t2, ['A₁', 'B₁', 'C₁'], PALETTE.greenSoft]
  ]) {
    svg.appendChild(
      svgEl('polygon', {
        points: `${tri.A.x},${tri.A.y} ${tri.B.x},${tri.B.y} ${tri.C.x},${tri.C.y}`,
        fill: fillCol,
        'fill-opacity': 0.5,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );
    const a1 = angleDegBetween(tri.A, tri.C);
    drawAngleSector(svg, tri.A.x, tri.A.y, 18, 0, a1, { fill: PALETTE.redSoft, stroke: PALETTE.red, strokeWidth: 1.8 });
    const b1 = angleDegBetween(tri.B, tri.C);
    drawAngleSector(svg, tri.B.x, tri.B.y, 20, b1, 180, { fill: PALETTE.blueSoft, stroke: PALETTE.blue, strokeWidth: 1.8 });

    drawLabel(svg, tri.A.x - 10, tri.A.y + 14, names[0], { size: 13 });
    drawLabel(svg, tri.B.x + 10, tri.B.y + 14, names[1], { size: 13 });
    drawLabel(svg, tri.C.x, tri.C.y - 14, names[2], { size: 13 });
  }

  const fmtS = (v) => (v === 'x' && showSolution && visual.answerLabel ? visual.answerLabel : v);
  const colS = (v) => (v === 'x' ? (showSolution ? PALETTE.greenDark : PALETTE.redDark) : PALETTE.ink);

  if (visual.ab1) drawLabel(svg, (t1.A.x + t1.B.x) / 2, t1.A.y + 18, fmtS(visual.ab1), { fill: colS(visual.ab1), size: 13 });
  if (visual.ac1) drawLabel(svg, (t1.A.x + t1.C.x) / 2 - 12, (t1.A.y + t1.C.y) / 2 - 4, fmtS(visual.ac1), { anchor: 'end', fill: colS(visual.ac1), size: 13 });
  if (visual.ab2) drawLabel(svg, (t2.A.x + t2.B.x) / 2, t2.A.y + 18, fmtS(visual.ab2), { fill: colS(visual.ab2), size: 13 });
  if (visual.ac2) drawLabel(svg, (t2.A.x + t2.C.x) / 2 - 12, (t2.A.y + t2.C.y) / 2 - 4, fmtS(visual.ac2), { anchor: 'end', fill: colS(visual.ac2), size: 13 });

  return svg;
}

/* ============================================================================
 * 13. STEREOMETRIJSKI PRESECI I PITAGORA U PROSTORU (geo-space-section — MA.3.3)
 * ============================================================================ */

function renderGeoSpaceSection(visual, ariaLabel, showSolution) {
  const svg = createGeoSvg(440, 260, ariaLabel);
  const mode = visual.mode || 'cuboid-diag';

  if (mode === 'cuboid-diag') {
    // Kvadar sa istaknutim dijagonalnim presekom i prostornom dijagonalom D
    const x0 = 105;
    const y0 = 84;
    const w = 175;
    const h = 112;
    const dx = 62;
    const dy = -42;

    const A = { x: x0, y: y0 + h };
    const B = { x: x0 + w, y: y0 + h };
    const C = { x: x0 + w + dx, y: y0 + h + dy };
    const D = { x: x0 + dx, y: y0 + h + dy };
    const A1 = { x: x0, y: y0 };
    const B1 = { x: x0 + w, y: y0 };
    const C1 = { x: x0 + w + dx, y: y0 + dy };
    const D1 = { x: x0 + dx, y: y0 + dy };

    // Istaknut dijagonalni presek ACC1A1
    svg.appendChild(
      svgEl('polygon', {
        points: `${f(A.x)},${f(A.y)} ${f(C.x)},${f(C.y)} ${f(C1.x)},${f(C1.y)} ${f(A1.x)},${f(A1.y)}`,
        fill: PALETTE.blueSoft,
        'fill-opacity': 0.55,
        stroke: PALETTE.blue,
        'stroke-width': 1.5,
        'stroke-dasharray': '5 3'
      })
    );

    // Nevidljive ivice kvadra
    const hidden = [[A, D], [D, C], [D, D1]];
    for (const [p1, p2] of hidden) {
      svg.appendChild(svgEl('line', {
        x1: f(p1.x), y1: f(p1.y), x2: f(p2.x), y2: f(p2.y),
        stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4'
      }));
    }

    // Vidljive ivice kvadra
    const visible = [[A, B], [B, C], [A, A1], [B, B1], [C, C1], [A1, B1], [B1, C1], [C1, D1], [D1, A1]];
    for (const [p1, p2] of visible) {
      svg.appendChild(svgEl('line', {
        x1: f(p1.x), y1: f(p1.y), x2: f(p2.x), y2: f(p2.y),
        stroke: PALETTE.ink, 'stroke-width': 2.1, 'stroke-linecap': 'round'
      }));
    }

    // Dijagonala osnove d (A -> C)
    svg.appendChild(svgEl('line', {
      x1: f(A.x), y1: f(A.y), x2: f(C.x), y2: f(C.y),
      stroke: PALETTE.greenDark, 'stroke-width': 2.1, 'stroke-dasharray': '6 3'
    }));

    // Prostorna dijagonala D (A -> C1)
    svg.appendChild(svgEl('line', {
      x1: f(A.x), y1: f(A.y), x2: f(C1.x), y2: f(C1.y),
      stroke: showSolution ? PALETTE.greenDark : PALETTE.red,
      'stroke-width': 2.8, 'stroke-linecap': 'round'
    }));

    // Pravi ugao kod C između AC i CC1 (srpski luk sa tačkom)
    drawRightAngleArcWithDot(svg, C.x, C.y, 18, angleDegBetween(C, C1), angleDegBetween(C, A), {
      color: PALETTE.blueDark
    });

    if (visual.aLabel) drawLabel(svg, (A.x + B.x) / 2, A.y + 20, visual.aLabel, { size: 13 });
    if (visual.bLabel) drawLabel(svg, (B.x + C.x) / 2 + 24, (B.y + C.y) / 2 + 8, visual.bLabel, { size: 13 });
    if (visual.cLabel) drawLabel(svg, C.x + 26, (C.y + C1.y) / 2, visual.cLabel, { size: 13, fill: PALETTE.blueDark });
    if (visual.dBaseLabel) drawLabel(svg, (A.x + C.x) / 2 + 8, (A.y + C.y) / 2 + 14, visual.dBaseLabel, { size: 12.5, fill: PALETTE.greenDark });
    if (visual.diagLabel) {
      drawBadge(svg, (A.x + C1.x) / 2 - 14, (A.y + C1.y) / 2 - 12, visual.diagLabel, {
        fill: showSolution ? PALETTE.greenSoft : PALETTE.redSoft,
        stroke: showSolution ? PALETTE.greenDark : PALETTE.redDark,
        textFill: showSolution ? PALETTE.greenDark : PALETTE.redDark
      });
    }
    return svg;
  }

  if (mode === 'pyramid-section') {
    // Pravilna četvorostrana piramida sa karakterističnim trouglom (H, a/2, apotema h)
    const V = { x: 220, y: 36 };
    const A = { x: 112, y: 204 };
    const B = { x: 276, y: 204 };
    const C = { x: 332, y: 152 };
    const D = { x: 168, y: 152 };
    const O = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };
    const M = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };

    // Karakteristični trougao VOM
    svg.appendChild(svgEl('polygon', {
      points: `${f(V.x)},${f(V.y)} ${f(O.x)},${f(O.y)} ${f(M.x)},${f(M.y)}`,
      fill: PALETTE.redSoft, 'fill-opacity': 0.72, stroke: 'none'
    }));

    // Nevidljive ivice osnove
    for (const [p1, p2] of [[A, D], [D, C], [V, D]]) {
      svg.appendChild(svgEl('line', {
        x1: f(p1.x), y1: f(p1.y), x2: f(p2.x), y2: f(p2.y),
        stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4'
      }));
    }

    // Vidljive ivice piramide
    for (const [p1, p2] of [[A, B], [B, C], [V, A], [V, B], [V, C]]) {
      svg.appendChild(svgEl('line', {
        x1: f(p1.x), y1: f(p1.y), x2: f(p2.x), y2: f(p2.y),
        stroke: PALETTE.ink, 'stroke-width': 2.1, 'stroke-linecap': 'round'
      }));
    }

    // Visina H (V -> O), polovina ivice a/2 (O -> M), apotema h (V -> M)
    svg.appendChild(svgEl('line', {
      x1: f(V.x), y1: f(V.y), x2: f(O.x), y2: f(O.y),
      stroke: PALETTE.blueDark, 'stroke-width': 2.4, 'stroke-dasharray': '6 3'
    }));
    svg.appendChild(svgEl('line', {
      x1: f(O.x), y1: f(O.y), x2: f(M.x), y2: f(M.y),
      stroke: PALETTE.greenDark, 'stroke-width': 2.2
    }));
    svg.appendChild(svgEl('line', {
      x1: f(V.x), y1: f(V.y), x2: f(M.x), y2: f(M.y),
      stroke: showSolution ? PALETTE.greenDark : PALETTE.red, 'stroke-width': 2.6
    }));

    drawRightAngleArcWithDot(svg, O.x, O.y, 16, angleDegBetween(O, M), angleDegBetween(O, V), {
      color: PALETTE.blueDark
    });

    if (visual.aLabel) drawLabel(svg, (A.x + B.x) / 2, A.y + 20, visual.aLabel, { size: 13 });
    if (visual.HLabel) drawLabel(svg, O.x - 18, (V.y + O.y) / 2 + 4, visual.HLabel, { anchor: 'end', size: 13, fill: PALETTE.blueDark });
    if (visual.halfALabel) drawLabel(svg, (O.x + M.x) / 2, O.y + 16, visual.halfALabel, { size: 12.5, fill: PALETTE.greenDark });
    if (visual.hLabel) {
      drawBadge(svg, (V.x + M.x) / 2 + 30, (V.y + M.y) / 2 - 4, visual.hLabel, {
        fill: showSolution ? PALETTE.greenSoft : PALETTE.redSoft,
        stroke: showSolution ? PALETTE.greenDark : PALETTE.redDark,
        textFill: showSolution ? PALETTE.greenDark : PALETTE.redDark
      });
    }
    return svg;
  }

  if (mode === 'cone-axial') {
    // Kupa sa istaknutim osnim presekom (jednakokraki trougao 2r, H, s)
    const cx = 220;
    const yTop = 36;
    const yBase = 204;
    const rx = 96;
    const ry = 24;

    // Osni presek (trougao)
    svg.appendChild(svgEl('polygon', {
      points: `${f(cx)},${f(yTop)} ${f(cx - rx)},${f(yBase)} ${f(cx + rx)},${f(yBase)}`,
      fill: PALETTE.blueSoft, 'fill-opacity': 0.55, stroke: 'none'
    }));

    // Zadnji luk osnove
    svg.appendChild(svgEl('path', {
      d: `M ${f(cx - rx)} ${f(yBase)} A ${f(rx)} ${f(ry)} 0 0 1 ${f(cx + rx)} ${f(yBase)}`,
      fill: 'none', stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4'
    }));
    // Prednji luk osnove
    svg.appendChild(svgEl('path', {
      d: `M ${f(cx - rx)} ${f(yBase)} A ${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(yBase)}`,
      fill: 'none', stroke: PALETTE.ink, 'stroke-width': 2.1
    }));

    // Izvodnice
    svg.appendChild(svgEl('line', { x1: f(cx), y1: f(yTop), x2: f(cx - rx), y2: f(yBase), stroke: PALETTE.ink, 'stroke-width': 2.1 }));
    svg.appendChild(svgEl('line', { x1: f(cx), y1: f(yTop), x2: f(cx + rx), y2: f(yBase), stroke: showSolution ? PALETTE.greenDark : PALETTE.red, 'stroke-width': 2.5 }));
    // Prečnik osnove i visina H
    svg.appendChild(svgEl('line', { x1: f(cx - rx), y1: f(yBase), x2: f(cx + rx), y2: f(yBase), stroke: PALETTE.greenDark, 'stroke-width': 2 }));
    svg.appendChild(svgEl('line', { x1: f(cx), y1: f(yTop), x2: f(cx), y2: f(yBase), stroke: PALETTE.blueDark, 'stroke-width': 2.2, 'stroke-dasharray': '6 3' }));

    drawRightAngleArcWithDot(svg, cx, yBase, 16, 0, 90, { color: PALETTE.blueDark });

    if (visual.rLabel) drawLabel(svg, cx + rx / 2, yBase + 34, visual.rLabel, { size: 13, fill: PALETTE.greenDark });
    if (visual.HLabel) drawLabel(svg, cx - 14, (yTop + yBase) / 2 + 8, visual.HLabel, { anchor: 'end', size: 13, fill: PALETTE.blueDark });
    if (visual.sLabel) {
      drawBadge(svg, cx + rx / 2 + 34, (yTop + yBase) / 2 - 4, visual.sLabel, {
        fill: showSolution ? PALETTE.greenSoft : PALETTE.redSoft,
        stroke: showSolution ? PALETTE.greenDark : PALETTE.redDark,
        textFill: showSolution ? PALETTE.greenDark : PALETTE.redDark
      });
    }
    return svg;
  }

  // mode === 'cylinder-axial': valjak sa istaknutim pravougaonim osnim presekom (2r × H)
  const cx = 220;
  const yTop = 62;
  const yBot = 198;
  const rx = 86;
  const ry = 22;

  // Osni presek
  svg.appendChild(svgEl('rect', {
    x: f(cx - rx), y: f(yTop), width: f(2 * rx), height: f(yBot - yTop),
    fill: PALETTE.blueSoft, 'fill-opacity': 0.55, stroke: PALETTE.blue, 'stroke-width': 1.6, 'stroke-dasharray': '5 3'
  }));
  // Gornja elipsa
  svg.appendChild(svgEl('ellipse', {
    cx: f(cx), cy: f(yTop), rx: f(rx), ry: f(ry),
    fill: PALETTE.paper, 'fill-opacity': 0.65, stroke: PALETTE.ink, 'stroke-width': 2
  }));
  // Donja elipsa (zadnji + prednji luk)
  svg.appendChild(svgEl('path', {
    d: `M ${f(cx - rx)} ${f(yBot)} A ${f(rx)} ${f(ry)} 0 0 1 ${f(cx + rx)} ${f(yBot)}`,
    fill: 'none', stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4'
  }));
  svg.appendChild(svgEl('path', {
    d: `M ${f(cx - rx)} ${f(yBot)} A ${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(yBot)}`,
    fill: 'none', stroke: PALETTE.ink, 'stroke-width': 2.1
  }));
  // Bočne izvodnice
  svg.appendChild(svgEl('line', { x1: f(cx - rx), y1: f(yTop), x2: f(cx - rx), y2: f(yBot), stroke: PALETTE.ink, 'stroke-width': 2.1 }));
  svg.appendChild(svgEl('line', { x1: f(cx + rx), y1: f(yTop), x2: f(cx + rx), y2: f(yBot), stroke: PALETTE.ink, 'stroke-width': 2.1 }));

  // Dijagonala osnog preseka ako je zadata
  if (visual.diagLabel) {
    svg.appendChild(svgEl('line', {
      x1: f(cx - rx), y1: f(yBot), x2: f(cx + rx), y2: f(yTop),
      stroke: showSolution ? PALETTE.greenDark : PALETTE.red, 'stroke-width': 2.5
    }));
    drawBadge(svg, cx, (yTop + yBot) / 2 - 6, visual.diagLabel, {
      fill: showSolution ? PALETTE.greenSoft : PALETTE.redSoft,
      stroke: showSolution ? PALETTE.greenDark : PALETTE.redDark,
      textFill: showSolution ? PALETTE.greenDark : PALETTE.redDark
    });
  }

  drawRightAngleArcWithDot(svg, cx + rx, yBot, 16, 90, 180, { color: PALETTE.blueDark });

  if (visual.rLabel) drawLabel(svg, cx, yBot + 36, visual.rLabel, { size: 13, fill: PALETTE.greenDark });
  if (visual.HLabel) drawLabel(svg, cx + rx + 26, (yTop + yBot) / 2, visual.HLabel, { anchor: 'start', size: 13, fill: PALETTE.blueDark });
  return svg;
}

/* ============================================================================
 * 14. OZNAČENA MREŽA KOCKE (geo-cube-net-labels — MA.3.3)
 * ============================================================================ */

function renderGeoCubeNetLabels(visual, ariaLabel, showSolution) {
  const svg = createGeoSvg(440, 230, ariaLabel);
  const cells = Array.isArray(visual.cells) ? visual.cells : [];
  if (cells.length === 0) return svg;

  let minC = Infinity;
  let maxC = -Infinity;
  let minR = Infinity;
  let maxR = -Infinity;
  for (const c of cells) {
    if (c.col < minC) minC = c.col;
    if (c.col > maxC) maxC = c.col;
    if (c.row < minR) minR = c.row;
    if (c.row > maxR) maxR = c.row;
  }

  const cols = maxC - minC + 1;
  const rows = maxR - minR + 1;
  const cellSize = Math.min(54, Math.floor(340 / cols), Math.floor(178 / rows));
  const totalW = cols * cellSize;
  const totalH = rows * cellSize;
  const ox = (440 - totalW) / 2;
  const oy = (230 - totalH) / 2;

  for (const cell of cells) {
    const x = ox + (cell.col - minC) * cellSize;
    const y = oy + (cell.row - minR) * cellSize;
    const isTarget = cell.label === visual.targetLabel;
    const isOpposite = showSolution && cell.label === visual.oppositeLabel;

    const fill = isTarget
      ? PALETTE.blueSoft
      : isOpposite
        ? PALETTE.greenSoft
        : PALETTE.paperTint;
    const stroke = isTarget
      ? PALETTE.blueDark
      : isOpposite
        ? PALETTE.greenDark
        : PALETTE.ink;

    svg.appendChild(svgEl('rect', {
      x: f(x),
      y: f(y),
      width: f(cellSize),
      height: f(cellSize),
      fill,
      stroke,
      'stroke-width': isTarget || isOpposite ? 2.6 : 1.9
    }));

    drawLabel(svg, x + cellSize / 2, y + cellSize / 2 + 6, String(cell.label), {
      size: 18,
      weight: 800,
      fill: isTarget ? PALETTE.blueDark : isOpposite ? PALETTE.greenDark : PALETTE.ink
    });
  }

  return svg;
}

/* ============================================================================
 * GLAVNI EXPORT
 * ============================================================================ */

export function buildGeometryVisualSvg(visual, script = 'latn', showSolution = false) {
  if (!visual || typeof visual.type !== 'string') return null;

  const baseAria = t(
    UI_STRINGS.practice?.geometryVisualAria || 'Geometrijska skica za zadatak',
    script
  );

  switch (visual.type) {
    case 'geo-angle':
      return renderGeoAngle(visual, baseAria, showSolution);
    case 'geo-polygon':
      return renderGeoPolygon(visual, baseAria, showSolution);
    case 'geo-symmetry-shape':
      return renderGeoSymmetryShape(visual, baseAria, showSolution);
    case 'geo-grid':
      return renderGeoGrid(visual, baseAria, showSolution);
    case 'geo-circle':
      return renderGeoCircle(visual, baseAria, showSolution);
    case 'geo-solid':
      return renderGeoSolid(visual, baseAria);
    case 'geo-net':
      return renderGeoNet(visual, baseAria);
    case 'geo-revolve':
      return renderGeoRevolve(visual, baseAria, showSolution);
    case 'geo-congruence':
      return renderGeoCongruence(visual, baseAria);
    case 'geo-pythagoras':
      return renderGeoPythagoras(visual, baseAria, showSolution);
    case 'geo-circle-angle':
      return renderGeoCircleAngle(visual, baseAria, showSolution);
    case 'geo-thales':
      return renderGeoThales(visual, baseAria, showSolution);
    case 'geo-space-section':
      return renderGeoSpaceSection(visual, baseAria, showSolution);
    case 'geo-cube-net-labels':
      return renderGeoCubeNetLabels(visual, baseAria, showSolution);
    default:
      return null;
  }
}
