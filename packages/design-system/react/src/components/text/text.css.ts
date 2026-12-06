import { recipe } from "@vanilla-extract/recipes";

import { vars } from "../../theme/theme.css.js";

/**
 * Text コンポーネントの Vanilla Extract レシピ定義です。
 */
export const textRecipe = recipe({
  base: {
    margin: "0",
  },
  variants: {
    size: {
      xs: { fontSize: vars.font.size.xs, lineHeight: vars.font.lineHeight.normal },
      sm: { fontSize: vars.font.size.sm, lineHeight: vars.font.lineHeight.normal },
      md: { fontSize: vars.font.size.md, lineHeight: vars.font.lineHeight.normal },
      lg: { fontSize: vars.font.size.lg, lineHeight: vars.font.lineHeight.normal },
      xl: { fontSize: vars.font.size.xl, lineHeight: vars.font.lineHeight.tight },
      "2xl": { fontSize: vars.font.size["2xl"], lineHeight: vars.font.lineHeight.tight },
      "3xl": { fontSize: vars.font.size["3xl"], lineHeight: vars.font.lineHeight.tight },
      "4xl": { fontSize: vars.font.size["4xl"], lineHeight: vars.font.lineHeight.tight },
    },
    weight: {
      regular: { fontWeight: vars.font.weight.regular },
      medium: { fontWeight: vars.font.weight.medium },
      semibold: { fontWeight: vars.font.weight.semibold },
      bold: { fontWeight: vars.font.weight.bold },
    },
    tone: {
      default: { color: vars.color.fg.default },
      muted: { color: vars.color.fg.muted },
      subtle: { color: vars.color.fg.subtle },
      accent: { color: vars.color.fg.accent },
      info: { color: vars.color.fg.status.info },
      success: { color: vars.color.fg.status.success },
      warning: { color: vars.color.fg.status.warning },
      danger: { color: vars.color.fg.status.danger },
      inverse: { color: vars.color.fg.inverse },
    },
    family: {
      body: { fontFamily: vars.font.family.body },
      heading: { fontFamily: vars.font.family.heading },
      mono: { fontFamily: vars.font.family.mono },
    },
  },
  defaultVariants: {
    size: "md",
    weight: "regular",
    tone: "default",
    family: "body",
  },
});
