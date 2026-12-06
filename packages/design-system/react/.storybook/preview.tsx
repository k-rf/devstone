import "../src/theme/theme.css.js";

import { type ThemeMode } from "@devstone/design-system-tokens";
import { type Preview } from "@storybook/react-vite";

import { DesignSystemProvider } from "../src/provider/index.js";
import { type DesignSystemThemeName } from "../src/theme/index.js";

const resolveThemeName = (value: unknown): DesignSystemThemeName =>
  value === "amber" ? "amber" : "quartz";

const resolveThemeMode = (value: unknown): ThemeMode => (value === "dark" ? "dark" : "light");

const storyContainerStyle = {
  boxSizing: "border-box",
  minHeight: "100vh",
  padding: "16px",
} as const;

const documentationContainerStyle = {
  boxSizing: "border-box",
  padding: "16px",
} as const;

const preview: Preview = {
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  globalTypes: {
    theme: {
      description: "デザインシステムテーマ",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        items: [
          { value: "quartz", title: "Quartz" },
          { value: "amber", title: "Amber" },
        ],
        dynamicTitle: true,
      },
    },
    mode: {
      description: "カラーモード",
      toolbar: {
        title: "Mode",
        icon: "contrast",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "quartz",
    mode: "light",
  },
  decorators: [
    (story, context) => {
      const StoryComponent = story;

      if (context.parameters["disableDesignSystemDecorator"] === true) return <StoryComponent />;

      const theme = resolveThemeName(context.globals["theme"]);
      const mode = resolveThemeMode(context.globals["mode"]);
      const containerStyle =
        context.viewMode === "story" ? storyContainerStyle : documentationContainerStyle;

      return (
        <DesignSystemProvider mode={mode} theme={theme}>
          <div style={containerStyle}>
            <StoryComponent />
          </div>
        </DesignSystemProvider>
      );
    },
  ],
};

export default preview;
