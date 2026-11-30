# Contributing to Tessera

Thanks for helping make Tessera more useful. Contributions can be recipes, algorithm improvements, bug fixes, tests, type declarations, documentation, or gallery examples.

## Development setup

Use Node.js 20 or newer.

```sh
git clone https://github.com/WestSen2/tessera-svg.git
cd tessera-svg
npm install
npm test
```

The runtime has no dependencies. Please do not add a production package without first discussing why a small native implementation is insufficient.

## Before opening a pull request

Run the complete local validation:

```sh
npm run check
npm test
npm run test:coverage
npm run gallery
npm pack --dry-run
```

Confirm that the package dry run contains only intended library, CLI, metadata, and license files. Do not commit `.tmp`, `node_modules`, coverage output, npm tarballs, editor files, or generated raster images.

## Recipe changes

A recipe must be deterministic. Never use `Math.random()`, the current date, random UUIDs, host paths, network data, or iteration over unordered external input as a source of variation.

Use labeled seed forks for independent subsystems. Validate public inputs and produce finite coordinates. Escape user-controlled text. Add tests for:

- Byte-identical same-seed output
- Different-seed variation
- Requested dimensions and parseable SVG structure
- New geometric or numerical invariants
- Invalid arguments and boundary conditions
- CLI behavior when the interface changes

For new recipes, update the registry, `src/index.d.ts`, README, API reference, recipe guide, CLI metadata, and gallery script. Generate gallery assets through the CLI rather than hand-editing their path data.

## Numerical code

Prefer plain objects and small functions with JSDoc types. Document units, endpoint inclusion, degenerate behavior, and complexity. Tests should use analytically known examples where possible. Numerical tolerances should reflect the algorithm's expected order of accuracy rather than arbitrary exact equality for transcendental calculations.

Avoid mutation except in clearly stateful objects such as `Rng` and `StreamlineGrid`. Vector operations should continue returning fresh objects.

## SVG and security

Use the SVG helpers for text, attributes, numbers, and paths. `svgDocument`'s `content` parameter is a trusted raw-markup extension point, not a sanitizer. Do not pass external input there without escaping or sanitizing it.

Keep all committed assets textual. Gallery SVGs must be reproducible from documented commands.

## Documentation and types

Public exports need both runtime JSDoc and a matching entry in `src/index.d.ts`. Update `docs/api.md` when signatures or behavior change. Explain new visual options in `docs/recipes.md` and add architectural context when introducing a new algorithm.

Keep examples executable with Node.js 20 and native ESM. Use relative links so documentation works on GitHub and from a local checkout.

## Commit and pull request style

Use focused commits with descriptive subjects. A pull request should explain:

1. What changed and why.
2. Which commands were run and their results.
3. Any visual or output differences reviewers should expect.
4. Whether public API, CLI, declarations, or package contents changed.

Small, well-tested changes are easier to review than broad rewrites. By contributing, you agree that your contribution is licensed under the project's MIT License.
