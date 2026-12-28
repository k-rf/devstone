import { type TransformedToken } from "style-dictionary/types";
import { expect, it } from "vitest";

import { parseThemeTokenPath } from "./parse-theme-token-path.js";

const createMockToken = (path: readonly string[]): TransformedToken => ({
  name: path.join("-"),
  path: [...path],
  original: {},
  filePath: "",
  isSource: true,
});

it("light / dark モードのテーマトークンパスから themeName・mode・tokenPath を抽出できること", () => {
  expect(
    parseThemeTokenPath(createMockToken(["themes", "quartz", "light", "color", "bg", "canvas"])),
  ).toStrictEqual({
    themeName: "quartz",
    mode: "light",
    tokenPath: ["color", "bg", "canvas"],
  });

  expect(
    parseThemeTokenPath(createMockToken(["themes", "amber", "dark", "radius", "md"])),
  ).toStrictEqual({
    themeName: "amber",
    mode: "dark",
    tokenPath: ["radius", "md"],
  });
});

it("テーマ配下でないパスや不正な形式のパスでは undefined を返すこと", () => {
  expect(parseThemeTokenPath(createMockToken(["color", "indigo", "600"]))).toBeUndefined();
  expect(parseThemeTokenPath(createMockToken(["themes"]))).toBeUndefined();
  expect(parseThemeTokenPath(createMockToken(["themes", "", "light", "color"]))).toBeUndefined();
  expect(parseThemeTokenPath(createMockToken(["themes", "quartz"]))).toBeUndefined();
  expect(
    parseThemeTokenPath(createMockToken(["themes", "quartz", "sepia", "color"])),
  ).toBeUndefined();
  expect(parseThemeTokenPath(createMockToken(["themes", "quartz", "light"]))).toBeUndefined();
});
