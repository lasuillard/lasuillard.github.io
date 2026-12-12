<script lang="ts">
  import { page } from "$app/state";
  import { browser } from "$app/env";
  import QRCode from "#components/layout/QRCode.svelte";
  import { m } from "#lib/i18n/index.js";
  import Bars3 from "svelte-heros-v2/Bars3.svelte";
  import QrCode from "svelte-heros-v2/QrCode.svelte";
  import ThemeSelect from "./ThemeSelect.svelte";
  import Search from "./Search.svelte";

  const links = [
    { name: m.nav.aboutMe, href: "/" },
    { name: m.nav.blog, href: "/blog" },
  ];

  interface Props {
    currentPath?: string | undefined;
    drawerOpen?: boolean;
  }

  let {
    currentPath = $bindable(undefined),
    drawerOpen = $bindable(false),
  }: Props = $props();

  let currentURL = $derived(
    browser ? page?.url?.href || window.location.href : "",
  );
  let qrDropdownDetails: HTMLDetailsElement | undefined = $state();
  let isOpen = $state(false);

  function handleClickOutside(event: MouseEvent) {
    if (
      isOpen &&
      qrDropdownDetails &&
      !qrDropdownDetails.contains(event.target as Node)
    ) {
      isOpen = false;
    }
  }
</script>

<svelte:window onclick={handleClickOutside} />

<div class="drawer sticky top-0 z-50">
  <input
    id="header-drawer"
    type="checkbox"
    class="drawer-toggle"
    bind:checked={drawerOpen}
  />

  <div class="drawer-content flex flex-col">
    <header
      data-testid="header-wrapper"
      class="bg-base-100/80 border-base-200 w-full border-b backdrop-blur-md"
    >
      <div
        class="navbar mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        data-testid="header"
      >
        <!-- Mobile Menu & Brand -->
        <div class="navbar-start">
          <div class="flex-none md:hidden">
            <button
              type="button"
              class="btn btn-ghost btn-square"
              data-testid="drawer-toggle"
              aria-label={m.header.menuLabel}
              aria-expanded={drawerOpen}
              onclick={() => (drawerOpen = !drawerOpen)}
            >
              <Bars3 class="h-6 w-6" />
            </button>
          </div>

          <!-- Desktop Navigation links -->
          <div class="hidden md:flex">
            <ul class="menu menu-horizontal gap-2 px-1">
              {#each links as link (link.name)}
                <li>
                  <a
                    class="text-base font-semibold transition-colors"
                    class:active={currentPath === link.href}
                    aria-current={currentPath === link.href
                      ? "page"
                      : undefined}
                    href={link.href}
                  >
                    {link.name}
                  </a>
                </li>
              {/each}
            </ul>
          </div>
        </div>

        <!-- Utility buttons -->
        <div class="navbar-end flex items-center gap-2">
          <Search />
          <details
            bind:this={qrDropdownDetails}
            bind:open={isOpen}
            class="dropdown dropdown-end hidden sm:inline-block"
            data-testid="qr-dropdown"
          >
            <summary
              class="btn btn-ghost btn-circle"
              aria-label={m.header.qrCodeLabel}
            >
              <QrCode class="h-5 w-5" />
            </summary>
            <div
              class={"dropdown-content rounded-box z-50 mt-2 flex flex-col items-center gap-2 transition-all duration-300 select-none " +
                (isOpen
                  ? "bg-base-100/95 border-base-200 scale-100 border p-2.5 opacity-100 shadow-xl backdrop-blur-sm"
                  : "scale-95 border-transparent bg-transparent p-1 opacity-0 shadow-none backdrop-blur-none")}
              style="width: 249px; min-width: 249px;"
            >
              <QRCode url={currentURL} width={213} />
            </div>
          </details>
          <ThemeSelect />
        </div>
      </div>
    </header>
  </div>

  <!-- Drawer content -->
  <div class="drawer-side z-50 md:hidden">
    <label
      for="header-drawer"
      class="drawer-overlay"
      aria-label={m.header.closeMenuLabel}
    ></label>
    <div class="pointer-events-none flex min-h-screen w-full">
      <div class="pointer-events-auto m-auto flex flex-col items-center gap-8">
        <ul class="menu flex flex-col items-center gap-6 text-2xl text-white">
          {#each links as link (link.name)}
            <li>
              <a
                class="mx-auto w-fit"
                class:active={currentPath === link.href}
                aria-current={currentPath === link.href ? "page" : undefined}
                href={link.href}
                onclick={() => (drawerOpen = false)}
              >
                {link.name}
              </a>
            </li>
          {/each}
        </ul>

        <!-- Mobile Drawer QR Code -->
        {#if currentURL}
          <QRCode url={currentURL} width={213} />
        {/if}
      </div>
    </div>
  </div>
</div>
