import { type DtcgGroupMetadata } from "./dtcg-group-metadata.js";
import { type SemanticToken } from "./semantic-token.js";
import { type TokenNameKey } from "./token-name-key.js";
import { type TokenTree } from "./token-tree.js";

/**
 * Primitive トークンツリーの実在パスのみを `$type` 別にエイリアス参照できる Semantic トークンツリー型です。
 * 各グループ階層での `$description` 付与を許容します。
 * @template Primitives - 参照元の Primitive トークンツリー型
 */
export interface SemanticTokenTree<Primitives extends TokenTree> extends DtcgGroupMetadata {
  readonly $type?: never;
  readonly $value?: never;
  readonly [key: TokenNameKey]: SemanticToken<Primitives> | SemanticTokenTree<Primitives>;
  readonly [key: number]: SemanticToken<Primitives> | SemanticTokenTree<Primitives>;
}
