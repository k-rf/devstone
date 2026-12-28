import { Button as BaseButton } from "@base-ui/react/button";
import { type RecipeVariants } from "@vanilla-extract/recipes";
import { type ComponentPropsWithRef } from "react";

import { buttonRecipe } from "./button.css.js";

type ButtonRecipeVariants = NonNullable<RecipeVariants<typeof buttonRecipe>>;

/**
 * Button コンポーネントの視覚的バリアントです。
 */
export type ButtonVariant = NonNullable<ButtonRecipeVariants["variant"]>;

/**
 * Button コンポーネントのサイズです。
 */
export type ButtonSize = NonNullable<ButtonRecipeVariants["size"]>;

/**
 * `Button` コンポーネントのプロパティです。
 */
export type ButtonProps = Readonly<
  Omit<ComponentPropsWithRef<typeof BaseButton>, "className"> &
    ButtonRecipeVariants & {
      readonly className?: string;
    }
>;

/**
 * デザインシステムの Semantic トークンでスタイリングされたボタンコンポーネントです。
 * @param props - Button コンポーネントのプロパティ
 * @returns Base UI の Button をラップしたボタン要素
 */
export const Button = (props: ButtonProps) => {
  const { className, size, variant, ...restProps } = props;
  const recipeClassName = buttonRecipe({ size: size, variant: variant });
  const resolvedClassName = [recipeClassName, className].filter(Boolean).join(" ");

  return <BaseButton {...restProps} className={resolvedClassName} />;
};
