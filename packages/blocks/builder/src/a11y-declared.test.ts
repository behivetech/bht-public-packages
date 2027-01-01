import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { tokens } from "@behivetech/blocks.core/tokens";
import { afterEach, describe, expect, it } from "vitest";
import { checkA11y } from "./a11y-checks.js";
import type { Finding } from "./a11y-finding.js";
import { a11yOptionsOf, NO_OPTIONS, type A11yOptions } from "./a11y-options.js";
import { BuildError } from "./build-error.js";

const { color } = tokens;
const FILE = "demo.block.ts";
const run = (
  definition: object,
  options: Partial<A11yOptions> = {},
): Finding[] =>
  checkA11y("BHT__Demo", definition, FILE, { ...NO_OPTIONS, ...options });
const only = (id: string, findings: Finding[]): Finding[] =>
  findings.filter((finding) => finding.id === id);

/** Text over a photo: a color the build cannot measure, on the web only. */
const overPhoto = {
  children: {
    headline: {
      web: { color: "var(--on-image)" },
      native: { color: color.onSurface, backgroundColor: color.surface },
    },
  },
};
const HEADLINE = "BHT__Demo.children.headline";
const REASON = "over the photo an editor chose";

describe("a finding the package gives a reason for", () => {
  const declared = { "a11y/contrast-unknown": { [HEADLINE]: REASON } };

  it("is a warning without the declaration", () => {
    const [finding] = only("a11y/contrast-unknown", run(overPhoto));

    expect(finding?.level).toBe("warning");
    expect(finding?.path).toBe(HEADLINE);
  });

  it("comes back as a note that carries the reason, so it does not fail --strict", () => {
    const findings = only(
      "a11y/contrast-unknown",
      run(overPhoto, { declared }),
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.level).toBe("info");
    expect(findings[0]?.message).toMatch(
      /cannot be compared: .* \(declared: over the photo an editor chose\)$/,
    );
  });

  it("covers every finding of that check at that path, and no other check or path", () => {
    const link = {
      a11y: { role: "link" },
      children: overPhoto.children,
      states: {
        focusVisible: {
          outlineWidth: 2,
          outlineStyle: "solid",
          outlineColor: color.primary,
        },
      },
    };
    const findings = run(link, {
      surfaces: ["md-sys-color-surface"],
      declared: {
        "a11y/target-size-unknown": {
          BHT__Demo: "a run of text in a sentence",
        },
      },
    });

    // the size cannot be read on native nor on the web: two findings, one declaration
    expect(
      only("a11y/target-size-unknown", findings).map(({ level }) => level),
    ).toEqual(["info", "info"]);
    // the headline's contrast is another check at another path: still a warning
    expect(
      only("a11y/contrast-unknown", findings).map(({ level }) => level),
    ).toEqual(["warning"]);
  });

  it("never turns an error off", () => {
    const unreadable = {
      color: color.surface,
      backgroundColor: color.surface,
    };
    const run2 = () =>
      run(unreadable, {
        declared: { "a11y/contrast-text": { BHT__Demo: "we like it" } },
      });

    // the error is still there, and a declaration that matches no warning or note is refused
    expect(only("a11y/contrast-text", run(unreadable))[0]?.level).toBe("error");
    expect(run2).toThrow(BuildError);
    expect(run2).toThrow("the build finds no such warning or note");
  });

  it("fails the build when what it explains is gone, naming the check and the path", () => {
    const fixed = {
      children: {
        headline: { color: color.onSurface, backgroundColor: color.surface },
      },
    };

    expect(() => run(fixed, { declared })).toThrow(
      "gives a reason for a11y/contrast-unknown here",
    );
    expect(() =>
      run(overPhoto, {
        declared: { "a11y/contrast-unknow": { [HEADLINE]: REASON } },
      }),
    ).toThrow(BuildError);
  });

  it("leaves a declaration about another block of the package to that block", () => {
    expect(() =>
      run(overPhoto, {
        declared: {
          "a11y/contrast-unknown": {
            [HEADLINE]: REASON,
            "BHT__DemoTwo.children.title": "another block's",
          },
        },
      }),
    ).not.toThrow();
  });
});

