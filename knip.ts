import { type KnipConfig } from "knip";

const config: KnipConfig = {
  ignoreBinaries: ["moon", "op"],
  ignoreDependencies: ["commitlint", "lint-staged", "nyc", "lefthook"],
  lefthook: false,
  workspaces: {
    ".": {},
    "apps/agent-analytics": {
      entry: ["src/main.ts"],
      project: ["src/**/*.ts"],
    },
    "apps/easel": {
      entry: ["src/main.ts", "src/**/*.spec-d.ts"],
      project: ["src/**/*.ts"],
    },
    "apps/modggl": {
      entry: ["src/main.ts", "src/**/*.spec-d.ts"],
      project: ["src/**/*.ts"],
    },
    "apps/notion-toggl-bridge": {
      entry: ["scripts/*.ts"],
      project: ["src/**/*.ts"],
    },
    "infra/modggl": {},
    "packages/libs/toggl-2-sdk": {
      entry: ["src/**/*.spec.ts"],
      project: ["src/**/*.ts"],
    },
    "packages/libs/toggl-sdk": {
      entry: ["src/**/*.spec.ts"],
      project: ["src/**/*.ts"],
    },
    "packages/libs/*": {
      entry: ["src/**/*.spec-d.ts"],
      project: ["src/**/*.ts"],
    },
    "packages/configs/commitlint": {
      entry: ["src/commitlint.config.ts"],
      project: ["src/**/*.ts"],
    },
    "packages/configs/vitest": {
      entry: ["src/scripts/*.ts"],
      project: ["src/**/*.ts"],
    },
    "packages/configs/eslint": {
      entry: ["src/**/*.spec.ts"],
      project: ["src/**/*.ts"],
    },
    "packages/configs/*": {},
    "packages/plugins/*": {},
    "automations/*": {},
  },
};

export default config;
