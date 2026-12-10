import { kebabCase, omitKeys, quoteJoin } from "#lib/utils.js";
import { describe, expect, it } from "vitest";

describe("omitKeys", () => {
  it("omits some properties", () => {
    expect(omitKeys({ a: 1, b: 3, c: 2 }, ["b"])).toEqual({ a: 1, c: 2 });
  });
});

describe("quoteJoin", () => {
  it("joins given items into single text", () => {
    expect(quoteJoin([13, 2.7, "abDg"])).toEqual('"13", "2.7", "abDg"');
  });
});

describe("kebabCase", () => {
  it("converts strings to kebab-case", () => {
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
});
