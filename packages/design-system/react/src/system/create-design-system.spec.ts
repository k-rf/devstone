import { expect, it } from "vitest";

import { createDesignSystem } from "./create-design-system.js";

it("Quartz と Amber の各テーマから正しい Chakra SystemContext が生成されること", () => {
  const quartzSystem = createDesignSystem("quartz");
  const amberSystem = createDesignSystem("amber");

  expect(quartzSystem.token("colors.primitive.indigo.600")).toBe("oklch(0.5110 0.2000 275.00)");
  expect(quartzSystem.token("radii.md")).toBe("var(--chakra-radii-md)");
  expect(quartzSystem.tokens.getByName("radii.md")?.value).toBe("var(--chakra-radii-primitive-6)");
  expect(quartzSystem.tokens.getByName("radii.primitive.6")?.value).toBe("0.375rem");
  expect(quartzSystem.tokens.getByName("radii.md")?.originalValue).toBe("{radii.primitive.6}");
  expect(quartzSystem.tokens.getByName("radii.full")?.value).toBe(
    "var(--chakra-radii-primitive-full)",
  );
  expect(quartzSystem.tokens.getByName("radii.primitive.full")?.value).toBe("9999px");
  expect(quartzSystem.tokens.getByName("durations.normal")?.value).toBe(
    "var(--chakra-durations-primitive-150)",
  );
  expect(quartzSystem.tokens.getByName("durations.primitive.150")?.value).toBe("0.15s");
  expect(quartzSystem.tokens.getByName("fonts.primitive.sans")?.value).toBe(
    "Inter, 'Noto Sans JP', sans-serif",
  );
  expect(quartzSystem.tokens.getByName("easings.primitive.inOut")?.value).toBe(
    "cubic-bezier(0.4, 0, 0.2, 1)",
  );

  expect(amberSystem.tokens.getByName("radii.md")?.value).toBe("var(--chakra-radii-primitive-8)");
  expect(amberSystem.tokens.cssVarMap.get("_light")?.get("--chakra-colors-bg-accent-default")).toBe(
    "var(--chakra-colors-primitive-orange-700)",
  );
  expect(amberSystem.tokens.cssVarMap.get("_dark")?.get("--chakra-colors-bg-accent-default")).toBe(
    "var(--chakra-colors-primitive-orange-500)",
  );
});

it("defaultBaseConfig ベースであり Chakra 既定のトークンやレシピが含まれないこと", () => {
  const quartzSystem = createDesignSystem("quartz");

  expect(quartzSystem.tokens.getByName("colors.teal.500")).toBeUndefined();
  expect(quartzSystem.isSlotRecipe("accordion")).toBe(false);
});

it("自前のレシピとスロットレシピのみが SystemContext に登録されること", () => {
  const quartzSystem = createDesignSystem("quartz");

  expect(quartzSystem.isRecipe("button")).toBe(true);
  expect(quartzSystem.isRecipe("text")).toBe(true);
  expect(quartzSystem.isRecipe("badge")).toBe(true);
  expect(quartzSystem.isSlotRecipe("card")).toBe(true);
});
