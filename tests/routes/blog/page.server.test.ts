import { m } from "#lib/i18n/index.js";
import { PostSchema, type Post } from "#lib/post.js";
import { postRepository } from "#lib/server/post.js";
import { describe, expect, it, vi } from "vitest";
import { load } from "#routes/blog/+page.server.js";

/**
 * Create a validated test post fixture.
 * @param id Post identifier.
 * @returns Parsed Post fixture.
 */
function makePost(id: string): Post {
  return PostSchema.parse({
    metadata: {
      id,
      slug: `post-${id}`,
      title: `Post ${id}`,
      publicationDate: "2025-02-01",
      summary: `Summary ${id}`,
      tags: ["blog"],
    },
    content: `Content ${id}`,
  });
}

const createLoadEvent = () => {
  const url = new URL("http://localhost/blog");
  return {
    url,
    route: { id: "/blog" },
    request: new Request(url),
  } as Parameters<typeof load>[0];
};

describe("routes/blog/+page.server.ts", () => {
  it("returns blog meta and all posts from postRepository", async () => {
    const posts = [makePost("2"), makePost("1")];
    vi.spyOn(postRepository, "getAllPosts").mockResolvedValue(posts);

    const data = await load(createLoadEvent());

    expect(data).toEqual({
      meta: {
        title: m.meta.blogTitle,
        description: m.meta.blogDescription,
      },
      allPosts: posts,
    });
  });

  it("returns empty allPosts array when no posts exist", async () => {
    vi.spyOn(postRepository, "getAllPosts").mockResolvedValue([]);

    const data = await load(createLoadEvent());

    expect(data).toEqual({
      meta: {
        title: m.meta.blogTitle,
        description: m.meta.blogDescription,
      },
      allPosts: [],
    });
  });
});
