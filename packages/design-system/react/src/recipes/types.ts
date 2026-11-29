import { type RecipeDefinition, type SlotRecipeDefinition } from "@chakra-ui/react";

type RecipeVariantsOf<Recipe> =
  Recipe extends RecipeDefinition<infer Variants>
    ? Variants
    : Recipe extends SlotRecipeDefinition<string, infer Variants>
      ? Variants
      : never;

/**
 * レシピ定義の `variants` から、各バリアントのスカラ値プロパティ型を導出します。
 */
export type RecipeScalarVariantProps<Recipe> = {
  readonly [Key in keyof RecipeVariantsOf<Recipe>]?: Extract<
    keyof RecipeVariantsOf<Recipe>[Key],
    string
  >;
};

/**
 * レシピ定義の特定のバリアントキーに対応する値ユニオン型を導出します。
 */
export type RecipeVariantValue<Recipe, Key extends keyof RecipeVariantsOf<Recipe>> = Extract<
  keyof RecipeVariantsOf<Recipe>[Key],
  string
>;

/**
 * スロットレシピ定義からスロット名のユニオン型を導出します。
 */
export type SlotRecipeSlot<Recipe> = Recipe extends SlotRecipeDefinition<infer Slot> ? Slot : never;
