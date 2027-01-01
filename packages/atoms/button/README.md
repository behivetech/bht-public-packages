# Button

A flexible button component with variants, sizes, loading and disabled states.

## Variants

```jsx
<div style={{ display: "flex", gap: "8px" }}>
  <Button variant="primary">Primary</Button>
  <Button variant="secondary">Secondary</Button>
  <Button variant="ghost">Ghost</Button>
  <Button variant="danger">Danger</Button>
</div>
```

## Sizes

```jsx
<div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
  <Button size="sm">Small</Button>
  <Button size="md">Medium</Button>
  <Button size="lg">Large</Button>
</div>
```

## Width and alignment

`width="wide"` gives the button a floor of 8.25rem, so a short label such as "Yes" does not shrink it (answers set side by side). `align="start"` puts the label at the start edge of a button that is wider than it (a button that fills a menu row); the default, `"center"`, centers it.

```jsx
<div style={{ display: "flex", gap: "0.5rem" }}>
  <Button width="wide">Accept</Button>
  <Button width="wide" variant="secondary">
    Decline
  </Button>
</div>
```

## States

```jsx
<div style={{ display: "flex", gap: "8px" }}>
  <Button loading>Loading</Button>
  <Button disabled>Disabled</Button>
</div>
```

## Icon-only

For buttons whose content is a single icon (glyph, `<svg>`, etc.) with no visible label, pass `iconOnly` and provide an `aria-label` for accessibility.

```jsx
<Button iconOnly aria-label="Delete" variant="danger">
  ✕
</Button>
```

## Label color on raised surfaces

A `ghost` or outlined (`secondary`) button draws its label in the `primary` role. On a raised surface such as `surface-container-high` (a Modal or dialog panel) in the Dark scheme, a brand whose `primary` is dark can fall under the 4.5:1 small-text rule. The default tokens give 8.43:1 there. The label reads the `--button-label-color` custom property (default `primary`), so a surface sets it on its own class instead of selecting into Button's classes, the same way `Card` reads `--card-border`:

```scss
.my-dialog-actions {
  --button-label-color: var(--md-sys-color-secondary);
}
```

Measure the role you pick against the surface in both schemes. The `ghost` and `secondary` variants read the property; `primary` and `danger` ignore it (their label is `on-primary` / `on-error` on a filled container). `ConfirmDialog` sets it for its Cancel button.

**Inside a `Modal` or `Drawer`:** their content portals to `body`, so a property set on a wrapper around `<Modal>` never reaches the buttons. Set it through the component's `className` (it lands on the dialog content inside the portal) or on a class inside the body:

```jsx
<Modal className="my-modal" title="Image details" onClose={close}>
  …
</Modal>
```

```scss
.my-modal {
  --button-label-color: var(--md-sys-color-secondary);
}
```

## On React Native

The same `Button` renders in an Expo app through the `react-native` export condition, with the same `variant`, `size`, `loading` and `iconOnly` props; there is no `asChild`, and `style` is `className` there. The block's `hitSlop` brings a small button to a 44 dp target, and one you pass replaces it. While it is pressed, a layer in the label's color covers the whole button, as the web's state layer does; the button clips it to its own shape, so a radius changed through `style` or `styles` shapes the layer too. In a column the button is as wide as its content (`alignSelf: "flex-start"`, which wins over the column's `alignItems`): to center it, give it `style={{ alignSelf: "center" }}`.
