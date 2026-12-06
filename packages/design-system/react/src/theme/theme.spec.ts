import { expect, it } from "vitest";

import { themeContractShape, themeTokenValues } from "./generated/tokens.js";

it("生成された themeContractShape がスナップショットと一致すること", () => {
  expect(themeContractShape).toMatchSnapshot();
});

it("生成された themeTokenValues がスナップショットと一致すること", () => {
  expect(themeTokenValues).toMatchSnapshot();
});
