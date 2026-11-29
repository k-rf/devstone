import { formatDesignTokens, type ThemeTokenCollection } from "@devstone/design-system-compiler";
import { Primitives, Themes, type TokenTree } from "@devstone/design-system-tokens";
import { logBrokenReferenceLevels, logVerbosityLevels } from "style-dictionary/enums";
import { expect, it } from "vitest";

import { CHAKRA_TOKENS_FORMAT_NAME, chakraTokensFormat } from "./chakra-tokens-format.js";

const formatWithChakra = async (
  primitives: TokenTree,
  themes: Readonly<Record<string, ThemeTokenCollection>>,
  brokenReferences: (typeof logBrokenReferenceLevels)[keyof typeof logBrokenReferenceLevels] = logBrokenReferenceLevels.throw,
): Promise<string> => {
  const result = await formatDesignTokens({
    primitives: primitives,
    themes: themes,
    log: {
      verbosity: logVerbosityLevels.silent,
      errors: { brokenReferences: brokenReferences },
    },
    formats: [chakraTokensFormat],
    platforms: {
      chakra: {
        files: [
          {
            destination: "chakra-tokens.ts",
            format: CHAKRA_TOKENS_FORMAT_NAME,
          },
        ],
      },
    },
  });

  return String(result["chakra"]?.[0]?.output);
};

it("Primitives と Themes から Chakra UI v3 用の TypeScript コードが正しく生成されること", async () => {
  const output = await formatWithChakra(Primitives, Themes);

  expect(output).toContain('import { type DesignSystemThemeName } from "../types.js";');
  expect(output).toContain('"oklch(0.5110 0.2000 275.00)"');
  expect(output).toContain('"9999px"');
  expect(output).toContain('"0.15s"');
  expect(output).toContain("Inter, 'Noto Sans JP', sans-serif");
  expect(output).toContain('"cubic-bezier(0.4, 0, 0.2, 1)"');
  expect(output).toContain('"_light": "{colors.primitive.indigo.600}"');
  expect(output).toContain('"_dark": "{colors.primitive.indigo.400}"');
  expect(output).toContain('"value": "{radii.primitive.6}"');
  expect(output).toContain('"value": "{radii.primitive.full}"');
  expect(output).toContain('"value": "{fonts.primitive.mono}"');
  expect(output).toContain('"value": "{radii.primitive.8}"');
  expect(output).toContain("export const chakraSemanticTokensByTheme = {");
});

it("直接値・片側モード・Light/Dark 分岐・対象外カテゴリのトークンを適切に処理すること", async () => {
  const customPrimitives: TokenTree = {
    radius: {
      $type: "dimension",
      $value: { value: 4, unit: "px" },
    },
    spacing: {
      4: {
        $type: "dimension",
        $value: { value: 1, unit: "rem" },
      },
    },
    font: {
      family: {
        base: {
          $type: "fontFamily",
          $value: "Inter",
        },
      },
      size: {
        $type: "dimension",
        $value: { value: 16, unit: "px" },
      },
      unknownSub: {
        sample: {
          $type: "number",
          $value: 1,
        },
      },
    },
    unknownGroup: {
      sample: {
        $type: "dimension",
        $value: { value: 8, unit: "px" },
      },
    },
  };

  const customThemes: Readonly<Record<string, ThemeTokenCollection>> = {
    divergent: {
      light: {
        spacing: {
          literalObject: {
            $type: "dimension",
            $value: { value: 12, unit: "px" },
          },
          literalColor: {
            $type: "color",
            $value: "#112233",
          },
          divergent: {
            $type: "dimension",
            $value: "{spacing.4}",
          },
          lightOnly: {
            $type: "dimension",
            $value: { value: 4, unit: "px" },
          },
          missingReference: {
            $type: "dimension",
            $value: "{spacing.doesNotExist}",
          },
          unsupportedReference: {
            $type: "dimension",
            $value: "{unknownGroup.sample}",
          },
          semanticReference: {
            $type: "dimension",
            $value: "{themes.divergent.light.spacing.literalObject}",
          },
        },
        font: {
          family: {
            compositeReference: {
              $type: "fontFamily",
              $value: "{font.family.base}, sans-serif",
            },
          },
        },
        unknownGroup: {
          ignored: {
            $type: "dimension",
            $value: { value: 4, unit: "px" },
          },
        },
      },
      dark: {
        spacing: {
          literalObject: {
            $type: "dimension",
            $value: { value: 12, unit: "px" },
          },
          literalColor: {
            $type: "color",
            $value: "#112233",
          },
          divergent: {
            $type: "dimension",
            $value: { value: 2, unit: "rem" },
          },
          darkOnly: {
            $type: "dimension",
            $value: { value: 8, unit: "px" },
          },
          missingReference: {
            $type: "dimension",
            $value: "{spacing.doesNotExist}",
          },
          unsupportedReference: {
            $type: "dimension",
            $value: "{unknownGroup.sample}",
          },
        },
      },
    },
  };

  const output = await formatWithChakra(
    customPrimitives,
    customThemes,
    logBrokenReferenceLevels.console,
  );

  expect(output).toContain('"literalObject": {\n        "value": "12px"\n      }');
  expect(output).toContain(
    '"literalColor": {\n        "value": "oklch(0.2462 0.0398 249.73)"\n      }',
  );
  expect(output).toContain('"_light": "{spacing.primitive.4}"');
  expect(output).toContain('"_dark": "2rem"');
  expect(output).toContain('"lightOnly": {\n        "value": "4px"\n      }');
  expect(output).toContain('"darkOnly": {\n        "value": "8px"\n      }');
  expect(output).toContain(
    '"missingReference": {\n        "value": "{spacing.doesNotExist}"\n      }',
  );
  expect(output).toContain('"unsupportedReference": {\n        "value": "8px"\n      }');
  expect(output).toContain('"semanticReference": {\n        "value": "12px"\n      }');
  expect(output).toContain(
    '"compositeReference": {\n        "value": "Inter, sans-serif"\n      }',
  );
  expect(output).not.toContain("unknownGroup");
  expect(output).not.toContain("unknownSub");
});
