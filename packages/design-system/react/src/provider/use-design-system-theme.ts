import { useContext } from "react";

import {
  DesignSystemThemeContext,
  type DesignSystemThemeValue,
} from "./design-system-theme-context.js";

/**
 * 現在の `DesignSystemProvider` から提供されているテーマ名とカラーモードを取得します。
 * @returns 現在有効なテーマ名とカラーモード
 */
export const useDesignSystemTheme = (): DesignSystemThemeValue =>
  useContext(DesignSystemThemeContext);
