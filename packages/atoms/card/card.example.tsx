import { Button } from "@behivetech/atoms.button";
import { Card } from "./card.js";

export const DefaultCard = () => (
  <Card padding="md">Default card with md padding</Card>
);

export const NoPaddingCard = () => (
  <Card padding="none">Card with no padding</Card>
);

export const SmallPaddingCard = () => (
  <Card padding="sm">Card with sm padding</Card>
);

export const LargePaddingCard = () => (
  <Card padding="lg">Card with lg padding</Card>
);

export const CardWithHeader = () => (
  <Card title="Settings" padding="md">
    Card body content
  </Card>
);

export const LargePaddingCardWithHeader = () => (
  <Card title="Settings" padding="lg">
    The title starts where this content does: the header takes the body&rsquo;s
    left and right padding.
  </Card>
);

export const CardWithIconAndAction = () => (
  <Card
    icon="🧩"
    title="Block"
    action={
      <Button variant="ghost" size="sm" iconOnly aria-label="Close">
        ✕
      </Button>
    }
    padding="md"
  >
    Card body content
  </Card>
);

export const InteractiveCard = () => (
  <Card padding="md" onSelect={() => {}}>
    <span>🧩</span>
    <span>Click me</span>
  </Card>
);

export const CardAsPageLevelSection = () => (
  <Card title="Settings" headingLevel={2} padding="md">
    Used directly under a page&rsquo;s h1, with no intervening section — its
    title takes the h2 slot instead of the h3 default.
  </Card>
);
