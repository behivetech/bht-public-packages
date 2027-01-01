# DropdownMenu

A trigger that opens a list of selectable items, built on Radix's DropdownMenu for focus management, keyboard navigation and close on outside click or Escape.

## Usage

```jsx
import { DropdownMenu } from "@behivetech/atoms.dropdown-menu";
import { Button } from "@behivetech/atoms.button";

function Example() {
  const items = [
    { id: "edit", label: "Edit" },
    { id: "duplicate", label: "Duplicate" },
    { id: "delete", label: "Delete", disabled: true },
  ];
  return (
    <DropdownMenu
      trigger={<Button variant="secondary">Actions</Button>}
      items={items}
      onSelect={(id) => alert(id)}
    />
  );
}
```

## Choices, icons and a heading

An item can carry an `icon` (a small decorative graphic before the label, hidden from assistive technology) and `checked`. Give `checked` to every item that is a choice (`true` for the current one): those items become a group of radio items with a check after the label, and the group is named by the `heading`. Items without `checked` are actions: once any item is a choice, they come after a separator, below the choices. `heading` is optional text above the items.

```jsx
<DropdownMenu
  trigger={<Button variant="secondary">Organization</Button>}
  heading="Switch organization"
  items={[
    { id: "a", label: "Camp Greenwood", checked: true },
    { id: "b", label: "Lakeside Retreat", checked: false },
    { id: "request", label: "Request another organization" },
  ]}
  onSelect={(id) => alert(id)}
/>
```

## On React Native

The same `DropdownMenu` renders in an Expo app through the `react-native` export condition, with the same block and the same `trigger`, `items`, `onSelect`, `open`, `onOpenChange`, `heading` and `align` props; `style` is `className` there. The menu opens in React Native's `Modal`, with no animation: a tap outside it and the Android back button close it, choosing an item closes it, and a screen reader stays inside it. Items are `menuitem`s, the items that are choices (`checked` is set) are `radio`s in a group, and the actions follow after a separator.

The menu is anchored to its trigger, as on the web: it is measured, then placed below the trigger, or above it when it does not fit below and there is more room above, and lined up with the trigger's start edge, center or end edge (`align`; the start edge is the right one in a right-to-left app). It stays inside the safe area, 8 dp from its edges: clear of the notch, the status bar and the home indicator, from the insets of `react-native-safe-area-context` (an optional peer of `@behivetech/blocks.core`: `npx expo install react-native-safe-area-context`, with its `SafeAreaProvider` around the app; without it the edges of the screen are the limit). It is never taller than the room on its side, so the rows scroll.

The `trigger` sits in a `button` that opens the menu and is as wide as the trigger (it does not stretch in a column, so `align` lines up with the trigger), so an element that takes no `onPress` (an `Avatar`, a `View`) works too; an element that does take one is called first, and the button takes its `accessibilityLabel` and `disabled`. A toast that is shown while the menu is open is drawn above it, inside the view VoiceOver stays in, so a screen reader reaches it.
