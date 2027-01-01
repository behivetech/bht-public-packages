import { existsSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";

/** The marker that makes a module a client module in the Next App Router. */
export const CLIENT_DIRECTIVE = '"use client";';

/** The module formats every package ships; the directive must lead each. */
const OUTPUT_EXTENSIONS = ["js", "cjs"];

/**
 * The output names tsup gives an `entry` option: the keys of an object, else the
 * file names without their extension (`["index.ts"]` builds `dist/index.*`).
 *
 * @param {string | string[] | Record<string, string>} entry tsup's `entry`.
 * @returns {string[]}
 */
export const entryNames = (entry) => {
  let names = [];

  if (typeof entry === "string") {
    names = [basename(entry, extname(entry))];
  } else if (Array.isArray(entry)) {
    names = entry.map((file) => basename(file, extname(file)));
  } else if (entry) {
    names = Object.keys(entry);
  }

  return names;
};

/**
 * Which entries of a package are client modules: all of them for `true`, the
 * named ones for a list (a package with a server-safe second entry, such as
 * the rich text editor's `rich-text`), none for `false`.
 *
 * @param {boolean | string[]} client
 * @param {string} name An entry's output name.
 * @returns {boolean}
 */
export const isClientEntry = (client, name) =>
  Array.isArray(client) ? client.includes(name) : client === true;

/** Whether the first statement of a built file is the client directive. */
const startsWithDirective = (code) =>
  code.replace(/^﻿/, "").trimStart().startsWith(CLIENT_DIRECTIVE);

/**
 * Verifies a finished build against what the package declared.
 *
 * Every client entry must lead both its `.js` and `.cjs` output with the
 * directive, and every other entry must carry none: a server component imports
 * those directly, and a client module would break it. Either mismatch fails the
 * build, so a bundler change that drops or moves the directive cannot ship
 * silently.
 *
 * @param {{ dir: string, client: boolean | string[], entries?: string[] }} options
 *   `dir` is the package folder; `entries` the entry output names (default `index`).
 * @throws {Error} Naming each file that disagrees with `client`.
 */
export function checkClientDirective({ dir, client, entries = ["index"] }) {
  const problems = entries.flatMap((name) =>
    OUTPUT_EXTENSIONS.flatMap((extension) => {
      const file = `dist/${name}.${extension}`;
      const path = join(dir, file);
      const expected = isClientEntry(client, name);
      let problem = [];

      if (!existsSync(path)) {
        problem = [`${file} was not built`];
      } else if (startsWithDirective(readFileSync(path, "utf8")) !== expected) {
        problem = [
          expected
            ? `${file} does not start with ${CLIENT_DIRECTIVE}`
            : `${file} starts with ${CLIENT_DIRECTIVE} but ${name} is not a client entry`,
        ];
      }

      return problem;
    }),
  );

  if (problems.length > 0) {
    throw new Error(`"use client" check failed: ${problems.join("; ")}`);
  }
}

/**
 * A tsup plugin that leads only the named entries' output with the directive,
 * for a package whose other entry must stay a server module. A banner cannot do
 * this: it applies to every output of the build.
 *
 * @param {string[]} names Entry output names that become client modules.
 */
export const clientEntryPlugin = (names) => ({
  name: "bht-client-entry",
  renderChunk(code, info) {
    const name = basename(info.path, extname(info.path));
    let result;

    if (info.entryPoint && names.includes(name)) {
      result = { code: `${CLIENT_DIRECTIVE}\n${code}`, map: info.map };
    }

    return result;
  },
});
