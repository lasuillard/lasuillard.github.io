import { SEARCH_INDEX_OPTIONS, toSearchDocument } from "#lib/search.js";
import { postRepository } from "#lib/server/post.js";
import { json } from "@sveltejs/kit";
import MiniSearch from "minisearch";

export const prerender = true;

export const GET = async () => {
  const allPosts = await postRepository.getAllPosts();

  const miniSearch = new MiniSearch(SEARCH_INDEX_OPTIONS);
  const documents = allPosts.map(toSearchDocument);

  miniSearch.addAll(documents);

  return json(miniSearch.toJSON());
};
