// @vitest-environment happy-dom
import { renderMermaid, toMermaidTheme } from "#lib/client/mermaid.js";
import { Theme } from "#lib/theme.js";
import mermaid from "mermaid";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn(),
  },
}));

describe("toMermaidTheme", () => {
  it("maps application themes to Mermaid theme names", () => {
    expect(toMermaidTheme(Theme.Dark)).toBe("dark");
    expect(toMermaidTheme(Theme.Light)).toBe("default");
  });
});

describe("renderMermaid", () => {
  beforeEach(() => {
    vi.mocked(mermaid.render).mockResolvedValue({
      svg: "<svg><g></g></svg>",
      diagramType: "flowchart",
    });
  });

  it("lazily initializes and renders Mermaid diagrams with mapped theme", async () => {
    const svg = await renderMermaid(
      "diagram-1",
      "  graph LR\n  A --> B  ",
      Theme.Dark,
    );

    expect(svg).toBe("<svg><g></g></svg>");
    expect(mermaid.initialize).toHaveBeenCalledWith({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: "dark",
    });
    expect(mermaid.render).toHaveBeenCalledWith(
      "diagram-1",
      "graph LR\n  A --> B",
    );
  });

  it("accepts explicit Mermaid theme names", async () => {
    await renderMermaid("diagram-2", "graph TD\n  A --> B", "default");
    expect(mermaid.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ theme: "default" }),
    );
  });

  it("returns null without invoking mermaid for blank diagram code", async () => {
    const svg = await renderMermaid("diagram-empty", "   \n\t ", Theme.Light);
    expect(svg).toBeNull();
    expect(mermaid.initialize).not.toHaveBeenCalled();
    expect(mermaid.render).not.toHaveBeenCalled();
  });

  it("returns null safely when mermaid rendering throws", async () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    vi.mocked(mermaid.render).mockRejectedValueOnce(new Error("syntax error"));

    const svg = await renderMermaid("diagram-bad", "invalid", Theme.Light);

    expect(svg).toBeNull();
    expect(debugSpy).toHaveBeenCalled();
  });
});
