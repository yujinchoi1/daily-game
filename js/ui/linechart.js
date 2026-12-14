// linechart.js: a small progress chart drawn as SVG, with no chart library.
//
// It shows one thing measured again and again (a score per round, a time per puzzle):
//   - a grey dot for each individual result
//   - a coloured line for the rolling average, which is the trend to watch
//   - an optional dashed line for a reference value such as the personal best
// Pointing at the chart (or focusing it and using the arrow keys) shows the exact numbers.

import { el } from './dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Like el(), but for SVG elements, which need a namespace. */
function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

/**
 * Choose round numbers for the vertical axis.
 *   niceScale(23, 41)  ->  { min: 20, max: 45, ticks: [20, 25, 30, 35, 40, 45] }
 * wholeNumbers stops the steps going below 1 (a score of 2.5 makes no sense).
 */
export function niceScale(low, high, { wholeNumbers = false, target = 4 } = {}) {
  if (low === high) { low -= 1; high += 1; }
  const rough = (high - low) / target;
  const power = 10 ** Math.floor(Math.log10(rough));
  let step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough);
  if (wholeNumbers) step = Math.max(1, step);

  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  const ticks = [];
  for (let i = 0; min + i * step <= max + step / 1000; i++) {
    ticks.push(Number((min + i * step).toFixed(6)));
  }
  return { min, max, ticks };
}

const HEIGHT = 200;
const MARGIN = { top: 12, right: 10, bottom: 26, left: 36 };

/**
 * Build a chart.
 *   points:     [{ value, smooth, label }] oldest first. "smooth" is the rolling average
 *               at that point; "label" is shown in the tooltip (e.g. the date).
 *   valueName:  what a dot is, e.g. 'Score'
 *   smoothName: what the line is, e.g. 'Average of last 5'
 *   reference:  optional { value, label }, e.g. { value: 42, label: 'Best 42' }
 *   startLabel, endLabel: captions under the left and right ends of the chart
 *   format:     turns a number into text for the tooltip
 *   tickFormat: turns a number into text for the labels down the left side
 *   summary:    one sentence describing the chart, for screen readers
 * Returns the element to put on the page.
 */
