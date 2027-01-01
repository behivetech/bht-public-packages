# Tabs

Tabs show one panel at a time, chosen from a row of tabs that the arrow keys move along, built on Radix Tabs with Material Design 3 styling.

## Usage

```jsx
import { Tab, TabList, TabPanel, Tabs } from "@behivetech/atoms.tabs";

<Tabs defaultValue="one">
  <TabList aria-label="Sections">
    <Tab value="one">One</Tab>
    <Tab value="two">Two</Tab>
  </TabList>
  <TabPanel value="one">First</TabPanel>
  <TabPanel value="two">Second</TabPanel>
</Tabs>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## On React Native

The same `Tabs`, `TabList`, `Tab` and `TabPanel` render in an Expo app through the `react-native` export condition, with the same blocks and the same `value`, `defaultValue` and `onValueChange` props; `style` is `className` there. A `TabList` is a `tablist` (name it with an `accessibilityLabel`), a `Tab` is a `tab` that announces whether it is selected, and a `TabPanel` is a `tabpanel`, mounted only while selected unless `forceMount` keeps it mounted, hidden and out of a screen reader's reach. A panel is named by its tab, as on the web: each `Tab` carries a `nativeID` and its panel refers to it with `accessibilityLabelledBy`, which Android reads; iOS has no such reference, so pass the panel an `accessibilityLabel` there. A `nativeID` of your own on a `Tab` wins, and its panel then refers to an id nothing carries: give that panel an `accessibilityLabel`. There are no arrow keys on native: a screen reader moves between the tabs.

- **Controlled.** With `value`, the tabs show that value and only report a press through `onValueChange`; they keep no state of their own.
- **Handlers.** A `Tab` calls your `onPressIn`, `onPressOut`, `onHoverIn`, `onHoverOut`, `onFocus` and `onBlur` after the block's own, and takes a `hitSlop` you pass.
- **Text in a panel.** React Native has no text inheritance. Text you pass straight to a `TabPanel` (a string or a number, alone or in a list or a fragment) is drawn by the panel, in a `Text` with the on-surface color and the body type; a `Text` of your own gets nothing from it, so give it a color.
