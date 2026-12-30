/**
 * Vizuelni modul za oblast Obrada podataka — Osnovni nivo (MA.1.5).
 *
 * Podržava svih 6 strukturiranih data-* tipova prikaza:
 * - data-table (standardna tabela, 2×2 sa Ukupno, 4-kolonska grid-scores, 1-redna compact-strip)
 * - data-bar (stubičasti dijagram sa y-osom od 0, mrežom na yStep i opcionom companionTable)
 * - data-line (linijski dijagram sa pravim segmentima, mrežom i opcionim solutionSpan pečatom)
 * - data-pie (kružni dijagram sa tačnim uglovima 3,6° po procentu, šrafurama za daltoniste i 2×2 legendom)
 * - data-match-bars (kompaktna horizontalna tabela + 2×2 mreža mini stubičastih dijagrama A/B/V/G)
 * - data-match-pies (3-redna tabela-legenda sa bojama + 2×2 mreža mini kružnih dijagrama A/B/V/G)
 *
 * Isključivo bezbedne DOM operacije (createElement, createElementNS, textContent).
 * Topla taktilna paleta radne sveske (#FFFDF8, #DDD4C3, #182026, šljiva #6D3B8E, smaragd #1A7557).
 */

import { UI_STRINGS } from '../../data/ui-strings.js';
import { t } from './transliterate.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEG = Math.PI / 180;

const PALETTE = {
  paper: '#FFFDF8',
  paperTint: '#F4EDE0',
  paperBorder: '#DDD4C3',
  gridLine: '#E3DAC7',
  gridMajor: '#D6CCB6',
  ink: '#182026',
  inkMuted: '#4A5560',
  inkSoft: '#636F7A',
  plum: '#6D3B8E',
  plumDark: '#552B70',
  plumSoft: '#F2E9F9',
  green: '#1A7557',
  greenDark: '#135942',
  greenSoft: '#E3F5EE',
  ochre: '#D98218',
  ochreDark: '#8A4E08',
  ochreSoft: '#FDF1DC'
};

// Daltonizam-bezbedna paleta za 4 kategorije (boja + jedinstvena tekstura u SVG i HTML legendi)
const CATEGORY_COLORS = [
  { fill: '#1D56B8', pattern: 'solid' },      // 0: Kobalt (puna)
  { fill: '#D98218', pattern: 'diagonal' },   // 1: Oker (dijagonalna šrafura)
  { fill: '#1A7557', pattern: 'dots' },       // 2: Smaragd (tačkice)
  { fill: '#6D3B8E', pattern: 'horizontal' }  // 3: Šljiva (horizontalna šrafura)
];

const FONT_MONO = 'IBM Plex Mono, ui-monospace, monospace';
const FONT_SANS = 'IBM Plex Sans, -apple-system, sans-serif';
const FONT_DISPLAY = 'Bitter, Georgia, serif';

let svgPatternUid = 0;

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

function f(n) {
  return Number(n).toFixed(2);
}

function formatNumLabel(n) {
  const clean = Object.is(n, -0) || n === 0 ? 0 : n;
  return clean < 0 ? `−${Math.abs(clean)}` : String(clean);
}

function looksNumericCell(text) {
  const s = String(text || '').trim();
  if (!s) return false;
  if (s === '?') return true;
  return /^[−-]?\d[\d\s,.]*(\s?(%|°C|kg|km|h|cm|m))?$/.test(s);
}

function createPaperSvg(width, height, className, ariaLabel) {
  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: className,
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
 * Dodaje jedinstvene daltonizam-bezbedne <pattern> definicije u SVG <defs>.
 * Vraća funkciju fillForCategory(colorIndex) za čiste SVG fill atribute.
 */
function appendCategoryPatterns(svg) {
  svgPatternUid += 1;
  const uid = svgPatternUid;
  const defs = svgEl('defs');

  // 1: Oker sa suptilnom dijagonalnom šrafurom
  const patDiag = svgEl('pattern', {
    id: `dv-pat-${uid}-1`,
    width: 8,
    height: 8,
    patternUnits: 'userSpaceOnUse',
    patternTransform: 'rotate(45)'
  });
  patDiag.appendChild(svgEl('rect', { width: 8, height: 8, fill: CATEGORY_COLORS[1].fill }));
  patDiag.appendChild(
    svgEl('line', {
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 8,
      stroke: PALETTE.paper,
      'stroke-opacity': 0.36,
      'stroke-width': 2.4
    })
  );
  defs.appendChild(patDiag);

  // 2: Smaragd sa suptilnim tačkicama
  const patDots = svgEl('pattern', {
    id: `dv-pat-${uid}-2`,
    width: 8,
    height: 8,
    patternUnits: 'userSpaceOnUse'
  });
  patDots.appendChild(svgEl('rect', { width: 8, height: 8, fill: CATEGORY_COLORS[2].fill }));
  patDots.appendChild(
    svgEl('circle', {
      cx: 2.3,
      cy: 2.3,
      r: 1.35,
      fill: PALETTE.paper,
      'fill-opacity': 0.36
    })
  );
  patDots.appendChild(
    svgEl('circle', {
      cx: 6.3,
      cy: 6.3,
      r: 1.35,
      fill: PALETTE.paper,
      'fill-opacity': 0.36
    })
  );
  defs.appendChild(patDots);

  // 3: Šljiva sa suptilnom horizontalnom šrafurom
  const patHoriz = svgEl('pattern', {
    id: `dv-pat-${uid}-3`,
    width: 8,
    height: 6,
    patternUnits: 'userSpaceOnUse'
  });
  patHoriz.appendChild(svgEl('rect', { width: 8, height: 6, fill: CATEGORY_COLORS[3].fill }));
  patHoriz.appendChild(
    svgEl('line', {
      x1: 0,
      y1: 3,
      x2: 8,
      y2: 3,
      stroke: PALETTE.paper,
      'stroke-opacity': 0.32,
      'stroke-width': 1.7
    })
  );
  defs.appendChild(patHoriz);

  svg.appendChild(defs);

  return (colorIndex) => {
    const idx = ((Number(colorIndex) || 0) % CATEGORY_COLORS.length + CATEGORY_COLORS.length) % CATEGORY_COLORS.length;
    if (idx === 0) return CATEGORY_COLORS[0].fill;
    return `url(#dv-pat-${uid}-${idx})`;
  };
}

function drawSvgBadge(svg, x, y, text, opts = {}) {
  const {
    fill = PALETTE.paper,
    stroke = PALETTE.ink,
    textColor = PALETTE.ink,
    size = 11.5,
    padX = 7,
    height = 22,
    font = FONT_MONO,
    align = 'center',
    strokeWidth = 1.5,
    rx = 5
  } = opts;

  const str = String(text);
  const charW = font === FONT_SANS ? size * 0.56 : size * 0.62;
  const w = Math.max(28, Math.ceil(str.length * charW + padX * 2));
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
      str
    )
  );
}

/**
 * Gradi tačan SVG isečak kruga (0° = 3 sata, -90° = 12 sati, u smeru kazaljke na satu).
 */
function buildPieSlicePath(cx, cy, r, startDeg, sweepDeg) {
  const endDeg = startDeg + sweepDeg;
  const startRad = startDeg * DEG;
  const endRad = endDeg * DEG;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = sweepDeg > 180 ? 1 : 0;
  return `M ${f(cx)} ${f(cy)} L ${f(x1)} ${f(y1)} A ${f(r)} ${f(r)} 0 ${largeArc} 1 ${f(x2)} ${f(y2)} Z`;
}

