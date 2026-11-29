import { defineRecipe } from "@chakra-ui/react";

/**
 * Button コンポーネントの Chakra UI v3 レシピ定義です。
 */
export const buttonRecipe = defineRecipe({
  className: "ds-button",
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "sm",
    fontFamily: "body",
    fontWeight: "medium",
    lineHeight: "tight",
    borderRadius: "md",
    borderWidth: "none",
    borderStyle: "solid",
    borderColor: "transparent",
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
    transitionProperty: "background-color, color, border-color",
    transitionDuration: "fast",
    transitionTimingFunction: "default",
    _focusVisible: {
      outlineWidth: "2px",
      outlineStyle: "solid",
      outlineColor: "border.focus",
      outlineOffset: "2px",
    },
    _disabled: {
      bg: "bg.muted",
      color: "fg.disabled",
      borderColor: "border.subtle",
      cursor: "not-allowed",
    },
  },
  variants: {
    variant: {
      solid: {
        bg: "bg.accent.default",
        color: "fg.inverse",
        _hover: {
          bg: "bg.accent.emphasized",
        },
      },
      subtle: {
        bg: "bg.accent.subtle",
        color: "fg.accent",
        _hover: {
          bg: "bg.accent.muted",
        },
      },
      outline: {
        bg: "bg.surface",
        color: "fg.default",
        borderWidth: "default",
        borderColor: "border.default",
        _hover: {
          bg: "bg.subtle",
          borderColor: "border.emphasized",
        },
      },
      ghost: {
        bg: "transparent",
        color: "fg.default",
        _hover: {
          bg: "bg.subtle",
        },
      },
      danger: {
        bg: "bg.status.danger.default",
        color: "fg.inverse",
        _hover: {
          bg: "bg.status.danger.emphasized",
        },
      },
    },
    size: {
      sm: {
        fontSize: "sm",
        px: "sm",
        py: "xs",
      },
      md: {
        fontSize: "sm",
        px: "md",
        py: "sm",
      },
      lg: {
        fontSize: "md",
        px: "lg",
        py: "sm",
      },
    },
  },
  defaultVariants: {
    variant: "solid",
    size: "md",
  },
});
