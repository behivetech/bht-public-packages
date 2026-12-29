import { inspectPackages } from "./npm-registry.mjs";
import {
  assertNoUnknown,
  installDependencies,
  orderByDependencies,
} from "./publish-batches.mjs";

/**
 * One registry round: what to publish (dependencies first), which of it is
 * new, which is already out, and the newest publish of any public package.
 * What an earlier run published and npm does not list yet is not decided
 * here: the run's own record covers that (`publish-loop.mjs`).
 *
 * @param {object} ctx the run's context (`run-context.mjs`)
 * @returns {Promise<{ ordered: string[], missing: Set<string>, published: Set<string>, newestPublishMs: number | null }>}
 */
export const survey = async (ctx) => {
  const { registry, names, versionOf, manifests } = ctx;
  const { unpublished, missing, published, unknown, newestPublishMs } =
    await inspectPackages(registry, names, versionOf, ctx.requestTimeoutMs);
  assertNoUnknown(unknown);
  return {
    ordered: orderByDependencies(unpublished, (name) =>
      installDependencies(manifests.get(name)),
    ),
    missing: new Set(missing),
    published: new Set(published),
    newestPublishMs,
  };
};
