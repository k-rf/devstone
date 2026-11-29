import { type SystemContext } from "@chakra-ui/react";

import { createDesignSystem } from "./create-design-system.js";
import { type DesignSystemThemeName } from "./types.js";

/**
 * 定義済みのすべてのデザインシステムテーマに対応する Chakra `SystemContext` マップです。
 */
export const designSystems: Readonly<Record<DesignSystemThemeName, SystemContext>> = {
  quartz: createDesignSystem("quartz"),
  amber: createDesignSystem("amber"),
};
