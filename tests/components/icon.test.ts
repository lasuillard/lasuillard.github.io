// @vitest-environment happy-dom
import { render } from "@testing-library/svelte";
import type { Component } from "svelte";
import { describe, expect, it } from "vitest";

const iconModules = import.meta.glob<{ default: Component }>(
  "../../src/components/icon/*.svelte",
  {
    eager: true,
  },
);

const iconEntries = Object.entries(iconModules)
  .map(([path, mod]) => ({
    name: path.split("/").pop()!.replace(".svelte", ""),
    Component: mod.default,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

describe("custom brand icon components", () => {
  it("contains only the three retained custom brand icons", () => {
    expect(iconEntries.map((entry) => entry.name)).toEqual([
      "GitHub",
      "Gmail",
      "LinkedIn",
    ]);
  });

  it.each(iconEntries)("renders SVG for custom icon $name", ({ Component }) => {
    const { container } = render(Component);
    expect(container.querySelector("svg")).toBeTruthy();
  });
});
