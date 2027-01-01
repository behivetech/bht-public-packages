# PageState

What a page shows instead of its content: loading, an error, no access, not found, or nothing yet, with a title, a tinted icon, an optional support reference and the actions that get the reader out.

## Usage

```jsx
import { PageState } from "@behivetech/molecules.page-state";
import { Button } from "@behivetech/atoms.button";

<PageState
  variant="empty"
  title="No notes yet"
  description="Notes you write show up here."
  actions={<Button>Add note</Button>}
/>;
```

The error variant moves focus to its title when it appears; the loading variant is a polite status. For a page whose shape is known, use `Skeleton` instead of the loading variant. It extends the centered layout of `EmptyState` with a title and variants, rather than changing a released component's API.

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## On React Native

The same `PageState` renders in an Expo app through the `react-native` export condition, built on the native `Spinner` with the same block and the same props except `headingLevel` (React Native has one heading role, so the title is a `heading`); `style` is `className` there. The `error` variant moves the screen reader's focus to its title when it appears. `loading` is a polite live region, and on iOS, which does not speak a live region, it also announces its title. The icon is decorative and hidden from assistive technology; an icon element that sets no `color` of its own is given the disc's (a native icon has no text color to inherit), and a text icon takes it from the disc. The `description` and the `reference` are drawn inside a `Text`; an `icon` or `actions` given as text or a number is wrapped in a `Text`, and any other node is rendered as it is.
