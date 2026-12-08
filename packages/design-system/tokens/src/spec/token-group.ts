import { type DtcgGroupMetadata } from "./dtcg-group-metadata.js";
import { type TokenType } from "./token-type.js";

/**
 * 固定スキーマのトークン契約型に対し、末端トークンを除くすべてのグループ階層へ
 * DTCG グループメタデータ（`$description` 等）を再帰的に付与する型です。
 * すでに `$` で始まるメタデータキーが含まれる型へ再適用しても冪等に保たれます。
 * @template Shape - グループ構造を定義する契約型
 */
export type TokenGroup<Shape extends object> = DtcgGroupMetadata & {
  readonly [K in keyof Shape as K extends `$${string}` ? never : K]: Shape[K] extends {
    readonly $type: TokenType;
    readonly $value: unknown;
  }
    ? Shape[K]
    : Shape[K] extends object
      ? TokenGroup<Shape[K]>
      : Shape[K];
};
