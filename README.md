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
- Make sure no `.npmrc` sits at the repository root or in a package, no `.pnpmfile.*` at the root, and that the root `pnpm-workspace.yaml` and `package.json` set none of `pnpmfile`, `globalPnpmfile` and `configDependencies` (letter case does not matter). The run stops if one does: the token is handed over only for the moment of a publish (below), and nothing in the project may change auth or run code while it exists. Every pnpm call also gets `--ignore-pnpmfile`. A symbolic link where the run reads a package's `package.json` or `README.md` (or in `.publish/`) stops it too.
- Have an npm token that may publish the `@behivetech` packages, in the environment as `NPM_TOKEN` (the safer source, see "The token"), or else as the `//registry.npmjs.org/:_authToken` line of `~/.npmrc` (what `npm login` writes).

### Run it

```sh
pnpm publish:updated --dry-run
pnpm publish:updated
```

The dry run prints what would go out, in which batch and at what time, and publishes nothing. It runs from any checkout, with a warning when the checkout is not clean or not at `origin/main`. The real run then:

1. asks npmjs which versions it lacks, and puts each package after the unpublished packages it depends on;
2. installs from the lockfile and builds only the packages it will publish and what they need, each from an empty `dist/`;
3. publishes one package at a time, only ones it built, with `--ignore-scripts`. For each, it writes the package's description (the first paragraph of its README), its homepage (the package's page on [platform.behivetech.com](https://platform.behivetech.com)) and a `Docs:` line into the package for the publish, and puts the files back right after. Set `BHT_DOCS_SITE_URL` to use another docs address;
4. creates the tag `<name>@<version>` for each version it published (for example `@behivetech/atoms.button@1.2.0`), once npm serves it.

The run keeps `.publish/lock` for its whole length, a dry run included, so a second run started beside it stops in one line. The lock of a run that was killed is taken over by the next run. Before each package the run looks at the checkout again: the same commit, at `origin/main`, with a clean tree; if a release changed it during the wait, the run stops before publishing more.

### Batches and the wait

npmjs locks an account that publishes many packages at once, so a run publishes at most 9 versions per batch (`--batch N` makes it fewer), and starts no batch until 620 seconds (10 minutes 20 seconds) after the newest publish of any public package, whoever made it. The registry is asked again before every batch, the first one included, so a run you start soon after another still waits. The gap is not configurable. If the registry gives no clear answer for a package (an error status, a timeout), the run stops rather than guess.

### The token

Publishing goes to https://registry.npmjs.org only: `registry.config.json` may name no other registry, and the token is meant for that host alone. Names outside the `@behivetech/` scope, and two packages with one name, stop the run.

The token comes from `NPM_TOKEN` when it is set, else from `~/.npmrc`. Prefer `NPM_TOKEN` (a token that may publish only these packages, set for the one command): `~/.npmrc` keeps the token in a file that any script run on this machine can read by path. It is read once, removed from the process environment together with `NODE_AUTH_TOKEN` and the `npm_config_*` variables that carry an auth token, and never printed.

What the empty config does and does not do: install and build run with npm's user config pointed at an empty file, so npm and pnpm do not load `~/.npmrc` and its token. It does not hide files from a package script, which can still read `~/.npmrc` by path, and pnpm keeps reading its own global auth file (`auth.ini` in its config folder) whatever the user config says. Install and build run the packages' own scripts, so run the command only on a checkout of `main` that you trust.

Each `pnpm publish` gets a temporary npmrc that holds the token, in a folder made only for that publish and removed right after it, and runs with `--ignore-scripts`, `--ignore-pnpmfile` and a `--registry https://registry.npmjs.org/` argument. Install and build never see that folder: they get another one, which holds only the empty config. The empty config's folder is removed when the run ends, fails or is interrupted with Ctrl-C, `SIGTERM` or `SIGHUP`. Folder names are `bht-publish-<process id>-...`, and each real run removes the folders whose process is gone, never another running clone's. A run killed outright (`kill -9`, power loss) cannot clean up: a token folder stays in the temporary folder (readable only by you) until the next real run starts, so delete the `bht-publish-*` folder in your temporary directory yourself if you will not run again soon.

The risk that remains: a package script that install or build runs can start a process that outlives it and watches the temporary folder for the next token file. Closing that fully needs npm trusted publishing (OIDC) from CI, so that no token exists on a laptop; that is the owner's decision, and until then run the command only on a checkout of `main` that you trust.

### Resuming and interruptions

- Run the command again after a failure. It skips what is out, waits out the gap and carries on. What a run published, and the version of each, is kept in `.publish/publish-record.json` (not tracked) so a resumed run on the same commit tags every version it published, and a version npm has accepted but does not list yet is waited for, never published twice. If HEAD changed since a run that was cut off, versions that run published and never tagged are not tagged at the new commit: the run stops and names them with the `git tag -a <tag> <commit>` to run (delete the record file when they are tagged already).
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
