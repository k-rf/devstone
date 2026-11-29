import {
  base,
  devstone,
  functional,
  importConfig,
  jsdoc,
  json,
  markdown,
  namingConvention,
  node,
  react,
  sonarjs,
  storybook,
  unicorn,
} from "@devstone/configs-eslint";
import { defineConfig } from "eslint/config";

const config = defineConfig(
  { ignores: ["dist/", "coverage/", "storybook-static/", "src/system/generated/"] },
  {
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  base,
  devstone,
  functional,
  importConfig,
  jsdoc,
  json,
  markdown,
  namingConvention,
  node,
  react,
  sonarjs,
  storybook({ packageDir: import.meta.dirname }),
  unicorn,
);

export default config;
