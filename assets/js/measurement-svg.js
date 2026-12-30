/**
 * Vizuelni SVG modul za oblast Merenje — Osnovni nivo (MA.1.4).
 *
 * Podržava sva 4 tipa prikaza za merenje:
 * - meas-protractor (školski poluokrugli uglomer sa jednom skalom 0° -> 180°)
 * - meas-figure (kvadrat, pravougaonik, pravougli trougao, opšti trougao sa visinom)
 * - meas-map (stilizovana geografska karta sa razmerom i strelicom severa)
 * - meas-floorplan (arhitektonski nacrt sobe/učionice sa kotnom linijom i razmerom)
 *
 * Poštuje srpske školske standarde:
 * - pravi ugao isključivo kao kružni luk sa tačkom u sredini (nikada kvadratić),
 * - trigonometrijska tačnost ugla na uglomeru,
 * - topla taktilna paleta radne sveske sa visokim kontrastom (WCAG AA),
 * - isključivo bezbedne DOM operacije (createElementNS / textContent), 0 innerHTML.
 */

import { UI_STRINGS } from '../../data/ui-strings.js';
import { t } from './transliterate.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PALETTE = {
  paper: '#FFFDF8',
  paperBorder: '#DDD4C3',
  paperTint: '#F4EDE0',
  paperShade: '#EAE0CD',
  mapPaper: '#FBF5E6',
  mapGrid: '#E6DCC8',
  mapContour: '#E3D5BA',
  mapRiver: '#D6E6E2',
  ink: '#182026',
  inkMuted: '#4A5560',
  inkSoft: '#636F7A',
  ochre: '#D98218',
  ochreText: '#8A4E08',
  ochreSoft: '#FDF1DC',
  green: '#1A7557',
  greenDark: '#135942',
  greenSoft: '#E3F5EE',
  red: '#C8432E',
  redDark: '#9E3120',
  redSoft: '#FCEAE6',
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
 * Polarni koordinatni sistem (0° desno, 90° gore, CCW) u SVG koordinate.
 */
function pointAt(cx, cy, r, deg) {
  const rad = deg * DEG;
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad)
  };
}

function createMeasSvg(width, height, ariaLabel) {
  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-meas-svg',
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

function drawLabel(svg, x, y, text, opts = {}) {
  const {
    fill = PALETTE.ink,
    size = 13.5,
    weight = 700,
    anchor = 'middle',
    baseline = 'central',
    font = FONT_MONO,
    halo = true,
    haloColor = PALETTE.paper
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
  if (halo) {
    attrs['paint-order'] = 'stroke';
    attrs.stroke = haloColor;
    attrs['stroke-width'] = 4;
    attrs['stroke-linejoin'] = 'round';
  }
  svg.appendChild(svgEl('text', attrs, text));
}

function drawBadge(svg, x, y, text, opts = {}) {
  const {
    fill = PALETTE.paper,
    stroke = PALETTE.ink,
    textColor = PALETTE.ink,
    size = 12.5,
    padX = 8,
    height = 24,
    font = FONT_MONO,
    align = 'center',
    strokeWidth = 1.6,
    rx = 6
  } = opts;

  const charW = font === FONT_SANS ? size * 0.58 : size * 0.63;
  const w = Math.max(26, Math.ceil(String(text).length * charW + padX * 2));
  let rectX = x - w / 2;
  let textX = x;

  if (align === 'left') {
    rectX = x;
    textX = x + w / 2;
  } else if (align === 'right') {
    rectX = x - w;
    textX = x - w / 2;
  }

  // Zaštita od odsecanja ivice SVG okvira za duže natpise
  const vb = svg.getAttribute?.('viewBox');
  const vbW = vb ? Number(String(vb).trim().split(/\s+/)[2]) : NaN;
  if (Number.isFinite(vbW) && vbW > 0) {
    const minX = 8;
    const maxX = Math.max(minX, vbW - w - 8);
    if (rectX < minX) {
      rectX = minX;
      textX = rectX + w / 2;
    } else if (rectX > maxX) {
      rectX = maxX;
      textX = rectX + w / 2;
    }
  }

  svg.appendChild(
    svgEl('rect', {
      x: f(rectX),
      y: f(y - height / 2),
      width: f(w),
      height: f(height),
      rx,
      fill,
      stroke,
      'stroke-width': strokeWidth
    })
  );

  svg.appendChild(
    svgEl(
      'text',
      {
        x: f(textX),
        y: f(y + 0.5),
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        fill: textColor,
        'font-family': font,
        'font-size': size,
        'font-weight': 700
      },
      text
    )
  );

  return { x: rectX, width: w, height };
}

function drawAngleSector(svg, cx, cy, r, startDeg, endDeg, opts = {}) {
  const {
    fill = PALETTE.ochreSoft,
    fillOpacity = 0.85,
    stroke = PALETTE.ochre,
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
    strokeWidth = 2.1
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
      r: 2.6,
      fill: dotColor
    })
  );
}

function drawArrowHead(svg, x1, y1, x2, y2, size = 8.5, color = PALETTE.ink, strokeWidth = 2.2) {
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
 * Crtice jednakosti na sredini stranice (x1, y1) -> (x2, y2).
 */
function drawEqualTicks(svg, x1, y1, x2, y2, count = 1, color = PALETTE.ochreText) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const tickHalf = 5.5;
  const spacing = 5.5;

  for (let i = 0; i < count; i += 1) {
    const offset = (i - (count - 1) / 2) * spacing;
    const cx = mx + ux * offset;
    const cy = my + uy * offset;
    svg.appendChild(
      svgEl('line', {
        x1: f(cx - nx * tickHalf),
        y1: f(cy - ny * tickHalf),
        x2: f(cx + nx * tickHalf),
        y2: f(cy + ny * tickHalf),
        stroke: color,
        'stroke-width': 2,
        'stroke-linecap': 'round'
      })
    );
  }
}

/* ============================================================================
 * 1. ŠKOLSKI UGLOMER (meas-protractor)
 * ============================================================================ */

function buildProtractorSvg(visual, script, showSolution) {
  const angleDeg = Math.max(5, Math.min(175, Number(visual.angleDeg) || 45));
  const width = 380;
  const height = 225;
  const cx = 190;
  const cy = 186;
  const outerR = 148;
  const innerR = 88;
  const baseBottomY = cy + 16;

  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  const ariaLabel = showSolution
    ? `${baseAria}: ${t('uglomer sa uglom', script)} ${angleDeg}°.`
    : `${baseAria}: ${t('školski uglomer sa nacrtanim uglom AOB za očitavanje mere.', script)}`;

  const svg = createMeasSvg(width, height, ariaLabel);

  // Telo poluokruglog školskog uglomera (polukrug + donja letvica)
  const bodyPath = [
    `M ${f(cx - outerR)} ${f(cy)}`,
    `A ${f(outerR)} ${f(outerR)} 0 0 1 ${f(cx + outerR)} ${f(cy)}`,
    `L ${f(cx + outerR)} ${f(baseBottomY)}`,
    `L ${f(cx - outerR)} ${f(baseBottomY)}`,
    'Z'
  ].join(' ');

  svg.appendChild(
    svgEl('path', {
      d: bodyPath,
      fill: '#F9F3E6',
      stroke: PALETTE.ink,
      'stroke-width': 1.7,
      'stroke-linejoin': 'round'
    })
  );

  // Unutrašnji otvor uglomera za autentičan osećaj pravog školskog pribora
  const cutoutPath = [
    `M ${f(cx - innerR)} ${f(cy - 1)}`,
    `A ${f(innerR)} ${f(innerR)} 0 0 1 ${f(cx + innerR)} ${f(cy - 1)}`,
    'Z'
  ].join(' ');

  svg.appendChild(
    svgEl('path', {
      d: cutoutPath,
      fill: PALETTE.paper,
      stroke: PALETTE.gridFrame,
      'stroke-width': 1.2
    })
  );

  // Bazna linija 0° — 180° i kratka pomoćna linija 90°
  svg.appendChild(
    svgEl('line', {
      x1: f(cx - outerR),
      y1: f(cy),
      x2: f(cx + outerR),
      y2: f(cy),
      stroke: PALETTE.inkMuted,
      'stroke-width': 1.1
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: f(cx),
      y1: f(cy - innerR),
      x2: f(cx),
      y2: f(cy + 8),
      stroke: PALETTE.gridFrame,
      'stroke-width': 1,
      'stroke-dasharray': '3 3'
    })
  );

  // Topli oker isečak između krakova (0° -> angleDeg, CCW)
  drawAngleSector(svg, cx, cy, innerR - 4, 0, angleDeg, {
    fill: PALETTE.ochre,
    fillOpacity: 0.2,
    stroke: PALETTE.ochre,
    strokeWidth: 2.2
  });

  // Jedna jasna skala 0° -> 180° (desno 0°, levo 180°)
  const ticksGroup = svgEl('g', { 'aria-hidden': 'true' });
  const labelR = 119;

  for (let deg = 0; deg <= 180; deg += 1) {
    const isMajor = deg % 10 === 0;
    const isMedium = !isMajor && deg % 5 === 0;
    const tickLen = isMajor ? 14 : isMedium ? 9.5 : 5;
    const pOuter = pointAt(cx, cy, outerR, deg);
    const pInner = pointAt(cx, cy, outerR - tickLen, deg);

    ticksGroup.appendChild(
      svgEl('line', {
        x1: f(pOuter.x),
        y1: f(pOuter.y),
        x2: f(pInner.x),
        y2: f(pInner.y),
        stroke: isMajor ? PALETTE.ink : isMedium ? PALETTE.inkMuted : '#8E8473',
        'stroke-width': isMajor ? 1.55 : isMedium ? 1.15 : 0.72,
        'stroke-linecap': 'round'
      })
    );

    if (isMajor) {
      let lp = pointAt(cx, cy, labelR, deg);
      // Blago podigni 0 i 180 iznad bazne linije da nikada ne dodiruju liniju 0°–180°
      if (deg === 0 || deg === 180) {
        lp = { x: lp.x, y: cy - 8 };
      }
      const isCardinal = deg === 0 || deg === 90 || deg === 180;
      const isThreeDigit = deg >= 100;
      ticksGroup.appendChild(
        svgEl(
          'text',
          {
            x: f(lp.x),
            y: f(lp.y),
            'text-anchor': 'middle',
            'dominant-baseline': 'central',
            fill: isCardinal ? PALETTE.ink : PALETTE.inkMuted,
            'font-family': FONT_MONO,
            'font-size': isCardinal ? 10.5 : isThreeDigit ? 9 : 9.6,
            'font-weight': isCardinal ? 800 : 700
          },
          String(deg)
        )
      );
    }
  }
  svg.appendChild(ticksGroup);

  // Početni krak OA strogo na 0° (desna horizontala)
  const rayLen = outerR + 18;
  const endA = pointAt(cx, cy, rayLen, 0);
  svg.appendChild(
    svgEl('line', {
      x1: f(cx),
      y1: f(cy),
      x2: f(endA.x),
      y2: f(endA.y),
      stroke: PALETTE.red,
      'stroke-width': 2.8,
      'stroke-linecap': 'round'
    })
  );
  drawArrowHead(svg, cx, cy, endA.x, endA.y, 8.5, PALETTE.red, 2.4);
  drawLabel(svg, Math.min(width - 14, endA.x + 8), cy - 13, 'A', {
    fill: PALETTE.redDark,
    size: 13.5,
    weight: 800
  });

  // Drugi krak OB pod tačnim trigonometrijskim uglom angleDeg
  const endB = pointAt(cx, cy, rayLen, angleDeg);
  const scaleHit = pointAt(cx, cy, outerR, angleDeg);
  svg.appendChild(
    svgEl('line', {
      x1: f(cx),
      y1: f(cy),
      x2: f(endB.x),
      y2: f(endB.y),
      stroke: PALETTE.red,
      'stroke-width': 2.8,
      'stroke-linecap': 'round'
    })
  );
  drawArrowHead(svg, cx, cy, endB.x, endB.y, 8.5, PALETTE.red, 2.4);

  // Precizna tačka preseka kraka sa spoljnom skalom uglomera
  svg.appendChild(
    svgEl('circle', {
      cx: f(scaleHit.x),
      cy: f(scaleHit.y),
      r: 3.4,
      fill: PALETTE.red,
      stroke: PALETTE.paper,
      'stroke-width': 1.4
    })
  );

  // Oznaka B blizu kraja kraka OB (bez izlaska iz okvira)
  const labelB = pointAt(cx, cy, outerR + 27, angleDeg);
  const clampedBx = Math.max(18, Math.min(width - 18, labelB.x));
  const clampedBy = Math.max(18, Math.min(cy - 14, labelB.y));
  drawLabel(svg, clampedBx, clampedBy, 'B', {
    fill: PALETTE.redDark,
    size: 13.5,
    weight: 800
  });

  // Nišan i teme O u centru (cx, cy)
  svg.appendChild(
    svgEl('circle', {
      cx: f(cx),
      cy: f(cy),
      r: 7.5,
      fill: 'none',
      stroke: PALETTE.ink,
      'stroke-width': 1.2
    })
  );
  svg.appendChild(
    svgEl('circle', {
      cx: f(cx),
      cy: f(cy),
      r: 3.8,
      fill: PALETTE.ink,
      stroke: PALETTE.paper,
      'stroke-width': 1.3
    })
  );
  drawLabel(svg, cx, cy + 26, 'O', {
    fill: PALETTE.ink,
    size: 13,
    weight: 800
  });

  // Smaragdno zeleni pečat sa tačnom merom pri prikazu rešenja
  if (showSolution) {
    const badgeX = angleDeg < 90 ? 18 : width - 18;
    const badgeAlign = angleDeg < 90 ? 'left' : 'right';
    drawBadge(svg, badgeX, 26, `α = ${angleDeg}°`, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green,
      textColor: PALETTE.greenDark,
      size: 13.5,
      padX: 10,
      height: 26,
      align: badgeAlign,
      strokeWidth: 2
    });
  }

  return svg;
}

