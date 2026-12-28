import { type Meta, type StoryObj } from "@storybook/react-vite";

import { Text } from "./text.js";

const meta = {
  component: Text,
} satisfies Meta<typeof Text>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default = {
  args: {
    children: "構造を際立たせる標準テキストです。",
  },
} satisfies Story;

export const ElementsAndTypography = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Text as="h1" family="heading" size="3xl" tone="default" weight="bold">
        見出し H1
      </Text>
      <Text as="h2" family="heading" size="xl" tone="accent" weight="semibold">
        見出し H2
      </Text>
      <Text as="span" size="sm" tone="muted" weight="medium">
        補助テキスト
      </Text>
      <Text as="code" family="mono" size="sm" tone="info">
        const token = &quot;color.fg.default&quot;;
      </Text>
      <Text as="div" size="xs" tone="danger">
        エラーメッセージ
      </Text>
    </div>
  ),
} satisfies Story;
