// cspell:words Cti cssShorthand

import { transforms } from "style-dictionary/enums";

/**
 * DTCG 2025.10 トークンを CSS 互換表現へ変換する Style Dictionary 組み込み Transform 一覧です。
 * 広色域 OKLCH を保持するため、カラーは `color/css` ではなく `color/oklch` を採用しています。
 */
export const DESIGN_SYSTEM_TRANSFORMS: readonly string[] = [
  transforms.attributeCti,
  transforms.nameKebab,
  transforms.timeSeconds,
  transforms.htmlIcon,
  transforms.sizeRem,
  transforms.colorOklch,
  transforms.assetUrl,
  transforms.fontFamilyCss,
  transforms.cubicBezierCss,
  transforms.strokeStyleCssShorthand,
  transforms.borderCssShorthand,
  transforms.typographyCssShorthand,
  transforms.transitionCssShorthand,
  transforms.shadowCssShorthand,
];
