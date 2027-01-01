import { defineConfig } from "tsup";
import { createComponentConfig } from "@bht-component-registry/env";

// Moves focus to the title of an error in an effect, so it ships as a client module.
export default defineConfig(
  createComponentConfig({ client: true, native: true }),
);
