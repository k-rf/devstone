import path from "node:path";

import { type Configuration } from "lint-staged";

const format = "oxfmt --no-error-on-unmatched-pattern";
const typecheck = "bash -c 'pnpm run typecheck'";

// secretlint 組み込みの DEFAULT_IGNORE_PATTERNS のみステージされた場合の exit 2 (Not found target files) を回避する
const secret = (filenames: readonly string[]) => {
  const ignoredFilePattern = /^\.secretlint(?:rc(?:\.(?:json|ya?ml|js))?|ignore.*)$/i;
  const ignoredDirectoryPattern = /(?:^|[\\/])(?:\.git|node_modules)(?:[\\/]|$)/i;
  const fileArgs = filenames
    .filter(
      (filename) =>
        !ignoredDirectoryPattern.test(filename) &&
        !ignoredFilePattern.test(path.basename(filename)),
    )
    .map((filename) => (filename.includes('"') ? `'${filename}'` : `"${filename}"`))
    .join(" ");

  return fileArgs === "" ? [] : [`secretlint --no-gitignore --no-glob -- ${fileArgs}`];
};

const lint = {
  code: "eslint --fix --max-warnings 0 --no-warn-ignored",
  spell: "cspell --config .vscode/cspell.json --no-must-find-files --no-progress",
  markdown: "markdownlint-cli2 --fix",
  secret: secret,
};

const config: Configuration = {
  "!(*.{ts,mts,cts,tsx,js,mjs,cjs,jsx,json,jsonc,css,md})": [lint.secret, lint.spell],
  "*.{ts,mts,cts,tsx}": [format, typecheck, lint.code, lint.secret, lint.spell],
  "*.{js,mjs,cjs,jsx}": [format, lint.code, lint.secret, lint.spell],
  "*.{json,jsonc}": [format, lint.code, lint.secret, lint.spell],
  "*.css": [format, lint.code, lint.secret, lint.spell],
  "*.md": [format, lint.markdown, lint.secret, lint.spell],
};

export default config;
