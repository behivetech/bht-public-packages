import type { Options } from "tsup";

export declare function createComponentConfig(
  overrides?: Partial<Options> & {
    esbuildPlugins?: Options["esbuildPlugins"];
    /**
     * Marks the package a client module: `"use client"` leads dist/index.js and
     * dist/index.cjs, and the build fails if it does not. A list names the
     * entries that become client modules when another entry must stay a server
     * module.
     */
    client?: boolean | string[];
    /**
     * Marks the package as having `.native.tsx` renderers: a third pass builds
     * `dist/index.native.js` from the same `index.ts` with `.native.tsx` and
     * `.native.ts` ahead of `.tsx` and `.ts`, `react`, `react-native` and the
     * package's dependencies external, and no stylesheet. The web bundles never
     * resolve a `.native` file. The pass also writes the native entry's
     * declarations to `dist/native/`, which `exports["."]["react-native"].types`
     * names. A list names the entries to build for React Native when another
     * entry has no place on a phone (a server-side one); it fails the build
     * when it is empty or names an entry the package does not have.
     */
    native?: boolean | string[];
  },
): Options;
