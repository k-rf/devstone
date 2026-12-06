import { CardBody } from "./card-body.js";
import { CardFooter } from "./card-footer.js";
import { CardHeader } from "./card-header.js";
import { CardRoot } from "./card-root.js";

/**
 * 情報をまとまりとして構造化するコンパウンド Card コンポーネントです。
 */
export const Card = {
  Root: CardRoot,
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
} as const;
