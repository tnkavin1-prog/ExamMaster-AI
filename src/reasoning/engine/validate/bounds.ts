// ============================================================================
// Real bounds checking for Scene validation.
// ----------------------------------------------------------------------------
// Replaces the stub in invariants.ts that only checked positive viewBox.
// Now recursively computes world-space bounds of all nodes accounting for
// transform matrices (translate, rotate, scale, mirror).
// ============================================================================

import type { Scene, SceneNode } from "../scene/types";
import { identity, apply, mTranslate, type Mat } from "../core/geometry";

/** Check if two bboxes intersect (with tolerance). */
function bboxesIntersect(
  a: { min: { x: number; y: number }; max: { x: number; y: number } },
  b: { min: { x: number; y: number }; max: { x: number; y: number } },
  tolerance = 2,
): boolean {
  return !(
    a.max.x + tolerance < b.min.x ||
    a.min.x - tolerance > b.max.x ||
    a.max.y + tolerance < b.min.y ||
    a.min.y - tolerance > b.max.y
  );
}

/** Transform a bbox by a matrix. */
function transformBBox(
  box: { min: { x: number; y: number }; max: { x: number; y: number } },
  m: Mat,
): { min: { x: number; y: number }; max: { x: number; y: number } } {
  const corners = [
    { x: box.min.x, y: box.min.y },
    { x: box.max.x, y: box.min.y },
    { x: box.min.x, y: box.max.y },
    { x: box.max.x, y: box.max.y },
  ].map((p) => apply(m, p));

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of corners) {
    if (c.x < minX) minX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.x > maxX) maxX = c.x;
    if (c.y > maxY) maxY = c.y;
  }
  return { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } };
}

/** Get local bbox of a single node (without transforms). */
function getNodeLocalBBox(node: SceneNode): { min: { x: number; y: number }; max: { x: number; y: number } } | null {
  switch (node.kind) {
    case "rect":
      return {
        min: { x: node.x, y: node.y },
        max: { x: node.x + node.w, y: node.y + node.h },
      };
    case "circle":
      return {
        min: { x: node.c.x - node.r, y: node.c.y - node.r },
        max: { x: node.c.x + node.r, y: node.c.y + node.r },
      };
    case "ellipse":
      return {
        min: { x: node.c.x - node.rx, y: node.c.y - node.ry },
        max: { x: node.c.x + node.rx, y: node.c.y + node.ry },
      };
    case "line":
      return {
        min: { x: Math.min(node.a.x, node.b.x), y: Math.min(node.a.y, node.b.y) },
        max: { x: Math.max(node.a.x, node.b.x), y: Math.max(node.a.y, node.b.y) },
      };
    case "path":
      if ("points" in node && Array.isArray((node as any).points)) {
        const pts = (node as any).points;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of pts) {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        return { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } };
      }
      return null;
    case "text":
      const fSize = node.fontSize ?? 14;
      const text = String(node.value ?? "");
      const cw = fSize * 0.6;
      return {
        min: { x: node.at.x - 2, y: node.at.y - fSize },
        max: { x: node.at.x + text.length * cw + 2, y: node.at.y + 2 },
      };
    case "polygon":
    case "polyline":
      if (node.points && node.points.length > 0) {
        let mnX = Infinity, mnY = Infinity, mxX = -Infinity, mxY = -Infinity;
        for (const p of node.points) {
          if (p.x < mnX) mnX = p.x;
          if (p.y < mnY) mnY = p.y;
          if (p.x > mxX) mxX = p.x;
          if (p.y > mxY) mxY = p.y;
        }
        return { min: { x: mnX, y: mnY }, max: { x: mxX, y: mxY } };
      }
      return null;
    case "arc":
      return {
        min: { x: node.c.x - node.r, y: node.c.y - node.r },
        max: { x: node.c.x + node.r, y: node.c.y + node.r },
      };
    case "group":
      return null;
    default:
      return null;
  }
}

