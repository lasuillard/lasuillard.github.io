<script lang="ts">
  import { themeStore } from "#lib/stores/theme.svelte.js";
  import { Theme } from "#lib/theme.js";

  let theme = $derived(
    themeStore.current === Theme.Dark ? "github-dark" : "github-light",
  );

  function loadUtterances(node: HTMLDivElement) {
    const script = document.createElement("script");
    script.src = "https://utteranc.es/client.js";
    script.setAttribute("repo", "lasuillard/lasuillard.github.io");
    script.setAttribute("issue-term", "pathname");
    script.setAttribute("label", "comment");
    script.setAttribute("theme", theme);
    script.setAttribute("crossorigin", "anonymous");
    script.async = true;
    node.appendChild(script);

    return {
      destroy() {
        node.innerHTML = "";
      },
    };
  }
</script>

{#key theme}
  <div data-testid="utterances" use:loadUtterances></div>
{/key}

<style lang="postcss">
  @reference "../../../app.css";

  /* Fix widget width going beyond the container */
  :global(.utterances),
  :global(.utterances-frame) {
    max-width: 100%;
  }

  :global(.utterances) {
    margin-left: auto;
    margin-right: auto;
    margin-top: 5rem;
  }
</style>
