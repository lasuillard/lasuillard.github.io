# Development guide

This project is public but does not accept any pull requests, as it is a personal tech blog. This document describes how to develop and deploy the project.

## Project overview

This project is a personal tech blog built with [SvelteKit](https://kit.svelte.dev/) and hosted on GitHub Pages as a static website.

### Tech stack

This project uses the following tech stack:

- [SvelteKit](https://svelte.dev/docs/kit/introduction) ([adapter-static](https://svelte.dev/docs/kit/adapter-static)) with [TypeScript](https://www.typescriptlang.org/)
- [npm](https://www.npmjs.com/) as a package manager
- [Tailwind](https://tailwindcss.com/) with [DaisyUI](https://daisyui.com/) for styling
- [Vite](https://vite.dev/) for building
- [ESLint](https://eslint.org/), [Prettier](https://prettier.io/) for linting and formatting
- [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/)
- Deployed on [GitHub Pages](https://pages.github.com/) as a static website

### Key directory structure and architecture

ESLint `no-restricted-imports` rules enforce strict boundaries across `src/lib/` and forbid parent-directory (`../`) relative imports globally (use `#lib/*`, `#components/*`, `#routes/*`, `#src/*`, `#tests/*`, `#e2e/*`, or same-directory `./` imports):

- `e2e/`: End-to-end Playwright tests (`Mobile L`, `Tablet`, `Desktop`) verifying real-browser user flows and visual regression snapshots, with deterministic third-party stubs (e.g. `utteranc.es`) in `e2e/helpers.ts`
- `src/`: Source code
  - `src/components/`: Reusable components
  - `src/lib/`: Shared logic
    - `src/lib/stores/`: Ephemeral reactive Svelte 5 rune store classes (`ThemeStore`, `SearchStore`; no persistence or browser I/O), instantiated in `src/lib/stores/index.ts`
    - `src/lib/services/`: Orchestration service classes (`ThemeService`, `SearchService`) wired with dependency injection in `src/lib/services/index.ts`
    - `src/lib/client/`: Browser-only adapters (`storage`, `theme`, `clipboard`, `mermaid`, `scroll-tracker`)
    - `src/lib/server/`: Server/build-only loaders and markdown pipeline (`post`, `markdown`)
    - `src/lib/i18n/`: Pure isomorphic typed message catalog (`m`) and locale-aware date formatters
  - `src/routes/`: Page routes
- `static/`: Static assets
  - `static/posts`: Markdown files and assets for blog posts (never create or modify posts/metadata as test fixtures)
- `tests/`: Unit (`tests/lib/` excluding `client/`, `tests/hooks.client.test.ts`, `tests/routes/**/{server,page.server}.test.ts` in Node env) and component/client (`tests/components/`, `tests/lib/client/`, `tests/routes/` UI tests in `happy-dom` env) tests; assert state transitions and semantic accessibility hooks (`aria-current`, `aria-selected`, `role`, `data-copied`) rather than CSS classes or raw HTML snapshots
- `flake.nix`: Flake configuration for development environment
- `Justfile`: Quick commands for development
- `package.json`: Project dependencies and configuration

### Code and content guidelines

- Use TypeScript and Svelte 5 runes (`$state`, `$derived`, `$props`, etc.), encapsulating stateful stores, services, and client managers as classes (`ThemeStore`, `SearchStore`, `ThemeService`, `SearchService`, `BrowserStorage`, `ScrollTracker`) with singletons composed in `src/lib/stores/index.ts` and `src/lib/services/index.ts`.
- Use Korean for all user-facing text, centralized in `src/lib/i18n/` rather than hardcoded in components.
- Use `route()` from `#lib/urls.js` when building URLs with query strings.
- Use Heroicons via `svelte-heros-v2` (default `outline` variation; pass `color` and `strokeWidth` props) for standard UI icons; place custom SVG icons under `src/components/icon/` only for brand or non-Heroicon icons.

## Setting up the development environment

This repository uses [Nix Flakes](https://nix.dev/concepts/flakes.html) to manage tools. The following tools will be automatically installed. You must have `nix` installed first:

- `pre-commit`
- `just`
- `nodejs_24` (JavaScript runtime)
- `npm`

Run `nix develop` to start the development environment, then run `just install` to install dependencies and set up Playwright.

If you prefer a Dev Container, configuration is provided ([devcontainer.json](./.devcontainer/devcontainer.json)) with Nix included.

## Changing the interface

Read [DESIGN.md](./DESIGN.md) for the colors, components, and shared states to reuse, and for when a change needs a mockup first.

## Verifying changes

Before you push your code, verify that it follows the project's coding standards. Run `just ci` to run all checks (`fmt:check`, `lint`, `check`, `test`, `build`, `e2e`), or rely on the `pre-commit` hooks.

## Deploying the application

The application is deployed to GitHub Pages when you push to the `main` branch.
