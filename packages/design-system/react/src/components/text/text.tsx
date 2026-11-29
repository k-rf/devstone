import { createRecipeContext, type HtmlProp } from "@chakra-ui/react";
import { type ComponentPropsWithoutRef } from "react";

import {
  textRecipe,
  type RecipeScalarVariantProps,
  type RecipeVariantValue,
} from "../../recipes/index.js";

const { withContext } = createRecipeContext({
  recipe: textRecipe,
});

/**
 * Text コンポーネントが出力できる HTML 要素です。
 */
export type TextElement = "p" | "span" | "div" | "code" | "h1" | "h2" | "h3" | "h4";

/**
 * Text コンポーネントの文字サイズです。
 */
export type TextSize = RecipeVariantValue<typeof textRecipe, "size">;

/**
 * Text コンポーネントのフォントウェイトです。
 */
export type TextWeight = RecipeVariantValue<typeof textRecipe, "weight">;

/**
 * Text コンポーネントのカラーロールです。
 */
export type TextTone = RecipeVariantValue<typeof textRecipe, "tone">;

/**
 * Text コンポーネントのフォントファミリーです。
 */
export type TextFamily = RecipeVariantValue<typeof textRecipe, "family">;

type TextRecipeProps = RecipeScalarVariantProps<typeof textRecipe>;

/**
 * `Text` コンポーネントのプロパティです。
 */
export type TextProps = Readonly<
  Omit<ComponentPropsWithoutRef<"p">, HtmlProp | keyof TextRecipeProps> &
    TextRecipeProps & {
      readonly as?: TextElement;
    }
>;

/**
 * タイポグラフィの Semantic トークンを適用するテキストコンポーネントです。
 */
export const Text = withContext<HTMLParagraphElement, TextProps>("p", {
  displayName: "Text",
});