/* ============================================================================
 * 2. FIGURE ZA OBIM I POVRŠINU (meas-figure)
 * ============================================================================ */

function buildFigureSvg(visual, script) {
  const width = 360;
  const height = 230;
  const shape = visual.shape || 'square';
  const unit = visual.unit || 'cm';
  const target = visual.target || 'area';
  const isArea = target === 'area';

  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  let shapeDesc = '';
  if (shape === 'square') {
    shapeDesc = `${t('kvadrat stranice', script)} a = ${visual.a} ${unit}`;
  } else if (shape === 'rectangle') {
    shapeDesc = `${t('pravougaonik stranica', script)} a = ${visual.a} ${unit} ${t('i', script)} b = ${visual.b} ${unit}`;
  } else if (shape === 'right-triangle') {
    shapeDesc = `${t('pravougli trougao kateta', script)} a = ${visual.a} ${unit} ${t('i', script)} b = ${visual.b} ${unit}`;
  } else {
    shapeDesc = `${t('trougao osnovice', script)} a = ${visual.a} ${unit} ${t('i visine', script)} h = ${visual.h} ${unit}`;
  }

  const svg = createMeasSvg(width, height, `${baseAria}: ${shapeDesc}.`);

  const shapeFill = isArea ? PALETTE.ochreSoft : PALETTE.paper;
  const drawPerimeterHalo = (tag, attrs) => {
    if (!isArea) {
      svg.appendChild(
        svgEl(tag, {
          ...attrs,
          fill: 'none',
          stroke: PALETTE.ochre,
          'stroke-width': 6.5,
          'stroke-opacity': 0.42,
          'stroke-linejoin': 'round'
        })
      );
    }
  };

  if (shape === 'square') {
    const side = 128;
    const x = (width - side) / 2;
    const y = 36;

    drawPerimeterHalo('rect', { x: f(x), y: f(y), width: f(side), height: f(side) });

    svg.appendChild(
      svgEl('rect', {
        x: f(x),
        y: f(y),
        width: f(side),
        height: f(side),
        fill: shapeFill,
        stroke: PALETTE.ink,
        'stroke-width': isArea ? 2.4 : 2.7,
        'stroke-linejoin': 'round'
      })
    );

    // Srpski znak pravog ugla (kružni luk + tačka) u donjem levom temenu
    drawRightAngleArcWithDot(svg, x, y + side, 20, 0, 90, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green
    });

    // Crtice jednakosti na sve 4 stranice
    drawEqualTicks(svg, x, y, x + side, y, 1);
    drawEqualTicks(svg, x + side, y, x + side, y + side, 1);
    drawEqualTicks(svg, x, y + side, x + side, y + side, 1);
    drawEqualTicks(svg, x, y, x, y + side, 1);

    drawLabel(svg, width / 2, y + side + 26, `a = ${visual.a} ${unit}`, {
      fill: PALETTE.ink,
      size: 14.5,
      weight: 700
    });

    return svg;
  }

  if (shape === 'rectangle') {
    const aVal = Number(visual.a) || 10;
    const bVal = Number(visual.b) || 6;
    const rawRatio = Math.max(aVal, bVal) / Math.max(1, Math.min(aVal, bVal));
    const ratio = Math.max(1.35, Math.min(2.35, rawRatio));

    let rectW = 198;
    let rectH = Math.round(rectW / ratio);
    if (rectH < 86) {
      rectH = 86;
      rectW = Math.min(212, Math.round(rectH * ratio));
    } else if (rectH > 134) {
      rectH = 134;
    }

    const x = Math.round((width - rectW) / 2) - 24;
    const y = Math.round((height - 34 - rectH) / 2) + 8;

    drawPerimeterHalo('rect', { x: f(x), y: f(y), width: f(rectW), height: f(rectH) });

    svg.appendChild(
      svgEl('rect', {
        x: f(x),
        y: f(y),
        width: f(rectW),
        height: f(rectH),
        fill: shapeFill,
        stroke: PALETTE.ink,
        'stroke-width': isArea ? 2.4 : 2.7,
        'stroke-linejoin': 'round'
      })
    );

    // Srpski znak pravog ugla u donjem levom temenu
    drawRightAngleArcWithDot(svg, x, y + rectH, 20, 0, 90, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green
    });

    // Diskretne crtice jednakosti za naspramne stranice (1 gore/dole, 2 levo/desno)
    drawEqualTicks(svg, x, y, x + rectW, y, 1);
    drawEqualTicks(svg, x, y + rectH, x + rectW, y + rectH, 1);
    drawEqualTicks(svg, x, y, x, y + rectH, 2);
    drawEqualTicks(svg, x + rectW, y, x + rectW, y + rectH, 2);

    drawLabel(svg, x + rectW / 2, y + rectH + 26, `a = ${visual.a} ${unit}`, {
      fill: PALETTE.ink,
      size: 14.5,
      weight: 700
    });

    drawLabel(svg, x + rectW + 14, y + rectH / 2, `b = ${visual.b} ${unit}`, {
      fill: PALETTE.ink,
      size: 14.5,
      weight: 700,
      anchor: 'start'
    });

    return svg;
  }

  if (shape === 'right-triangle') {
    const aVal = Number(visual.a) || 8;
    const bVal = Number(visual.b) || 6;
    const scale = Math.min(184 / aVal, 130 / bVal);
    const triW = Math.max(96, Math.min(194, Math.round(aVal * scale)));
    const triH = Math.max(82, Math.min(134, Math.round(bVal * scale)));

    const x0 = Math.round((width - triW) / 2) + 28;
    const y0 = Math.round((height + triH) / 2) - 8;

    const pts = `${f(x0)},${f(y0)} ${f(x0 + triW)},${f(y0)} ${f(x0)},${f(y0 - triH)}`;
    drawPerimeterHalo('polygon', { points: pts });

    svg.appendChild(
      svgEl('polygon', {
        points: pts,
        fill: shapeFill,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );

    // Srpski znak pravog ugla (luk + tačka) u donjem levom temenu
    drawRightAngleArcWithDot(svg, x0, y0, 21, 0, 90, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green
    });

    drawLabel(svg, x0 + triW / 2, y0 + 25, `a = ${visual.a} ${unit}`, {
      fill: PALETTE.ink,
      size: 14.5,
      weight: 700
    });

    drawLabel(svg, x0 - 14, y0 - triH / 2, `b = ${visual.b} ${unit}`, {
      fill: PALETTE.ink,
      size: 14.5,
      weight: 700,
      anchor: 'end'
    });

    return svg;
  }

  // shape === 'triangle-height': oštrougli trougao sa osnovicom a i isprekidanom visinom h
  const aVal = Number(visual.a) || 12;
  const hVal = Number(visual.h) || 6;
  const baseW = 228;
  const triH = Math.max(92, Math.min(132, Math.round(baseW * (hVal / aVal) * 1.15)));

  const xLeft = (width - baseW) / 2;
  const xRight = xLeft + baseW;
  const yBase = 176;
  const xTop = xLeft + Math.round(baseW * 0.37);
  const yTop = yBase - triH;

  const pts = `${f(xLeft)},${f(yBase)} ${f(xRight)},${f(yBase)} ${f(xTop)},${f(yTop)}`;
  svg.appendChild(
    svgEl('polygon', {
      points: pts,
      fill: shapeFill,
      stroke: PALETTE.ink,
      'stroke-width': 2.4,
      'stroke-linejoin': 'round'
    })
  );

  // Srpski znak pravog ugla (luk + tačka) u podnožju visine
  drawRightAngleArcWithDot(svg, xTop, yBase, 17, 0, 90, {
    fill: PALETTE.greenSoft,
    stroke: PALETTE.green
  });

  // Isprekidana visina h strogo unutar osnovice
  svg.appendChild(
    svgEl('line', {
      x1: f(xTop),
      y1: f(yTop),
      x2: f(xTop),
      y2: f(yBase),
      stroke: PALETTE.red,
      'stroke-width': 2.2,
      'stroke-dasharray': '5 4',
      'stroke-linecap': 'round'
    })
  );

  // Podnožje visine — mala tačka
  svg.appendChild(
    svgEl('circle', {
      cx: f(xTop),
      cy: f(yBase),
      r: 3,
      fill: PALETTE.red
    })
  );

  drawLabel(svg, xTop + 10, yTop + triH * 0.48, `h = ${visual.h} ${unit}`, {
    fill: PALETTE.redDark,
    size: 14,
    weight: 700,
    anchor: 'start',
    haloColor: shapeFill
  });

  drawLabel(svg, width / 2, yBase + 26, `a = ${visual.a} ${unit}`, {
    fill: PALETTE.ink,
    size: 14.5,
    weight: 700
  });

  return svg;
}

