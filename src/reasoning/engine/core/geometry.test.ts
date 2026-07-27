import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  pt,
  apply,
  mRotate,
  mReflectX,
  mReflectY,
  matMul,
  identity,
  regularPolygon,
  polygonArea,
  centroid,
  transformPoints,
  pointsApproxEqual,
  pointInPolygon,
  bbox,
  round,
} from "./geometry";

describe("affine transforms", () => {
  it("rotating 360° returns to start", () => {
    const p = pt(3, 5);
    const r = apply(mRotate(360), p);
    expect(round(r.x, 6)).toBe(3);
    expect(round(r.y, 6)).toBe(5);
  });

  it("rotating 90° four times = identity", () => {
    const pts = regularPolygon(5, pt(0, 0), 10);
    let m = identity();
    for (let i = 0; i < 4; i++) m = matMul(mRotate(90), m);
    expect(pointsApproxEqual(transformPoints(m, pts), pts, 1e-6)).toBe(true);
  });

  it("mirrorX twice = identity", () => {
    fc.assert(
      fc.property(fc.double({ min: -100, max: 100, noNaN: true }), fc.double({ min: -100, max: 100, noNaN: true }), (x, y) => {
        const p = pt(x, y);
        const once = apply(mReflectX(0), p);
        const twice = apply(mReflectX(0), once);
        expect(round(twice.x, 6)).toBe(round(x, 6));
        expect(round(twice.y, 6)).toBe(round(y, 6));
      }),
      { numRuns: 100 },
    );
  });

  it("mirrorX flips x sign about the axis, preserves y", () => {
    const p = pt(4, 7);
    const r = apply(mReflectX(0), p);
    expect(r.x).toBe(-4);
    expect(r.y).toBe(7);
  });

  it("mirrorY (water image) flips y, preserves x", () => {
    const p = pt(4, 7);
    const r = apply(mReflectY(0), p);
    expect(r.x).toBe(4);
    expect(r.y).toBe(-7);
  });

  it("reflection reverses polygon orientation (signed area sign flips)", () => {
    const tri = [pt(0, 0), pt(10, 0), pt(0, 10)];
    const reflected = transformPoints(mReflectX(0), tri);
    // areas equal in magnitude
    expect(round(polygonArea(reflected), 4)).toBe(round(polygonArea(tri), 4));
  });
});

describe("polygons", () => {
  it("regular polygon has expected vertex count and is centered", () => {
    const c = pt(50, 50);
    const poly = regularPolygon(6, c, 20);
    expect(poly).toHaveLength(6);
    const cen = centroid(poly);
    expect(round(cen.x, 4)).toBe(50);
    expect(round(cen.y, 4)).toBe(50);
  });

  it("regular hexagon area ≈ (3√3/2) r²", () => {
    const r = 20;
    const poly = regularPolygon(6, pt(0, 0), r);
    const expected = (3 * Math.sqrt(3) / 2) * r * r;
    expect(Math.abs(polygonArea(poly) - expected)).toBeLessThan(1e-6);
  });

  it("centroid is inside a convex polygon", () => {
    const poly = regularPolygon(7, pt(10, 10), 30);
    expect(pointInPolygon(centroid(poly), poly)).toBe(true);
  });

  it("bbox bounds all points", () => {
    const poly = regularPolygon(8, pt(0, 0), 15);
    const b = bbox(poly);
    for (const p of poly) {
      expect(p.x).toBeGreaterThanOrEqual(b.min.x - 1e-9);
      expect(p.x).toBeLessThanOrEqual(b.max.x + 1e-9);
      expect(p.y).toBeGreaterThanOrEqual(b.min.y - 1e-9);
      expect(p.y).toBeLessThanOrEqual(b.max.y + 1e-9);
    }
  });
});

describe("round", () => {
  it("never produces -0", () => {
    expect(Object.is(round(-0.0001, 2), -0)).toBe(false);
    expect(round(-0.0001, 2)).toBe(0);
  });
});
