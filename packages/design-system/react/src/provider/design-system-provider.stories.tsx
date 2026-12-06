import { type Meta, type StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Badge } from "../components/badge/index.js";
import { Button } from "../components/button/index.js";
import { Card } from "../components/card/index.js";
import { Text } from "../components/text/index.js";

import { DesignSystemProvider } from "./design-system-provider.js";
import { useDesignSystemTheme } from "./use-design-system-theme.js";

const ThemeContextObserver = () => {
  const { theme, mode } = useDesignSystemTheme();

  return (
    <Text data-testid="theme-context-value" size="sm" tone="muted">
      {`${theme} / ${mode}`}
    </Text>
  );
};

const meta = {
  component: DesignSystemProvider,
  parameters: {
    disableDesignSystemDecorator: true,
    layout: "padded",
  },
} satisfies Meta<typeof DesignSystemProvider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default = {
  args: {
    children: (
      <Card.Root>
        <Card.Header>
          <Text as="h2" family="heading" size="lg" weight="semibold">
            Quartz Light テーマ
          </Text>
        </Card.Header>
        <Card.Body>
          <Text>デフォルトの Quartz / Light モード表示です。</Text>
        </Card.Body>
        <Card.Footer>
          <Button>確定</Button>
          <Badge tone="accent">Quartz</Badge>
        </Card.Footer>
      </Card.Root>
    ),
  },
} satisfies Story;

export const QuartzDark = {
  args: {
    theme: "quartz",
    mode: "dark",
    children: (
      <Card.Root>
        <Card.Header>
          <Text as="h2" family="heading" size="lg" weight="semibold">
            Quartz Dark テーマ
          </Text>
        </Card.Header>
        <Card.Body>
          <Text>Dark モードの背景色と前景色に切り替わります。</Text>
        </Card.Body>
      </Card.Root>
    ),
  },
} satisfies Story;

export const AmberLight = {
  args: {
    theme: "amber",
    mode: "light",
    children: (
      <Card.Root>
        <Card.Header>
          <Text as="h2" family="heading" size="lg" weight="semibold">
            Amber Light テーマ
          </Text>
        </Card.Header>
        <Card.Body>
          <Text>Amber テーマでは角丸スケールがより柔らかく大きくなります。</Text>
        </Card.Body>
        <Card.Footer>
          <Button>Amber ボタン</Button>
          <Badge tone="accent">Amber</Badge>
        </Card.Footer>
      </Card.Root>
    ),
  },
} satisfies Story;

export const AmberDark = {
  args: {
    theme: "amber",
    mode: "dark",
    children: (
      <Card.Root>
        <Card.Header>
          <Text as="h2" family="heading" size="lg" weight="semibold">
            Amber Dark テーマ
          </Text>
        </Card.Header>
        <Card.Body>
          <Text>Amber テーマの Dark モード表示です。</Text>
        </Card.Body>
      </Card.Root>
    ),
  },
} satisfies Story;

export const ThemeContext = {
  args: {
    theme: "amber",
    mode: "dark",
    children: (
      <Card.Root>
        <Card.Header>
          <Text as="h2" family="heading" size="lg" weight="semibold">
            Theme Context 参照
          </Text>
        </Card.Header>
        <Card.Body>
          <ThemeContextObserver />
        </Card.Body>
      </Card.Root>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByTestId("theme-context-value")).toHaveTextContent("amber / dark");
  },
} satisfies Story;
