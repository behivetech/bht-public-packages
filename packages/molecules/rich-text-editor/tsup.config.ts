import { defineConfig } from "tsup";
import { createComponentConfig } from "@bht-component-registry/env";

// `./rich-text` is a second entry so a server component can render stored HTML
// without pulling the TipTap editor (and its hooks) into the page, so only the
// `index` entry is a client module.
export default defineConfig(
  createComponentConfig({
    client: ["index"],
    // `sanitize` runs on a server (it needs the optional sanitize-html peer), so it gets no React Native bundle
    native: ["index", "rich-text"],
    entry: {
      index: "index.ts",
      "rich-text": "rich-text-entry.ts",
      // Server-side, with no React: it needs the optional sanitize-html peer.
      sanitize: "sanitize.ts",
    },
  }),
);
