// ============================================================================
// Scene graph — the intermediate representation of a figure.
// ----------------------------------------------------------------------------
// Generators build a Scene (pure data). A renderer turns it into an SVG string
// (isomorphic: identical on server & client). The Scene is ALSO the basis for:
//   * structural hashing (duplicate detection on logic, not pixels)
//   * automatic accessibility descriptions
// Keep nodes minimal and serializable — no functions, no DOM.
// ============================================================================

import type { Point } from "../core/geometry";

/** Stroke/fill styling. All optional; renderer applies sensible defaults. */
export interface Style {
  stroke?: string; // palette TOKEN (e.g. "ink", "accent") or hex; resolved by renderer
  strokeWidth?: number;
  fill?: string; // palette token / hex / "none"
  opacity?: number;
  dashed?: boolean;
  lineCap?: "butt" | "round" | "square";
}

export interface BaseNode {
  /** Optional id for testing / a11y references. */
  id?: string;
  style?: Style;
}

export interface PolygonNode extends BaseNode {
  kind: "polygon";
  points: Point[];
  closed?: boolean; // default true
}

export interface PolylineNode extends BaseNode {
  kind: "polyline";
  points: Point[];
}

export interface LineNode extends BaseNode {
  kind: "line";
  a: Point;
  b: Point;
}

export interface CircleNode extends BaseNode {
  kind: "circle";
  c: Point;
  r: number;
}

export interface EllipseNode extends BaseNode {
  kind: "ellipse";
  c: Point;
  rx: number;
  ry: number;
}

export interface RectNode extends BaseNode {
  kind: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number; // corner radius
}

export interface PathNode extends BaseNode {
  kind: "path";
  /** SVG path data, built via core/path helpers (deterministic, rounded). */
  d: string;
}

export interface TextNode extends BaseNode {
  kind: "text";
  at: Point;
  value: string;
  fontSize?: number;
  anchor?: "start" | "middle" | "end";
  /** Rotation in degrees about `at`. */
  rotate?: number;
  fontFamily?: "sans" | "serif" | "mono";
  bold?: boolean;
}

export interface ArcNode extends BaseNode {
  kind: "arc";
  c: Point;
  r: number;
  startDeg: number;
  endDeg: number;
}

export interface GroupNode extends BaseNode {
  kind: "group";
  children: SceneNode[];
  /** Optional affine transform applied to children (a,b,c,d,e,f). */
  transform?: [number, number, number, number, number, number];
}

export type SceneNode =
  | PolygonNode
  | PolylineNode
  | LineNode
  | CircleNode
  | EllipseNode
  | RectNode
  | PathNode
  | TextNode
  | ArcNode
  | GroupNode;

/** A complete figure: a viewBox + a tree of nodes + optional a11y label. */
export interface Scene {
  width: number;
  height: number;
  nodes: SceneNode[];
  /** Optional background fill (palette token). */
  background?: string;
  /** Human description used for <title>/<desc> if the generator supplies one. */
  label?: string;
}
