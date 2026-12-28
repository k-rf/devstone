import { recipe } from "@vanilla-extract/recipes";

import { vars } from "../../theme/theme.css.js";

/**
 * `Card.Footer` スロットのスタイルレシピです。
 */
export const cardFooterRecipe = recipe({
  base: {
    display: "flex",
    alignItems: "center",
    gap: vars.spacing.sm,
    borderTopWidth: vars.borderWidth.default,
    borderTopStyle: "solid",
    borderTopColor: vars.color.border.subtle,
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
