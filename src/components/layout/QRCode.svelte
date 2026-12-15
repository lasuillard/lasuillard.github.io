<script lang="ts">
  import { copyToClipboard } from "#lib/client/clipboard.js";
  import { m } from "#lib/i18n/index.js";
  import QRCodeLibrary from "qrcode";
  import Check from "svelte-heros-v2/Check.svelte";
  import DocumentDuplicate from "svelte-heros-v2/DocumentDuplicate.svelte";

  interface Props {
    url: string;
    width?: number;
  }

  let { url, width = 213 }: Props = $props();

  let qrCodeCanvas: HTMLElement | undefined = $state();
  let copied = $state(false);
  let copyResetTimer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    if (!qrCodeCanvas || !url) return;

    QRCodeLibrary.toCanvas(qrCodeCanvas, url, { width }, (err) => {
      if (err) console.error(err);
    });
  });

  $effect(() => {
    return () => {
      if (copyResetTimer) {
        clearTimeout(copyResetTimer);
      }
    };
  });

  async function handleCopy() {
    if (!url) return;
    const ok = await copyToClipboard(url);
    if (!ok) return;

    copied = true;
    if (copyResetTimer) {
      clearTimeout(copyResetTimer);
    }
    copyResetTimer = setTimeout(() => {
      copied = false;
    }, 2000);
  }
</script>

<div class="flex flex-col items-center gap-2">
  <div class="rounded-xl bg-white p-2 shadow-lg">
    {#if url}
      <canvas
        bind:this={qrCodeCanvas}
        class="shrink-0 rounded-xl"
        data-testid="qrcode"
        title={url}
        {width}
        style="width: {width}px; height: {width}px; min-width: {width}px; min-height: {width}px;"
      ></canvas>
    {:else}
      <canvas
        {width}
        style="width: {width}px; height: {width}px; min-width: {width}px; min-height: {width}px;"
      ></canvas>
    {/if}
  </div>
  {#if url}
    <div
      class="mt-1 flex items-center justify-between gap-1"
      style="width: {width}px;"
    >
      <div class="flex-1 overflow-hidden text-center">
        <span
          class="text-base-content/70 block truncate text-xs font-semibold select-all"
          title={url}
        >
          {url}
        </span>
      </div>
      <button
        class="btn btn-xs btn-circle btn-ghost"
        data-copied={copied ? "true" : "false"}
        onclick={handleCopy}
        aria-label={m.header.copyUrlLabel}
      >
        {#if copied}
          <Check class="h-3.5 w-3.5" color="green" strokeWidth="2.5" />
        {:else}
          <DocumentDuplicate class="h-3.5 w-3.5" />
        {/if}
      </button>
    </div>
  {/if}
</div>
