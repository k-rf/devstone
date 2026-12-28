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
  sonarjs,
  unicorn,
} from "@devstone/configs-eslint";
import { defineConfig } from "eslint/config";

const config = defineConfig(
  { ignores: ["dist/"] },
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
  sonarjs,
  unicorn,
  {
    files: ["src/main.ts"],
    rules: {
      "n/hashbang": [
        "error",
        {
          convertPath: {
            "src/**/*.ts": [String.raw`^src/(.+)\.ts$`, "dist/$1.js"],
          },
          executableMap: {
            ".ts": "bun",
          },
        },
      ],
    },
  },
);

export default config;