/* ============================================================================
 * 3. GEOGRAFSKA KARTA SA RAZMEROM (meas-map)
 * ============================================================================ */

function buildMapSvg(visual, script, showSolution) {
  const width = 380;
  const height = 230;
  const mapLabel = visual.mapLabel || '? cm';
  const scaleText = visual.scaleText || '1 : 100 000';
  const realLabel = visual.realLabel || null;
  const answerText = visual.answerText || null;

  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  const ariaLabel = `${baseAria}: ${t('geografska karta u razmeri', script)} ${scaleText}, ${t('tačke A i B', script)}.`;
  const svg = createMeasSvg(width, height, ariaLabel);

  // Okvir geografske karte
  const mx = 14;
  const my = 14;
  const mw = width - 28;
  const mh = 158;

  svg.appendChild(
    svgEl('rect', {
      x: f(mx),
      y: f(my),
      width: f(mw),
      height: f(mh),
      rx: 8,
      fill: PALETTE.mapPaper,
      stroke: PALETTE.gridFrame,
      'stroke-width': 1.5
    })
  );

  // Suptilna kartografska mreža
  const gridGroup = svgEl('g', { 'aria-hidden': 'true' });
  for (let gx = mx + 44; gx < mx + mw - 12; gx += 44) {
    gridGroup.appendChild(
      svgEl('line', {
        x1: f(gx),
        y1: f(my + 1),
        x2: f(gx),
        y2: f(my + mh - 1),
        stroke: PALETTE.mapGrid,
        'stroke-width': 0.9
      })
    );
  }
  for (let gy = my + 38; gy < my + mh - 12; gy += 38) {
    gridGroup.appendChild(
      svgEl('line', {
        x1: f(mx + 1),
        y1: f(gy),
        x2: f(mx + mw - 1),
        y2: f(gy),
        stroke: PALETTE.mapGrid,
        'stroke-width': 0.9
      })
    );
  }
  svg.appendChild(gridGroup);

  // Blage topografske izohipse i rečica u pozadini
  const terrainGroup = svgEl('g', { 'aria-hidden': 'true', fill: 'none' });
  terrainGroup.appendChild(
    svgEl('path', {
      d: `M ${mx + 8} ${my + 108} C ${mx + 78} ${my + 84}, ${mx + 132} ${my + 148}, ${mx + 216} ${my + 116} C ${mx + 266} ${my + 96}, ${mx + 304} ${my + 136}, ${mx + mw - 6} ${my + 124}`,
      stroke: PALETTE.mapRiver,
      'stroke-width': 5.5,
      'stroke-linecap': 'round'
    })
  );
  terrainGroup.appendChild(
    svgEl('path', {
      d: `M ${mx + 18} ${my + 52} Q ${mx + 84} ${my + 26}, ${mx + 148} ${my + 60} T ${mx + 268} ${my + 42}`,
      stroke: PALETTE.mapContour,
      'stroke-width': 1.4,
      'stroke-dasharray': '6 4'
    })
  );
  terrainGroup.appendChild(
    svgEl('path', {
      d: `M ${mx + 168} ${my + 146} Q ${mx + 236} ${my + 122}, ${mx + 324} ${my + 148}`,
      stroke: PALETTE.mapContour,
      'stroke-width': 1.3
    })
  );
  svg.appendChild(terrainGroup);

  // Strelica severa u gornjem desnom uglu karte (S / С)
  const nx = mx + mw - 26;
  const nyTop = my + 24;
  const nyBot = my + 56;
  svg.appendChild(
    svgEl('circle', {
      cx: f(nx),
      cy: f((nyTop + nyBot) / 2 + 2),
      r: 16,
      fill: PALETTE.paper,
      'fill-opacity': 0.86,
      stroke: PALETTE.gridFrame,
      'stroke-width': 1.1
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: f(nx),
      y1: f(nyBot - 4),
      x2: f(nx),
      y2: f(nyTop + 8),
      stroke: PALETTE.ink,
      'stroke-width': 1.8,
      'stroke-linecap': 'round'
    })
  );
  svg.appendChild(
    svgEl('polygon', {
      points: `${f(nx)},${f(nyTop + 4)} ${f(nx - 4.5)},${f(nyTop + 13)} ${f(nx + 4.5)},${f(nyTop + 13)}`,
      fill: PALETTE.ink
    })
  );
  drawLabel(svg, nx, nyTop - 3, t('S', script), {
    fill: PALETTE.ink,
    size: 11.5,
    weight: 800,
    font: FONT_SANS,
    haloColor: PALETTE.mapPaper
  });

  // Tačke A i B i duž između njih
  const ax = 76;
  const ay = 132;
  const bx = 286;
  const by = 76;

  // Blaga senka / vodilja rute
  svg.appendChild(
    svgEl('line', {
      x1: f(ax),
      y1: f(ay),
      x2: f(bx),
      y2: f(by),
      stroke: PALETTE.red,
      'stroke-width': 2.8,
      'stroke-dasharray': mapLabel.includes('?') ? '7 5' : null,
      'stroke-linecap': 'round'
    })
  );

  // Istaknuti kružići tačaka A i B
  const drawCityPoint = (px, py, label, lx, ly) => {
    svg.appendChild(
      svgEl('circle', {
        cx: f(px),
        cy: f(py),
        r: 9,
        fill: PALETTE.ochre,
        'fill-opacity': 0.24
      })
    );
    svg.appendChild(
      svgEl('circle', {
        cx: f(px),
        cy: f(py),
        r: 5.5,
        fill: PALETTE.red,
        stroke: PALETTE.ink,
        'stroke-width': 1.8
      })
    );
    svg.appendChild(
      svgEl('circle', {
        cx: f(px),
        cy: f(py),
        r: 2,
        fill: PALETTE.paper
      })
    );
    drawBadge(svg, lx, ly, label, {
      fill: PALETTE.paper,
      stroke: PALETTE.ink,
      textColor: PALETTE.ink,
      size: 12.5,
      padX: 6,
      height: 22,
      rx: 5
    });
  };

  drawCityPoint(ax, ay, 'A', ax - 24, ay + 16);
  drawCityPoint(bx, by, 'B', bx + 22, by - 14);

  // Papir-etiketa dužine na karti na sredini duži AB
  const midX = (ax + bx) / 2;
  const midY = (ay + by) / 2;
  const isUnknownMap = mapLabel.includes('?');
  drawBadge(svg, midX, midY - 18, mapLabel, {
    fill: isUnknownMap ? PALETTE.ochreSoft : PALETTE.paper,
    stroke: isUnknownMap ? PALETTE.ochre : PALETTE.ink,
    textColor: isUnknownMap ? PALETTE.ochreText : PALETTE.ink,
    size: 13,
    padX: 10,
    height: 24,
    strokeWidth: 1.8
  });

  // Smaragdno zeleni pečat sa tačnim odgovorom (gornji levi ugao karte — uvek čist)
  if (showSolution && answerText) {
    drawBadge(svg, mx + 10, my + 22, `✓ ${answerText}`, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green,
      textColor: PALETTE.greenDark,
      size: 13,
      padX: 10,
      height: 25,
      align: 'left',
      strokeWidth: 2
    });
  }

  // Donja traka: okvir razmere (levo) + eventualno stvarno rastojanje (desno)
  const footerY = 198;
  const scaleBadgeLabel = `${t('Razmera', script)} ${scaleText}`;
  drawBadge(svg, mx, footerY, scaleBadgeLabel, {
    fill: PALETTE.paperTint,
    stroke: PALETTE.ink,
    textColor: PALETTE.ink,
    size: 12,
    padX: 10,
    height: 28,
    align: 'left',
    strokeWidth: 1.6,
    rx: 6
  });

  if (realLabel) {
    const realBadgeLabel = `${t('Stvarno:', script)} ${realLabel}`;
    drawBadge(svg, width - mx, footerY, realBadgeLabel, {
      fill: PALETTE.ochreSoft,
      stroke: PALETTE.ochre,
      textColor: PALETTE.ochreText,
      size: 12,
      padX: 10,
      height: 28,
      align: 'right',
      strokeWidth: 1.7,
      rx: 6
    });
  }

  return svg;
}

/* ============================================================================
 * 4. ARHITEKTONSKI NACRT SOBE / UČIONICE (meas-floorplan)
 * ============================================================================ */

