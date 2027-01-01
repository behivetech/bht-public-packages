# Page

A document wrapper that sets the page `<title>` and `<meta name="description">` and wraps its children in one root element — no header, footer or layout regions.

## Usage

```jsx
import { Page } from "@behivetech/templates.page";

<Page>Content</Page>;
```

## On React Native

The native `Page` is a `View` that fills the screen it is given (`flex: 1`), with `style`, `styles` and the props of a `View`. The web's `title` and `description` write the document's `<title>` and `<meta>` tags, which a native screen has none of, so they are not props there: name the screen through your navigator. React Native has no text inheritance: text you pass straight in as `children` (a string or a number, alone or in a list or a fragment) is drawn by the page, in a `Text` with the on-background color and the body type, and a `Text` of your own gets nothing from it, so give it a color. Pass the safe-area insets of your own library as padding in `style`; the package depends on none.
