import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeXml, formatNumber, marchingSquares, pathFromPoints, pointInPolygon, recipeInfo,
  recipes, renderRecipe, smoothPath, svgDocument, voronoiCells,
} from '../src/index.js';

function assertBalancedSvg(svg) {
  assert.match(svg, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<svg /);
  assert.match(svg, /<\/svg>\n$/);
  assert.doesNotMatch(svg, /&(?!amp;|lt;|gt;|quot;|apos;|#\d+;)/);
  const stack = [];
  const tokens = svg.replace(/^<\?xml[^?]+\?>/, '').matchAll(/<([^>]+)>/g);
  for (const token of tokens) {
    const value = token[1];
    if (value.startsWith('/')) {
      assert.equal(stack.pop(), value.slice(1).trim());
    } else if (!value.endsWith('/')) {
      const name = value.split(/\s/, 1)[0];
      stack.push(name);
    }
  }
  assert.deepEqual(stack, []);
}

test('XML escaping protects text and attribute contexts', () => {
  assert.equal(escapeXml(`<art a="b">Tom & 'Ada'</art>`), '&lt;art a=&quot;b&quot;&gt;Tom &amp; &apos;Ada&apos;&lt;/art&gt;');
  assert.equal(formatNumber(-0.0001), '0');
  assert.throws(() => formatNumber(Infinity), /finite/);
  const svg = svgDocument({
    width: 100,
    height: 80,
    title: 'A <title> & "friends"',
    description: 'Safe </desc><script>alert(1)</script>',
    background: 'red" onload="alert(1)',
    content: '<g id="safe"/>',
  });
  assertBalancedSvg(svg);
  assert.doesNotMatch(svg, /<script>/);
  assert.match(svg, /&lt;title&gt;/);
  assert.match(svg, /&quot; onload=&quot;/);
});

test('path serialization emits lines, closed paths and cubic curves', () => {
  const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  assert.equal(pathFromPoints(points, true), 'M0 0 L10 0 L10 10 Z');
  assert.match(smoothPath(points), /^M0 0 C/);
  assert.equal(pathFromPoints([]), '');
});

test('marching squares finds the analytic vertical midline', () => {
  const [level] = marchingSquares({ field: (point) => point.x / 100, width: 100, height: 60, columns: 10, rows: 6, levels: [0.5] });
  assert.ok(level.segments.length > 0);
  for (const [a, b] of level.segments) {
    assert.ok(Math.abs(a.x - 50) < 1e-9);
    assert.ok(Math.abs(b.x - 50) < 1e-9);
  }
});

test('bounded Voronoi cells contain their sites and respect bisectors', () => {
  const cells = voronoiCells([{ x: 25, y: 30 }, { x: 75, y: 30 }], { x: 0, y: 0, width: 100, height: 60 });
  assert.equal(cells.length, 2);
  for (const cell of cells) {
    assert.equal(pointInPolygon(cell.site, cell.polygon), true);
    assert.ok(cell.polygon.every((point) => point.x >= 0 && point.x <= 100 && point.y >= 0 && point.y <= 60));
  }
  assert.ok(cells[0].polygon.every((point) => point.x <= 50 + 1e-8));
  assert.ok(cells[1].polygon.every((point) => point.x >= 50 - 1e-8));
});

for (const [name, recipe] of Object.entries(recipes)) {
  test(`${name}: same seed is byte-identical, different seed varies, SVG is structured`, () => {
    const options = { width: 240, height: 160, seed: 'repeat-me', density: 0.5 };
    const first = recipe(options);
    const second = recipe(options);
    const varied = recipe({ ...options, seed: 'new-seed' });
    assert.equal(first, second);
    assert.notEqual(first, varied);
    assertBalancedSvg(first);
    assert.match(first, /<svg[^>]+width="240" height="160" viewBox="0 0 240 160"/);
    assert.ok(first.includes('<path') || first.includes('<polygon'));
    const drawingElements = first.match(/<(path|circle|polygon)/g) ?? [];
    assert.ok(drawingElements.length >= 1, `${name} output should contain visible artwork`);
  });
}

test('recipe metadata, registry errors and safe seed labels are exposed', () => {
  assert.deepEqual(Object.keys(recipeInfo), ['flux', 'contours', 'mosaic', 'constellation']);
  assert.equal(renderRecipe('mosaic', { seed: 'registry' }), recipes.mosaic({ seed: 'registry' }));
  const escaped = renderRecipe('mosaic', { width: 100, height: 100, seed: '</title><script>&' });
  assertBalancedSvg(escaped);
  assert.doesNotMatch(escaped, /<script>/);
  for (const recipe of Object.values(recipes)) {
    const tiny = recipe({ width: 32, height: 32, seed: 'tiny' });
    assertBalancedSvg(tiny);
    assert.match(tiny, /<(path|circle|polygon)/);
    assert.doesNotMatch(tiny, /NaN|Infinity/);
  }
  assert.throws(() => renderRecipe('unknown'), /Available recipes/);
  assert.throws(() => recipes.flux({ width: 20 }), /Width/);
  assert.throws(() => recipes.flux({ density: 9 }), /Density/);
  assert.throws(() => recipes.flux({ palette: 'not-a-palette' }), /Available palettes/);
});
