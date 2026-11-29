import { defineConfig } from "eslint/config";

import { minimal } from "@devstone/configs-eslint";

const config = defineConfig(
  {
    ignores: [
      "**/node_modules/",
      "**/coverage/",
      "**/dist/",
      "**/build/",
      "**/.pnpm-store/",
      "**/.moon/",
      "**/.wrangler/",
      "**/storybook-static/",
      "packages/design-system/react/src/system/generated/",
    ],
  },
  minimal,
);

export default config;