function buildFloorplanSvg(visual, script, showSolution) {
  const width = 380;
  const height = 235;
  const roomTitle = t(visual.roomTitle || 'Plan sobe', script);
  const wallLabel = visual.wallLabel || '8 cm';
  const scaleText = visual.scaleText || '1 : 100';
  const answerText = visual.answerText || null;

  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  const ariaLabel = `${baseAria}: ${roomTitle}, ${t('razmera', script)} ${scaleText}, ${t('dužina zida na planu', script)} ${wallLabel}.`;
  const svg = createMeasSvg(width, height, ariaLabel);

  // Gornja traka: naslov prostorije (levo) + razmera (desno)
  drawLabel(svg, 18, 25, roomTitle, {
    fill: PALETTE.ink,
    size: 14,
    weight: 800,
    anchor: 'start',
    font: FONT_SANS,
    halo: false
  });

  drawBadge(svg, width - 16, 25, `${t('Razmera', script)} ${scaleText}`, {
    fill: PALETTE.ochreSoft,
    stroke: PALETTE.ochre,
    textColor: PALETTE.ochreText,
    size: 11.8,
    padX: 9,
    height: 24,
    align: 'right',
    strokeWidth: 1.6
  });

  // Dimenzije nacrta prostorije sa dvostrukim zidovima
  const rx = 58;
  const ry = 52;
  const rw = 264;
  const rh = 114;
  const wallT = 8;

  // Spoljni okvir zidova
  svg.appendChild(
    svgEl('rect', {
      x: f(rx),
      y: f(ry),
      width: f(rw),
      height: f(rh),
      fill: PALETTE.paperBorder,
      stroke: PALETTE.ink,
      'stroke-width': 2
    })
  );

  // Unutrašnjost prostorije
  const ix = rx + wallT;
  const iy = ry + wallT;
  const iw = rw - wallT * 2;
  const ih = rh - wallT * 2;

  svg.appendChild(
    svgEl('rect', {
      x: f(ix),
      y: f(iy),
      width: f(iw),
      height: f(ih),
      fill: PALETTE.paper,
      stroke: PALETTE.ink,
      'stroke-width': 1.6
    })
  );

  // Suptilna arhitektonska kvadratna mreža poda
  const floorGrid = svgEl('g', { 'aria-hidden': 'true' });
  for (let gx = ix + 24; gx < ix + iw; gx += 24) {
    floorGrid.appendChild(
      svgEl('line', {
        x1: f(gx),
        y1: f(iy + 1),
        x2: f(gx),
        y2: f(iy + ih - 1),
        stroke: '#F0E8D8',
        'stroke-width': 0.9
      })
    );
  }
  for (let gy = iy + 24; gy < iy + ih; gy += 24) {
    floorGrid.appendChild(
      svgEl('line', {
        x1: f(ix + 1),
        y1: f(gy),
        x2: f(ix + iw - 1),
        y2: f(gy),
        stroke: '#F0E8D8',
        'stroke-width': 0.9
      })
    );
  }
  svg.appendChild(floorGrid);

  // Stilizovani prozor na gornjem zidu
  const winX = rx + 62;
  const winW = 78;
  svg.appendChild(
    svgEl('rect', {
      x: f(winX),
      y: f(ry),
      width: f(winW),
      height: f(wallT),
      fill: PALETTE.paper,
      stroke: PALETTE.ink,
      'stroke-width': 1.4
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: f(winX),
      y1: f(ry + wallT / 2),
      x2: f(winX + winW),
      y2: f(ry + wallT / 2),
      stroke: PALETTE.inkMuted,
      'stroke-width': 1.2
    })
  );

  // Stilizovani otvor i luk vrata na desnom zidu
  const doorTopY = iy + 18;
  const doorSpan = 34;
  const doorBotY = doorTopY + doorSpan;
  const hingeX = ix + iw;

  // Otvor u zidu
  svg.appendChild(
    svgEl('rect', {
      x: f(hingeX - 1),
      y: f(doorTopY),
      width: f(wallT + 2),
      height: f(doorSpan),
      fill: PALETTE.paper,
      stroke: 'none'
    })
  );
  // Krajevi zida kod vrata
  svg.appendChild(
    svgEl('line', {
      x1: f(hingeX),
      y1: f(doorTopY),
      x2: f(hingeX + wallT),
      y2: f(doorTopY),
      stroke: PALETTE.ink,
      'stroke-width': 1.6
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: f(hingeX),
      y1: f(doorBotY),
      x2: f(hingeX + wallT),
      y2: f(doorBotY),
      stroke: PALETTE.ink,
      'stroke-width': 1.6
    })
  );
  // Krilo vrata (otvoreno unutra, horizontalno ulevo od gornje šarke)
  svg.appendChild(
    svgEl('line', {
      x1: f(hingeX),
      y1: f(doorTopY),
      x2: f(hingeX - doorSpan),
      y2: f(doorTopY),
      stroke: PALETTE.ochreText,
      'stroke-width': 2.5,
      'stroke-linecap': 'round'
    })
  );
  // Četvrt-kružni luk otvaranja vrata
  svg.appendChild(
    svgEl('path', {
      d: `M ${f(hingeX - doorSpan)} ${f(doorTopY)} A ${f(doorSpan)} ${f(doorSpan)} 0 0 0 ${f(hingeX)} ${f(doorBotY)}`,
      fill: 'none',
      stroke: PALETTE.ochreText,
      'stroke-width': 1.4,
      'stroke-dasharray': '3.5 3'
    })
  );

  // Naglašena donja ivica merenog zida
  const bottomWallY = ry + rh;
  svg.appendChild(
    svgEl('line', {
      x1: f(rx),
      y1: f(bottomWallY),
      x2: f(rx + rw),
      y2: f(bottomWallY),
      stroke: PALETTE.red,
      'stroke-width': 3.2,
      'stroke-linecap': 'round'
    })
  );

  // Kotna linija ispod donjeg zida
  const dimY = bottomWallY + 28;
  // Pomoćne vertikalne linije kote
  svg.appendChild(
    svgEl('line', {
      x1: f(rx),
      y1: f(bottomWallY + 4),
      x2: f(rx),
      y2: f(dimY + 7),
      stroke: PALETTE.inkMuted,
      'stroke-width': 1.3
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: f(rx + rw),
      y1: f(bottomWallY + 4),
      x2: f(rx + rw),
      y2: f(dimY + 7),
      stroke: PALETTE.inkMuted,
      'stroke-width': 1.3
    })
  );
  // Glavna kotna linija sa strelicama na oba kraja
  svg.appendChild(
    svgEl('line', {
      x1: f(rx + 2),
      y1: f(dimY),
      x2: f(rx + rw - 2),
      y2: f(dimY),
      stroke: PALETTE.red,
      'stroke-width': 2
    })
  );
  drawArrowHead(svg, rx + 24, dimY, rx + 2, dimY, 7.5, PALETTE.red, 2);
  drawArrowHead(svg, rx + rw - 24, dimY, rx + rw - 2, dimY, 7.5, PALETTE.red, 2);

  // Papir-pečat sa oznakom dužine zida na planu (wallLabel)
  drawBadge(svg, rx + rw / 2, dimY, wallLabel, {
    fill: PALETTE.paper,
    stroke: PALETTE.red,
    textColor: PALETTE.redDark,
    size: 13.5,
    padX: 11,
    height: 25,
    strokeWidth: 1.8
  });

  // Smaragdno zeleni pečat sa stvarnom dužinom zida pri prikazu rešenja
  if (showSolution && answerText) {
    drawBadge(svg, rx + rw / 2 - 14, iy + ih / 2 + 4, `${t('Stvarno:', script)} ${answerText}`, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green,
      textColor: PALETTE.greenDark,
      size: 13.5,
      padX: 12,
      height: 28,
      strokeWidth: 2
    });
  }

  return svg;
}

/* ============================================================================
 * 5. ČETVOROUGLOVI SA VISINOM I DIJAGONALAMA (meas-quad — MA.2.4)
 * ============================================================================ */

function drawSolutionSeal(svg, width, text, y = 24) {
  if (!text) return;
  drawBadge(svg, width - 14, y, `✓ ${text}`, {
    fill: PALETTE.greenSoft,
    stroke: PALETTE.green,
    textColor: PALETTE.greenDark,
    size: 12.5,
    padX: 9,
    height: 24,
    align: 'right',
    strokeWidth: 1.8
  });
}

