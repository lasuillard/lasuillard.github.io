import { isTheme, Theme } from "#lib/theme.js";
import { describe, expect, it } from "vitest";

describe(isTheme, () => {
  it("returns true for known Theme enum values", () => {
    for (const theme of Object.values(Theme)) {
      expect(isTheme(theme)).toBe(true);
    }
  });

  it("returns false for unknown string values", () => {
    expect(isTheme("crispy-potato")).toBe(false);
    expect(isTheme("comfortable-sofa")).toBe(false);
    expect(isTheme("bed-is-heaven")).toBe(false);
    expect(isTheme("")).toBe(false);
    expect(isTheme("DARK")).toBe(false);
  });

  it("returns false for non-string values", () => {
    expect(isTheme(null)).toBe(false);
    expect(isTheme(undefined)).toBe(false);
    expect(isTheme(123)).toBe(false);
    expect(isTheme(true)).toBe(false);
    expect(isTheme({})).toBe(false);
    expect(isTheme([])).toBe(false);
  });
});
