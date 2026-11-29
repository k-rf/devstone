import {
  createSystem,
  defaultBaseConfig,
  defineConfig,
  type SystemContext,
} from "@chakra-ui/react";

import { badgeRecipe, buttonRecipe, cardSlotRecipe, textRecipe } from "../recipes/index.js";

import { chakraSemanticTokensByTheme, chakraTokens } from "./generated/chakra-tokens.js";
import { type DesignSystemThemeName } from "./types.js";

/**
 * 指定されたテーマ名に対応するコンパイル済みトークンとレシピから Chakra UI v3 の `SystemContext` を生成します。
 * `defaultBaseConfig` をベースにし、自前のトークンとコンポーネントレシピのみを登録します。
 * @param themeName - 生成対象のテーマ名
 * @returns 生成された Chakra `SystemContext`
 */
export const createDesignSystem = (themeName: DesignSystemThemeName): SystemContext => {
  const config = defineConfig({
    theme: {
      tokens: chakraTokens,
      semanticTokens: chakraSemanticTokensByTheme[themeName],
      recipes: {
        button: buttonRecipe,
        text: textRecipe,
        badge: badgeRecipe,
      },
      slotRecipes: {
        card: cardSlotRecipe,
      },
    },
  });

  return createSystem(defaultBaseConfig, config);
};
