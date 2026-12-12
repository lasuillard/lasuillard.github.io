import { route, unsafeRoute } from "#lib/urls.js";
import { describe, expect, it } from "vitest";

describe("route", () => {
  it("returns static paths without query strings", () => {
    expect(route("/")).toBe("/");
    expect(route("/blog")).toBe("/blog");
  });

  it("substitutes dynamic route parameters", () => {
    expect(route("/blog/[slug]", { params: { slug: "1-my-post" } })).toBe(
      "/blog/1-my-post",
    );
    expect(route("/blog/[slug]", { params: { slug: "42-한글-제목" } })).toBe(
      "/blog/42-한글-제목",
    );
  });

  it("encodes query parameters and omits empty or undefined values", () => {
    expect(route("/blog", { query: { page: 2 } })).toBe("/blog?page=2");
    expect(route("/blog", { query: { tag: "C++ & Svelte", page: 3 } })).toBe(
      "/blog?tag=C%2B%2B+%26+Svelte&page=3",
    );
    expect(route("/blog", { query: { tag: "한글 태그" } })).toBe(
      "/blog?tag=%ED%95%9C%EA%B8%80+%ED%83%9C%EA%B7%B8",
    );
    expect(route("/blog", { query: { tag: undefined, page: "" } })).toBe(
      "/blog",
    );
    expect(route("/blog", { query: {} })).toBe("/blog");
  });
});

describe("unsafeRoute", () => {
  it("returns pathname unchanged when params are omitted or empty", () => {
    expect(unsafeRoute("/custom/path")).toBe("/custom/path");
    expect(unsafeRoute("/custom/path", {})).toBe("/custom/path");
  });

  it("encodes valid query params and filters out null, undefined, and empty strings", () => {
    expect(
      unsafeRoute("/search", {
        q: "Svelte Kit",
        page: 0,
        draft: false,
        empty: "",
        nil: null,
        undef: undefined,
      }),
    ).toBe("/search?q=Svelte+Kit&page=0&draft=false");
  });

  it("returns bare pathname when all query values are filtered out", () => {
    expect(
      unsafeRoute("/search", {
        empty: "",
        nil: null,
        undef: undefined,
      }),
    ).toBe("/search");
  });
});
