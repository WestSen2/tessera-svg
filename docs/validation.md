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
| Branches | 90.99% |
| Functions | 98.18% |

## Gallery generation

```sh
npm run gallery
```

Result: all four commands exited successfully. The gallery uses a compact 600 × 400 edition with recipe-specific density settings recorded in `package.json`.

| Artwork | Dimensions | Bytes | Drawing shapes, including background |
| --- | --- | ---:| ---: |
| `flux-gallery.svg` | 600 × 400 | 87,587 | 47 |
| `contours-gallery.svg` | 600 × 400 | 77,913 | 11 |
| `mosaic-gallery.svg` | 600 × 400 | 12,147 | 76 |
| `constellation-gallery.svg` | 600 × 400 | 19,368 | 196 |

The dimension inspection confirmed `viewBox="0 0 600 400"` for every asset. No `NaN`, `Infinity`, or literal `<script>` content was found.

SHA-256 hashes:

```text
4bccd07c0289410abe8d4f1383182a97d468ae438d63fb05b3ed36fb6ff59d26  flux-gallery.svg
e972f92d13824a5b855f6b8c54074cca6df103679c662836bc70f97256e8a0a6  contours-gallery.svg
15eb12b550400c8bbb16eea8879d35b7869971334afbe5f33b7b625423dbbcba  mosaic-gallery.svg
98509d65b2ae31fdec3aa1d406da86a5f956b805992ceac74b6720e542b081dd  constellation-gallery.svg
```

The final gallery was generated, hashed, generated again with `npm run gallery`, and the before and after hash files were compared with `diff`. Result: no differences.

## Visual review

The final gallery settings were rendered through the CLI into `.tmp/compact-gallery`, then converted with macOS Quick Look:

```sh
qlmanage -t -s 900 -o .tmp/compact-previews .tmp/compact-gallery/*.svg
```

A single JPEG review sheet was created from those previews and opened for visual inspection. Flux curves, contour levels, mosaic insets, and constellation graphs were visible and distinct. The first sparse Flux setting was rejected, sampling density was increased, and redundant line samples were reduced before the final review.

The final files in `docs/assets` were compared with every visually reviewed SVG using `cmp`; all four matched exactly. This was a local rendering smoke review, not a cross-browser compatibility certification. Temporary raster previews were excluded from the package and removed before publication.

## CLI reproducibility

```sh
node cli/tessera.js render flux --seed release-proof --width 480 --height 320 --output .tmp/release-a.svg
node cli/tessera.js render flux --seed release-proof --width 480 --height 320 --output .tmp/release-b.svg
cmp .tmp/release-a.svg .tmp/release-b.svg
shasum -a 256 .tmp/release-a.svg .tmp/release-b.svg
```

Result: both files were `51,683` bytes, `cmp` exited with status `0`, and both had this SHA-256:

```text
c9435029b77ec86c95075e11140f13bbc650c950d447e5bb47a774107b027b53
```

`node cli/tessera.js --help`, `list`, and `info flux` were also run successfully. The integration suite verifies invalid recipes, palettes, dimensions, density, options, commands, and arity return status `1` with a help hint.

## Minimum canvas smoke check

```sh
node --input-type=module -e "import {recipes} from './src/index.js'; for (const [name,render] of Object.entries(recipes)) { const svg=render({width:32,height:32,seed:'tiny'}); console.log(name,svg.length,(svg.match(/<(path|circle|polygon)/g)||[]).length); }"
```

Result:

```text
flux 900 1
contours 14520 19
mosaic 749 3
constellation 815 4
```

Every recipe emits visible geometry at the minimum supported dimensions.

## Package contents

```sh
npm pack --dry-run --json
```

Result: `22` entries, `23,172` bytes packed, `77,110` bytes unpacked, and `0` bundled dependencies. The dry run included `package.json`, README, MIT license, executable `cli/tessera.js`, all library modules, and `src/index.d.ts`. Tests, documentation, gallery assets, temporary previews, logs, and local scratch files were not included. The CLI mode was `493` decimal (`0755`).

## Text asset inspection

```sh
file docs/assets/*.svg docs/index.html README.md
```

Result: all gallery assets were identified as SVG text, the project page as UTF-8 HTML text, and the README as text. No binary assets are part of the project.
