import { Primitives, Themes } from "@devstone/design-system-tokens";
import { formats, logVerbosityLevels, transformTypes, transforms } from "style-dictionary/enums";
import { expect, it } from "vitest";

import { formatDesignTokens } from "./format-design-tokens.js";
import { isPrimitiveToken } from "./is-primitive-token.js";
import { parseThemeTokenPath } from "./parse-theme-token-path.js";

const getCssOutput = async () => {
  const result = await formatDesignTokens({
    primitives: Primitives,
    themes: Themes,
    log: { verbosity: logVerbosityLevels.silent },
    platforms: {
      css: {
        options: { outputReferences: true },
        files: [
          {
            destination: "variables.css",
            format: formats.cssVariables,
          },
        ],
      },
    },
  });

  const cssFile = result["css"]?.[0];
  return typeof cssFile?.output === "string" ? cssFile.output : "";
};

it("DTCG 2025.10 の Primitive トークンが適切な CSS 値へ変換されること", async () => {
  const cssOutput = await getCssOutput();

  expect(cssOutput).toContain("--color-white: oklch(1.0000 0.0000 0.00);");
  expect(cssOutput).toContain("--color-indigo-600: oklch(0.5110 0.2000 275.00);");
  expect(cssOutput).toContain("--border-width-1: 1px;");
  expect(cssOutput).toContain("--spacing-0: 0px;");
  expect(cssOutput).toContain("--spacing-4: 1rem;");
  expect(cssOutput).toContain("--radius-6: 0.375rem;");
  expect(cssOutput).toContain("--radius-full: 9999px;");
  expect(cssOutput).toContain("--duration-0: 0s;");
  expect(cssOutput).toContain("--duration-150: 0.15s;");
  expect(cssOutput).toContain("--easing-in-out: cubic-bezier(0.4, 0, 0.2, 1);");
  expect(cssOutput).toContain("--font-family-sans: Inter, 'Noto Sans JP', sans-serif;");
  expect(cssOutput).toContain("--font-weight-500: 500;");
  expect(cssOutput).toContain("--font-line-height-150: 1.5;");
});

it("outputReferences 有効時に同名パスを含め Semantic トークンが var(...) 参照を保持すること", async () => {
  const cssOutput = await getCssOutput();

  expect(cssOutput).toContain("--themes-quartz-light-color-bg-canvas: var(--color-white);");
  expect(cssOutput).toContain(
    "--themes-quartz-light-color-bg-accent-default: var(--color-indigo-600);",
  );
  expect(cssOutput).toContain(
    "--themes-amber-dark-color-bg-accent-default: var(--color-orange-500);",
  );
  expect(cssOutput).toContain("--themes-quartz-light-radius-full: var(--radius-full);");
  expect(cssOutput).toContain("--themes-quartz-light-font-family-mono: var(--font-family-mono);");
  expect(cssOutput).toContain("--themes-quartz-light-easing-in: var(--easing-in);");
  expect(cssOutput).toContain("--themes-amber-light-radius-md: var(--radius-8);");
});

it("任意のカスタム Format と Transform を差し込んでコンパイルを実行できること", async () => {
  const result = await formatDesignTokens({
    primitives: Primitives,
    themes: Themes,
    transforms: [
      {
        name: "custom/upper-color-tag",
        type: transformTypes.value,
        filter: (token) => token.$type === "color",
        transform: (token) => String(token.$value).toUpperCase(),
      },
    ],
    formats: [
      {
        name: "custom/summary-json",
        format: ({ dictionary }) => {
          const primitiveCount = dictionary.allTokens.filter((token) =>
            isPrimitiveToken(token),
          ).length;
          const quartzLightAccent = dictionary.allTokens.find((token) => {
            const parsed = parseThemeTokenPath(token);
            return (
              parsed?.themeName === "quartz" &&
              parsed.mode === "light" &&
              parsed.tokenPath.join(".") === "color.bg.accent.default"
            );
          });

          return JSON.stringify({
            primitiveCount: primitiveCount,
            quartzLightAccent: String(quartzLightAccent?.$value),
          });
        },
      },
    ],
    platforms: {
      summary: {
        transforms: [
          transforms.attributeCti,
          transforms.nameKebab,
          transforms.colorOklch,
          "custom/upper-color-tag",
        ],
        files: [
          {
            destination: "summary.json",
            format: "custom/summary-json",
          },
        ],
      },
    },
  });

  const output = result["summary"]?.[0]?.output;
  expect(typeof output).toBe("string");

  const parsed: unknown = JSON.parse(String(output));
  expect(parsed).toMatchObject({
    quartzLightAccent: "OKLCH(0.5110 0.2000 275.00)",
  });
});

it("プラットフォーム側で明示指定した transformGroup が既定グループで上書きされないこと", async () => {
  const result = await formatDesignTokens({
    primitives: {
      spacing: Primitives.spacing,
    },
    themes: {},
    log: { verbosity: logVerbosityLevels.silent },
    platforms: {
      customCss: {
        transformGroup: "css",
        files: [
          {
            destination: "custom.css",
            format: formats.cssVariables,
          },
        ],
      },
    },
  });

  const output = String(result["customCss"]?.[0]?.output);
  expect(output).toContain("--spacing-4: 1rem;");
});
