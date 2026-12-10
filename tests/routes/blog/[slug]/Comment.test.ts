// @vitest-environment happy-dom
import { themeStore } from "#lib/stores/theme.svelte.js";
import { Theme } from "#lib/theme.js";
import Comment from "#routes/blog/[slug]/Comment.svelte";
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, expect, it } from "vitest";

beforeEach(() => {
  themeStore.reset();
});

afterEach(() => {
  themeStore.reset();
});

it("has a valid locator and defaults to github-light when theme is unset", () => {
  const { getByTestId } = render(Comment);
  const container = getByTestId("utterances");
  expect(container).toBeTruthy();

  const script = container.querySelector("script");
  expect(script?.getAttribute("theme")).toBe("github-light");
});

it("switches utterances theme reactively when themeStore changes", async () => {
  const { getByTestId } = render(Comment);

  expect(
    getByTestId("utterances").querySelector("script")?.getAttribute("theme"),
  ).toBe("github-light");

  themeStore.set(Theme.Dark);
  await tick();
  expect(
    getByTestId("utterances").querySelector("script")?.getAttribute("theme"),
  ).toBe("github-dark");

  themeStore.set(Theme.Light);
  await tick();
  expect(
    getByTestId("utterances").querySelector("script")?.getAttribute("theme"),
  ).toBe("github-light");
});
