import { type ThemeMode } from "@devstone/design-system-tokens";
import { createContext } from "react";

import { type DesignSystemThemeName } from "../theme/index.js";

/**
 * `DesignSystemProvider` が配下のツリーへ提供するテーマおよびカラーモードの値です。
 */
export type DesignSystemThemeValue = Readonly<{
  readonly theme: DesignSystemThemeName;
  readonly mode: ThemeMode;
}>;

/**
 * `DesignSystemProvider` のデフォルトテーマおよびカラーモードです。
 */
export const defaultDesignSystemThemeValue: DesignSystemThemeValue = {
  theme: "quartz",
  mode: "light",
};

/**
 * 現在有効なテーマ名とカラーモードを保持する React Context です。
 */
export const DesignSystemThemeContext = createContext<DesignSystemThemeValue>(
  defaultDesignSystemThemeValue,
);
