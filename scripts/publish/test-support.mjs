import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { installPnpmStub } from "./test-pnpm-stub.mjs";
import { startRegistry } from "./test-registry.mjs";
import { tempDir } from "./test-temp.mjs";

/**
 * What the publish tests build their world from: a temporary workspace (a git
 * checkout with a local bare origin and a few fake packages), a stub npm
 * registry on a local port, and a `pnpm` stub on `PATH` that records what it
 * is asked to do. Nothing here touches a real registry, a real token or the
 * real checkout. Not a test file: `node --test scripts/publish/*.test.mjs`
 * does not run it.
 */

const HERE = import.meta.dirname;
/** The helpers of the tests themselves (`test-*.mjs`): not scripts, so a workspace does not carry them. */
const TEST_HELPER = /^test-/;
export const SCOPE = "acme";
export const TOKEN = "npm_FAKE_token_for_tests_0123456789";

export { installPnpmStub, startRegistry, tempDir };

/** The scripts a workspace carries: every module of this folder except the tests and their helpers. */
const scriptFiles = () =>
  readdirSync(HERE).filter(
    (file) =>
      file.endsWith(".mjs") &&
      !file.endsWith(".test.mjs") &&
      !TEST_HELPER.test(file),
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
  copyFileSync(
    join(HERE, "fixtures", "test-entry.mjs"),
    join(root, "scripts", "publish", "test-entry.mjs"),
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
    "node_modules\ndist\n.publish\n.npmrc\n",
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

/** A fake home folder, with a `.npmrc` when given text. */
export const fakeHome = (npmrc) => {
  const home = tempDir("publish-home-");
  if (npmrc !== undefined) writeFileSync(join(home, ".npmrc"), npmrc);
  return home;
};

/** The command as the tests run it: `publish-updated.mjs` plus the stub registry (`fixtures/test-entry.mjs`). */
const TEST_ENTRY = "test-entry.mjs";
/** The command itself, which only ever publishes to npmjs. */
export const REAL_ENTRY = "publish-updated.mjs";

/**
 * Runs the command of a workspace as a child process.
 *
 * @returns {Promise<{ code: number | null, signal: string | null, stdout: string, stderr: string, output: string }>}
 */
export const runEntry = (ws, args, env, entry) =>
  startEntry(ws, args, env, entry).done;

/** Starts the command of a workspace (`entry`: `TEST_ENTRY` unless the real one is asked for) and returns the child and a promise for its end. */
export const startEntry = (ws, args, env, entry = TEST_ENTRY) => {
  const child = spawn(
    process.execPath,
    [join(ws.root, "scripts", "publish", entry), ...args],
    {
      cwd: ws.root,
      env: {
        ...process.env,
        ...gitEnv(),
        BHT_TEST_REGISTRY: ws.registry,
        ...env,
      },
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
