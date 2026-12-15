// @vitest-environment happy-dom
import Toc from "#routes/blog/[slug]/Toc.svelte";
import { fireEvent, render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

/**
 * Builds a sample article container with nested headings for ToC tests.
 * @returns Container div populated with linked headings.
 */
function createSampleContent(): HTMLDivElement {
  const content = document.createElement("div");
  content.innerHTML = `
    <h1 id="intro"><a href="#intro">Introduction</a></h1>
    <h2 id="setup"><a href="#setup">Setup</a></h2>
    <h3 id="install"><a href="#install">Install</a></h3>
    <h2 id="usage"><a href="#usage">Usage</a></h2>
  `;
  return content;
}

describe("Toc", () => {
  it("starts collapsed and expands on mouseenter, then collapses on mouseleave", async () => {
    const { getByTestId, getByRole, queryByRole } = render(Toc, {
      content: createSampleContent(),
    });

    const aside = getByTestId("toc");
    const openButton = getByRole("button", { name: "목차 열기" });
    expect(openButton.getAttribute("aria-expanded")).toBe("false");
    expect(queryByRole("navigation")).toBeNull();

    await fireEvent.mouseEnter(aside);
    expect(queryByRole("button", { name: "목차 열기" })).toBeNull();
    const nav = getByRole("navigation", { name: "목차 링크" });
    expect(nav.querySelectorAll("a")).toHaveLength(4);

    await fireEvent.mouseLeave(aside);
    expect(queryByRole("navigation")).toBeNull();
    expect(
      getByRole("button", { name: "목차 열기" }).getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("expands on collapsed button click and collapses on Escape key", async () => {
    const { getByRole, queryByRole } = render(Toc, {
      content: createSampleContent(),
    });

    await fireEvent.click(getByRole("button", { name: "목차 열기" }));
    expect(getByRole("navigation", { name: "목차 링크" })).toBeTruthy();

    // Non-Escape keys keep ToC expanded
    await fireEvent.keyDown(window, { key: "Enter" });
    expect(getByRole("navigation", { name: "목차 링크" })).toBeTruthy();

    // Escape collapses ToC
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(queryByRole("navigation")).toBeNull();
    expect(
      getByRole("button", { name: "목차 열기" }).getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("forwards activeId to nested TocTree heading links via aria-current", async () => {
    const { getByRole } = render(Toc, {
      content: createSampleContent(),
      activeId: "#setup",
    });

    await fireEvent.click(getByRole("button", { name: "목차 열기" }));

    expect(
      getByRole("link", { name: "Setup" }).getAttribute("aria-current"),
    ).toBe("location");
    expect(
      getByRole("link", { name: "Introduction" }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("renders cleanly when content has no headings", async () => {
    const { getByRole } = render(Toc, {
      content: document.createElement("div"),
    });

    const openButton = getByRole("button", { name: "목차 열기" });
    expect(openButton.getAttribute("aria-expanded")).toBe("false");

    await fireEvent.click(openButton);
    const nav = getByRole("navigation", { name: "목차 링크" });
    expect(nav.querySelectorAll("a")).toHaveLength(0);
  });
});
