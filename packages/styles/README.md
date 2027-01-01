# @behivetech/styles

One stylesheet with the CSS of every styled `@behivetech` registry component, so an app imports a single file instead of one `styles.css` per package.

## Use it

```ts
import "@behivetech/styles/index.css";
```

Import it once, in the app's root layout, next to the design tokens (`@behivetech/tokens`). The packages' own `styles.css` entries keep working, so an app that lists them one by one does not have to change.

## The `bht` layer

The CSS of every registry component is written inside the cascade layer `bht` (`@layer bht { ... }`), and this bundle keeps it. Declare the layer order once, before this file loads, with the app's own element rules (a reset, `p { margin }`) in a layer below:

```css
@layer base, bht;
```

CSS in no layer beats every layer, so an app's own stylesheet, and a [`styles` override](https://platform.behivetech.com/docs/guide/overriding-block-styles), win over the components whatever the specificity of their selectors. An app that declares no order still works: its unlayered CSS beats the `bht` layer, but a stray `p { margin }` then beats a component's class rules too, which is why `base` is declared. A third-party layer that must win over the components comes after `bht` (`@layer base, bht, clerk;`).

## How it is built

`pnpm build` runs `src/build.ts` after every dependency has built. It reads the stylesheet each styled registry package lists in `dependencies` and joins them in category order (icons, atoms, forms, molecules, organisms, templates, then by name), each under a comment naming its package. The build fails if the result does not parse or if a declared styled package has no built stylesheet. The styled packages are `devDependencies`, so installing this package pulls only the CSS, not the components. Changesets therefore does not release it for them; `pnpm test:scripts` does the checking instead (see the rule below). One writer produces the file, so the cjs/esm CSS race that a package's own build guards against cannot reach the bundle.

## Adding a styled package

A new registry package that exports `./styles.css` must be added to this package's `devDependencies` (`"@behivetech/<category>.<name>": "workspace:*"`). `pnpm test:scripts` fails naming any styled package that is missing.

## Releasing

A release that includes a styled component, directly or as a dependent, also releases `@behivetech/styles` (add `"@behivetech/styles": patch` to it), so the published CSS never lags the components. `pnpm test:scripts` fails, naming the packages, when the release plan of the pending changesets (dependents included) releases a styled package and not this one.
