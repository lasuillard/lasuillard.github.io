// @vitest-environment happy-dom
import type { TreeNode } from "#lib/toc.js";
import TocTree from "#routes/blog/[slug]/TocTree.svelte";
import { render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

/**
 * Creates a heading element containing an optional anchor link.
 * @param tag Heading tag name (e.g. "h1", "h2").
 * @param text Heading label text.
 * @param href Optional anchor href attribute.
 * @returns Heading HTMLElement for TocTree tests.
 */
function makeHeading(
  tag: "h1" | "h2" | "h3",
  text: string,
  href?: string,
): HTMLElement {
  const heading = document.createElement(tag);
  if (href !== undefined) {
    const anchor = document.createElement("a");
    anchor.setAttribute("href", href);
    anchor.textContent = text;
    heading.appendChild(anchor);
  } else {
    heading.textContent = text;
  }
  return heading;
}

describe("TocTree", () => {
  const sampleTree: TreeNode<HTMLElement> = {
    data: makeHeading("h1", "Parent Heading", "#parent-heading"),
    children: [
      {
        data: makeHeading("h2", "Child One", "#child-one"),
        children: [
          {
            data: makeHeading("h3", "Grandchild", "#grandchild"),
            children: [],
          },
        ],
      },
      {
        data: makeHeading("h2", "Child Two", "#child-two"),
        children: [],
      },
    ],
  };

  it("renders collapsed indicators without anchor links or nested lists when isHovered is false", () => {
    const { container, getAllByTestId, queryByRole } = render(TocTree, {
      tree: sampleTree,
      isHovered: false,
    });

    expect(getAllByTestId("toc-tree")).toHaveLength(4);
    expect(queryByRole("link")).toBeNull();
    expect(container.querySelector("ul")).toBeNull();
  });

  it("renders heading links and recursively nests child ul elements when isHovered is true", () => {
    const { container, getByRole } = render(TocTree, {
      tree: sampleTree,
      isHovered: true,
    });

    expect(
      getByRole("link", { name: "Parent Heading" }).getAttribute("href"),
    ).toBe("#parent-heading");
    expect(getByRole("link", { name: "Child One" }).getAttribute("href")).toBe(
      "#child-one",
    );
    expect(getByRole("link", { name: "Grandchild" }).getAttribute("href")).toBe(
      "#grandchild",
    );
    expect(getByRole("link", { name: "Child Two" }).getAttribute("href")).toBe(
      "#child-two",
    );

    // Parent has a child <ul>, Child One has a nested <ul>, leaves do not
    const lists = container.querySelectorAll("ul");
    expect(lists).toHaveLength(2);
    expect(lists[0].contains(lists[1])).toBe(true);
  });

  it('sets aria-current="location" on the active heading link including percent-encoded Korean IDs', async () => {
    const koreanTree: TreeNode<HTMLElement> = {
      data: makeHeading(
        "h2",
        "시작하기",
        "#%EC%8B%9C%EC%9E%91%ED%95%98%EA%B8%B0",
      ),
      children: [
        {
          data: makeHeading("h3", "설치", "#설치"),
          children: [],
        },
      ],
    };

    const { getByRole, rerender } = render(TocTree, {
      tree: koreanTree,
      isHovered: true,
      activeId: "#시작하기",
    });

    expect(
      getByRole("link", { name: "시작하기" }).getAttribute("aria-current"),
    ).toBe("location");
    expect(
      getByRole("link", { name: "설치" }).getAttribute("aria-current"),
    ).toBeNull();

    // Encoded activeId matches decoded link href
    await rerender({
      tree: koreanTree,
      isHovered: true,
      activeId: "#%EC%84%A4%EC%B9%98",
    });

    expect(
      getByRole("link", { name: "시작하기" }).getAttribute("aria-current"),
    ).toBeNull();
    expect(
      getByRole("link", { name: "설치" }).getAttribute("aria-current"),
    ).toBe("location");
  });

  it("handles malformed URI encodings and headings without anchors safely", () => {
    const malformedTree: TreeNode<HTMLElement> = {
      data: makeHeading("h2", "Malformed", "#%E0%A4%A"),
      children: [
        {
          data: makeHeading("h3", "No Anchor"),
          children: [],
        },
      ],
    };

    const { container } = render(TocTree, {
      tree: malformedTree,
      isHovered: true,
      activeId: "#%E0%A4%B",
    });

    const anchors = container.querySelectorAll("a");
    expect(anchors).toHaveLength(2);
    expect(anchors[0].getAttribute("aria-current")).toBeNull();
    expect(anchors[1].getAttribute("href")).toBe("");
    expect(anchors[1].getAttribute("aria-current")).toBeNull();
  });
});
