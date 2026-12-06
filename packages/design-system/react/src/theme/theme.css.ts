import { createGlobalTheme, createThemeContract, globalStyle } from "@vanilla-extract/css";

import { themeContractShape, themeTokenValues, type ThemeTokenValues } from "./generated/tokens.js";

/**
 * デザインシステムの Semantic トークン契約（CSS 変数参照マップ）です。
 */
export const vars = createThemeContract(themeContractShape);

Object.entries<Readonly<Record<string, ThemeTokenValues>>>(themeTokenValues).forEach(
  ([themeName, modeValues]) => {
    Object.entries(modeValues).forEach(([mode, values]) => {
      createGlobalTheme(
        `[data-theme-name="${themeName}"][data-theme-mode="${mode}"]`,
        vars,
        values,
      );
    });
  },
);

globalStyle('[data-theme-mode="light"]', { colorScheme: "light" });
globalStyle('[data-theme-mode="dark"]', { colorScheme: "dark" });
