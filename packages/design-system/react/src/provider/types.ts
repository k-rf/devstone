import { type ThemeMode } from "@devstone/design-system-tokens";

import { type DesignSystemThemeName } from "../theme/index.js";

/**
 * `DesignSystemProvider` が配下のツリーへ提供するテーマおよびカラーモードの値です。
 */
export type DesignSystemThemeValue = Readonly<{
  readonly theme: DesignSystemThemeName;
  readonly mode: ThemeMode;
}>;
