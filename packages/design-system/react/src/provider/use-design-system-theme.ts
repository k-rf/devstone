import { useContext } from "react";

import { DesignSystemThemeContext } from "./design-system-theme-context.js";
import { type DesignSystemThemeValue } from "./types.js";

/**
 * 現在の `DesignSystemProvider` から提供されているテーマ名とカラーモードを取得します。
 * @returns 現在有効なテーマ名とカラーモード
 */
export const useDesignSystemTheme = (): DesignSystemThemeValue =>
  useContext(DesignSystemThemeContext);
