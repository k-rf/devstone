import { type TransformedToken } from "style-dictionary/types";
import { expect, it } from "vitest";

import { isPrimitiveToken } from "./is-primitive-token.js";

const createMockToken = (path: readonly string[]): TransformedToken => ({
  name: path.join("-"),
  path: [...path],
  original: {},
  filePath: "",
  isSource: true,
});

it("themes 名前空間外のパスは Primitive トークンと判定されること", () => {
  expect(isPrimitiveToken(createMockToken(["color", "indigo", "600"]))).toBe(true);
  expect(isPrimitiveToken(createMockToken(["radius", "full"]))).toBe(true);
});

it("themes 名前空間配下のパスは Primitive トークンではないと判定されること", () => {
  expect(isPrimitiveToken(createMockToken(["themes", "quartz", "light", "radius", "full"]))).toBe(
    false,
  );
  expect(isPrimitiveToken(createMockToken(["themes", "amber", "dark", "color", "bg"]))).toBe(false);
});
