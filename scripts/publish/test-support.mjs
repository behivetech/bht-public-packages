import { execFileSync, spawn } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * What the publish tests build their world from: a temporary workspace (a git
 * checkout with a local bare origin and a few fake packages), a stub npm
 * registry on a local port, and a `pnpm` stub on `PATH` that records what it
 * is asked to do. Nothing here touches a real registry, a real token or the
 * real checkout. Not a test file: `node --test scripts/publish/*.test.mjs`
 * does not run it.
 */

const HERE = import.meta.dirname;
const SKIPPED = new Set(["test-support.mjs"]);
export const SCOPE = "acme";
export const TOKEN = "npm_FAKE_token_for_tests_0123456789";

const cleanups = [];
process.on("exit", () => {
  cleanups.forEach((path) => rmSync(path, { recursive: true, force: true }));
});

/** A temporary folder that is removed when the test process ends. */
export const tempDir = (prefix) => {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  cleanups.push(dir);
  return dir;
};

/** The scripts a workspace carries: every module of this folder except the tests and this file. */
const scriptFiles = () =>
  readdirSync(HERE).filter(
    (file) =>
      file.endsWith(".mjs") &&
      !file.endsWith(".test.mjs") &&
      !SKIPPED.has(file),
  );

/** Copies the publish scripts and the stand-in layout module into a workspace root. */
const copyScripts = (root) => {
  mkdirSync(join(root, "scripts", "publish"), { recursive: true });
  mkdirSync(join(root, "scripts", "lib"), { recursive: true });
  scriptFiles().forEach((file) =>
    copyFileSync(join(HERE, file), join(root, "scripts", "publish", file)),
  );
  copyFileSync(
    join(HERE, "fixtures", "layout.mjs"),
    join(root, "scripts", "lib", "layout.mjs"),
  );
};

let sharedRoot;

/**
 * Imports one publish module from a scratch copy of the scripts that sits
 * beside a stand-in `scripts/lib/layout.mjs`, so a module that needs the
 * layout loads before the repository has the real one.
 *
 * @param {string} file e.g. `package-dirs.mjs`
 */
export const loadModule = async (file) => {
  if (sharedRoot === undefined) {
    sharedRoot = tempDir("publish-modules-");
    copyScripts(sharedRoot);
  }
  return import(
    pathToFileURL(join(sharedRoot, "scripts", "publish", file)).href
  );
};

/** Imports a module from a workspace's own copy of the scripts, so its root is that workspace. */
export const importFromWorkspace = (ws, file) =>
  import(pathToFileURL(join(ws.root, "scripts", "publish", file)).href);

/** Environment that keeps git away from the maintainer's own configuration. */
export const gitEnv = () => ({
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.test",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.test",
});

/** Runs git in a folder and returns its trimmed output. */
export const git = (cwd, ...args) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...gitEnv() },
  }).trim();

const writeJson = (file, data) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
};

/**
 * A package of a workspace: `@acme/<category>.<name>` in
 * `packages/<category>/<name>`.
 *
 * @typedef {{ category?: string, name: string, version?: string, dependencies?: string[], isPrivate?: boolean }} FakePackage
 */
export const packageName = ({ category = "atoms", name }) =>
  `@${SCOPE}/${category}.${name}`;

const writePackage = (root, registry, fake) => {
  const {
    category = "atoms",
    name,
    version = "1.0.0",
    dependencies = [],
  } = fake;
  const dir = join(root, "packages", category, name);
  writeJson(join(dir, "package.json"), {
    name: packageName(fake),
    version,
    license: "MIT",
    private: fake.isPrivate === true,
    dependencies: Object.fromEntries(
      dependencies.map((dep) => [dep, "workspace:*"]),
    ),
    repository: { type: "git", url: "https://example.test/repo.git" },
    publishConfig: { registry, access: "public" },
  });
  writeFileSync(
    join(dir, "README.md"),
    `# ${name}\n\nThe ${name} component, for tests.\n\n## Usage\n\nUse it.\n`,
  );
  return dir;
};

/**
 * A temporary workspace: a checkout on `main` with a bare local origin,
 * `registry.config.json`, the publish scripts and the given packages, all
 * committed and pushed.
 *
 * @param {{ packages: FakePackage[], registry: string }} options
 */
export const makeWorkspace = ({ packages, registry }) => {
  const base = tempDir("publish-ws-");
  const root = join(base, "work");
  const origin = join(base, "origin.git");
  mkdirSync(root);
  execFileSync(
    "git",
    ["init", "--quiet", "--bare", "--initial-branch=main", origin],
    {
      env: { ...process.env, ...gitEnv() },
    },
  );
  git(root, "init", "--quiet", "--initial-branch=main");
  git(root, "remote", "add", "origin", origin);
  writeJson(join(root, "package.json"), {
    name: "fixture-root",
    private: true,
    scripts: { "publish:updated": "node scripts/publish/publish-updated.mjs" },
  });
  writeFileSync(
    join(root, "pnpm-workspace.yaml"),
    'packages:\n  - "packages/*/*"\n',
  );
  writeJson(join(root, "registry.config.json"), {
    scope: SCOPE,
    npmRegistry: registry,
    site: { url: "https://docs.example.test" },
  });
  writeFileSync(
    join(root, ".gitignore"),
    "node_modules\ndist\n.publish/\n.npmrc\n",
  );
  copyScripts(root);
  const dirs = new Map(
    packages.map((fake) => [
      packageName(fake),
      writePackage(root, registry, fake),
    ]),
  );
  git(root, "add", "-A");
  git(root, "commit", "--quiet", "-m", "fixture");
  git(root, "push", "--quiet", "-u", "origin", "main");
  return { base, root, origin, dirs, registry };
};

