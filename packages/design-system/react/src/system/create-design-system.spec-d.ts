import { type SystemContext } from "@chakra-ui/react";
import { type Themes } from "@devstone/design-system-tokens";
import { describe, expectTypeOf, it } from "vitest";

import { createDesignSystem } from "./create-design-system.js";
import { type DesignSystemThemeName } from "./types.js";

describe("正常系", () => {
  it("createDesignSystem が DesignSystemThemeName を受け取り SystemContext を返すこと", () => {
    expectTypeOf(createDesignSystem).parameter(0).toEqualTypeOf<DesignSystemThemeName>();
    expectTypeOf(createDesignSystem).returns.toEqualTypeOf<SystemContext>();
  });

  it("DesignSystemThemeName が Themes のキー型と一致すること", () => {
    expectTypeOf<DesignSystemThemeName>().toEqualTypeOf<keyof Themes>();
  });
});

describe("異常系", () => {
  it("任意の文字列型は createDesignSystem の引数型を満たさないこと", () => {
    expectTypeOf<string>().not.toExtend<Parameters<typeof createDesignSystem>[0]>();
  });
});
