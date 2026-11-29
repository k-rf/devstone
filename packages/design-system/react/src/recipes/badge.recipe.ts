import { defineRecipe } from "@chakra-ui/react";

/**
 * Badge コンポーネントの Chakra UI v3 レシピ定義です。
 */
export const badgeRecipe = defineRecipe({
  className: "ds-badge",
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "xs",
    fontFamily: "body",
    fontWeight: "medium",
    lineHeight: "tight",
    borderRadius: "full",
    whiteSpace: "nowrap",
    borderWidth: "default",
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
        fontSize: "xs",
        px: "sm",
        py: "xs",
      },
      md: {
        fontSize: "sm",
        px: "sm",
        py: "xs",
      },
    },
  },
  compoundVariants: [
    {
      tone: "neutral",
      variant: "subtle",
      css: { bg: "bg.muted", color: "fg.default", borderColor: "transparent" },
    },
    {
      tone: "neutral",
      variant: "solid",
      css: { bg: "bg.inverse", color: "fg.inverse", borderColor: "transparent" },
    },
    {
      tone: "neutral",
      variant: "outline",
      css: { bg: "bg.surface", color: "fg.default", borderColor: "border.default" },
    },
    {
      tone: "accent",
      variant: "subtle",
      css: { bg: "bg.accent.subtle", color: "fg.accent", borderColor: "transparent" },
    },
    {
      tone: "accent",
      variant: "solid",
      css: { bg: "bg.accent.default", color: "fg.inverse", borderColor: "transparent" },
    },
    {
      tone: "accent",
      variant: "outline",
      css: { bg: "bg.surface", color: "fg.accent", borderColor: "border.accent" },
    },
    {
      tone: "info",
      variant: "subtle",
      css: { bg: "bg.status.info.subtle", color: "fg.status.info", borderColor: "transparent" },
    },
    {
      tone: "info",
      variant: "solid",
      css: { bg: "bg.status.info.default", color: "fg.inverse", borderColor: "transparent" },
    },
    {
      tone: "info",
      variant: "outline",
      css: { bg: "bg.surface", color: "fg.status.info", borderColor: "border.status.info" },
    },
    {
      tone: "success",
      variant: "subtle",
      css: {
        bg: "bg.status.success.subtle",
        color: "fg.status.success",
        borderColor: "transparent",
      },
    },
    {
      tone: "success",
      variant: "solid",
      css: { bg: "bg.status.success.default", color: "fg.inverse", borderColor: "transparent" },
    },
    {
      tone: "success",
      variant: "outline",
      css: { bg: "bg.surface", color: "fg.status.success", borderColor: "border.status.success" },
    },
    {
      tone: "warning",
      variant: "subtle",
      css: {
        bg: "bg.status.warning.subtle",
        color: "fg.status.warning",
        borderColor: "transparent",
      },
    },
    {
      tone: "warning",
      variant: "solid",
      css: { bg: "bg.status.warning.default", color: "fg.inverse", borderColor: "transparent" },
    },
    {
      tone: "warning",
      variant: "outline",
      css: { bg: "bg.surface", color: "fg.status.warning", borderColor: "border.status.warning" },
    },
    {
      tone: "danger",
      variant: "subtle",
      css: { bg: "bg.status.danger.subtle", color: "fg.status.danger", borderColor: "transparent" },
    },
    {
      tone: "danger",
      variant: "solid",
      css: { bg: "bg.status.danger.default", color: "fg.inverse", borderColor: "transparent" },
    },
    {
      tone: "danger",
      variant: "outline",
      css: { bg: "bg.surface", color: "fg.status.danger", borderColor: "border.status.danger" },
    },
  ],
  defaultVariants: {
    tone: "neutral",
    variant: "subtle",
    size: "sm",
  },
});
