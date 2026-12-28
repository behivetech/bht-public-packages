/** Pure helpers for finding the public packages and asking the registry about them. */

const trimSlash = (url) => String(url).replace(/\/+$/, "");

/**
 * The packages that publish to the public registry.
 *
 * @param {{ name: string, private?: boolean, publishConfig?: { registry?: string, access?: string } }[]} manifests
 * @param {string} publicRegistry `registry.config.json#npmRegistry`
 * @returns {string[]} package names, in the order given
 */
export const publicPackageNames = (manifests, publicRegistry) =>
  manifests
    .filter(
      (manifest) =>
        manifest.private !== true &&
        manifest.publishConfig?.registry !== undefined &&
        trimSlash(manifest.publishConfig.registry) ===
          trimSlash(publicRegistry) &&
        (manifest.publishConfig.access ?? "public") === "public",
    )
    .map((manifest) => manifest.name);

/** The registry URL that answers 404 for a package that was never published. */
export const packumentUrl = (registry, name) =>
  `${trimSlash(registry)}/${name.replace("/", "%2F")}`;