describe("a key the native renderer announces itself", () => {
  const field = {
    variants: {
      invalid: { a11y: { invalid: true }, borderColor: color.error },
      required: { a11y: { required: true } },
    },
  };
  const INVALID = "BHT__Demo.variants.invalid.a11y.invalid";

  it("is listed as unsupported on native without the declaration", () => {
    expect(
      only("a11y/native-unsupported", run(field)).map(({ path }) => path),
    ).toEqual([INVALID, "BHT__Demo.variants.required.a11y.required"]);
  });

  it("is not listed once the package says the renderer announces it, and only that key", () => {
    expect(
      only(
        "a11y/native-unsupported",
        run(field, { nativeAnnounced: [INVALID] }),
      ).map(({ path }) => path),
    ).toEqual(["BHT__Demo.variants.required.a11y.required"]);
  });

  it("fails the build for a path that is no key native lacks, and leaves another block's alone", () => {
    expect(() =>
      run(field, { nativeAnnounced: ["BHT__Demo.variants.invalid"] }),
    ).toThrow("names no accessibility key of BHT__Demo");
    expect(() =>
      run(field, {
        nativeAnnounced: ["BHT__Demo.variants.gone.a11y.invalid"],
      }),
    ).toThrow(BuildError);
    // the bare block name is a key of this block too, and names no finding
    expect(() => run(field, { nativeAnnounced: ["BHT__Demo"] })).toThrow(
      BuildError,
    );
    expect(() =>
      run(field, {
        nativeAnnounced: ["BHT__DemoTwo.variants.invalid.a11y.invalid"],
      }),
    ).not.toThrow();
  });
});

describe("a variant named for one value of a state", () => {
  const withVariant = (variant: string, a11y: object) =>
    only(
      "a11y/variant-state-name",
      run({ a11y: { role: "checkbox" }, variants: { [variant]: { a11y } } }),
    );

  it("lets indeterminate set checked to mixed: that is the value's name", () => {
    expect(withVariant("indeterminate", { checked: "mixed" })).toEqual([]);
  });

  it("still warns when indeterminate sets another value or another state, or another name sets mixed", () => {
    expect(withVariant("indeterminate", { checked: true })).toHaveLength(1);
    expect(withVariant("indeterminate", { selected: true })).toHaveLength(1);
    expect(withVariant("partial", { checked: "mixed" })).toHaveLength(1);
  });
});

describe("a11yOptionsOf: nativeAnnounced and declared", () => {
  const made: string[] = [];
  const packageWith = (a11y: unknown): string => {
    const dir = mkdtempSync(join(tmpdir(), "a11y-declared-"));

    made.push(dir);
    mkdirSync(join(dir, "src"));
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ blocks: { a11y } }),
    );
    writeFileSync(
      join(dir, "a.block.ts"),
      'export const a = defineBlock("BHT__A", {});',
    );

    return join(dir, "src", "demo.block.ts");
  };
  const read = (a11y: unknown) => () => a11yOptionsOf(packageWith(a11y));

  afterEach(() => {
    made
      .splice(0)
      .forEach((dir) => rmSync(dir, { recursive: true, force: true }));
  });

  it("reads both keys", () => {
    const options = read({
      nativeAnnounced: ["BHT__A.variants.invalid.a11y.invalid"],
      declared: { "a11y/contrast-unknown": { "BHT__A.children.t": "why" } },
    })();

    expect(options.nativeAnnounced).toEqual([
      "BHT__A.variants.invalid.a11y.invalid",
    ]);
    expect(options.declared).toEqual({
      "a11y/contrast-unknown": { "BHT__A.children.t": "why" },
    });
  });

  it("refuses a declaration that is not check ids, paths and reasons", () => {
    expect(read({ declared: ["BHT__A"] })).toThrow('"declared" is an object');
    expect(read({ declared: { "a11y/contrast-unknown": "BHT__A" } })).toThrow(
      '"declared" is an object',
    );
    expect(
      read({ declared: { "a11y/contrast-unknown": { BHT__A: "  " } } }),
    ).toThrow('"declared" is an object');
    expect(
      read({ declared: { "a11y/contrast-unknown": { BHT__A: 1 } } }),
    ).toThrow(BuildError);
  });

  it("refuses a path that names a block the package does not define, under either key", () => {
    expect(
      read({
        declared: {
          "a11y/contrast-unknown": { "BHT__Gone.children.t": "why" },
        },
      }),
    ).toThrow("no block of this package is called BHT__Gone");
    expect(
      read({ nativeAnnounced: ["BHT__Gone.variants.invalid.a11y.invalid"] }),
    ).toThrow("no block of this package is called BHT__Gone");
  });
});
