import { RECENT_POSTS_COUNT } from "#lib/constants.js";
import { m } from "#lib/i18n/index.js";
import { PostSchema, type Post } from "#lib/post.js";
import { postRepository } from "#lib/server/post.js";
import { describe, expect, it, vi } from "vitest";
import { load } from "#routes/+page.server.js";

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
      publicationDate: "2025-01-01",
      summary: `Summary ${id}`,
      tags: ["test"],
    },
    content: `Content ${id}`,
  });
}

const createLoadEvent = () => {
  const url = new URL("http://localhost/");
  return {
    url,
    route: { id: "/" },
    request: new Request(url),
  } as Parameters<typeof load>[0];
};

describe("routes/+page.server.ts", () => {
  it("returns home meta and caps recentPosts at RECENT_POSTS_COUNT", async () => {
    const posts = ["5", "4", "3", "2", "1"].map(makePost);
    vi.spyOn(postRepository, "getAllPosts").mockResolvedValue(posts);

    const data = await load(createLoadEvent());

    expect(data).toEqual({
      meta: {
        title: m.meta.homeTitle,
        description: m.meta.homeDescription,
      },
      recentPosts: posts.slice(0, RECENT_POSTS_COUNT),
    });
  });

  it("handles fewer than RECENT_POSTS_COUNT or zero posts safely", async () => {
    const singlePost = [makePost("1")];
    const getAllSpy = vi
      .spyOn(postRepository, "getAllPosts")
      .mockResolvedValueOnce(singlePost)
      .mockResolvedValueOnce([]);

    const oneResult = await load(createLoadEvent());
    expect(oneResult).toEqual({
      meta: {
        title: m.meta.homeTitle,
        description: m.meta.homeDescription,
      },
      recentPosts: singlePost,
    });

    const emptyResult = await load(createLoadEvent());
    expect(emptyResult).toEqual({
      meta: {
        title: m.meta.homeTitle,
        description: m.meta.homeDescription,
      },
      recentPosts: [],
    });
    expect(getAllSpy).toHaveBeenCalledTimes(2);
  });
});
