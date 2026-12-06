import { useContext, type ComponentPropsWithRef } from "react";

import { CardContext } from "./card-context.js";
import { cardBodyRecipe } from "./card.css.js";

/**
 * `Card.Body` コンポーネントのプロパティです。
 */
export type CardBodyProps = Readonly<ComponentPropsWithRef<"div">>;

/**
 * Card の本文領域を描画するコンポーネントです。
 * @param props - `Card.Body` コンポーネントのプロパティ
 * @returns Card 本文要素
 */
export const CardBody = (props: CardBodyProps) => {
  const { className, ...rest } = props;
  const size = useContext(CardContext);
  const resolvedClassName = [cardBodyRecipe({ size: size }), className].filter(Boolean).join(" ");

  return <div {...rest} className={resolvedClassName} />;
};
