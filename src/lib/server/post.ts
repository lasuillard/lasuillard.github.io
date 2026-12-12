import { E2E_TEST } from "$app/env/private";
import { MetadataSchema, PostSchema, type Post } from "#lib/post.js";
import { parse } from "#lib/server/markdown.js";
import { kebabCase } from "#lib/utils.js";
import path from "node:path";
import { z } from "zod";

export type PostFileResolvers = Record<string, () => Promise<unknown>>;

export class PostRepository {
  private posts: Post[];
  private maxPosts?: number;
  private postFiles?: PostFileResolvers;

  constructor({
    maxPosts,
    postFiles,
  }: { maxPosts?: number; postFiles?: PostFileResolvers } = {}) {
    this.posts = [];
    this.maxPosts = maxPosts;
    this.postFiles = postFiles;
  }

  /**
   * Find and return all posts.
   * @returns Array of posts. If none found, will be empty.
   */
  async getAllPosts(): Promise<Post[]> {
    if (this.posts.length > 0) {
      return this.posts;
    }

    // Retrieve all post files from the filesystem unless overridden for testing
    const allPostFiles =
      this.postFiles ??
      import.meta.glob(`/static/posts/*/index.md`, {
        query: "?raw",
        import: "default",
      });

    this.posts = await Promise.all(
      Object.entries(allPostFiles).map(async ([filepath, resolver]) => {
        const text = z.string().parse(await resolver());
        const resolvedPath = path.resolve(
          __PROJECT_ROOT__,
          filepath.slice(1), // Remove leading slash to get relative path from project root
        );
        const { frontMatter, content } = await parse(text, {
          // e.g. ../../posts/1/index.md -> /posts/1/index.md
          filepath: resolvedPath,
        });

        // Get the ID from the filepath
        const [, id] =
          filepath.match(/\/static\/posts\/([^/]+)\/index\.md$/) || [];

        // Parse metadata
        const metadata = MetadataSchema.parse({
          ...frontMatter,
          id,
        });

        // ? kebab-case is not strictly a slug, but a kebab-case version of the title would suffice for now.
        const slug = kebabCase(metadata.title);

        return PostSchema.parse({
          metadata: {
            ...metadata,
            slug: metadata.slug || slug,
          },
          content,
        });
      }),
    ).catch((err) => {
      if (err) {
        console.error(`Failed to load all posts: ${err}`);
      }
      return [];
    });

    this.posts.sort(
      (a, b) =>
        // Sort by publicationDate descending, then by id descending
        b.metadata.publicationDate.getTime() -
          a.metadata.publicationDate.getTime() ||
        b.metadata.id.localeCompare(a.metadata.id),
    );

    if (this.maxPosts !== undefined) {
      // Keep only the oldest N posts
      this.posts = this.maxPosts > 0 ? this.posts.slice(-this.maxPosts) : [];
    }

    return this.posts;
  }

  /**
   * Find a post by its ID.
   * @param id The ID of the post to find.
   * @returns The post if found, otherwise null.
   */
  async findPostById(id: string): Promise<Post | null> {
    const allPosts = await this.getAllPosts();
    const post = allPosts.find((post) => post.metadata.id === id);
    return post ?? null;
  }
}

// Export a singleton instance for app-wide use
export const postRepository = new PostRepository({
  maxPosts: E2E_TEST ? 15 : undefined,
});
