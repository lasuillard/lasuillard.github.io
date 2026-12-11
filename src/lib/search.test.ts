import { PostSchema } from "#lib/post.js";
import {
  cleanMarkdown,
  countTermOccurrences,
  getExcerpt,
  getSuggestions,
  performSearch,
  SEARCH_INDEX_OPTIONS,
  toSearchDocument,
} from "#lib/search.js";
import MiniSearch from "minisearch";
import { describe, expect, it } from "vitest";

/**
 * Build a MiniSearch instance indexed from test posts.
 * @param posts Posts to index.
 * @returns Indexed MiniSearch engine.
 */
function buildEngine(
  posts: Parameters<typeof toSearchDocument>[0][],
): MiniSearch {
  const engine = new MiniSearch(SEARCH_INDEX_OPTIONS);
  engine.addAll(posts.map(toSearchDocument));
  return engine;
}

describe("cleanMarkdown", () => {
  it("removes markdown styling and HTML tags while preserving code and table text", () => {
    const raw =
      '### Title\nThis is a [test](link) with <img src="img.png" /> and `code`.\n\n| ColA | ColB |\n| --- | --- |\n| Val1 | Val2 |';
    const cleaned = cleanMarkdown(raw);
    expect(cleaned).toContain("Title This is a test with and code.");
    expect(cleaned).toContain("ColA");
    expect(cleaned).toContain("Val2");
    expect(cleaned).not.toContain("###");
    expect(cleaned).not.toContain("<img");
  });
});

describe("toSearchDocument", () => {
  it("normalizes publicationDate to epoch ms, cleans content, and preserves rawContent", () => {
    const post = PostSchema.parse({
      metadata: {
        id: "1",
        slug: "sample-post",
        title: "Sample Post",
        publicationDate: new Date("2025-05-01T00:00:00Z"),
        preview: "/preview.png",
        summary: "summary",
        tags: ["svelte", "ts"],
      },
      content: "## Heading\nBody with `code`.",
    });

    const doc = toSearchDocument(post);
    expect(doc.metadata.publicationDate).toBe(
      new Date("2025-05-01T00:00:00Z").getTime(),
    );
    expect(doc.content).toBe("Heading Body with code.");
    expect(doc.rawContent).toBe("## Heading\nBody with `code`.");
  });
});

describe("countTermOccurrences", () => {
  it("returns 0 for empty content, empty terms, or whitespace-only terms", () => {
    expect(countTermOccurrences("", ["test"])).toBe(0);
    expect(countTermOccurrences("sample text", [])).toBe(0);
    expect(countTermOccurrences("sample text", ["   ", ""])).toBe(0);
  });

  it("counts total case-insensitive term occurrences in markdown content", () => {
    const raw =
      "### Title\nSvelte is great. SvelteKit uses Svelte for building apps.";
    expect(countTermOccurrences(raw, ["svelte"])).toBe(3);
  });

  it("escapes regex metacharacters in search terms", () => {
    const raw = "Use C++ and node.js (v24) with C++ templates.";
    expect(countTermOccurrences(raw, ["c++", "node.js"])).toBe(3);
  });
});

describe("getExcerpt", () => {
  it("returns empty string for empty input", () => {
    expect(getExcerpt("", ["test"])).toBe("");
  });

  it("returns plain escaped snippet when no valid terms are provided", () => {
    expect(getExcerpt("Hello & < > world", ["   "])).toBe(
      "Hello &amp; &lt; &gt; world",
    );
    expect(getExcerpt("a".repeat(20), [], 10)).toBe("a".repeat(10) + "...");
  });

  it("falls back to leading slice when terms do not match content", () => {
    expect(getExcerpt("Short body text", ["missing"], 50)).toBe(
      "Short body text",
    );
    expect(getExcerpt("x".repeat(30), ["missing"], 12)).toBe(
      "x".repeat(12) + "...",
    );
  });

  it("extracts excerpt and highlights matched terms with mark tags", () => {
    const raw =
      "### Title\nThis is a sample markdown post containing special term inside content.";
    const excerpt = getExcerpt(raw, ["special"]);
    expect(excerpt).toContain('<mark class="search-highlight">special</mark>');
    expect(excerpt).not.toContain("###");
  });

  it("escapes HTML special characters inside snippet to prevent XSS", () => {
    const raw = "Text with & < > and target term.";
    const excerpt = getExcerpt(raw, ["target"]);
    expect(excerpt).toContain("&amp; &lt; &gt;");
    expect(excerpt).toContain('<mark class="search-highlight">target</mark>');
  });

  it("escapes regex metacharacters when highlighting terms", () => {
    const raw = "Learn C++ and node.js [v24] quickly.";
    const excerpt = getExcerpt(raw, ["C++", "node.js", "[v24]"]);
    expect(excerpt).toContain('<mark class="search-highlight">C++</mark>');
    expect(excerpt).toContain('<mark class="search-highlight">node.js</mark>');
    expect(excerpt).toContain('<mark class="search-highlight">[v24]</mark>');
  });

  it("highlights longest overlapping term first and anchors window to earliest match", () => {
    const raw = "First alpha appears before foobar in this sentence.";
    const excerpt = getExcerpt(raw, ["foo", "foobar", "alpha"]);
    expect(excerpt).toContain('<mark class="search-highlight">foobar</mark>');
    expect(excerpt).toContain('<mark class="search-highlight">alpha</mark>');
    expect(excerpt.startsWith("...")).toBe(false);
  });

  it("applies leading and trailing ellipses accurately based on window bounds", () => {
    const prefix = "prefix ".repeat(20);
    const suffix = " suffix".repeat(20);

    // Middle match -> both leading and trailing ellipses
    const middle = getExcerpt(`${prefix}needle${suffix}`, ["needle"], 60);
    expect(middle.startsWith("...")).toBe(true);
    expect(middle.endsWith("...")).toBe(true);
    expect(middle).toContain('<mark class="search-highlight">needle</mark>');

    // Near start -> no leading ellipsis, only trailing ellipsis
    const start = getExcerpt(`needle${suffix}`, ["needle"], 40);
    expect(start.startsWith("...")).toBe(false);
    expect(start.endsWith("...")).toBe(true);

    // Near end -> leading ellipsis, no trailing ellipsis
    const end = getExcerpt(`${prefix}needle`, ["needle"], 80);
    expect(end.startsWith("...")).toBe(true);
    expect(end.endsWith("...")).toBe(false);
  });
});

