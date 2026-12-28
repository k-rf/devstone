import { type TokenTree } from "@devstone/design-system-tokens";

import { THEMES_ROOT_KEY } from "./themes-root-key.js";
import {
  type CompiledTokenDictionary,
  type DesignTokenSources,
  type ThemeTokenCollection,
} from "./types.js";

/**
 * Primitive トークンをルートに、テーマ別 Semantic トークンを `themes` 名前空間配下に配置した
 * 統合 DTCG トークン辞書を構築します。
 * `radius.full` や `easing.in` などの同名パス衝突を防ぎつつ、`{color.indigo.600}` 等の参照解決を可能にします。
 * @param sources - Primitive トークン群およびテーマ別トークン群
 * @returns Style Dictionary へ渡す統合 DTCG トークン辞書
 */
export const createTokenDictionary = <
  PrimitivesTree extends TokenTree,
  ThemesMap extends Readonly<Record<string, ThemeTokenCollection>>,
>(
  sources: DesignTokenSources<PrimitivesTree, ThemesMap>,
): CompiledTokenDictionary<PrimitivesTree, ThemesMap> => ({
  ...sources.primitives,
  [THEMES_ROOT_KEY]: sources.themes,
});
