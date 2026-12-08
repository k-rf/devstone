import { recipe } from "@vanilla-extract/recipes";

import { vars } from "../../theme/theme.css.js";

/**
 * `Card.Body` スロットのスタイルレシピです。
 */
export const cardBodyRecipe = recipe({
  base: {
    display: "flex",
    flexDirection: "column",
    gap: vars.spacing.sm,
    flex: "1",
  },
  variants: {
    size: {
      sm: {
        padding: vars.spacing.md,
      },
      md: {
        padding: vars.spacing.lg,
      },
    },
  },
  defaultVariants: {
    size: "md",
  },
});
