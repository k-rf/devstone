import { style } from "@vanilla-extract/css";

import { vars } from "../theme/theme.css.js";

/**
 * `DesignSystemProvider` ルートコンテナの基本スタイルです。
 */
export const providerRoot = style({
  backgroundColor: vars.color.bg.canvas,
  color: vars.color.fg.default,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.md,
  lineHeight: vars.font.lineHeight.normal,
});
