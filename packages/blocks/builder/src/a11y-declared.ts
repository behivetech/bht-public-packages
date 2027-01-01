import type { Finding } from "./a11y-finding.js";
import { BuildError } from "./build-error.js";

/*
 * What a package says about a finding the build cannot settle (contract 563, 7.4), in `"blocks": { "a11y": {
 * "declared": … } }` of its `package.json`: for a check, the path of each finding and the reason, in a sentence.
 *
 *   "declared": {
 *     "a11y/contrast-unknown": {
 *       "BHT__HeroBanner.children.headline": "over the photo an editor chose: no token pair stands for a photo"
 *     }
 *   }
 *
 * A declared warning or note is listed with its reason, as a note, and so does not fail `--strict`. An error is
 * never declared away: it still fails the build. A declaration the build no longer finds fails it too, so one
 * cannot outlive its reason and hide a later finding.
 */

/** The reasons a package declares, by check id and then by the path a finding prints. */
export type Declared = Readonly<
  Record<string, Readonly<Record<string, string>>>
>;

/** A package that declares nothing. */
export const NOTHING_DECLARED: Declared = {};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Whether every member of `value` is a reason: a text that says something. */
const isReasons = (value: unknown): value is Record<string, string> =>
  isRecord(value) &&
  Object.values(value).every(
    (reason) => typeof reason === "string" && reason.trim() !== "",
  );

/**
 * The `declared` member of a package's `blocks.a11y`, checked.
 *
 * @param raw The value as the `package.json` holds it; `undefined` declares nothing.
 * @returns The declarations, or a text saying what shape was expected.
 */
export const readDeclared = (raw: unknown): Declared | string => {
  const given = raw ?? {};

  return isRecord(given) && Object.values(given).every(isReasons)
    ? (given as Declared)
    : '"declared" is an object of check ids (such as "a11y/contrast-unknown"), each an object of a finding\'s path and the reason, a text';
};

/** Every path a package declares, whatever the check; each names a block of the package first. */
export const declaredPaths = (declared: Declared): string[] =>
  Object.values(declared).flatMap((reasons) => Object.keys(reasons));

/** Whether a path is a block's own: the block, or a node or key under it. */
const within = (name: string, path: string): boolean =>
  path === name || path.startsWith(`${name}.`);

/**
 * The findings of one block with the package's declarations applied: a warning or a note the package gives a
 * reason for becomes a note that carries the reason. An error stays an error.
 *
 * @param name The block's root class name.
 * @param findings Every finding of the block.
 * @param declared The package's declarations (`readDeclared`).
 * @param file The block file, for the failure.
 * @throws BuildError when a declaration under this block matches no warning or note: it is stale, or mistyped.
 */
export const applyDeclared = (
  name: string,
  findings: readonly Finding[],
  declared: Declared,
  file: string,
): Finding[] => {
  const reasonOf = ({ id, path, level }: Finding): string | undefined => {
    const reasons = Object.hasOwn(declared, id) ? declared[id] : undefined;

    return level !== "error" && reasons && Object.hasOwn(reasons, path)
      ? reasons[path]
      : undefined;
  };
  const stale = Object.entries(declared)
    .flatMap(([id, reasons]) =>
      Object.keys(reasons).map((path) => ({ id, path })),
    )
    .find(
      ({ id, path }) =>
        within(name, path) &&
        !findings.some(
          (finding) =>
            finding.id === id &&
            finding.path === path &&
            finding.level !== "error",
        ),
    );

  if (stale !== undefined) {
    throw new BuildError(
      file,
      stale.path,
      `"declared" in package.json gives a reason for ${stale.id} here, and the build finds no such warning or note: remove the declaration`,
    );
  }

  return findings.map((finding) => {
    const reason = reasonOf(finding);

    return reason === undefined
      ? finding
      : {
          ...finding,
          level: "info" as const,
          message: `${finding.message} (declared: ${reason})`,
        };
  });
};
