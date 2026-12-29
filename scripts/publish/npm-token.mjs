import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/**
 * The npmjs token and where it comes from: `NPM_TOKEN` (taken at the start and
 * removed from the process), else the `//registry.npmjs.org/:_authToken` line
 * of `~/.npmrc`. Nothing here prints one, and nothing else in the run reads
 * one.
 */

/** The one variable the token is taken from; the safer source (README.md, "The token"). */
export const TOKEN_VARIABLE = "NPM_TOKEN";

/** What a run says when it finds no token: shown by a publish and by a staging run alike. */
export const NO_TOKEN_MESSAGE =
  "No npmjs token: set NPM_TOKEN, or run `npm login` so ~/.npmrc holds one.";

/** Whether an environment variable can carry an npm credential into a child process. */
const isCredentialVariable = (key) => {
  const lower = key.toLowerCase();
  return (
    key === TOKEN_VARIABLE ||
    lower === "node_auth_token" ||
    (/^(npm|pnpm)_config_/.test(lower) &&
      /authtoken|_auth$|_password$/.test(lower))
  );
};

/**
 * Reads `NPM_TOKEN` and removes it from the environment, together with every
 * other variable that can hold an npm credential (`NODE_AUTH_TOKEN`, and the
 * `npm_config_` or `pnpm_config_` variables that name an auth token, `_auth`
 * or a password), so no child process (git, pnpm, node) inherits one. The
 * publish step hands the token to pnpm only through a temporary npmrc.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | undefined}
 */
export const takeToken = (env = process.env) => {
  const token = env[TOKEN_VARIABLE];
  Object.keys(env)
    .filter(isCredentialVariable)
    .forEach((key) => delete env[key]);
  return token === "" ? undefined : token;
};

/**
 * The auth token an npmrc holds for one registry host, or undefined. A value
 * that names an environment variable (`${NPM_TOKEN}`) is not a token.
 *
 * @param {string} text npmrc contents
 * @param {string} host e.g. `registry.npmjs.org`
 * @returns {string | undefined}
 */
export const npmrcToken = (text, host) => {
  const key = `//${host}/:_authToken`;
  const value = text
    .split(/\r?\n/)
    .map((line) => line.split("="))
    .find(([name]) => name.trim() === key)
    ?.slice(1)
    .join("=")
    .trim();
  return value && !value.includes("${") ? value : undefined;
};

/**
 * The npmjs token for a publish: the one taken from the environment, else the
 * line of `~/.npmrc` for the registry's host.
 *
 * @param {string | undefined} envToken what `takeToken` returned
 * @param {string} registry the registry's URL
 * @returns {string | undefined}
 */
export const findToken = (envToken, registry) => {
  const userNpmrc = join(homedir(), ".npmrc");
  let token = envToken;
  if (!token && existsSync(userNpmrc)) {
    token = npmrcToken(readFileSync(userNpmrc, "utf8"), new URL(registry).host);
  }
  return token || undefined;
};
