import { type RecipeVariants } from "@vanilla-extract/recipes";

import { type cardHeaderRecipe } from "./card-header.css.js";
import { type cardRootRecipe } from "./card-root.css.js";

type CardRootVariants = NonNullable<RecipeVariants<typeof cardRootRecipe>>;
type CardHeaderVariants = NonNullable<RecipeVariants<typeof cardHeaderRecipe>>;

/**
 * Card コンポーネントのバリアントプロパティです。
 */
export type CardRecipeVariants = Readonly<CardRootVariants & CardHeaderVariants>;

/**
 * Card コンポーネントの視覚的バリアントです。
 */
export type CardVariant = NonNullable<CardRootVariants["variant"]>;

/**
 * Card コンポーネントの余白サイズです。
 */
export type CardSize = NonNullable<CardHeaderVariants["size"]>;
