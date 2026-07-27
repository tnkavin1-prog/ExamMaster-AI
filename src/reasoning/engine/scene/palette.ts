// ============================================================================
// Palette — colorblind-safe tokens, light & dark variants.
// ----------------------------------------------------------------------------
// Generators reference TOKENS ("ink", "accent", ...), never raw colors, so the
// renderer can swap palettes for dark mode / high-contrast without touching
// figure logic. The answer is NEVER encoded by hue alone (a11y rule A11).
// ============================================================================

export type PaletteName = "light" | "dark" | "highContrast";

export interface Palette {
  ink: string; // primary stroke
  fill: string; // primary fill for shapes
  accent: string; // secondary emphasis (CB-safe blue)
  warn: string; // tertiary (CB-safe orange)
  muted: string; // light gridlines / guides
  paper: string; // background
  hole: string; // punched holes / negative space marks
}

// Okabe–Ito derived, colorblind-safe.
export const PALETTES: Record<PaletteName, Palette> = {
  light: {
    ink: "#111827",
    fill: "#e5e7eb",
    accent: "#0072b2",
    warn: "#d55e00",
    muted: "#9ca3af",
    paper: "#ffffff",
    hole: "#111827",
  },
  dark: {
    ink: "#f3f4f6",
    fill: "#374151",
    accent: "#56b4e9",
    warn: "#e69f00",
    muted: "#6b7280",
    paper: "#0b1220",
    hole: "#f3f4f6",
  },
  highContrast: {
    ink: "#000000",
    fill: "#ffffff",
    accent: "#0000ff",
    warn: "#aa3300",
    muted: "#555555",
    paper: "#ffffff",
    hole: "#000000",
  },
};

/** Resolve a style token to a concrete color. Pass-through for hex/none. */
export function resolveColor(token: string | undefined, palette: Palette): string | undefined {
  if (token == null) return undefined;
  if (token === "none" || token.startsWith("#") || token.startsWith("rgb")) return token;
  return (palette as unknown as Record<string, string>)[token] ?? token;
}
