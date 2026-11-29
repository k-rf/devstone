import path from "node:path";

import { buildDesignTokens } from "@devstone/design-system-compiler";
import { Primitives, Themes } from "@devstone/design-system-tokens";
import { logVerbosityLevels } from "style-dictionary/enums";

import { CHAKRA_TOKENS_FORMAT_NAME, chakraTokensFormat } from "./chakra-tokens-format.js";

const buildPath = `${path.resolve(import.meta.dirname, "../src/system/generated")}/`;

await buildDesignTokens({
  primitives: Primitives,
  themes: Themes,
  log: { verbosity: logVerbosityLevels.silent },
  formats: [chakraTokensFormat],
  platforms: {
    chakra: {
      buildPath: buildPath,
      files: [
        {
          destination: "chakra-tokens.ts",
          format: CHAKRA_TOKENS_FORMAT_NAME,
        },
      ],
    },
  },
});
