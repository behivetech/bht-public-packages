import assert from "node:assert/strict";
import { test } from "node:test";
import { packumentUrl, publicPackageNames } from "./first-versions.mjs";

const NPMJS = "https://registry.npmjs.org";

test("publicPackageNames keeps public packages on the public registry", () => {
  const names = publicPackageNames(
    [
      { name: "@a/one", publishConfig: { registry: NPMJS, access: "public" } },
      { name: "@a/two", publishConfig: { registry: `${NPMJS}/` } },
      {
        name: "@b/private",
        publishConfig: {
          registry: "https://npm.pkg.github.com",
          access: "restricted",
        },
      },
      {
        name: "@a/restricted",
        publishConfig: { registry: NPMJS, access: "restricted" },
      },
      {
        name: "@a/unpublished",
        private: true,
        publishConfig: { registry: NPMJS },
      },
      { name: "@a/no-config" },
    ],
    NPMJS,
  );
  assert.deepEqual(names, ["@a/one", "@a/two"]);
});

test("packumentUrl encodes the scope separator", () => {
  assert.equal(
    packumentUrl(`${NPMJS}/`, "@behivetech/styles"),
    "https://registry.npmjs.org/@behivetech%2Fstyles",
  );
});
