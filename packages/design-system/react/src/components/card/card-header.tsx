import { useContext, type ComponentPropsWithRef } from "react";

import { CardContext } from "./card-context.js";
import { cardHeaderRecipe } from "./card-header.css.js";

/**
 * `Card.Header` コンポーネントのプロパティです。
 */
export type CardHeaderProps = Readonly<ComponentPropsWithRef<"div">>;

/**
 * Card のヘッダー領域を描画するコンポーネントです。
 * @param props - `Card.Header` コンポーネントのプロパティ
 * @returns Card ヘッダー要素
 */
export const CardHeader = (props: CardHeaderProps) => {
  const { className, ...rest } = props;
  const size = useContext(CardContext);
  const resolvedClassName = [cardHeaderRecipe({ size: size }), className].filter(Boolean).join(" ");

  return <div {...rest} className={resolvedClassName} />;
};
