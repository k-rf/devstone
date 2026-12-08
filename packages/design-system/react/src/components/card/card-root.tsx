import { type ComponentPropsWithRef } from "react";

import { CardContext } from "./card-context.js";
import { cardRootRecipe } from "./card-root.css.js";
import { type CardRecipeVariants } from "./types.js";

/**
 * `Card.Root` コンポーネントのプロパティです。
 */
export type CardRootProps = Readonly<ComponentPropsWithRef<"div"> & CardRecipeVariants>;

/**
 * Card コンポーネントのルートコンテナです。選択されたバリアント・サイズのスロットスタイルを子要素へ提供します。
 * @param props - `Card.Root` コンポーネントのプロパティ
 * @returns Card ルートコンテナ要素
 */
export const CardRoot = (props: CardRootProps) => {
  const { variant = "outline", size = "md", className, children, ...rest } = props;
  const resolvedClassName = [cardRootRecipe({ variant: variant }), className]
    .filter(Boolean)
    .join(" ");

  return (
    <CardContext value={size}>
      <div {...rest} className={resolvedClassName}>
        {children}
      </div>
    </CardContext>
  );
};
