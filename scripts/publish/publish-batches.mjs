/**
 * Pure helpers behind `publish-updated.mjs`. npmjs locks the account when too
 * many packages are published at once, first versions and updates alike, so a
 * large set of versions goes out in batches with a fixed gap between them.
 */

/**
 * The most package versions one batch may publish: new packages and updates
 * together. The one source of truth for the cap.
 */
export const MAX_PER_BATCH = 9;

/**
 * Seconds between two batches (10 minutes 20 seconds), counted from the newest
 * publish of any public package. Fixed: not configurable, not a flag.
 */
export const BATCH_GAP_SECONDS = 620;

const SECONDS_PER_MINUTE = 60;
const MS_PER_SECOND = 1000;

/**
 * Splits a list into consecutive groups.
 *
 * @param {string[]} items
 * @param {number} size a positive integer
 * @returns {string[][]}
 */
export const toBatches = (items, size = MAX_PER_BATCH) => {
  if (!Number.isInteger(size) || size < 1) {
    throw new Error(`Batch size must be a positive integer, got ${size}.`);
  }
  const batches = [];
  for (let start = 0; start < items.length; start += size) {
    batches.push(items.slice(start, start + size));
  }
  return batches;
};

/**
 * Orders names so every name comes after the names it depends on (only
 * dependencies inside the list count). Ties keep the input order. A cycle
 * throws, naming the packages in it.
 *
 * @param {string[]} names
 * @param {(name: string) => string[]} dependenciesOf
 * @returns {string[]}
 */
export const orderByDependencies = (names, dependenciesOf) => {
  const inSet = new Set(names);
  const pending = new Map(
    names.map((name) => [
      name,
      new Set(
        dependenciesOf(name).filter((dep) => inSet.has(dep) && dep !== name),
      ),
    ]),
  );
  const ordered = [];
  while (pending.size > 0) {
    const ready = [...pending.keys()].filter(
      (name) => pending.get(name).size === 0,
    );
    if (ready.length === 0) {
      throw new Error(
        `Dependency cycle among the packages to publish: ${[...pending.keys()].join(", ")}.`,
      );
    }
    const next = ready[0];
    pending.delete(next);
    pending.forEach((deps) => deps.delete(next));
    ordered.push(next);
  }
  return ordered;
};

/**
 * Seconds after the start at which each batch begins to publish, assuming the
 * publishing itself takes no time.
 *
 * @param {number} batchCount
 * @param {number} [gapSeconds]
 * @returns {number[]}
 */
export const scheduleOffsets = (batchCount, gapSeconds = BATCH_GAP_SECONDS) =>
  Array.from({ length: batchCount }, (_, index) => index * gapSeconds);

/**
 * The names a manifest needs installed: dependencies, peer and optional
 * dependencies (not devDependencies, which a consumer never installs).
 *
 * @param {{ dependencies?: object, peerDependencies?: object, optionalDependencies?: object }} manifest
 * @returns {string[]}
 */
export const installDependencies = (manifest) => [
  ...Object.keys(manifest.dependencies ?? {}),
  ...Object.keys(manifest.peerDependencies ?? {}),
  ...Object.keys(manifest.optionalDependencies ?? {}),
];

/**
 * The packages a build needs for the given ones: those packages and every
 * workspace package they depend on, by any dependency field (a build reads
 * its devDependencies too), transitively.
 *
 * @param {string[]} names
 * @param {Map<string, object>} manifests every workspace package by name
 * @returns {string[]} each name once, in first-found order
 */
export const buildClosure = (names, manifests) => {
  const found = new Set();
  const visit = (name) => {
    const manifest = manifests.get(name);
    if (!found.has(name) && manifest !== undefined) {
      found.add(name);
      [
        "dependencies",
        "devDependencies",
        "peerDependencies",
        "optionalDependencies",
      ].forEach((field) => Object.keys(manifest[field] ?? {}).forEach(visit));
    }
  };
  names.forEach(visit);
  return [...found];
};

/** `m:ss` for a number of seconds, for the schedule printout. */
export const formatDuration = (seconds) =>
  `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")}`;

/**
 * Seconds still to wait before a new batch may publish: the gap counted from
 * the newest publish (any version of any public package, whoever published
 * it). 0 when nothing was ever published or the gap has passed.
 *
 * @param {number | null} newestPublishMs epoch ms, or null
 * @param {number} nowMs epoch ms
 * @param {number} [gapSeconds]
 * @returns {number}
 */
export const waitSeconds = (
  newestPublishMs,
  nowMs,
  gapSeconds = BATCH_GAP_SECONDS,
) =>
  newestPublishMs === null
    ? 0
    : Math.max(
        0,
        Math.ceil(
          (newestPublishMs + gapSeconds * MS_PER_SECOND - nowMs) /
            MS_PER_SECOND,
        ),
      );

/**
 * Fails closed: a package whose registry answer is neither 404 nor 2xx may be
 * new or not, so nothing is decided or published until it is known.
 *
 * @param {{ name: string, status: number }[]} unknown
 */
export const assertNoUnknown = (unknown) => {
  if (unknown.length > 0) {
    throw new Error(
      `The registry gave no clear answer for: ${unknown.map((u) => `${u.name} (${u.status})`).join(", ")}. Try again later.`,
    );
  }
};

/**
 * The batches to publish and when each starts, in seconds from now: the first
 * waits for the gap since the newest publish, each next one a full gap.
 *
 * @param {string[]} ordered versions to publish, dependencies first
 * @param {number} size
 * @param {number | null} newestPublishMs
 * @param {number} nowMs
 * @returns {{ firstWaitSeconds: number, batches: { names: string[], startSeconds: number }[] }}
 */
export const planBatches = (ordered, size, newestPublishMs, nowMs) => {
  const firstWaitSeconds = waitSeconds(newestPublishMs, nowMs);
  const groups = toBatches(ordered, size);
  const offsets = scheduleOffsets(groups.length);
  return {
    firstWaitSeconds,
    batches: groups.map((names, index) => ({
      names,
      startSeconds: firstWaitSeconds + offsets[index],
    })),
  };
};

/**
 * The plan as printed, by a dry run and before a real one: a headline, then
 * one line per batch with each `name@version` and "(new)" for a first
 * version.
 *
 * @param {{ firstWaitSeconds: number, batches: { names: string[], startSeconds: number }[] }} plan
 * @param {{ size: number, versionOf: (name: string) => string, isNew: (name: string) => boolean, verb?: string }} details `verb` is "publish", or "stage" in a staging run
 * @returns {string[]}
 */
export const describePlan = (
  plan,
  { size, versionOf, isNew, verb = "publish" },
) => {
  const names = plan.batches.flatMap((batch) => batch.names);
  const newCount = names.filter(isNew).length;
  return [
    `${names.length} version(s) to ${verb} (${newCount} new package(s), ${names.length - newCount} update(s)), ${plan.batches.length} batch(es) of up to ${size} (cap ${MAX_PER_BATCH}), at least ${BATCH_GAP_SECONDS} s apart (${formatDuration(plan.firstWaitSeconds)} to wait before the first)${names.length === 0 ? "." : ":"}`,
    ...plan.batches.map(
      (batch, index) =>
        `  batch ${index + 1} at +${formatDuration(batch.startSeconds)}: ${batch.names
          .map(
            (name) =>
              `${name}@${versionOf(name)}${isNew(name) ? " (new)" : ""}`,
          )
          .join(", ")}`,
    ),
  ];
};
