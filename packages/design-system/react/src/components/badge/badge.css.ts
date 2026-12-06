import { recipe } from "@vanilla-extract/recipes";

import { vars } from "../../theme/theme.css.js";

/**
 * Badge コンポーネントの Vanilla Extract レシピ定義です。
 */
export const badgeRecipe = recipe({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: vars.spacing.xs,
    fontFamily: vars.font.family.body,
    fontWeight: vars.font.weight.medium,
    lineHeight: vars.font.lineHeight.tight,
    borderRadius: vars.radius.full,
    whiteSpace: "nowrap",
    borderWidth: vars.borderWidth.default,
    borderStyle: "solid",
    borderColor: "transparent",
  },
  variants: {
    tone: {
      neutral: {},
      accent: {},
      info: {},
      success: {},
      warning: {},
      danger: {},
    },
    variant: {
      subtle: {},
      solid: {},
      outline: {},
    },
    size: {
      sm: {
        fontSize: vars.font.size.xs,
        paddingInline: vars.spacing.sm,
        paddingBlock: vars.spacing.xs,
      },
      md: {
        fontSize: vars.font.size.sm,
        paddingInline: vars.spacing.sm,
        paddingBlock: vars.spacing.xs,
      },
    },
  },
  compoundVariants: [
    {
      variants: { tone: "neutral", variant: "subtle" },
      style: {
        backgroundColor: vars.color.bg.muted,
        color: vars.color.fg.default,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "neutral", variant: "solid" },
      style: {
        backgroundColor: vars.color.bg.inverse,
        color: vars.color.fg.inverse,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "neutral", variant: "outline" },
      style: {
        backgroundColor: vars.color.bg.surface,
        color: vars.color.fg.default,
        borderColor: vars.color.border.default,
      },
    },
    {
      variants: { tone: "accent", variant: "subtle" },
      style: {
        backgroundColor: vars.color.bg.accent.subtle,
        color: vars.color.fg.accent,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "accent", variant: "solid" },
      style: {
        backgroundColor: vars.color.bg.accent.default,
        color: vars.color.fg.inverse,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "accent", variant: "outline" },
      style: {
        backgroundColor: vars.color.bg.surface,
        color: vars.color.fg.accent,
        borderColor: vars.color.border.accent,
      },
    },
    {
      variants: { tone: "info", variant: "subtle" },
      style: {
        backgroundColor: vars.color.bg.status.info.subtle,
        color: vars.color.fg.status.info,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "info", variant: "solid" },
      style: {
        backgroundColor: vars.color.bg.status.info.default,
        color: vars.color.fg.inverse,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "info", variant: "outline" },
      style: {
        backgroundColor: vars.color.bg.surface,
        color: vars.color.fg.status.info,
        borderColor: vars.color.border.status.info,
      },
    },
    {
      variants: { tone: "success", variant: "subtle" },
      style: {
        backgroundColor: vars.color.bg.status.success.subtle,
        color: vars.color.fg.status.success,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "success", variant: "solid" },
      style: {
        backgroundColor: vars.color.bg.status.success.default,
        color: vars.color.fg.inverse,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "success", variant: "outline" },
      style: {
        backgroundColor: vars.color.bg.surface,
        color: vars.color.fg.status.success,
        borderColor: vars.color.border.status.success,
      },
    },
    {
      variants: { tone: "warning", variant: "subtle" },
      style: {
        backgroundColor: vars.color.bg.status.warning.subtle,
        color: vars.color.fg.status.warning,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "warning", variant: "solid" },
      style: {
        backgroundColor: vars.color.bg.status.warning.default,
        color: vars.color.fg.inverse,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "warning", variant: "outline" },
      style: {
        backgroundColor: vars.color.bg.surface,
        color: vars.color.fg.status.warning,
        borderColor: vars.color.border.status.warning,
      },
    },
    {
      variants: { tone: "danger", variant: "subtle" },
      style: {
        backgroundColor: vars.color.bg.status.danger.subtle,
        color: vars.color.fg.status.danger,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "danger", variant: "solid" },
      style: {
        backgroundColor: vars.color.bg.status.danger.default,
        color: vars.color.fg.inverse,
        borderColor: "transparent",
      },
    },
    {
      variants: { tone: "danger", variant: "outline" },
      style: {
        backgroundColor: vars.color.bg.surface,
        color: vars.color.fg.status.danger,
        borderColor: vars.color.border.status.danger,
      },
    },
  ],
  defaultVariants: {
    tone: "neutral",
    variant: "subtle",
    size: "sm",
  },
});