function buildPieArcPath(cx, cy, r, startDeg, sweepDeg) {
  const endDeg = startDeg + sweepDeg;
  const startRad = startDeg * DEG;
  const endRad = endDeg * DEG;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = sweepDeg > 180 ? 1 : 0;
  return `M ${f(x1)} ${f(y1)} A ${f(r)} ${f(r)} 0 ${largeArc} 1 ${f(x2)} ${f(y2)}`;
}

/* ============================================================================
 * 1. TABELA PODATAKA (data-table) i prateća tabela (companionTable)
 * ============================================================================ */

function buildTableBlock(tableSpec, script, showSolution, opts = {}) {
  const { isCompanion = false } = opts;
  const variant = tableSpec.variant || 'standard';
  const block = h('div', isCompanion ? 'practice-data-companion' : 'practice-data-table-block');

  if (tableSpec.title) {
    const titleEl = h('p', 'practice-data-title');
    titleEl.textContent = t(tableSpec.title, script);
    block.appendChild(titleEl);
  }

  const scrollWrap = h('div', 'practice-table-scroll');
  const baseAria = t(UI_STRINGS.practice.dataVisualAria, script);
  const tableAria = tableSpec.title
    ? `${baseAria}: ${t(tableSpec.title, script)}`
    : baseAria;

  const table = h('table', `practice-data-table practice-data-table--${variant}`, {
    'aria-label': tableAria
  });

  const headers = Array.isArray(tableSpec.headers) ? tableSpec.headers : [];
  const rows = Array.isArray(tableSpec.rows) ? tableSpec.rows : [];
  const totalRowIndex = Number.isInteger(tableSpec.totalRowIndex) ? tableSpec.totalRowIndex : null;
  const totalColIndex = Number.isInteger(tableSpec.totalColIndex) ? tableSpec.totalColIndex : null;
  const missingCell =
    tableSpec.missingCell &&
    Number.isInteger(tableSpec.missingCell.row) &&
    Number.isInteger(tableSpec.missingCell.col)
      ? tableSpec.missingCell
      : null;

  const highlightSet = new Set();
  if (showSolution && Array.isArray(tableSpec.highlightCells)) {
    for (const cell of tableSpec.highlightCells) {
      if (cell && Number.isInteger(cell.row) && Number.isInteger(cell.col)) {
        highlightSet.add(`${cell.row}:${cell.col}`);
      }
    }
  }

  if (headers.length > 0) {
    const thead = h('thead');
    const tr = h('tr');
    headers.forEach((hdr, colIdx) => {
      const th = h('th', colIdx === totalColIndex ? 'is-total-col' : '', { scope: 'col' });
      th.textContent = t(String(hdr), script);
      tr.appendChild(th);
    });
    thead.appendChild(tr);
    table.appendChild(thead);
  }

  const tbody = h('tbody');
  rows.forEach((rowCells, rowIdx) => {
    const tr = h('tr', rowIdx === totalRowIndex ? 'is-total-row' : '');
    const cells = Array.isArray(rowCells) ? rowCells : [];

    cells.forEach((rawCell, colIdx) => {
      const isRowHeader = variant === 'standard' && colIdx === 0;
      const cellEl = h(isRowHeader ? 'th' : 'td', '', isRowHeader ? { scope: 'row' } : {});
      const isMissing =
        missingCell !== null && missingCell.row === rowIdx && missingCell.col === colIdx;
      const isHighlighted = highlightSet.has(`${rowIdx}:${colIdx}`);

      if (colIdx === totalColIndex) {
        cellEl.classList.add('is-total-col');
      }

      if (isMissing) {
        if (showSolution && tableSpec.solutionValue !== null && tableSpec.solutionValue !== undefined) {
          cellEl.classList.add('is-solved', 'is-num');
          cellEl.textContent = t(String(tableSpec.solutionValue), script);
        } else {
          cellEl.classList.add('is-missing', 'is-num');
          cellEl.setAttribute('aria-label', t('Nedostajuća vrednost', script));
          cellEl.textContent = '?';
        }
      } else {
        const rendered = t(String(rawCell), script);
        cellEl.textContent = rendered;
        if (variant === 'compact-strip' || (!isRowHeader && looksNumericCell(rendered))) {
          cellEl.classList.add('is-num');
        }
        if (isHighlighted) {
          cellEl.classList.add('is-highlighted');
        }
      }

      tr.appendChild(cellEl);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  scrollWrap.appendChild(table);
  block.appendChild(scrollWrap);
  return block;
}

function buildDataTableVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--table');
  wrap.appendChild(buildTableBlock(visual, script, showSolution));
  return wrap;
}

/* ============================================================================
 * 2. STUBIČASTI DIJAGRAM (data-bar) + opciona prateća tabela
 * ============================================================================ */

function buildDataBarVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--bar');
  const bars = Array.isArray(visual.bars) ? visual.bars : [];
  const yStep = Math.max(1, Number(visual.yStep) || 5);
  const maxBar = bars.reduce((m, b) => Math.max(m, Number(b.value) || 0), 0);
  const yMin = 0; // Vertikalna osa UVEK kreće od 0
  const yMax = Math.max(yStep, Number(visual.yMax) || maxBar + yStep);
  const highlightSet = new Set(Array.isArray(visual.highlightIndices) ? visual.highlightIndices : []);
  const unitSuffix = visual.unitSuffix ? t(String(visual.unitSuffix), script) : '';

  const width = 380;
  const height = 235;
  const plotLeft = 44;
  const plotRight = 362;
  const plotTop = 52;
  const plotBottom = 192;
  const plotH = plotBottom - plotTop;
  const plotW = plotRight - plotLeft;

  const titleText = t(visual.title || '', script);
  const yLabelText = t(visual.yLabel || '', script);
  const xLabelText = t(visual.xLabel || '', script);
  const baseAria = t(UI_STRINGS.practice.dataVisualAria, script);
  const ariaLabel = titleText
    ? `${baseAria}: ${t('stubičasti dijagram', script)} — ${titleText}.`
    : `${baseAria}: ${t('stubičasti dijagram', script)}.`;

  const svg = createPaperSvg(width, height, 'practice-data-svg', ariaLabel);
  const yFor = (val) => plotBottom - ((val - yMin) / (yMax - yMin || 1)) * plotH;

  // Naslov dijagrama i oznaka y-ose
  if (titleText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(width / 2),
          y: 21,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: PALETTE.ink,
          'font-family': FONT_DISPLAY,
          'font-size': 12.2,
          'font-weight': 800
        },
        titleText
      )
    );
  }

  if (yLabelText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 14,
          y: 38,
          'text-anchor': 'start',
          'dominant-baseline': 'central',
          fill: PALETTE.inkMuted,
          'font-family': FONT_SANS,
          'font-size': 9.8,
          'font-weight': 700
        },
        yLabelText
      )
    );
  }

  // Horizontalne pomoćne linije mreže i podeoci na y-osi od 0 do yMax na svakom yStep
  const gridGroup = svgEl('g', { 'aria-hidden': 'true' });
  const tickCount = Math.round((yMax - yMin) / yStep);
  const yFontSize = tickCount > 10 ? 8.8 : 10;

  for (let yv = yMin; yv <= yMax + 1e-9; yv += yStep) {
    const py = yFor(yv);
    const isZero = yv === 0;
    gridGroup.appendChild(
      svgEl('line', {
        x1: f(plotLeft),
        y1: f(py),
        x2: f(plotRight),
        y2: f(py),
        stroke: isZero ? PALETTE.ink : PALETTE.gridLine,
        'stroke-width': isZero ? 1.8 : 1
      })
    );

    gridGroup.appendChild(
      svgEl('line', {
        x1: f(plotLeft - 4),
        y1: f(py),
        x2: f(plotLeft),
        y2: f(py),
        stroke: PALETTE.ink,
        'stroke-width': 1.4
      })
    );

    gridGroup.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft - 8),
          y: f(py),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
          fill: isZero ? PALETTE.ink : PALETTE.inkMuted,
          'font-family': FONT_MONO,
          'font-size': yFontSize,
          'font-weight': 700
        },
        formatNumLabel(yv)
      )
    );
  }
  svg.appendChild(gridGroup);

  // Ose
  svg.appendChild(
    svgEl('line', {
      x1: f(plotLeft),
      y1: f(plotBottom),
      x2: f(plotLeft),
      y2: f(plotTop - 6),
      stroke: PALETTE.ink,
      'stroke-width': 1.8,
      'stroke-linecap': 'round'
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: f(plotLeft),
      y1: f(plotBottom),
      x2: f(plotRight + 4),
      y2: f(plotBottom),
      stroke: PALETTE.ink,
      'stroke-width': 1.8,
      'stroke-linecap': 'round'
    })
  );

  // Stubovi jednakih širina sa jasnim razmakom
  const count = Math.max(1, bars.length);
  const slotW = plotW / count;
  const barW = Math.min(44, Math.max(22, slotW * 0.56));
  const longestLabel = bars.reduce((mx, b) => Math.max(mx, t(String(b.label || ''), script).length), 0);
  const xFontSize = count >= 5 && longestLabel >= 8 ? 9.2 : 10.5;

  const barsGroup = svgEl('g');
  bars.forEach((bar, idx) => {
    const val = Math.max(0, Number(bar.value) || 0);
    const cx = plotLeft + slotW * (idx + 0.5);
    const topY = yFor(val);
    const barH = Math.max(0, plotBottom - topY);
    const isHighlighted = showSolution && highlightSet.has(idx);

    // Diskretna zelena vodilja ka y-osi kada je istaknuto 1 ili 2 stuba pri rešenju
    if (isHighlighted && highlightSet.size <= 2) {
      barsGroup.appendChild(
        svgEl('line', {
          x1: f(plotLeft),
          y1: f(topY),
          x2: f(cx - barW / 2),
          y2: f(topY),
          stroke: PALETTE.green,
          'stroke-width': 1.5,
          'stroke-dasharray': '4 3',
          'aria-hidden': 'true'
        })
      );
    }

    barsGroup.appendChild(
      svgEl('rect', {
        x: f(cx - barW / 2),
        y: f(topY),
        width: f(barW),
        height: f(barH),
        fill: isHighlighted ? PALETTE.green : PALETTE.plum,
        stroke: isHighlighted ? PALETTE.greenDark : PALETTE.ink,
        'stroke-width': isHighlighted ? 1.9 : 1.6
      })
    );

    // Vrednost iznad stuba pri prikazu rešenja
    if (showSolution && (isHighlighted || visual.showValueLabelsOnSolution)) {
      const labelY = Math.max(plotTop - 4, topY - 9);
      barsGroup.appendChild(
        svgEl(
          'text',
          {
            x: f(cx),
            y: f(labelY),
            'text-anchor': 'middle',
            'dominant-baseline': 'central',
            fill: isHighlighted ? PALETTE.greenDark : PALETTE.inkMuted,
            'font-family': FONT_MONO,
            'font-size': isHighlighted ? 11 : 9.6,
            'font-weight': isHighlighted ? 800 : 700,
            'paint-order': 'stroke',
            stroke: PALETTE.paper,
            'stroke-width': 3.5,
            'stroke-linejoin': 'round'
          },
          `${formatNumLabel(val)}${unitSuffix}`
        )
      );
    }

    // Oznaka kategorije na X-osi
    barsGroup.appendChild(
      svgEl(
        'text',
        {
          x: f(cx),
          y: f(plotBottom + 15),
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: isHighlighted ? PALETTE.greenDark : PALETTE.ink,
          'font-family': FONT_SANS,
          'font-size': xFontSize,
          'font-weight': isHighlighted ? 800 : 600
        },
        t(String(bar.label || ''), script)
      )
    );
  });
  svg.appendChild(barsGroup);

  if (xLabelText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft + plotW / 2),
          y: 223,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: PALETTE.inkSoft,
          'font-family': FONT_SANS,
          'font-size': 9.4,
          'font-weight': 600
        },
        xLabelText
      )
    );
  }

  wrap.appendChild(svg);

  // Prateća tabela (OP-B5-3) odmah ispod stubičastog dijagrama
  if (visual.companionTable && typeof visual.companionTable === 'object') {
    wrap.appendChild(
      buildTableBlock(
        {
          variant: 'standard',
          ...visual.companionTable
        },
        script,
        showSolution,
        { isCompanion: true }
      )
    );
  }

  return wrap;
}

