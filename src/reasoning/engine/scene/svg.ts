// ============================================================================
// SVG serializer — Scene -> deterministic SVG string. Isomorphic (no DOM).
// ----------------------------------------------------------------------------
// The output is byte-stable for a given scene+palette (golden-snapshot safe):
// numbers are rounded, attributes are emitted in a fixed order, and colors are
// resolved from palette tokens.
// ============================================================================

import { round } from "../core/geometry";
import { Path } from "../core/path";
import { PALETTES, resolveColor, type Palette, type PaletteName } from "./palette";
import type { Scene, SceneNode, Style } from "./types";

export interface RenderOptions {
  palette?: PaletteName;
  /** Decimal places for coordinates (default 2). */
  decimals?: number;
  /** Accessible title/description (overrides scene.label). */
  title?: string;
  desc?: string;
  /** Extra class on the root <svg>. */
  className?: string;
}

const DEFAULTS = {
  strokeWidth: 2,
  fill: "none",
  stroke: "ink",
};

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function styleAttrs(style: Style | undefined, palette: Palette, decimals: number): string {
  const s = style ?? {};
  const stroke = resolveColor(s.stroke ?? DEFAULTS.stroke, palette);
  const fill = resolveColor(s.fill ?? DEFAULTS.fill, palette);
  const sw = s.strokeWidth ?? DEFAULTS.strokeWidth;
  const parts: string[] = [];
  if (fill !== undefined) parts.push(`fill="${fill}"`);
  if (stroke !== undefined) parts.push(`stroke="${stroke}"`);
  parts.push(`stroke-width="${round(sw, decimals)}"`);
  if (s.opacity != null) parts.push(`opacity="${round(s.opacity, 3)}"`);
  if (s.dashed) parts.push(`stroke-dasharray="${round(sw * 2, decimals)} ${round(sw * 1.5, decimals)}"`);
  if (s.lineCap) parts.push(`stroke-linecap="${s.lineCap}"`);
  parts.push(`stroke-linejoin="round"`);
  return parts.join(" ");
}

function renderNode(node: SceneNode, palette: Palette, decimals: number): string {
  const n = (v: number) => round(v, decimals);
  const sa = (style?: Style) => styleAttrs(style, palette, decimals);
  switch (node.kind) {
    case "polygon":
      return `<path ${sa(node.style)} d="${Path.polygon(node.points, decimals)}" />`;
    case "polyline":
      return `<path ${sa({ ...node.style, fill: node.style?.fill ?? "none" })} d="${Path.polyline(node.points, decimals)}" />`;
    case "line":
      return `<line ${sa(node.style)} x1="${n(node.a.x)}" y1="${n(node.a.y)}" x2="${n(node.b.x)}" y2="${n(node.b.y)}" />`;
    case "circle":
      return `<circle ${sa(node.style)} cx="${n(node.c.x)}" cy="${n(node.c.y)}" r="${n(node.r)}" />`;
    case "ellipse":
      return `<ellipse ${sa(node.style)} cx="${n(node.c.x)}" cy="${n(node.c.y)}" rx="${n(node.rx)}" ry="${n(node.ry)}" />`;
    case "rect": {
      const rx = node.rx != null ? ` rx="${n(node.rx)}"` : "";
      return `<rect ${sa(node.style)} x="${n(node.x)}" y="${n(node.y)}" width="${n(node.w)}" height="${n(node.h)}"${rx} />`;
    }
    case "path":
      return `<path ${sa(node.style)} d="${node.d}" />`;
    case "arc": {
      const start = {
        x: node.c.x + node.r * Math.cos((node.startDeg * Math.PI) / 180),
        y: node.c.y + node.r * Math.sin((node.startDeg * Math.PI) / 180),
      };
      const end = {
        x: node.c.x + node.r * Math.cos((node.endDeg * Math.PI) / 180),
        y: node.c.y + node.r * Math.sin((node.endDeg * Math.PI) / 180),
      };
      const large = Math.abs(node.endDeg - node.startDeg) > 180 ? 1 : 0;
      const d = new Path(decimals)
        .moveTo(start)
        .arcTo(node.r, node.r, end, large === 1, true)
        .toString();
      return `<path ${sa({ ...node.style, fill: node.style?.fill ?? "none" })} d="${d}" />`;
    }
    case "text": {
      const anchor = node.anchor ?? "middle";
      const fs = node.fontSize ?? 16;
      const fam =
        node.fontFamily === "serif"
          ? "Georgia, serif"
          : node.fontFamily === "mono"
            ? "ui-monospace, monospace"
            : "ui-sans-serif, system-ui, sans-serif";
      const fill = resolveColor(node.style?.fill ?? node.style?.stroke ?? "ink", palette);
      const weight = node.bold ? ` font-weight="700"` : "";
      const rot =
        node.rotate != null ? ` transform="rotate(${round(node.rotate, decimals)} ${n(node.at.x)} ${n(node.at.y)})"` : "";
      return `<text x="${n(node.at.x)}" y="${n(node.at.y)}" font-size="${n(fs)}" font-family="${fam}" text-anchor="${anchor}" dominant-baseline="central" fill="${fill}"${weight}${rot}>${escapeXml(node.value)}</text>`;
    }
    case "group": {
      const inner = node.children.map((c) => renderNode(c, palette, decimals)).join("");
      if (node.transform) {
        const [a, b, c, d, e, f] = node.transform.map((v) => round(v, decimals));
        return `<g transform="matrix(${a} ${b} ${c} ${d} ${e} ${f})">${inner}</g>`;
      }
      return `<g>${inner}</g>`;
    }
  }
}

/** Serialize a Scene to a standalone SVG string. */
export function renderSvg(scene: Scene, opts: RenderOptions = {}): string {
  const palette = PALETTES[opts.palette ?? "light"];
  const decimals = opts.decimals ?? 2;
  const title = opts.title ?? scene.label;
  const cls = opts.className ? ` class="${opts.className}"` : "";

  const bg =
    scene.background !== undefined
      ? `<rect x="0" y="0" width="${scene.width}" height="${scene.height}" fill="${resolveColor(scene.background, palette)}" />`
      : "";

  const titleEl = title ? `<title>${escapeXml(title)}</title>` : "";
  const descEl = opts.desc ? `<desc>${escapeXml(opts.desc)}</desc>` : "";
  const role = title ? ` role="img" aria-label="${escapeXml(title)}"` : "";

  const body = scene.nodes.map((nd) => renderNode(nd, palette, decimals)).join("");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.width} ${scene.height}"${cls}${role}>` +
    titleEl +
    descEl +
    bg +
    body +
    `</svg>`
  );
}

export { type Palette };
