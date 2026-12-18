import path from "node:path";

const format = "oxfmt --no-error-on-unmatched-pattern";
const typecheck = "bash -c 'pnpm run typecheck'";

const secret = (filenames: readonly string[]): readonly string[] => {
  const ignoredFilePattern = /^\.secretlint(?:rc(?:\.(?:json|ya?ml|[cm]?js))?|ignore.*)$/i;
  const fileArgs = filenames
    .filter((filename) => !ignoredFilePattern.test(path.basename(filename)))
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

const config = {
  "*": [lint.secret, lint.spell],
  "*.{ts,mts,cts,tsx}": [format, typecheck, lint.code],
  "*.{js,mjs,cjs,jsx}": [format, lint.code],
  "*.{json,jsonc}": [format, lint.code],
  "*.css": [format, lint.code],
  "*.md": [format, lint.markdown],
};

export default config;
