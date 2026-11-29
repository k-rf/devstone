import { createRecipeContext, type HtmlProp } from "@chakra-ui/react";
import { type ComponentPropsWithoutRef } from "react";

import {
  badgeRecipe,
  type RecipeScalarVariantProps,
  type RecipeVariantValue,
} from "../../recipes/index.js";

const { withContext } = createRecipeContext({
  recipe: badgeRecipe,
});

/**
 * Badge コンポーネントのセマンティックトーンです。
 */
export type BadgeTone = RecipeVariantValue<typeof badgeRecipe, "tone">;

/**
 * Badge コンポーネントの視覚的バリアントです。
 */
export type BadgeVariant = RecipeVariantValue<typeof badgeRecipe, "variant">;

/**
 * Badge コンポーネントのサイズです。
 */
export type BadgeSize = RecipeVariantValue<typeof badgeRecipe, "size">;

type BadgeRecipeProps = RecipeScalarVariantProps<typeof badgeRecipe>;

/**
 * `Badge` コンポーネントのプロパティです。
 */
export type BadgeProps = Readonly<
  Omit<ComponentPropsWithoutRef<"span">, HtmlProp | keyof BadgeRecipeProps> & BadgeRecipeProps
>;

/**
 * 状態やラベルを簡潔に示すバッジコンポーネントです。
 */
export const Badge = withContext<HTMLSpanElement, BadgeProps>("span", {
  displayName: "Badge",
});
