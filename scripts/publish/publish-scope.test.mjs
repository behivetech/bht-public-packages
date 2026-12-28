import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadModule } from "./test-support.mjs";

const { isPublishedFolder } = await loadModule("publish-scope.mjs");

describe("isPublishedFolder", () => {
  it("is true under packages/ only, not for packages-local/ or apps/", () => {
    assert.equal(isPublishedFolder("packages/atoms/button"), true);
    assert.equal(isPublishedFolder("packages-local/platform/ui"), false);
    assert.equal(isPublishedFolder("apps/web"), false);
    assert.equal(isPublishedFolder("."), false);
  });

  it("compares normalized segments: a sibling prefix or a .. path is outside", () => {
    assert.equal(isPublishedFolder("packages-extra/x"), false);
    assert.equal(isPublishedFolder("packages/../x"), false);
    assert.equal(isPublishedFolder("packages/../tools/x"), false);
    assert.equal(isPublishedFolder("packages"), false);
    assert.equal(isPublishedFolder("./packages/x"), true);
  });
});
