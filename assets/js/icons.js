/**
 * Ručno crtane inline SVG ilustracije i ikonice za MalaMatura.
 * Sve SVG elemente gradi sigurno preko document.createElementNS (bez sirove HTML injekcije).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of children) {
    if (typeof child === 'string') {
      node.appendChild(document.createTextNode(child));
    } else if (child) {
      node.appendChild(child);
    }
  }
  return node;
}

function makeSvg(viewBox, className = '', children = []) {
  return el(
    'svg',
    {
      viewBox,
      class: className,
      'aria-hidden': 'true',
      focusable: 'false'
    },
    children
  );
}

/**
 * 5 autentičnih školskih/risograf ilustracija za 5 ZVKOV oblasti.
 */
export function createDomainIllustration(iconName, className = 'domain-svg') {
  switch (iconName) {
    case 'numbers':
      return makeSvg('0 0 64 64', className, [
        // Risograph soft accent block
        el('rect', { x: 8, y: 10, width: 48, height: 44, rx: 8, fill: 'var(--domain-soft, #E6F0FF)', stroke: '#182026', 'stroke-width': 2.2 }),
        // Number line
        el('line', { x1: 14, y1: 42, x2: 50, y2: 42, stroke: '#182026', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
        el('polyline', { points: '46,38 51,42 46,46', fill: 'none', stroke: '#182026', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        // Ticks on number line
        el('line', { x1: 20, y1: 39, x2: 20, y2: 45, stroke: '#182026', 'stroke-width': 2 }),
        el('line', { x1: 31, y1: 38, x2: 31, y2: 46, stroke: 'var(--domain-accent, #1D56B8)', 'stroke-width': 2.6 }),
        el('line', { x1: 42, y1: 39, x2: 42, y2: 45, stroke: '#182026', 'stroke-width': 2 }),
        el('circle', { cx: 31, cy: 42, r: 3.2, fill: 'var(--domain-accent, #1D56B8)', stroke: '#182026', 'stroke-width': 1.6 }),
        // Square root symbol
        el('polyline', { points: '15,24 18,24 21,31 25,18 33,18', fill: 'none', stroke: 'var(--domain-accent, #1D56B8)', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        // Fraction bar and dots
        el('line', { x1: 38, y1: 25, x2: 50, y2: 25, stroke: '#182026', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
        el('circle', { cx: 44, cy: 19, r: 2.5, fill: 'var(--domain-accent, #1D56B8)' }),
        el('circle', { cx: 44, cy: 31, r: 2.5, fill: '#182026' })
      ]);

    case 'algebra':
      return makeSvg('0 0 64 64', className, [
        el('rect', { x: 8, y: 10, width: 48, height: 44, rx: 8, fill: 'var(--domain-soft, #FCEAE6)', stroke: '#182026', 'stroke-width': 2.2 }),
        // Coordinate axes
        el('line', { x1: 15, y1: 44, x2: 50, y2: 44, stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('line', { x1: 22, y1: 49, x2: 22, y2: 15, stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('polyline', { points: '19,18 22,14 25,18', fill: 'none', stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        el('polyline', { points: '47,41 51,44 47,47', fill: 'none', stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        // Linear function line y = kx + n
        el('line', { x1: 15, y1: 48, x2: 48, y2: 20, stroke: 'var(--domain-accent, #C8432E)', 'stroke-width': 2.8, 'stroke-linecap': 'round' }),
        // Intercept dots
        el('circle', { cx: 22, cy: 42, r: 3, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 2 }),
        el('circle', { cx: 38, cy: 28.5, r: 3.3, fill: 'var(--domain-accent, #C8432E)', stroke: '#182026', 'stroke-width': 1.8 }),
        // Hand-drawn x symbol
        el('line', { x1: 42, y1: 35, x2: 48, y2: 41, stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('line', { x1: 48, y1: 35, x2: 42, y2: 41, stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round' })
      ]);

    case 'geometry':
      return makeSvg('0 0 64 64', className, [
        el('rect', { x: 8, y: 10, width: 48, height: 44, rx: 8, fill: 'var(--domain-soft, #E3F5EE)', stroke: '#182026', 'stroke-width': 2.2 }),
        // Right triangle
        el('polygon', { points: '16,47 47,47 16,18', fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 2.3, 'stroke-linejoin': 'round' }),
        // Colored inner triangle accent
        el('polygon', { points: '16,47 34,47 16,30', fill: 'var(--domain-accent, #1A7557)', opacity: '0.28' }),
        // Right angle square + dot
        el('polyline', { points: '16,39 24,39 24,47', fill: 'none', stroke: '#182026', 'stroke-width': 2 }),
        el('circle', { cx: 20, cy: 43, r: 1.5, fill: '#182026' }),
        // Compass arc
        el('path', { d: 'M33 21 A14 14 0 0 1 48 35', fill: 'none', stroke: 'var(--domain-accent, #1A7557)', 'stroke-width': 2.4, 'stroke-dasharray': '3.5 3', 'stroke-linecap': 'round' }),
        el('circle', { cx: 46, cy: 20, r: 3, fill: 'var(--domain-accent, #1A7557)', stroke: '#182026', 'stroke-width': 1.8 })
      ]);

    case 'measurement':
      return makeSvg('0 0 64 64', className, [
        el('rect', { x: 8, y: 10, width: 48, height: 44, rx: 8, fill: 'var(--domain-soft, #FDF1DC)', stroke: '#182026', 'stroke-width': 2.2 }),
        // 3D Cube / prism
        el('rect', { x: 15, y: 24, width: 17, height: 17, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }),
        el('polygon', { points: '15,24 22,17 39,17 32,24', fill: 'var(--domain-accent, #D98218)', stroke: '#182026', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }),
        el('polygon', { points: '32,24 39,17 39,34 32,41', fill: '#F2EBDC', stroke: '#182026', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }),
        // Ruler strip along bottom
        el('rect', { x: 14, y: 45, width: 36, height: 6, rx: 1.5, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 1.9 }),
        el('line', { x1: 21, y1: 45, x2: 21, y2: 49, stroke: '#182026', 'stroke-width': 1.7 }),
        el('line', { x1: 28, y1: 45, x2: 28, y2: 50, stroke: '#182026', 'stroke-width': 1.7 }),
        el('line', { x1: 35, y1: 45, x2: 35, y2: 49, stroke: '#182026', 'stroke-width': 1.7 }),
        el('line', { x1: 42, y1: 45, x2: 42, y2: 50, stroke: '#182026', 'stroke-width': 1.7 }),
        // Vertical measure arrow on right
        el('line', { x1: 46, y1: 18, x2: 46, y2: 40, stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('line', { x1: 43, y1: 18, x2: 49, y2: 18, stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('line', { x1: 43, y1: 40, x2: 49, y2: 40, stroke: '#182026', 'stroke-width': 2, 'stroke-linecap': 'round' })
      ]);

    case 'data':
    default:
      return makeSvg('0 0 64 64', className, [
        el('rect', { x: 8, y: 10, width: 48, height: 44, rx: 8, fill: 'var(--domain-soft, #F2E9F9)', stroke: '#182026', 'stroke-width': 2.2 }),
        // Bar chart columns
        el('rect', { x: 16, y: 34, width: 7, height: 14, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 2 }),
        el('rect', { x: 26, y: 26, width: 7, height: 22, fill: 'var(--domain-accent, #6D3B8E)', stroke: '#182026', 'stroke-width': 2 }),
        el('rect', { x: 36, y: 30, width: 7, height: 18, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 2 }),
        // Baseline
        el('line', { x1: 13, y1: 48, x2: 51, y2: 48, stroke: '#182026', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
        // Pie chart accent in top right
        el('circle', { cx: 45, cy: 21, r: 7, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 2 }),
        el('path', { d: 'M45 21 L45 14 A7 7 0 0 1 51.5 23.8 Z', fill: 'var(--domain-accent, #6D3B8E)', stroke: '#182026', 'stroke-width': 1.6, 'stroke-linejoin': 'round' })
      ]);
  }
}

/**
 * 1, 2 ili 3 stepenika za nivo postignuća (uvek uz boju za pristupačnost).
 */
export function createLevelStepsIcon(steps = 1, className = 'level-steps-svg') {
  const filled1 = steps >= 1 ? 'currentColor' : 'none';
  const filled2 = steps >= 2 ? 'currentColor' : 'none';
  const filled3 = steps >= 3 ? 'currentColor' : 'none';

  return makeSvg('0 0 24 20', className, [
    el('rect', { x: 2, y: 12, width: 5, height: 6, rx: 1, fill: filled1, stroke: 'currentColor', 'stroke-width': 1.8 }),
    el('rect', { x: 9.5, y: 8, width: 5, height: 10, rx: 1, fill: filled2, stroke: 'currentColor', 'stroke-width': 1.8 }),
    el('rect', { x: 17, y: 3, width: 5, height: 15, rx: 1, fill: filled3, stroke: 'currentColor', 'stroke-width': 1.8 })
  ]);
}

/**
 * Status ikonica za ček-listu teme (todo / practicing / mastered).
 */
export function createStatusIcon(status = 'todo', className = 'status-svg') {
  if (status === 'mastered') {
    return makeSvg('0 0 20 20', className, [
      el('circle', { cx: 10, cy: 10, r: 8, fill: '#1C7C54', stroke: '#182026', 'stroke-width': 1.8 }),
      el('polyline', {
        points: '6.2,10.3 8.8,12.9 14,7.3',
        fill: 'none',
        stroke: '#FFFDF8',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    ]);
  }

  if (status === 'practicing') {
    return makeSvg('0 0 20 20', className, [
      el('circle', { cx: 10, cy: 10, r: 8, fill: '#FEF0C7', stroke: '#182026', 'stroke-width': 1.8 }),
      el('path', { d: 'M10 2 A8 8 0 0 1 10 18 Z', fill: '#D98218' }),
      el('circle', { cx: 10, cy: 10, r: 8, fill: 'none', stroke: '#182026', 'stroke-width': 1.8 })
    ]);
  }

  return makeSvg('0 0 20 20', className, [
    el('circle', { cx: 10, cy: 10, r: 8, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 1.8 })
  ]);
}

/**
 * Male UI ikonice u istom tuš stilu.
 */
export function createUiIcon(name, className = 'ui-svg') {
  switch (name) {
    case 'brand':
      return makeSvg('0 0 32 32', className, [
        el('rect', { x: 4, y: 3, width: 18, height: 24, rx: 3, fill: '#FFFDF8', stroke: '#182026', 'stroke-width': 2.2 }),
        el('line', { x1: 9, y1: 4, x2: 9, y2: 26, stroke: '#C8432E', 'stroke-width': 1.5 }),
        el('line', { x1: 12, y1: 10, x2: 19, y2: 10, stroke: '#182026', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
        el('line', { x1: 12, y1: 15, x2: 18, y2: 15, stroke: '#182026', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
        el('polygon', { points: '15,28 29,28 29,12', fill: '#1A7557', stroke: '#182026', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
        el('polygon', { points: '21,25 26,25 26,19', fill: '#FBF7EE', stroke: '#182026', 'stroke-width': 1.4, 'stroke-linejoin': 'round' })
      ]);

    case 'search':
      return makeSvg('0 0 20 20', className, [
        el('circle', { cx: 9, cy: 9, r: 5.8, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
        el('line', { x1: 13.5, y1: 13.5, x2: 17.5, y2: 17.5, stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' })
      ]);

    case 'close':
      return makeSvg('0 0 20 20', className, [
        el('line', { x1: 5, y1: 5, x2: 15, y2: 15, stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
        el('line', { x1: 15, y1: 5, x2: 5, y2: 15, stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' })
      ]);

    case 'print':
      return makeSvg('0 0 20 20', className, [
        el('path', { d: 'M5 7 V3 H15 V7', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round' }),
        el('rect', { x: 2.5, y: 7, width: 15, height: 7, rx: 1.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9 }),
        el('rect', { x: 5.5, y: 11.5, width: 9, height: 6, fill: '#FFFDF8', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round' })
      ]);

    case 'reset':
      return makeSvg('0 0 20 20', className, [
        el('path', { d: 'M4.2 10 A6 6 0 1 1 6 14.3', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('polyline', { points: '2.5,7.2 4.2,10.5 7.4,8.9', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'arrow-left':
      return makeSvg('0 0 18 18', className, [
        el('line', { x1: 14, y1: 9, x2: 4, y2: 9, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('polyline', { points: '8,5 4,9 8,13', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'arrow-down':
      return makeSvg('0 0 18 18', className, [
        el('line', { x1: 9, y1: 3.5, x2: 9, y2: 14, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('polyline', { points: '5,10.5 9,14.5 13,10.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'clock':
      return makeSvg('0 0 20 20', className, [
        el('circle', { cx: 10, cy: 10, r: 7.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9 }),
        el('polyline', { points: '10,5.5 10,10 13.3,12', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'pencil':
      return makeSvg('0 0 20 20', className, [
        el('path', { d: 'M13.5 3.5 L16.5 6.5 L7 16 L3 17 L4 13 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round' })
      ]);

    case 'note':
      return makeSvg('0 0 20 20', className, [
        el('path', { d: 'M4 3 H16 V13 L12 17 H4 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round' }),
        el('polyline', { points: '12,17 12,13 16,13', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round' })
      ]);

    case 'layers':
      return makeSvg('0 0 20 20', className, [
        el('polygon', { points: '10,3 17.5,7 10,11 2.5,7', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
        el('polyline', { points: '2.5,10.5 10,14.5 17.5,10.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        el('polyline', { points: '2.5,14 10,18 17.5,14', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'grid':
      return makeSvg('0 0 20 20', className, [
        el('rect', { x: 3, y: 3, width: 6, height: 6, rx: 1, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }),
        el('rect', { x: 11, y: 3, width: 6, height: 6, rx: 1, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }),
        el('rect', { x: 3, y: 11, width: 6, height: 6, rx: 1, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }),
        el('rect', { x: 11, y: 11, width: 6, height: 6, rx: 1, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 })
      ]);

    case 'play':
      return makeSvg('0 0 18 18', className, [
        el('polygon', { points: '5,3.5 14.5,9 5,14.5', fill: 'currentColor', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linejoin': 'round' })
      ]);

    case 'hint':
      return makeSvg('0 0 20 20', className, [
        el('path', { d: 'M10 3 A5.2 5.2 0 0 0 6.7 12.2 C7.3 12.8 7.6 13.5 7.6 14.3 H12.4 C12.4 13.5 12.7 12.8 13.3 12.2 A5.2 5.2 0 0 0 10 3 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round' }),
        el('line', { x1: 8, y1: 16.8, x2: 12, y2: 16.8, stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round' })
      ]);

    case 'check':
      return makeSvg('0 0 18 18', className, [
        el('polyline', { points: '3.5,9.5 7.2,13.2 14.5,5.3', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'arrow-right':
      return makeSvg('0 0 18 18', className, [
        el('line', { x1: 3.5, y1: 9, x2: 14, y2: 9, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('polyline', { points: '10,5 14.2,9 10,13', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'soon':
      return makeSvg('0 0 18 18', className, [
        el('rect', { x: 3.5, y: 8, width: 11, height: 7.5, rx: 1.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }),
        el('path', { d: 'M6 8 V5.8 A3 3 0 0 1 12 5.8 V8', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
      ]);

    case 'flag':
      return makeSvg('0 0 18 18', className, [
        el('line', { x1: 4, y1: 2.8, x2: 4, y2: 15.5, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('path', { d: 'M4 3.5 H14 L11.8 6.8 L14 10 H4 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round' })
      ]);

    case 'pause':
      return makeSvg('0 0 18 18', className, [
        el('rect', { x: 4.5, y: 3.5, width: 3.2, height: 11, rx: 1, fill: 'currentColor' }),
        el('rect', { x: 10.3, y: 3.5, width: 3.2, height: 11, rx: 1, fill: 'currentColor' })
      ]);

    case 'calendar':
      return makeSvg('0 0 20 20', className, [
        el('rect', { x: 2.5, y: 4.5, width: 15, height: 13, rx: 2, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round' }),
        el('line', { x1: 2.5, y1: 8.5, x2: 17.5, y2: 8.5, stroke: 'currentColor', 'stroke-width': 1.8 }),
        el('line', { x1: 6.5, y1: 2.5, x2: 6.5, y2: 6, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('line', { x1: 13.5, y1: 2.5, x2: 13.5, y2: 6, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('circle', { cx: 7, cy: 12, r: 1.15, fill: 'currentColor' }),
        el('circle', { cx: 10, cy: 12, r: 1.15, fill: 'currentColor' }),
        el('circle', { cx: 13, cy: 12, r: 1.15, fill: 'currentColor' }),
        el('circle', { cx: 7, cy: 15, r: 1.15, fill: 'currentColor' }),
        el('circle', { cx: 10, cy: 15, r: 1.15, fill: 'currentColor' })
      ]);

    case 'flame':
      return makeSvg('0 0 20 20', className, [
        el('path', {
          d: 'M10.5 2.5 C12.5 5.3 15.2 7.2 15.2 11.2 A5.2 5.2 0 1 1 4.8 11.2 C4.8 8.9 6 7.3 7.3 6.2 C7.3 7.8 8.2 8.7 9 9.1 C8.8 6.4 9.6 4.4 10.5 2.5 Z',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.85,
          'stroke-linejoin': 'round'
        }),
        el('path', {
          d: 'M10 11.2 C11.1 12.4 11.8 13.3 11.8 14.5 A1.8 1.8 0 0 1 8.2 14.5 C8.2 13.3 9 12.3 10 11.2 Z',
          fill: 'currentColor'
        })
      ]);

    case 'star':
      return makeSvg('0 0 20 20', className, [
        el('polygon', {
          points: '10,2.4 12.3,7.1 17.5,7.8 13.7,11.4 14.6,16.6 10,14.1 5.4,16.6 6.3,11.4 2.5,7.8 7.7,7.1',
          fill: 'currentColor',
          stroke: 'currentColor',
          'stroke-width': 1.2,
          'stroke-linejoin': 'round'
        })
      ]);

    case 'trophy':
      return makeSvg('0 0 20 20', className, [
        el('path', { d: 'M6 3.5 H14 V8.2 A4 4 0 0 1 6 8.2 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.85, 'stroke-linejoin': 'round' }),
        el('path', { d: 'M6 5 H3.6 A1.8 1.8 0 0 0 5.4 8.6 H6', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' }),
        el('path', { d: 'M14 5 H16.4 A1.8 1.8 0 0 1 14.6 8.6 H14', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' }),
        el('line', { x1: 10, y1: 12.2, x2: 10, y2: 16, stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round' }),
        el('line', { x1: 6.5, y1: 16.5, x2: 13.5, y2: 16.5, stroke: 'currentColor', 'stroke-width': 2.1, 'stroke-linecap': 'round' })
      ]);

    case 'chevron-left':
      return makeSvg('0 0 18 18', className, [
        el('polyline', { points: '11.5,4.2 6.5,9 11.5,13.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'chevron-right':
      return makeSvg('0 0 18 18', className, [
        el('polyline', { points: '6.5,4.2 11.5,9 6.5,13.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ]);

    case 'compass':
    default:
      return makeSvg('0 0 20 20', className, [
        el('circle', { cx: 10, cy: 4.5, r: 2, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }),
        el('line', { x1: 9, y1: 6.3, x2: 4.5, y2: 17, stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round' }),
        el('line', { x1: 11, y1: 6.3, x2: 15.5, y2: 17, stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round' }),
        el('path', { d: 'M6 12.5 Q10 14.5 14 12.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7 })
      ]);
  }
}
