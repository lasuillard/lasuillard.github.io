<script lang="ts">
  import { m } from "#lib/i18n/index.js";
  import { themeService } from "#lib/services/theme.js";
  import { themeStore } from "#lib/stores/theme.svelte.js";
  import { Theme } from "#lib/theme.js";
  import Moon from "svelte-heros-v2/Moon.svelte";
  import Sun from "svelte-heros-v2/Sun.svelte";

  /** Toggle theme between dark and light. */
  function toggleTheme() {
    themeService.toggleTheme();
  }
</script>

<!-- BUG: False-positive uncovered branch; https://github.com/vitest-dev/vitest/issues/1893 -->
<div data-testid="theme-select" class="flex">
  <label
    class="btn btn-circle btn-ghost swap swap-rotate"
    aria-label={m.header.themeToggleLabel}
  >
    <input
      data-testid="toggle-input"
      type="checkbox"
      checked={themeStore.current === Theme.Dark}
      onclick={toggleTheme}
    />
    <Moon class="swap-on h-6 w-6" />
    <Sun class="swap-off h-6 w-6" />
  </label>
</div>
