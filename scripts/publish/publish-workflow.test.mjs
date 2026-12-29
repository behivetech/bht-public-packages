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
const STAGE_COMMAND = "node scripts/publish/publish-updated.mjs --stage";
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
const stepsOf = (job) =>
  job
    .join("\n")
    .split(/\n {6}- /)
    .slice(1);

describe("the publish workflow", () => {
  it("starts only by hand, with a dry run on by default and the stage step first", () => {
    const triggers = blockOf("on").filter((line) => /^ {2}\S/.test(line));
    assert.deepEqual(triggers, ["  workflow_dispatch:"]);
    const text = blockOf("on").join("\n");
    assert.match(text, /dry_run:\n[\s\S]*?type: boolean\n\s+default: true/);
    assert.match(
      text,
      /type: choice\n\s+options:\n\s+- stage\n\s+- tag\n\s+default: stage/,
    );
  });

  it("has a build, a stage and a tag job, all on a GitHub-hosted runner and on main only", () => {
    const jobs = blockOf("jobs").filter((line) => /^ {2}\w/.test(line));
    assert.deepEqual(jobs, ["  build:", "  stage:", "  tag:"]);
    assert.deepEqual(
      code
        .filter((line) => line.includes("runs-on:"))
        .map((line) => line.trim()),
      Array(3).fill("runs-on: ubuntu-latest"),
    );
    ["build", "stage", "tag"].forEach((name) =>
      assert.ok(
        jobOf(name).some((line) =>
          line.startsWith(`    if: ${MAIN_ONLY} && inputs.step == `),
        ),
        name,
      ),
    );
    assert.equal(
      code.filter((line) => /^ {4}timeout-minutes: \d+$/.test(line)).length,
      3,
    );
  });

  it("pins every action to a full commit sha, with its version beside it", () => {
    const uses = code.filter((line) => line.includes("uses:"));
    assert.ok(uses.length > 0);
    uses.forEach((line) => assert.match(line, SHA_PIN));
  });

  it("asks for read access at the top, and for write access only in the tag job", () => {
    assert.equal(code[code.indexOf("permissions:") + 1], "  contents: read");
    assert.deepEqual(
      code.filter((line) => /: write\b/.test(line)),
      ["      contents: write"],
    );
    assert.match(
      jobOf("tag").join("\n"),
      /\n {4}permissions:\n {6}contents: write\n/,
    );
    ["build", "stage"].forEach((name) =>
      assert.equal(
        jobOf(name).some((line) => line.includes("permissions")),
        false,
      ),
    );
    assert.ok(code.includes("  cancel-in-progress: false"));
    assert.equal(
      code.some((line) => line.includes("cancel-in-progress: true")),
      false,
    );
  });

  it("keeps the build job free of the environment and of every secret", () => {
    const build = jobOf("build").join("\n");
    assert.equal(
      /environment:|secrets\.|NPM_|github\.token|GH_TOKEN/.test(build),
      false,
    );
    assert.match(build, /--pack --dry-run/);
    assert.match(
      build,
      /run: node scripts\/publish\/publish-updated\.mjs --pack\n/,
    );
  });

  it("gives the npm token to the one step that stages, in a job that installs and builds nothing", () => {
    assert.deepEqual(
      code
        .filter((line) => line.includes("secrets."))
        .map((line) => line.trim()),
      ["NPM_TOKEN: ${{ secrets.NPM_STAGE_TOKEN }}"],
    );
    const stage = jobOf("stage");
    assert.ok(stage.includes("    environment: npm-stage"));
    assert.ok(stage.includes("    needs: build"));
    const [step] = stepsOf(stage).filter((one) => one.includes("secrets."));
    assert.ok(
      step.includes(`run: ${STAGE_COMMAND}\n`) ||
        step.endsWith(`run: ${STAGE_COMMAND}`),
    );
    const commands = stage.filter((line) => /^\s*run:/.test(line));
    assert.deepEqual(
      commands.map((line) => line.trim()),
      [`run: ${STAGE_COMMAND}`],
    );
    assert.equal(
      code.some((line) => /^ {0,4}env:/.test(line)),
      false,
    );
  });

  it("calls the script with node, never through pnpm", () => {
    assert.equal(
      code.some((line) => line.includes("pnpm publish:updated")),
      false,
    );
    const commands = code.filter((line) => /^\s*run:/.test(line));
    assert.ok(commands.length > 0);
    commands
      .filter((line) => line.includes("publish-updated"))
      .forEach((line) =>
        assert.match(
          line,
          /run: node scripts\/publish\/publish-updated\.mjs --/,
        ),
      );
  });

  it("keeps the tag job free of the environment, any secret, an install and a build, and hands its token to the push step only", () => {
    const tag = jobOf("tag").join("\n");
    assert.equal(
      /environment:|secrets\.|NPM_|pnpm|install|build/.test(tag),
      false,
    );
    assert.equal(
      code.filter((line) => line.includes("github.token")).length,
      1,
    );
    const [push] = stepsOf(jobOf("tag")).filter((one) =>
      one.includes("github.token"),
    );
    assert.ok(push.includes("name: Push the tags it created, by name"));
    assert.ok(jobOf("tag").includes("          persist-credentials: false"));
  });

  it("pushes the tags the run created by name, never all tags", () => {
    const tag = jobOf("tag").join("\n");
    assert.match(tag, /push origin "refs\/tags\/\$\{tag\}"/);
    assert.match(tag, /done < \.publish\/created-tags\.txt/);
    assert.equal(
      /--tags|--follow-tags|--all/.test(
        tag.replace(/publish-updated\.mjs --tags/g, ""),
      ),
      false,
    );
  });

  it("puts no expression inside a command, caches nothing and hardcodes no Node version", () => {
    const commands = code.filter((line) => /^\s*run:/.test(line));
    assert.equal(
      commands.some((line) => line.includes("${{")),
      false,
    );
    assert.equal(
      code.some((line) => /\bcache\b/.test(line)),
      false,
    );
    assert.equal(
      code.some((line) => /node-version:/.test(line)),
      false,
    );
    assert.equal(
      code.some((line) => line.includes("registry-url")),
      false,
    );
  });

  it("checks out main without keeping the credentials, in every job", () => {
    assert.equal(
      code.filter((line) => line === "          ref: main").length,
      3,
    );
    assert.equal(
      code.filter((line) => line === "          persist-credentials: false")
        .length,
      3,
    );
  });

  it("hands the packed versions over as a short-lived artifact, the same name in and out", () => {
    const names = code.filter((line) => line.trim() === "name: publish-pack");
    assert.equal(names.length, 2);
    assert.ok(code.some((line) => line.includes("retention-days: 1")));
    assert.ok(code.some((line) => line.includes("if-no-files-found: error")));
  });
});
