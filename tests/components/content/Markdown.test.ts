// @vitest-environment happy-dom
import Markdown from "#components/content/Markdown.svelte";
import { copyToClipboard } from "#lib/client/clipboard.js";
import { render as renderMarkdown } from "#lib/markdown.js";
import { fireEvent, render, waitFor } from "@testing-library/svelte";
import mermaid from "mermaid";
import { createRawSnippet, tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn(),
  },
}));

vi.mock("#lib/client/clipboard.js", () => ({
  copyToClipboard: vi.fn(),
}));

describe("Markdown", () => {
  beforeEach(() => {
    vi.mocked(mermaid.render).mockResolvedValue({
      svg: '<svg data-testid="mock-mermaid-svg"><g></g></svg>',
      diagramType: "flowchart",
    });
    vi.mocked(copyToClipboard).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders pre-parsed HTML content directly", () => {
    const { getByRole, getByText } = render(Markdown, {
      content:
        '<h1 id="lorem-ipsum"><a href="#lorem-ipsum">Lorem Ipsum</a></h1><p>Body paragraph.</p>',
      children: undefined,
    });

    const heading = getByRole("heading", { level: 1, name: "Lorem Ipsum" });
    expect(heading.getAttribute("id")).toBe("lorem-ipsum");
    expect(
      getByRole("link", { name: "Lorem Ipsum" }).getAttribute("href"),
    ).toBe("#lorem-ipsum");
    expect(getByText("Body paragraph.")).toBeTruthy();
  });

  it("parses and renders raw markdown from children snippet when content is omitted", async () => {
    vi.spyOn(console, "debug").mockImplementation(() => {});
    const children = createRawSnippet(() => ({
      render: () =>
        "<span># Slot Heading\n\nRendered from children slot.</span>",
    }));

    const { getByRole, getByText } = render(Markdown, { children });

    await waitFor(() => {
      expect(
        getByRole("heading", { level: 1, name: "Slot Heading" }),
      ).toBeTruthy();
      expect(getByText("Rendered from children slot.")).toBeTruthy();
    });
  });

  it("mounts MermaidViewer for mermaid code blocks and renders SVG", async () => {
    const { content } = await renderMarkdown(
      "```mermaid\ngraph LR\n  A --> B\n```",
    );
    const { getByTestId, unmount } = render(Markdown, {
      content,
      children: undefined,
    });

    await waitFor(() => {
      expect(getByTestId("mermaid-viewer")).toBeTruthy();
      expect(getByTestId("mock-mermaid-svg")).toBeTruthy();
    });

    unmount();
    expect(document.querySelector('[data-testid="mermaid-viewer"]')).toBeNull();
  });

  it("mounts CodeBlock for fenced code blocks and strips line numbers on copy", async () => {
    const { content } = await renderMarkdown(
      "```typescript\nconst a = 1;\nconst b = 2;\n```",
    );
    const { getByRole, getByText } = render(Markdown, {
      content,
      children: undefined,
    });

    await waitFor(() => {
      expect(getByText("TS")).toBeTruthy();
    });

    const copyButton = getByRole("button", { name: "코드 복사" });
    await fireEvent.click(copyButton);

    await waitFor(() => {
      expect(copyToClipboard).toHaveBeenCalledWith(
        "const a = 1;\nconst b = 2;",
      );
      expect(copyButton.getAttribute("data-copied")).toBe("true");
    });
  });

  it("unmounts mounted CodeBlock and clears its pending timer when Markdown unmounts", async () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");
    const { content } = await renderMarkdown("```js\nconsole.log(1);\n```");
    const { getByRole, unmount } = render(Markdown, {
      content,
      children: undefined,
    });

    const copyButton = await waitFor(() =>
      getByRole("button", { name: "코드 복사" }),
    );
    await fireEvent.click(copyButton);
    await waitFor(() => {
      expect(copyButton.getAttribute("data-copied")).toBe("true");
    });

    clearTimeoutSpy.mockClear();
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });

  it("wires FootnotePreview to footnote references and cancels hydration on early unmount", async () => {
    const { content } = await renderMarkdown(
      "Hello world[^1]\n\n[^1]: My footnote text",
    );
    const { container, getByRole, unmount } = render(Markdown, {
      content,
      children: undefined,
    });

    const ref = await waitFor(
      () =>
        container.querySelector("a[data-footnote-ref]") as HTMLAnchorElement,
    );
    await fireEvent.mouseEnter(ref);

    await waitFor(() => {
      const tooltip = getByRole("tooltip");
      expect(tooltip.textContent).toContain("My footnote text");
      expect(tooltip.textContent).not.toContain("↩");
    });

    unmount();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("does not hydrate components if unmounted before tick resolves", async () => {
    const { content } = await renderMarkdown(
      "Hello world[^1]\n\n```mermaid\ngraph LR\n  A --> B\n```\n\n[^1]: My footnote text",
    );
    const appendChildSpy = vi.spyOn(document.body, "appendChild");
    const { unmount } = render(Markdown, { content, children: undefined });

    appendChildSpy.mockClear();
    unmount();
    await tick();
    await Promise.resolve();

    expect(mermaid.render).not.toHaveBeenCalled();
    expect(appendChildSpy).not.toHaveBeenCalled();
  });
});
