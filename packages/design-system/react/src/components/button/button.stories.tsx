import { type Meta, type StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { Button } from "./button.js";

const meta = {
  component: Button,
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default = {
  args: {
    children: "保存する",
    onClick: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "保存する" });

    await expect(button).toHaveAttribute("type", "button");

    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
} satisfies Story;

export const Variants = {
  render: () => (
    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
      <Button size="md" type="submit" variant="solid">
        Solid
      </Button>
      <Button size="md" variant="subtle">
        Subtle
      </Button>
      <Button size="md" variant="outline">
        Outline
      </Button>
      <Button size="md" variant="ghost">
        Ghost
      </Button>
      <Button size="md" variant="danger">
        Danger
      </Button>
    </div>
  ),
} satisfies Story;

export const Sizes = {
  render: () => (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>
    </div>
  ),
} satisfies Story;

export const Disabled = {
  args: {
    children: "無効ボタン",
    disabled: true,
    onClick: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "無効ボタン" });

    await expect(button).toBeDisabled();
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
} satisfies Story;
