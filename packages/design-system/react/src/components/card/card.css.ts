import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";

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

type CardRootVariants = NonNullable<RecipeVariants<typeof cardRootRecipe>>;
type CardHeaderVariants = NonNullable<RecipeVariants<typeof cardHeaderRecipe>>;

/**
 * Card コンポーネントのバリアントプロパティです。
 */
export type CardRecipeVariants = Readonly<CardRootVariants & CardHeaderVariants>;

/**
 * Card コンポーネントの視覚的バリアントです。
 */
export type CardVariant = NonNullable<CardRootVariants["variant"]>;

/**
 * Card コンポーネントの余白サイズです。
 */
export type CardSize = NonNullable<CardHeaderVariants["size"]>;
