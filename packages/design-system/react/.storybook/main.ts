import { type StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-vitest"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  features: {
    backgrounds: false,
  },
  refs: {
    "@chakra-ui/react": {
      disable: true,
    },
  },
};

export default config;
