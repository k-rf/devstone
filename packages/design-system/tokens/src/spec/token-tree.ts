import { type DtcgGroupMetadata } from "./dtcg-group-metadata.js";
import { type DtcgToken } from "./dtcg-token.js";
import { type TokenNameKey } from "./token-name-key.js";

/**
 * 末端トークンへの `$type` と `$value` の明記を強制する DTCG トークンツリー型です。
 * ネストしたグループ構造および各階層の `$description` を許容し、
 * 末端は `@terrazzo/token-types` の各 Token 型に合致する必要があります。
 */
export interface TokenTree extends DtcgGroupMetadata {
  readonly $type?: never;
  readonly $value?: never;
  readonly [key: TokenNameKey]: DtcgToken | TokenTree;
  readonly [key: number]: DtcgToken | TokenTree;
}
