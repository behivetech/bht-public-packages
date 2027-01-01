import { defineConfig } from "tsup";
import { createComponentConfig } from "@bht-component-registry/env";

// Cannot render in a server component, so it ships as a client module.
export default defineConfig(
  createComponentConfig({
    client: true,
    native: true,
    // Bundles Card's stylesheet into this package's `dist/index.css` (see the import in the component).
    noExternal: ["@behivetech/atoms.card/card.block.css"],
  }),
);
