import { type Meta, type StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge.js";

const meta = {
  component: Badge,
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default = {
  args: {
    children: "準備完了",
  },
} satisfies Story;

export const TonesAndVariants = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <Badge size="sm" tone="neutral" variant="subtle">
        Neutral Subtle
      </Badge>
      <Badge size="md" tone="accent" variant="solid">
        Accent Solid
      </Badge>
      <Badge size="sm" tone="info" variant="outline">
        Info Outline
      </Badge>
      <Badge size="md" tone="success" variant="subtle">
        Success Subtle
      </Badge>
      <Badge size="sm" tone="warning" variant="solid">
        Warning Solid
      </Badge>
      <Badge size="md" tone="danger" variant="outline">
        Danger Outline
      </Badge>
    </div>
  ),
} satisfies Story;
