// @vitest-environment happy-dom
import { goto } from "$app/navigation";
import { m } from "#lib/i18n/index.js";
import { PostSchema, type Post } from "#lib/post.js";
import BlogPage from "#routes/blog/+page.svelte";
import { fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { SvelteURL } from "svelte/reactivity";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let mockPageUrl = new SvelteURL("http://localhost/blog");
const originalAnimate = Element.prototype.animate;

vi.mock("$app/state", () => ({
  page: {
    get url() {
      return mockPageUrl;
    },
  },
}));

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

/**
 * Create a validated test post fixture.
 * @param id Numeric/string identifier.
 * @param tags Tag list for the post.
 * @returns Parsed Post fixture.
 */
function makePost(id: number, tags: string[]): Post {
  return PostSchema.parse({
    metadata: {
      id: String(id),
      slug: `post-${id}`,
      title: `Post ${id}`,
      publicationDate: new Date(
        `2025-01-${String(((id - 1) % 28) + 1).padStart(2, "0")}T12:00:00+09:00`,
      ),
      summary: `Summary ${id}`,
      tags,
    },
    content: `Content ${id}`,
  });
}

const allMockPosts: Post[] = Array.from({ length: 25 }, (_, i) => {
  const id = 25 - i;
  const tags =
    id <= 2 ? ["SoloTag"] : id % 2 === 0 ? ["Svelte"] : ["TypeScript"];
  return makePost(id, tags);
});

describe("routes/blog/+page.svelte", () => {
  beforeEach(() => {
    mockPageUrl = new SvelteURL("http://localhost/blog");
    Element.prototype.animate = vi.fn(
      () =>
        ({
          finished: Promise.resolve(),
          cancel: vi.fn(),
          finish: vi.fn(),
          play: vi.fn(),
          pause: vi.fn(),
          reverse: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
          onfinish: null,
          oncancel: null,
        }) as unknown as Animation,
    );
  });

  afterEach(() => {
    Element.prototype.animate = originalAnimate;
  });

  it("renders top and bottom pagination and slices 10 posts per page", () => {
    mockPageUrl = new SvelteURL("http://localhost/blog?page=2");

    const { container, getAllByTestId } = render(BlogPage, {
      data: {
        current: "/blog",
        meta: { title: "Blog", description: "Blog description" },
        allPosts: allMockPosts,
      },
    });

    expect(getAllByTestId("pagination")).toHaveLength(2);
    const articles = container.querySelectorAll("article");
    expect(articles).toHaveLength(10);
    expect(articles[0].textContent).toContain("Post 15");
    expect(articles[9].textContent).toContain("Post 6");
  });

  it("clamps out-of-range page numbers via goto replaceState and omits page=1 for single-page tags", async () => {
    mockPageUrl = new SvelteURL("http://localhost/blog?page=999");

    const multi = render(BlogPage, {
      data: {
        current: "/blog",
        meta: { title: "Blog", description: "Blog description" },
        allPosts: allMockPosts,
      },
    });
    await tick();

    expect(goto).toHaveBeenCalledWith("/blog?page=3", { replaceState: true });
    expect(multi.container.querySelectorAll("article")).toHaveLength(5);
    multi.unmount();

    vi.mocked(goto).mockClear();
    mockPageUrl = new SvelteURL("http://localhost/blog?tag=SoloTag&page=999");

    const single = render(BlogPage, {
      data: {
        current: "/blog",
        meta: { title: "Blog", description: "Blog description" },
        allPosts: allMockPosts,
      },
    });
    await tick();

    expect(goto).toHaveBeenCalledWith("/blog?tag=SoloTag", {
      replaceState: true,
    });
    expect(single.container.querySelectorAll("article")).toHaveLength(2);
  });

  it("defaults invalid or non-positive page queries to page 1 without redirecting", async () => {
    for (const query of ["?page=abc", "?page=0", "?page=-3"]) {
      mockPageUrl = new SvelteURL(`http://localhost/blog${query}`);
      const { container, unmount } = render(BlogPage, {
        data: {
          current: "/blog",
          meta: { title: "Blog", description: "Blog description" },
          allPosts: allMockPosts,
        },
      });
      await tick();

      const articles = container.querySelectorAll("article");
      expect(articles).toHaveLength(10);
      expect(articles[0].textContent).toContain("Post 25");
      expect(goto).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("filters posts case-insensitively by tag and preserves tag param in pagination", () => {
    mockPageUrl = new SvelteURL("http://localhost/blog?tag=svelte");

    const { container, getAllByTestId } = render(BlogPage, {
      data: {
        current: "/blog",
        meta: { title: "Blog", description: "Blog description" },
        allPosts: allMockPosts,
      },
    });

    // 11 posts have "Svelte" (even ids 24..4) -> page 1 shows 10, page 2 link preserves tag
    expect(container.querySelectorAll("article")).toHaveLength(10);
    const page2Link =
      getAllByTestId("pagination")[0].querySelector('a[href*="page=2"]');
    expect(page2Link?.getAttribute("href")).toBe("/blog?tag=svelte&page=2");
  });

  it("marks only the selected tag, or all posts without one, as current", () => {
    for (const [query, label] of [
      ["?tag=svelte", "Svelte"],
      ["", m.blog.allPosts],
    ]) {
      mockPageUrl = new SvelteURL(`http://localhost/blog${query}`);
      const { getByTestId, unmount } = render(BlogPage, {
        data: {
          current: "/blog",
          meta: { title: "Blog", description: "Blog description" },
          allPosts: allMockPosts,
        },
      });

      const current = getByTestId("tags").querySelectorAll("a[aria-current]");
      expect(current).toHaveLength(1);
      expect(current[0].textContent).toContain(label);
      unmount();
    }
  });

  it("displays localized empty messages for unknown tag and empty blog", () => {
    mockPageUrl = new SvelteURL("http://localhost/blog?tag=nonexistent-tag");

    const unknownTag = render(BlogPage, {
      data: {
        current: "/blog",
        meta: { title: "Blog", description: "Blog description" },
        allPosts: allMockPosts,
      },
    });
    expect(
      unknownTag.getByText(m.blog.emptyByTag("nonexistent-tag")),
    ).toBeTruthy();
    expect(unknownTag.container.querySelectorAll("article")).toHaveLength(0);
    unknownTag.unmount();

    mockPageUrl = new SvelteURL("http://localhost/blog");
    const emptyBlog = render(BlogPage, {
      data: {
        current: "/blog",
        meta: { title: "Blog", description: "Blog description" },
        allPosts: [],
      },
    });
    expect(emptyBlog.getByText(m.blog.emptyPosts)).toBeTruthy();
    expect(emptyBlog.getAllByText(m.blog.emptyTags)).toHaveLength(2);
  });

  it("closes mobile tag dropdown when selectedTag changes", async () => {
    const { container } = render(BlogPage, {
      data: {
        current: "/blog",
        meta: { title: "Blog", description: "Blog description" },
        allPosts: allMockPosts,
      },
    });

    const details = container.querySelector("details") as HTMLDetailsElement;
    await fireEvent.click(details.querySelector("summary")!);
    details.open = true;
    await fireEvent(details, new Event("toggle"));
    expect(details.open).toBe(true);

    mockPageUrl.searchParams.set("tag", "Svelte");
    await tick();

    expect(details.open).toBe(false);
  });
});
