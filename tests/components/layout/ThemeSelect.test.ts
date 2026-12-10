// @vitest-environment happy-dom
import ThemeSelect from "#components/layout/ThemeSelect.svelte";
import { readThemeFromDocument } from "#lib/client/theme.js";
import { themeService } from "#lib/services/theme.js";
import { themeStore } from "#lib/stores/theme.svelte.js";
import { Theme } from "#lib/theme.js";
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, expect } from "vitest";
import { it } from "../../_helpers/vitest";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  themeStore.reset();
  themeService.init();
});

afterEach(() => {
  themeService.destroy();
  themeStore.reset();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

it("has a valid locator", () => {
  const { getByTestId } = render(ThemeSelect);
  expect(getByTestId("theme-select")).toBeTruthy();
});

it("toggles between light and dark themes via themeService", async ({
  user,
}) => {
  const { getByRole } = render(ThemeSelect);
  expect(themeStore.current).toEqual(Theme.Dark);
  expect(readThemeFromDocument()).toEqual(Theme.Dark);

  const toggle = getByRole("checkbox") as HTMLInputElement;
  expect(toggle.checked).toBe(true);

  await user.click(toggle);
  await tick();
  expect(toggle.checked).toBe(false);
  expect(themeStore.current).toEqual(Theme.Light);
  expect(readThemeFromDocument()).toEqual(Theme.Light);

  await user.click(toggle);
  await tick();
  expect(toggle.checked).toBe(true);
  expect(themeStore.current).toEqual(Theme.Dark);
  expect(readThemeFromDocument()).toEqual(Theme.Dark);
});

it("syncs checkbox state when themeStore updates externally", async () => {
  const { getByRole } = render(ThemeSelect);
  const toggle = getByRole("checkbox") as HTMLInputElement;
  expect(toggle.checked).toBe(true);

  themeStore.set(Theme.Light);
  await tick();
  expect(toggle.checked).toBe(false);

  themeStore.set(Theme.Dark);
  await tick();
  expect(toggle.checked).toBe(true);
});

it("has proper accessibility label", () => {
  const { getByLabelText } = render(ThemeSelect);
  expect(getByLabelText("Theme Selection")).toBeTruthy();
});