function buildQuadSvg(visual, script, showSolution) {
  const mode = visual.mode || 'parallelogram';
  const width = 420;
  const height = 240;
  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  const svg = createMeasSvg(width, height, `${baseAria}: ${t('četvorougao sa dimenzijama', script)}.`);

  if (mode === 'parallelogram') {
    const A = { x: 88, y: 186 };
    const B = { x: 298, y: 186 };
    const C = { x: 344, y: 64 };
    const D = { x: 134, y: 64 };
    const Hfoot = { x: D.x, y: A.y };

    svg.appendChild(
      svgEl('polygon', {
        points: `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}`,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.55,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );
    // Visina h_a
    svg.appendChild(
      svgEl('line', {
        x1: D.x,
        y1: D.y,
        x2: Hfoot.x,
        y2: Hfoot.y,
        stroke: PALETTE.red,
        'stroke-width': 2.2,
        'stroke-dasharray': '6 4'
      })
    );
    drawRightAngleArcWithDot(svg, Hfoot.x, Hfoot.y, 17, 0, 90);

    if (visual.aLabel) drawLabel(svg, (A.x + B.x) / 2, A.y + 22, visual.aLabel, { size: 13.5 });
    if (visual.bLabel) drawLabel(svg, (B.x + C.x) / 2 + 26, (B.y + C.y) / 2, visual.bLabel, { size: 13, fill: PALETTE.inkMuted });
    if (visual.hLabel) drawLabel(svg, D.x + 28, (D.y + Hfoot.y) / 2, visual.hLabel, { size: 13.5, fill: PALETTE.redDark });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'rhombus-height') {
    const A = { x: 96, y: 186 };
    const B = { x: 266, y: 186 };
    const C = { x: 322, y: 66 };
    const D = { x: 152, y: 66 };
    const Hfoot = { x: D.x, y: A.y };

    svg.appendChild(
      svgEl('polygon', {
        points: `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}`,
        fill: PALETTE.greenSoft,
        'fill-opacity': 0.55,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );
    svg.appendChild(
      svgEl('line', {
        x1: D.x,
        y1: D.y,
        x2: Hfoot.x,
        y2: Hfoot.y,
        stroke: PALETTE.red,
        'stroke-width': 2.2,
        'stroke-dasharray': '6 4'
      })
    );
    drawRightAngleArcWithDot(svg, Hfoot.x, Hfoot.y, 17, 0, 90);
    if (visual.aLabel) drawBadge(svg, 98, 30, visual.aLabel, { fill: PALETTE.paperTint, stroke: PALETTE.ink, size: 12.5 });
    if (visual.hLabel) drawLabel(svg, D.x + 28, (D.y + Hfoot.y) / 2, `h = ${visual.hLabel}`, { size: 13.5, fill: PALETTE.redDark });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'rhombus' || mode === 'deltoid') {
    const cx = 210;
    const cy = mode === 'deltoid' ? 104 : 124;
    const top = { x: cx, y: 38 };
    const bottom = { x: cx, y: 206 };
    const left = { x: cx - 108, y: cy };
    const right = { x: cx + 108, y: cy };

    svg.appendChild(
      svgEl('polygon', {
        points: `${top.x},${top.y} ${right.x},${right.y} ${bottom.x},${bottom.y} ${left.x},${left.y}`,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.5,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );
    // Dijagonale
    svg.appendChild(svgEl('line', { x1: left.x, y1: left.y, x2: right.x, y2: right.y, stroke: PALETTE.red, 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
    svg.appendChild(svgEl('line', { x1: top.x, y1: top.y, x2: bottom.x, y2: bottom.y, stroke: PALETTE.green, 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
    drawRightAngleArcWithDot(svg, cx, cy, 16, 0, 90);

    if (visual.d1Label) {
      drawBadge(svg, 84, 30, visual.d1Label, { fill: PALETTE.redSoft, stroke: PALETTE.red, textColor: PALETTE.redDark, size: 12 });
    }
    if (visual.d2Label) {
      drawBadge(svg, 84, 60, visual.d2Label, { fill: PALETTE.greenSoft, stroke: PALETTE.green, textColor: PALETTE.greenDark, size: 12 });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  // trapezoid / trapezoid-midline / trapezoid-iso
  const A = { x: 76, y: 188 };
  const B = { x: 344, y: 188 };
  const C = { x: 288, y: 66 };
  const D = { x: 132, y: 66 };
  const Hfoot = { x: D.x, y: A.y };

  svg.appendChild(
    svgEl('polygon', {
      points: `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}`,
      fill: PALETTE.ochreSoft,
      'fill-opacity': 0.5,
      stroke: PALETTE.ink,
      'stroke-width': 2.4,
      'stroke-linejoin': 'round'
    })
  );

  // Visina h
  svg.appendChild(
    svgEl('line', {
      x1: D.x,
      y1: D.y,
      x2: Hfoot.x,
      y2: Hfoot.y,
      stroke: PALETTE.red,
      'stroke-width': 2.1,
      'stroke-dasharray': '6 4'
    })
  );
  drawRightAngleArcWithDot(svg, Hfoot.x, Hfoot.y, 16, 0, 90);

  if (mode === 'trapezoid-midline') {
    const M1 = { x: (A.x + D.x) / 2, y: (A.y + D.y) / 2 };
    const M2 = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
    svg.appendChild(svgEl('line', { x1: f(M1.x), y1: f(M1.y), x2: f(M2.x), y2: f(M2.y), stroke: PALETTE.green, 'stroke-width': 2.6 }));
    if (visual.mLabel) {
      drawBadge(svg, (M1.x + M2.x) / 2 + 24, M1.y - 16, visual.mLabel, {
        fill: PALETTE.greenSoft,
        stroke: PALETTE.green,
        textColor: PALETTE.greenDark,
        size: 12.5
      });
    }
  } else {
    if (visual.aLabel) drawLabel(svg, (A.x + B.x) / 2, A.y + 22, visual.aLabel, { size: 13.5 });
    if (visual.bLabel) {
      drawLabel(svg, (C.x + D.x) / 2, D.y - 16, visual.bLabel, {
        size: 13.5,
        fill: visual.bLabel.includes('?') ? PALETTE.redDark : PALETTE.ink
      });
    }
  }

  if (visual.cLabel) {
    drawLabel(svg, (B.x + C.x) / 2 + 26, (B.y + C.y) / 2, visual.cLabel, { size: 13 });
    drawLabel(svg, (A.x + D.x) / 2 - 26, (A.y + D.y) / 2, visual.cLabel, { size: 13 });
  }
  if (visual.hLabel) {
    drawLabel(svg, D.x + 28, (D.y + Hfoot.y) / 2 + 12, visual.hLabel, {
      size: 13,
      fill: PALETTE.redDark
    });
  }
  if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
  return svg;
}

/* ============================================================================
 * 6. KRUG, KRUŽNI LUK / ISEČAK I KRUŽNI PRSTEN (meas-circle — MA.2.4)
 * ============================================================================ */

function buildCircleSvg(visual, script, showSolution) {
  const mode = visual.mode || 'circle';
  const width = 420;
  const height = 240;
  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  const svg = createMeasSvg(width, height, `${baseAria}: ${t('krug i delovi kruga', script)}.`);

  const cx = 210;
  const cy = 128;

  if (mode === 'circle') {
    const r = 78;
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.45,
        stroke: PALETTE.ink,
        'stroke-width': 2.4
      })
    );
    if (visual.showDiameter) {
      svg.appendChild(svgEl('line', { x1: cx - r, y1: cy, x2: cx + r, y2: cy, stroke: PALETTE.red, 'stroke-width': 2.4 }));
      svg.appendChild(svgEl('circle', { cx, cy, r: 3.8, fill: PALETTE.ink }));
      drawBadge(svg, cx, cy - 20, visual.dimLabel || 'd', {
        fill: PALETTE.paper,
        stroke: PALETTE.red,
        textColor: PALETTE.redDark,
        size: 13
      });
    } else {
      svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx + r, y2: cy, stroke: PALETTE.red, 'stroke-width': 2.4 }));
      svg.appendChild(svgEl('circle', { cx, cy, r: 3.8, fill: PALETTE.ink }));
      drawLabel(svg, cx - 12, cy + 4, 'O', { size: 12.5 });
      drawBadge(svg, cx + r / 2, cy - 20, visual.dimLabel || 'r', {
        fill: PALETTE.paper,
        stroke: PALETTE.red,
        textColor: PALETTE.redDark,
        size: 13
      });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'sector') {
    const r = 80;
    const alpha = Math.max(20, Math.min(180, Number(visual.alphaDeg) || 60));
    const startDeg = 15;
    const endDeg = startDeg + alpha;
    const p1 = pointAt(cx, cy, r, startDeg);
    const p2 = pointAt(cx, cy, r, endDeg);

    // Ceo krug blago iscrtkan
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.3,
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.6,
        'stroke-dasharray': '5 4'
      })
    );

    // Osenčeni kružni isečak
    drawAngleSector(svg, cx, cy, r, startDeg, endDeg, {
      fill: visual.highlightArc ? PALETTE.ochreSoft : PALETTE.greenSoft,
      fillOpacity: visual.highlightArc ? 0.45 : 0.8,
      stroke: visual.highlightArc ? PALETTE.red : PALETTE.green,
      strokeWidth: visual.highlightArc ? 3.8 : 2.6
    });
    // Poluprečnici
    svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: f(p1.x), y2: f(p1.y), stroke: PALETTE.ink, 'stroke-width': 2.2 }));
    svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: f(p2.x), y2: f(p2.y), stroke: PALETTE.ink, 'stroke-width': 2.2 }));
    // Mali ugaoni luk kod centra
    drawAngleSector(svg, cx, cy, 24, startDeg, endDeg, {
      fill: PALETTE.ochreSoft,
      fillOpacity: 0.9,
      stroke: PALETTE.ochre,
      strokeWidth: 1.8
    });
    svg.appendChild(svgEl('circle', { cx, cy, r: 3.6, fill: PALETTE.ink }));

    const midAngle = startDeg + alpha / 2;
    const degPt = pointAt(cx, cy, 44, midAngle);
    drawBadge(svg, degPt.x, degPt.y, `${alpha}°`, {
      fill: PALETTE.paper,
      stroke: PALETTE.ochre,
      textColor: PALETTE.ochreText,
      size: 12,
      height: 21,
      padX: 6
    });

    if (visual.rLabel) {
      drawBadge(svg, 78, 34, visual.rLabel, {
        fill: PALETTE.paper,
        stroke: PALETTE.ink,
        size: 12.5
      });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  // mode === 'ring' (kružni prsten)
  const outerR = 82;
  const innerR = 46;
  svg.appendChild(
    svgEl('circle', {
      cx,
      cy,
      r: outerR,
      fill: PALETTE.ochreSoft,
      stroke: PALETTE.ink,
      'stroke-width': 2.4
    })
  );
  svg.appendChild(
    svgEl('circle', {
      cx,
      cy,
      r: innerR,
      fill: PALETTE.paper,
      stroke: PALETTE.ink,
      'stroke-width': 2.2
    })
  );
  // Poluprečnik R udesno-gore (30°) i r ulevo (180°)
  const pR = pointAt(cx, cy, outerR, 24);
  const pr = pointAt(cx, cy, innerR, 180);
  svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: f(pR.x), y2: f(pR.y), stroke: PALETTE.red, 'stroke-width': 2.2 }));
  svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: f(pr.x), y2: f(pr.y), stroke: PALETTE.green, 'stroke-width': 2.2 }));
  svg.appendChild(svgEl('circle', { cx, cy, r: 3.6, fill: PALETTE.ink }));

  if (visual.RLabel) {
    drawBadge(svg, 78, 34, visual.RLabel, {
      fill: PALETTE.redSoft,
      stroke: PALETTE.red,
      textColor: PALETTE.redDark,
      size: 12.5
    });
  }
  if (visual.rLabel) {
    drawBadge(svg, 78, 66, visual.rLabel, {
      fill: PALETTE.greenSoft,
      stroke: PALETTE.green,
      textColor: PALETTE.greenDark,
      size: 12.5
    });
  }
  if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
  return svg;
}

/* ============================================================================
 * 7. GEOMETRIJSKA TELA — PRIZMA, VALJAK, PIRAMIDA, KUPA, LOPTA (meas-solid — MA.2.4)
 * ============================================================================ */

