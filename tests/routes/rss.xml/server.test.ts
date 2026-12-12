import { PostSchema, type Post } from "#lib/post.js";
import { postRepository } from "#lib/server/post.js";
import { describe, expect, it, vi } from "vitest";
import { GET, prerender } from "#routes/rss.xml/+server.js";

const mockPosts: Post[] = [
  PostSchema.parse({
    metadata: {
      id: "2",
      slug: "한글-제목-테스트",
      title: "두 번째 포스트",
      publicationDate: "2026-03-01",
      summary: "두 번째 요약",
      tags: ["svelte"],
    },
    content: "본문 2",
  }),
  PostSchema.parse({
    metadata: {
      id: "1",
      slug: "first-post",
      title: "First Post",
      publicationDate: "2026-01-15",
      summary: "First summary",
      tags: ["blog"],
    },
    content: "Body 1",
  }),
];

describe("GET /rss.xml", () => {
  it("is configured for prerendering", () => {
    expect(prerender).toBe(true);
  });

  it("serves valid XML response with cache headers, language, and all posts", async () => {
    vi.spyOn(postRepository, "getAllPosts").mockResolvedValue(mockPosts);

    const response = await GET({} as Parameters<typeof GET>[0]);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/xml");
    expect(response.headers.get("Cache-Control")).toBe(
      "max-age=0, s-maxage=3600",
    );

    const xml = await response.text();
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain("<channel>");
    expect(xml).toContain("lasuillard's Blog");
    expect(xml).toContain("<language>ko-KR</language>");

    for (const post of mockPosts) {
      expect(xml).toContain(
        `<title><![CDATA[${post.metadata.title}]]></title>`,
      );
      expect(xml).toContain(`<description><![CDATA[${post.metadata.summary}`);
      expect(xml).toContain(
        encodeURI(
          `https://lasuillard.github.io/blog/${post.metadata.id}-${post.metadata.slug}`,
        ),
      );
    }

    expect(xml).toContain("</channel>");
    expect(xml).toContain("</rss>");
  });

  it("serves a valid empty channel when no posts exist", async () => {
    vi.spyOn(postRepository, "getAllPosts").mockResolvedValue([]);

    const response = await GET({} as Parameters<typeof GET>[0]);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/xml");

    const xml = await response.text();
    expect(xml).toContain("<channel>");
    expect(xml).not.toContain("<item>");
    expect(xml).toContain("</rss>");
  });
});
