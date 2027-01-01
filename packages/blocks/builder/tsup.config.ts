import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    cli: "src/cli.ts",
    convert: "src/convert/convert.ts",
    lint: "src/lint/index.ts",
    "native-preset": "src/native-preset/index.ts",
    new: "src/new/index.ts",
  },
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
});
