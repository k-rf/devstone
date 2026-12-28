import path from "node:path";

import { buildDesignTokens } from "@devstone/design-system-compiler";
import { Primitives, Themes } from "@devstone/design-system-tokens";
import { logVerbosityLevels } from "style-dictionary/enums";

import { vanillaExtractTokensFormat } from "./vanilla-extract-tokens-format.js";

const buildPath = `${path.resolve(import.meta.dirname, "../src/theme/generated")}/`;

await buildDesignTokens({
  primitives: Primitives,
  themes: Themes,
  log: { verbosity: logVerbosityLevels.silent },
  formats: [vanillaExtractTokensFormat],
  platforms: {
    vanillaExtract: {
      buildPath: buildPath,
      files: [
        {
          destination: "tokens.ts",
          format: vanillaExtractTokensFormat.name,
        },
      ],
    },
  },
});
