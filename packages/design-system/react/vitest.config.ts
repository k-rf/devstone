import path from "node:path";

import baseConfig from "@devstone/configs-vitest/base";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      coverage: {
        include: ["src/**/*.tsx", "scripts/vanilla-extract-tokens-format.ts"],
        exclude: ["src/**/*.css.ts"],
      },
      projects: [
        {
          test: {
            name: "unit",
            environment: "node",
            include: ["src/**/*.spec.ts", "scripts/**/*.spec.ts"],
            typecheck: { enabled: true, include: ["src/**/*.spec-d.ts"] },
          },
        },
        {
          plugins: [
            react(),
            vanillaExtractPlugin(),
            storybookTest({ configDir: path.join(import.meta.dirname, ".storybook") }),
          ],
          optimizeDeps: {
            include: ["@vanilla-extract/recipes/createRuntimeFn"],
          },
          test: {
            name: "storybook",
            setupFiles: [".storybook/vitest.setup.ts"],
            browser: {
              enabled: true,
              headless: true,
              provider: playwright(),
              instances: [{ browser: "chromium" }],
            },
          },
        },
      ],
    },
  }),
);