export function lineChart({
  points, valueName, smoothName, reference = null, startLabel = '', endLabel = '',
  format = (n) => String(Math.round(n * 10) / 10), tickFormat = String, wholeNumbers = false, summary = '',
}) {
  const plot = el('div', { class: 'chart-plot' });
  const tip = el('div', { class: 'chart-tip', role: 'status', hidden: true });

  const figure = el('figure', { class: 'chart' },
    // The legend says what each mark means, so colour is never the only clue.
    el('div', { class: 'chart-legend' },
      el('span', {}, el('span', { class: 'swatch swatch-dot' }), valueName),
      el('span', {}, el('span', { class: 'swatch swatch-line' }), smoothName),
      // The reference line is named here rather than on the plot, where its label
      // could sit on top of the data.
      reference ? el('span', {}, el('span', { class: 'swatch swatch-dash' }), reference.label) : null,
    ),
    plot,
  );

  let selected = null;       // index of the point being inspected
  let layout = null;         // positions worked out by draw(), reused by the pointer code

  function draw(width) {
    const all = points.flatMap((p) => [p.value, p.smooth]);
    if (reference) all.push(reference.value);
    const scale = niceScale(Math.min(...all), Math.max(...all), { wholeNumbers });

    // The left margin grows with the longest label, so "14:00" fits as well as "40".
    const longest = Math.max(...scale.ticks.map((tick) => tickFormat(tick).length));
    const left = Math.max(MARGIN.left, 16 + longest * 6.5);
    const right = width - MARGIN.right;
    const top = MARGIN.top;
    const bottom = HEIGHT - MARGIN.bottom;

    // Turn a point number / a value into pixel positions.
    const x = (i) => (points.length === 1 ? (left + right) / 2 : left + (i / (points.length - 1)) * (right - left));
    const y = (value) => bottom - ((value - scale.min) / (scale.max - scale.min)) * (bottom - top);
    layout = { x, y, left, right, top, bottom, width };

    const root = svg('svg', {
      class: 'chart-svg', width, height: HEIGHT, viewBox: `0 0 ${width} ${HEIGHT}`,
      role: 'img', 'aria-label': summary, tabindex: 0,
    });

    // Gridlines and their numbers: quiet, so the data stands out.
    for (const tick of scale.ticks) {
      root.append(
        svg('line', { class: 'chart-grid', x1: left, x2: right, y1: y(tick), y2: y(tick) }),
        svg('text', { class: 'chart-tick', x: left - 8, y: y(tick), 'text-anchor': 'end', 'dominant-baseline': 'middle' }, tickFormat(tick)),
      );
    }

    // Captions under the two ends.
    if (points.length === 1) {
      root.append(svg('text', { class: 'chart-tick', x: (left + right) / 2, y: HEIGHT - 6, 'text-anchor': 'middle' }, endLabel));
    } else {
      root.append(
        svg('text', { class: 'chart-tick', x: left, y: HEIGHT - 6, 'text-anchor': 'start' }, startLabel),
        svg('text', { class: 'chart-tick', x: right, y: HEIGHT - 6, 'text-anchor': 'end' }, endLabel),
      );
    }

    // Reference line (e.g. personal best): dashed, right across the plot.
    if (reference) {
      root.append(svg('line', {
        class: 'chart-reference', x1: left, x2: right, y1: y(reference.value), y2: y(reference.value),
      }));
    }

    // One dot per result. They shrink when there are many, so they do not merge into a blob.
    const radius = points.length > 60 ? 2 : points.length > 30 ? 3 : 4;
    points.forEach((p, i) => {
      root.append(svg('circle', { class: 'chart-dot', cx: x(i), cy: y(p.value), r: radius }));
    });

    // The rolling average, drawn on top.
    if (points.length > 1) {
      const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.smooth).toFixed(1)}`).join(' ');
      root.append(svg('path', { class: 'chart-line', d: path }));
    }
    const last = points.length - 1;
    root.append(svg('circle', { class: 'chart-end', cx: x(last), cy: y(points[last].smooth), r: 4 }));

    // Marks for the point being inspected; hidden until something is selected.
    const crosshair = svg('line', { class: 'chart-crosshair', y1: top, y2: bottom, visibility: 'hidden' });
    const marker = svg('circle', { class: 'chart-marker', r: 5, visibility: 'hidden' });
    root.append(crosshair, marker);
    layout.crosshair = crosshair;
    layout.marker = marker;

    // Pointer: find the nearest point to the finger or mouse, left to right.
    const nearest = (event) => {
      const box = root.getBoundingClientRect();
      const ratio = (event.clientX - box.left - left) / Math.max(1, right - left);
      return Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1))));
    };
    root.addEventListener('pointermove', (event) => select(nearest(event)));
    root.addEventListener('pointerdown', (event) => select(nearest(event)));
    root.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') select(null);
    });

    // Keyboard: focus the chart, then step through the points with the arrow keys.
    root.addEventListener('focus', () => { if (selected === null) select(points.length - 1); });
    root.addEventListener('blur', () => select(null));
    root.addEventListener('keydown', (event) => {
      const current = selected ?? points.length - 1;
      const moves = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: points.length - 1 };
      if (!(event.key in moves)) return;
      event.preventDefault();
      select(Math.min(points.length - 1, Math.max(0, moves[event.key])));
    });

    plot.replaceChildren(root, tip);
    select(selected);
  }

  /** Show the tooltip for one point, or hide it (index null). */
  function select(index) {
    selected = index;
    if (!layout) return;
    const { crosshair, marker, x, y, width } = layout;

    if (index === null) {
      crosshair.setAttribute('visibility', 'hidden');
      marker.setAttribute('visibility', 'hidden');
      tip.hidden = true;
      return;
    }

    const point = points[index];
    const px = x(index);
    crosshair.setAttribute('x1', px);
    crosshair.setAttribute('x2', px);
    crosshair.setAttribute('visibility', 'visible');
    marker.setAttribute('cx', px);
    marker.setAttribute('cy', y(point.value));
    marker.setAttribute('visibility', 'visible');

    // Values first and bold, names after: the reader already knows what the lines are.
    tip.replaceChildren(
      el('div', { class: 'chart-tip-title' }, point.label),
      el('div', {}, el('span', { class: 'swatch swatch-dot' }), el('strong', {}, format(point.value)), ` ${valueName}`),
      el('div', {}, el('span', { class: 'swatch swatch-line' }), el('strong', {}, format(point.smooth)), ` ${smoothName}`),
    );
    tip.hidden = false;
    // Put the tooltip on whichever side of the crosshair has more room.
    const onLeft = px > width / 2;
    tip.style.left = onLeft ? '' : `${px + 10}px`;
    tip.style.right = onLeft ? `${width - px + 10}px` : '';
  }

  // Draw at the real width of the page, and again whenever that width changes
  // (for example when the phone is turned sideways).
  new ResizeObserver(([entry]) => {
    const width = Math.floor(entry.contentRect.width);
    if (width > 0 && width !== layout?.width) draw(width);
  }).observe(plot);

  return figure;
}
