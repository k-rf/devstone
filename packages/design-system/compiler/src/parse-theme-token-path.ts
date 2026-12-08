import { type ThemeMode } from "@devstone/design-system-tokens";
import { type TransformedToken } from "style-dictionary/types";

import { THEMES_ROOT_KEY } from "./themes-root-key.js";
import { type ThemeTokenPath } from "./types.js";

const isThemeMode = (value: string | undefined): value is ThemeMode =>
  value === "light" || value === "dark";

/**
 * `themes.<themeName>.<mode>.<...tokenPath>` 形式のトークンパスを分解して返します。
 * テーマ配下のトークンでない場合は `undefined` を返します。
 * @param token - 解析対象の Style Dictionary 変換済みトークン
 * @returns 分解されたテーマトークンパス情報、対象外の場合は `undefined`
 */
export const parseThemeTokenPath = (
  token: Readonly<TransformedToken>,
): ThemeTokenPath | undefined => {
  const [rootKey, themeName, mode, ...tokenPath] = token.path;

  if (
    rootKey !== THEMES_ROOT_KEY ||
    themeName === undefined ||
    themeName === "" ||
    !isThemeMode(mode) ||
    tokenPath.length === 0
  ) {
    return undefined;
  }

  return {
    themeName: themeName,
    mode: mode,
    tokenPath: tokenPath,
  };
};
