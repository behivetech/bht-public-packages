import assert from "node:assert/strict";
import { test } from "node:test";
import { npmrcToken, takeToken } from "./npm-token.mjs";

test("npmrcToken reads the registry's token line and never a variable reference", () => {
  const host = "registry.npmjs.org";
  assert.equal(
    npmrcToken(
      `registry=https://registry.npmjs.org/\n//npm.pkg.github.com/:_authToken=other\n//registry.npmjs.org/:_authToken=abc123\n`,
      host,
    ),
    "abc123",
  );
  assert.equal(
    npmrcToken("  //registry.npmjs.org/:_authToken = x \r\n", host),
    "x",
  );
  assert.equal(npmrcToken("//registry.npmjs.org/:_authToken=a=b", host), "a=b");
  assert.equal(
    npmrcToken("//registry.npmjs.org/:_authToken= x \r\n", host),
    "x",
  );
  assert.equal(
    npmrcToken("//registry.npmjs.org/:_authToken=${NPM_TOKEN}", host),
    undefined,
  );
  assert.equal(
    npmrcToken("//registry.npmjs.org/:_authToken=", host),
    undefined,
  );
  assert.equal(npmrcToken("", host), undefined);
});

test("takeToken reads the token variable and removes it, so no child inherits it", () => {
  const vars = { NPM_TOKEN: "fake-token", PATH: "/bin" };
  assert.equal(takeToken(vars), "fake-token");
  assert.deepEqual(vars, { PATH: "/bin" });
  assert.equal(takeToken(vars), undefined);
  assert.equal(takeToken({ NPM_TOKEN: "" }), undefined);
});

test("takeToken also removes every other variable that can carry an npm credential, whatever its case", () => {
  const vars = {
    NPM_TOKEN: "fake-token",
    NODE_AUTH_TOKEN: "other-fake",
    npm_config__authToken: "x",
    "npm_config_//registry.npmjs.org/:_authToken": "y",
    NPM_CONFIG__AUTH: "z",
    pnpm_config__password: "p",
    npm_config_registry: "https://registry.npmjs.org",
    PATH: "/bin",
  };
  assert.equal(takeToken(vars), "fake-token");
  assert.deepEqual(vars, {
    npm_config_registry: "https://registry.npmjs.org",
    PATH: "/bin",
  });
});
