import { createSlotRecipeContext, type HtmlProp } from "@chakra-ui/react";
import { type ComponentPropsWithoutRef } from "react";

import {
  cardSlotRecipe,
  type RecipeScalarVariantProps,
  type RecipeVariantValue,
  type SlotRecipeSlot,
} from "../../recipes/index.js";

const { withProvider, withContext } = createSlotRecipeContext({
  recipe: cardSlotRecipe,
});

/**
 * Card コンポーネントが持つスロット名です。
 */
export type CardSlot = SlotRecipeSlot<typeof cardSlotRecipe>;

/**
 * Card コンポーネントの視覚的バリアントです。
 */
export type CardVariant = RecipeVariantValue<typeof cardSlotRecipe, "variant">;

/**
 * Card コンポーネントの余白サイズです。
 */
export type CardSize = RecipeVariantValue<typeof cardSlotRecipe, "size">;

type CardRootRecipeProps = RecipeScalarVariantProps<typeof cardSlotRecipe>;

/**
 * `Card.Root` コンポーネントのプロパティです。
 */
export type CardRootProps = Readonly<
  Omit<ComponentPropsWithoutRef<"div">, HtmlProp | keyof CardRootRecipeProps> & CardRootRecipeProps
>;

/**
 * `Card.Header` コンポーネントのプロパティです。
 */
export type CardHeaderProps = Readonly<Omit<ComponentPropsWithoutRef<"div">, HtmlProp>>;

/**
 * `Card.Body` コンポーネントのプロパティです。
 */
export type CardBodyProps = Readonly<Omit<ComponentPropsWithoutRef<"div">, HtmlProp>>;

/**
 * `Card.Footer` コンポーネントのプロパティです。
 */
export type CardFooterProps = Readonly<Omit<ComponentPropsWithoutRef<"div">, HtmlProp>>;

/**
 * Card コンポーネントのルートコンテナです。選択されたバリアント・サイズのスロットスタイルを子要素へ提供します。
 */
export const CardRoot = withProvider<HTMLDivElement, CardRootProps>(
  "div",
  "root" satisfies CardSlot,
  { displayName: "Card.Root" },
);

/**
 * Card のヘッダー領域を描画するコンポーネントです。
 */
export const CardHeader = withContext<HTMLDivElement, CardHeaderProps>(
  "div",
  "header" satisfies CardSlot,
  { displayName: "Card.Header" },
);

/**
 * Card の本文領域を描画するコンポーネントです。
 */
export const CardBody = withContext<HTMLDivElement, CardBodyProps>(
  "div",
  "body" satisfies CardSlot,
  { displayName: "Card.Body" },
);

/**
 * Card のフッター領域を描画するコンポーネントです。
 */
export const CardFooter = withContext<HTMLDivElement, CardFooterProps>(
  "div",
  "footer" satisfies CardSlot,
  { displayName: "Card.Footer" },
);

/**
 * 情報をまとまりとして構造化するコンパウンド Card コンポーネントです。
 */
export const Card = {
  Root: CardRoot,
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
} as const;
