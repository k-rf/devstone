import { ChakraProvider, Theme, chakra } from "@chakra-ui/react";
import { type ThemeMode } from "@devstone/design-system-tokens";
import { type ReactNode } from "react";

import { designSystems, type DesignSystemThemeName } from "../system/index.js";

/**
 * `DesignSystemProvider` コンポーネントのプロパティです。
 */
export type DesignSystemProviderProps = Readonly<{
  readonly theme?: DesignSystemThemeName;
  readonly mode?: ThemeMode;
  readonly children: ReactNode;
}>;

/**
 * デザインシステムのテーマとカラーモード（Light / Dark）を配下のコンポーネントツリーへ適用する Provider です。
 * @param props - Provider コンポーネントのプロパティ
 * @returns テーマおよびカラーモードが適用されたコンテナ要素
 */
export const DesignSystemProvider = (props: DesignSystemProviderProps) => {
  const { theme = "quartz", mode = "light", children } = props;

  return (
    <ChakraProvider value={designSystems[theme]}>
      <Theme appearance={mode} color="inherit" hasBackground={false}>
        <chakra.div
          bg="bg.canvas"
          color="fg.default"
          data-theme-mode={mode}
          data-theme-name={theme}
          fontFamily="body"
          fontSize="md"
          lineHeight="normal"
        >
          {children}
        </chakra.div>
      </Theme>
    </ChakraProvider>
  );
};
