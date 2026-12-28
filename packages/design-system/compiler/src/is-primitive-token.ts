import { type TransformedToken } from "style-dictionary/types";

import { THEMES_ROOT_KEY } from "./themes-root-key.js";

/**
 * 変換済みトークンが Primitive トークン（`themes` 名前空間外）に属するかどうかを判定します。
 * @param token - 判定対象の Style Dictionary 変換済みトークン
 * @returns Primitive トークンであれば `true`
 */
export const isPrimitiveToken = (token: Readonly<TransformedToken>): boolean =>
  token.path[0] !== THEMES_ROOT_KEY;
