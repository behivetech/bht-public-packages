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

## Publishing

For the maintainers who release the packages. `pnpm publish:updated` publishes every package version in `packages/` that npmjs does not list yet, new packages and updated ones alike. It asks the registry, not git, so a version that is already out is skipped and a run that stopped halfway is resumed by running it again.

### Before a run

- Check out `main`, up to date with `origin/main`, with no uncommitted changes. A real run stops, in one line, otherwise.
- Make sure no `.npmrc` sits at the repository root or in a package. The run stops if one does: the token is handed over only for the moment of a publish (below).
- Have an npm token that may publish the `@behivetech` packages, either in the environment as `NPM_TOKEN` or as the `//registry.npmjs.org/:_authToken` line of `~/.npmrc` (what `npm login` writes).

### Run it

```sh
pnpm publish:updated --dry-run
pnpm publish:updated
```

The dry run prints what would go out, in which batch and at what time, and publishes nothing. It runs from any checkout, with a warning when the checkout is not clean or not at `origin/main`. The real run then:

1. asks npmjs which versions it lacks, and puts each package after the unpublished packages it depends on;
2. installs from the lockfile and builds only the packages it will publish and what they need, each from an empty `dist/`;
3. publishes one package at a time. For each, it writes the package's description (the first paragraph of its README), its homepage (the package's page on [platform.behivetech.com](https://platform.behivetech.com)) and a `Docs:` line into the package for the publish, and puts the files back right after. Set `BHT_DOCS_SITE_URL` to use another docs address;
4. creates the tag `<name>@<version>` for each version it published (for example `@behivetech/atoms.button@1.2.0`), once npm serves it.

Run one publish at a time.

### Batches and the wait

npmjs locks an account that publishes many packages at once, so a run publishes at most 9 versions per batch (`--batch N` makes it fewer), and starts no batch until 620 seconds (10 minutes 20 seconds) after the newest publish of any public package, whoever made it. The registry is asked again before every batch, the first one included, so a run you start soon after another still waits. The gap is not configurable. If the registry gives no clear answer for a package (an error status, a timeout), the run stops rather than guess.

### The token

The token is read once, removed from the process environment, and never printed. Install and build run with an empty npm config, so no package script sees it. Each `pnpm publish` gets a temporary npmrc that holds the token and exists only while that publish runs (and a `--registry https://registry.npmjs.org/` argument). The temporary folder is removed when the run ends, fails or is interrupted, and each start removes folders an earlier run left behind.

### Resuming and interruptions

- Run the command again after a failure. It skips what is out, waits out the gap and carries on. What a run published is kept in `.publish/publish-record.json` (not tracked) so a resumed run tags every version it published, and a version npm has accepted but does not list yet is waited for, never published twice.
- Ctrl-C ends the run and restores the files. A `SIGTERM` or `SIGHUP` sent to Node alone is handled when the `pnpm publish` that is running returns, so the publish in flight finishes first.
- If the run is killed outright (for example `kill -9`), package files may stay rewritten. The next run stops with one line that names the command to put them back: `node scripts/publish/prepare-publish.mjs --restore`.

### After a run

The tags are created locally. Push them with:

```sh
git push origin --tags
```

The publish scripts have their own tests: `node --test scripts/publish/*.test.mjs`.

## Contributing

- **A bug, a question or an idea:** [open an issue](https://github.com/behivetech/bht-public-packages/issues).
- **A code change:** fork the repository, make your change on a branch of your fork, and open a pull request against `main`.

## License

MIT, see [LICENSE](LICENSE).
