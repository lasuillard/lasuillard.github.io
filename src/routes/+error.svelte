<script lang="ts">
  import { page } from "$app/state";
  import { m } from "#lib/i18n/index.js";

  interface Props {
    status?: any;
    /* c8 ignore next */
    message?: any;
  }

  let {
    // eslint-disable-next-line svelte/valid-prop-names-in-kit-pages
    status = page.status,
    // eslint-disable-next-line svelte/valid-prop-names-in-kit-pages
    message = page.error?.message || m.error.unknown,
  }: Props = $props();
</script>

<div class="flex h-full w-full flex-col items-center justify-center">
  <h1 class="text-8xl">{status}</h1>
  <p class="mt-6 text-4xl">{message}</p>
</div>
