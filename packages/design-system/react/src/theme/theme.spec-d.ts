import { type ThemeMode, type Themes } from "@devstone/design-system-tokens";
import { describe, expectTypeOf, it } from "vitest";

import { type DesignSystemThemeValue, type useDesignSystemTheme } from "../provider/index.js";

import { type themeTokenValues } from "./generated/tokens.js";

import { type DesignSystemThemeName, type vars } from "./index.js";

describe("正常系", () => {
  it("DesignSystemThemeName が Themes のキー型と一致すること", () => {
    expectTypeOf<DesignSystemThemeName>().toEqualTypeOf<keyof Themes>();
  });

  it("vars の葉トークンが CSS 変数参照型になっていること", () => {
    expectTypeOf<typeof vars.color.bg.canvas>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.color.fg.default>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.color.border.focus>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.font.family.body>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.font.size.md>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.font.lineHeight.normal>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.radius.md>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.spacing.md>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.borderWidth.default>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.duration.normal>().toEqualTypeOf<`var(--${string})`>();
    expectTypeOf<typeof vars.easing.default>().toEqualTypeOf<`var(--${string})`>();
  });

  it("themeTokenValues のキー構造がテーマ名とモード型に一致すること", () => {
    expectTypeOf<keyof typeof themeTokenValues>().toEqualTypeOf<DesignSystemThemeName>();
    expectTypeOf<keyof (typeof themeTokenValues)["quartz"]>().toEqualTypeOf<ThemeMode>();
  });

  it("useDesignSystemTheme が DesignSystemThemeValue を返すこと", () => {
    expectTypeOf<ReturnType<typeof useDesignSystemTheme>>().toEqualTypeOf<DesignSystemThemeValue>();
  });
});

describe("異常系", () => {
  it("任意の文字列型は DesignSystemThemeName を満たさないこと", () => {
    expectTypeOf<string>().not.toExtend<DesignSystemThemeName>();
  });
});
