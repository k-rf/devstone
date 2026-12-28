import { recipe } from "@vanilla-extract/recipes";

import { vars } from "../../theme/theme.css.js";

const disabledStyle = {
  backgroundColor: vars.color.bg.muted,
  color: vars.color.fg.disabled,
  borderColor: vars.color.border.subtle,
  cursor: "not-allowed",
} as const;

/**
 * Button コンポーネントの Vanilla Extract レシピ定義です。
 */
export const buttonRecipe = recipe({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: vars.spacing.sm,
    fontFamily: vars.font.family.body,
    fontWeight: vars.font.weight.medium,
    lineHeight: vars.font.lineHeight.tight,
    borderRadius: vars.radius.md,
    borderWidth: vars.borderWidth.none,
    borderStyle: "solid",
    borderColor: "transparent",
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
    transitionProperty: "background-color, color, border-color",
    transitionDuration: vars.duration.fast,
    transitionTimingFunction: vars.easing.default,
    selectors: {
      "&:focus-visible": {
        outlineWidth: "2px",
        outlineStyle: "solid",
        outlineColor: vars.color.border.focus,
        outlineOffset: "2px",
      },
      "&:disabled": disabledStyle,
      "&[data-disabled]": disabledStyle,
    },
  },
  variants: {
    variant: {
      solid: {
        backgroundColor: vars.color.bg.accent.default,
        color: vars.color.fg.inverse,
        selectors: {
          "&:hover:not(:disabled):not([data-disabled])": {
            backgroundColor: vars.color.bg.accent.emphasized,
          },
        },
      },
      subtle: {
        backgroundColor: vars.color.bg.accent.subtle,
        color: vars.color.fg.accent,
        selectors: {
          "&:hover:not(:disabled):not([data-disabled])": {
            backgroundColor: vars.color.bg.accent.muted,
          },
        },
      },
      outline: {
        backgroundColor: vars.color.bg.surface,
        color: vars.color.fg.default,
        borderWidth: vars.borderWidth.default,
        borderColor: vars.color.border.default,
        selectors: {
          "&:hover:not(:disabled):not([data-disabled])": {
            backgroundColor: vars.color.bg.subtle,
            borderColor: vars.color.border.emphasized,
          },
        },
      },
      ghost: {
        backgroundColor: "transparent",
        color: vars.color.fg.default,
        selectors: {
          "&:hover:not(:disabled):not([data-disabled])": {
            backgroundColor: vars.color.bg.subtle,
          },
        },
      },
      danger: {
        backgroundColor: vars.color.bg.status.danger.default,
        color: vars.color.fg.inverse,
        selectors: {
          "&:hover:not(:disabled):not([data-disabled])": {
            backgroundColor: vars.color.bg.status.danger.emphasized,
          },
        },
      },
    },
    size: {
      sm: {
        fontSize: vars.font.size.sm,
        paddingInline: vars.spacing.sm,
        paddingBlock: vars.spacing.xs,
      },
      md: {
        fontSize: vars.font.size.sm,
        paddingInline: vars.spacing.md,
        paddingBlock: vars.spacing.sm,
      },
      lg: {
        fontSize: vars.font.size.md,
        paddingInline: vars.spacing.lg,
        paddingBlock: vars.spacing.sm,
      },
    },
  },
  defaultVariants: {
    variant: "solid",
    size: "md",
  },
});
