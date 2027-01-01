// jest's resolver for the native project: the default one, plus a refusal to load a `@behivetech/*` package from
// pnpm's store. A workspace package a spec imports resolves through its `react-native` export condition to its
// built `dist/index.native.js`. When that file does not exist yet (the package is not built), the default resolver
// does not fail: it carries on up the tree and finds the REGISTRY copy that `apps/docs-mobile-qa` makes pnpm
// install (`node_modules/.pnpm/@behivetech+<name>@<old version>/...`), which jest cannot load (untransformed ESM)
// and which is the wrong code anyway. So the project failed, or, worse, could pass against published code.
// Here it is an error (jest reports a throwing resolver as "Cannot find module '<package>'", which for a
// `@behivetech/*` import means: build the workspace package).

const REGISTRY_COPY = /[\\/]node_modules[\\/]\.pnpm[\\/]@behivetech\+/u;

/**
 * Throws when a resolved path is a registry copy in pnpm's store.
 *
 * @param {string} resolved the path the default resolver found
 * @param {string} request what was imported
 * @returns {string} the same path
 */
export function refuseRegistryCopy(resolved, request) {
  if (REGISTRY_COPY.test(resolved)) {
    const message = `"${request}" resolved to a published copy in pnpm's store, not to the workspace package. The workspace package is probably not built (its dist/ is missing): run "pnpm build" (or "pnpm turbo run build --filter=<package>...") before the native tests.`;
    throw new Error(message);
  }
  return resolved;
}

/** The jest resolver: the default one, then the refusal. */
export default (request, options) =>
  refuseRegistryCopy(options.defaultResolver(request, options), request);
