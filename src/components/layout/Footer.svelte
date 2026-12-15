<script lang="ts">
  import GitHubIcon from "#components/icon/GitHub.svelte";
  import GmailIcon from "#components/icon/Gmail.svelte";
  import LinkedInIcon from "#components/icon/LinkedIn.svelte";
  import { m, type CreditLinkKey } from "#lib/i18n/index.js";
  import Rss from "svelte-heros-v2/Rss.svelte";

  const CREDIT_URLS: Record<CreditLinkKey, string> = {
    sveltekit: "https://kit.svelte.dev/",
    githubPages: "https://pages.github.com/",
  };
</script>

<div
  data-testid="footer"
  class="bg-base-200 sticky top-[100vh] mt-20 px-2 py-4 lg:mt-32"
>
  <div class="flex flex-col">
    <footer class="footer px-3 py-2 md:px-12 md:py-8">
      <aside class="mx-auto items-center">
        <p class=" text-sm leading-6 font-light md:text-base md:leading-8">
          {m.footer.copyright}<br />
          {#each m.footer.credit as segment, i (i)}
            {#if segment.type === "link"}<a
                href={CREDIT_URLS[segment.key]}
                target="_blank"
                class="link"
              >
                {segment.label}
              </a>{:else}{segment.value}{/if}
          {/each}
        </p>
      </aside>
      <nav class="mx-auto place-self-end pb-1 md:place-self-center">
        <div class="grid grid-flow-col space-x-1 lg:space-x-8">
          <!-- GitHub -->
          <a
            href="https://github.com/lasuillard"
            target="_blank"
            class="btn btn-circle btn-ghost"
            aria-label={m.footer.githubLabel}
          >
            <GitHubIcon class="h-7 w-7 lg:h-8 lg:w-8" />
          </a>

          <!-- LinkedIn -->
          <a
            href="https://www.linkedin.com/in/%EC%9C%A0%EC%B0%AC-%EC%9D%B4-67751020b/"
            target="_blank"
            class="btn btn-circle btn-ghost"
            aria-label={m.footer.linkedinLabel}
          >
            <LinkedInIcon class="h-6 w-6 lg:h-7 lg:w-7" />
          </a>

          <!-- Gmail -->
          <a
            href="mailto:lasuillard@gmail.com"
            class="btn btn-circle btn-ghost"
            aria-label={m.footer.emailLabel}
          >
            <GmailIcon class="h-8 w-8 items-center p-1 lg:h-9 lg:w-9" />
          </a>

          <!-- RSS -->
          <a
            href="/rss.xml"
            target="_blank"
            class="btn btn-circle btn-ghost self-center"
            aria-label={m.footer.rssLabel}
          >
            <Rss class="h-8 w-8 lg:h-9 lg:w-9" />
          </a>
        </div>
      </nav>
    </footer>
  </div>
</div>
