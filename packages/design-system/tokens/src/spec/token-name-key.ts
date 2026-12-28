import { type Alphanumeric } from "type-fest";

/**
 * W3C DTCG 仕様に従い、`$` で始まらないトークン名・グループ名の文字列キー型です。
 */
export type TokenNameKey = `${Alphanumeric | "_" | "-"}${string}`;
