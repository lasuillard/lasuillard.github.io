import { kebabCase, omitKeys, quoteJoin } from "#lib/utils.js";
import { describe, expect, it } from "vitest";

describe("omitKeys", () => {
  it("omits specified properties without mutating the original object", () => {
    const source = { a: 1, b: 3, c: 2 };
    expect(omitKeys(source, ["b"])).toEqual({ a: 1, c: 2 });
    expect(source).toEqual({ a: 1, b: 3, c: 2 });
  });

  it("handles empty key arrays, missing keys, and empty objects", () => {
    expect(omitKeys({ a: 1, b: 2 }, [])).toEqual({ a: 1, b: 2 });
    expect(omitKeys({ a: 1, b: 2 }, ["missing"])).toEqual({ a: 1, b: 2 });
    expect(omitKeys({}, ["a"])).toEqual({});
  });
});

describe("quoteJoin", () => {
  it("joins given items into quoted comma-separated text", () => {
    expect(quoteJoin([13, 2.7, "abDg"])).toEqual('"13", "2.7", "abDg"');
  });

  it("handles empty and single-element arrays", () => {
    expect(quoteJoin([])).toBe("");
    expect(quoteJoin(["solo"])).toBe('"solo"');
  });
});

describe("kebabCase", () => {
  it("converts strings to kebab-case across camelCase, Unicode, and punctuation", () => {
    expect(kebabCase("Hello World")).toBe("hello-world");
    expect(kebabCase("camelCaseString")).toBe("camel-case-string");
    expect(kebabCase("기술 블로그 시작하기")).toBe("기술-블로그-시작하기");
    expect(kebabCase("SvelteKit으로 블로그 만들기")).toBe(
      "svelte-kit으로-블로그-만들기",
    );
    expect(kebabCase("foo--bar__baz")).toBe("foo-bar-baz");
    expect(kebabCase("ブログ")).toBe("ブログ");
    expect(kebabCase("Ελληνικά 문자열")).toBe("ελληνικά-문자열");
    expect(kebabCase("")).toBe("");
  });

  it("splits boundaries between letters and digits", () => {
    expect(kebabCase("SAP-C02")).toBe("sap-c-02");
    expect(kebabCase("HTTP2Server")).toBe("http-2-server");
    expect(kebabCase("v2Release")).toBe("v-2-release");
    expect(kebabCase("  --Leading & Trailing!--  ")).toBe("leading-trailing");
  });
});
