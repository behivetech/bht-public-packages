import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeTar } from "./test-tar.mjs";
import { tempDir } from "./test-temp.mjs";

/** A `pnpm` stub for the publish tests; see `installPnpmStub`. */

const PNPM_STUB = `#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const args = process.argv.slice(2);
const log = process.env.STUB_LOG;
const userconfig = process.env.npm_config_userconfig;
const read = (file) => {
  try { return fs.readFileSync(file, "utf8"); } catch { return null; }
};
const entry = {
  args,
  cwd: process.cwd(),
  env: process.env,
  userconfig,
  npmrc: userconfig ? read(userconfig) : null,
  at: Date.now(),
};
const isStage = args[0] === "stage";
const isStagePublish = isStage && args[1] === "publish";
const isPublish = args[0] === "publish" || isStagePublish;
const makeTar = ${makeTar.toString()};
// The entries of a gzipped tar as { name: text }.
const readTar = (file) => {
  const tar = require("node:zlib").gunzipSync(fs.readFileSync(file));
  const found = {};
  for (let at = 0; at + 512 <= tar.length; ) {
    const name = tar.toString("utf8", at, at + 100).split("\\0")[0];
    if (name === "") break;
    const size = parseInt(tar.toString("utf8", at + 124, at + 136), 8);
    found[name] = tar.toString("utf8", at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return found;
};
const sriOf = (file) =>
  "sha512-" + require("node:crypto").createHash("sha512").update(fs.readFileSync(file)).digest("base64");
if (args[0] === "pack") {
  // A real gzipped tarball: the package's manifest and README as the pack found them.
  const manifest = JSON.parse(read(path.join(process.cwd(), "package.json")));
  const out = args[args.indexOf("--out") + 1];
  entry.out = out;
  entry.description = manifest.description ?? null;
  fs.writeFileSync(out, makeTar([
    { name: "package/package.json", content: JSON.stringify({
      name: manifest.name,
      version: manifest.version,
      description: manifest.description ?? null,
      homepage: manifest.homepage ?? null,
      publishConfig: manifest.publishConfig,
    }) },
    { name: "package/README.md", content: read(path.join(process.cwd(), "README.md")) ?? "" },
  ], require("node:zlib").gzipSync));
}
if (isPublish) {
  // A staged tarball carries its own manifest; a publish reads the package folder.
  entry.tarball = isStagePublish ? args[2] : null;
  const packed = isStagePublish ? readTar(args[2]) : null;
  const manifest = JSON.parse(isStagePublish ? packed["package/package.json"] : read(path.join(process.cwd(), "package.json")));
  entry.name = manifest.name;
  entry.version = manifest.version;
  entry.description = manifest.description ?? null;
  entry.homepage = manifest.homepage ?? null;
  entry.readme = isStagePublish ? packed["package/README.md"] : read(path.join(process.cwd(), "README.md"));
  entry.integrity = isStagePublish ? sriOf(args[2]) : null;
}
if (args.includes("build")) {
  const dists = [];
  for (const category of fs.readdirSync("packages")) {
    for (const name of fs.readdirSync(path.join("packages", category))) {
      const dist = path.join("packages", category, name, "dist");
      if (fs.existsSync(dist)) dists.push(dist);
    }
  }
  entry.distBefore = dists;
}
fs.appendFileSync(log, JSON.stringify(entry) + "\\n");
if (isStage && args[1] === "list") {
  if (process.env.STUB_STAGE_LIST_FAIL) {
    console.error("stub pnpm: stage list failed");
    process.exit(1);
  }
  const staged = read(process.env.STUB_STAGED).split("\\n").filter(Boolean).map((line) => JSON.parse(line));
  const preset = JSON.parse(process.env.STUB_STAGE_PRESET || "[]");
  console.log(process.env.STUB_STAGE_LIST_RAW ?? JSON.stringify([...preset, ...staged]));
  process.exit(0);
}
if (isPublish) {
  const wait = Number(process.env.STUB_PUBLISH_DELAY_MS || 0);
  if (wait > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, wait);
  if (process.env.STUB_FAIL_PUBLISH === entry.name) {
    console.error("stub pnpm: publish failed");
    process.exit(1);
  }
  const target = isStage ? process.env.STUB_STAGED : process.env.STUB_PUBLISHED;
  fs.appendFileSync(
    target,
    JSON.stringify({ name: entry.name, version: entry.version, integrity: entry.integrity ?? undefined, at: Date.now(), stagedAt: process.env.STUB_STAGE_NO_TIME ? undefined : new Date().toISOString() }) + "\\n",
  );
  // Somebody else stages a version right after this one: { after: name, entry: {...} }.
  const also = JSON.parse(process.env.STUB_STAGE_ALSO || "null");
  if (isStage && also && also.after === entry.name) {
    fs.appendFileSync(target, JSON.stringify(also.entry) + "\\n");
  }
}
`;

/**
 * A `pnpm` stub on `PATH`. It appends one JSON line per call to `calls`
 * (arguments, directory, the whole environment, the npm config file it was
 * pointed at and that file's text) and, for `publish`, one line to
 * `published`, which the stub registry then serves. `pnpm stage publish`
 * writes to `staged` instead, which `pnpm stage list` prints as JSON with
 * what `STUB_STAGE_PRESET` (a JSON list) already holds; `STUB_STAGE_LIST_RAW`
 * replaces the printed text, `STUB_STAGE_LIST_FAIL` makes the list fail and
 * `STUB_STAGE_NO_TIME` leaves the staging time out of what it records and
 * `STUB_STAGE_ALSO` (`{ "after": name, "entry": {...} }`) has somebody else
 * stage `entry` right after `name`.
 * `pnpm pack --out FILE` writes a real gzipped tarball (package.json and
 * README.md); `pnpm stage publish FILE` reads it back and records its
 * integrity, so a later run can compare.
 */
export const installPnpmStub = () => {
  const dir = tempDir("publish-stub-");
  const bin = join(dir, "bin");
  mkdirSync(bin);
  const file = join(bin, "pnpm");
  writeFileSync(file, PNPM_STUB);
  chmodSync(file, 0o755);
  const calls = join(dir, "calls.jsonl");
  const published = join(dir, "published.jsonl");
  const staged = join(dir, "staged.jsonl");
  writeFileSync(staged, "");
  writeFileSync(calls, "");
  writeFileSync(published, "");
  const read = (path) =>
    readFileSync(path, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  return {
    bin,
    calls,
    published,
    staged,
    readStaged: () => read(staged),
    readCalls: () => read(calls),
    readPublished: () => read(published),
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      STUB_LOG: calls,
      STUB_PUBLISHED: published,
      STUB_STAGED: staged,
    },
  };
};
