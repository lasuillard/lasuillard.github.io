<script lang="ts">
  import PostCard from "#components/content/PostCard.svelte";
  import { m } from "#lib/i18n/index.js";

  let { data } = $props();

  let profileImage = "/profile.jpg";
</script>

<div class="mx-auto xl:max-w-200">
  <div class="grid grid-cols-1 items-center gap-y-8">
    <!-- Profile image -->
    <div class="avatar col-span-1 flex justify-center">
      <div class="h-fit w-36 rounded-lg bg-sky-900 p-0.5 sm:w-48">
        <img
          class="mask rounded-md"
          src={profileImage}
          alt={m.home.profileImageAlt}
        />
      </div>
    </div>

    <!-- Title -->
    <div class="text-center">
      <h2 class="text-2xl font-semibold">{m.home.greeting}</h2>
    </div>

    <!-- Bio -->
    <div class="w-full px-4 text-center">
      <p class="my-4 text-center">{m.home.bioDivider}</p>
      <div class="text-center leading-8">
        {#each m.home.bioParagraphs as paragraph, i (i)}
          {#if i > 0}
            <br />
          {/if}
          <p>{paragraph}</p>
        {/each}
      </div>
    </div>
  </div>

  <!-- Recent Posts Section -->
  <div class="border-base-200 mt-24 border-t pt-16" data-testid="recent-posts">
    <div class="relative mb-10 flex items-center justify-center">
      <h2 class="text-3xl font-extrabold tracking-tight">
        {m.home.recentPostsTitle}
      </h2>
      <a
        href="/blog"
        class="btn btn-ghost btn-sm text-base-content/70 hover:text-base-content absolute right-0"
      >
        {m.home.viewAllPosts}
      </a>
    </div>

    <div
      class="grid grid-cols-1 items-start gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6 lg:gap-y-10"
    >
      {#if data.recentPosts && data.recentPosts.length}
        {#each data.recentPosts as { metadata: { id, slug, title, publicationDate, summary, tags, preview } } (id)}
          <div class="w-full">
            <PostCard
              metadata={{
                id,
                slug,
                title,
                publicationDate,
                summary,
                tags:
                  tags.length > 3
                    ? [...tags.slice(0, 3), m.common.ellipsis]
                    : tags,
                preview,
              }}
            />
          </div>
        {/each}
      {:else}
        <div
          class="text-base-content/70 col-span-full py-12 text-center text-lg"
        >
          {m.home.emptyPosts}
        </div>
      {/if}
    </div>
  </div>
</div>
