<script lang="ts">
  import { copyToClipboard } from "#lib/client/clipboard.js";
  import { m } from "#lib/i18n/index.js";
  import { onDestroy } from "svelte";
  import Check from "svelte-heros-v2/Check.svelte";
  import DocumentDuplicate from "svelte-heros-v2/DocumentDuplicate.svelte";

  const LANG_MAP: Record<string, string> = {
    javascript: "JS",
    typescript: "TS",
    powershell: "PowerShell",
    svelte: "Svelte",
    html: "HTML",
    css: "CSS",
    json: "JSON",
    bash: "Bash",
    shell: "Shell",
    markdown: "Markdown",
    python: "Python",
    yaml: "YAML",
  };

  const COPY_RESET_DELAY_MS = 2_000;

  interface Props {
    html: string;
    code: string;
    lang?: string;
  }

  let { html, code, lang = "" }: Props = $props();

  let copied = $state(false);
  let copyResetTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;

  const displayLang = $derived(
    lang ? LANG_MAP[lang.toLowerCase()] || lang : "",
  );

  onDestroy(() => {
    destroyed = true;
    if (copyResetTimer !== undefined) {
      clearTimeout(copyResetTimer);
      copyResetTimer = undefined;
    }
  });

  async function handleCopy() {
    const ok = await copyToClipboard(code);
    if (!ok || destroyed) return;

    copied = true;
    if (copyResetTimer !== undefined) {
      clearTimeout(copyResetTimer);
    }
    copyResetTimer = setTimeout(() => {
      copied = false;
      copyResetTimer = undefined;
    }, COPY_RESET_DELAY_MS);
  }
</script>

<div class="code-block-wrapper">
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html html}
  <div class="code-block-tools">
    {#if displayLang}
      <span class="code-badge">{displayLang}</span>
    {/if}
    <button
      type="button"
      class="code-copy-btn"
      class:copied
      data-copied={copied ? "true" : "false"}
      aria-label={m.markdown.copyCodeLabel}
      onclick={handleCopy}
    >
      {#if copied}
        <Check class="h-5 w-5 text-slate-900" aria-hidden="true" />
      {:else}
        <DocumentDuplicate class="h-5 w-5" aria-hidden="true" />
      {/if}
    </button>
  </div>
</div>

<style>
  .code-block-wrapper {
    position: relative;
    margin-top: 1.5rem;
    margin-bottom: 1.5rem;
    border-radius: 0.5rem;
    border: 1px solid transparent;
    background-color: #1e1e2e; /* Cozy dark editor background */
    overflow: hidden;
  }

  .code-block-wrapper :global(pre) {
    margin: 0 !important;
    padding: 0rem !important;
    background-color: transparent !important;
    overflow-x: auto;
  }

  .code-block-wrapper :global(pre code) {
    display: block;
    min-width: 100%;
  }

  .code-block-wrapper :global(.code-line) {
    display: inline-block;
    min-width: 100%;
    padding-left: 0.75rem;
    padding-right: 0.75rem;
    margin-left: -0.75rem;
    margin-right: -0.75rem;
    border-left: 4px solid transparent;
  }

  /* Target .code-line elements with a data-line-number attribute to display line numbering */
  .code-block-wrapper :global(.code-line[data-line-number]::before) {
    content: attr(data-line-number);
    display: inline-block;
    width: 1.5rem;
    margin-right: 1rem;
    text-align: right;
    color: #6c7086;
    user-select: none;
  }

  .code-block-wrapper :global(.highlighted-code-line) {
    background-color: rgba(234, 179, 8, 0.1) !important;
    border-left-color: #eab308 !important;
  }

  /* Badge and Copy Button styling */
  .code-block-tools {
    position: absolute;
    right: 0.75rem;
    top: 0.75rem;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    user-select: none;
    opacity: 0;
    transition: opacity 0.2s ease-in-out;
  }

  .code-block-wrapper:hover .code-block-tools,
  .code-block-wrapper:focus-within .code-block-tools {
    opacity: 1;
  }

  .code-badge {
    display: inline-flex;
    align-items: center;
    height: 1.875rem;
    padding-left: 0.75rem;
    padding-right: 0.75rem;
    border-radius: 0.25rem;
    font-size: 0.875rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background-color: #313244;
    color: #cdd6f4;
  }

  .code-copy-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 1.875rem;
    width: 1.875rem;
    border-radius: 0.25rem;
    padding: 0;
    border: none;
    background-color: #313244;
    color: #a6adc8;
    cursor: pointer;
    transition: all 0.15s ease-in-out;
  }

  .code-copy-btn:hover {
    background-color: #45475a;
    color: #cdd6f4;
    transform: scale(1.05);
  }

  .code-copy-btn:active {
    transform: scale(0.95);
  }

  .code-copy-btn.copied {
    background-color: #a6e3a1;
    color: #11111b;
  }
</style>