/** Recursively compute world-space bbox of a node and its children. */
function computeNodeWorldBBox(
  node: SceneNode,
  parentTransform: Mat = identity(),
): { min: { x: number; y: number }; max: { x: number; y: number } } | null {
  const localTransform = (node as any).transform ?? identity();
  const worldTransform = (typeof localTransform === 'object' && localTransform.length === 6)
    ? multiplyMatrices(parentTransform, localTransform)
    : parentTransform;

  if (node.kind === "group") {
    let combined: { min: { x: number; y: number }; max: { x: number; y: number } } | null = null;
    for (const child of (node as any).children ?? []) {
      const childBox = computeNodeWorldBBox(child, worldTransform);
      if (childBox) {
        combined = combined ? mergeBBoxes(combined, childBox) : childBox;
      }
    }
    return combined;
  }

  const localBox = getNodeLocalBBox(node);
  if (!localBox) return null;

  return transformBBox(localBox, worldTransform);
}

/** Multiply two 2D affine matrices [a,b,c,d,e,f]. */
function multiplyMatrices(m1: Mat, m2: Mat): Mat {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

/** Merge two bboxes. */
function mergeBBoxes(
  a: { min: { x: number; y: number }; max: { x: number; y: number } },
  b: { min: { x: number; y: number }; max: { x: number; y: number } },
): { min: { x: number; y: number }; max: { x: number; y: number } } {
  return {
    min: { x: Math.min(a.min.x, b.min.x), y: Math.min(a.min.y, b.min.y) },
    max: { x: Math.max(a.max.x, b.max.x), y: Math.max(a.max.y, b.max.y) },
  };
}

/**
 * Check if a scene's content is within its viewBox.
 * Adds issues to the provided array for any violations.
 */
export function checkInBounds(
  scene: Scene,
  where: string,
  issues: Array<{ code: string; message: string }>,
  tolerance = 2,
): void {
  if (scene.width <= 0 || scene.height <= 0) {
    issues.push({ code: "BAD_VIEWBOX", message: `${where}: non-positive viewBox (${scene.width}×${scene.height})` });
    return;
  }

  const viewBox = {
    min: { x: -tolerance, y: -tolerance },
    max: { x: scene.width + tolerance, y: scene.height + tolerance },
  };

  for (let i = 0; i < scene.nodes.length; i++) {
    const node = scene.nodes[i];
    const nodeBox = computeNodeWorldBBox(node);
    
    if (nodeBox && !bboxesIntersect(viewBox, nodeBox, tolerance)) {
      const overflowX = nodeBox.min.x < viewBox.min.x 
        ? viewBox.min.x - nodeBox.min.x 
        : nodeBox.max.x > viewBox.max.x 
          ? nodeBox.max.x - viewBox.max.x 
          : 0;
      const overflowY = nodeBox.min.y < viewBox.min.y 
        ? viewBox.min.y - nodeBox.min.y 
        : nodeBox.max.y > viewBox.max.y 
          ? nodeBox.max.y - viewBox.max.y 
          : 0;
      
      issues.push({
        code: "OUT_OF_BOUNDS",
        message: `${where}[${i}] (${node.kind}): exceeds viewBox by ${overflowX.toFixed(1)}px x, ${overflowY.toFixed(1)}px y`,
      });
    }
  }
}

/**
 * Quick check: return true if scene is fully in bounds.
 */
export function isSceneInBounds(scene: Scene, tolerance = 2): boolean {
  if (scene.width <= 0 || scene.height <= 0) return false;
  
  const viewBox = {
    min: { x: -tolerance, y: -tolerance },
    max: { x: scene.width + tolerance, y: scene.height + tolerance },
  };

  for (const node of scene.nodes) {
    const nodeBox = computeNodeWorldBBox(node);
    if (nodeBox && !bboxesIntersect(viewBox, nodeBox, tolerance)) {
      return false;
    }
  }
  return true;
}