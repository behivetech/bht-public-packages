# PageHeader

The top of a page inside an app shell: an optional back link, the page title, an optional description and the page's actions.

## Usage

```jsx
import { PageHeader } from "@behivetech/molecules.page-header";
import { Button } from "@behivetech/atoms.button";

<PageHeader
  title="Notes"
  description="Everything your organization has written down."
  actions={<Button>Add note</Button>}
/>;
```

The title is the page's `h1` unless you pass `headingLevel`. Actions wrap under the title on a phone. The component owns the layout only: the back link and the actions are slots, so each app supplies its own router link and buttons.

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## On React Native

The same `PageHeader` renders in an Expo app through the `react-native` export condition, with the same block and the same props except `headingLevel` (React Native has one heading role, so the title is a `heading`); `style` is `className` there. The `description` is drawn inside a `Text`; `back` and `actions` given as text or a number are wrapped in a `Text`, and any other node is rendered as it is.
