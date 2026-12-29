# bht-public-packages

The source of the published `@behivetech` packages: React components, hooks, utilities and icons, on npm under the `@behivetech` scope. The README holds the details; this file holds the rules for a session working here.

## Paths each release replaces

Each release replaces these paths whole, so a change made here by hand is lost at the next release. Never edit them; open an issue instead:

- `packages/` (every package, its version and its changelog)
- `packages-local/tooling/`
- `scripts/lib/layout.*`
- in the root `package.json`: the keys `blocks`, `packageManager`, `engines` and `devEngines`
- in `pnpm-workspace.yaml`: every key except `packages`
- `pnpm-lock.yaml`

Never add these keys to the root `package.json`: `dependencies`, `devDependencies`, `peerDependencies`, `optionalDependencies`, `bundledDependencies`, `resolutions`, `overrides` or `pnpm`. A release stops when the root `package.json` holds one.

Every other root file is this repository's own and may be edited: this file, `README.md`, `LICENSE`, `registry.config.json`, `scripts/publish/`, the other keys of the root `package.json` and `packages` in `pnpm-workspace.yaml`.

## Commands

- Install: `pnpm install --frozen-lockfile`. Build every package: `pnpm build`.
- Test the publish scripts: `node --test scripts/publish/*.test.mjs`.
- Publish: `pnpm publish:updated` publishes every package version npm does not have yet (README, "Publishing"). It runs only when the owner asks. Run `pnpm publish:updated --dry-run` first and show the owner its list of packages and versions; the real run starts only after the owner's yes. The npm token is the owner's: never print it, and never write it to a file or a commit.
- After a by-hand publish, push the tags it made: `git push origin --tags`.
- The Publish workflow (`.github/workflows/publish.yml`) starts only when the owner asks, never on a schedule or a push. Its order: `step=stage` (a `build` job with no secret, then a `stage` job that holds the token and installs and builds nothing), the owner approves the staged versions on npmjs after comparing them with the run's log, then `step=tag` (tags the commit of `main` at the time of the tag run and pushes those tags by name). An agent starts it with `dry_run=true` only; `dry_run=false` needs the owner's yes for that one start. The workflow calls `node scripts/publish/publish-updated.mjs`, never `pnpm publish:updated`. Its token (`NPM_STAGE_TOKEN`, Environment `npm-stage`) can only stage: never print it or write it anywhere.

## Rules

- Never push, publish or tag without the owner's yes.
- `scripts/publish/` imports nothing from outside its own folder (its test fails if it does), because the paths above change with every release.
