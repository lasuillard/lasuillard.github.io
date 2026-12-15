// @vitest-environment happy-dom
import { PostSchema, type Post } from "#lib/post.js";
import { render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import HomePage from "#routes/+page.svelte";

/**
 * Create a validated test post fixture with configurable tags.
 * @param id Post identifier.
 * @param tags Tag list for the post.
 * @returns Parsed Post fixture.
 */
function makePost(id: string, tags: string[]): Post {
  return PostSchema.parse({
    metadata: {
      id,
      slug: `post-${id}`,
      title: `Post ${id}`,
      publicationDate: new Date("2025-01-01T12:00:00+09:00"),
      summary: `Summary ${id}`,
      tags,
    },
    content: `Content ${id}`,
  });
}

describe("routes/+page.svelte", () => {
  it("renders empty-posts message when recentPosts is empty", () => {
    const { getByText } = render(HomePage, {
      data: {
        current: "/",
        meta: { title: "About Me", description: "lasuillard's blog." },
        recentPosts: [],
      },
    });

    expect(getByText("아직 글을 쓰지 않았습니다.")).toBeTruthy();
  });

  it('truncates post tags past 3 items with "..." overflow badge linking to /blog', () => {
    const { getAllByRole, queryByRole } = render(HomePage, {
      data: {
        current: "/",
        meta: { title: "About Me", description: "lasuillard's blog." },
        recentPosts: [
          makePost("1", ["alpha", "beta", "gamma", "delta"]),
          makePost("2", ["solo"]),
        ],
      },
    });

    expect(getAllByRole("link", { name: "alpha" })).toHaveLength(1);
    expect(getAllByRole("link", { name: "beta" })).toHaveLength(1);
    expect(getAllByRole("link", { name: "gamma" })).toHaveLength(1);
    expect(queryByRole("link", { name: "delta" })).toBeNull();

    const overflowLinks = getAllByRole("link", { name: "전체 태그 보기" });
    expect(overflowLinks).toHaveLength(1);
    expect(overflowLinks[0].getAttribute("href")).toBe("/blog");
  });

  it("renders recent posts section heading, view-all link, and 3 post cards", () => {
    const { getByTestId, getByRole } = render(HomePage, {
      data: {
        current: "/",
        meta: { title: "About Me", description: "lasuillard's blog." },
        recentPosts: [
          makePost("3", ["svelte"]),
          makePost("2", ["ts"]),
          makePost("1", ["vite"]),
        ],
      },
    });

    const section = getByTestId("recent-posts");
    expect(section.querySelector("h2")?.textContent?.trim()).toBe("최근 쓴 글");
    expect(getByRole("link", { name: "전체보기 →" }).getAttribute("href")).toBe(
      "/blog",
    );
    expect(section.querySelectorAll("article")).toHaveLength(3);
  });
});
