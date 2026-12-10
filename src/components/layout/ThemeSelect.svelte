<script lang="ts">
  import MoonIcon from "#components/icon/Moon.svelte";
  import SunIcon from "#components/icon/Sun.svelte";
  import { themeService } from "#lib/services/theme.js";
  import { themeStore } from "#lib/stores/theme.svelte.js";
  import { Theme } from "#lib/theme.js";

  /** Toggle theme between dark and light. */
  function toggleTheme() {
    themeService.toggleTheme();
  }
</script>

<!-- BUG: False-positive uncovered branch; https://github.com/vitest-dev/vitest/issues/1893 -->
<div data-testid="theme-select" class="flex">
  <label
    class="btn btn-circle btn-ghost swap swap-rotate"
    aria-label="Theme Selection"
  >
    <input
      data-testid="toggle-input"
      type="checkbox"
      checked={themeStore.current === Theme.Dark}
      onclick={toggleTheme}
    />
    <MoonIcon class="swap-on h-6 w-6" />
    <SunIcon class="swap-off h-6 w-6" />
  </label>
</div>
