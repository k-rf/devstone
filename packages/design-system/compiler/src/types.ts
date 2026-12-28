import { type ThemeMode, type TokenTree } from "@devstone/design-system-tokens";
import {
  type Format,
  type LogConfig,
  type PlatformConfig,
  type Transform,
} from "style-dictionary/types";

import { type THEMES_ROOT_KEY } from "./themes-root-key.js";

/**
 * Light / Dark の 2 モードを持つテーマ別 DTCG トークン集合型です。
 */
export type ThemeTokenCollection = Readonly<Record<ThemeMode, TokenTree>>;

/**
 * コンパイル対象となる Primitive トークン群とテーマ群の入力ソース型です。
 */
export type DesignTokenSources<
  PrimitivesTree extends TokenTree = TokenTree,
  ThemesMap extends Readonly<Record<string, ThemeTokenCollection>> = Readonly<
    Record<string, ThemeTokenCollection>
  >,
> = Readonly<{
  readonly primitives: PrimitivesTree;
  readonly themes: ThemesMap;
}>;

/**
 * Primitive とテーマ別 Semantic トークンを衝突なく統合した DTCG 辞書型です。
 */
export type CompiledTokenDictionary<
  PrimitivesTree extends TokenTree = TokenTree,
  ThemesMap extends Readonly<Record<string, ThemeTokenCollection>> = Readonly<
    Record<string, ThemeTokenCollection>
  >,
> = PrimitivesTree &
  Readonly<{
    readonly [THEMES_ROOT_KEY]: ThemesMap;
  }>;

/**
 * `themes.<themeName>.<mode>.<...tokenPath>` から抽出したテーマトークンパス情報です。
 */
export type ThemeTokenPath = Readonly<{
  readonly themeName: string;
  readonly mode: ThemeMode;
  readonly tokenPath: readonly string[];
}>;

/**
 * プラットフォーム単位のインメモリフォーマット結果ファイル情報です。
 */
export type FormattedPlatformFile = Readonly<{
  readonly output: unknown;
  readonly destination: string | undefined;
}>;

/**
 * すべてのプラットフォームのインメモリフォーマット結果マップです。
 */
export type FormattedDesignTokens = Readonly<Record<string, readonly FormattedPlatformFile[]>>;

/**
 * デザイントークンのコンパイルおよびフォーマット実行オプションです。
 */
export type CompileDesignTokensOptions = Readonly<{
  readonly primitives: TokenTree;
  readonly themes: Readonly<Record<string, ThemeTokenCollection>>;
  readonly platforms: Readonly<Record<string, PlatformConfig>>;
  readonly formats?: readonly Format[];
  readonly transforms?: readonly Transform[];
  readonly log?: Readonly<LogConfig>;
}>;
