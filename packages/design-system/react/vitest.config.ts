import path from "node:path";

import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "istanbul",
      reporter: [["json", { file: "coverage.json" }], "text-summary"],
      enabled: true,
      include: ["src/**/*.{ts,tsx}", "scripts/chakra-tokens-format.ts"],
      exclude: ["src/**/*.{spec-d,spec}.{ts,tsx}", "src/**/*.stories.{ts,tsx}"],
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
          storybookTest({ configDir: path.join(import.meta.dirname, ".storybook") }),
        ],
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
});
