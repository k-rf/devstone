import { objectKeys } from "@devstone/libs-util";

import { createStyleDictionary } from "./create-style-dictionary.js";
import { type CompileDesignTokensOptions, type FormattedDesignTokens } from "./types.js";

/**
 * DTCG トークン群を指定プラットフォーム定義に従ってインメモリでフォーマットします。
 * ファイル出力は行わず、各プラットフォーム・ファイルごとの出力結果配列を返します。
 * @param options - トークンソース・プラットフォーム・カスタム Format / Transform 設定
 * @returns プラットフォーム名をキーとしたフォーマット結果マップ
 */
export const formatDesignTokens = async (
  options: CompileDesignTokensOptions,
): Promise<FormattedDesignTokens> => {
  const styleDictionary = await createStyleDictionary(options);
  const platformEntries = await Promise.all(
    objectKeys(options.platforms).map(async (platformName) => {
      const files = await styleDictionary.formatPlatform(platformName);
      return [platformName, files] as const;
    }),
  );

  return Object.fromEntries(platformEntries);
};
