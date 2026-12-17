import path from "node:path";

const secretlintIgnoredFilePattern = /^\.secretlint(?:rc(?:\.(?:json|ya?ml|[cm]?js))?|ignore.*)$/i;

const config = {
  "*": (filenames: readonly string[]): readonly string[] => {
    const targetFiles = filenames.filter(
      (filename) => !secretlintIgnoredFilePattern.test(path.basename(filename)),
    );

    return targetFiles.length === 0
      ? []
      : [
          `secretlint --no-gitignore --no-glob -- ${targetFiles
            .map((filePath) => (filePath.includes('"') ? `'${filePath}'` : `"${filePath}"`))
            .join(" ")}`,
        ];
  },
  "*.{ts,mts,cts,tsx}": [
    "oxfmt",
    "bash -c 'pnpm run typecheck'",
    "eslint --fix --max-warnings 0 --no-warn-ignored",
  ],
  "*.{js,mjs,cjs,jsx}": ["oxfmt", "eslint --fix --max-warnings 0 --no-warn-ignored"],
  "*.{json,jsonc}": ["oxfmt", "eslint --fix --max-warnings 0 --no-warn-ignored"],
  "*.css": ["oxfmt", "eslint --fix --max-warnings 0 --no-warn-ignored"],
  "*.md": ["oxfmt", "markdownlint-cli2 --fix"],
};

export default config;
