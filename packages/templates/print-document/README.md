# Print Document

A printable book on US Letter pages: an optional cover, an optional contents page that links to each section, then one section per page. It is dumb on purpose: it lays out what it is given and knows nothing about where the text comes from.

Each section starts a new page, the contents list carries no page numbers (a browser cannot resolve them reliably), and the optional running title repeats in the top margin of every page after the cover. The print rules use their own named page (`print-document`), so they never change how any other page of a site prints. On screen each page shows as a white sheet with dark text, the same as on paper, whatever the site's theme: the sheet uses the system colors `Canvas` and `CanvasText` (blended for the muted text, so it reaches WCAG AA, 4.5:1, on white) and redefines the `on-surface`, `on-surface-variant`, `secondary` and `tertiary` color roles for what is inside it, so prose such as `RichText` stays readable.

The running title is printed through a page margin box, so it shows only in browsers that support them (Chromium does). A margin box can only read custom properties from the root element, so the component sets `--print-document-running-title` as an inline style on `<html>` once it has mounted. Each mounted document keeps its title in a list; when one unmounts its title leaves the list and `<html>` shows the last title still there, or nothing when the list is empty. This is a documented exception to the no-inline-styles rule, because there is no other way to pass a prop to a margin box. It also means no title prints before hydration or with JavaScript off, and with several documents mounted only the title of the one mounted last that is still mounted and has a title shows, whatever order they unmount in, and retitling a document does not change its place. The list lives in the module, so an app that loads both the ESM and the CJS build of the package gets two lists that overwrite each other on `<html>`. Registry packages ship no `"use client"`; an app that renders this from a server component re-exports it from its client boundary file.

## Usage

```jsx
import { PrintDocument } from "@behivetech/templates.print-document";

<PrintDocument
  cover={<h1>House guide</h1>}
  toc="Contents"
  runningTitle="Northwind · House guide"
  sections={[
    {
      id: "wifi",
      title: "Wi-Fi",
      content: <p>Ask the owner for the details.</p>,
    },
    { id: "trash", title: "Trash", content: <p>Bins go out on Tuesday.</p> },
  ]}
/>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## On React Native

The native `PrintDocument` is a plain `ScrollView` with the same `cover`, `toc` and `sections` props: the cover, the contents page, then each section, drawn as sheets in the color scheme of the device. Pressing an entry of the contents scrolls to its section: an entry is a link 44 dp tall, with the focus ring of the registry's links. A string given as the cover (or strings in an array or fragment) is the document's title, a heading larger than the contents heading; a string given as a section's `content` is drawn in a `Text`.

Everything that is for paper is web only and is left out: page breaks, the `@page` size and margins, the running title (so there is no `runningTitle` prop) and the print look. A native screen is never printed.