describe("performSearch", () => {
  it("sorts by score desc, publicationDate desc, then title asc and respects limit", () => {
    const posts = [
      PostSchema.parse({
        metadata: {
          id: "1",
          slug: "post-1",
          title: "Beta Post",
          publicationDate: new Date("2024-01-01"),
          preview: "/preview.png",
          summary: "summary 1",
          tags: ["svelte"],
        },
        content: "Svelte guide",
      }),
      PostSchema.parse({
        metadata: {
          id: "2",
          slug: "post-2",
          title: "Alpha Post",
          publicationDate: new Date("2024-01-01"),
          preview: "/preview.png",
          summary: "summary 2",
          tags: ["svelte"],
        },
        content: "Svelte guide",
      }),
      PostSchema.parse({
        metadata: {
          id: "3",
          slug: "post-3",
          title: "Newest Post",
          publicationDate: new Date("2024-02-01"),
          preview: "/preview.png",
          summary: "summary 3",
          tags: ["svelte"],
        },
        content: "Svelte guide",
      }),
    ];
    const engine = buildEngine(posts);

    const all = performSearch("Svelte", engine, 5);
    expect(all.map((r) => r.id)).toEqual(["3", "2", "1"]);

    const limited = performSearch("Svelte", engine, 1);
    expect(limited).toHaveLength(1);
    expect(limited[0].id).toBe("3");
  });

  it("requires all terms (AND) and applies fuzzy matching only for terms longer than 3 chars", () => {
    const posts = [
      PostSchema.parse({
        metadata: {
          id: "1",
          slug: "svelte-ts",
          title: "TypeScript with Svelte",
          publicationDate: new Date("2024-01-01"),
          preview: "/preview.png",
          summary: "summary",
          tags: ["svelte", "typescript"],
        },
        content: "Svelte and TypeScript go well together.",
      }),
    ];
    const engine = buildEngine(posts);

    expect(performSearch("Svelte TypeScript", engine)).toHaveLength(1);
    expect(performSearch("Svelte Rust", engine)).toHaveLength(0);
    // Length > 3 permits fuzzy match
    expect(performSearch("Svelta", engine)).toHaveLength(1);
    // Length <= 3 disables fuzzy match
    expect(performSearch("svl", engine)).toHaveLength(0);
  });
});

describe("getSuggestions", () => {
  it("excludes multi-word suggestions, deduplicates Korean particle prefixes, and respects limit", () => {
    const mockEngine = {
      autoSuggest: () => [
        {
          suggestion: "github actions",
          score: 100,
          terms: ["github", "actions"],
        },
        { suggestion: "github", score: 90, terms: ["github"] },
        { suggestion: "github는", score: 85, terms: ["github는"] },
        { suggestion: "github에", score: 80, terms: ["github에"] },
        { suggestion: "gitlab에서", score: 70, terms: ["gitlab에서"] },
        { suggestion: "gitlab", score: 65, terms: ["gitlab"] },
        { suggestion: "gitops", score: 50, terms: ["gitops"] },
        { suggestion: "gitea", score: 40, terms: ["gitea"] },
      ],
    } as unknown as MiniSearch;

    const suggestions = getSuggestions("git", mockEngine, 3);
    expect(suggestions.map((s) => s.suggestion)).toEqual([
      "github",
      "gitlab에서",
      "gitops",
    ]);
  });

  it("returns single-word suggestions from a real MiniSearch index for misspelled queries", () => {
    const posts = [
      PostSchema.parse({
        metadata: {
          id: "1",
          slug: "post-1",
          title: "JavaScript and GitHub",
          publicationDate: new Date(),
          preview: "/preview.png",
          summary: "summary",
          tags: ["javascript", "github"],
        },
        content: "JavaScript programming language github",
      }),
      PostSchema.parse({
        metadata: {
          id: "2",
          slug: "post-2",
          title: "Second Post",
          publicationDate: new Date(),
          preview: "/preview.png",
          summary: "summary",
          tags: ["git"],
        },
        content: "github는 훌륭한 협업 플랫폼입니다 github에 코드를 올렸습니다",
      }),
    ];
    const engine = buildEngine(posts);

    const jsSuggestions = getSuggestions("javascrip", engine);
    expect(jsSuggestions[0]?.suggestion).toBe("javascript");

    const githubSuggestions = getSuggestions("githu", engine);
    const githubMatches = githubSuggestions.filter((s) =>
      s.suggestion.startsWith("github"),
    );
    expect(githubMatches).toHaveLength(1);
    expect(githubMatches[0].suggestion).toBe("github");
  });
});
