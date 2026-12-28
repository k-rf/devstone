import { recipe } from "@vanilla-extract/recipes";

import { vars } from "../../theme/theme.css.js";

/**
 * `Card.Header` スロットのスタイルレシピです。
 */
export const cardHeaderRecipe = recipe({
  base: {
    display: "flex",
    flexDirection: "column",
    gap: vars.spacing.xs,
    borderBottomWidth: vars.borderWidth.default,
    borderBottomStyle: "solid",
    borderBottomColor: vars.color.border.subtle,
  },
  variants: {
    size: {
      sm: {
        paddingInline: vars.spacing.md,
        paddingBlock: vars.spacing.sm,
      },
      md: {
        paddingInline: vars.spacing.lg,
        paddingBlock: vars.spacing.md,
      },
    },
  },
  defaultVariants: {
    size: "md",
  },
});
