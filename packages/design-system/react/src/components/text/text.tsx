import { type RecipeVariants } from "@vanilla-extract/recipes";
import { createElement, type HTMLAttributes, type RefAttributes } from "react";

import { textRecipe } from "./text.css.js";

type TextRecipeVariants = NonNullable<RecipeVariants<typeof textRecipe>>;

/**
 * Text コンポーネントが出力できる HTML 要素です。
 */
export type TextElement = "p" | "span" | "div" | "code" | "h1" | "h2" | "h3" | "h4";

/**
 * Text コンポーネントの文字サイズです。
 */
export type TextSize = NonNullable<TextRecipeVariants["size"]>;

/**
 * Text コンポーネントのフォントウェイトです。
 */
export type TextWeight = NonNullable<TextRecipeVariants["weight"]>;

/**
 * Text コンポーネントのカラーロールです。
 */
export type TextTone = NonNullable<TextRecipeVariants["tone"]>;

/**
 * Text コンポーネントのフォントファミリーです。
 */
export type TextFamily = NonNullable<TextRecipeVariants["family"]>;

/**
 * `Text` コンポーネントのプロパティです。
 */
export type TextProps = Readonly<
  HTMLAttributes<HTMLElement> &
    RefAttributes<HTMLElement> &
    TextRecipeVariants & {
      readonly as?: TextElement;
    }
>;

/**
 * タイポグラフィの Semantic トークンを適用するテキストコンポーネントです。
 * @param props - Text コンポーネントのプロパティ
 * @returns 指定された HTML 要素でレンダリングされたテキスト要素
 */
export const Text = (props: TextProps) => {
  const { as = "p", className, family, size, tone, weight, ...restProps } = props;
  const recipeClassName = textRecipe({
    family: family,
    size: size,
    tone: tone,
    weight: weight,
  });
  const resolvedClassName = [recipeClassName, className].filter(Boolean).join(" ");

  return createElement(as, { ...restProps, className: resolvedClassName });
};
