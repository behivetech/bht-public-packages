# Skeleton

A placeholder shaped like content that has not arrived yet (text, heading, block or circle), so a loading page keeps its layout.

## Usage

```jsx
import { Skeleton } from "@behivetech/atoms.skeleton";

<div aria-busy="true">
  <Skeleton variant="heading" />
  <Skeleton lines={3} />
</div>;
```

A skeleton is decorative and hidden from assistive technology. Say that the region is loading once, with `aria-busy` on the region, and do not label every placeholder. The pulse stops under `prefers-reduced-motion`. Size a placeholder with the `--skeleton-width` and `--skeleton-height` custom properties, set on the skeleton (through a `className` of yours) or on any parent. A plain class cannot override a variant's own `width` and `height`; the custom properties are the supported way. They inherit, so set on a parent they size every skeleton below it. Text reads only the width (its lines have a fixed height).

```scss
.ProfileCard {
  &__avatar {
    --skeleton-width: 4rem;
    --skeleton-height: 4rem;
  }
}
```

Pass that class as `className` (`<Skeleton variant="circle" className={getChildClass("avatar")} />`), or set the two properties on a parent.

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## On React Native

The native `Skeleton` pulses its opacity between full and half, as the web does, and stays still while the device asks for reduced motion (and until the device has answered). It is hidden from assistive technology. Size a shape through `style` (`width`, `height`); the `--skeleton-width` and `--skeleton-height` custom properties are web only. The last of several text lines is shorter.
