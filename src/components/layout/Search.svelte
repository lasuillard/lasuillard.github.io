<script lang="ts">
  import { goto } from "$app/navigation";
  import { m } from "#lib/i18n/index.js";
  import {
    countTermOccurrences,
    getExcerpt,
    getSuggestions,
    performSearch,
  } from "#lib/search.js";
  import { searchStore } from "#lib/stores/search.svelte.js";
  import { route } from "#lib/urls.js";
  import { quoteJoin } from "#lib/utils.js";
  import type { SearchResult, Suggestion } from "minisearch";
  import { untrack } from "svelte";
  import MagnifyingGlass from "svelte-heros-v2/MagnifyingGlass.svelte";
  import XMark from "svelte-heros-v2/XMark.svelte";

  let isModalOpen = $state(false);
  let query = $state("");
  let searchResults: SearchResult[] = $state([]);
  let suggestions: Suggestion[] = $state([]);
  let activeIndex = $state(-1);
  let lastInteraction: "mouse" | "keyboard" = $state("keyboard");
  let dialogRef: HTMLDialogElement | undefined = $state();
  let modalInput: HTMLInputElement | undefined = $state();
  let resultsList: HTMLUListElement | undefined = $state();
  let searchDebounceTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * Transform MiniSearch raw results into structured search objects for UI rendering.
   */
  let processedResults = $derived(
    searchResults.map((result) => {
      const terms = result.terms || [];
      const res = result as any;
      return {
        id: res.id,
        slug: res["metadata.slug"],
        title: res["metadata.title"],
        content: res.content || res.rawContent || "",
        terms,
      };
    }),
  );

  /**
   * Open search modal dialog and reset active item selection.
   */
  function openModal() {
    isModalOpen = true;
    activeIndex = -1;
    dialogRef?.showModal();
  }

  /**
   * Close search modal dialog and clear query state.
   */
  function closeModal() {
    isModalOpen = false;
    query = "";
    activeIndex = -1;
    clearTimeout(searchDebounceTimer);
    if (dialogRef?.open) {
      dialogRef.close();
    }
  }

  /**
   * Handle global window keydown events for search shortcuts (Ctrl+K / Cmd+K).
   */
  function handleGlobalKeydown(e: KeyboardEvent) {
    const isTyping = ["INPUT", "TEXTAREA"].includes(
      (e.target as HTMLElement).tagName,
    );
    if (isTyping) {
      if (e.key === "Escape" && isModalOpen) {
        closeModal();
        e.preventDefault();
      }
      return;
    }

    if (e.key === "k" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      openModal();
      return;
    }
  }

  /**
   * Handle Tab focus trap inside search modal.
   * Traps focus so cycling with Tab/Shift+Tab rotates within modal elements.
   */
  function handleDialogKeydown(e: KeyboardEvent) {
    if (e.key === "Tab" && dialogRef) {
      const focusableElements = Array.from(
        dialogRef.querySelectorAll<HTMLElement>(
          'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
        ),
      );

      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    }
  }

  /**
   * Handle keyboard navigation inside search input.
   * Supports ArrowUp/Down for item selection, Enter to navigate, and Escape to close.
   */
  function handleKeydown(e: KeyboardEvent) {
    lastInteraction = "keyboard";
    if (e.key === "Escape") {
      closeModal();
      e.preventDefault();
      return;
    }

    if (!searchResults.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, searchResults.length - 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, 0);
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const result = searchResults[activeIndex];
      closeModal();
      goto(
        route("/blog/[slug]", {
          params: {
            slug: `${result.id}-${result.slug || result["metadata.slug"]}`,
          },
        }),
      );
    }
  }

  // Auto-focus input when modal opens
  $effect(() => {
    if (isModalOpen && modalInput) {
      untrack(() => {
        modalInput?.focus();
      });
    }
  });

  // Scroll active item into view when navigating with keyboard
  $effect(() => {
    if (lastInteraction === "keyboard" && activeIndex >= 0 && resultsList) {
      const activeEl = resultsList.children[activeIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }
  });

  // Reactive search engine query handler
  $effect(() => {
    const value = query;
    const currentEngine = searchStore.engine;

    if (!value || !currentEngine) {
      clearTimeout(searchDebounceTimer);
      untrack(() => {
        searchResults = [];
        suggestions = [];
        activeIndex = -1;
      });
      return;
    }

    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      const slicedResults = performSearch(value, currentEngine);

      untrack(() => {
        searchResults = slicedResults;
        activeIndex = -1;

        console.debug(
          `Searching for "${value}": ${quoteJoin(slicedResults.map((result) => result.id))}`,
        );

        if (!slicedResults.length) {
          suggestions = getSuggestions(value, currentEngine);
          console.debug(
            `No search result, making suggestion: ${quoteJoin(
              suggestions.map((value) => value.suggestion),
            )}`,
          );
        }
      });
    }, 150);

    return () => {
      clearTimeout(searchDebounceTimer);
    };
  });
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<div data-testid="search" class="flex items-center">
  <button
    onclick={openModal}
    class="btn btn-ghost flex items-center gap-2 rounded-full px-3 font-normal"
    aria-label={m.search.triggerLabel}
  >
    <MagnifyingGlass class="h-5 w-5" />
    <span class="hidden items-center gap-1 opacity-60 md:flex">
      <kbd class="kbd kbd-sm">Ctrl</kbd>
      <kbd class="kbd kbd-sm">K</kbd>
    </span>
  </button>

  <dialog
    bind:this={dialogRef}
    oncancel={closeModal}
    onkeydown={handleDialogKeydown}
    class="modal bg-black/50 backdrop-blur-xs"
    data-testid="search-modal"
    aria-label={m.search.modalLabel}
  >
    <div
      class="modal-box border-base-300 flex max-h-[80vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border p-0 shadow-2xl lg:w-[65vw]"
    >
      <!-- Search bar -->
      <div class="border-base-300 flex items-center gap-3 border-b p-4">
        <MagnifyingGlass class="h-5 w-5 shrink-0 text-gray-400" />
        <input
          bind:this={modalInput}
          type="text"
          placeholder={m.search.inputPlaceholder}
          aria-label={m.search.inputPlaceholder}
          bind:value={query}
          onkeydown={handleKeydown}
          data-testid="search-input"
          class="text-base-content grow bg-transparent text-base outline-none placeholder:font-light"
        />
        <kbd class="kbd kbd-xs hidden shrink-0 md:inline-flex">Tab</kbd>
        <kbd class="kbd kbd-xs hidden shrink-0 md:inline-flex">ESC</kbd>
        <button
          type="button"
          aria-label={m.common.close}
          class="btn btn-ghost btn-circle btn-xs"
          onclick={closeModal}
        >
          <XMark class="h-5 w-5" />
        </button>
      </div>

      <!-- Results/Suggestions -->
      <div class="max-h-[60vh] overflow-y-auto p-2 lg:max-h-[65vh]">
        {#if query}
          {#if processedResults.length > 0}
            <ul
              bind:this={resultsList}
              data-testid="search-results"
              role="listbox"
              aria-label={m.search.modalLabel}
              class="flex w-full flex-col p-0"
            >
              {#each processedResults as result, i (result.id)}
                {@const searchTerms = Array.from(
                  new Set([
                    ...result.terms,
                    ...query.split(/\s+/),
                    query.trim(),
                  ]),
                )}
                {@const matchCount = countTermOccurrences(
                  result.content,
                  searchTerms,
                )}
                <li
                  role="none"
                  class="{i === activeIndex
                    ? 'bg-base-300'
                    : 'hover:bg-base-300'} overflow-hidden rounded-md"
                  onmouseenter={() => {
                    lastInteraction = "mouse";
                    activeIndex = i;
                  }}
                >
                  <div
                    role="option"
                    aria-selected={i === activeIndex}
                    tabindex="0"
                    onclick={() => {
                      closeModal();
                      goto(
                        route("/blog/[slug]", {
                          params: { slug: `${result.id}-${result.slug}` },
                        }),
                      );
                    }}
                    onkeydown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        closeModal();
                        goto(
                          route("/blog/[slug]", {
                            params: { slug: `${result.id}-${result.slug}` },
                          }),
                        );
                      }
                    }}
                    class="flex w-full cursor-pointer flex-col items-start gap-1 p-3 text-left font-normal"
                  >
                    <div class="flex w-full items-center justify-between gap-2">
                      <span
                        class="text-base-content block grow text-left text-base font-bold tracking-tight"
                      >
                        {result.title}
                      </span>
                      {#if matchCount > 0}
                        <span
                          class="badge badge-ghost badge-xs shrink-0 font-normal"
                        >
                          {m.search.matchCount(matchCount)}
                        </span>
                      {/if}
                    </div>
                    {#if result.content}
                      <p
                        class="text-base-content/70 mt-1 line-clamp-3 w-full text-left text-xs leading-relaxed"
                      >
                        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                        {@html getExcerpt(result.content, searchTerms)}
                      </p>
                    {/if}
                  </div>
                </li>
              {/each}
            </ul>
          {:else}
            <div
              class="flex flex-col items-center justify-center px-4 py-10 text-center"
            >
              <p class="text-base-content/50 mb-4 text-sm">
                {m.search.suggestionsPrompt}
              </p>
              {#if suggestions.length > 0}
                <div class="flex flex-wrap items-center justify-center gap-2">
                  {#each suggestions as suggestion, i (suggestion.suggestion)}
                    <button
                      class="link link-primary link-hover text-base font-normal"
                      onclick={() => {
                        query = suggestion.suggestion;
                      }}
                    >
                      {suggestion.suggestion}
                    </button>
                    {#if i < suggestions.length - 1}
                      <span class="text-base-content/30 text-sm">,</span>
                    {/if}
                  {/each}
                </div>
              {:else}
                <p
                  data-testid="search-no-suggestions"
                  class="text-base-content/40 mt-1 text-sm"
                >
                  {m.common.ellipsis}
                </p>
              {/if}
            </div>
          {/if}
        {:else}
          <div
            class="text-base-content/40 flex flex-col items-center justify-center py-12"
          >
            <MagnifyingGlass class="text-base-content/30 mb-2 h-10 w-10" />
            <p class="text-sm font-light">
              {m.search.emptyPrompt}
            </p>
          </div>
        {/if}
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button tabindex="-1" onclick={closeModal}>{m.common.close}</button>
    </form>
  </dialog>
</div>
