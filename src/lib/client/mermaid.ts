import { browser } from "$app/env";
import { Theme } from "#lib/theme.js";

export type MermaidTheme = "dark" | "default";

/**
 * Map an application {@link Theme} to a Mermaid theme identifier.
 * @param theme Application theme.
 * @returns Mermaid theme name.
 */
export function toMermaidTheme(theme: Theme): MermaidTheme {
  return theme === Theme.Dark ? "dark" : "default";
}

/**
 * Lazily import Mermaid and render diagram code to an SVG string.
 * @param id Unique DOM identifier for the rendered diagram.
 * @param code Mermaid diagram definition.
 * @param theme Application theme or explicit Mermaid theme name.
 * @returns Rendered SVG markup, or `null` if unavailable or rendering fails.
 */
export async function renderMermaid(
  id: string,
  code: string,
  theme: Theme | MermaidTheme,
): Promise<string | null> {
  if (!browser) return null;
  const trimmed = code.trim();
  if (!trimmed) return null;

  const mermaidTheme: MermaidTheme =
    theme === "dark" || theme === "default" ? theme : toMermaidTheme(theme);

  try {
    const { default: mermaid } = await import("mermaid");
    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: mermaidTheme,
    });
    const { svg } = await mermaid.render(id, trimmed);
    return svg;
  } catch (error) {
    console.debug("Mermaid failed to render", error);
    return null;
  }
}
