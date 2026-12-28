import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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
const isPublish = args[0] === "publish";
if (isPublish) {
  const manifest = JSON.parse(read(path.join(process.cwd(), "package.json")));
  entry.name = manifest.name;
  entry.version = manifest.version;
  entry.description = manifest.description ?? null;
  entry.homepage = manifest.homepage ?? null;
  entry.readme = read(path.join(process.cwd(), "README.md"));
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
if (isPublish) {
  const wait = Number(process.env.STUB_PUBLISH_DELAY_MS || 0);
  if (wait > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, wait);
  if (process.env.STUB_FAIL_PUBLISH === entry.name) {
    console.error("stub pnpm: publish failed");
    process.exit(1);
  }
  fs.appendFileSync(
    process.env.STUB_PUBLISHED,
    JSON.stringify({ name: entry.name, version: entry.version, at: Date.now() }) + "\\n",
  );
}
`;

/**
 * A `pnpm` stub on `PATH`. It appends one JSON line per call to `calls`
 * (arguments, directory, the whole environment, the npm config file it was
 * pointed at and that file's text) and, for `publish`, one line to
 * `published`, which the stub registry then serves.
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
    readCalls: () => read(calls),
    readPublished: () => read(published),
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      STUB_LOG: calls,
      STUB_PUBLISHED: published,
    },
  };
};
