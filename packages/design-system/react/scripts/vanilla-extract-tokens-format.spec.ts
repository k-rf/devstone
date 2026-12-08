import { formatDesignTokens } from "@devstone/design-system-compiler";
import { Primitives, Themes } from "@devstone/design-system-tokens";
import { logVerbosityLevels } from "style-dictionary/enums";
import { expect, it } from "vitest";

import { vanillaExtractTokensFormat } from "./vanilla-extract-tokens-format.js";

it("Primitives と Themes から Vanilla Extract 向け TypeScript コードがスナップショット通りに生成されること", async () => {
  const result = await formatDesignTokens({
    primitives: Primitives,
    themes: Themes,
    log: { verbosity: logVerbosityLevels.silent },
    formats: [vanillaExtractTokensFormat],
    platforms: {
      vanillaExtract: {
        files: [
          {
            destination: "tokens.ts",
            format: vanillaExtractTokensFormat.name,
          },
        ],
      },
    },
  });

  expect(result["vanillaExtract"]?.[0]?.output).toMatchSnapshot();
});
