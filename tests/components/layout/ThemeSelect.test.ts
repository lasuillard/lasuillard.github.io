// @vitest-environment happy-dom
import ThemeSelect from "#components/layout/ThemeSelect.svelte";
import { themeService } from "#lib/services/theme.js";
import { themeStore } from "#lib/stores/theme.svelte.js";
import { Theme } from "#lib/theme.js";
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, vi } from "vitest";
import { it } from "../../_helpers/vitest";

vi.mock("#lib/services/theme.js", () => ({
  themeService: {
    toggleTheme: vi.fn(),
  },
}));

describe("ThemeSelect", () => {
  beforeEach(() => {
    themeStore.reset();
    vi.mocked(themeService.toggleTheme).mockImplementation(() => {
      const next = themeStore.current === Theme.Dark ? Theme.Light : Theme.Dark;
      themeStore.set(next);
      return next;
    });
  });

  afterEach(() => {
    themeStore.reset();
  });

  it("reflects initial themeStore state and toggles via themeService.toggleTheme()", async ({
    user,
  }) => {
    themeStore.set(Theme.Light);
    const { getByRole, getByLabelText } = render(ThemeSelect);

    expect(getByLabelText("테마 전환")).toBeTruthy();
    const toggle = getByRole("checkbox") as HTMLInputElement;
    expect(toggle.checked).toBe(false);

    await user.click(toggle);
    await tick();
    expect(themeService.toggleTheme).toHaveBeenCalledTimes(1);
    expect(themeStore.current).toBe(Theme.Dark);
    expect(toggle.checked).toBe(true);

    await user.click(toggle);
    await tick();
    expect(themeService.toggleTheme).toHaveBeenCalledTimes(2);
    expect(themeStore.current).toBe(Theme.Light);
    expect(toggle.checked).toBe(false);
  });

  it("syncs checkbox state reactively when themeStore updates externally", async () => {
    themeStore.set(Theme.Dark);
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
});
