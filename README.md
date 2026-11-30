# Tessera

**A deterministic generative SVG art engine and command-line studio for Node.js.**

Tessera turns a short seed into intricate, resolution-independent artwork. It combines four complete art recipes with reusable geometry, sampling, field, integration, color, and SVG primitives. The runtime has **zero dependencies**. Every line, tile, contour, and star is computed locally and written as readable SVG.

- Node.js 20 or newer, native ES modules
- Byte-identical output for identical inputs on the same JavaScript engine
- Four distinct recipes and six curated palettes
- Tested Bridson sampling, RK4 integration, marching squares, Voronoi clipping, and collision spacing
- Handwritten TypeScript declarations alongside documented JavaScript
- A real CLI with `render`, `list`, `info`, validation, and helpful errors
- No network calls, fonts, raster images, or runtime packages

## Gallery

Each image below is a generated SVG checked into this repository. Open one directly to inspect its paths or scale it without losing detail.

| Flux | Contour Atlas |
| --- | --- |
| [![Collision-aware flow field artwork](docs/assets/flux-gallery.svg)](docs/assets/flux-gallery.svg) | [![Layered topographic contour artwork](docs/assets/contours-gallery.svg)](docs/assets/contours-gallery.svg) |
| RK4 streamlines, Poisson seeds, spatial clearance | Fractal terrain, Gaussian hills, marching squares |

| Tessera Mosaic | Signal Constellation |
| --- | --- |
| [![Inset Voronoi mosaic artwork](docs/assets/mosaic-gallery.svg)](docs/assets/mosaic-gallery.svg) | [![Connected generative star chart](docs/assets/constellation-gallery.svg)](docs/assets/constellation-gallery.svg) |
| Poisson sites, half-plane clipping, inset tiles | Nearest-neighbor graph, orbital arcs, star glyphs |

Explore the [standalone gallery](docs/index.html), [recipe guide](docs/recipes.md), or [architecture notes](docs/architecture.md).

## Install

Install directly from GitHub:

```sh
npm install github:WestSen2/tessera-svg
```

Or work from a clone:

```sh
git clone https://github.com/WestSen2/tessera-svg.git
cd tessera-svg
npm install
npm test
```

There are no runtime dependencies to download. `npm install` only prepares the package metadata and links the CLI during local development.

## CLI quick start

```sh
# Render a 1200 × 800 SVG with deterministic inputs
npx tessera render flux --seed midnight --palette aurora -o midnight.svg

# Make a denser, print-shaped contour atlas
npx tessera render contours --seed 42 --width 1600 --height 1000 --density 1.4 -o atlas.svg

# Discover recipes, palettes, and algorithm details
npx tessera list
npx tessera info mosaic

# Read the complete command guide
npx tessera --help
```

From this repository, replace `npx tessera` with `node cli/tessera.js`.

### `render`

```text
tessera render <recipe> [options]
```

| Option | Default | Meaning |
| --- | --- | --- |
| `-o, --output <file>` | `<recipe>-<seed>.svg` | Output path; parent directories are created |
| `-s, --seed <text>` | `tessera` | String or numeric-looking reproducibility seed |
| `--width <pixels>` | `1200` | Integer from 32 through 8192 |
| `--height <pixels>` | `800` | Integer from 32 through 8192 |
| `--palette <name>` | Recipe-specific | `aurora`, `ember`, `tide`, `orchid`, `solstice`, or `graphite` |
| `--density <n>` | `1` | Detail multiplier from 0.25 through 3 |

The CLI rejects unknown recipes, palettes, options, and malformed numeric values with a nonzero exit status and a short usage hint.

### `list` and `info`

`list` prints the recipe catalogue and palette names. `info <recipe>` explains a recipe's visual idea, algorithms, defaults, and a copyable invocation. `--version` prints the package version.

## Library quick start

```js
import { writeFile } from 'node:fs/promises';
import { renderRecipe } from 'tessera-svg';

const svg = renderRecipe('mosaic', {
  width: 1400,
  height: 1000,
  seed: 'weekend-project',
  palette: 'solstice',
  density: 1.2,
});

await writeFile('weekend-mosaic.svg', svg, 'utf8');
```

Recipe functions are also exported directly:

```js
import { flux, contours, mosaic, constellation } from 'tessera-svg';

const series = [flux, contours, mosaic, constellation].map((render) => render({
  seed: 'one-seed-four-worlds',
  width: 900,
  height: 900,
}));
```

### Build your own recipe

The low-level tools are public, so Tessera can be a geometry toolkit rather than only a preset renderer.

```js
import {
  createFlowField,
  createRng,
  integrateStreamline,
  pathFromPoints,
  poissonDisc,
  svgDocument,
} from 'tessera-svg';

const width = 800;
const height = 600;
const rng = createRng('custom-recipe');
const field = createFlowField({ seed: 'custom-field', scale: 160 });
const starts = poissonDisc({ width, height, radius: 90, seed: 'custom-sites' });

const content = starts.map((start) => {
  const points = integrateStreamline({
    field,
    start,
    step: 3,
    steps: 60,
    bounds: { x: 0, y: 0, width, height },
    margin: 12,
  });
  const color = rng.pick(['#5eead4', '#818cf8', '#f0abfc']);
  return `<path d="${pathFromPoints(points)}" fill="none" stroke="${color}"/>`;
}).join('\n');

const svg = svgDocument({
  width,
  height,
  title: 'My custom flow',
  description: 'Built from Tessera primitives',
  background: '#071521',
  content,
});
```

`svgDocument` escapes its title, description, and attributes. Its `content` parameter is an advanced raw-SVG extension point, so escape untrusted custom markup with `escapeXml` before including it.

