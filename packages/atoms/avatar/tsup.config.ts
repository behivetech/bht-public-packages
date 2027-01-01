import { defineConfig } from "tsup";
import { createComponentConfig } from "@bht-component-registry/env";

// Tracks whether the picture failed to load with state, so it ships as a client module.
export default defineConfig(
  createComponentConfig({ client: true, native: true }),
);
