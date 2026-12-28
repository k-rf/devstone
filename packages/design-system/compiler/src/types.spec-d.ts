import { Primitives, Themes } from "@devstone/design-system-tokens";
import { formats } from "style-dictionary/enums";
import { expectTypeOf, it } from "vitest";

import { type CompileDesignTokensOptions, type DesignTokenSources } from "./types.js";

it("Primitives と Themes がそのままコンパイラの入力型を満たすこと", () => {
  const sources = {
    primitives: Primitives,
    themes: Themes,
  } satisfies DesignTokenSources;

  const options = {
    primitives: Primitives,
    themes: Themes,
    platforms: {
      css: {
        files: [
          {
            destination: "variables.css",
            format: formats.cssVariables,
          },
        ],
      },
    },
  } satisfies CompileDesignTokensOptions;

  expectTypeOf(sources).toExtend<DesignTokenSources>();
  expectTypeOf(options).toExtend<CompileDesignTokensOptions>();
});