/* ============================================================================
 * 3. LINIJSKI DIJAGRAM (data-line)
 * ============================================================================ */

function buildDataLineVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--line');
  const points = Array.isArray(visual.points) ? visual.points : [];
  const yStep = Math.max(1, Number(visual.yStep) || 2);
  const maxVal = points.reduce((m, p) => Math.max(m, Number(p.value) || 0), 0);
  const yMin = 0; // Vertikalna osa UVEK kreće od 0
  const yMax = Math.max(yStep, Number(visual.yMax) || maxVal + yStep);
  const highlightSet = new Set(Array.isArray(visual.highlightIndices) ? visual.highlightIndices : []);
  const unitSuffix = visual.unitSuffix ? t(String(visual.unitSuffix), script) : '';

  const width = 380;
  const height = 235;
  const plotLeft = 42;
  const plotRight = 358;
  const plotTop = 48;
  const plotBottom = 196;
  const plotH = plotBottom - plotTop;
  const plotW = plotRight - plotLeft;
  const xInset = 22;

  const titleText = t(visual.title || '', script);
  const yLabelText = t(visual.yLabel || '', script);
  const xLabelText = t(visual.xLabel || '', script);
  const baseAria = t(UI_STRINGS.practice.dataVisualAria, script);
  const ariaLabel = titleText
    ? `${baseAria}: ${t('linijski dijagram', script)} — ${titleText}.`
    : `${baseAria}: ${t('linijski dijagram', script)}.`;

  const svg = createPaperSvg(width, height, 'practice-data-svg', ariaLabel);

  const yFor = (val) => plotBottom - ((val - yMin) / (yMax - yMin || 1)) * plotH;
  const xForIndex = (idx) => {
    if (points.length <= 1) return plotLeft + plotW / 2;
    return plotLeft + xInset + (idx / (points.length - 1)) * (plotW - xInset * 2);
  };

  if (titleText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(width / 2),
          y: 19,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: PALETTE.ink,
          'font-family': FONT_DISPLAY,
          'font-size': 12.2,
          'font-weight': 800
        },
        titleText
      )
    );
  }

  if (yLabelText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 14,
          y: 35,
          'text-anchor': 'start',
          'dominant-baseline': 'central',
          fill: PALETTE.inkMuted,
          'font-family': FONT_SANS,
          'font-size': 9.6,
          'font-weight': 700
        },
        yLabelText
      )
    );
  }

  // Horizontalna mreža na svakom yStep
  const gridGroup = svgEl('g', { 'aria-hidden': 'true' });
  const tickCount = Math.round((yMax - yMin) / yStep);
  const yFontSize = tickCount >= 12 ? 8.4 : 9.8;

  for (let i = 0; i <= tickCount; i += 1) {
    const yv = yMin + i * yStep;
    const py = yFor(yv);
    const isZero = i === 0;
    const isEvenTick = i % 2 === 0;

    gridGroup.appendChild(
      svgEl('line', {
        x1: f(plotLeft),
        y1: f(py),
        x2: f(plotRight),
        y2: f(py),
        stroke: isZero ? PALETTE.ink : isEvenTick ? PALETTE.gridMajor : PALETTE.gridLine,
        'stroke-width': isZero ? 1.8 : 0.95
      })
    );

    gridGroup.appendChild(
      svgEl('line', {
        x1: f(plotLeft - 3.5),
        y1: f(py),
        x2: f(plotLeft),
        y2: f(py),
        stroke: PALETTE.ink,
        'stroke-width': 1.2
      })
    );

    gridGroup.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft - 7),
          y: f(py),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
          fill: isZero ? PALETTE.ink : isEvenTick ? PALETTE.inkMuted : PALETTE.inkSoft,
          'font-family': FONT_MONO,
          'font-size': yFontSize,
          'font-weight': isZero || isEvenTick ? 700 : 600
        },
        formatNumLabel(yv)
      )
    );
  }
  svg.appendChild(gridGroup);

  // Diskretne vertikalne isprekidane linije od X-ose do svake tačke
  const coords = points.map((pt, idx) => ({
    x: xForIndex(idx),
    y: yFor(Number(pt.value) || 0),
    value: Number(pt.value) || 0,
    label: t(String(pt.label || ''), script)
  }));

  const dropGroup = svgEl('g', { 'aria-hidden': 'true' });
  coords.forEach((pt, idx) => {
    const isHighlighted = showSolution && highlightSet.has(idx);
    dropGroup.appendChild(
      svgEl('line', {
        x1: f(pt.x),
        y1: f(pt.y),
        x2: f(pt.x),
        y2: f(plotBottom),
        stroke: isHighlighted ? PALETTE.green : '#CFC4AE',
        'stroke-width': isHighlighted ? 1.5 : 1.05,
        'stroke-dasharray': '3 3'
      })
    );

    if (isHighlighted) {
      dropGroup.appendChild(
        svgEl('line', {
          x1: f(plotLeft),
          y1: f(pt.y),
          x2: f(pt.x),
          y2: f(pt.y),
          stroke: PALETTE.green,
          'stroke-width': 1.5,
          'stroke-dasharray': '4 3'
        })
      );
    }
  });
  svg.appendChild(dropGroup);

  // Ose
  svg.appendChild(
    svgEl('line', {
      x1: f(plotLeft),
      y1: f(plotBottom),
      x2: f(plotLeft),
      y2: f(plotTop - 6),
      stroke: PALETTE.ink,
      'stroke-width': 1.8,
      'stroke-linecap': 'round'
    })
  );
  svg.appendChild(
    svgEl('line', {
      x1: f(plotLeft),
      y1: f(plotBottom),
      x2: f(plotRight + 4),
      y2: f(plotBottom),
      stroke: PALETTE.ink,
      'stroke-width': 1.8,
      'stroke-linecap': 'round'
    })
  );

  // Prave segmentne linije (<polyline>)
  if (coords.length >= 2) {
    svg.appendChild(
      svgEl('polyline', {
        points: coords.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
        fill: 'none',
        stroke: PALETTE.plum,
        'stroke-width': 2.5,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    );
  }

  // Kružni markeri r=4.5 i oznake na X-osi
  const ptsGroup = svgEl('g');
  coords.forEach((pt, idx) => {
    const isHighlighted = showSolution && highlightSet.has(idx);

    if (isHighlighted) {
      ptsGroup.appendChild(
        svgEl('circle', {
          cx: f(pt.x),
          cy: f(pt.y),
          r: 8.5,
          fill: 'rgba(26, 117, 87, 0.16)',
          stroke: PALETTE.green,
          'stroke-width': 1.8
        })
      );
    }

    ptsGroup.appendChild(
      svgEl('circle', {
        cx: f(pt.x),
        cy: f(pt.y),
        r: 4.5,
        fill: isHighlighted ? PALETTE.green : PALETTE.plum,
        stroke: PALETTE.paper,
        'stroke-width': 1.8
      })
    );

    if (isHighlighted) {
      const valueY = pt.y < plotTop + 18 ? pt.y + 16 : pt.y - 13;
      const clampedX = Math.max(plotLeft + 24, Math.min(plotRight - 22, pt.x));
      ptsGroup.appendChild(
        svgEl(
          'text',
          {
            x: f(clampedX),
            y: f(valueY),
            'text-anchor': 'middle',
            'dominant-baseline': 'central',
            fill: PALETTE.greenDark,
            'font-family': FONT_MONO,
            'font-size': 10.5,
            'font-weight': 800,
            'paint-order': 'stroke',
            stroke: PALETTE.paper,
            'stroke-width': 3.5,
            'stroke-linejoin': 'round'
          },
          `${formatNumLabel(pt.value)}${unitSuffix}`
        )
      );
    }

    // Podeok i oznaka na X-osi
    ptsGroup.appendChild(
      svgEl('line', {
        x1: f(pt.x),
        y1: f(plotBottom),
        x2: f(pt.x),
        y2: f(plotBottom + 4),
        stroke: PALETTE.ink,
        'stroke-width': 1.3
      })
    );

    ptsGroup.appendChild(
      svgEl(
        'text',
        {
          x: f(pt.x),
          y: f(plotBottom + 15),
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: isHighlighted ? PALETTE.greenDark : PALETTE.ink,
          'font-family': FONT_SANS,
          'font-size': 10,
          'font-weight': isHighlighted ? 800 : 600
        },
        pt.label
      )
    );
  });
  svg.appendChild(ptsGroup);

  // Pečat razlike za solutionSpan (OP-B3-2) pri prikazu rešenja
  if (showSolution && visual.solutionSpan && typeof visual.solutionSpan === 'object') {
    const { diffText } = visual.solutionSpan;
    if (diffText) {
      const badgeLabel = `${t('Razlika', script)}: ${t(String(diffText), script)}`;
      drawSvgBadge(svg, width - 14, 34, badgeLabel, {
        fill: PALETTE.greenSoft,
        stroke: PALETTE.green,
        textColor: PALETTE.greenDark,
        size: 10.5,
        padX: 7,
        height: 20,
        align: 'right',
        strokeWidth: 1.7,
        rx: 5
      });
    }
  }

  if (xLabelText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft + plotW / 2),
          y: 224,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: PALETTE.inkSoft,
          'font-family': FONT_SANS,
          'font-size': 9.4,
          'font-weight': 600
        },
        xLabelText
      )
    );
  }

  wrap.appendChild(svg);
  return wrap;
}

