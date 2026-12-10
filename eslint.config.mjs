import js from "@eslint/js";
import prettier from "eslint-config-prettier/flat";
import jsdoc from "eslint-plugin-jsdoc";
import svelte from "eslint-plugin-svelte";
import { includeIgnoreFile } from "eslint/config";
import globals from "globals";
import { fileURLToPath } from "node:url";
import ts from "typescript-eslint";

const gitignorePath = fileURLToPath(new URL(".gitignore", import.meta.url));

// https://github.com/sindresorhus/globals/issues/239
const browserGlobals = {
  ...globals.browser,
  AudioWorkletGlobalScope: false, // this is the default,
};

// @ts-expect-error Ignore for now
delete browserGlobals["AudioWorkletGlobalScope"];

export default ts.config(
  includeIgnoreFile(gitignorePath, { gitignoreResolution: true }),
  js.configs.recommended,
  ...ts.configs.recommended,
  prettier,
  ...svelte.configs.recommended,
  jsdoc.configs["flat/recommended-mixed"],
  {
    languageOptions: {
      globals: {
        ...browserGlobals,
        ...globals.node,
      },
    },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts", "**/*.svelte.js"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: [".svelte"],
        parser: ts.parser,
      },
    },
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "svelte/no-navigation-without-resolve": "off",
    },
  },
  {
    files: ["src/lib/server/**", "**/*.server.{ts,js}", "**/+server.{ts,js}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^#lib/(?:client|stores|services)(?:/|$)",
              message:
                "Server modules must not import from #lib/client, #lib/stores, or #lib/services.",
            },
            {
              regex: "^\\.\\.?/(?:.*/)?(?:client|stores|services)(?:/|$)",
              message:
                "Server modules must not import from client, stores, or services via relative paths.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/stores/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "svelte-persisted-store",
              message:
                "Stores must remain ephemeral; use #lib/services/* for persistence.",
            },
          ],
          patterns: [
            {
              regex: "^#lib/(?:client|services|server)(?:/|$)",
              message:
                "Stores must remain ephemeral and must not import from #lib/client, #lib/services, or #lib/server.",
            },
            {
              regex: "^\\.\\.?/(?:.*/)?(?:client|services|server)(?:/|$)",
              message:
                "Stores must not import from client, services, or server via relative paths.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/client/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^#lib/(?:server|stores|services)(?:/|$)",
              message:
                "Client adapters must not import from #lib/server, #lib/stores, or #lib/services.",
            },
            {
              regex: "^\\.\\.?/(?:.*/)?(?:server|stores|services)(?:/|$)",
              message:
                "Client adapters must not import from server, stores, or services via relative paths.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/i18n/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^#lib/(?:server|client|stores|services)(?:/|$)",
              message:
                "i18n modules must remain pure/isomorphic and must not import from #lib/server, #lib/client, #lib/stores, or #lib/services.",
            },
            {
              regex:
                "^\\.\\.?/(?:.*/)?(?:server|client|stores|services)(?:/|$)",
              message:
                "i18n modules must not import from server, client, stores, or services via relative paths.",
            },
          ],
        },
      ],
    },
  },
);