function buildSolidSvg(visual, script, showSolution) {
  const mode = visual.mode || 'cuboid';
  const width = 420;
  const height = 248;
  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  const svg = createMeasSvg(width, height, `${baseAria}: ${t('geometrijsko telo sa dimenzijama', script)}.`);

  const dashAttr = { stroke: PALETTE.inkSoft, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' };
  const solidAttr = { stroke: PALETTE.ink, 'stroke-width': 2.2, 'stroke-linejoin': 'round' };

  if (mode === 'cube' || mode === 'cuboid') {
    const w = mode === 'cube' ? 112 : 148;
    const h = mode === 'cube' ? 112 : 96;
    const dx = mode === 'cube' ? 44 : 46;
    const dy = mode === 'cube' ? -32 : -34;
    const x0 = 114;
    const y0 = 96;

    // Gornja strana
    svg.appendChild(
      svgEl('polygon', {
        points: `${x0},${y0} ${x0 + w},${y0} ${x0 + w + dx},${y0 + dy} ${x0 + dx},${y0 + dy}`,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.55,
        ...solidAttr
      })
    );
    // Desna bočna strana
    svg.appendChild(
      svgEl('polygon', {
        points: `${x0 + w},${y0} ${x0 + w + dx},${y0 + dy} ${x0 + w + dx},${y0 + h + dy} ${x0 + w},${y0 + h}`,
        fill: PALETTE.paperShade,
        'fill-opacity': 0.65,
        ...solidAttr
      })
    );
    // Prednja strana
    svg.appendChild(
      svgEl('rect', {
        x: x0,
        y: y0,
        width: w,
        height: h,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.72,
        ...solidAttr
      })
    );
    // Nevidljive ivice
    svg.appendChild(svgEl('line', { x1: x0, y1: y0 + h, x2: x0 + dx, y2: y0 + h + dy, ...dashAttr }));
    svg.appendChild(svgEl('line', { x1: x0 + dx, y1: y0 + dy, x2: x0 + dx, y2: y0 + h + dy, ...dashAttr }));
    svg.appendChild(svgEl('line', { x1: x0 + dx, y1: y0 + h + dy, x2: x0 + w + dx, y2: y0 + h + dy, ...dashAttr }));

    if (mode === 'cube') {
      if (visual.aLabel) drawBadge(svg, 98, 30, visual.aLabel, { fill: PALETTE.paperTint, stroke: PALETTE.ink, size: 12.5 });
      drawLabel(svg, x0 + w / 2, y0 + h + 20, 'a', { size: 13.5 });
    } else {
      if (visual.aLabel) drawLabel(svg, x0 + w / 2, y0 + h + 20, visual.aLabel, { size: 13 });
      if (visual.bLabel) drawLabel(svg, x0 + w + dx / 2 + 24, y0 + h + dy / 2 + 8, visual.bLabel, { size: 13 });
      if (visual.cLabel) drawLabel(svg, x0 - 26, y0 + h / 2, visual.cLabel, { size: 13, fill: PALETTE.redDark });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'tri-prism') {
    const A = { x: 122, y: 196 };
    const B = { x: 254, y: 196 };
    const C = { x: 170, y: 158 };
    const H = 98;
    const A1 = { x: A.x, y: A.y - H };
    const B1 = { x: B.x, y: B.y - H };
    const C1 = { x: C.x, y: C.y - H };

    // Gornji trougao
    svg.appendChild(
      svgEl('polygon', {
        points: `${A1.x},${A1.y} ${B1.x},${B1.y} ${C1.x},${C1.y}`,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.6,
        ...solidAttr
      })
    );
    // Prednja strana ABB1A1
    svg.appendChild(
      svgEl('polygon', {
        points: `${A.x},${A.y} ${B.x},${B.y} ${B1.x},${B1.y} ${A1.x},${A1.y}`,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.68,
        ...solidAttr
      })
    );
    // Nevidljive zadnje ivice
    svg.appendChild(svgEl('line', { x1: A.x, y1: A.y, x2: C.x, y2: C.y, ...dashAttr }));
    svg.appendChild(svgEl('line', { x1: B.x, y1: B.y, x2: C.x, y2: C.y, ...dashAttr }));
    svg.appendChild(svgEl('line', { x1: C.x, y1: C.y, x2: C1.x, y2: C1.y, ...dashAttr }));

    if (visual.aLabel) drawLabel(svg, (A1.x + C1.x) / 2 - 22, (A1.y + C1.y) / 2 - 8, visual.aLabel, { size: 12.5 });
    if (visual.bLabel) drawLabel(svg, (C1.x + B1.x) / 2 + 22, (C1.y + B1.y) / 2 - 10, visual.bLabel, { size: 12.5 });
    if (visual.cLabel) drawLabel(svg, (A.x + B.x) / 2, A.y + 20, visual.cLabel, { size: 12.5, fill: PALETTE.inkMuted });
    if (visual.HLabel) drawLabel(svg, B.x + 38, (B.y + B1.y) / 2, visual.HLabel, { size: 13, fill: PALETTE.redDark });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'hex-prism') {
    const cx = 200;
    const rx = 68;
    const ry = 22;
    const yTop = 78;
    const yBot = 186;
    const hexPts = (yc) =>
      [0, 60, 120, 180, 240, 300].map((deg) => ({
        x: cx + rx * Math.cos(deg * DEG),
        y: yc - ry * Math.sin(deg * DEG)
      }));
    const top = hexPts(yTop);
    const bot = hexPts(yBot);

    // Gornja baza
    svg.appendChild(
      svgEl('polygon', {
        points: top.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.6,
        ...solidAttr
      })
    );
    // Vidljive prednje 3 bočne strane (indeksi 3->4, 4->5, 5->0 u SVG koordinatama jer y raste nadole pa su sin<0 tj. 240°, 300° prednji!)
    for (const [i, j] of [[3, 4], [4, 5], [5, 0]]) {
      svg.appendChild(
        svgEl('polygon', {
          points: `${f(top[i].x)},${f(top[i].y)} ${f(top[j].x)},${f(top[j].y)} ${f(bot[j].x)},${f(bot[j].y)} ${f(bot[i].x)},${f(bot[i].y)}`,
          fill: i === 5 ? PALETTE.paperShade : PALETTE.paperTint,
          'fill-opacity': 0.68,
          ...solidAttr
        })
      );
    }
    // Nevidljive zadnje ivice (indeksi 1, 2)
    for (const i of [1, 2]) {
      svg.appendChild(svgEl('line', { x1: f(top[i].x), y1: f(top[i].y), x2: f(bot[i].x), y2: f(bot[i].y), ...dashAttr }));
    }
    for (const [i, j] of [[0, 1], [1, 2], [2, 3]]) {
      svg.appendChild(svgEl('line', { x1: f(bot[i].x), y1: f(bot[i].y), x2: f(bot[j].x), y2: f(bot[j].y), ...dashAttr }));
    }

    if (visual.aLabel) drawLabel(svg, (bot[4].x + bot[5].x) / 2, bot[4].y + 22, visual.aLabel, { size: 13 });
    if (visual.HLabel) drawLabel(svg, cx + rx + 42, (yTop + yBot) / 2, visual.HLabel, { size: 13, fill: PALETTE.redDark });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'cylinder') {
    const cx = 196;
    const rx = 62;
    const ry = 20;
    const yTop = 74;
    const yBot = 190;

    // Telo valjka
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rx} ${yTop} L ${cx - rx} ${yBot} A ${rx} ${ry} 0 0 0 ${cx + rx} ${yBot} L ${cx + rx} ${yTop} Z`,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.2
      })
    );
    // Zadnji luk donje elipse (isprekidan)
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rx} ${yBot} A ${rx} ${ry} 0 0 1 ${cx + rx} ${yBot}`,
        fill: 'none',
        ...dashAttr
      })
    );
    // Gornja elipsa
    svg.appendChild(
      svgEl('ellipse', {
        cx,
        cy: yTop,
        rx,
        ry,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.2
      })
    );
    // Poluprečnik ili prečnik na gornjoj osnovi
    svg.appendChild(
      svgEl('line', {
        x1: visual.showDiameter ? cx - rx : cx,
        y1: yTop,
        x2: cx + rx,
        y2: yTop,
        stroke: PALETTE.red,
        'stroke-width': 2.2
      })
    );
    svg.appendChild(svgEl('circle', { cx, cy: yTop, r: 3.2, fill: PALETTE.ink }));
    if (visual.rLabel) {
      drawBadge(svg, visual.showDiameter ? cx : cx + rx / 2, yTop - 26, visual.rLabel, {
        fill: PALETTE.paper,
        stroke: PALETTE.red,
        textColor: PALETTE.redDark,
        size: 12.5
      });
    }
    if (visual.HLabel) drawLabel(svg, cx + rx + 42, (yTop + yBot) / 2, visual.HLabel, { size: 13, fill: PALETTE.greenDark });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'pyramid') {
    const V = { x: 204, y: 46 };
    const A = { x: 112, y: 202 };
    const B = { x: 256, y: 202 };
    const C = { x: 300, y: 158 };
    const D = { x: 156, y: 158 };
    const O = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };
    const M = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };

    // Prednja i desna bočna strana
    svg.appendChild(svgEl('polygon', { points: `${V.x},${V.y} ${A.x},${A.y} ${B.x},${B.y}`, fill: PALETTE.paperTint, 'fill-opacity': 0.72, ...solidAttr }));
    svg.appendChild(svgEl('polygon', { points: `${V.x},${V.y} ${B.x},${B.y} ${C.x},${C.y}`, fill: PALETTE.ochreSoft, 'fill-opacity': 0.55, ...solidAttr }));
    // Nevidljive ivice osnove i zadnja bočna ivica
    svg.appendChild(svgEl('line', { x1: A.x, y1: A.y, x2: D.x, y2: D.y, ...dashAttr }));
    svg.appendChild(svgEl('line', { x1: D.x, y1: D.y, x2: C.x, y2: C.y, ...dashAttr }));
    svg.appendChild(svgEl('line', { x1: V.x, y1: V.y, x2: D.x, y2: D.y, ...dashAttr }));

    if (visual.showApothem) {
      svg.appendChild(svgEl('line', { x1: V.x, y1: V.y, x2: f(M.x), y2: f(M.y), stroke: PALETTE.red, 'stroke-width': 2.2 }));
      if (visual.HLabel) drawLabel(svg, M.x + 28, (V.y + M.y) / 2, visual.HLabel, { size: 13, fill: PALETTE.redDark });
    } else {
      svg.appendChild(svgEl('line', { x1: V.x, y1: V.y, x2: f(O.x), y2: f(O.y), stroke: PALETTE.red, 'stroke-width': 2.2, 'stroke-dasharray': '5 4' }));
      svg.appendChild(svgEl('circle', { cx: f(O.x), cy: f(O.y), r: 3.2, fill: PALETTE.ink }));
      drawRightAngleArcWithDot(svg, O.x, O.y, 14, 0, 90);
      if (visual.HLabel) drawLabel(svg, O.x + 34, (V.y + O.y) / 2 + 6, visual.HLabel, { size: 13, fill: PALETTE.redDark });
    }

    if (visual.aLabel) drawLabel(svg, (A.x + B.x) / 2, A.y + 20, visual.aLabel, { size: 13 });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'cone') {
    const cx = 196;
    const yBase = 192;
    const yTop = 50;
    const rx = 68;
    const ry = 22;

    // Plašt kupe
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx} ${yTop} L ${cx - rx} ${yBase} A ${rx} ${ry} 0 0 0 ${cx + rx} ${yBase} Z`,
        fill: PALETTE.paperTint,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.2,
        'stroke-linejoin': 'round'
      })
    );
    // Zadnji luk osnove
    svg.appendChild(svgEl('path', { d: `M ${cx - rx} ${yBase} A ${rx} ${ry} 0 0 1 ${cx + rx} ${yBase}`, fill: 'none', ...dashAttr }));
    // Visina H i poluprečnik r
    svg.appendChild(svgEl('line', { x1: cx, y1: yTop, x2: cx, y2: yBase, stroke: PALETTE.red, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
    svg.appendChild(svgEl('line', { x1: cx, y1: yBase, x2: cx + rx, y2: yBase, stroke: PALETTE.green, 'stroke-width': 2.2 }));
    drawRightAngleArcWithDot(svg, cx, yBase, 15, 0, 90);
    svg.appendChild(svgEl('circle', { cx, cy: yBase, r: 3.2, fill: PALETTE.ink }));

    if (visual.rLabel) drawLabel(svg, cx + rx / 2, yBase + 26, visual.rLabel, { size: 13, fill: PALETTE.greenDark });
    if (visual.HLabel) drawLabel(svg, cx - 32, (yTop + yBase) / 2 + 8, visual.HLabel, { size: 13, fill: PALETTE.redDark });
    if (visual.sLabel) {
      drawLabel(svg, cx + rx / 2 + 28, (yTop + yBase) / 2 - 4, visual.sLabel, {
        size: 13,
        fill: visual.sLabel.includes('?') ? PALETTE.redDark : PALETTE.ink
      });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  // mode === 'sphere'
  const cx = 210;
  const cy = 128;
  const r = 78;
  svg.appendChild(
    svgEl('circle', {
      cx,
      cy,
      r,
      fill: PALETTE.ochreSoft,
      'fill-opacity': 0.48,
      stroke: PALETTE.ink,
      'stroke-width': 2.4
    })
  );
  // Ekvatorska elipsa (prednji pun luk, zadnji isprekidan)
  svg.appendChild(svgEl('path', { d: `M ${cx - r} ${cy} A ${r} 24 0 0 0 ${cx + r} ${cy}`, fill: 'none', stroke: PALETTE.ink, 'stroke-width': 1.7 }));
  svg.appendChild(svgEl('path', { d: `M ${cx - r} ${cy} A ${r} 24 0 0 1 ${cx + r} ${cy}`, fill: 'none', ...dashAttr }));
  // Poluprečnik ili prečnik
  svg.appendChild(
    svgEl('line', {
      x1: visual.showDiameter ? cx - r : cx,
      y1: cy,
      x2: cx + r,
      y2: cy,
      stroke: PALETTE.red,
      'stroke-width': 2.3
    })
  );
  svg.appendChild(svgEl('circle', { cx, cy, r: 3.6, fill: PALETTE.ink }));
  if (visual.rLabel) {
    drawBadge(svg, visual.showDiameter ? cx : cx + r / 2, cy - 28, visual.rLabel, {
      fill: PALETTE.paper,
      stroke: PALETTE.red,
      textColor: PALETTE.redDark,
      size: 13
    });
  }
  if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
  return svg;
}

/* ============================================================================
 * 8. SLOŽENE RAVANSKE FIGURE (meas-composite — MA.2.4)
 * ============================================================================ */

function buildCompositeSvg(visual, script, showSolution) {
  const mode = visual.mode || 'l-shape';
  const width = 420;
  const height = 246;
  const baseAria = t(UI_STRINGS.practice.measurementVisualAria, script);
  const svg = createMeasSvg(width, height, `${baseAria}: ${t('složena ravanska figura sa dimenzijama', script)}.`);

  if (mode === 'l-shape') {
    const x0 = 96;
    const y0 = 44;
    const totalW = 220;
    const totalH = 152;
    const ratioW = Math.max(0.35, Math.min(0.68, (visual.topW || 7) / (visual.W || 12)));
    const ratioH = Math.max(0.35, Math.min(0.68, (visual.rightH || 6) / (visual.H || 10)));
    const cutX = x0 + totalW * ratioW;
    const cutY = y0 + totalH * (1 - ratioH);

    // Isprekidani dopunjeni pravougaonik pri prikazu rešenja
    if (showSolution) {
      svg.appendChild(
        svgEl('rect', {
          x: f(cutX),
          y: y0,
          width: f(x0 + totalW - cutX),
          height: f(cutY - y0),
          fill: PALETTE.redSoft,
          'fill-opacity': 0.5,
          stroke: PALETTE.red,
          'stroke-width': 1.8,
          'stroke-dasharray': '5 4'
        })
      );
    }

    // L-figura
    const pts = [
      `${x0},${y0}`,
      `${f(cutX)},${y0}`,
      `${f(cutX)},${f(cutY)}`,
      `${x0 + totalW},${f(cutY)}`,
      `${x0 + totalW},${y0 + totalH}`,
      `${x0},${y0 + totalH}`
    ].join(' ');
    svg.appendChild(
      svgEl('polygon', {
        points: pts,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );

    // Kote spoljnih stranica
    drawLabel(svg, x0 + totalW / 2, y0 + totalH + 22, `${visual.W}`, { size: 13.5 });
    drawLabel(svg, x0 - 20, y0 + totalH / 2, `${visual.H}`, { size: 13.5 });
    drawLabel(svg, (x0 + cutX) / 2, y0 - 15, `${visual.topW}`, { size: 13.5 });
    drawLabel(svg, x0 + totalW + 20, (cutY + y0 + totalH) / 2, `${visual.rightH}`, { size: 13.5 });

    if (showSolution) {
      drawLabel(svg, (cutX + x0 + totalW) / 2, cutY - 12, `${visual.cutW}`, { size: 12.5, fill: PALETTE.redDark });
      drawLabel(svg, cutX + 18, (y0 + cutY) / 2, `${visual.cutH}`, { size: 12.5, fill: PALETTE.redDark });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'frame') {
    const ox = 84;
    const oy = 46;
    const ow = 252;
    const oh = 152;
    const pad = 28;

    // Spoljašnji okvir (staza)
    svg.appendChild(
      svgEl('rect', {
        x: ox,
        y: oy,
        width: ow,
        height: oh,
        fill: PALETTE.ochreSoft,
        stroke: PALETTE.ink,
        'stroke-width': 2.3
      })
    );
    // Unutrašnji travnjak
    svg.appendChild(
      svgEl('rect', {
        x: ox + pad,
        y: oy + pad,
        width: ow - 2 * pad,
        height: oh - 2 * pad,
        fill: PALETTE.greenSoft,
        stroke: PALETTE.green,
        'stroke-width': 2
      })
    );

    if (visual.innerWLabel) drawLabel(svg, ox + ow / 2, oy + pad + 18, visual.innerWLabel, { size: 13, fill: PALETTE.greenDark });
    if (visual.innerHLabel) drawLabel(svg, ox + pad + 26, oy + oh / 2, visual.innerHLabel, { size: 13, fill: PALETTE.greenDark });
    if (visual.borderLabel) {
      // Strelica širine staze na levoj strani
      svg.appendChild(svgEl('line', { x1: ox + 2, y1: oy + oh / 2, x2: ox + pad - 2, y2: oy + oh / 2, stroke: PALETTE.red, 'stroke-width': 2 }));
      drawBadge(svg, ox - 28, oy + oh / 2, visual.borderLabel, {
        fill: PALETTE.redSoft,
        stroke: PALETTE.red,
        textColor: PALETTE.redDark,
        size: 12,
        height: 22
      });
    }
    if (showSolution && visual.outerWLabel && visual.outerHLabel) {
      drawLabel(svg, ox + ow / 2, oy + oh + 20, visual.outerWLabel, { size: 13, fill: PALETTE.redDark });
      drawLabel(svg, ox + ow + 28, oy + oh / 2, visual.outerHLabel, { size: 13, fill: PALETTE.redDark });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  if (mode === 'square-minus-circle') {
    const s = 148;
    const x0 = 136;
    const y0 = 48;
    const cx = x0 + s / 2;
    const cy = y0 + s / 2;

    svg.appendChild(
      svgEl('rect', {
        x: x0,
        y: y0,
        width: s,
        height: s,
        fill: PALETTE.ochreSoft,
        stroke: PALETTE.ink,
        'stroke-width': 2.4
      })
    );
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r: s / 2,
        fill: PALETTE.paper,
        stroke: PALETTE.ink,
        'stroke-width': 2.2
      })
    );
    if (showSolution) {
      svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: x0 + s, y2: cy, stroke: PALETTE.red, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
      svg.appendChild(svgEl('circle', { cx, cy, r: 3.2, fill: PALETTE.ink }));
    }
    if (visual.aLabel) drawLabel(svg, cx, y0 + s + 22, visual.aLabel, { size: 13.5 });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
    return svg;
  }

  // mode === 'stadium': pravougaonik + dva polukruga sa leve i desne strane
  const rx = 140;
  const rw = 140;
  const rh = 112;
  const ry = 68;
  const r = rh / 2;

  svg.appendChild(
    svgEl('path', {
      d: `M ${rx} ${ry} L ${rx + rw} ${ry} A ${r} ${r} 0 0 1 ${rx + rw} ${ry + rh} L ${rx} ${ry + rh} A ${r} ${r} 0 0 1 ${rx} ${ry} Z`,
      fill: PALETTE.ochreSoft,
      'fill-opacity': 0.58,
      stroke: PALETTE.ink,
      'stroke-width': 2.4
    })
  );
  // Isprekidane unutrašnje granice pravougaonika
  svg.appendChild(svgEl('line', { x1: rx, y1: ry, x2: rx, y2: ry + rh, stroke: PALETTE.inkSoft, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }));
  svg.appendChild(svgEl('line', { x1: rx + rw, y1: ry, x2: rx + rw, y2: ry + rh, stroke: PALETTE.inkSoft, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }));

  if (visual.aLabel) drawLabel(svg, rx + rw / 2, ry + rh + 22, visual.aLabel, { size: 13.5 });
  if (visual.hLabel) drawLabel(svg, rx + rw / 2, ry + rh / 2, visual.hLabel, { size: 13, fill: PALETTE.redDark });
  if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText);
  return svg;
}

/* ============================================================================
 * GLAVNI DISPATCHER
 * ============================================================================ */

/**
 * Gradi SVG skicu za zadatak iz oblasti Merenje (MA.1.4 + MA.2.4).
 *
 * @param {object} visual - Strukturirani opis skice (`type` počinje sa `meas-`).
 * @param {'latn'|'cyrl'} [script='latn'] - Aktivno pismo.
 * @param {boolean} [showSolution=false] - Da li je odgovor proveren (prikaz pečata rešenja).
 * @returns {SVGSVGElement|null}
 */
/* ============================================================================
 * 9. OBRTANJE RAVANSKIH FIGURA OKO OSE (MA.3.4 — meas-revolution)
 * ============================================================================ */

function buildRevolutionSvg(visual, script, showSolution) {
  const width = 440;
  const height = 260;
  const mode = visual.mode || 'rect-rotate';
  const aria = t(
    mode === 'tri-rotate'
      ? 'Obrtanje trougla oko ose — nastaje prava kupa'
      : 'Obrtanje pravougaonika oko ose — nastaje prav valjak',
    script
  );
  const svg = createMeasSvg(width, height, aria);

  const cx = 220;
  const topY = 58;
  const botY = 204;

  // Osa rotacije (isprekidana vertikalna linija)
  svg.appendChild(
    svgEl('line', {
      x1: cx,
      y1: 24,
      x2: cx,
      y2: 232,
      stroke: PALETTE.red,
      'stroke-width': 2.1,
      'stroke-dasharray': '7 5'
    })
  );

  // Kružna strelica rotacije oko vrha ose
  svg.appendChild(
    svgEl('path', {
      d: `M ${cx - 24} 38 A 24 9 0 1 1 ${cx + 22} 41`,
      fill: 'none',
      stroke: PALETTE.red,
      'stroke-width': 2
    })
  );
  drawArrowHead(svg, cx + 16, 42, cx + 24, 40, 7, PALETTE.red, 2);

  if (mode === 'rect-rotate') {
    const rw = 82;
    const ry = 18;

    svg.appendChild(
      svgEl('ellipse', {
        cx,
        cy: topY,
        rx: rw,
        ry,
        fill: PALETTE.paperTint,
        'fill-opacity': showSolution ? 0.55 : 0.25,
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.7,
        'stroke-dasharray': showSolution ? 'none' : '5 4'
      })
    );
    svg.appendChild(
      svgEl('ellipse', {
        cx,
        cy: botY,
        rx: rw,
        ry,
        fill: 'none',
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.7,
        'stroke-dasharray': '5 4'
      })
    );
    svg.appendChild(
      svgEl('path', {
        d: `M ${cx - rw} ${botY} A ${rw} ${ry} 0 0 0 ${cx + rw} ${botY}`,
        fill: 'none',
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.9
      })
    );
    svg.appendChild(
      svgEl('line', {
        x1: cx - rw,
        y1: topY,
        x2: cx - rw,
        y2: botY,
        stroke: PALETTE.inkSoft,
        'stroke-width': 1.7,
        'stroke-dasharray': '5 4'
      })
    );

    svg.appendChild(
      svgEl('rect', {
        x: cx,
        y: topY,
        width: rw,
        height: botY - topY,
        fill: showSolution ? PALETTE.greenSoft : PALETTE.ochreSoft,
        'fill-opacity': 0.72,
        stroke: PALETTE.ink,
        'stroke-width': 2.5
      })
    );

    drawRightAngleArcWithDot(svg, cx, botY, 17, 0, 90, { color: PALETTE.green });

    if (visual.axisLabel) {
      drawLabel(svg, cx - 16, (topY + botY) / 2, visual.axisLabel, {
        size: 13.5,
        anchor: 'end',
        fill: PALETTE.redDark
      });
    }
    if (visual.radiusLabel) {
      drawLabel(svg, cx + rw / 2, botY + 28, visual.radiusLabel, {
        size: 13.5,
        fill: PALETTE.ink
      });
    }
    if (visual.topNote) {
      drawBadge(svg, 12, 26, t(visual.topNote, script), {
        fill: PALETTE.ochreSoft,
        stroke: PALETTE.ochre,
        textColor: PALETTE.ochreDark,
        size: 11.5,
        align: 'left'
      });
    }
    if (showSolution && visual.answerText) {
      drawSolutionSeal(svg, width, visual.answerText, 24);
    }
    return svg;
  }

  // mode === 'tri-rotate'
  const rw = 88;
  const ry = 19;
  const apexY = 54;
  const isIso = Boolean(visual.isosceles);

  svg.appendChild(
    svgEl('ellipse', {
      cx,
      cy: botY,
      rx: rw,
      ry,
      fill: PALETTE.paperTint,
      'fill-opacity': 0.35,
      stroke: PALETTE.inkSoft,
      'stroke-width': 1.7,
      'stroke-dasharray': '5 4'
    })
  );
  svg.appendChild(
    svgEl('path', {
      d: `M ${cx - rw} ${botY} A ${rw} ${ry} 0 0 0 ${cx + rw} ${botY}`,
      fill: 'none',
      stroke: PALETTE.inkSoft,
      'stroke-width': 1.9
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: cx,
      y1: apexY,
      x2: cx - rw,
      y2: botY,
      stroke: isIso ? PALETTE.ink : PALETTE.inkSoft,
      'stroke-width': isIso ? 2.4 : 1.7,
      'stroke-dasharray': isIso ? 'none' : '5 4'
    })
  );

  const polyPts = isIso
    ? `${cx},${apexY} ${cx + rw},${botY} ${cx - rw},${botY}`
    : `${cx},${apexY} ${cx + rw},${botY} ${cx},${botY}`;
  svg.appendChild(
    svgEl('polygon', {
      points: polyPts,
      fill: showSolution ? PALETTE.greenSoft : PALETTE.ochreSoft,
      'fill-opacity': 0.68,
      stroke: PALETTE.ink,
      'stroke-width': 2.5,
      'stroke-linejoin': 'round'
    })
  );

  drawRightAngleArcWithDot(svg, cx, botY, 17, 0, 90, { color: PALETTE.green });

  if (visual.axisLabel) {
    drawLabel(svg, cx - 12, (apexY + botY) / 2 + 8, visual.axisLabel, {
      size: 13.5,
      anchor: 'end',
      fill: PALETTE.redDark
    });
  }
  if (visual.radiusLabel) {
    drawLabel(svg, isIso ? cx : cx + rw / 2, botY + 28, visual.radiusLabel, {
      size: 13.5,
      fill: PALETTE.ink
    });
  }
  if (visual.slantLabel) {
    drawLabel(svg, cx + rw / 2 + 24, (apexY + botY) / 2 - 4, visual.slantLabel, {
      size: 13.5,
      anchor: 'start',
      fill: PALETTE.greenDark
    });
  }
  if (showSolution && visual.answerText) {
    drawSolutionSeal(svg, width, visual.answerText, 24);
  }
  return svg;
}

/* ============================================================================
 * 10. OTVORENI BAZEN, PRELIVANJE TEČNOSTI I IZDUBLJENA TELA (MA.3.4)
 * ============================================================================ */

function buildLiquidSolidSvg(visual, script, showSolution) {
  const width = 440;
  const height = 250;
  const mode = visual.mode || 'open-pool';

  if (mode === 'open-pool') {
    const aria = t('Otvorena posuda ili bazen bez gornjeg poklopca sa zadatim dimenzijama', script);
    const svg = createMeasSvg(width, height, aria);

    const x0 = 104;
    const y0 = 104;
    const w = 176;
    const h = 84;
    const dx = 56;
    const dy = -34;

    svg.appendChild(
      svgEl('polygon', {
        points: `${x0},${y0} ${x0 + dx},${y0 + dy} ${x0 + w + dx},${y0 + dy} ${x0 + w},${y0}`,
        fill: '#E4F0FB',
        'fill-opacity': 0.85,
        stroke: PALETTE.ink,
        'stroke-width': 2
      })
    );
    svg.appendChild(svgEl('line', { x1: x0 + dx, y1: y0 + dy, x2: x0 + dx, y2: y0 + h + dy, stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
    svg.appendChild(svgEl('line', { x1: x0, y1: y0 + h, x2: x0 + dx, y2: y0 + h + dy, stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
    svg.appendChild(svgEl('line', { x1: x0 + dx, y1: y0 + h + dy, x2: x0 + w + dx, y2: y0 + h + dy, stroke: PALETTE.inkSoft, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));

    svg.appendChild(
      svgEl('rect', {
        x: x0,
        y: y0,
        width: w,
        height: h,
        fill: PALETTE.ochreSoft,
        'fill-opacity': 0.65,
        stroke: PALETTE.ink,
        'stroke-width': 2.4
      })
    );
    svg.appendChild(
      svgEl('polygon', {
        points: `${x0 + w},${y0} ${x0 + w + dx},${y0 + dy} ${x0 + w + dx},${y0 + h + dy} ${x0 + w},${y0 + h}`,
        fill: PALETTE.paperShade,
        'fill-opacity': 0.78,
        stroke: PALETTE.ink,
        'stroke-width': 2.4,
        'stroke-linejoin': 'round'
      })
    );

    if (visual.openNote) {
      drawBadge(svg, width / 2, 30, t(visual.openNote, script), {
        bg: '#E4F0FB',
        border: '#2B5EA7',
        textColor: '#174391',
        size: 11.5
      });
    }
    if (visual.aLabel) drawLabel(svg, x0 + w / 2, y0 + h + 22, visual.aLabel, { size: 13.5 });
    if (visual.bLabel) drawLabel(svg, x0 + w + dx / 2 + 24, y0 + h + dy / 2 + 12, visual.bLabel, { size: 13, anchor: 'start' });
    if (visual.cLabel) drawLabel(svg, x0 - 14, y0 + h / 2, visual.cLabel, { size: 13.5, anchor: 'end', fill: PALETTE.redDark });
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText, 24);
    return svg;
  }

  if (mode === 'liquid-transfer') {
    const aria = t('Posuda sa vodom i promenom nivoa tečnosti', script);
    const svg = createMeasSvg(width, height, aria);

    const x0 = 112;
    const y0 = 64;
    const w = 174;
    const h = 136;
    const waterTop = 122;
    const riseTop = 94;

    svg.appendChild(
      svgEl('rect', {
        x: x0 + 2,
        y: waterTop,
        width: w - 4,
        height: y0 + h - waterTop - 2,
        fill: '#D8ECFA',
        'fill-opacity': 0.9
      })
    );
    svg.appendChild(
      svgEl('rect', {
        x: x0 + 2,
        y: riseTop,
        width: w - 4,
        height: waterTop - riseTop,
        fill: showSolution ? PALETTE.greenSoft : '#EDF6FD',
        stroke: showSolution ? PALETTE.green : '#2B5EA7',
        'stroke-width': 1.6,
        'stroke-dasharray': '5 4'
      })
    );

    if (visual.submergedLabel) {
      svg.appendChild(
        svgEl('rect', {
          x: x0 + 54,
          y: y0 + h - 52,
          width: 48,
          height: 48,
          fill: PALETTE.ochreSoft,
          stroke: PALETTE.ink,
          'stroke-width': 2.2
        })
      );
      drawLabel(svg, x0 + 78, y0 + h - 28, visual.submergedLabel, { size: 12, fill: PALETTE.ochreText });
    }

    svg.appendChild(
      svgEl('path', {
        d: `M ${x0} ${y0} L ${x0} ${y0 + h} L ${x0 + w} ${y0 + h} L ${x0 + w} ${y0}`,
        fill: 'none',
        stroke: PALETTE.ink,
        'stroke-width': 3,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    );

    const ax = x0 + w + 22;
    svg.appendChild(svgEl('line', { x1: ax, y1: waterTop, x2: ax, y2: riseTop, stroke: PALETTE.red, 'stroke-width': 2.2 }));
    drawArrowHead(svg, ax, waterTop, ax, riseTop, 7, PALETTE.red, 2);
    drawLabel(svg, ax + 12, (waterTop + riseTop) / 2, visual.deltaLabel || 'Δh = ?', {
      size: 13.5,
      anchor: 'start',
      fill: PALETTE.redDark
    });

    if (visual.baseLabel) {
      drawLabel(svg, x0 + w / 2, y0 + h + 22, t(visual.baseLabel, script), { size: 13.5 });
    }
    if (visual.topNote) {
      drawBadge(svg, width / 2, 30, t(visual.topNote, script), {
        bg: '#E4F0FB',
        border: '#2B5EA7',
        textColor: '#174391',
        size: 11.5
      });
    }
    if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText, 24);
    return svg;
  }

  // mode === 'hollow-solid'
  const aria = t('Izdubljeni kvadar sa spoljašnjim i unutrašnjim dimenzijama', script);
  const svg = createMeasSvg(width, height, aria);

  const x0 = 96;
  const y0 = 96;
  const w = 186;
  const h = 96;
  const dx = 58;
  const dy = -34;

  svg.appendChild(
    svgEl('polygon', {
      points: `${x0},${y0} ${x0 + dx},${y0 + dy} ${x0 + w + dx},${y0 + dy} ${x0 + w},${y0}`,
      fill: PALETTE.paperTint,
      stroke: PALETTE.ink,
      'stroke-width': 2.2,
      'stroke-linejoin': 'round'
    })
  );
  svg.appendChild(
    svgEl('rect', {
      x: x0,
      y: y0,
      width: w,
      height: h,
      fill: PALETTE.ochreSoft,
      'fill-opacity': 0.7,
      stroke: PALETTE.ink,
      'stroke-width': 2.4
    })
  );
  svg.appendChild(
    svgEl('polygon', {
      points: `${x0 + w},${y0} ${x0 + w + dx},${y0 + dy} ${x0 + w + dx},${y0 + h + dy} ${x0 + w},${y0 + h}`,
      fill: PALETTE.paperShade,
      stroke: PALETTE.ink,
      'stroke-width': 2.4,
      'stroke-linejoin': 'round'
    })
  );

  const hx = x0 + 54;
  const hy = y0 + 24;
  const hw = 78;
  const hh = 48;
  svg.appendChild(
    svgEl('rect', {
      x: hx,
      y: hy,
      width: hw,
      height: hh,
      fill: PALETTE.paper,
      stroke: PALETTE.red,
      'stroke-width': 2.2,
      'stroke-dasharray': showSolution ? 'none' : '5 3'
    })
  );
  svg.appendChild(svgEl('line', { x1: hx, y1: hy + hh, x2: hx + 22, y2: hy + hh - 13, stroke: PALETTE.red, 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }));
  svg.appendChild(svgEl('line', { x1: hx + 22, y1: hy + hh - 13, x2: hx + hw, y2: hy + hh - 13, stroke: PALETTE.red, 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }));

  if (visual.outerLabel) drawLabel(svg, x0 + w / 2, y0 + h + 22, visual.outerLabel, { size: 13.5 });
  if (visual.depthLabel) drawLabel(svg, x0 + w + dx / 2 + 22, y0 + h + dy / 2 + 12, visual.depthLabel, { size: 13, anchor: 'start' });
  if (visual.heightLabel) drawLabel(svg, x0 - 12, y0 + h / 2, visual.heightLabel, { size: 13, anchor: 'end' });
  if (visual.holeLabel) drawLabel(svg, hx + hw / 2, hy + hh / 2, visual.holeLabel, { size: 12, fill: PALETTE.redDark });
  if (visual.topNote) {
    drawBadge(svg, width / 2, 28, t(visual.topNote, script), {
      bg: PALETTE.redSoft,
      border: PALETTE.red,
      textColor: PALETTE.redDark,
      size: 11.5
    });
  }
  if (showSolution && visual.answerText) drawSolutionSeal(svg, width, visual.answerText, 24);
  return svg;
}

export function buildMeasurementVisualSvg(visual, script = 'latn', showSolution = false) {
  if (!visual || typeof visual.type !== 'string') return null;

  switch (visual.type) {
    case 'meas-protractor':
      return buildProtractorSvg(visual, script, showSolution);
    case 'meas-figure':
      return buildFigureSvg(visual, script, showSolution);
    case 'meas-map':
      return buildMapSvg(visual, script, showSolution);
    case 'meas-floorplan':
      return buildFloorplanSvg(visual, script, showSolution);
    case 'meas-quad':
      return buildQuadSvg(visual, script, showSolution);
    case 'meas-circle':
      return buildCircleSvg(visual, script, showSolution);
    case 'meas-solid':
      return buildSolidSvg(visual, script, showSolution);
    case 'meas-composite':
      return buildCompositeSvg(visual, script, showSolution);
    case 'meas-revolution':
      return buildRevolutionSvg(visual, script, showSolution);
    case 'meas-liquid-solid':
      return buildLiquidSolidSvg(visual, script, showSolution);
    default:
      return null;
  }
}
