import { useMemo, type ReactNode } from "react";

import { defaultDesignSystemThemeValue } from "./default-design-system-theme-value.js";
import { DesignSystemThemeContext } from "./design-system-theme-context.js";
import { providerRoot } from "./provider.css.js";
import { type DesignSystemThemeValue } from "./types.js";

/**
 * `DesignSystemProvider` コンポーネントのプロパティです。
 */
export type DesignSystemProviderProps = Readonly<
  Partial<DesignSystemThemeValue> & {
    readonly children: ReactNode;
  }
>;

/**
 * デザインシステムのテーマとカラーモード（Light / Dark）を配下のコンポーネントツリーへ適用する Provider です。
 * @param props - Provider コンポーネントのプロパティ
 * @returns テーマおよびカラーモードが適用されたコンテナ要素
 */
export const DesignSystemProvider = (props: DesignSystemProviderProps) => {
  const {
    theme = defaultDesignSystemThemeValue.theme,
    mode = defaultDesignSystemThemeValue.mode,
    children,
  } = props;
  const contextValue = useMemo<DesignSystemThemeValue>(
    () => ({ theme: theme, mode: mode }),
    [theme, mode],
  );

  return (
    <DesignSystemThemeContext value={contextValue}>
      <div className={providerRoot} data-theme-mode={mode} data-theme-name={theme}>
        {children}
      </div>
    </DesignSystemThemeContext>
  );
};
