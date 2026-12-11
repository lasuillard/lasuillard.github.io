// @vitest-environment happy-dom
import MermaidViewer from "#components/content/MermaidViewer.svelte";
import { themeStore } from "#lib/stores/theme.svelte.js";
import { Theme } from "#lib/theme.js";
import { fireEvent, render, waitFor } from "@testing-library/svelte";
import mermaid from "mermaid";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, vi } from "vitest";
import { it } from "../../_helpers/vitest";

vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn(),
  },
}));

beforeEach(() => {
  themeStore.reset();
  vi.mocked(mermaid.render).mockResolvedValue({
    svg: '<svg data-testid="mock-mermaid-svg"><g></g></svg>',
    diagramType: "flowchart",
  });
});

afterEach(() => {
  themeStore.reset();
});

describe("MermaidViewer", () => {
  it("renders mermaid diagram with current theme and re-renders on theme store change", async () => {
    vi.mocked(mermaid.render)
      .mockResolvedValueOnce({
        svg: '<svg data-testid="light-svg"><g></g></svg>',
        diagramType: "flowchart",
      })
      .mockResolvedValueOnce({
        svg: '<svg data-testid="dark-svg"><g></g></svg>',
        diagramType: "flowchart",
      });

    themeStore.set(Theme.Light);
    const { getByTestId, queryByTestId } = render(MermaidViewer, {
      code: "graph LR\n  A --> B",
    });

    await waitFor(() => {
      expect(mermaid.initialize).toHaveBeenCalledWith(
        expect.objectContaining({ theme: "default" }),
      );
      expect(getByTestId("light-svg")).toBeTruthy();
    });

    themeStore.set(Theme.Dark);
    await tick();

    await waitFor(() => {
      expect(mermaid.initialize).toHaveBeenCalledWith(
        expect.objectContaining({ theme: "dark" }),
      );
      expect(getByTestId("dark-svg")).toBeTruthy();
      expect(queryByTestId("light-svg")).toBeNull();
    });
  });

  it("opens and closes fullscreen modal while hiding and restoring inline SVG", async ({
    user,
  }) => {
    const { getByTestId, getByRole } = render(MermaidViewer, {
      code: "graph LR\n  A --> B",
    });

    const inlineContent = getByTestId("mermaid-content");
    await waitFor(() => {
      expect(
        inlineContent.querySelector('[data-testid="mock-mermaid-svg"]'),
      ).toBeTruthy();
    });

    const modal = getByTestId("mermaid-modal") as HTMLDialogElement;
    modal.showModal = vi.fn(() => {
      modal.setAttribute("open", "");
    });
    modal.close = vi.fn(() => {
      modal.removeAttribute("open");
    });

    await user.click(getByRole("button", { name: "크게 보기" }));

    expect(modal.showModal).toHaveBeenCalledTimes(1);
    expect(
      inlineContent.querySelector('[data-testid="mock-mermaid-svg"]'),
    ).toBeNull();

    // Nested modal viewer mounts non-expandable diagram
    await waitFor(() => {
      expect(
        modal.querySelector('[data-testid="mock-mermaid-svg"]'),
      ).toBeTruthy();
    });
    expect(modal.querySelector('[aria-label="크게 보기"]')).toBeNull();

    // Close modal via close button restores inline SVG
    const closeBtn = modal.querySelector(
      '[aria-label="닫기"]',
    ) as HTMLButtonElement;
    await user.click(closeBtn);

    expect(modal.close).toHaveBeenCalled();
    await waitFor(() => {
      expect(
        inlineContent.querySelector('[data-testid="mock-mermaid-svg"]'),
      ).toBeTruthy();
    });
  });

  it("restores inline SVG when dialog emits native close event", async ({
    user,
  }) => {
    const { getByTestId, getByRole } = render(MermaidViewer, {
      code: "graph LR\n  A --> B",
    });

    const inlineContent = getByTestId("mermaid-content");
    await waitFor(() => {
      expect(
        inlineContent.querySelector('[data-testid="mock-mermaid-svg"]'),
      ).toBeTruthy();
    });

    const modal = getByTestId("mermaid-modal") as HTMLDialogElement;
    modal.showModal = vi.fn(() => modal.setAttribute("open", ""));
    modal.close = vi.fn(() => modal.removeAttribute("open"));

    await user.click(getByRole("button", { name: "크게 보기" }));
    expect(
      inlineContent.querySelector('[data-testid="mock-mermaid-svg"]'),
    ).toBeNull();

    await fireEvent(modal, new Event("close"));
    await waitFor(() => {
      expect(
        inlineContent.querySelector('[data-testid="mock-mermaid-svg"]'),
      ).toBeTruthy();
    });
  });

  it("omits expand button and modal dialog when expandable is false", async () => {
    const { queryByRole, queryByTestId, getByTestId } = render(MermaidViewer, {
      code: "graph LR\n  A --> B",
      expandable: false,
    });

    await waitFor(() => {
      expect(getByTestId("mock-mermaid-svg")).toBeTruthy();
    });

    expect(queryByRole("button", { name: "크게 보기" })).toBeNull();
    expect(queryByTestId("mermaid-modal")).toBeNull();
  });

  it("ignores stale render completion when theme changes while rendering", async () => {
    type RenderResult = Awaited<ReturnType<typeof mermaid.render>>;
    let resolveFirst!: (value: RenderResult) => void;
    let resolveSecond!: (value: RenderResult) => void;

    vi.mocked(mermaid.render)
      .mockImplementationOnce(
        () =>
          new Promise<RenderResult>((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<RenderResult>((resolve) => {
            resolveSecond = resolve;
          }),
      );

    themeStore.set(Theme.Light);
    const { getByTestId, queryByTestId } = render(MermaidViewer, {
      code: "graph LR\n  A --> B",
    });

    await waitFor(() => {
      expect(mermaid.render).toHaveBeenCalledTimes(1);
    });

    // Trigger a newer render before the first resolves
    themeStore.set(Theme.Dark);
    await tick();

    await waitFor(() => {
      expect(mermaid.render).toHaveBeenCalledTimes(2);
    });

    // Newer render finishes first
    resolveSecond({
      svg: '<svg data-testid="fresh-svg"><g></g></svg>',
      diagramType: "flowchart",
    });
    await waitFor(() => {
      expect(getByTestId("fresh-svg")).toBeTruthy();
    });

    // Stale first render resolves afterwards and must be discarded
    resolveFirst({
      svg: '<svg data-testid="stale-svg"><g></g></svg>',
      diagramType: "flowchart",
    });
    await Promise.resolve();
    await tick();

    expect(getByTestId("fresh-svg")).toBeTruthy();
    expect(queryByTestId("stale-svg")).toBeNull();
  });

  it("skips rendering when diagram code is blank", async () => {
    render(MermaidViewer, { code: "   \n\t  " });
    await tick();
    await Promise.resolve();

    expect(mermaid.render).not.toHaveBeenCalled();
  });
});
