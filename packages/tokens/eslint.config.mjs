import { config } from "@behivetech/eslint-config/base";

export default [
  ...config,
  {
    // The token generator is a hand-run Node script, not a turbo task, so its
    // BRAND_* env vars are inputs to a manual run rather than cache keys.
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      globals: { process: "readonly", console: "readonly" },
    },
    rules: {
      "turbo/no-undeclared-env-vars": "off",
    },
  },
];
