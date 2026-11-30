#!/usr/bin/env node

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { palettes, recipeInfo, renderRecipe } from '../src/index.js';

const VERSION = '1.0.0';

const HELP = `Tessera — deterministic generative SVG studio

Usage
  tessera render <recipe> [options]   Render a complete SVG file
  tessera list                       List recipes and curated palettes
  tessera info <recipe>              Explain a recipe and its algorithms
  tessera help                       Show this guide

Render options
  -o, --output <file>    Destination (default: <recipe>-<seed>.svg)
  -s, --seed <text>      Reproducible seed (default: "tessera")
      --width <pixels>   Integer width, 32–8192 (default: 1200)
      --height <pixels>  Integer height, 32–8192 (default: 800)
      --palette <name>   aurora, ember, tide, orchid, solstice, graphite
      --density <n>      Detail multiplier, 0.25–3 (default: 1)
  -h, --help             Show this guide
  -V, --version          Print the Tessera version

Examples
  tessera render flux --seed midnight --palette aurora -o art.svg
  tessera render contours --seed 42 --width 1600 --height 1000
  tessera render mosaic --density 1.5 --palette solstice -o tiles.svg
  tessera info constellation

The same recipe, seed, dimensions, palette and density always produce identical SVG bytes.`;

/** @param {string[]} argv @param {{cwd?: string, stdout?: NodeJS.WritableStream, stderr?: NodeJS.WritableStream}} [io] */
export async function run(argv, io = {}) {
  const cwd = io.cwd ?? process.cwd();
  const stdout = io.stdout ?? process.stdout;
  const stderr = io.stderr ?? process.stderr;
  try {
    if (argv.length === 0 || argv[0] === 'help' || argv.includes('--help') || argv.includes('-h')) {
      stdout.write(`${HELP}\n`);
      return 0;
    }
    if (argv.includes('--version') || argv.includes('-V')) {
      stdout.write(`${VERSION}\n`);
      return 0;
    }

    const [command, ...args] = argv;
    if (command === 'list') {
      if (args.length > 0) throw new Error('The list command takes no arguments.');
      stdout.write('Recipes\n');
      for (const info of Object.values(recipeInfo)) {
        stdout.write(`  ${info.name.padEnd(15)} ${info.description}\n`);
      }
      stdout.write(`\nPalettes\n  ${Object.keys(palettes).join(', ')}\n\nUse "tessera info <recipe>" for algorithm details.\n`);
      return 0;
    }
    if (command === 'info') {
      if (args.length !== 1) throw new Error('Usage: tessera info <recipe>');
      const info = recipeInfo[args[0]];
      if (!info) throw new Error(`Unknown recipe "${args[0]}". Available recipes: ${Object.keys(recipeInfo).join(', ')}.`);
      stdout.write(`${info.title} (${info.name})\n\n${info.description}\n\nAlgorithms\n${info.algorithms.map((algorithm) => `  • ${algorithm}`).join('\n')}\n\nDefaults\n  1200 × 800, seed "tessera", palette ${info.defaultPalette}, density 1\n\nExample\n  tessera render ${info.name} --seed hello --palette ${info.defaultPalette} -o ${info.name}.svg\n`);
      return 0;
    }
    if (command === 'render') {
      const { values, positionals } = parseArgs({
        args,
        allowPositionals: true,
        strict: true,
        options: {
          output: { type: 'string', short: 'o' },
          seed: { type: 'string', short: 's', default: 'tessera' },
          width: { type: 'string', default: '1200' },
          height: { type: 'string', default: '800' },
          palette: { type: 'string' },
          density: { type: 'string', default: '1' },
        },
      });
      if (positionals.length !== 1) throw new Error('Usage: tessera render <recipe> [--seed text] [--output file]');
      const recipe = positionals[0];
      const number = (value, label) => {
        if (typeof value !== 'string' || value.trim() === '' || !Number.isFinite(Number(value))) {
          throw new Error(`${label} must be a finite number; received "${value}".`);
        }
        return Number(value);
      };
      const seed = values.seed;
      const safeSeed = String(seed).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'seed';
      const output = values.output ?? `${recipe}-${safeSeed}.svg`;
      const destination = resolve(cwd, output);
      const svg = renderRecipe(recipe, {
        seed,
        width: number(values.width, 'Width'),
        height: number(values.height, 'Height'),
        density: number(values.density, 'Density'),
        palette: values.palette,
      });
      await mkdir(dirname(destination), { recursive: true });
      await writeFile(destination, svg, 'utf8');
      const displayPath = relative(cwd, destination) || destination;
      stdout.write(`Rendered ${recipe} → ${displayPath} (${Buffer.byteLength(svg).toLocaleString('en-US')} bytes)\n`);
      return 0;
    }
    throw new Error(`Unknown command "${command}". Expected render, list, info, or help.`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr.write(`Tessera: ${message}\nRun "tessera --help" for usage.\n`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
