<script lang="ts">
  import { renderMermaid } from "#lib/client/mermaid.js";
  import { themeStore } from "#lib/stores/theme.svelte.js";
  import ArrowPath from "svelte-heros-v2/ArrowPath.svelte";
  import ArrowsPointingOut from "svelte-heros-v2/ArrowsPointingOut.svelte";
  import ChevronDown from "svelte-heros-v2/ChevronDown.svelte";
  import ChevronLeft from "svelte-heros-v2/ChevronLeft.svelte";
  import ChevronRight from "svelte-heros-v2/ChevronRight.svelte";
  import ChevronUp from "svelte-heros-v2/ChevronUp.svelte";
  import MagnifyingGlassMinus from "svelte-heros-v2/MagnifyingGlassMinus.svelte";
  import MagnifyingGlassPlus from "svelte-heros-v2/MagnifyingGlassPlus.svelte";
  import {
    MermaidViewportController,
    type WheelModifier,
  } from "./mermaid-viewer.svelte.js";
  import MermaidModal from "./MermaidModal.svelte";

  interface Props {
    code: string;
    expandable?: boolean;
    class?: string;
    /** Zoom key modifier for the mouse wheel */
    wheelModifier?: WheelModifier;
  }

  let {
    code,
    expandable = true,
    class: className = "",
    wheelModifier = "Control",
  }: Props = $props();

  const instanceId = `mermaid-${Math.random().toString(36).slice(2, 11)}`;

  let svgHtml = $state("");
  let isModalOpen = $state(false);

  // svelte-ignore state_referenced_locally
  const controller = new MermaidViewportController({ wheelModifier });

  // Update controller's wheel modifier when it changes
  $effect(() => {
    controller.wheelModifier = wheelModifier;
  });

  // Load Mermaid and render the diagram
  let renderCount = 0;

  $effect(() => {
    const theme = themeStore.current;
    const trimmed = code.trim();
    if (!trimmed) return;

    let cancelled = false;
    const currentRender = ++renderCount;

    renderMermaid(`${instanceId}-${currentRender}`, trimmed, theme).then(
      (svg) => {
        if (!cancelled && svg) {
          svgHtml = svg;
        }
      },
    );

    return () => {
      cancelled = true;
    };
  });
</script>

<div
  data-testid="mermaid-viewer"
  class={[
    "group border-base-300 bg-base-100 relative my-6 flex flex-col overflow-hidden rounded-lg border",
    className,
  ]}
>
  <div
    data-testid="mermaid-canvas"
    role="application"
    aria-label="다이어그램 뷰어"
    class="flex min-h-40 w-full flex-1 cursor-grab items-center justify-center overflow-hidden p-4 select-none active:cursor-grabbing"
    onpointerdown={controller.handlePointerDown}
    onpointermove={controller.handlePointerMove}
    onpointerup={controller.handlePointerUp}
    onpointercancel={controller.handlePointerUp}
    onwheel={controller.handleWheel}
  >
    <div
      data-testid="mermaid-content"
      class="flex h-full w-full items-center justify-center [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
      style="transform: {controller.transform}; transform-origin: center center;"
    >
      {#if svgHtml && !isModalOpen}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html svgHtml}
      {/if}
    </div>
  </div>

  <div
    data-testid="mermaid-toolbar"
    class="bg-base-200/80 border-base-300 absolute right-3 bottom-3 z-10 grid grid-cols-3 gap-1 rounded-lg border p-1 opacity-0 shadow-sm backdrop-blur-xs transition-opacity duration-200 select-none group-hover:opacity-100 focus-within:opacity-100"
  >
    {#if expandable}
      <button
        type="button"
        class="btn btn-ghost btn-xs btn-square"
        aria-label="크게 보기"
        title="크게 보기"
        onclick={() => (isModalOpen = true)}
      >
        <ArrowsPointingOut class="h-4 w-4" />
      </button>
    {:else}
      <div></div>
    {/if}
    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="위로 이동"
      title="위로 이동"
      onclick={controller.panUp}
    >
      <ChevronUp class="h-4 w-4" />
    </button>
    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="확대"
      title="확대"
      onclick={controller.zoomIn}
    >
      <MagnifyingGlassPlus class="h-4 w-4" />
    </button>

    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="왼쪽으로 이동"
      title="왼쪽으로 이동"
      onclick={controller.panLeft}
    >
      <ChevronLeft class="h-4 w-4" />
    </button>
    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="초기화"
      title="초기화"
      onclick={controller.reset}
    >
      <ArrowPath class="h-4 w-4" />
    </button>
    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="오른쪽으로 이동"
      title="오른쪽으로 이동"
      onclick={controller.panRight}
    >
      <ChevronRight class="h-4 w-4" />
    </button>

    <div></div>
    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="아래로 이동"
      title="아래로 이동"
      onclick={controller.panDown}
    >
      <ChevronDown class="h-4 w-4" />
    </button>
    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="축소"
      title="축소"
      onclick={controller.zoomOut}
    >
      <MagnifyingGlassMinus class="h-4 w-4" />
    </button>
  </div>

  {#if expandable}
    <MermaidModal {code} bind:open={isModalOpen} />
  {/if}
</div>
