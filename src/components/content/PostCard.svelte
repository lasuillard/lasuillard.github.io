<script lang="ts">
  import TagBadge from "./TagBadge.svelte";
  import { formatPublishedDate } from "#lib/i18n/index.js";
  import type { Metadata } from "#lib/post.js";
  import { route } from "#lib/urls.js";
  import CalendarDays from "svelte-heros-v2/CalendarDays.svelte";

  interface Props {
    metadata: Metadata;
    selectedTag?: string | null;
  }

  let { metadata, selectedTag = null }: Props = $props();
  const today = new Date();
  const postUrl = $derived(
    route("/blog/[slug]", {
      params: { slug: `${metadata.id}-${metadata.slug}` },
    }),
  );
</script>

<!-- Vertical Masonry Variant -->
<article
  class="group bg-base-100 border-base-200 flex flex-col overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
>
  <a
    href={postUrl}
    class="bg-base-200 border-base-200/50 block w-full overflow-hidden border-b"
  >
    <img
      src={metadata.preview}
      alt={metadata.title}
      class="h-auto w-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  </a>
  <div class="flex flex-col p-5 sm:p-6">
    <div
      class="text-base-content/60 mb-2.5 flex items-center gap-1.5 text-xs sm:text-sm"
    >
      <CalendarDays class="h-4 w-4" />
      <time datetime={metadata.publicationDate.toISOString()}>
        {formatPublishedDate(metadata.publicationDate, today)}
      </time>
    </div>
    <h2
      class="group-hover:text-emphasis mb-2.5 text-lg leading-tight font-bold transition-colors sm:text-xl"
    >
      <a href={postUrl}>{metadata.title}</a>
    </h2>
    <p
      class="text-base-content/70 mb-4 line-clamp-4 text-sm leading-relaxed sm:text-base"
    >
      {metadata.summary}
    </p>
    <div class="flex flex-wrap gap-1.5">
      {#each metadata.tags as tag (tag)}
        <TagBadge
          {tag}
          selected={selectedTag?.toLowerCase() === tag.toLowerCase()}
        />
      {/each}
    </div>
  </div>
</article>
