// ============================================================================
// SVG path builder — deterministic, rounded path-data strings.
// ----------------------------------------------------------------------------
// Numbers are rounded so identical figures produce byte-identical strings
// (required for golden-snapshot tests).
// ============================================================================

import { round, type Point } from "./geometry";

export class Path {
  private parts: string[] = [];
  private decimals: number;

  constructor(decimals = 2) {
    this.decimals = decimals;
  }

  private n(v: number): string {
    return String(round(v, this.decimals));
  }

  moveTo(p: Point): this {
    this.parts.push(`M ${this.n(p.x)} ${this.n(p.y)}`);
    return this;
  }

  lineTo(p: Point): this {
    this.parts.push(`L ${this.n(p.x)} ${this.n(p.y)}`);
    return this;
  }

  /** Cubic Bézier. */
  curveTo(c1: Point, c2: Point, end: Point): this {
    this.parts.push(
      `C ${this.n(c1.x)} ${this.n(c1.y)} ${this.n(c2.x)} ${this.n(c2.y)} ${this.n(end.x)} ${this.n(end.y)}`,
    );
    return this;
  }

  /** Quadratic Bézier. */
  quadTo(c: Point, end: Point): this {
    this.parts.push(`Q ${this.n(c.x)} ${this.n(c.y)} ${this.n(end.x)} ${this.n(end.y)}`);
    return this;
  }

  /** Elliptical/circular arc. */
  arcTo(rx: number, ry: number, end: Point, largeArc = false, sweep = false, xAxisRot = 0): this {
    this.parts.push(
      `A ${this.n(rx)} ${this.n(ry)} ${this.n(xAxisRot)} ${largeArc ? 1 : 0} ${sweep ? 1 : 0} ${this.n(end.x)} ${this.n(end.y)}`,
    );
    return this;
  }

  close(): this {
    this.parts.push("Z");
    return this;
  }

  /** Build a closed polygon path from points. */
  static polygon(pts: Point[], decimals = 2): string {
    const p = new Path(decimals);
    pts.forEach((q, i) => (i === 0 ? p.moveTo(q) : p.lineTo(q)));
    return p.close().toString();
  }

  /** Build an open polyline path from points. */
  static polyline(pts: Point[], decimals = 2): string {
    const p = new Path(decimals);
    pts.forEach((q, i) => (i === 0 ? p.moveTo(q) : p.lineTo(q)));
    return p.toString();
  }

  toString(): string {
    return this.parts.join(" ");
  }
}
