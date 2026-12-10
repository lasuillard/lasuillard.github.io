// @vitest-environment happy-dom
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
  it("removes markdown styling and HTML tags", () => {
    const raw =
      '### Title\nThis is a [test](link) with <img src="img.png" /> and `code`.';
    const expected = "Title This is a test with and code.";
    expect(cleanMarkdown(raw)).toBe(expected);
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

  it("centers window around match with leading and trailing ellipses when truncated", () => {
    const prefix = "prefix ".repeat(20);
    const suffix = " suffix".repeat(20);
    const excerpt = getExcerpt(`${prefix}needle${suffix}`, ["needle"], 60);
    expect(excerpt.startsWith("...")).toBe(true);
    expect(excerpt.endsWith("...")).toBe(true);
    expect(excerpt).toContain('<mark class="search-highlight">needle</mark>');
  });
});

describe("performSearch", () => {
  it("performs search, sorts by score then publicationDate desc, and respects limit", () => {
    const posts = [
      PostSchema.parse({
        metadata: {
          id: "1",
          slug: "post-1",
          title: "First Post",
          publicationDate: new Date("2024-01-01"),
          preview: "/preview.png",
          summary: "summary 1",
          tags: ["svelte"],
        },
        content: "Svelte kit web application",
      }),
      PostSchema.parse({
        metadata: {
          id: "2",
          slug: "post-2",
          title: "Second Post",
          publicationDate: new Date("2024-01-02"),
          preview: "/preview.png",
          summary: "summary 2",
          tags: ["svelte"],
        },
        content: "Svelte framework guide",
      }),
    ];
    const engine = buildEngine(posts);

    const results = performSearch("Svelte", engine, 1);
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("2");
  });
});

describe("getSuggestions", () => {
  it("returns suggestions for misspelled query and deduplicates prefix variants", () => {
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
        content: "github는 훌륭한 협업 플랫폼입니다",
      }),
      PostSchema.parse({
        metadata: {
          id: "3",
          slug: "post-3",
          title: "Third Post",
          publicationDate: new Date(),
          preview: "/preview.png",
          summary: "summary",
          tags: ["git"],
        },
        content: "github에 코드를 올렸습니다",
      }),
    ];
    const engine = buildEngine(posts);

    const suggestions = getSuggestions("javascrip", engine);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].suggestion).toBe("javascript");

    const githubSuggestions = getSuggestions("githu", engine);
    const githubMatches = githubSuggestions.filter((s) =>
      s.suggestion.startsWith("github"),
    );
    expect(githubMatches).toHaveLength(1);
    expect(githubMatches[0].suggestion).toBe("github");
  });
});
