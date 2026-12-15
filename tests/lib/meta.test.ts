import { m } from "#lib/i18n/index.js";
import { titleWithSuffix } from "#lib/meta.js";
import { describe, expect, it } from "vitest";

describe(titleWithSuffix, () => {
  it("returns title formatted with the i18n site suffix", () => {
    expect(titleWithSuffix("About Me")).toEqual("About Me • lasuillard's Blog");
    expect(titleWithSuffix("블로그")).toEqual(m.meta.titleWithSuffix("블로그"));
  });

  it("returns localized untitled fallback when title is undefined or empty", () => {
    expect(titleWithSuffix(undefined)).toEqual(m.meta.untitled);
    expect(titleWithSuffix("")).toEqual(m.meta.untitled);
  });
});
