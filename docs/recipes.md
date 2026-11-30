# Recipe guide

Every recipe accepts the same core options and returns a complete SVG string. Defaults are `1200 × 800`, seed `tessera`, and density `1`. Density accepts values from 0.25 through 3. Width and height accept integers from 32 through 8192.

```js
import { recipes } from 'tessera-svg';

const svg = recipes.flux({
  seed: 'example',
  width: 1200,
  height: 800,
  palette: 'aurora',
  density: 1,
});
```

Small, sparse canvases naturally produce fewer features. Extreme aspect ratios are supported, but a balanced canvas generally gives the compositions more room to develop.

## Flux

**Visual idea:** currents of light bend around an invisible terrain while keeping space for neighboring currents.

**Default palette:** `aurora`

**Pipeline:**

1. Place streamline origins with Bridson Poisson-disc sampling.
2. Build a smooth fractal scalar field and map it to direction angles.
3. Add a broad sinusoidal wave and a decaying central vortex.
4. Integrate each origin forward and backward with RK4.
5. Stop at the canvas margin or when a candidate enters another line's clearance zone.
6. Store accepted lines in a spatial hash and render Catmull-Rom-derived cubic paths.

Every fourth accepted line receives a wide, faint underlay. Occasional midpoint accents punctuate the field.

**Tuning:**

- Density `0.5` gives fewer origins and a more open composition.
- Density `1.4` to `2` increases both origins and the accepted-line limit.
- `orchid` emphasizes a nocturnal, neon character.
- `graphite` produces an engraved monochrome study.

```sh
node cli/tessera.js render flux --seed midnight --palette aurora --density 1.2 -o flux.svg
```

**Performance notes:** integration and collision checks dominate. Large densities increase attempted and accepted streamlines. Clearing crowded regions can shorten paths, so output size does not grow linearly with density.

## Contour Atlas

**Visual idea:** an imaginary terrain surveyed with fine isolines and stronger index contours.

**Default palette:** `ember`

**Pipeline:**

1. Create five-octave smooth value noise.
2. Seed four Gaussian elevation features with positive or negative heights.
3. Add a low-amplitude diagonal wave.
4. Sample the field to choose thresholds between robust low and high elevations.
5. Extract line segments at each threshold with marching squares.
6. Render every fourth level as a brighter index contour.

Thresholds are derived from sampled percentiles rather than fixed global elevations, which helps different seeds retain a useful range of lines.

**Tuning:**

- Lower density reduces both threshold count and grid resolution.
- Higher density reveals more local switches in the terrain.
- `solstice` resembles a printed field map on paper.
- `tide` gives the terrain a bathymetric character.

```sh
node cli/tessera.js render contours --seed survey-17 --width 1600 --height 1000 --palette solstice -o atlas.svg
```

**Performance notes:** grid resolution scales with the square root of density, while threshold count also scales with its square root. Each threshold scans the grid, so dense renders can produce substantial SVG path data.

## Tessera Mosaic

**Visual idea:** translucent ceramic tiles with irregular borders, engraved inner rings, and small maker's marks.

**Default palette:** `tide`

**Pipeline:**

1. Generate spatially balanced sites with Poisson-disc sampling.
2. Shuffle site order with a separate seeded stream.
3. Clip the canvas rectangle into one Voronoi cell per site.
4. Compute each cell centroid and inset the polygon to create a gap.
5. Add deterministic fill opacity, inner contours, radial marks, or radial spokes.

The recipe uses direct half-plane clipping rather than a black-box Voronoi package. This keeps cell geometry inspectable and makes edge behavior explicit.

**Tuning:**

- Lower density creates larger, calmer tiles.
- Higher density produces smaller cells and more clipping work.
- `solstice` evokes glazed earthenware.
- `graphite` emphasizes the underlying planar geometry.

```sh
node cli/tessera.js render mosaic --seed kiln-04 --palette tide --density 1.5 -o mosaic.svg
```

**Performance notes:** every site is clipped against every other site. This quadratic pairwise stage is intended for moderate art-oriented site counts, not large spatial datasets.

## Signal Constellation

**Visual idea:** an invented navigation chart with local constellations, beacon glyphs, and dotted orbital paths.

**Default palette:** `orchid`

**Pipeline:**

1. Place stars with Poisson-disc spacing and a safe canvas margin.
2. Find three nearest neighbors for each star.
3. Keep edges under a distance threshold and deduplicate undirected pairs.
4. Turn selected edges into bent quadratic arcs with seeded curvature.
5. Draw cores, faint halos, rings, and crosshair glyphs.

The nearest-neighbor limit favors local structures over a fully connected web. The distance threshold allows isolated stars and separate constellations to remain.

**Tuning:**

- Lower density creates fewer, brighter isolated groups.
- Higher density adds stars but keeps the local graph readable.
- `ember` creates an instrument-panel aesthetic.
- `aurora` produces cooler navigation-chart signals.

```sh
node cli/tessera.js render constellation --seed deep-space --palette orchid -o signals.svg
```

**Performance notes:** nearest-neighbor selection currently compares every pair. Edge storage is deduplicated before rendering.

## Palettes

| Name | Character | Background |
| --- | --- | --- |
| `aurora` | Mint, cyan, indigo, violet | Deep blue |
| `ember` | Gold, coral, red, plum | Warm near-black |
| `tide` | Aqua, cyan, sky, periwinkle | Dark marine blue |
| `orchid` | Pink, fuchsia, violet, lavender | Dark purple |
| `solstice` | Terracotta, ochre, teal, green | Warm paper |
| `graphite` | Neutral gray scale | Light gray |

Library callers can supply a custom palette object:

```js
const palette = {
  name: 'custom-ink',
  background: '#101010',
  ink: '#ffffff',
  colors: ['#ff5c8a', '#ffc857', '#4ecdc4'],
};

const svg = recipes.mosaic({ seed: 'custom', palette });
```

Built-in colors are six-digit hex values. Custom palette strings are emitted as SVG color attributes, so applications should treat palette definitions as trusted configuration.

## Creating a cohesive series

Use one seed across recipes to give a series a shared identity while varying the geometry:

```js
import { writeFile } from 'node:fs/promises';
import { recipes } from 'tessera-svg';

for (const [name, render] of Object.entries(recipes)) {
  const svg = render({ seed: 'exhibition-01', width: 1000, height: 1000 });
  await writeFile(`${name}.svg`, svg);
}
```

Use adjacent seeds for coordinated variations:

```text
exhibition-01 / flux / aurora
exhibition-01 / contours / aurora
exhibition-01 / mosaic / aurora
exhibition-01 / constellation / aurora
```

There is no semantic similarity guarantee between adjacent seed strings. Their value is as readable edition labels and stable reproduction keys.
