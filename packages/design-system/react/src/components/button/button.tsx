import { createRecipeContext, type HtmlProp } from "@chakra-ui/react";
import { type ComponentPropsWithoutRef } from "react";

import {
  buttonRecipe,
  type RecipeScalarVariantProps,
  type RecipeVariantValue,
} from "../../recipes/index.js";

const { withContext } = createRecipeContext({
  recipe: buttonRecipe,
});

/**
 * Button コンポーネントの視覚的バリアントです。
 */
export type ButtonVariant = RecipeVariantValue<typeof buttonRecipe, "variant">;

/**
 * Button コンポーネントのサイズです。
 */
export type ButtonSize = RecipeVariantValue<typeof buttonRecipe, "size">;

type ButtonRecipeProps = RecipeScalarVariantProps<typeof buttonRecipe>;

/**
 * `Button` コンポーネントのプロパティです。
 */
export type ButtonProps = Readonly<
  Omit<ComponentPropsWithoutRef<"button">, HtmlProp | keyof ButtonRecipeProps> & ButtonRecipeProps
>;

/**
 * デザインシステムの Semantic トークンでスタイリングされたボタンコンポーネントです。
 */
export const Button = withContext<HTMLButtonElement, ButtonProps>("button", {
  defaultProps: {
    type: "button",
  },
  displayName: "Button",
});
