import { codecovSvelteKitPlugin } from "@codecov/sveltekit-plugin";
import { sentrySvelteKit } from "@sentry/sveltekit/vite";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { svelteTesting } from "@testing-library/svelte/vite";
import fs from "node:fs";
import path from "node:path";
import type { PluginOption } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    sentrySvelteKit({
      sourceMapsUploadOptions: {
        org: "lasuillard",
        project: "lasuillard-github-io",
      },
      telemetry: false,
    }),
    tailwindcss(),
    sveltekit({
      preprocess: [vitePreprocess()],
      adapter: adapter(),
    }),
    {
      name: "exclude-static-files",
      closeBundle() {
        const outputDir = ".svelte-kit/output/client";
        const filePatternsToExclude = [`posts/**/*.drawio`];
        filePatternsToExclude.forEach((pattern) => {
          const matchedFiles = fs.globSync(pattern, { cwd: outputDir });
          matchedFiles.forEach((relPath) => {
            const absPath = path.join(outputDir, relPath);
            if (!fs.existsSync(absPath)) return;
            fs.unlinkSync(absPath);
          });
        });
      },
    },
    codecovSvelteKitPlugin({
      enableBundleAnalysis: true,
      bundleName: "lasuillard.github.io",
      oidc: {
        useGitHubOIDC: true,
      },
      telemetry: false,
    }),
  ] as PluginOption[],
  define: {
    __PROJECT_ROOT__: JSON.stringify(import.meta.dirname),
  },
  server: {
    fs: {
      allow: ["static/**"],
    },
  },
  test: {
    setupFiles: ["tests/setup.ts"],
    reporters: ["junit", "default", "html"],
    outputFile: {
      junit: "./junit.xml",
    },
    coverage: {
      include: ["src/components/**", "src/lib/**", "src/routes/**/*.svelte"],
      exclude: ["src/**.d.ts", "src/**/*.{test,spec}.{js,ts}"],
      reporter: ["text", "clover", "html"],
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: [
            "src/lib/**/*.{test,spec}.{js,ts}",
            "src/hooks.client.{test,spec}.{js,ts}",
            "src/routes/**/server.{test,spec}.{js,ts}",
            "src/routes/**/page.server.{test,spec}.{js,ts}",
            "src/components/content/mermaid-viewer.{test,spec}.{js,ts}",
            "src/components/content/footnote-preview.{test,spec}.{js,ts}",
          ],
          exclude: ["src/lib/client/**/*.{test,spec}.{js,ts}"],
        },
      },
      {
        extends: true,
        plugins: [svelteTesting() as PluginOption],
        test: {
          name: "dom",
          environment: "happy-dom",
          include: [
            "src/components/**/*.{test,spec}.{js,ts}",
            "src/lib/client/**/*.{test,spec}.{js,ts}",
            "src/routes/**/*.{test,spec}.{js,ts}",
          ],
          exclude: [
            "src/components/content/mermaid-viewer.{test,spec}.{js,ts}",
            "src/components/content/footnote-preview.{test,spec}.{js,ts}",
            "src/routes/**/server.{test,spec}.{js,ts}",
            "src/routes/**/page.server.{test,spec}.{js,ts}",
          ],
        },
      },
    ],
  },
});