## Recipes

| Recipe | Visual structure | Main techniques |
| --- | --- | --- |
| `flux` | Layered, luminous currents | Smooth vector field, bidirectional RK4, collision grid |
| `contours` | Fine topographic maps with index lines | Fractal scalar noise, Gaussian hills, marching squares |
| `mosaic` | Irregular ceramic cells with engraved details | Bridson sampling, Voronoi bisectors, centroid insetting |
| `constellation` | Sparse star networks and curved signal paths | Poisson spacing, nearest neighbors, quadratic arcs |

See [docs/recipes.md](docs/recipes.md) for composition details and tuning suggestions.

## Reproducibility

A Tessera artwork is a pure function of:

```text
recipe + seed + width + height + palette + density + Tessera version
```

The generator hashes the seed into a 32-bit state, then uses a Mulberry32 stream with stable integer operations. Named forks isolate recipe subsystems. The SVG contains no timestamps, random UUIDs, host paths, or environment-dependent metadata. Floating-point output is rounded to stable decimal coordinates.

Running the same command twice on the same Node/V8 environment produces byte-identical files. Different JavaScript engines can differ in the last bits of transcendental math, so cross-engine byte identity is not promised. Keep the package version pinned for archival work.

```sh
node cli/tessera.js render flux --seed proof -o first.svg
node cli/tessera.js render flux --seed proof -o second.svg
cmp first.svg second.svg
```

## API overview

The package root exposes the complete public API with TypeScript declarations.

| Area | Exports |
| --- | --- |
| Recipes | `renderRecipe`, `flux`, `contours`, `mosaic`, `constellation`, `recipes`, `recipeInfo` |
| Randomness | `Rng`, `createRng`, `hashSeed` |
| Vectors | `vec`, `add`, `subtract`, `scale`, `dot`, `cross`, `magnitude`, `distance`, `normalize`, `fromAngle`, `rotate`, `lerpVector`, `equals` |
| Geometry | `clamp`, `lerp`, `smoothstep`, `mapRange`, `containsPoint`, `distanceToSegment`, `pointInPolygon`, `signedPolygonArea`, `polygonCentroid`, `scalePolygon`, `rectanglePolygon`, `clipPolygonHalfPlane` |
| Sampling | `poissonDisc` |
| Fields | `createScalarField`, `createFlowField`, `rk4Step`, `integrateStreamline` |
| Spacing | `StreamlineGrid`, `distanceToPolyline` |
| Computational geometry | `marchingSquares`, `voronoiCells` |
| Color | `palettes`, `resolvePalette`, `mixColors` |
| SVG | `svgDocument`, `escapeXml`, `formatNumber`, `pathFromPoints`, `smoothPath` |

The full signatures and option tables are in [docs/api.md](docs/api.md).

## How it works

### Deterministic sampling

Bridson's algorithm maintains an active list of candidate sites. Each new point is proposed in the annulus between one and two radii around an active point. A background grid with cells of size `r / √2` reduces neighbor checks to a constant-sized local window. With fixed attempt count `k`, expected sampling work is `O(n)` rather than `O(n²)`.

### Smooth fields and streamlines

Layered value noise uses smoothstep interpolation and fractal Brownian motion. The flow recipe turns that scalar signal into angles, adds a broad wave and central vortex, then integrates both forward and backward with fourth-order Runge-Kutta steps:

```text
k1 = f(p)
k2 = f(p + hk1 / 2)
k3 = f(p + hk2 / 2)
k4 = f(p + hk3)
p' = p + h(k1 + 2k2 + 2k3 + k4) / 6
```

An accelerating spatial hash rejects crowded segments. Accepted lines are resampled into that grid for inexpensive clearance queries.

### Contours and cells

Marching squares linearly interpolates each threshold crossing on grid edges, including deterministic handling of ambiguous saddles. Voronoi cells start as the canvas rectangle and are clipped by every neighbor's perpendicular bisector. This direct `O(n²)` implementation is a good fit for the modest site counts in an artwork and keeps the package small.

More detail, data flow, and asymptotic notes are in [docs/architecture.md](docs/architecture.md).

## Project structure

```text
cli/tessera.js          Command-line entry point
src/core/               RNG, vectors, geometry, sampling, fields, collision
src/color/              Curated palettes and color interpolation
src/svg/                Escaping, path formatting, accessible SVG documents
src/recipes/            Four composed art recipes and registry
src/index.js            Public ESM exports
src/index.d.ts          Handwritten TypeScript declarations
test/                   Unit and process-level integration tests
docs/                   Gallery, API, recipe, and architecture guides
```

## Validation

```sh
npm test
npm run test:coverage
npm run check
npm run gallery
npm pack --dry-run
```

The suite covers same-seed equality, different-seed variation, Poisson minimum distance and bounds, analytic circular-field RK4 behavior, geometry predicates, collision spacing, XML escaping, balanced SVG structure, deterministic CLI files, and invalid arguments. The release checks ran locally on Node.js 24; the package supports Node.js 20 and newer.

See [docs/validation.md](docs/validation.md) for the recorded release checks.

## Roadmap

- Additional recipes based on reaction-diffusion and recursive subdivision
- Optional path simplification with an error-bounded Ramer-Douglas-Peucker pass
- Browser-based recipe playground using the same ESM core
- More palette tooling, including perceptual ramps and custom palette files
- Benchmarks and adaptive quality limits for very dense renders
- Pluggable exporters for layered print workflows
- Animated SVG experiments that preserve deterministic frames

## Contributing and license

Bug reports, recipe ideas, tests, and documentation improvements are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

Tessera is available under the [MIT License](LICENSE).
