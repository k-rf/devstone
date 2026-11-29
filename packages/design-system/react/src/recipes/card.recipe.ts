import { defineSlotRecipe } from "@chakra-ui/react";

/**
 * Card コンポーネントの Chakra UI v3 スロットレシピ定義です。
 */
export const cardSlotRecipe = defineSlotRecipe({
  className: "ds-card",
  slots: ["root", "header", "body", "footer"],
  base: {
    root: {
      display: "flex",
      flexDirection: "column",
      borderRadius: "lg",
      overflow: "hidden",
      color: "fg.default",
      fontFamily: "body",
      transitionProperty: "background-color, border-color",
      transitionDuration: "normal",
      transitionTimingFunction: "default",
    },
    header: {
      display: "flex",
      flexDirection: "column",
      gap: "xs",
      borderBottomWidth: "default",
      borderBottomStyle: "solid",
      borderBottomColor: "border.subtle",
    },
    body: {
      display: "flex",
      flexDirection: "column",
      gap: "sm",
      flex: "1",
    },
    footer: {
      display: "flex",
      alignItems: "center",
      gap: "sm",
      borderTopWidth: "default",
      borderTopStyle: "solid",
      borderTopColor: "border.subtle",
    },
  },
  variants: {
    variant: {
      outline: {
        root: {
          bg: "bg.surface",
          borderWidth: "default",
          borderStyle: "solid",
          borderColor: "border.default",
        },
      },
      subtle: {
        root: {
          bg: "bg.subtle",
          borderWidth: "default",
          borderStyle: "solid",
          borderColor: "border.subtle",
        },
      },
    },
    size: {
      sm: {
        header: { px: "md", py: "sm" },
        body: { p: "md" },
        footer: { px: "md", py: "sm" },
      },
      md: {
        header: { px: "lg", py: "md" },
        body: { p: "lg" },
        footer: { px: "lg", py: "md" },
      },
    },
  },
  defaultVariants: {
    variant: "outline",
    size: "md",
  },
});
