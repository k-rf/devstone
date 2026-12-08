import { type GroupCore } from "@terrazzo/token-types";

/**
 * W3C DTCG 仕様のグループ階層に付与できるメタデータ型です。
 * 交差型で暗黙のインデックスシグネチャを維持するため、型エイリアスとして定義します。
 */
export type DtcgGroupMetadata = Readonly<Pick<GroupCore, "$description">>;
