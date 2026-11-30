# API reference

Tessera is a native ES module. Import every public symbol from `tessera-svg`. Runtime files include JSDoc annotations and `src/index.d.ts` provides handwritten TypeScript declarations.

```js
import * as tessera from 'tessera-svg';
```

## Shared types

```ts
type Seed = string | number;
type Vec2 = { x: number; y: number };
type Bounds = { x: number; y: number; width: number; height: number };
type Palette = {
  name: string;
  background: string;
  ink: string;
  colors: string[];
};
type RecipeOptions = {
  width?: number;
  height?: number;
  seed?: Seed;
  palette?: string | Palette;
  density?: number;
};
type RecipeName = 'flux' | 'contours' | 'mosaic' | 'constellation';
```

## Recipe rendering

### `renderRecipe(name, options?) => string`

Dispatch to a named recipe and return a complete SVG document. An unknown name throws a `RangeError` listing valid recipes.

### `flux(options?)`, `contours(options?)`, `mosaic(options?)`, `constellation(options?)`

Direct recipe functions. Each accepts `RecipeOptions` and returns a string.

### `recipes`

Frozen object mapping every `RecipeName` to its render function.

### `recipeInfo`

Frozen metadata object. Each entry contains `name`, `title`, `description`, `defaultPalette`, and `algorithms`.

### Shared option validation

| Option | Type | Default | Constraint |
| --- | --- | --- | --- |
| `width` | `number` | `1200` | Integer, 32 through 8192 |
| `height` | `number` | `800` | Integer, 32 through 8192 |
| `seed` | `string \| number` | `'tessera'` | Numbers must be finite |
| `palette` | `string \| Palette` | Recipe-specific | Built-in name or valid custom object |
| `density` | `number` | `1` | Finite, 0.25 through 3 |

## Randomness

### `createRng(seed?) => Rng`

Create a deterministic generator. Default seed: `tessera`.

### `hashSeed(seed) => number`

Hash a string or finite number to an unsigned 32-bit integer.

### `class Rng`

| Member | Description |
| --- | --- |
| `next()` | Next number in `[0, 1)` |
| `range(min, max)` | Number in `[min, max)` |
| `integer(min, maxExclusive)` | Integer in `[min, maxExclusive)` |
| `chance(probability = 0.5)` | Boolean Bernoulli sample |
| `pick(items)` | Uniform item from a nonempty array |
| `shuffle(items)` | In-place Fisher-Yates shuffle; returns the same array |
| `fork(label)` | Independent stable child stream without consuming the parent |
| `seed` | Original seed |
| `state` | Current unsigned 32-bit state |

```js
const rng = createRng('edition-7');
const stars = Array.from({ length: 5 }, () => ({
  x: rng.range(0, 800),
  y: rng.range(0, 600),
  r: rng.range(1, 3),
}));
```

## Vectors

All vector functions return new objects unless documented otherwise.

| Function | Result |
| --- | --- |
| `vec(x = 0, y = 0)` | Construct a `Vec2` |
| `add(a, b)` | Component sum |
| `subtract(a, b)` | Component difference |
| `scale(vector, scalar)` | Scalar product |
| `dot(a, b)` | Dot product |
| `cross(a, b)` | Two-dimensional scalar cross product |
| `lengthSquared(vector)` | Squared Euclidean length |
| `magnitude(vector)` | Euclidean length using `Math.hypot` |
| `distanceSquared(a, b)` | Squared point distance |
| `distance(a, b)` | Point distance |
| `normalize(vector, length = 1)` | Rescaled vector, or zero for near-zero input |
| `fromAngle(angle, length = 1)` | Unit or scaled direction from radians |
| `rotate(vector, angle, origin?)` | Rotate around an optional origin |
| `lerpVector(a, b, t)` | Component-wise linear interpolation |
| `equals(a, b, epsilon = 1e-9)` | Distance-based approximate equality |

## Scalar and polygon geometry

| Function | Result |
| --- | --- |
| `clamp(value, min, max)` | Value limited to a closed interval |
| `lerp(a, b, t)` | Scalar interpolation |
| `smoothstep(value)` | Clamped cubic Hermite weight |
| `mapRange(value, inMin, inMax, outMin, outMax)` | Affine range conversion |
| `containsPoint(point, bounds, margin = 0)` | Inclusive rectangular containment |
| `distanceToSegment(point, start, end)` | Minimum point-to-segment distance |
| `pointInPolygon(point, polygon)` | Ray-casting containment predicate |
| `signedPolygonArea(polygon)` | Signed shoelace area |
| `polygonCentroid(polygon)` | Area centroid; average fallback for degenerate polygons |
| `scalePolygon(polygon, center, factor)` | Scale all vertices around a center |
| `rectanglePolygon(bounds)` | Four counterclockwise-in-SVG corner points |
| `clipPolygonHalfPlane(polygon, normal, offset)` | Keep `dot(p, normal) <= offset` |

`mapRange` throws for a zero-length input range. Polygon functions expect at least three vertices except where degenerate handling is explicitly documented.

## Poisson-disc sampling

### `poissonDisc(options) => Vec2[]`

```ts
poissonDisc({
  width: number,
  height: number,
  radius: number,
  seed?: Seed,       // default 'tessera'
  k?: number,        // default 30
  margin?: number,   // default 0
  maxPoints?: number // default Infinity
});
```

