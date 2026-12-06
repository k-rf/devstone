import { type Meta, type StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Badge } from "../badge/index.js";
import { Button } from "../button/index.js";
import { Text } from "../text/index.js";

import { Card } from "./card.js";

const meta = {
  component: Card.Root,
} satisfies Meta<typeof Card.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default = {
  render: () => (
    <Card.Root data-testid="card-default">
      <Card.Header>
        <Text as="h3" family="heading" size="lg" weight="semibold">
          タスク詳細
        </Text>
      </Card.Header>
      <Card.Body>
        <Text tone="muted">余白のリズムと境界線だけで構造を際立たせるカードです。</Text>
      </Card.Body>
      <Card.Footer>
        <Badge tone="success">進行中</Badge>
        <Button size="sm">開く</Button>
      </Card.Footer>
    </Card.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByTestId("card-default");
    const styles = getComputedStyle(card);

    await expect(card).toBeInTheDocument();
    await expect(styles.display).toBe("flex");
    await expect(styles.flexDirection).toBe("column");
    await expect(canvas.getByRole("heading", { name: "タスク詳細" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "開く" })).toBeInTheDocument();
  },
} satisfies Story;

export const SubtleSmall = {
  render: () => (
    <Card.Root data-testid="card-subtle" size="sm" variant="subtle">
      <Card.Header>
        <Text as="h4" family="heading" size="md" weight="medium">
          コンパクトカード
        </Text>
      </Card.Header>
      <Card.Body>
        <Text size="sm">subtle バリアントかつ sm サイズの表示です。</Text>
      </Card.Body>
      <Card.Footer>
        <Button size="sm" variant="ghost">
          閉じる
        </Button>
      </Card.Footer>
    </Card.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByTestId("card-subtle");
    const styles = getComputedStyle(card);

    await expect(card).toBeInTheDocument();
    await expect(styles.display).toBe("flex");
    await expect(styles.flexDirection).toBe("column");
    await expect(canvas.getByRole("heading", { name: "コンパクトカード" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "閉じる" })).toBeInTheDocument();
  },
} satisfies Story;
