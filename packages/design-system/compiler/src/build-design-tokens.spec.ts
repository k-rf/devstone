import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { Primitives, Themes } from "@devstone/design-system-tokens";
import { formats, logVerbosityLevels } from "style-dictionary/enums";
import { expect, it, onTestFinished } from "vitest";

import { buildDesignTokens } from "./build-design-tokens.js";

it("コンパイル結果を指定したビルド出力先ディレクトリへ書き出せること", async () => {
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "ds-compiler-"));
  onTestFinished(async () => {
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  const buildPath = `${temporaryDirectory}/`;
  await buildDesignTokens({
    primitives: Primitives,
    themes: Themes,
    log: { verbosity: logVerbosityLevels.silent },
    platforms: {
      css: {
        buildPath: buildPath,
        options: { outputReferences: true },
        files: [
          {
            destination: "tokens.css",
            format: formats.cssVariables,
          },
        ],
      },
    },
  });

  const writtenCss = await readFile(path.join(temporaryDirectory, "tokens.css"), "utf8");
  expect(writtenCss).toContain("--color-indigo-600: oklch(0.5110 0.2000 275.00);");
  expect(writtenCss).toContain("--themes-quartz-light-radius-md: var(--radius-6);");
});
