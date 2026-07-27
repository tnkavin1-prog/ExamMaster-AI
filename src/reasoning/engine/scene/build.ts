// ============================================================================
// Scene builder helpers — ergonomic, deterministic construction of figures.
// ============================================================================

import { mReflectX, mReflectY, mRotate, type Mat, type Point } from "../core/geometry";
import type { GroupNode, Scene, SceneNode, Style, TextNode } from "./types";

/** Wrap nodes in a group carrying an affine transform. */
export function group(transform: Mat | undefined, children: SceneNode[]): GroupNode {
  return { kind: "group", transform: transform as GroupNode["transform"], children };
}

/** A single glyph / short string rendered as vector text, centered at `at`. */
export function glyph(value: string, at: Point, fontSize: number, style?: Style): TextNode {
  return {
    kind: "text",
    value,
    at,
    fontSize,
    anchor: "middle",
    fontFamily: "sans",
    bold: true,
    style,
  };
}

/** The four canonical rigid/reflection transforms used by spatial puzzles. */
export const Transforms = {
  identity: (): Mat | undefined => undefined,
  mirrorX: (axisX: number): Mat => mReflectX(axisX),
  mirrorY: (axisY: number): Mat => mReflectY(axisY),
  rotate180: (c: Point): Mat => mRotate(180, c),
  rotate90: (c: Point): Mat => mRotate(90, c),
  rotate270: (c: Point): Mat => mRotate(270, c),
} as const;

export type TransformName = keyof typeof Transforms;

/** Build a square scene of given size with the supplied nodes. */
export function squareScene(size: number, nodes: SceneNode[], label?: string): Scene {
  return { width: size, height: size, nodes, label };
}
