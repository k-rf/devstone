import { defineRecipe } from "@chakra-ui/react";

/**
 * Text コンポーネントの Chakra UI v3 レシピ定義です。
 */
export const textRecipe = defineRecipe({
  className: "ds-text",
  base: {
    margin: "0",
  },
  variants: {
    size: {
      xs: { fontSize: "xs", lineHeight: "normal" },
      sm: { fontSize: "sm", lineHeight: "normal" },
      md: { fontSize: "md", lineHeight: "normal" },
      lg: { fontSize: "lg", lineHeight: "normal" },
      xl: { fontSize: "xl", lineHeight: "tight" },
      "2xl": { fontSize: "2xl", lineHeight: "tight" },
      "3xl": { fontSize: "3xl", lineHeight: "tight" },
      "4xl": { fontSize: "4xl", lineHeight: "tight" },
    },
    weight: {
      regular: { fontWeight: "regular" },
      medium: { fontWeight: "medium" },
      semibold: { fontWeight: "semibold" },
      bold: { fontWeight: "bold" },
    },
    tone: {
      default: { color: "fg.default" },
      muted: { color: "fg.muted" },
      subtle: { color: "fg.subtle" },
      accent: { color: "fg.accent" },
      info: { color: "fg.status.info" },
      success: { color: "fg.status.success" },
      warning: { color: "fg.status.warning" },
      danger: { color: "fg.status.danger" },
      inverse: { color: "fg.inverse" },
    },
    family: {
      body: { fontFamily: "body" },
      heading: { fontFamily: "heading" },
      mono: { fontFamily: "mono" },
    },
  },
  defaultVariants: {
    size: "md",
    weight: "regular",
    tone: "default",
    family: "body",
  },
});
