# Link

A styled text link, inline or standalone (or `bare`, with no look of its own, for a link that is a whole row or card), with an external form that opens a new tab, and a `linkComponent` prop so an app's router link renders it.

## Usage

```jsx
import { Link } from "@behivetech/atoms.link";

<Link href="/modules" variant="standalone">
  Back to modules
</Link>;
```

The registry has no router, so an app that routes on the client passes its own link component (for example Next's `Link`) through `linkComponent`. An external link always renders a plain anchor with `rel="noopener noreferrer"`, an outside-link icon, and the `externalLabel` text for assistive technology.

`inlineBlock` lays the link out as an inline-block box instead of inline or inline-flex, so a margin on it holds (a "back to top" link set under a section). It changes nothing else, and native ignores it.

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## On React Native

The native `Link` is a `Text` with the link role, so it also sits inside other text. Pressing it calls `onPress`, then opens `href` through `Linking.openURL` when the link is `external` or the `href` has a URL scheme (`https:`, `http:`, `mailto:`, `tel:`); a failure to open is ignored. A relative or internal `href` only calls `onPress`: navigate there in your own handler, since a native app has no router here and `linkComponent` does not apply. An external link shows a hidden "↗" mark, is named by its text (a string child) and reads `externalLabel` as the accessibility hint.

A `standalone` link is a press target of its own, so it is 44 dp tall on native: one line of its type and 12 dp of padding above and below (React Native's `Text` has no `hitSlop` prop, so the room is real). An `inline` link in a sentence is as tall as its text, and a `bare` one is whatever the component that styles it makes of it.
