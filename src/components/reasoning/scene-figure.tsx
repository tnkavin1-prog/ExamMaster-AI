"use client";

import { useTheme } from "next-themes";
import { useMemo } from "react";
import { renderSvg } from "@/lib/reasoning/client";
import type { Scene } from "@/reasoning/engine/scene/types";
import { cn } from "@/lib/utils";

/**
 * Renders a procedurally-generated figure (Scene) as inline SVG. The SVG string
 * comes from the engine (no user input), so dangerouslySetInnerHTML is safe.
 * Palette follows the active theme; colours never encode the answer (a11y).
 */
export function SceneFigure({
  scene,
  className,
  title,
}: {
  scene: Scene;
  className?: string;
  title?: string;
}) {
  const { resolvedTheme } = useTheme();
  const svg = useMemo(() => {
    const palette = resolvedTheme === "dark" ? "dark" : "light";
    return renderSvg(scene, { palette, title: title ?? scene.label });
  }, [scene, resolvedTheme, title]);

  return (
    <div
      className={cn("inline-flex items-center justify-center [&>svg]:h-full [&>svg]:w-full", className)}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
