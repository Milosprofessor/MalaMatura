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
 * GLAVNI DISPATCHER
 * ============================================================================ */

/**
 * Gradi SVG skicu za zadatak iz oblasti Merenje (MA.1.4).
 *
 * @param {object} visual - Strukturirani opis skice (`type` počinje sa `meas-`).
 * @param {'latn'|'cyrl'} [script='latn'] - Aktivno pismo.
 * @param {boolean} [showSolution=false] - Da li je odgovor proveren (prikaz pečata rešenja).
 * @returns {SVGSVGElement|null}
 */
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
    default:
      return null;
  }
}
