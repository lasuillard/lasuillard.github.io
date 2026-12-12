import { RECENT_POSTS_COUNT } from "#lib/constants.js";
import { m } from "#lib/i18n/index.js";
import { postRepository } from "#lib/server/post.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const allPosts = await postRepository.getAllPosts();

  // Get recent posts (up to RECENT_POSTS_COUNT)
  const recentPosts = allPosts.slice(0, RECENT_POSTS_COUNT);

  return {
    meta: {
      title: m.meta.homeTitle,
      description: m.meta.homeDescription,
    },
    recentPosts,
  };
};
