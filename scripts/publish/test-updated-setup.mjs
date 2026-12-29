import { git, packageName, scenario, LONG_AGO } from "./test-support.mjs";
import { readdirSync } from "node:fs";

/** The scenario the `publish-updated` tests share: four packages, three of them with a version npm lacks. */

// The three versions npm lacks, in an order that is not the folder order: card needs button, button needs core.
export const CORE = packageName({ name: "core" });
export const BUTTON = packageName({ name: "button" });
export const CARD = packageName({ name: "card" });
export const BADGE = packageName({ name: "badge" });
export const PACKAGES = [
  { name: "badge", version: "1.0.0" },
  { name: "button", version: "1.1.0", dependencies: [CORE] },
  { name: "card", version: "2.0.0", dependencies: [BUTTON] },
  { name: "core", version: "1.0.0" },
];
// core was never published; button and card have older versions; badge is current.
export const PUBLISHED = {
  [BADGE]: { "1.0.0": LONG_AGO },
  [BUTTON]: { "1.0.0": LONG_AGO },
  [CARD]: { "1.9.0": LONG_AGO },
};
export const SHORT = (name) => name.split("/")[1];

const open = [];

/** A scenario of the shared packages; `options` replace its defaults. */
export const make = async (options = {}) => {
  const s = await scenario({
    packages: PACKAGES,
    published: PUBLISHED,
    ...options,
  });
  open.push(s);
  return s;
};

/** Closes every scenario `make` opened; give it to `after`. */
export const closeAll = () => Promise.all(open.map((s) => s.close()));

/** The session folders a run left in the scenario's temporary folder. */
export const leftovers = (s) =>
  readdirSync(s.tmp).filter((name) => name.startsWith("bht-publish-"));

/** The `pnpm publish` calls the stub saw. */
export const publishes = (s) =>
  s.stub.readCalls().filter((call) => call.args[0] === "publish");

/** `git status --porcelain` of the scenario's checkout. */
export const status = (s) => git(s.ws.root, "status", "--porcelain");
