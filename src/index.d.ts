export type Seed = string | number;
export interface Vec2 { x: number; y: number }
export interface Bounds { x: number; y: number; width: number; height: number }
export interface Palette { name: string; background: string; ink: string; colors: string[] }
export interface RecipeOptions {
  width?: number;
  height?: number;
  seed?: Seed;
  palette?: string | Palette;
  density?: number;
}
export type RecipeName = 'flux' | 'contours' | 'mosaic' | 'constellation';
export type Recipe = (options?: RecipeOptions) => string;
export interface RecipeInfo {
  name: RecipeName;
  title: string;
  description: string;
  defaultPalette: string;
  algorithms: string[];
}
export type VectorField = (point: Vec2) => Vec2;
export type ScalarField = (point: Vec2) => number;

export function hashSeed(seed: Seed): number;
export class Rng {
  constructor(seed?: Seed);
  seed: Seed;
  state: number;
  next(): number;
  range(min: number, max: number): number;
  integer(min: number, maxExclusive: number): number;
  chance(probability?: number): boolean;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: T[]): T[];
  fork(label: Seed): Rng;
}
export function createRng(seed?: Seed): Rng;

export function vec(x?: number, y?: number): Vec2;
export function add(a: Vec2, b: Vec2): Vec2;
export function subtract(a: Vec2, b: Vec2): Vec2;
export function scale(vector: Vec2, scalar: number): Vec2;
export function dot(a: Vec2, b: Vec2): number;
export function cross(a: Vec2, b: Vec2): number;
export function lengthSquared(vector: Vec2): number;
export function magnitude(vector: Vec2): number;
export function distanceSquared(a: Vec2, b: Vec2): number;
export function distance(a: Vec2, b: Vec2): number;
export function normalize(vector: Vec2, length?: number): Vec2;
export function fromAngle(angle: number, length?: number): Vec2;
export function rotate(vector: Vec2, angle: number, origin?: Vec2): Vec2;
export function lerpVector(a: Vec2, b: Vec2, t: number): Vec2;
export function equals(a: Vec2, b: Vec2, epsilon?: number): boolean;

export function clamp(value: number, min: number, max: number): number;
export function lerp(a: number, b: number, t: number): number;
export function smoothstep(value: number): number;
export function mapRange(value: number, inMin: number, inMax: number, outMin: number, outMax: number): number;
export function containsPoint(point: Vec2, bounds: Bounds, margin?: number): boolean;
export function distanceToSegment(point: Vec2, start: Vec2, end: Vec2): number;
export function pointInPolygon(point: Vec2, polygon: Vec2[]): boolean;
export function signedPolygonArea(polygon: Vec2[]): number;
export function polygonCentroid(polygon: Vec2[]): Vec2;
export function scalePolygon(polygon: Vec2[], center: Vec2, factor: number): Vec2[];
export function rectanglePolygon(bounds: Bounds): Vec2[];
export function clipPolygonHalfPlane(polygon: Vec2[], normal: Vec2, offset: number): Vec2[];

export interface PoissonOptions {
  width: number;
  height: number;
  radius: number;
  seed?: Seed;
  k?: number;
  margin?: number;
  maxPoints?: number;
}
export function poissonDisc(options: PoissonOptions): Vec2[];

export interface ScalarFieldOptions {
  seed?: Seed;
  scale?: number;
  octaves?: number;
  lacunarity?: number;
  gain?: number;
}
export function createScalarField(options?: ScalarFieldOptions): ScalarField;
export function createFlowField(options?: { seed?: Seed; scale?: number; origin?: Vec2; swirl?: number }): VectorField;
export function rk4Step(field: VectorField, point: Vec2, step: number): Vec2;
export function integrateStreamline(options: {
  field: VectorField;
  start: Vec2;
  step?: number;
  steps?: number;
  bounds?: Bounds | null;
  margin?: number;
  bidirectional?: boolean;
  accept?: (point: Vec2, line: Vec2[]) => boolean;
}): Vec2[];

export class StreamlineGrid {
  constructor(spacing?: number);
  spacing: number;
  cells: Map<string, Vec2[]>;
  key(point: Vec2): string;
  hasNearby(point: Vec2, clearance?: number): boolean;
  addPoint(point: Vec2): void;
  addLine(line: Vec2[]): void;
  isClear(line: Vec2[], clearance?: number): boolean;
}
export function distanceToPolyline(point: Vec2, line: Vec2[]): number;

export function marchingSquares(options: {
  field: ScalarField;
  width: number;
  height: number;
  columns?: number;
  rows?: number;
  levels: number[];
}): Array<{ value: number; segments: Array<[Vec2, Vec2]> }>;
export function voronoiCells(points: Vec2[], bounds: Bounds): Array<{ site: Vec2; polygon: Vec2[] }>;

export const palettes: Readonly<Record<string, Palette>>;
export function resolvePalette(palette?: string | Palette): Palette;
export function mixColors(a: string, b: string, amount: number): string;

export function escapeXml(value: unknown): string;
export function formatNumber(value: number, precision?: number): string;
export function pathFromPoints(points: Vec2[], close?: boolean): string;
export function smoothPath(points: Vec2[], tension?: number): string;
export function svgDocument(options: {
  width: number;
  height: number;
  title: string;
  description: string;
  background: string;
  content: string;
}): string;

export const flux: Recipe;
export const contours: Recipe;
export const mosaic: Recipe;
export const constellation: Recipe;
export const recipes: Readonly<Record<RecipeName, Recipe>>;
export const recipeInfo: Readonly<Record<RecipeName, RecipeInfo>>;
export function renderRecipe(name: RecipeName, options?: RecipeOptions): string;
