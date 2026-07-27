// ============================================================================
// Geometry & vector core — pure math, no DOM, no randomness.
// ----------------------------------------------------------------------------
// The correctness of every non-verbal figure rests on these primitives, so they
// are tiny, total, and unit-tested to the unit. Angles are in DEGREES at the
// public surface (exam content is described in degrees); radians used internally.
// ============================================================================

export interface Point {
  x: number;
  y: number;
}

export const pt = (x: number, y: number): Point => ({ x, y });

export const deg2rad = (d: number): number => (d * Math.PI) / 180;
export const rad2deg = (r: number): number => (r * 180) / Math.PI;

// --- vector ops ---------------------------------------------------------------
export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
export const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;
export const cross = (a: Point, b: Point): number => a.x * b.y - a.y * b.x;
export const len = (a: Point): number => Math.hypot(a.x, a.y);
export const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// --- 2D affine transform (column-vector convention) ---------------------------
// Matrix [a c e ; b d f ; 0 0 1] maps (x,y) -> (a*x + c*y + e, b*x + d*y + f).
// This matches the SVG matrix(a,b,c,d,e,f) order exactly.
export type Mat = [number, number, number, number, number, number]; // [a,b,c,d,e,f]

export const identity = (): Mat => [1, 0, 0, 1, 0, 0];

export function matMul(m: Mat, n: Mat): Mat {
  const [a, b, c, d, e, f] = m;
  const [a2, b2, c2, d2, e2, f2] = n;
  return [
    a * a2 + c * b2,
    b * a2 + d * b2,
    a * c2 + c * d2,
    b * c2 + d * d2,
    a * e2 + c * f2 + e,
    b * e2 + d * f2 + f,
  ];
}

export function apply(m: Mat, p: Point): Point {
  const [a, b, c, d, e, f] = m;
  return { x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f };
}

export const mTranslate = (tx: number, ty: number): Mat => [1, 0, 0, 1, tx, ty];
export const mScale = (sx: number, sy: number = sx): Mat => [sx, 0, 0, sy, 0, 0];

export function mRotate(deg: number, about: Point = { x: 0, y: 0 }): Mat {
  const r = deg2rad(deg);
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  // translate(about) * rotate * translate(-about)
  const rot: Mat = [cos, sin, -sin, cos, 0, 0];
  return matMul(mTranslate(about.x, about.y), matMul(rot, mTranslate(-about.x, -about.y)));
}

/** Reflect across a vertical line x = axis (horizontal flip — the "mirror image"). */
export function mReflectX(axis = 0): Mat {
  // x' = 2*axis - x ; y' = y
  return [-1, 0, 0, 1, 2 * axis, 0];
}

/** Reflect across a horizontal line y = axis (vertical flip — the "water image"). */
export function mReflectY(axis = 0): Mat {
  return [1, 0, 0, -1, 0, 2 * axis];
}

// --- polygon helpers ----------------------------------------------------------
export function transformPoints(m: Mat, pts: Point[]): Point[] {
  return pts.map((p) => apply(m, p));
}

/** Signed area (shoelace). Positive = counter-clockwise in standard axes. */
export function signedArea(pts: Point[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += cross(a, b);
  }
  return s / 2;
}

export const polygonArea = (pts: Point[]): number => Math.abs(signedArea(pts));

export function centroid(pts: Point[]): Point {
  let x = 0;
  let y = 0;
  for (const p of pts) {
    x += p.x;
    y += p.y;
  }
  return { x: x / pts.length, y: y / pts.length };
}

/** Axis-aligned bounding box of a point set. */
export function bbox(pts: Point[]): { min: Point; max: Point; w: number; h: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { min: pt(minX, minY), max: pt(maxX, maxY), w: maxX - minX, h: maxY - minY };
}

/** Build a regular n-gon centered at `c`, radius `r`, first vertex at `startDeg`. */
export function regularPolygon(n: number, c: Point, r: number, startDeg = -90): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < n; i++) {
    const a = deg2rad(startDeg + (360 * i) / n);
    pts.push({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
  }
  return pts;
}

/** Build an n-pointed star. */
export function star(n: number, c: Point, outer: number, inner: number, startDeg = -90): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = deg2rad(startDeg + (180 * i) / n);
    pts.push({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
  }
  return pts;
}

/** Point-in-polygon (ray casting). Boundary cases count as inside-ish; fine for masking. */
export function pointInPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    const intersect =
      a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x;
    if (intersect) inside = !inside;
  }
  return inside;
}

// --- numeric helpers ----------------------------------------------------------
export const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;

/** Round to a fixed number of decimals — used to keep SVG output deterministic. */
export function round(v: number, decimals = 2): number {
  const f = 10 ** decimals;
  // +0 avoids "-0" which would differ in snapshot strings.
  return Math.round(v * f) / f + 0;
}

export const approxEqual = (a: number, b: number, eps = 1e-6): boolean => Math.abs(a - b) < eps;

export function pointsApproxEqual(a: Point[], b: Point[], eps = 1e-6): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!approxEqual(a[i].x, b[i].x, eps) || !approxEqual(a[i].y, b[i].y, eps)) return false;
  }
  return true;
}
