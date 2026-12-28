import { type Primitives } from "../../primitives/index.js";
import { type SemanticToken, type TokenGroup } from "../../spec/index.js";

type SemanticColorToken = SemanticToken<Primitives, "color">;

interface ColorEmphasisGroup {
  readonly default: SemanticColorToken;
  readonly emphasized: SemanticColorToken;
  readonly subtle: SemanticColorToken;
  readonly muted: SemanticColorToken;
}

interface StatusTokenMap<Value> {
  readonly info: Value;
  readonly success: Value;
  readonly warning: Value;
  readonly danger: Value;
}

/**
 * モード（Light / Dark）によって切り替わる Semantic カラートークン契約型です。
 */
export type ColorThemeContract = TokenGroup<{
  readonly color: {
    readonly bg: {
      readonly canvas: SemanticColorToken;
      readonly surface: SemanticColorToken;
      readonly subtle: SemanticColorToken;
      readonly muted: SemanticColorToken;
      readonly emphasized: SemanticColorToken;
      readonly inverse: SemanticColorToken;
      readonly accent: ColorEmphasisGroup;
      readonly status: StatusTokenMap<ColorEmphasisGroup>;
    };
    readonly fg: {
      readonly default: SemanticColorToken;
      readonly muted: SemanticColorToken;
      readonly subtle: SemanticColorToken;
      readonly disabled: SemanticColorToken;
      readonly inverse: SemanticColorToken;
      readonly accent: SemanticColorToken;
      readonly status: StatusTokenMap<SemanticColorToken>;
    };
    readonly border: {
      readonly default: SemanticColorToken;
      readonly subtle: SemanticColorToken;
      readonly emphasized: SemanticColorToken;
      readonly focus: SemanticColorToken;
      readonly accent: SemanticColorToken;
      readonly status: StatusTokenMap<SemanticColorToken>;
    };
  };
}>;
