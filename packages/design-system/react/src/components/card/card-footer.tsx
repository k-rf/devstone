import { useContext, type ComponentPropsWithRef } from "react";

import { CardContext } from "./card-context.js";
import { cardFooterRecipe } from "./card-footer.css.js";

/**
 * `Card.Footer` コンポーネントのプロパティです。
 */
export type CardFooterProps = Readonly<ComponentPropsWithRef<"div">>;

/**
 * Card のフッター領域を描画するコンポーネントです。
 * @param props - `Card.Footer` コンポーネントのプロパティ
 * @returns Card フッター要素
 */
export const CardFooter = (props: CardFooterProps) => {
  const { className, ...rest } = props;
  const size = useContext(CardContext);
  const resolvedClassName = [cardFooterRecipe({ size: size }), className].filter(Boolean).join(" ");

  return <div {...rest} className={resolvedClassName} />;
};
