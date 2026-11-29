import { isPrimitiveToken, parseThemeTokenPath } from "@devstone/design-system-compiler";
import { type ThemeMode } from "@devstone/design-system-tokens";
import { objectEntries } from "@devstone/libs-util";
import { type Dictionary, type Format, type TransformedToken } from "style-dictionary/types";
import { getReferences } from "style-dictionary/utils";

const SINGLE_TOKEN_REFERENCE_PATTERN = /^\{[^{}]+\}$/;

/**
 * Chakra UI v3 向け TypeScript コード生成を行う Style Dictionary Format 名です。
 */
export const CHAKRA_TOKENS_FORMAT_NAME = "chakra/typescript" as const;

type NestedTokenEntry = readonly [readonly string[], unknown];

type ThemeSemanticEntry = Readonly<{
  readonly themeName: string;
  readonly mode: ThemeMode;
  readonly chakraPath: readonly string[];
  readonly key: string;
  readonly value: string;
}>;

const topLevelCategoryMap: Readonly<Record<string, string>> = {
  color: "colors",
  spacing: "spacing",
  radius: "radii",
  borderWidth: "borderWidths",
  duration: "durations",
  easing: "easings",
};

const fontSubCategoryMap: Readonly<Record<string, string>> = {
  family: "fonts",
  size: "fontSizes",
  weight: "fontWeights",
  lineHeight: "lineHeights",
};

const toChakraTokenPath = (
  tokenPath: readonly string[],
): readonly [string, string, ...(readonly string[])] | undefined => {
  const [category, secondSegment, ...remaining] = tokenPath;

  if (category === "font") {
    const mappedCategory = fontSubCategoryMap[String(secondSegment)];
    const [fontKey, ...fontRest] = remaining;
    return mappedCategory === undefined || fontKey === undefined
      ? undefined
      : [mappedCategory, fontKey, ...fontRest];
  }

  const mappedCategory = topLevelCategoryMap[String(category)];
  return mappedCategory === undefined || secondSegment === undefined
    ? undefined
    : [mappedCategory, secondSegment, ...remaining];
};

const buildNestedTree = (
  entries: readonly NestedTokenEntry[],
): Readonly<Record<string, unknown>> => {
  const leafEntries = entries.filter(([segments]) => segments.length === 1);
  const branchEntries = entries.filter(([segments]) => segments.length > 1);
  const groupKeys = [...new Set(branchEntries.map(([segments]) => String(segments[0])))];

  return {
    ...Object.fromEntries(leafEntries.map(([segments, value]) => [String(segments[0]), value])),
    ...Object.fromEntries(
      groupKeys.map((groupKey) => [
        groupKey,
        buildNestedTree(
          branchEntries
            .filter(([segments]) => segments[0] === groupKey)
            .map(([segments, value]) => [segments.slice(1), value]),
        ),
      ]),
    ),
  };
};

const buildPrimitiveEntries = (tokens: readonly TransformedToken[]): readonly NestedTokenEntry[] =>
  tokens.flatMap((token) => {
    if (!isPrimitiveToken(token)) return [];

    const chakraPath = toChakraTokenPath(token.path);
    if (chakraPath === undefined) return [];

    const [category, ...rest] = chakraPath;
    return [[[category, "primitive", ...rest], { value: String(token.$value) }]];
  });

const resolveSemanticTokenValue = (
  token: Readonly<TransformedToken>,
  dictionary: Readonly<Dictionary>,
): string => {
  const originalValue: unknown = token.original.$value;
  if (typeof originalValue !== "string" || !SINGLE_TOKEN_REFERENCE_PATTERN.test(originalValue)) {
    return String(token.$value);
  }

  const references = getReferences(originalValue, dictionary.tokens, {
    usesDtcg: true,
    warnImmediately: false,
  });
  const [firstReference] = references;
  if (firstReference === undefined || !isPrimitiveToken(firstReference)) {
    return String(token.$value);
  }

  const referencedChakraPath = toChakraTokenPath(firstReference.path);
  if (referencedChakraPath === undefined) return String(token.$value);

  const [category, ...rest] = referencedChakraPath;
  return `{${category}.primitive.${rest.join(".")}}`;
};