/** Commits everything and pushes `main`, as a maintainer would before a run. */
export const commitAll = (ws, message) => {
  git(ws.root, "add", "-A");
  git(ws.root, "commit", "--quiet", "-m", message);
  git(ws.root, "push", "--quiet", "origin", "main");
};

/**
 * A stub npm registry on a local port. It serves `GET /<name>` with a
 * packument (`versions`, `time`) from `state.packages`, plus whatever the
 * `pnpm` stub reports as published (read from its file at each request, so
 * the test process can keep serving while a child runs).
 *
 * @param {{ packages?: Record<string, Record<string, string>>, failures?: Record<string, number | "hang">, publishedFile?: string }} state
 *   `packages`: name → version → ISO publish time. `failures`: name → HTTP status, or "hang" to never answer.
 */
export const startRegistry = async (state = {}) => {
  const { packages = {}, failures = {}, publishedFile } = state;
  const requests = [];
  const sockets = new Set();
  const published = () =>
    publishedFile && existsSync(publishedFile)
      ? readFileSync(publishedFile, "utf8")
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line))
      : [];
  const server = createServer((req, res) => {
    const name = decodeURIComponent(
      new URL(req.url, "http://x").pathname.slice(1),
    );
    requests.push(name);
    if (failures[name] === "hang") return;
    if (failures[name] !== undefined) {
      res.statusCode = failures[name];
      res.end("{}");
      return;
    }
    const versions = { ...(packages[name] ?? {}) };
    published()
      .filter((entry) => entry.name === name)
      .forEach((entry) => {
        versions[entry.version] = new Date(entry.at).toISOString();
      });
    if (Object.keys(versions).length === 0) {
      res.statusCode = 404;
      res.end("{}");
      return;
    }
    const stamps = Object.values(versions);
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        name,
        versions: Object.fromEntries(Object.keys(versions).map((v) => [v, {}])),
        time: { created: stamps[0], ...versions, modified: stamps.at(-1) },
      }),
    );
  });
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    requests,
    close: () =>
      new Promise((done) => {
        sockets.forEach((socket) => socket.destroy());
        server.close(done);
      }),
  };
};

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

/** A fake home folder, with a `.npmrc` when given text. */
export const fakeHome = (npmrc) => {
  const home = tempDir("publish-home-");
  if (npmrc !== undefined) writeFileSync(join(home, ".npmrc"), npmrc);
  return home;
};

/**
 * Runs `publish-updated.mjs` of a workspace as a child process.
 *
 * @returns {Promise<{ code: number | null, signal: string | null, stdout: string, stderr: string, output: string }>}
 */
export const runEntry = (ws, args, env) => startEntry(ws, args, env).done;

/** Starts `publish-updated.mjs` of a workspace and returns the child and a promise for its end. */
export const startEntry = (ws, args, env) => {
  const child = spawn(
    process.execPath,
    [join(ws.root, "scripts", "publish", "publish-updated.mjs"), ...args],
    {
      cwd: ws.root,
      env: { ...process.env, ...gitEnv(), ...env },
    },
  );
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => (stdout += chunk));
  child.stderr.on("data", (chunk) => (stderr += chunk));
  const done = new Promise((resolve) => {
    child.on("close", (code, signal) =>
      resolve({ code, signal, stdout, stderr, output: stdout + stderr }),
    );
  });
  return { child, done, output: () => stdout + stderr };
};

/** A publish time long enough ago that no batch gap applies. */
export const LONG_AGO = "2026-01-01T00:00:00.000Z";

/**
 * Everything one scenario needs: the pnpm stub, a stub registry, a workspace
 * whose packages say `registry` is that stub, a fake home folder and a
 * private temporary folder (for leftovers), plus the environment a run gets.
 *
 * @param {{ packages: FakePackage[], published?: Record<string, Record<string, string>>, failures?: Record<string, number | "hang">, npmrc?: string }} options
 *   `published`: package name → version → ISO publish time, as the registry already has it
 */
export const scenario = async ({
  packages,
  published = {},
  failures = {},
  npmrc,
}) => {
  const stub = installPnpmStub();
  const registry = await startRegistry({
    packages: published,
    failures,
    publishedFile: stub.published,
  });
  const ws = makeWorkspace({ packages, registry: registry.url });
  const home = fakeHome(npmrc);
  const tmp = tempDir("publish-tmp-");
  return {
    ws,
    registry,
    stub,
    home,
    tmp,
    env: { ...stub.env, ...gitEnv(), HOME: home, TMPDIR: tmp },
    close: () => registry.close(),
  };
};

/** Runs `body` with these variables set in this process (a `undefined` value removes one), then puts them back. */
export const withProcessEnv = async (vars, body) => {
  const before = Object.fromEntries(
    Object.keys(vars).map((key) => [key, process.env[key]]),
  );
  const apply = (values) =>
    Object.entries(values).forEach(([key, value]) => {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  apply(vars);
  try {
    return await body();
  } finally {
    apply(before);
  }
};
