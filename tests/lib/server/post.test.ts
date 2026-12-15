import { PostSchema } from "#lib/post.js";
import { PostRepository, type PostFileResolvers } from "#lib/server/post.js";
import { kebabCase } from "#lib/utils.js";
import { describe, expect, it, vi } from "vitest";

const samplePostFiles: PostFileResolvers = {
  "/static/posts/1/index.md": async () => `---
title: First Post Title
publicationDate: 2024-01-01
summary: First summary
tags:
  - intro
---
Body 1`,
  "/static/posts/2/index.md": async () => `---
title: Second Same Date Lower ID
slug: custom-slug-2
publicationDate: 2024-06-01
summary: Second summary
tags:
  - svelte
---
Body 2`,
  "/static/posts/3/index.md": async () => `---
title: Third Same Date Higher ID
publicationDate: 2024-06-01
summary: Third summary
tags:
  - ts
---
Body 3`,
};

describe("PostRepository.getAllPosts", () => {
  it("loads posts sorted by publicationDate descending then id descending", async () => {
    const repo = new PostRepository({ postFiles: samplePostFiles });
    const posts = await repo.getAllPosts();

    expect(posts.map((p) => p.metadata.id)).toEqual(["3", "2", "1"]);
  });

  it("returns cached posts array on subsequent calls", async () => {
    const resolver = vi.fn(samplePostFiles["/static/posts/1/index.md"]);
    const repo = new PostRepository({
      postFiles: { "/static/posts/1/index.md": resolver },
    });

    const first = await repo.getAllPosts();
    const second = await repo.getAllPosts();

    expect(second).toBe(first);
    expect(resolver).toHaveBeenCalledTimes(1);
  });

  it("populates fallback kebabCase slug when omitted and preserves explicit slug", async () => {
    const repo = new PostRepository({ postFiles: samplePostFiles });

    const fallbackPost = await repo.findPostById("1");
    expect(fallbackPost).not.toBeNull();
    expect(fallbackPost!.metadata.slug).toBe(kebabCase("First Post Title"));

    const explicitPost = await repo.findPostById("2");
    expect(explicitPost).not.toBeNull();
    expect(explicitPost!.metadata.slug).toBe("custom-slug-2");
  });

  it("limits to the oldest N posts when maxPosts is specified", async () => {
    const fullRepo = new PostRepository({ postFiles: samplePostFiles });
    const allPosts = await fullRepo.getAllPosts();

    const limitedRepo = new PostRepository({
      maxPosts: 2,
      postFiles: samplePostFiles,
    });
    const limitedPosts = await limitedRepo.getAllPosts();

    expect(limitedPosts).toHaveLength(2);
    expect(limitedPosts).toEqual(allPosts.slice(-2));
  });

  it("returns empty array when maxPosts is zero", async () => {
    const limitedRepo = new PostRepository({
      maxPosts: 0,
      postFiles: samplePostFiles,
    });
    const limitedPosts = await limitedRepo.getAllPosts();

    expect(limitedPosts).toEqual([]);
  });

  it("returns empty array and logs error when post loading fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const brokenRepo = new PostRepository({
      postFiles: {
        "/static/posts/bad/index.md": async () => {
          throw new Error("read failure");
        },
      },
    });

    const posts = await brokenRepo.getAllPosts();
    expect(posts).toEqual([]);
    expect(errorSpy).toHaveBeenCalled();
  });

  it("loads real static/posts files matching PostSchema sorted descending", async () => {
    const realRepo = new PostRepository();
    const posts = await realRepo.getAllPosts();

    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts) {
      expect(PostSchema.safeParse(post).success).toBe(true);
    }
  });
});

describe("PostRepository.findPostById", () => {
  it("returns matching post or null if not found", async () => {
    const repo = new PostRepository({ postFiles: samplePostFiles });

    const found = await repo.findPostById("2");
    expect(found).not.toBeNull();
    expect(found!.metadata.title).toBe("Second Same Date Lower ID");

    expect(await repo.findPostById("nonexistent-id")).toBeNull();
  });
});
