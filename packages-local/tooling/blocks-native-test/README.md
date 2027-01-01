# @behivetech/blocks.native-test

The one jest-expo project that runs every registry component's native spec (`packages/<category>/**/*.native.spec.tsx`, for the component categories), so a component package carries no React Native test dependencies of its own. Private: it is repo tooling, never published.

A generated component (`pnpm gen component`) has a `<name>.native.spec.tsx` beside its web spec. Vitest skips it (the root `vitest.config.ts` excludes `*.native.spec.*`) and this package runs it with React Native's own test renderer:

```bash
pnpm --filter @behivetech/blocks.native-test test
```

`jest.config.mjs` maps every `react` and `react-native` import to one copy (react is taken from where react-native resolves), so the specs, the block runtime and the test renderer share them. `react-native-safe-area-context` is mapped to one copy too: the block runtime reads the device's insets from the library's context, so a spec that gives a component insets (`SafeAreaInsetsContext.Provider`) must provide the same context the runtime loaded. `turbo.json` selects the `test` task when a registry `*.native.spec.tsx`, `*.native.tsx`, `*.native.ts`, `*.block.ts` or `*.block.native.ts` file changes, or the block runtime does (`^build`); a native renderer should import only `.native.*` and block files, because a plain helper it imports does not select the task.

A generated component's `tsconfig.json` also reads React Native's types from this package's `node_modules` through a types-only `paths` entry written through the workspace link in the component's own `node_modules` (`./node_modules/@behivetech/blocks.native-test/node_modules/react-native/...`, which does not change with how deep the component's folder is), so its native renderer is type-checked without installing React Native into the component. That is why a generated package lists this package as a `workspace:*` devDependency: a filtered install keeps it. React and React DOM stay the web's (`catalog:web`), never React Native's 19.3.0.
