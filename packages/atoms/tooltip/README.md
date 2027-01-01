# Tooltip

Names a control on hover and on keyboard focus, built on
[`@radix-ui/react-tooltip`](https://www.radix-ui.com/primitives/docs/components/tooltip).

Intended for icon-only controls, where the tooltip is the only thing naming the
control. It replaces the `title` attribute, which delays about a second, is
OS-styled with no theming, has no touch support, and gives no control over
placement.

## Usage

```jsx
import { Tooltip } from "@behivetech/atoms.tooltip";
import { BoxIcon } from "@behivetech/icons.box";

<Tooltip label="Rectangle" side="right">
  <button type="button">
    <BoxIcon />
  </button>
</Tooltip>;
```

The child is rendered as-is via Radix's `asChild`, so the trigger stays your own
element. `Tooltip` mounts its own provider — you do not need to add one.

## Disabled triggers

A disabled element fires no pointer events, so a bare Radix tooltip never opens
on one. That is the moment a tooltip matters most: when a control is unavailable
and the user wants to know why.

`Tooltip` handles it. When the child is `disabled` it is wrapped in a focusable
span that carries the listeners, and the child is made pointer-transparent so
hover lands on the wrapper. The control stays disabled, keeps its own accessible
name, and the explanation is reachable by keyboard and screen reader.

```jsx
<Tooltip label="You do not have permission to edit roads">
  <button type="button" disabled>
    <RoadIcon />
  </button>
</Tooltip>
```

No wrapper is added when the trigger is enabled.

## On React Native

The same `Tooltip` renders in an Expo app through the `react-native` export condition, with the same block and the same `label` and `side` props; there is no `className`, so restyle the tooltip with `styles`. There is no hover on a phone, so the tooltip shows on a long press of the trigger (its `onLongPress` runs too) for a few seconds. A screen reader hears it as the trigger's hint (the trigger's own `accessibilityHint` wins, and an icon-only control needs its own `accessibilityLabel`) and as an announcement when it appears. The tooltip is drawn beside the trigger, with no arrow and no animation, so reduced motion has nothing to reduce.

The trigger is your own element with no wrapper around it, so its layout is what it is without the tooltip (as on the web, where no wrapper is added when the trigger is enabled). It is given `onLongPress`, which a `Pressable`, a `Text` and the registry's controls take, the responder handlers that time the hold for an element that takes none (an `Avatar`, a `View`), and a `ref`, which is how the tooltip finds it on screen; its own handlers and `ref` still run. A disabled trigger is the one exception: it is wrapped in a group that takes the long press for it and carries the tooltip as its hint.

The tooltip is drawn in the app's `OverlayHost` (`@behivetech/blocks.core/native`, mounted once around the app), above everything else in the window: no ancestor clips it, no sibling paints over it, and inside a Modal or a Drawer it is drawn in the dialog's own layer. Above and below the trigger it is level with the trigger's start edge, or with its end edge when that leaves it more room (a control in the far corner of the screen), and beside the trigger with its top; a long label wraps before it reaches the edge of the screen, in a right-to-left app too. It does not move to another side when the one asked for has no room, so pick a `side` that has some (`bottom` for a control at the top of the screen). An app that mounts no `OverlayHost` shows no tooltip (development says so); the hint and the announcement still reach a screen reader. Android speaks the tooltip through its live region and iOS through an announcement.