Returned points lie inside the margined rectangle and every pair is at least `radius` apart, within floating-point tolerance. `k` must be a positive integer. `maxPoints` stops generation early.

```js
const sites = poissonDisc({
  width: 1000,
  height: 700,
  radius: 45,
  margin: 20,
  seed: 'balanced-sites',
});
```

## Scalar fields, flow fields, and integration

### `createScalarField(options?) => (point) => number`

| Option | Default | Meaning |
| --- | --- | --- |
| `seed` | `tessera` | Lattice hash seed |
| `scale` | `180` | Base feature size in coordinate units |
| `octaves` | `4` | Integer from 1 through 8 |
| `lacunarity` | `2` | Frequency multiplier per octave |
| `gain` | `0.5` | Amplitude multiplier per octave |

The returned smooth value-noise function is approximately bounded to `[-1, 1]`.

### `createFlowField(options?) => (point) => Vec2`

| Option | Default | Meaning |
| --- | --- | --- |
| `seed` | `tessera` | Noise and direction seed |
| `scale` | `240` | Flow feature size |
| `origin` | `{x: 0, y: 0}` | Vortex center |
| `swirl` | `0.25` | Distance-decayed vortex strength |

The returned vectors are normalized.

### `rk4Step(field, point, step) => Vec2`

Advance one fourth-order Runge-Kutta step through a vector field. Negative steps integrate backward. Zero or non-finite steps throw.

### `integrateStreamline(options) => Vec2[]`

```ts
integrateStreamline({
  field: (point: Vec2) => Vec2,
  start: Vec2,
  step?: number,          // default 4
  steps?: number,         // default 100, positive integer
  bounds?: Bounds | null, // default null
  margin?: number,        // default 0
  bidirectional?: boolean,// default false
  accept?: (next, line) => boolean
});
```

The returned line includes the start. Integration stops before a point outside `bounds`, a non-finite point, or a point rejected by `accept`. Bidirectional output joins the reversed backward trace to the forward trace without duplicating the start.

## Collision and spacing

### `class StreamlineGrid`

Construct with `new StreamlineGrid(spacing = 8)`.

| Member | Description |
| --- | --- |
| `hasNearby(point, clearance?)` | Check the spatial hash within a radius |
| `addPoint(point)` | Insert one point |
| `addLine(line)` | Insert a polyline at sub-spacing intervals |
| `isClear(line, clearance?)` | Test line samples against stored geometry |
| `key(point)` | Grid-cell key for diagnostics |
| `spacing` | Configured default clearance |
| `cells` | Underlying `Map<string, Vec2[]>` |

### `distanceToPolyline(point, line) => number`

Return the minimum point-to-segment distance, point distance for a one-point line, or `Infinity` for an empty line.

## Marching squares

### `marchingSquares(options) => Array<{value, segments}>`

```ts
marchingSquares({
  field: (point: Vec2) => number,
  width: number,
  height: number,
  columns?: number, // default 100, minimum 2
  rows?: number,    // default 70, minimum 2
  levels: number[]
});
```

Each returned segment is a `[Vec2, Vec2]` tuple. Segments are independent rather than joined into contour topology. Ambiguous cells use their center average for deterministic pairing.

## Voronoi cells

### `voronoiCells(points, bounds) => Array<{site, polygon}>`

Clip each rectangular cell against every other site's bisector. Cells with fewer than three resulting vertices are omitted. Input sites are not deduplicated; callers should provide distinct points.

## Color

### `palettes`

Frozen record of built-in `Palette` objects: `aurora`, `ember`, `tide`, `orchid`, `solstice`, and `graphite`.

### `resolvePalette(palette = 'aurora') => Palette`

Resolve a case-insensitive built-in name or return a custom palette object with a nonempty `colors` array. Unknown names throw with a list of choices.

### `mixColors(a, b, amount) => string`

Interpolate two six-digit hex colors. Amount is clamped to `[0, 1]` and the result is lowercase `#rrggbb`.

## SVG utilities

### `escapeXml(value) => string`

Escape `&`, `<`, `>`, double quotes, and apostrophes. Suitable for XML text and quoted attribute values.

### `formatNumber(value, precision = 2) => string`

Round a finite number to fixed precision, remove trailing zeros through numeric conversion, and normalize negative zero.

### `pathFromPoints(points, close = false) => string`

Serialize a polyline as SVG `M` and `L` commands, optionally appending `Z`. Empty input returns an empty string.

### `smoothPath(points, tension = 1) => string`

Convert at least three points to a Catmull-Rom-derived cubic Bézier path. Shorter inputs use `pathFromPoints`.

### `svgDocument(options) => string`

```ts
svgDocument({
  width: number,
  height: number,
  title: string,
  description: string,
  background: string,
  content: string
});
```

Return an XML-declared SVG with `viewBox`, `role="img"`, linked title and description, background rectangle, and trailing newline. `title` and `description` are escaped. `content` is trusted raw SVG, not a sanitizer input.

## Errors

Invalid public arguments throw `RangeError` or `TypeError`. The CLI catches these errors, prints a concise message and help hint, and returns exit status 1. Filesystem errors are surfaced with their original system message.
