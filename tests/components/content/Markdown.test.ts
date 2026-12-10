// @vitest-environment happy-dom
import Markdown from "#components/content/Markdown.svelte";
import { copyToClipboard } from "#lib/client/clipboard.js";
import { render as renderMarkdown } from "#lib/markdown.js";
import { fireEvent, render, waitFor } from "@testing-library/svelte";
import mermaid from "mermaid";
import { tick } from "svelte";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn(),
  },
}));

vi.mock("#lib/client/clipboard.js", () => ({
  copyToClipboard: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(mermaid.render).mockResolvedValue({
    svg: '<svg data-testid="mock-mermaid-svg"><g></g></svg>',
    diagramType: "flowchart",
  });
  vi.mocked(copyToClipboard).mockReset();
  vi.mocked(copyToClipboard).mockResolvedValue(true);
});

it("render with parsed content", async () => {
  const { content } = await renderMarkdown(`# Lorem Ipsum

Lorem Ipsum is simply dummy text of the printing and typesetting industry.`);
  const { container } = render(Markdown, { content, children: undefined });
  expect(container.innerHTML).toMatchInlineSnapshot(`
		"<!----><!----><div class="contents"><h1 id="lorem-ipsum"><a href="#lorem-ipsum">Lorem Ipsum</a></h1>
		<p>Lorem Ipsum is simply dummy text of the printing and typesetting industry.</p></div><!----> <!---->"
	`);
});

it("render with nothing", async () => {
  const { container } = render(Markdown);
  expect(container.innerHTML).toMatchInlineSnapshot(
    `"<!----><div class="hidden"><!----></div>"`,
  );
});

it("shows footnote preview when hovering footnote reference", async () => {
  const { content } = await renderMarkdown(
    "Hello world[^1]\n\n[^1]: My footnote text",
  );
  const { container } = render(Markdown, { content, children: undefined });
  await waitFor(() => {
    expect(container.querySelector("a[data-footnote-ref]")).toBeTruthy();
  });

  const ref = container.querySelector(
    "a[data-footnote-ref]",
  ) as HTMLAnchorElement;
  await fireEvent.mouseEnter(ref);

  await waitFor(() => {
    const preview = document.querySelector('[data-testid="footnote-preview"]');
    expect(preview).toBeTruthy();
    expect(preview?.textContent).toContain("My footnote text");
  });
});

it("does not initialize footnote previews after unmount", async () => {
  const { content } = await renderMarkdown(
    "Hello world[^1]\n\n[^1]: My footnote text",
  );
  const { unmount } = render(Markdown, { content, children: undefined });
  const appendChild = vi.spyOn(document.body, "appendChild");

  unmount();
  await tick();
  await Promise.resolve();

  expect(appendChild).not.toHaveBeenCalled();
});

it("mounts MermaidViewer for mermaid code blocks", async () => {
  const { content } = await renderMarkdown(
    "```mermaid\ngraph LR\n  A --> B\n```",
  );
  const { getByTestId } = render(Markdown, { content, children: undefined });
  await waitFor(() => {
    expect(getByTestId("mermaid-viewer")).toBeTruthy();
  });
});

it("mounts CodeBlock for fenced code blocks scoped to container without article.prose", async () => {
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

  const copyButton = getByRole("button", { name: "Copy code to clipboard" });
  await fireEvent.click(copyButton);

  await waitFor(() => {
    expect(copyToClipboard).toHaveBeenCalledWith("const a = 1;\nconst b = 2;");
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
    getByRole("button", { name: "Copy code to clipboard" }),
  );
  await fireEvent.click(copyButton);
  await waitFor(() => {
    expect(copyButton.getAttribute("data-copied")).toBe("true");
  });

  clearTimeoutSpy.mockClear();
  unmount();

  expect(clearTimeoutSpy).toHaveBeenCalled();
});

it.todo("render with raw markdown input slot"); // https://github.com/testing-library/svelte-testing-library/issues/48
