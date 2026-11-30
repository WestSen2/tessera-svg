# Validation record

These checks were run locally from the repository root before publication.

## Environment

```sh
node --version && npm --version
```

Result: Node.js `v24.22.1`, npm `11.12.1`.

## Install and syntax checks

```sh
npm install --package-lock-only --ignore-scripts
npm run check
for file in src/*.js src/**/*.js cli/*.js test/*.js; do
  node --check "$file" || exit 1
done
```

Results: lockfile created successfully, `1` package audited, `0` vulnerabilities. Entry-point and per-file syntax checks exited with status `0` and no syntax errors.

## Unit and integration tests

```sh
npm test
```

Result: `30` tests passed, `0` failed, `0` skipped. The run includes process-level CLI tests and recipe-level same-seed, different-seed, SVG structure, and minimum-canvas checks.

```sh
npm run test:coverage
```

Result: `30` tests passed. Built-in coverage report:

| Metric | Coverage |
| --- | ---: |
| Lines | 99.30% |
| Branches | 90.94% |
| Functions | 98.17% |

## Gallery generation

```sh
npm run gallery
```

Result: all four commands exited successfully. CLI-reported output sizes:

| Artwork | Dimensions | Bytes | Drawing shapes, including background |
| --- | --- | ---:| ---: |
| `flux-gallery.svg` | 1200 × 800 | 298,565 | 98 |
| `contours-gallery.svg` | 1200 × 800 | 322,515 | 20 |
| `mosaic-gallery.svg` | 1200 × 800 | 29,200 | 181 |
| `constellation-gallery.svg` | 1200 × 800 | 42,127 | 433 |

The dimension inspection also confirmed `viewBox="0 0 1200 800"` for every asset. No `NaN`, `Infinity`, or literal `<script>` content was found.

SHA-256 hashes:

```text
f7c66f8fe41e5d24bcefb821b8b61b37216a9b26d74bb07371e8381f8b8ca911  flux-gallery.svg
688f0fbd46b33f42c979af741ff45a38269d3e13c54f9cc3cc83fb9439836c32  contours-gallery.svg
df82d00b1fbd40e524c67748480e9f829e780c51bb2dc1cfcec21e417c5b262e  mosaic-gallery.svg
1e7b2f3f67fa0f170cb46773fa4d1a0a94b615f9086a52639e682bccf9419ecf  constellation-gallery.svg
```

The gallery was generated once, hashed, generated again with `npm run gallery`, and the before and after hash files were compared with `diff`. Result: no differences.

## Visual review

```sh
mkdir -p .tmp/previews
qlmanage -t -s 1200 -o .tmp/previews \
  docs/assets/flux-gallery.svg \
  docs/assets/contours-gallery.svg \
  docs/assets/mosaic-gallery.svg \
  docs/assets/constellation-gallery.svg
```

Result: macOS Quick Look rendered all four SVGs successfully. The resulting raster previews were opened and visually inspected. Flow lines, contour levels, mosaic insets, and constellation graphs were visible and distinct, with no obvious clipping or rendering failure. This was a local rendering smoke review, not a cross-browser compatibility certification. Temporary PNG previews were excluded from the package and removed before publication.

## CLI reproducibility

```sh
node cli/tessera.js render flux --seed release-proof --width 480 --height 320 --output .tmp/release-a.svg
node cli/tessera.js render flux --seed release-proof --width 480 --height 320 --output .tmp/release-b.svg
cmp .tmp/release-a.svg .tmp/release-b.svg
shasum -a 256 .tmp/release-a.svg .tmp/release-b.svg
```

Result: both files were `100,258` bytes, `cmp` exited with status `0`, and both had this SHA-256:

```text
2044efa79a3f9b9b35ad5b59a40ba006c19191b14bfb0c1826b687906f1279e7
```

`node cli/tessera.js --help`, `list`, and `info flux` were also run successfully. The integration suite verifies invalid recipes, palettes, dimensions, density, options, commands, and arity return status `1` with a help hint.

## Minimum canvas smoke check

```sh
node --input-type=module -e "import {recipes} from './src/index.js'; for (const [name,render] of Object.entries(recipes)) { const svg=render({width:32,height:32,seed:'tiny'}); console.log(name,svg.length,(svg.match(/<(path|circle|polygon)/g)||[]).length); }"
```

Result:

```text
flux 1230 1
contours 14520 19
mosaic 749 3
constellation 815 4
```

Every recipe emits visible geometry at the minimum supported dimensions.

## Package contents

```sh
npm pack --dry-run --json
```

Result: `22` entries, `23,128` bytes packed, `76,953` bytes unpacked, and `0` bundled dependencies. The dry run included `package.json`, README, MIT license, executable `cli/tessera.js`, all library modules, and `src/index.d.ts`. Tests, documentation, gallery assets, temporary previews, logs, and local scratch files were not included. The CLI mode was `493` decimal (`0755`).

## Text asset inspection

```sh
file docs/assets/*.svg docs/index.html README.md
```

Result: all gallery assets were identified as SVG text, the project page as UTF-8 HTML text, and the README as text. No binary assets are part of the project.
