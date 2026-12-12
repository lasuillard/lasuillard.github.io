import { m } from "#lib/i18n/index.js";
import { PostSchema, type Post } from "#lib/post.js";
import { postRepository } from "#lib/server/post.js";
import { entries, load } from "#routes/blog/[slug]/+page.server.js";
import { isHttpError } from "@sveltejs/kit";
import { describe, expect, it, vi } from "vitest";

const standalonePost: Post = PostSchema.parse({
  metadata: {
    id: "1",
    slug: "hello-world-post",
    title: "Hello World",
    publicationDate: "2025-01-01",
    summary: "Standalone summary",
    tags: ["intro"],
  },
  content: "# Hello",
});

const seriesPostA: Post = PostSchema.parse({
  metadata: {
    id: "2",
    slug: "series-part-1",
    title: "Series Part 1",
    publicationDate: "2025-02-01",
    summary: "First part",
    tags: ["series"],
    series: "Deep Dive",
  },
  content: "Part 1",
});

const seriesPostB: Post = PostSchema.parse({
  metadata: {
    id: "3",
    slug: "series-part-2",
    title: "Series Part 2",
    publicationDate: "2025-03-01",
    summary: "Second part",
    tags: ["series"],
    series: "Deep Dive",
  },
  content: "Part 2",
});

describe("blog/[slug]/+page.server.ts", () => {
  describe("entries", () => {
    it("generates deduplicated id-slug entry objects for all posts", async () => {
      vi.spyOn(postRepository, "getAllPosts").mockResolvedValue([
        standalonePost,
        seriesPostA,
        seriesPostA,
      ]);

      const result = await entries();

      expect(result).toEqual([
        { slug: "1-hello-world-post" },
        { slug: "2-series-part-1" },
      ]);
    });
  });

  describe("load", () => {
    const createLoadEvent = (slug: string) => {
      const url = new URL(`http://localhost/blog/${slug}`);
      return {
        params: { slug },
        url,
        route: { id: "/blog/[slug]" },
        request: new Request(url),
      } as Parameters<typeof load>[0];
    };

    it("loads a standalone post by ID parsed from multi-hyphen slug without fetching series posts", async () => {
      const findSpy = vi
        .spyOn(postRepository, "findPostById")
        .mockResolvedValue(standalonePost);
      const getAllSpy = vi.spyOn(postRepository, "getAllPosts");

      const data = await load(createLoadEvent("1-hello-world-post"));

      expect(findSpy).toHaveBeenCalledWith("1");
      expect(getAllSpy).not.toHaveBeenCalled();
      expect(data).toEqual({
        meta: {
          title: "Hello World",
          description: "Standalone summary",
        },
        metadata: standalonePost.metadata,
        content: "# Hello",
        seriesPosts: [],
      });
    });

    it("loads sibling posts in the same series when metadata.series is defined", async () => {
      const otherSeriesPost: Post = PostSchema.parse({
        metadata: {
          id: "4",
          slug: "other-series-post",
          title: "Other Series Post",
          publicationDate: "2025-04-01",
          summary: "Unrelated series",
          tags: ["series"],
          series: "Other Series",
        },
        content: "Other",
      });

      vi.spyOn(postRepository, "findPostById").mockResolvedValue(seriesPostA);
      vi.spyOn(postRepository, "getAllPosts").mockResolvedValue([
        standalonePost,
        otherSeriesPost,
        seriesPostA,
        seriesPostB,
      ]);

      const data = await load(createLoadEvent("2-series-part-1"));

      expect(data).toEqual({
        meta: {
          title: "Series Part 1",
          description: "First part",
        },
        metadata: seriesPostA.metadata,
        content: "Part 1",
        seriesPosts: [seriesPostA, seriesPostB],
      });
    });

    it("throws a 404 HttpError with localized message when post is not found", async () => {
      vi.spyOn(postRepository, "findPostById").mockResolvedValue(null);

      let caught: unknown;
      try {
        await load(createLoadEvent("9999-nonexistent"));
      } catch (err) {
        caught = err;
      }

      expect(isHttpError(caught, 404)).toBe(true);
      if (isHttpError(caught)) {
        expect(caught.body.message).toBe(m.error.postNotFound);
      }
    });
  });
});
