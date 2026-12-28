import { Primitives, Themes } from "@devstone/design-system-tokens";
import { expect, it } from "vitest";

import { createTokenDictionary } from "./create-token-dictionary.js";
import { THEMES_ROOT_KEY } from "./themes-root-key.js";

it("Primitive トークンがルートに維持されテーマ別トークンが themes 名前空間配下へ衝突なく配置されること", () => {
  const dictionary = createTokenDictionary({
    primitives: Primitives,
    themes: Themes,
  });

  expect(dictionary.radius).toBe(Primitives.radius);
  expect(dictionary.color).toBe(Primitives.color);
  expect(dictionary.easing).toBe(Primitives.easing);
  expect(dictionary[THEMES_ROOT_KEY]).toBe(Themes);

  expect(dictionary.radius).not.toHaveProperty("md");
  expect(dictionary[THEMES_ROOT_KEY].quartz.light.radius.full.$value).toBe("{radius.full}");
  expect(dictionary[THEMES_ROOT_KEY].quartz.light.font.family.mono.$value).toBe(
    "{font.family.mono}",
  );
  expect(dictionary[THEMES_ROOT_KEY].quartz.light.easing.in.$value).toBe("{easing.in}");
});
