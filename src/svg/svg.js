/** @typedef {import('../core/vector.js').Vec2} Vec2 */

/** Escape XML text and attribute content, including quotes. */
export function escapeXml(/** @type {unknown} */ value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  })[character]);
}

/** Stable compact number formatting for reproducible SVG output. */
export function formatNumber(/** @type {number} */ value, /** @type {number} */ precision = 2) {
  if (!Number.isFinite(value)) throw new TypeError('SVG coordinates must be finite numbers.');
  const rounded = Number(value.toFixed(precision));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** @param {Record<string, string | number | undefined | null | false>} attributes */
export function formatAttributes(attributes) {
  return Object.entries(attributes)
    .filter(([, value]) => value !== undefined && value !== null && value !== false)
    .map(([name, value]) => ` ${name}="${escapeXml(typeof value === 'number' ? formatNumber(value) : value)}"`)
    .join('');
}

/** Internal XML element builder. Element content is trusted, attribute values are escaped. */
export function element(
  /** @type {string} */ name,
  /** @type {Record<string, string | number | undefined | null | false>} */ attributes = {},
  /** @type {string | null} */ content = null,
) {
  const attrs = formatAttributes(attributes);
  return content === null ? `<${name}${attrs}/>` : `<${name}${attrs}>${content}</${name}>`;
}

/** @param {Vec2[]} points @param {boolean} [close] */
export function pathFromPoints(points, close = false) {
  if (points.length === 0) return '';
  const commands = [`M${formatNumber(points[0].x)} ${formatNumber(points[0].y)}`];
  for (let index = 1; index < points.length; index += 1) {
    commands.push(`L${formatNumber(points[index].x)} ${formatNumber(points[index].y)}`);
  }
  if (close) commands.push('Z');
  return commands.join(' ');
}

/** Convert a polyline to a Catmull-Rom-derived cubic Bézier path. */
export function smoothPath(/** @type {Vec2[]} */ points, /** @type {number} */ tension = 1) {
  if (points.length < 3) return pathFromPoints(points);
  const commands = [`M${formatNumber(points[0].x)} ${formatNumber(points[0].y)}`];
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    const c1 = { x: p1.x + ((p2.x - p0.x) * tension) / 6, y: p1.y + ((p2.y - p0.y) * tension) / 6 };
    const c2 = { x: p2.x - ((p3.x - p1.x) * tension) / 6, y: p2.y - ((p3.y - p1.y) * tension) / 6 };
    commands.push(`C${formatNumber(c1.x)} ${formatNumber(c1.y)} ${formatNumber(c2.x)} ${formatNumber(c2.y)} ${formatNumber(p2.x)} ${formatNumber(p2.y)}`);
  }
  return commands.join(' ');
}

/** @param {Vec2} center @param {number} radius @param {Record<string, string | number>} [attributes] */
export const circle = (center, radius, attributes = {}) => element('circle', { cx: center.x, cy: center.y, r: radius, ...attributes });
/** @param {Record<string, string | number>} attributes */
export const path = (attributes) => element('path', attributes);
/** @param {Vec2[]} points @param {Record<string, string | number>} [attributes] */
export const polygon = (points, attributes = {}) => element('polygon', {
  points: points.map((point) => `${formatNumber(point.x)},${formatNumber(point.y)}`).join(' '),
  ...attributes,
});
/** @param {string} content @param {Record<string, string | number>} [attributes] */
export const group = (content, attributes = {}) => element('g', attributes, content);

/**
 * Build a complete accessible SVG document. No timestamps or runtime-specific data.
 * @param {object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {string} options.title
 * @param {string} options.description
 * @param {string} options.background
 * @param {string} options.content
 */
export function svgDocument({ width, height, title, description, background, content }) {
  const body = [
    element('title', { id: 'title' }, escapeXml(title)),
    element('desc', { id: 'description' }, escapeXml(description)),
    element('rect', { width, height, fill: background }),
    content,
  ].join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${formatNumber(width)}" height="${formatNumber(height)}" viewBox="0 0 ${formatNumber(width)} ${formatNumber(height)}" role="img" aria-labelledby="title description">\n${body}\n</svg>\n`;
}
