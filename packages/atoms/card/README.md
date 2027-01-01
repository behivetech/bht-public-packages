# Card

A surface container with configurable padding and an optional header (icon + title + an `action` slot).

## Usage

```jsx
import { Card } from "@behivetech/atoms.card";

function Example() {
  const onClose = () => alert("closed");
  return (
    <>
      <Card padding="md">Content</Card>

      <Card title="Settings" padding="md">
        Content
      </Card>

      <Card
        icon="🧩"
        title="Block"
        action={<button onClick={onClose}>✕</button>}
        padding="md"
      >
        Content
      </Card>
    </>
  );
}
```

The `action` slot is freeform — pass a close button, a menu, multiple buttons, or nothing. If `icon`, `title`, and `action` are all omitted, no header is rendered and `children` render directly in the card (unchanged from a plain `Card`). When a header is present, `padding` applies to the body instead of the whole card, so the header's bottom border spans edge-to-edge. The header keeps its own top and bottom padding (1rem), and its left and right padding is the body's: 0.75rem with `padding="sm"`, 1.25rem with `"md"` and 2rem with `"lg"`, so the title starts where the content does. With `padding="none"` the header keeps 1.5rem.

## Heading level

`title` renders inside an `h1`–`h6` tag (not a `span`) so it takes its correct place in the page's heading outline — set via `headingLevel`, which defaults to `3`. The default assumes the common case: a page's own `h1`, sections within it titled `h2`, and a `Card` nested inside one of those sections landing at `h3`. Override it when a card sits at a different depth — e.g. `headingLevel={2}` for a card used directly under a page's `h1` with no intervening section:

```jsx
<Card title="Settings" headingLevel={2} padding="md">
  Content
</Card>
```

## Root element

The root renders as a `<section>`, labeled by `title` via `aria-labelledby`, whenever a `title` is given — an HTML5 `<section>` should have an accessible heading, and `title` is exactly that. With no `title` (a bare surface, or a header made up of just `icon`/`action`), the root stays a plain `<div>`, since an unlabeled `<section>` isn't a meaningful landmark.

## Interactive (clickable) cards

Pass `onSelect` to turn the body into a real `<button>` — hover/focus affordance plus a centered, stacked content layout — for tile/action-card patterns like a component picker grid:

```jsx
import { Card } from "@behivetech/atoms.card";
import { Icon } from "@behivetech/icons.all";

function Example() {
  const item = { name: "Hero banner" };
  const handleSelect = (selected) => alert(selected.name);
  return (
    <Card padding="md" onSelect={() => handleSelect(item)}>
      <Icon name="box" size="lg" />
      <span>{item.name}</span>
    </Card>
  );
}
```

This is the same job MUI's `CardActionArea` does, folded into `Card` itself rather than a separate component — `children` must stay to phrasing content (text, spans, icons), since a native `<button>` can't contain block-level elements like `<div>`. `onSelect` is deliberately distinct from `onClick`: `onClick` is the plain pass-through to the root element (e.g. to stop click propagation on a whole panel), while `onSelect` specifically drives the interactive-body behavior described here.

When the card has a header with no `action`, a click on the header selects the card too: the header passes it on to the body button, so the whole card is the target, on the web and on native. The body stays the one button the keyboard and a screen reader reach. A header with an `action` keeps its clicks to itself, so pressing the action never selects the card.

## Overriding surface styling

`background`/`border`/`border-radius` read from `--card-background`/`--card-border`/`--card-radius` custom properties (falling back to the design tokens above). A consumer embedding a `Card` for a different context — a docked panel with no elevation, a modal with a larger radius — can set these on its own wrapping class instead of fighting CSS-module specificity:

```scss
.my-docked-panel {
  --card-border: none;
  --card-radius: 0;
}
```

A card's body starts `--card-background`, `--card-border`, `--card-radius` and `--card-header-padding-inline` over, so a `Drawer`, a `Modal` or another card never hands them to a card inside it. A hook meant for a nested card goes on that card itself, or on a wrapper inside the outer card's body.

A card with `padding="none"` whose content pads itself can line the header up with it through `--card-header-padding-inline`, the header's left and right padding (1.5rem by default). `Modal` sets it this way when it has a footer. It has no effect with `sm`, `md` or `lg`, where the header follows the body.

```scss
.my-padded-content-card {
  --card-header-padding-inline: 2rem;
}
```

## On React Native

The same `Card` renders in an Expo app through the `react-native` export condition, with the same block and the same props except `headingLevel` (React Native has one heading role); `style` is `className` there, and `onSelect` makes the body a pressable tile.

React Native has no text inheritance, so a card cannot pass its color down as CSS does:

- Text you pass straight in as `children` (a string or a number, alone or in a list or a fragment) is drawn by the card, in a `Text` with the card's text color and the body type (16 dp on a 24 dp line).
- A `Text` of your own inside the card gets nothing from it. Give it a color yourself, or it is React Native's default black in both color schemes.

```tsx
<Card padding="md" title="Profile">
  Signed in as Ada
</Card>
```

The custom properties above are web only: on native, restyle the card with the `styles` prop.