/* ============================================================================
 * 4. KRUŽNI DIJAGRAM (data-pie) sa 2×2 legendom
 * ============================================================================ */

function buildDataPieVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--pie');
  const slices = Array.isArray(visual.slices) ? visual.slices : [];
  const highlightSet = new Set(Array.isArray(visual.highlightIndices) ? visual.highlightIndices : []);

  const titleText = t(visual.title || '', script);
  if (titleText) {
    const titleEl = h('p', 'practice-data-title');
    titleEl.textContent = titleText;
    wrap.appendChild(titleEl);
  }

  const layout = h('div', 'practice-pie-layout');

  const size = 240;
  const cx = 120;
  const cy = 120;
  const r = 96;
  const baseAria = t(UI_STRINGS.practice.dataVisualAria, script);
  const ariaLabel = titleText
    ? `${baseAria}: ${t('kružni dijagram', script)} — ${titleText}.`
    : `${baseAria}: ${t('kružni dijagram', script)}.`;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${size} ${size}`,
    class: 'practice-data-svg practice-data-svg--pie',
    role: 'img',
    'aria-label': ariaLabel
  });

  const fillForCategory = appendCategoryPatterns(svg);

  // Geometrijski tačni isečci od 12 sati (-90°) u smeru kazaljke na satu
  let cursorDeg = -90;
  const sliceMeta = slices.map((slice, idx) => {
    const pct = Math.max(0, Number(slice.percent) || 0);
    const sweepDeg = 3.6 * pct;
    const startDeg = cursorDeg;
    const midDeg = startDeg + sweepDeg / 2;
    cursorDeg += sweepDeg;
    return {
      slice,
      idx,
      pct,
      startDeg,
      sweepDeg,
      midDeg,
      colorIndex: Number.isInteger(slice.colorIndex) ? slice.colorIndex : idx
    };
  });

  const wedgesGroup = svgEl('g');
  for (const item of sliceMeta) {
    if (item.pct <= 0) continue;
    if (item.pct >= 100) {
      wedgesGroup.appendChild(
        svgEl('circle', {
          cx: f(cx),
          cy: f(cy),
          r: f(r),
          fill: fillForCategory(item.colorIndex),
          stroke: PALETTE.paper,
          'stroke-width': 2.2
        })
      );
    } else {
      wedgesGroup.appendChild(
        svgEl('path', {
          d: buildPieSlicePath(cx, cy, r, item.startDeg, item.sweepDeg),
          fill: fillForCategory(item.colorIndex),
          stroke: PALETTE.paper,
          'stroke-width': 2.2,
          'stroke-linejoin': 'round'
        })
      );
    }
  }
  svg.appendChild(wedgesGroup);

  // Tuš rub oko kruga
  svg.appendChild(
    svgEl('circle', {
      cx: f(cx),
      cy: f(cy),
      r: f(r),
      fill: 'none',
      stroke: PALETTE.ink,
      'stroke-width': 1.6
    })
  );

  // Smaragdni spoljni luk za istaknute isečke pri prikazu rešenja
  if (showSolution) {
    for (const item of sliceMeta) {
      if (!highlightSet.has(item.idx) || item.pct <= 0) continue;
      svg.appendChild(
        svgEl('path', {
          d: buildPieArcPath(cx, cy, r + 6, item.startDeg + 1.5, Math.max(2, item.sweepDeg - 3)),
          fill: 'none',
          stroke: PALETTE.green,
          'stroke-width': 4,
          'stroke-linecap': 'round'
        })
      );
    }
  }

  // Čisti papirni bedževi sa procentima unutar isečaka (~0.62 * r)
  const badgesGroup = svgEl('g');
  for (const item of sliceMeta) {
    if (item.pct <= 0) continue;
    const isHidden = Boolean(item.slice.hiddenPercent) && !showSolution;
    const isHighlighted = showSolution && highlightSet.has(item.idx);
    const labelR = item.pct <= 12 ? r * 0.69 : r * 0.62;
    const rad = item.midDeg * DEG;
    const bx = cx + labelR * Math.cos(rad);
    const by = cy + labelR * Math.sin(rad);
    const hiddenFallback = item.slice.hiddenLabel
      ? String(item.slice.hiddenLabel)
      : typeof item.slice.displayLabel === 'string' && item.slice.displayLabel.includes('°')
        ? '?°'
        : '?%';
    const labelText = isHidden
      ? hiddenFallback
      : item.slice.displayLabel
        ? String(item.slice.displayLabel)
        : `${item.pct}%`;

    const badgeFill = isHighlighted
      ? PALETTE.greenSoft
      : isHidden
        ? PALETTE.ochreSoft
        : PALETTE.paper;
    const badgeStroke = isHighlighted
      ? PALETTE.green
      : isHidden
        ? PALETTE.ochre
        : PALETTE.ink;
    const badgeTextColor = isHighlighted
      ? PALETTE.greenDark
      : isHidden
        ? PALETTE.ochreDark
        : PALETTE.ink;

    drawSvgBadge(badgesGroup, bx, by, labelText, {
      fill: badgeFill,
      stroke: badgeStroke,
      textColor: badgeTextColor,
      size: 11.5,
      padX: 6,
      height: 22,
      strokeWidth: isHighlighted || isHidden ? 1.9 : 1.4,
      rx: 6
    });
  }
  svg.appendChild(badgesGroup);

  layout.appendChild(svg);

  // 2×2 HTML legenda ispod kruga
  const legend = h('ul', 'practice-pie-legend');
  for (const item of sliceMeta) {
    const isHighlighted = showSolution && highlightSet.has(item.idx);
    const li = h('li', `practice-pie-legend-item${isHighlighted ? ' is-highlighted' : ''}`);
    const ci = ((item.colorIndex % CATEGORY_COLORS.length) + CATEGORY_COLORS.length) % CATEGORY_COLORS.length;
    const swatch = h('span', `practice-swatch practice-swatch--c${ci}`, { 'aria-hidden': 'true' });
    const label = h('span', 'practice-pie-legend-label');
    label.textContent = t(String(item.slice.label || ''), script);
    li.append(swatch, label);
    legend.appendChild(li);
  }
  layout.appendChild(legend);

  wrap.appendChild(layout);

  // Prateća tabela (MA.3.5 kombinovani prikaz kružnog dijagrama i tabele)
  if (visual.companionTable && typeof visual.companionTable === 'object') {
    wrap.appendChild(
      buildTableBlock(
        {
          variant: 'standard',
          ...visual.companionTable
        },
        script,
        showSolution,
        { isCompanion: true }
      )
    );
  }

  return wrap;
}

/* ============================================================================
 * 5. POVEZIVANJE TABELE I 4 STUBIČASTA DIJAGRAMA (data-match-bars, OP-B5-1)
 * ============================================================================ */

function buildCompactHorizontalTable(tableSpec, script) {
  const block = h('div', 'practice-data-table-block');
  if (tableSpec.title) {
    const titleEl = h('p', 'practice-data-title');
    titleEl.textContent = t(tableSpec.title, script);
    block.appendChild(titleEl);
  }

  const headers = Array.isArray(tableSpec.headers) ? tableSpec.headers : ['', ''];
  const rows = Array.isArray(tableSpec.rows) ? tableSpec.rows : [];

  const scrollWrap = h('div', 'practice-table-scroll');
  const table = h('table', 'practice-data-table practice-data-table--compact-strip', {
    'aria-label': `${t(UI_STRINGS.practice.dataVisualAria, script)}: ${t(tableSpec.title || '', script)}`
  });

  // Prvi red (zaglavlje): naziv kategorije + sve kategorije horizontalno
  const thead = h('thead');
  const headTr = h('tr');
  const cornerTh = h('th', 'is-row-key', { scope: 'col' });
  cornerTh.textContent = t(String(headers[0] || ''), script);
  headTr.appendChild(cornerTh);

  for (const r of rows) {
    const th = h('th', '', { scope: 'col' });
    th.textContent = t(String(r[0] || ''), script);
    headTr.appendChild(th);
  }
  thead.appendChild(headTr);
  table.appendChild(thead);

  // Drugi red: naziv vrednosti + vrednosti
  const tbody = h('tbody');
  const bodyTr = h('tr');
  const valTh = h('th', 'is-row-key', { scope: 'row' });
  valTh.textContent = t(String(headers[1] || ''), script);
  bodyTr.appendChild(valTh);

  for (const r of rows) {
    const td = h('td', 'is-num');
    td.textContent = t(String(r[1] || ''), script);
    bodyTr.appendChild(td);
  }
  tbody.appendChild(bodyTr);
  table.appendChild(tbody);

  scrollWrap.appendChild(table);
  block.appendChild(scrollWrap);
  return block;
}

function buildMiniBarSvg(values, xLabels, yMax, yStep, badgeText, isCorrectHighlight, script) {
  const width = 180;
  const height = 132;
  const plotLeft = 28;
  const plotRight = 170;
  const plotTop = 12;
  const plotBottom = 104;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const ariaLabel = `${t('Dijagram', script)} ${badgeText}`;
  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-match-svg',
    role: 'img',
    'aria-label': ariaLabel
  });

  svg.appendChild(
    svgEl('rect', {
      x: 1,
      y: 1,
      width: width - 2,
      height: height - 2,
      rx: 6,
      fill: isCorrectHighlight ? '#F2FBF7' : PALETTE.paper,
      stroke: isCorrectHighlight ? PALETTE.green : PALETTE.paperBorder,
      'stroke-width': 1.2
    })
  );

  const yFor = (val) => plotBottom - (val / (yMax || 1)) * plotH;

  // Identična y-skala (0..yMax, yStep) sa jasnim mrežnim linijama
  for (let yv = 0; yv <= yMax + 1e-9; yv += yStep) {
    const py = yFor(yv);
    const isZero = yv === 0;
    svg.appendChild(
      svgEl('line', {
        x1: f(plotLeft),
        y1: f(py),
        x2: f(plotRight),
        y2: f(py),
        stroke: isZero ? PALETTE.ink : PALETTE.gridLine,
        'stroke-width': isZero ? 1.5 : 0.9
      })
    );

    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft - 5),
          y: f(py),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
          fill: isZero ? PALETTE.ink : PALETTE.inkMuted,
          'font-family': FONT_MONO,
          'font-size': 8.2,
          'font-weight': 700
        },
        formatNumLabel(yv)
      )
    );
  }

  // Y-osa
  svg.appendChild(
    svgEl('line', {
      x1: f(plotLeft),
      y1: f(plotBottom),
      x2: f(plotLeft),
      y2: f(plotTop - 3),
      stroke: PALETTE.ink,
      'stroke-width': 1.5,
      'stroke-linecap': 'round'
    })
  );

  const count = Math.max(1, values.length);
  const slotW = plotW / count;
  const barW = Math.min(22, Math.max(14, slotW * 0.56));

  values.forEach((rawVal, idx) => {
    const val = Math.max(0, Number(rawVal) || 0);
    const cx = plotLeft + slotW * (idx + 0.5);
    const topY = yFor(val);
    const barH = Math.max(0, plotBottom - topY);

    svg.appendChild(
      svgEl('rect', {
        x: f(cx - barW / 2),
        y: f(topY),
        width: f(barW),
        height: f(barH),
        fill: isCorrectHighlight ? PALETTE.green : PALETTE.plum,
        stroke: isCorrectHighlight ? PALETTE.greenDark : PALETTE.ink,
        'stroke-width': 1.3
      })
    );

    const lbl = t(String(xLabels[idx] || ''), script);
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(cx),
          y: f(plotBottom + 13),
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: PALETTE.ink,
          'font-family': FONT_SANS,
          'font-size': 9.2,
          'font-weight': 700
        },
        lbl
      )
    );
  });

  return svg;
}

function buildDataMatchBarsVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--match');

  if (visual.table) {
    wrap.appendChild(buildCompactHorizontalTable(visual.table, script));
  }

  const charts = Array.isArray(visual.charts) ? visual.charts : [];
  const xLabels = Array.isArray(visual.xLabels) ? visual.xLabels : [];
  const yMax = Math.max(1, Number(visual.yMax) || 30);
  const yStep = Math.max(1, Number(visual.yStep) || 5);

  const grid = h('div', 'practice-match-grid');
  for (const chart of charts) {
    const isCorrect = showSolution && chart.badge === visual.correctBadge;
    const badgeText = t(String(chart.badge || ''), script);
    const card = h('div', `practice-match-card${isCorrect ? ' is-correct' : ''}`);

    const head = h('div', 'practice-match-card-head');
    const badgeEl = h('span', 'practice-match-badge');
    badgeEl.textContent = badgeText;
    head.appendChild(badgeEl);

    if (isCorrect) {
      const checkEl = h('span', 'practice-match-check', {
        'aria-label': t('Tačan dijagram', script)
      });
      checkEl.textContent = '✓';
      head.appendChild(checkEl);
    }

    card.appendChild(head);
    card.appendChild(
      buildMiniBarSvg(
        Array.isArray(chart.values) ? chart.values : [],
        xLabels,
        yMax,
        yStep,
        badgeText,
        isCorrect,
        script
      )
    );
    grid.appendChild(card);
  }

  wrap.appendChild(grid);
  return wrap;
}

/* ============================================================================
 * 6. POVEZIVANJE TABELE-LEGENDE I 4 KRUŽNA DIJAGRAMA (data-match-pies, OP-B5-2)
 * ============================================================================ */

function buildColorLegendTable(tableSpec, script) {
  const block = h('div', 'practice-data-table-block');
  if (tableSpec.title) {
    const titleEl = h('p', 'practice-data-title');
    titleEl.textContent = t(tableSpec.title, script);
    block.appendChild(titleEl);
  }

  const headers = Array.isArray(tableSpec.headers) ? tableSpec.headers : [];
  const rows = Array.isArray(tableSpec.rows) ? tableSpec.rows : [];

  const scrollWrap = h('div', 'practice-table-scroll');
  const table = h('table', 'practice-data-table practice-data-table--legend', {
    'aria-label': `${t(UI_STRINGS.practice.dataVisualAria, script)}: ${t(tableSpec.title || '', script)}`
  });

  if (headers.length > 0) {
    const thead = h('thead');
    const tr = h('tr');
    headers.forEach((hdr) => {
      const th = h('th', '', { scope: 'col' });
      th.textContent = t(String(hdr), script);
      tr.appendChild(th);
    });
    thead.appendChild(tr);
    table.appendChild(thead);
  }

  const tbody = h('tbody');
  rows.forEach((row, idx) => {
    const tr = h('tr');
    const th = h('th', '', { scope: 'row' });
    const labelWrap = h('span', 'practice-legend-cell');
    const ci = Number.isInteger(row.colorIndex) ? row.colorIndex : idx;
    const normCi = ((ci % CATEGORY_COLORS.length) + CATEGORY_COLORS.length) % CATEGORY_COLORS.length;
    const swatch = h('span', `practice-swatch practice-swatch--round practice-swatch--c${normCi}`, {
      'aria-hidden': 'true'
    });
    const textSpan = h('span');
    textSpan.textContent = t(String(row.label || ''), script);
    labelWrap.append(swatch, textSpan);
    th.appendChild(labelWrap);

    const td = h('td', 'is-num');
    td.textContent = t(String(row.value || ''), script);

    tr.append(th, td);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  scrollWrap.appendChild(table);
  block.appendChild(scrollWrap);
  return block;
}

function buildMiniPieSvg(slices, badgeText, script) {
  const width = 140;
  const height = 120;
  const cx = 70;
  const cy = 60;
  const r = 46;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'practice-match-svg practice-match-svg--pie',
    role: 'img',
    'aria-label': `${t('Dijagram', script)} ${badgeText}`
  });

  const fillForCategory = appendCategoryPatterns(svg);

  let cursorDeg = -90;
  slices.forEach((slice, idx) => {
    const pct = Math.max(0, Number(slice.percent) || 0);
    if (pct <= 0) return;
    const sweepDeg = 3.6 * pct;
    const ci = Number.isInteger(slice.colorIndex) ? slice.colorIndex : idx;

    if (pct >= 100) {
      svg.appendChild(
        svgEl('circle', {
          cx: f(cx),
          cy: f(cy),
          r: f(r),
          fill: fillForCategory(ci),
          stroke: PALETTE.paper,
          'stroke-width': 2
        })
      );
    } else {
      svg.appendChild(
        svgEl('path', {
          d: buildPieSlicePath(cx, cy, r, cursorDeg, sweepDeg),
          fill: fillForCategory(ci),
          stroke: PALETTE.paper,
          'stroke-width': 2,
          'stroke-linejoin': 'round'
        })
      );
    }
    cursorDeg += sweepDeg;
  });

  svg.appendChild(
    svgEl('circle', {
      cx: f(cx),
      cy: f(cy),
      r: f(r),
      fill: 'none',
      stroke: PALETTE.ink,
      'stroke-width': 1.6
    })
  );

  return svg;
}

function buildDataMatchPiesVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--match');

  if (visual.table) {
    wrap.appendChild(buildColorLegendTable(visual.table, script));
  }

  const charts = Array.isArray(visual.charts) ? visual.charts : [];
  const grid = h('div', 'practice-match-grid');

  for (const chart of charts) {
    const isCorrect = showSolution && chart.badge === visual.correctBadge;
    const badgeText = t(String(chart.badge || ''), script);
    const card = h('div', `practice-match-card${isCorrect ? ' is-correct' : ''}`);

    const head = h('div', 'practice-match-card-head');
    const badgeEl = h('span', 'practice-match-badge');
    badgeEl.textContent = badgeText;
    head.appendChild(badgeEl);

    if (isCorrect) {
      const checkEl = h('span', 'practice-match-check', {
        'aria-label': t('Tačan dijagram', script)
      });
      checkEl.textContent = '✓';
      head.appendChild(checkEl);
    }

    card.appendChild(head);
    card.appendChild(
      buildMiniPieSvg(Array.isArray(chart.slices) ? chart.slices : [], badgeText, script)
    );
    grid.appendChild(card);
  }

  wrap.appendChild(grid);
  return wrap;
}

/* ============================================================================
 * 7. UPOREDNI STUBIČASTI DIJAGRAM (data-grouped-bar — MA.2.5)
 * ============================================================================ */

function buildDataGroupedBarVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--bar');
  const titleText = t(visual.title || '', script);
  if (titleText) {
    const titleEl = h('p', 'practice-data-title');
    titleEl.textContent = titleText;
    wrap.appendChild(titleEl);
  }

  const categories = Array.isArray(visual.categories) ? visual.categories : [];
  const series = Array.isArray(visual.series) ? visual.series : [];
  const yMax = Math.max(10, Number(visual.yMax) || 40);
  const yStep = Math.max(1, Number(visual.yStep) || 10);
  const yLabelText = t(visual.yLabel || '', script);
  const hiCat = Number.isInteger(visual.highlightCategoryIndex) ? visual.highlightCategoryIndex : -1;

  const width = 440;
  const height = 250;
  const plotLeft = 56;
  const plotRight = 418;
  const plotTop = 28;
  const plotBottom = 204;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const baseAria = t(UI_STRINGS.practice.dataVisualAria, script);
  const ariaLabel = titleText
    ? `${baseAria}: ${t('uporedni stubičasti dijagram', script)} — ${titleText}.`
    : `${baseAria}: ${t('uporedni stubičasti dijagram', script)}.`;
  const svg = createPaperSvg(width, height, 'practice-data-svg', ariaLabel);
  const fillForCategory = appendCategoryPatterns(svg);

  const yFor = (val) => plotBottom - (val / yMax) * plotH;

  // Mreža i podeoci na y-osi (uvek od 0)
  for (let yv = 0; yv <= yMax + 1e-9; yv += yStep) {
    const py = yFor(yv);
    const isZero = yv === 0;
    svg.appendChild(
      svgEl('line', {
        x1: f(plotLeft),
        y1: f(py),
        x2: f(plotRight),
        y2: f(py),
        stroke: isZero ? PALETTE.ink : PALETTE.gridLine,
        'stroke-width': isZero ? 2 : 1.1
      })
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft - 8),
          y: f(py),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
          fill: isZero ? PALETTE.ink : PALETTE.inkMuted,
          'font-family': FONT_MONO,
          'font-size': 11.5,
          'font-weight': 700
        },
        formatNumLabel(yv)
      )
    );
  }

  // Y-osa
  svg.appendChild(
    svgEl('line', {
      x1: f(plotLeft),
      y1: f(plotBottom),
      x2: f(plotLeft),
      y2: f(plotTop - 6),
      stroke: PALETTE.ink,
      'stroke-width': 2,
      'stroke-linecap': 'round'
    })
  );

  if (yLabelText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft + 4),
          y: f(plotTop - 13),
          'text-anchor': 'start',
          fill: PALETTE.inkMuted,
          'font-family': FONT_SANS,
          'font-size': 11,
          'font-weight': 700
        },
        yLabelText
      )
    );
  }

  const catCount = Math.max(1, categories.length);
  const serCount = Math.max(1, series.length);
  const groupSlotW = plotW / catCount;
  const barGap = 5;
  const maxBarsW = Math.min(groupSlotW * 0.68, 66);
  const barW = Math.max(14, (maxBarsW - barGap * (serCount - 1)) / serCount);

  categories.forEach((catLabel, cIdx) => {
    const groupCenterX = plotLeft + groupSlotW * (cIdx + 0.5);
    const totalGroupW = serCount * barW + (serCount - 1) * barGap;
    const startX = groupCenterX - totalGroupW / 2;

    if (showSolution && cIdx === hiCat) {
      svg.appendChild(
        svgEl('rect', {
          x: f(startX - 7),
          y: f(plotTop - 2),
          width: f(totalGroupW + 14),
          height: f(plotH + 4),
          rx: 6,
          fill: PALETTE.greenSoft,
          'fill-opacity': 0.55,
          stroke: PALETTE.green,
          'stroke-width': 1.6,
          'stroke-dasharray': '5 3'
        })
      );
    }

    series.forEach((ser, sIdx) => {
      const val = Math.max(0, Number(ser.values?.[cIdx]) || 0);
      const bx = startX + sIdx * (barW + barGap);
      const topY = yFor(val);
      const bh = Math.max(0, plotBottom - topY);
      const colorIdx = Number.isInteger(ser.colorIndex) ? ser.colorIndex : sIdx;

      svg.appendChild(
        svgEl('rect', {
          x: f(bx),
          y: f(topY),
          width: f(barW),
          height: f(bh),
          fill: fillForCategory(colorIdx),
          stroke: PALETTE.ink,
          'stroke-width': 1.6
        })
      );

      if (showSolution) {
        svg.appendChild(
          svgEl(
            'text',
            {
              x: f(bx + barW / 2),
              y: f(topY - 7),
              'text-anchor': 'middle',
              fill: PALETTE.ink,
              'font-family': FONT_MONO,
              'font-size': 10.5,
              'font-weight': 700
            },
            formatNumLabel(val)
          )
        );
      }
    });

    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(groupCenterX),
          y: f(plotBottom + 20),
          'text-anchor': 'middle',
          fill: showSolution && cIdx === hiCat ? PALETTE.greenDark : PALETTE.ink,
          'font-family': FONT_SANS,
          'font-size': 12,
          'font-weight': showSolution && cIdx === hiCat ? 800 : 700
        },
        t(String(catLabel || ''), script)
      )
    );
  });

  wrap.appendChild(svg);

  // Legenda ispod grafikona (daltonizam-bezbedne oznake c0/c1)
  const legend = h('ul', 'practice-pie-legend');
  series.forEach((ser, sIdx) => {
    const ci = Number.isInteger(ser.colorIndex) ? ser.colorIndex : sIdx;
    const li = h('li', 'practice-pie-legend-item');
    const swatch = h('span', `practice-swatch practice-swatch--c${ci % CATEGORY_COLORS.length}`, { 'aria-hidden': 'true' });
    const label = h('span', 'practice-pie-legend-label');
    label.textContent = t(String(ser.name || ''), script);
    li.append(swatch, label);
    legend.appendChild(li);
  });
  wrap.appendChild(legend);
  return wrap;
}

/* ============================================================================
 * 8. VIŠESTRUKI LINIJSKI DIJAGRAM (data-multi-line — MA.2.5)
 * ============================================================================ */

function buildDataMultiLineVisual(visual, script, showSolution) {
  const wrap = h('div', 'practice-data-visual practice-data-visual--line');
  const titleText = t(visual.title || '', script);
  if (titleText) {
    const titleEl = h('p', 'practice-data-title');
    titleEl.textContent = titleText;
    wrap.appendChild(titleEl);
  }

  const xLabels = Array.isArray(visual.xLabels) ? visual.xLabels : [];
  const series = Array.isArray(visual.series) ? visual.series : [];
  const yMin = Number.isFinite(Number(visual.yMin)) ? Number(visual.yMin) : 0;
  const yMax = Math.max(yMin + 5, Number(visual.yMax) || 40);
  const yStep = Math.max(1, Number(visual.yStep) || 10);
  const yLabelText = t(visual.yLabel || '', script);
  const hiIdx = Number.isInteger(visual.highlightIndex) ? visual.highlightIndex : -1;

  const width = 440;
  const height = 250;
  const plotLeft = 56;
  const plotRight = 416;
  const plotTop = 28;
  const plotBottom = 204;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const baseAria = t(UI_STRINGS.practice.dataVisualAria, script);
  const ariaLabel = titleText
    ? `${baseAria}: ${t('višestruki linijski dijagram', script)} — ${titleText}.`
    : `${baseAria}: ${t('višestruki linijski dijagram', script)}.`;
  const svg = createPaperSvg(width, height, 'practice-data-svg', ariaLabel);

  const yFor = (val) => plotBottom - ((val - yMin) / (yMax - yMin || 1)) * plotH;
  const count = Math.max(1, xLabels.length);
  const xFor = (idx) => (count === 1 ? plotLeft + plotW / 2 : plotLeft + 24 + ((plotW - 48) * idx) / (count - 1));

  // Horizontalna mreža + y-osa
  for (let yv = yMin; yv <= yMax + 1e-9; yv += yStep) {
    const py = yFor(yv);
    const isBottom = yv === yMin;
    svg.appendChild(
      svgEl('line', {
        x1: f(plotLeft),
        y1: f(py),
        x2: f(plotRight),
        y2: f(py),
        stroke: isBottom ? PALETTE.ink : PALETTE.gridLine,
        'stroke-width': isBottom ? 2 : 1.1
      })
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft - 8),
          y: f(py),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
          fill: isBottom ? PALETTE.ink : PALETTE.inkMuted,
          'font-family': FONT_MONO,
          'font-size': 11.5,
          'font-weight': 700
        },
        formatNumLabel(yv)
      )
    );
  }

  // Vertikalne tanke vodilje + x-labele
  xLabels.forEach((lbl, idx) => {
    const px = xFor(idx);
    const isHi = showSolution && idx === hiIdx;
    svg.appendChild(
      svgEl('line', {
        x1: f(px),
        y1: f(plotTop),
        x2: f(px),
        y2: f(plotBottom),
        stroke: isHi ? PALETTE.green : PALETTE.gridLine,
        'stroke-width': isHi ? 2 : 1,
        'stroke-dasharray': isHi ? '5 3' : '3 4'
      })
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(px),
          y: f(plotBottom + 20),
          'text-anchor': 'middle',
          fill: isHi ? PALETTE.greenDark : PALETTE.ink,
          'font-family': FONT_SANS,
          'font-size': 12,
          'font-weight': isHi ? 800 : 700
        },
        t(String(lbl || ''), script)
      )
    );
  });

  // Y-osa
  svg.appendChild(
    svgEl('line', {
      x1: f(plotLeft),
      y1: f(plotBottom),
      x2: f(plotLeft),
      y2: f(plotTop - 6),
      stroke: PALETTE.ink,
      'stroke-width': 2,
      'stroke-linecap': 'round'
    })
  );

  if (yLabelText) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: f(plotLeft + 4),
          y: f(plotTop - 13),
          'text-anchor': 'start',
          fill: PALETTE.inkMuted,
          'font-family': FONT_SANS,
          'font-size': 11,
          'font-weight': 700
        },
        yLabelText
      )
    );
  }

  // Nacrtaj serije (serija 0: puna linija + kružići; serija 1: isprekidana linija + kvadratići)
  series.forEach((ser, sIdx) => {
    const ci = Number.isInteger(ser.colorIndex) ? ser.colorIndex : sIdx;
    const strokeCol = CATEGORY_COLORS[ci % CATEGORY_COLORS.length].fill;
    const vals = Array.isArray(ser.values) ? ser.values : [];
    const pts = vals.map((v, idx) => ({ x: xFor(idx), y: yFor(Number(v) || 0), val: Number(v) || 0 }));

    if (pts.length > 1) {
      svg.appendChild(
        svgEl('polyline', {
          points: pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' '),
          fill: 'none',
          stroke: strokeCol,
          'stroke-width': 2.8,
          'stroke-dasharray': sIdx === 1 ? '8 5' : null,
          'stroke-linejoin': 'round',
          'stroke-linecap': 'round'
        })
      );
    }

    pts.forEach((p, idx) => {
      if (sIdx === 0) {
        svg.appendChild(
          svgEl('circle', {
            cx: f(p.x),
            cy: f(p.y),
            r: 5.5,
            fill: strokeCol,
            stroke: PALETTE.paper,
            'stroke-width': 2
          })
        );
      } else {
        svg.appendChild(
          svgEl('rect', {
            x: f(p.x - 5),
            y: f(p.y - 5),
            width: 10,
            height: 10,
            rx: 1.5,
            fill: strokeCol,
            stroke: PALETTE.paper,
            'stroke-width': 1.8
          })
        );
      }
      if (showSolution && idx === hiIdx && sIdx === 0) {
        svg.appendChild(
          svgEl('circle', {
            cx: f(p.x),
            cy: f(p.y),
            r: 11,
            fill: 'none',
            stroke: PALETTE.green,
            'stroke-width': 2.4
          })
        );
      }
    });
  });

  wrap.appendChild(svg);

  // Legenda
  const legend = h('ul', 'practice-pie-legend');
  series.forEach((ser, sIdx) => {
    const ci = Number.isInteger(ser.colorIndex) ? ser.colorIndex : sIdx;
    const li = h('li', 'practice-pie-legend-item');
    const swatch = h(
      'span',
      `practice-swatch practice-swatch--c${ci % CATEGORY_COLORS.length}${sIdx === 0 ? ' practice-swatch--round' : ''}`,
      { 'aria-hidden': 'true' }
    );
    const label = h('span', 'practice-pie-legend-label');
    label.textContent = t(String(ser.name || ''), script);
    li.append(swatch, label);
    legend.appendChild(li);
  });
  wrap.appendChild(legend);
  return wrap;
}

/* ============================================================================
 * GLAVNI EXPORT
 * ============================================================================ */

/**
 * Gradi bezbedan DOM kontejner `<div class="practice-data-visual">` za svih 8 `data-*` tipova (MA.1.5 + MA.2.5).
 */
export function buildDataVisualElement(visual, script = 'latn', showSolution = false) {
  if (!visual || typeof visual !== 'object') return null;

  switch (visual.type) {
    case 'data-table':
      return buildDataTableVisual(visual, script, showSolution);
    case 'data-bar':
      return buildDataBarVisual(visual, script, showSolution);
    case 'data-line':
      return buildDataLineVisual(visual, script, showSolution);
    case 'data-pie':
      return buildDataPieVisual(visual, script, showSolution);
    case 'data-match-bars':
      return buildDataMatchBarsVisual(visual, script, showSolution);
    case 'data-match-pies':
      return buildDataMatchPiesVisual(visual, script, showSolution);
    case 'data-grouped-bar':
      return buildDataGroupedBarVisual(visual, script, showSolution);
    case 'data-multi-line':
      return buildDataMultiLineVisual(visual, script, showSolution);
    default:
      return null;
  }
}
