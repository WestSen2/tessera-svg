# Tessera architecture

Tessera is organized as a small functional core with stateful helpers only where they improve performance or reproducibility. Recipes compose public primitives and return complete SVG strings. There is no canvas, DOM, browser global, network client, or runtime package in the render path.

## Design goals

1. **Determinism:** all variation enters through explicit seeds.
2. **Composability:** recipes use the same public geometry and field functions available to library users.
3. **Readable output:** SVG is emitted as text with accessible titles and descriptions.
4. **Local computation:** no external data or service is needed.
5. **Measured algorithms:** spatial acceleration is used where naive pairwise work would dominate.

## Module map

```text
src/
├── index.js                  Public ESM surface
├── index.d.ts                Handwritten declarations
├── core/
│   ├── rng.js                Seed hashing, Mulberry32, named forks
│   ├── vector.js             Immutable two-dimensional vector operations
│   ├── geometry.js           Scalars, polygons, clipping, bounds
│   ├── poisson.js            Grid-accelerated Bridson sampler
│   ├── fields.js             Value noise, flow fields, RK4 streamlines
│   ├── collision.js          Spatial hash and polyline spacing
│   ├── contours.js           Marching squares
│   └── voronoi.js            Bisector-clipped bounded Voronoi cells
├── color/
│   └── palettes.js           Palette registry and hex interpolation
├── svg/
│   └── svg.js                XML escaping, paths, elements, documents
└── recipes/
    ├── shared.js             Shared option validation
    ├── flux.js               Collision-aware flow composition
    ├── contours.js           Topographic composition
    ├── mosaic.js             Voronoi tile composition
    ├── constellation.js      Star graph composition
    └── index.js              Recipe registry and generic dispatcher
```

The CLI lives outside `src` and depends only on the package root API. Tests import that same surface rather than private modules.

## Render pipeline

```text
Input options
    │
    ▼
Shared validation and palette resolution
    │
    ▼
Named seeded RNG streams
    │
    ├──► Poisson sites ──► Voronoi clipping ────────► Mosaic
    │
    ├──► Scalar terrain ─► Marching squares ───────► Contours
    │
    ├──► Poisson stars ──► Nearest-neighbor graph ─► Constellation
    │
    └──► Flow field ─────► RK4 + spatial clearance ► Flux
                             │
                             ▼
                  Escaped, formatted SVG document
```

Each stage returns plain numbers, arrays, objects, or strings. No hidden registry is mutated during a render. `recipes` and `palettes` are frozen against accidental top-level reassignment.

## Random stream isolation

`Rng` hashes string or numeric seeds to an unsigned 32-bit integer and advances a Mulberry32 state. Arithmetic uses `Math.imul` and explicit unsigned shifts, avoiding implementation-sized integer behavior.

Recipes derive labeled seeds such as `seed:field` and `seed:starts`. `Rng.fork(label)` creates an independent stream without consuming the parent. This makes changes in one subsystem less likely to reshuffle unrelated details. It also lets a caller reproduce a subsystem directly.

Determinism covers execution within the same JavaScript math implementation. ECMAScript does not require bit-identical transcendental functions across every engine, so cross-engine byte identity is not an explicit guarantee.

## Geometry conventions

A point is `{x, y}`. A bounds object is `{x, y, width, height}`. Functions return new point objects instead of mutating their arguments. SVG coordinates use a downward-growing y axis; general vector operations remain conventional arithmetic operations.

Half-plane clipping accepts polygons satisfying:

```text
dot(point, normal) <= offset
```

For sites `p` and `q`, the region closer to `p` is:

```text
normal = q - p
offset = (|q|² - |p|²) / 2
```

Clipping the canvas rectangle by these half-planes produces a bounded Voronoi cell without a large computational-geometry dependency.

## Sampling complexity

Bridson sampling stores one point index per background grid cell. Cell width is `radius / √2`, so any point within one radius lies in a bounded neighboring cell range. At most `k` candidates are attempted for each active-list iteration.

- Expected time: `O(nk)`, normally written `O(n)` with fixed `k`
- Grid memory: `O(width × height / radius²)`
- Result and active-list memory: `O(n)`

The sampler checks the rectangular margin both for candidates and returned points. Pairwise tests in the test suite independently verify the minimum-distance invariant.

## Field and integration complexity

Value noise hashes integer lattice coordinates. Smoothstep interpolation gives continuous value transitions and zero first derivative at lattice boundaries. Multiple octaves form fractal Brownian motion with normalized amplitude.

For one streamline with `s` integration steps and a field cost of `f`:

- Time: `O(sf)`
- Output memory: `O(s)`
- Bidirectional tracing computes at most two such paths

`rk4Step` is public and recipe-independent. Tests compare it against the exact solution of `f(x, y) = (-y, x)`, whose trajectory is a unit circle parameterized by `(cos t, sin t)`.

The collision grid stores accepted line samples at intervals no larger than half the configured spacing. A clearance query checks a constant local cell window under ordinary density. Highly overlapping input can degrade hash performance, so accepted art lines are the intended workload.

## Contour complexity

For `r` rows, `c` columns, and `l` levels, marching squares visits every cell for each threshold:

- Time: `O(rcl)`
- Stored scalar grid: `O(rc)`
- Returned segment memory: `O(rcl)` in the worst case

Each crossing is linearly interpolated along an edge. Four-crossing cells are saddle cases. Tessera compares the cell-center average with the level to choose a consistent pairing.

## Voronoi and graph complexity

The bounded Voronoi implementation compares every site with every other site. If `e` is the current polygon edge count:

- Worst-case time: `O(n²e)`
- Working memory per cell: `O(e)`

This is intentionally simple and appropriate for artwork with tens or hundreds of sites. A Fortune sweep or Delaunay-based implementation would be preferable for thousands of sites.

Constellation's three-nearest-neighbor search is currently `O(n²)` time and `O(n)` working memory per site after sorting distances. The unique key `min:index:max` deduplicates undirected edges.

## SVG output and trust boundaries

`escapeXml` handles ampersands, angle brackets, both quote types, and apostrophes. Document titles and descriptions are escaped as text. Attribute helpers escape values independently. Numeric formatting rejects non-finite values and normalizes negative zero.

The exported `svgDocument({content})` accepts trusted raw SVG for extensibility. Applications must not pass untrusted markup to `content` without sanitizing it. Recipe-generated content is built internally from validated numbers, curated colors, and escaped values.

No output contains the current time, process ID, temporary path, or platform newline conversion. SVG is always written with LF line endings.

## CLI boundary

The CLI uses `node:util.parseArgs` in strict mode. It validates positional arity and converts numeric strings explicitly before passing options into the same library validators. Expected failures produce a concise message, help hint, and exit status 1. Successful renders create parent directories and write UTF-8 text.

The CLI is a thin adapter. It does not implement art logic, which keeps process-level and library-level determinism aligned.

## Extension points

A new recipe should:

1. Export a pure render function and an info object.
2. Use `normalizeRecipeOptions` for shared options.
3. Derive named seed streams for independent subsystems.
4. Compose public primitives where possible.
5. Return `svgDocument` output with a useful title and description.
6. Register in `src/recipes/index.js` and the root declaration file.
7. Add same-seed, different-seed, structural, and invalid-option tests.

Keep the default runtime dependency-free. Optional tools can live in development tooling if they do not enter the published render path.
