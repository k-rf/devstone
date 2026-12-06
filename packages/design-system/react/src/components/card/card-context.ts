import { createContext } from "react";

import { type CardSize } from "./card.css.js";

/**
 * Card のサイズ設定を子スロットへ伝播するための React Context です。
 */
export const CardContext = createContext<CardSize>("md");