const buildThemeSemanticEntries = (
  dictionary: Readonly<Dictionary>,
): readonly ThemeSemanticEntry[] =>
  dictionary.allTokens.flatMap((token) => {
    const parsedPath = parseThemeTokenPath(token);
    if (parsedPath === undefined) return [];

    const chakraPath = toChakraTokenPath(parsedPath.tokenPath);
    if (chakraPath === undefined) return [];

    return [
      {
        themeName: parsedPath.themeName,
        mode: parsedPath.mode,
        chakraPath: chakraPath,
        key: chakraPath.join("\0"),
        value: resolveSemanticTokenValue(token, dictionary),
      },
    ];
  });

const toSingleThemeSemanticTree = (
  entries: readonly ThemeSemanticEntry[],
): Readonly<Record<string, unknown>> => {
  const lightRecord: Readonly<Record<string, ThemeSemanticEntry>> = Object.fromEntries(
    entries.filter((entry) => entry.mode === "light").map((entry) => [entry.key, entry]),
  );
  const darkRecord: Readonly<Record<string, ThemeSemanticEntry>> = Object.fromEntries(
    entries.filter((entry) => entry.mode === "dark").map((entry) => [entry.key, entry]),
  );

  const mergedEntries: readonly NestedTokenEntry[] = [
    ...objectEntries(lightRecord).map(([key, lightEntry]): NestedTokenEntry => {
      const darkEntry = darkRecord[key];
      const leaf =
        darkEntry === undefined || darkEntry.value === lightEntry.value
          ? { value: lightEntry.value }
          : { value: { _light: lightEntry.value, _dark: darkEntry.value } };

      return [lightEntry.chakraPath, leaf];
    }),
    ...objectEntries(darkRecord)
      .filter(([key]) => lightRecord[key] === undefined)
      .map(([, darkEntry]): NestedTokenEntry => [darkEntry.chakraPath, { value: darkEntry.value }]),
  ];

  return buildNestedTree(mergedEntries);
};

const buildSemanticTokensByTheme = (
  entries: readonly ThemeSemanticEntry[],
): Readonly<Record<string, Readonly<Record<string, unknown>>>> => {
  const themeNames = [...new Set(entries.map((entry) => entry.themeName))];

  return Object.fromEntries(
    themeNames.map((themeName) => [
      themeName,
      toSingleThemeSemanticTree(entries.filter((entry) => entry.themeName === themeName)),
    ]),
  );
};

/**
 * Style Dictionary が解決・変換したトークン辞書を Chakra UI v3 の `tokens` および
 * テーマ別 `semanticTokens` をエクスポートする TypeScript コードへ整形します。
 */
export const chakraTokensFormat: Format = {
  name: CHAKRA_TOKENS_FORMAT_NAME,
  format: ({ dictionary }) => {
    const chakraTokens = buildNestedTree(buildPrimitiveEntries(dictionary.allTokens));
    const chakraSemanticTokensByTheme = buildSemanticTokensByTheme(
      buildThemeSemanticEntries(dictionary),
    );

    return [
      "// This file is auto-generated by @devstone/design-system-compiler. Do not edit manually.",
      'import { type DesignSystemThemeName } from "../types.js";',
      "",
      `export const chakraTokens = ${JSON.stringify(chakraTokens, undefined, 2)} as const;`,
      "",
      `export const chakraSemanticTokensByTheme = ${JSON.stringify(chakraSemanticTokensByTheme, undefined, 2)} as const satisfies Readonly<Record<DesignSystemThemeName, unknown>>;`,
      "",
    ].join("\n");
  },
};
