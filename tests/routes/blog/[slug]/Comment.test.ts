// @vitest-environment happy-dom
// @vitest-environment-options { "settings": { "handleDisabledFileLoadingAsSuccess": true } }
import { themeStore } from "#lib/stores/theme.svelte.js";
import { Theme } from "#lib/theme.js";
import Comment from "#routes/blog/[slug]/Comment.svelte";
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

describe("Comment", () => {
  beforeEach(() => {
    themeStore.reset();
  });

  afterEach(() => {
    themeStore.reset();
  });

  it("mounts utterances script with expected attributes and defaults to github-light", () => {
    const { getByTestId } = render(Comment);
    const container = getByTestId("utterances");
    const script = container.querySelector("script");

    expect(script).toBeTruthy();
    expect(script?.getAttribute("src")).toBe("https://utteranc.es/client.js");
    expect(script?.getAttribute("repo")).toBe(
      "lasuillard/lasuillard.github.io",
    );
    expect(script?.getAttribute("issue-term")).toBe("pathname");
    expect(script?.getAttribute("label")).toBe("comment");
    expect(script?.getAttribute("theme")).toBe("github-light");
    expect(script?.getAttribute("crossorigin")).toBe("anonymous");
    expect(script?.async).toBe(true);
  });

  it("remounts utterances container and updates script theme when themeStore changes", async () => {
    const { getByTestId } = render(Comment);

    const initialContainer = getByTestId("utterances");
    expect(
      initialContainer.querySelector("script")?.getAttribute("theme"),
    ).toBe("github-light");

    themeStore.set(Theme.Dark);
    await tick();

    const darkContainer = getByTestId("utterances");
    expect(darkContainer).not.toBe(initialContainer);
    expect(initialContainer.innerHTML).toBe("");
    expect(darkContainer.querySelector("script")?.getAttribute("theme")).toBe(
      "github-dark",
    );

    themeStore.set(Theme.Light);
    await tick();

    const lightContainer = getByTestId("utterances");
    expect(lightContainer).not.toBe(darkContainer);
    expect(darkContainer.innerHTML).toBe("");
    expect(lightContainer.querySelector("script")?.getAttribute("theme")).toBe(
      "github-light",
    );
  });

  it("clears utterances script container on unmount", () => {
    const { getByTestId, unmount } = render(Comment);
    const container = getByTestId("utterances");
    expect(container.querySelector("script")).toBeTruthy();

    unmount();

    expect(container.innerHTML).toBe("");
  });
});
