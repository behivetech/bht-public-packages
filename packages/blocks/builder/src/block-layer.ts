import { existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { blocksConfigOf, readConfig } from "./blocks-config.js";
import { BuildError } from "./build-error.js";
import { workspaceRootOf } from "./workspace-root.js";

const LAYER_NAME = /^[A-Za-z_][\w-]*(\.[A-Za-z_][\w-]*)*$/;

/** Whether a path's segments are under a folder glob (`packages/atoms/*`: `*` is any one segment). */
const under = (segments: readonly string[], glob: string): boolean =>
  glob
    .split("/")
    .every(
      (part, at) =>
        at < segments.length && (part === "*" || part === segments[at]),
    );

/** Whether `layers` maps layer names to lists of folder globs. */
const isLayerMap = (layers: unknown): layers is Record<string, string[]> =>
  typeof layers === "object" &&
  layers !== null &&
  !Array.isArray(layers) &&
  Object.entries(layers).every(
    ([name, globs]) =>
      LAYER_NAME.test(name) &&
      Array.isArray(globs) &&
      globs.every((glob) => typeof glob === "string"),
  );

/**
 * The layer the repo root's `package.json` gives the folder of `file`: `"blocks": { "layers": { "bht":
 * ["packages/atoms/*", "!packages/utils/get-class-name"] } }`, where a `!` glob leaves a folder out.
 *
 * @throws BuildError, naming the root's `package.json`, when `layers` is not layer names to lists of globs.
 */
const rootLayer = (file: string): string | undefined => {
  const root = workspaceRootOf(file);
  const manifest = root && join(root, "package.json");
  const layers =
    manifest && existsSync(manifest)
      ? readConfig(manifest, file).layers
      : undefined;

  if (layers === undefined || !root) {
    return undefined;
  }
  if (!isLayerMap(layers)) {
    throw new BuildError(
      file,
      `${manifest} "blocks"."layers"`,
      `${JSON.stringify(layers)} is not an object of cascade layer names (identifiers joined by dots) to lists of folder globs`,
    );
  }
  const segments = relative(root, file).split(sep);

  return Object.entries(layers).find(
    ([, globs]) =>
      globs.some((glob) => !glob.startsWith("!") && under(segments, glob)) &&
      !globs.some(
        (glob) => glob.startsWith("!") && under(segments, glob.slice(1)),
      ),
  )?.[0];
};

/**
 * The cascade layer the CSS of a block file is written in, or `undefined` for none: by default the one the
 * repo root's `package.json` gives its folder (`rootLayer`). This repo puts every component package in `bht`,
 * so everything the registry ships sits below any unlayered CSS: a `styles` override, or a consumer's
 * stylesheet, wins on the web whatever the selectors' specificity, as it does on native. A block anywhere else
 * (an app's, where overrides live) is unlayered, which beats every layer. The nearest `package.json` can opt
 * out (`"blocks": { "layer": false }`) or name another layer (`"layer": "name"`).
 *
 * @throws BuildError when the package's layer is neither `false` nor a layer name (identifiers joined by dots),
 * or the root's `layers` is malformed.
 */
export const layerOf = (file: string): string | undefined => {
  const { layer } = blocksConfigOf(file);

  if (layer === undefined) {
    return rootLayer(file);
  }
  if (
    layer !== false &&
    !(typeof layer === "string" && LAYER_NAME.test(layer))
  ) {
    throw new BuildError(
      file,
      'package.json "blocks"."layer"',
      `${JSON.stringify(layer)} is not false or a cascade layer name (identifiers joined by dots, such as "bht")`,
    );
  }

  return layer === false ? undefined : layer;
};
