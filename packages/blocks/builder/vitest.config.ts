import { defineConfig } from "vitest/config";

/** `pack` (`test:pack`) runs real tsup builds and `npm pack`, so it is its own turbo task with narrow inputs. */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          exclude: ["src/pack.test.ts"],
          // the slowest test takes about 2 s alone; the hooks run every affected suite at once
          testTimeout: 20_000,
        },
      },
      { test: { name: "pack", include: ["src/pack.test.ts"] } },
    ],
  },
});
