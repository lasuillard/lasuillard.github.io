import { m } from "#lib/i18n/index.js";
import { postRepository } from "#lib/server/post.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const allPosts = await postRepository.getAllPosts();

  return {
    meta: {
      title: m.meta.blogTitle,
      description: m.meta.blogDescription,
    },
    allPosts,
  };
};
