import { join, relative } from "node:path";
import { publicPackageNames } from "./first-versions.mjs";
import { registryScope, workspacePackageDirs } from "./package-dirs.mjs";
import { isPublishedFolder } from "./publish-scope.mjs";
import { readJsonFile } from "./safe-files.mjs";

/**
 * The public registry and every public workspace package, read from disk
 * through `safe-files.mjs`. The registry is pinned: whatever the committed
 * config says, a publish goes to npmjs and the token is meant for that host
 * only, so a pull request cannot point a maintainer's token somewhere else.
 */

/** The only registry a publish uses, and the only host that gets the token. */
export const NPMJS_REGISTRY = "https://registry.npmjs.org";

const trimSlashes = (url) => String(url).replace(/\/+$/, "");

/** Stops unless the committed config names the pinned registry (or none). */
const assertPinnedRegistry = (config, pinned) => {
  const configured = config.npmRegistry ?? pinned;
  if (trimSlashes(configured) !== trimSlashes(pinned)) {
    throw new Error(
      `registry.config.json: npmRegistry must be ${pinned}; a publish never uses another registry.`,
    );
  }
};

/** The manifest of every workspace package by name, with the folder of each and the ones under `packages/`. Two packages with one name stop the run. */
const readWorkspace = (root) => {
  const dirs = new Map();
  const manifests = new Map();
  const published = [];
  workspacePackageDirs(root).forEach((dir) => {
    const manifest = readJsonFile(root, join(dir, "package.json"));
    if (typeof manifest.name !== "string" || manifest.name === "") {
      throw new Error(`${relative(root, dir)}: package.json has no name.`);
    }
    if (dirs.has(manifest.name)) {
      throw new Error(
        `Two packages are named ${manifest.name}: ${relative(root, dirs.get(manifest.name))} and ${relative(root, dir)}.`,
      );
    }
    dirs.set(manifest.name, dir);
    manifests.set(manifest.name, manifest);
    if (isPublishedFolder(relative(root, dir))) published.push(manifest);
  });
  return { dirs, manifests, published };
};

/** Stops when a name to publish is outside the registry's scope (`@<scope>/`). */
const assertInScope = (names, scope) => {
  const outside = names.find((name) => !name.startsWith(`@${scope}/`));
  if (outside !== undefined) {
    throw new Error(
      `${outside} is not in the @${scope}/ scope; nothing outside it is published.`,
    );
  }
};

/**
 * The public registry and every public workspace package, read from disk.
 *
 * Only a package under `packages/` can be public, whatever its own manifest
 * says: `names` leaves out the rest, and each name must sit in the registry's
 * scope. `dirs` and `manifests` still hold every package of `packages/` and
 * `packages-local/`, because a published package's dependencies are ordered
 * and built from them; nothing publishes a name that is not in `names`.
 *
 * @param {string} root repository root
 * @param {string} [pinned] the one registry allowed (npmjs; tests give their stub)
 * @returns {{ registry: string, names: string[], dirs: Map<string, string>, manifests: Map<string, object> }}
 */
export const loadPublicPackages = (root, pinned = NPMJS_REGISTRY) => {
  assertPinnedRegistry(
    readJsonFile(root, join(root, "registry.config.json")),
    pinned,
  );
  const { dirs, manifests, published } = readWorkspace(root);
  const names = publicPackageNames(published, pinned);
  assertInScope(names, registryScope(root));
  return { registry: pinned, names, dirs, manifests };
};
