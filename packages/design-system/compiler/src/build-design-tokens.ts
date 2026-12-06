import { createStyleDictionary } from "./create-style-dictionary.js";
import { type CompileDesignTokensOptions } from "./types.js";

/**
 * DTCG トークン群を指定プラットフォーム定義に従ってコンパイルし、ファイルへ書き出します。
 * @param options - トークンソース・プラットフォーム・カスタム Format / Transform 設定
 */
export const buildDesignTokens = async (options: CompileDesignTokensOptions): Promise<void> => {
  const styleDictionary = await createStyleDictionary(options);
  await styleDictionary.buildAllPlatforms();
};
