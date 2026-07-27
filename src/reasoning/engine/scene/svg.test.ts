import { describe, it, expect } from "vitest";
import { renderSvg } from "./svg";
import { canonicalKeyOriented } from "../core/canonical";
import { regularPolygon, pt, transformPoints, mReflectX } from "../core/geometry";
import type { Scene } from "./types";

function triangleScene(): Scene {
  return {
    width: 100,
    height: 100,
    label: "A triangle",
    nodes: [
      { kind: "polygon", points: [pt(20, 80), pt(80, 80), pt(50, 20)], style: { fill: "fill", stroke: "ink" } },
    ],
  };
}

describe("SVG serializer", () => {
  it("is deterministic for the same scene + palette", () => {
    const a = renderSvg(triangleScene(), { palette: "light" });
    const b = renderSvg(triangleScene(), { palette: "light" });
    expect(a).toBe(b);
  });

  it("emits a valid-looking svg root with viewBox and a11y role", () => {
    const svg = renderSvg(triangleScene(), { palette: "light" });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('viewBox="0 0 100 100"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain("<title>A triangle</title>");
    expect(svg.endsWith("</svg>")).toBe(true);
  });

  it("resolves palette tokens to colors", () => {
    const svg = renderSvg(triangleScene(), { palette: "light" });
    expect(svg).toContain("#111827"); // ink
  });

  it("escapes XML in text/labels", () => {
    const scene: Scene = {
      width: 50,
      height: 50,
      label: 'A < B & "C"',
      nodes: [{ kind: "text", at: pt(25, 25), value: "x < y & z" }],
    };
    const svg = renderSvg(scene);
    expect(svg).toContain("A &lt; B &amp; &quot;C&quot;");
    expect(svg).toContain("x &lt; y &amp; z");
    expect(svg).not.toContain("x < y");
  });

  it("dark palette differs from light (but geometry identical)", () => {
    const light = renderSvg(triangleScene(), { palette: "light" });
    const dark = renderSvg(triangleScene(), { palette: "dark" });
    expect(light).not.toBe(dark);
    // strip colors → geometry must match
    const strip = (s: string) => s.replace(/(fill|stroke)="[^"]*"/g, "");
    expect(strip(light)).toBe(strip(dark));
  });

  it("golden snapshot (locks output format)", () => {
    expect(renderSvg(triangleScene(), { palette: "light" })).toMatchInlineSnapshot(
      `"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="A triangle"><title>A triangle</title><path fill="#e5e7eb" stroke="#111827" stroke-width="2" stroke-linejoin="round" d="M 20 80 L 80 80 L 50 20 Z" /></svg>"`,
    );
  });
});

describe("structural comparison", () => {
  it("a mirrored triangle has a different oriented canonical key", () => {
    const tri = [pt(20, 80), pt(80, 80), pt(50, 20)];
    const mirrored = transformPoints(mReflectX(50), tri);
    expect(canonicalKeyOriented(tri)).not.toBe(canonicalKeyOriented(mirrored));
  });

  it("translation/scale does NOT change the oriented canonical key", () => {
    const tri = regularPolygon(3, pt(0, 0), 10);
    const moved = transformPoints(
      [2, 0, 0, 2, 33, 44], // scale 2 + translate
      tri,
    );
    expect(canonicalKeyOriented(tri)).toBe(canonicalKeyOriented(moved));
  });
});
