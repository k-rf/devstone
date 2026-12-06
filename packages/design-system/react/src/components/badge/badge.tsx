import { type RecipeVariants } from "@vanilla-extract/recipes";
import { type ComponentPropsWithRef } from "react";

import { badgeRecipe } from "./badge.css.js";

type BadgeRecipeVariants = NonNullable<RecipeVariants<typeof badgeRecipe>>;

/**
 * Badge コンポーネントのセマンティックトーンです。
 */
export type BadgeTone = NonNullable<BadgeRecipeVariants["tone"]>;

/**
 * Badge コンポーネントの視覚的バリアントです。
 */
export type BadgeVariant = NonNullable<BadgeRecipeVariants["variant"]>;

/**
 * Badge コンポーネントのサイズです。
 */
export type BadgeSize = NonNullable<BadgeRecipeVariants["size"]>;

/**
 * `Badge` コンポーネントのプロパティです。
 */
export type BadgeProps = Readonly<ComponentPropsWithRef<"span"> & BadgeRecipeVariants>;

/**
 * 状態やラベルを簡潔に示すバッジコンポーネントです。
 * @param props - Badge コンポーネントのプロパティ
 * @returns Semantic トークンでスタイリングされた span 要素
 */
export const Badge = (props: BadgeProps) => {
  const { className, size, tone, variant, ...restProps } = props;
  const recipeClassName = badgeRecipe({ size: size, tone: tone, variant: variant });
  const resolvedClassName = [recipeClassName, className].filter(Boolean).join(" ");

  return <span {...restProps} className={resolvedClassName} />;
};
