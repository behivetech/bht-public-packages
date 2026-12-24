# BEhive Tech components

The component library behind every BEhive product, built to the Material Design standards: React components, hooks, utilities and icons, published on npm under the `@behivetech` scope.

## Docs

The component docs are at **[platform.behivetech.com](https://platform.behivetech.com)**: every package has a page there with its props, examples and usage. For example, `@behivetech/atoms.button` is at [platform.behivetech.com/behivetech/atoms/button](https://platform.behivetech.com/behivetech/atoms/button).

## Install a package

Each package installs on its own:

```sh
npm install @behivetech/atoms.button
```

Its page on the docs site says what else it needs.

## Layout

A component lives in `packages/<category>/<name>` and is published as `@behivetech/<category>.<name>`: `packages/atoms/button` is `@behivetech/atoms.button`. The shared build and lint tooling is in `packages-local/tooling/`.

## Build

You need the Node and pnpm versions named in `package.json` (`devEngines` and `packageManager`).

```sh
pnpm install --frozen-lockfile
pnpm build
```

`pnpm build` builds every package in dependency order.

## Contributing

- **A bug, a question or an idea:** [open an issue](https://github.com/behivetech/bht-public-packages/issues).
- **A code change:** fork the repository, make your change on a branch of your fork, and open a pull request against `main`.

## License

MIT, see [LICENSE](LICENSE).
