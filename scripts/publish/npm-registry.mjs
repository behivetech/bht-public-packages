import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { packumentUrl, publicPackageNames } from "./first-versions.mjs";
import { workspacePackageDirs } from "./package-dirs.mjs";
import { isPublishedFolder } from "./publish-scope.mjs";

/**
 * Runs `task` over `items` with at most `limit` in flight; results keep the
 * input order.
 *
 * @template T, R
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T) => Promise<R>} task
 * @returns {Promise<R[]>}
 */
export const mapLimit = async (items, limit, task) => {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await task(items[index]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
};

/**
 * The newest publish among packuments' `time` objects, as epoch ms (null when
 * there is none). Every key but `modified` is a publish (`created` is the
 * first version's); `modified` also moves on a dist-tag or deprecation.
 *
 * @param {(Record<string, string> | undefined)[]} times packument `time` fields
 * @returns {number | null}
 */
export const newestPublish = (times) => {
  const stamps = times
    .flatMap((time) =>
      Object.entries(time ?? {})
        .filter(([key]) => key !== "modified")
        .map(([, value]) => Date.parse(value)),
    )
    .filter((stamp) => !Number.isNaN(stamp));
  return stamps.length === 0 ? null : Math.max(...stamps);
};

/**
 * Where a package's local version stands on the registry: "new" (the package
 * was never published, 404), "update" (the package exists, this version does
 * not), "published", or "unknown" (any other status: never guessed at).
 *
 * @param {number} status HTTP status of the packument request
 * @param {{ versions?: object } | undefined} packument the body of a 2xx
 * @param {string} version the local version
 * @returns {"new" | "update" | "published" | "unknown"}
 */
export const versionState = (status, packument, version) => {
  if (status === 404) return "new";
  if (status < 200 || status >= 300) return "unknown";
  return Object.hasOwn(packument?.versions ?? {}, version)
    ? "published"
    : "update";
};

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

/**
 * The public registry and every public workspace package, read from disk.
 *
 * Only a package under `packages/` can be public, whatever its own manifest
 * says: `names` leaves out the rest. `dirs` and `manifests` still hold every
 * package of `packages/` and `packages-local/`, because a published package's
 * dependencies are ordered and built from them; nothing publishes a name that
 * is not in `names`.
 *
 * @param {string} root repository root
 * @returns {{ registry: string, names: string[], dirs: Map<string, string>, manifests: Map<string, object> }}
 */
export const loadPublicPackages = (root) => {
  const config = readJson(join(root, "registry.config.json"));
  const registry = config.npmRegistry ?? "https://registry.npmjs.org";
  const dirs = new Map();
  const manifests = new Map();
  const published = [];
  workspacePackageDirs(root).forEach((dir) => {
    const manifest = readJson(join(dir, "package.json"));
    dirs.set(manifest.name, dir);
    manifests.set(manifest.name, manifest);
    if (isPublishedFolder(relative(root, dir))) published.push(manifest);
  });
  const names = publicPackageNames(published, registry);
  return { registry, names, dirs, manifests };
};

/** Packument questions in flight at once. */
const QUERY_CONCURRENCY = 8;
/** Give up on one registry request after this long. */
export const REQUEST_TIMEOUT_MS = 15_000;

/** The full packument (with `versions` and `time`), past any cache. */
const fetchPackument = (registry, name, timeoutMs = REQUEST_TIMEOUT_MS) =>
  fetch(`${packumentUrl(registry, name)}?t=${Date.now()}`, {
    signal: AbortSignal.timeout(timeoutMs),
  });

/**
 * One round of registry questions, at most 8 at a time: which public
 * packages' local versions are not on the registry yet (`unpublished`: the
 * never-published ones in `missing` plus the updates), which are, which
 * answers are unclear (neither 404 nor 2xx, never guessed at) and when the
 * newest version of any of them was published.
 *
 * @param {string} registry
 * @param {string[]} names
 * @param {(name: string) => string} versionOf the local version of a package
 * @returns {Promise<{ unpublished: string[], missing: string[], published: string[], unknown: { name: string, status: number | string }[], newestPublishMs: number | null }>}
 */
export const inspectPackages = async (
  registry,
  names,
  versionOf,
  timeoutMs = REQUEST_TIMEOUT_MS,
) => {
  const answers = await mapLimit(names, QUERY_CONCURRENCY, async (name) => {
    try {
      const res = await fetchPackument(registry, name, timeoutMs);
      const ok = res.status >= 200 && res.status < 300;
      const packument = ok ? await res.json() : undefined;
      const state = versionState(res.status, packument, versionOf(name));
      return { name, state, status: res.status, time: packument?.time };
    } catch (error) {
      // No answer is not "not published": it is unknown, and stops the run.
      const status = error?.name === "TimeoutError" ? "timeout" : "no answer";
      return { name, state: "unknown", status, time: undefined };
    }
  });
  const named = (...states) =>
    answers.filter((a) => states.includes(a.state)).map((a) => a.name);
  return {
    unpublished: named("new", "update"),
    missing: named("new"),
    published: named("published"),
    unknown: answers
      .filter((a) => a.state === "unknown")
      .map(({ name, status }) => ({ name, status })),
    newestPublishMs: newestPublish(answers.map((a) => a.time)),
  };
};

/**
 * How long to wait for npm to serve a version it accepted. npm has taken
 * about four minutes to list the first version of a new package, so a shorter
 * wait would stop a healthy run.
 */
export const SERVED_TIMEOUT_SECONDS = 900;
/** Seconds between two questions while waiting for a version to be served. */
const SERVED_POLL_SECONDS = 10;
/** How often the wait says it is still waiting. */
const SERVED_PROGRESS_SECONDS = 60;
const MS_PER_SECOND = 1_000;

/**
 * One answer to "is this version served?". A request that fails (a timeout, a
 * dropped connection) counts as "not yet"; `problem` says what came back
 * instead of the version, for the error a wait that gives up ends with.
 *
 * @returns {Promise<{ served: boolean, problem?: string }>}
 */
const askServed = async (ask, registry, name, version) => {
  let answer = { served: false, problem: "the version is not listed" };
  try {
    const res = await ask(registry, name);
    const ok = res.status >= 200 && res.status < 300;
    const packument = ok ? await res.json() : undefined;
    const state = versionState(res.status, packument, version);
    if (state === "published") answer = { served: true };
    else if (state === "unknown") answer.problem = `HTTP ${res.status}`;
  } catch (error) {
    answer.problem = `the request failed (${error?.name ?? "Error"})`;
  }
  return answer;
};

/**
 * Waits until the registry serves this version, so nothing later sees a cached
 * answer and publishes it again; throws after `SERVED_TIMEOUT_SECONDS` rather
 * than let a later survey republish it. A failed request does not end the
 * wait: the version is asked for again until the deadline.
 *
 * @param {string} registry
 * @param {string} name
 * @param {string} version
 * @param {object} [overrides] Replaced in tests.
 * @param {number} [overrides.timeoutMs] How long to wait for one answer.
 * @param {(registry: string, name: string) => Promise<Response>} [overrides.ask] One packument request.
 * @param {(ms: number) => Promise<void>} [overrides.sleep]
 * @param {() => number} [overrides.now] Milliseconds, as `Date.now`.
 * @param {(line: string) => void} [overrides.log] Progress lines, about one a minute.
 */
export const waitUntilServed = async (
  registry,
  name,
  version,
  {
    timeoutMs = REQUEST_TIMEOUT_MS,
    ask = (url, packageName) => fetchPackument(url, packageName, timeoutMs),
    sleep = (ms) => new Promise((done) => setTimeout(done, ms)),
    now = Date.now,
    log = (line) => console.log(line),
  } = {},
) => {
  const start = now();
  const deadline = start + SERVED_TIMEOUT_SECONDS * MS_PER_SECOND;
  let nextProgress = start + SERVED_PROGRESS_SECONDS * MS_PER_SECOND;
  let answer = await askServed(ask, registry, name, version);
  while (!answer.served) {
    if (now() >= deadline) {
      // Stop rather than go on: the next survey would see the version as
      // missing and publish it again, which npm refuses.
      throw new Error(
        `${name}@${version}: published, but npm has not served it after ${SERVED_TIMEOUT_SECONDS} s (last answer: ${answer.problem}). Wait a few minutes, then run the command again; it skips what is already out.`,
      );
    }
    await sleep(SERVED_POLL_SECONDS * MS_PER_SECOND);
    if (now() >= nextProgress) {
      log(
        `Waiting for npm to serve ${name}@${version}: ${Math.round((now() - start) / MS_PER_SECOND)} s of ${SERVED_TIMEOUT_SECONDS} s.`,
      );
      nextProgress += SERVED_PROGRESS_SECONDS * MS_PER_SECOND;
    }
    answer = await askServed(ask, registry, name, version);
  }
};
