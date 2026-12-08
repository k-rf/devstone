import { createContext } from "react";

import { defaultDesignSystemThemeValue } from "./default-design-system-theme-value.js";
import { type DesignSystemThemeValue } from "./types.js";

/**
 * 現在有効なテーマ名とカラーモードを保持する React Context です。
 */
export const DesignSystemThemeContext = createContext<DesignSystemThemeValue>(
  defaultDesignSystemThemeValue,
);
