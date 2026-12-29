import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  BUTTON,
  CARD,
  CHAIN,
  CORE,
  PUBLISHED,
  STAGE,
  calls,
  closeAll,
  make,
  pack,
  run,
  virtualClock,
} from "./test-stage-setup.mjs";
import { makeTar, packageTarball, replaceTarball } from "./test-tar.mjs";
import { gzipSync } from "node:zlib";

// What the stage job reads inside each tarball, the file it stages, and the exit of a run that found versions staged before it.
after(closeAll);

const packed = async () => {
  const s = await make({ packages: CHAIN, published: PUBLISHED });
  const clock = virtualClock(s);
  await pack(s, clock);
  return { s, clock };
};
const names = (s) => s.stub.readStaged().map((entry) => entry.name);
const manifestOf = (s) =>
  JSON.parse(
    readFileSync(join(s.ws.root, ".publish", "pack", "manifest.json"), "utf8"),
  );
const good = (s, change = {}) => ({
  name: CORE,
  version: "1.0.0",
  publishConfig: { registry: s.registry.url, access: "public" },
  ...change,
});
const raw = (entries) => makeTar(entries, gzipSync);
const json = (value) => JSON.stringify(value);

describe("the package.json inside each tarball", () => {
  const BAD = [
    [
      "a name that is not the manifest's",
      (s) => packageTarball(good(s, { name: "@evil/core" })),
      /says @evil\/core@1\.0\.0/,
    ],
    [
      "a version that is not the manifest's",
      (s) => packageTarball(good(s, { version: "9.9.9" })),
      /says .*@9\.9\.9/,
    ],
    [
      "a publishConfig tag",
      (s) =>
        packageTarball(
          good(s, { publishConfig: { access: "public", tag: "latest" } }),
        ),
      /publishConfig `tag`/,
    ],
    [
      "a publishConfig directory",
      (s) => packageTarball(good(s, { publishConfig: { directory: "dist" } })),
      /publishConfig `directory`/,
    ],
    [
      "a publishConfig provenance",
      (s) => packageTarball(good(s, { publishConfig: { provenance: true } })),
      /publishConfig `provenance`/,
    ],
    [
      "a foreign registry",
      (s) =>
        packageTarball(
          good(s, {
            publishConfig: { registry: "https://evil.test/", access: "public" },
          }),
        ),
      /publishConfig `registry`/,
    ],
    [
      "a restricted access",
      (s) =>
        packageTarball(good(s, { publishConfig: { access: "restricted" } })),
      /publishConfig `access`/,
    ],
    [
      "no package.json entry",
      () => raw([{ name: "package/index.js", content: "x" }]),
      /exactly one regular package\/package\.json \(it has 0\)/,
    ],
    [
      "two package.json entries",
      (s) =>
        raw([
          { name: "package/package.json", content: json(good(s)) },
          { name: "package/package.json", content: json(good(s)) },
        ]),
      /\(it has 2\)/,
    ],
    [
      "a package.json that is a symbolic link",
      (s) => raw([{ name: "package/package.json", content: "", type: "2" }]),
      /exactly one regular/,
    ],
    [
      "a package.json that is not JSON",
      () => raw([{ name: "package/package.json", content: "{" }]),
      /not valid JSON/,
    ],
    [
      "bytes that are not a tarball",
      () => Buffer.from("not gzip"),
      /cannot be read as a package/,
    ],
  ];
  BAD.forEach(([what, make_, message]) => {
    it(`stops before staging anything on ${what}`, async () => {
      const { s, clock } = await packed();
      replaceTarball(s.ws.root, CORE, make_(s));
      const { error } = await run(s, clock, STAGE);
      assert.match(error?.message ?? "", message);
      assert.match(error.message, new RegExp(CORE.replace("/", "\\/")));
      assert.equal(calls(s, "stage", "publish").length, 0);
    });
  });

  it("lets a good tarball through, with or without publishConfig", async () => {
    const { s, clock } = await packed();
    const bare = { name: CORE, version: "1.0.0" };
    replaceTarball(s.ws.root, CORE, packageTarball(bare));
    const { error } = await run(s, clock, STAGE);
    assert.equal(error, undefined);
    assert.deepEqual(names(s), [CORE, BUTTON, CARD]);
  });
});

describe("the file that is staged", () => {
  const leftover = (s) =>
    readdirSync(s.tmp).filter((n) => n.includes("tarball-"));

  it("is a file outside the pack folder, and its folder is gone afterwards", async () => {
    const { s, clock } = await packed();
    const { error } = await run(s, clock, STAGE);
    assert.equal(error, undefined);
    const packFolder = join(s.ws.root, ".publish", "pack");
    for (const call of calls(s, "stage", "publish")) {
      assert.equal(call.args[2].startsWith(packFolder), false);
      assert.ok(call.args[2].startsWith(s.tmp));
    }
    assert.deepEqual(leftover(s), []);
    assert.equal(manifestOf(s).packages.length, 3);
  });

  it("is removed when the staging fails", async () => {
    const { s, clock } = await packed();
    const { error } = await run(s, clock, STAGE, {
      env: { STUB_FAIL_PUBLISH: BUTTON },
    });
    assert.match(error?.message ?? "", /^Command failed: pnpm stage publish/);
    assert.deepEqual(leftover(s), []);
  });
});

describe("a version staged before the run", () => {
  const withPreset = async (preset) => {
    const { s, clock } = await packed();
    const entries = Object.fromEntries(
      manifestOf(s).packages.map((entry) => [entry.name, entry]),
    );
    const result = await run(s, clock, STAGE, {
      env: { STUB_STAGE_PRESET: JSON.stringify(preset(entries)) },
    });
    return { s, ...result };
  };

  it("with another digest ends the run as failed, after the rest is staged, with no 'Done' line", async () => {
    const { s, lines, error } = await withPreset((e) => [
      { name: CARD, version: "2.0.0", integrity: "sha512-other" },
      { name: BUTTON, version: "1.1.0", integrity: e[BUTTON].integrity },
    ]);
    assert.match(error?.message ?? "", /^Check or reject before approving: /);
    assert.ok(error.message.includes(CARD));
    assert.equal(error.message.includes(BUTTON), false);
    assert.deepEqual(names(s), [CORE]);
    assert.equal(
      lines.some((line) => line.startsWith("Done")),
      false,
    );
  });

  it("with no digest in the list ends the run as failed", async () => {
    const { error } = await withPreset(() => [
      { name: CARD, version: "2.0.0" },
    ]);
    assert.match(error?.message ?? "", /^Check or reject before approving: /);
  });

  it("with the digest of this run's build keeps the run a success", async () => {
    const { s, lines, error } = await withPreset((e) => [
      { name: CARD, version: "2.0.0", integrity: e[CARD].integrity },
    ]);
    assert.equal(error, undefined);
    assert.deepEqual(names(s), [CORE, BUTTON]);
    assert.ok(lines.some((line) => line.startsWith("Done: staged 2")));
  });
});
