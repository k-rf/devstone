import { recipe } from "@vanilla-extract/recipes";

import { vars } from "../../theme/theme.css.js";

/**
 * `Card.Root` スロットのスタイルレシピです。
 */
export const cardRootRecipe = recipe({
  base: {
    display: "flex",
    flexDirection: "column",
    borderRadius: vars.radius.lg,
    overflow: "hidden",
    color: vars.color.fg.default,
    fontFamily: vars.font.family.body,
    transitionProperty: "background-color, border-color",
    transitionDuration: vars.duration.normal,
    transitionTimingFunction: vars.easing.default,
  },
  variants: {
    variant: {
      outline: {
        backgroundColor: vars.color.bg.surface,
        borderWidth: vars.borderWidth.default,
        borderStyle: "solid",
        borderColor: vars.color.border.default,
      },
      subtle: {
        backgroundColor: vars.color.bg.subtle,
        borderWidth: vars.borderWidth.default,
        borderStyle: "solid",
        borderColor: vars.color.border.subtle,
      },
    },
  },
  defaultVariants: {
    variant: "outline",
  },
});
