import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonFile } from "./safe-files.mjs";

/**
 * The one place the docs site's URL is decided. `BHT_DOCS_SITE_URL` (optional) wins
 * over `registry.config.json#site.url`, so a fork or a staging deploy sets its
 * own address without editing the committed config. Every reader of the site
 * URL goes through `siteUrl()`; nothing else reads either source.
 */
export const SITE_URL_VARIABLE = "BHT_DOCS_SITE_URL";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const TRAILING_SLASHES = /\/+$/;

/** `registry.config.json` as parsed JSON. */
const readConfig = () => readJsonFile(ROOT, join(ROOT, "registry.config.json"));

/** What a message calls the committed config's address. */
const CONFIG_SOURCE = "registry.config.json site.url";

/**
 * Checks one site address, from the variable or from the config: an absolute
 * https URL with no credentials, query or fragment (a package path is
 * appended to it), trailing slash removed. Both sources get the same check,
 * because a committed config is as free to carry a bad address as a variable.
 *
 * @param {string} value the trimmed, non-empty value
 * @param {string} source what the message names: the variable or the config key
 * @returns {string} the URL without a trailing slash
 * @throws {Error} naming the source when the value is not acceptable
 */
const validateUrl = (value, source) => {
  const fail = (reason) =>
    new Error(
      `${source} must be an absolute https:// URL (${reason}); got "${value}".`,
    );
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw fail("not a URL");
  }
  if (parsed.protocol !== "https:") throw fail("not https");
  if (!parsed.hostname) throw fail("no host");
  if (parsed.username || parsed.password) throw fail("no credentials");
  if (parsed.search || parsed.hash) throw fail("no query or fragment");
  return value.replace(TRAILING_SLASHES, "");
};

/**
 * Where the docs site is served: `BHT_DOCS_SITE_URL` when set (trimmed; blank counts
 * as unset), else `registry.config.json#site.url`, else null. Never required.
 *
 * @param {{ env?: Record<string, string | undefined>, config?: { site?: { url?: string } } }} [options]
 *   overrides for tests; default to `process.env` and the repo's config file
 * @returns {string | null} the URL without a trailing slash, or null when neither source is set
 * @throws {Error} when `BHT_DOCS_SITE_URL` or the config's `site.url` is not an acceptable address (the build or publish stops)
 */
export const siteUrl = ({ env = process.env, config } = {}) => {
  const fromEnv = env[SITE_URL_VARIABLE]?.trim();
  const fromConfig = fromEnv
    ? undefined
    : (config ?? readConfig()).site?.url?.trim();
  let result = null;
  if (fromEnv) {
    result = validateUrl(fromEnv, SITE_URL_VARIABLE);
  } else if (fromConfig) {
    result = validateUrl(fromConfig, CONFIG_SOURCE);
  }
  return result;
};

/**
 * The docs page for a package: the site URL plus `<scope>/<category>/<name>`.
 *
 * @param {string | null} docsPath the package's address on the site, `<scope>/<category>/<name>`
 *   (`docsPathOf` in package-dirs.mjs); null for a package that has no page
 * @param {Parameters<typeof siteUrl>[0]} [options] passed to `siteUrl`
 * @returns {string | null} null when no site URL is set or the package has no page
 */
export const docsUrl = (docsPath, options) => {
  const base = siteUrl(options);
  return base && docsPath ? `${base}/${docsPath}` : null;
};
