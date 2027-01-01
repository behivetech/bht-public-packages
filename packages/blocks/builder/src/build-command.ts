import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** The command text each package manager runs the `block:build` script with, as a header names it. */
const COMMANDS: Readonly<Record<string, string>> = {
  pnpm: "`pnpm block:build`",
  npm: "`npm run block:build`",
  yarn: "`yarn block:build`",
  bun: "`bun run block:build`",
};

/** The lockfiles that name a package manager, in the order they are tried inside one folder. */
const LOCKFILES: readonly (readonly [string, string])[] = [
  ["pnpm-lock.yaml", "pnpm"],
  ["package-lock.json", "npm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
];

/** What the header says when the repo names no package manager anywhere in its committed files. */
const NEUTRAL = "the `block:build` script";

/** The package manager the `packageManager` field of `folder`'s `package.json` names (`pnpm@12.18.0` is `pnpm`), if it names one the builder knows. */
const declaredIn = (folder: string): string | undefined => {
  const manifest = join(folder, "package.json");

  if (!existsSync(manifest)) {
    return undefined;
  }
  try {
    const field = (
      JSON.parse(readFileSync(manifest, "utf8")) as {
        packageManager?: unknown;
      }
    ).packageManager;
    const name = typeof field === "string" ? field.split("@")[0] : undefined;

    return name !== undefined && name in COMMANDS ? name : undefined;
  } catch {
    return undefined;
  }
};

/** The package manager the lockfiles of `folder` name: one, or `undefined` when there is none or several managers' lockfiles (`bun.lock` with `bun.lockb` is still bun). */
const lockedIn = (folder: string): string | undefined => {
  const managers = new Set(
    LOCKFILES.filter(([lockfile]) => existsSync(join(folder, lockfile))).map(
      ([, manager]) => manager,
    ),
  );

  return managers.size === 1 ? [...managers][0] : undefined;
};

/** Whether `folder` holds lockfiles of more than one package manager. */
const isAmbiguous = (folder: string): boolean =>
  new Set(
    LOCKFILES.filter(([lockfile]) => existsSync(join(folder, lockfile))).map(
      ([, manager]) => manager,
    ),
  ).size > 1;

/**
 * What a generated file's header tells a person to run to rebuild it, for the repo that holds `file`.
 * One walk up from the block's folder: in each folder the `packageManager` field of its `package.json`
 * wins, else its lockfile, and the nearest folder that has either decides. A folder with the lockfiles of
 * several managers and no field decides nothing: the header says "the `block:build` script". The walk
 * stops after the folder that holds `.git` (the repo root), so nothing above the checkout can change a
 * header and `block check` gives the same answer wherever the repo sits. Nothing is asked of the machine's installed tools.
 */
export const buildCommandFor = (file: string): string => {
  let dir = dirname(file);

  for (;;) {
    const manager = declaredIn(dir) ?? lockedIn(dir);

    if (manager !== undefined) {
      return COMMANDS[manager] as string;
    }
    if (isAmbiguous(dir) || existsSync(join(dir, ".git"))) {
      return NEUTRAL;
    }
    if (dirname(dir) === dir) {
      return NEUTRAL;
    }
    dir = dirname(dir);
  }
};
