import { type Primitives } from "../../primitives/index.js";
import { type SemanticToken, type TokenGroup } from "../../spec/index.js";

type SemanticFontFamilyToken = SemanticToken<Primitives, "fontFamily">;
type SemanticDimensionToken = SemanticToken<Primitives, "dimension">;
type SemanticFontWeightToken = SemanticToken<Primitives, "fontWeight">;
type SemanticNumberToken = SemanticToken<Primitives, "number">;
type SemanticDurationToken = SemanticToken<Primitives, "duration">;
type SemanticCubicBezierToken = SemanticToken<Primitives, "cubicBezier">;

/**
 * モード（Light / Dark）に依存しない、テーマ共通の Semantic トークン契約型です。
 */
export type BaseThemeContract = TokenGroup<{
  readonly font: {
    readonly family: {
      readonly heading: SemanticFontFamilyToken;
      readonly body: SemanticFontFamilyToken;
      readonly mono: SemanticFontFamilyToken;
    };
    readonly size: {
      readonly xs: SemanticDimensionToken;
      readonly sm: SemanticDimensionToken;
      readonly md: SemanticDimensionToken;
      readonly lg: SemanticDimensionToken;
      readonly xl: SemanticDimensionToken;
      readonly "2xl": SemanticDimensionToken;
      readonly "3xl": SemanticDimensionToken;
      readonly "4xl": SemanticDimensionToken;
    };
    readonly weight: {
      readonly regular: SemanticFontWeightToken;
      readonly medium: SemanticFontWeightToken;
      readonly semibold: SemanticFontWeightToken;
      readonly bold: SemanticFontWeightToken;
    };
    readonly lineHeight: {
      readonly tight: SemanticNumberToken;
      readonly normal: SemanticNumberToken;
      readonly relaxed: SemanticNumberToken;
    };
  };
  readonly radius: {
    readonly none: SemanticDimensionToken;
    readonly xs: SemanticDimensionToken;
    readonly sm: SemanticDimensionToken;
    readonly md: SemanticDimensionToken;
    readonly lg: SemanticDimensionToken;
    readonly xl: SemanticDimensionToken;
    readonly full: SemanticDimensionToken;
  };
  readonly spacing: {
    readonly xs: SemanticDimensionToken;
    readonly sm: SemanticDimensionToken;
    readonly md: SemanticDimensionToken;
    readonly lg: SemanticDimensionToken;
    readonly xl: SemanticDimensionToken;
    readonly "2xl": SemanticDimensionToken;
    readonly "3xl": SemanticDimensionToken;
  };
  readonly borderWidth: {
    readonly none: SemanticDimensionToken;
    readonly default: SemanticDimensionToken;
    readonly thick: SemanticDimensionToken;
  };
  readonly duration: {
    readonly fast: SemanticDurationToken;
    readonly normal: SemanticDurationToken;
    readonly slow: SemanticDurationToken;
  };
  readonly easing: {
    readonly default: SemanticCubicBezierToken;
    readonly in: SemanticCubicBezierToken;
    readonly out: SemanticCubicBezierToken;
  };
}>;
