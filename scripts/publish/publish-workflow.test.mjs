import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

// The publish workflow, read as text: what it may start on, what it runs on, what it pins, and where the secret and the write access go.

const FILE = join(
  import.meta.dirname,
  "..",
  "..",
  ".github",
  "workflows",
  "publish.yml",
);
/** The file's lines with comments dropped, for checks that look at keys and values. */
const code = readFileSync(FILE, "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("#"));
const SHA_PIN =
  /^\s*-?\s*uses: [\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}( # v[\w.]+)?$/;
const STAGE_COMMAND = "pnpm publish:updated --stage";
const MAIN_ONLY = "github.ref == 'refs/heads/main'";

/** The lines of a top-level block: after its key line, up to the next line that is not indented. */
const blockOf = (key) => {
  const start = code.indexOf(`${key}:`);
  const rest = code.slice(start + 1);
  const end = rest.findIndex((line) => /^\S/.test(line));
  return rest.slice(0, end === -1 ? rest.length : end);
};

/** The lines of one job. */
const jobOf = (name) => {
  const jobs = blockOf("jobs");
  const start = jobs.indexOf(`  ${name}:`);
  const rest = jobs.slice(start + 1);
  const end = rest.findIndex((line) => /^ {2}\S/.test(line));
  return rest.slice(0, end === -1 ? rest.length : end);
};

/** The steps of a job, each as its text. */
const stepsOf = (job) => job.join("\n").split(/\n {6}- /).slice(1);

describe("the publish workflow", () => {
  it("starts only by hand, with a dry run on by default and the stage step first", () => {
    const triggers = blockOf("on").filter((line) => /^ {2}\S/.test(line));
    assert.deepEqual(triggers, ["  workflow_dispatch:"]);
    const text = blockOf("on").join("\n");
    assert.match(text, /dry_run:\n[\s\S]*?type: boolean\n\s+default: true/);
    assert.match(text, /type: choice\n\s+options:\n\s+- stage\n\s+- tag\n\s+default: stage/);
  });

  it("runs both jobs on a GitHub-hosted runner, on main only, each for its own step", () => {
    const runners = code.filter((line) => line.includes("runs-on:"));
    assert.deepEqual(
      runners.map((line) => line.trim()),
      ["runs-on: ubuntu-latest", "runs-on: ubuntu-latest"],
    );
    assert.ok(jobOf("stage").includes(`    if: ${MAIN_ONLY} && inputs.step == 'stage'`));
    assert.ok(jobOf("tag").includes(`    if: ${MAIN_ONLY} && inputs.step == 'tag'`));
    assert.ok(jobOf("stage").includes("    environment: npm-stage"));
    assert.equal(code.filter((line) => /^ {4}timeout-minutes: \d+$/.test(line)).length, 2);
  });

  it("pins every action to a full commit sha, with its version beside it", () => {
    const uses = code.filter((line) => line.includes("uses:"));
    assert.ok(uses.length > 0);
    uses.forEach((line) => assert.match(line, SHA_PIN));
  });

  it("asks for read access at the top, and for write access only in the tag job", () => {
    assert.equal(code[code.indexOf("permissions:") + 1], "  contents: read");
    const writes = code.filter((line) => /: write\b/.test(line));
    assert.deepEqual(writes, ["      contents: write"]);
    const tag = jobOf("tag").join("\n");
    assert.match(tag, /\n {4}permissions:\n {6}contents: write\n/);
    assert.equal(jobOf("stage").some((line) => line.includes("permissions")), false);
    assert.ok(code.includes("  cancel-in-progress: false"));
    assert.equal(code.some((line) => line.includes("cancel-in-progress: true")), false);
  });

  it("gives the npm token to the one step that stages, and to no other", () => {
    const withSecret = code.filter((line) => line.includes("secrets."));
    assert.deepEqual(
      withSecret.map((line) => line.trim()),
      ["NPM_TOKEN: ${{ secrets.NPM_STAGE_TOKEN }}"],
    );
    const [step] = stepsOf(jobOf("stage")).filter((one) => one.includes("secrets."));
    assert.ok(step.includes(`run: ${STAGE_COMMAND}`));
    assert.equal(step.includes("--dry-run"), false);
    assert.equal(code.some((line) => /^ {0,4}env:/.test(line)), false);
  });

  it("keeps the tag job free of the environment, any secret, an install and a build", () => {
    const tag = jobOf("tag").join("\n");
    assert.equal(/environment:|secrets\.|NPM_|pnpm|install|build/.test(tag), false);
    assert.equal(tag.includes("pnpm/action-setup"), false);
  });

  it("pushes the tags the run created by name, never all tags", () => {
    const tag = jobOf("tag").join("\n");
    assert.match(tag, /git push origin "refs\/tags\/\$\{tag\}"/);
    assert.match(tag, /done < \.publish\/created-tags\.txt/);
    assert.equal(/--tags|--follow-tags|--all/.test(tag.replace(/publish-updated\.mjs --tags/g, "")), false);
  });

  it("puts no expression inside a command, caches nothing and hardcodes no Node version", () => {
    const commands = code.filter((line) => /^\s*run:/.test(line));
    assert.equal(commands.some((line) => line.includes("${{")), false);
    assert.equal(code.some((line) => /\bcache\b/.test(line)), false);
    assert.equal(code.some((line) => /node-version:/.test(line)), false);
    assert.equal(code.some((line) => line.includes("registry-url")), false);
    assert.equal(
      code.filter((line) => line === "          node-version-file: package.json").length,
      2,
    );
  });

  it("checks out main, and keeps the credentials only in the tag job, which needs them to push", () => {
    assert.equal(code.filter((line) => line === "          ref: main").length, 2);
    assert.ok(jobOf("stage").includes("          persist-credentials: false"));
    assert.equal(jobOf("tag").some((line) => line.includes("persist-credentials")), false);
  });
});
