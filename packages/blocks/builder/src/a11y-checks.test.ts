import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@behivetech/blocks.core/tokens";
import { describe, expect, it } from "vitest";
import { checkA11y } from "./a11y-checks.js";
import { A11yError, type Finding } from "./a11y-finding.js";
import { BuildError } from "./build-error.js";
import {
  a11yNotes,
  cssPathFor,
  renderBlockOutputs,
  webPathFor,
} from "./build-file.js";
import { compileNative } from "./native-rules.js";
import { partition } from "./partition.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const FAILING = join(HERE, "__fixtures__/a11y-fail.block.ts");
const PASSING = join(HERE, "__fixtures__/a11y-pass.block.ts");
const WEB_ONLY = join(HERE, "__fixtures__/web-only/a11y-web-only.block.ts");
const FILE = "demo.block.ts";
const { color } = tokens;

const ring = {
  outlineWidth: 2,
  outlineStyle: "solid",
  outlineColor: color.secondary,
} as const;

/** What makes a pseudo-element draw a box: a content, and, for a hit area, a position out of the flow. */
const content = { content: '""' } as const;
const drawn = { ...content, position: "absolute" } as const;

/** A button that passes everything, to change one thing at a time. */
const good = {
  a11y: { role: "button" },
  color: color.onPrimary,
  backgroundColor: color.primary,
  minHeight: "2.75rem",
  minWidth: "2.75rem",
  states: { focusVisible: ring },
};

/** `object` without the given keys. */
const without = (object: Record<string, unknown>, keys: readonly string[]) =>
  Object.fromEntries(
    Object.entries(object).filter(([key]) => !keys.includes(key)),
  );

const run = (definition: object): Finding[] =>
  checkA11y("BHT__Demo", definition, FILE);
const only = (id: string, definition: object): Finding[] =>
  run(definition).filter((finding) => finding.id === id);

describe("a11y/contrast-text", () => {
  it("fails a text color the background swallows, naming both tokens and the ratio", () => {
    const [finding] = only("a11y/contrast-text", {
      ...good,
      color: color.secondary,
    });

    expect(finding?.level).toBe("error");
    expect(finding?.message).toContain("--md-sys-color-secondary");
    expect(finding?.message).toContain("--md-sys-color-primary");
    expect(finding?.message).toMatch(
      /is 1\.\d\d:1 in the light scheme, under the 4\.5:1/,
    );
  });

  it("passes a pair that reads, in both schemes, and says nothing", () => {
    expect(run(good)).toEqual([]);
  });

  it("holds large text to 3:1 and the rest to 4.5:1", () => {
    // #949494 on white is 3.03:1
    const grey = { color: "#949494", backgroundColor: "#ffffff" };

    expect(only("a11y/contrast-text", { ...good, ...grey })).toHaveLength(2);
    expect(
      only("a11y/contrast-text", { ...good, ...grey, fontSize: "1.5rem" }),
    ).toEqual([]);
    expect(
      only("a11y/contrast-text", {
        ...good,
        ...grey,
        fontSize: "1.25rem",
        fontWeight: "700",
      }),
    ).toEqual([]);
    expect(
      only("a11y/contrast-text", { ...good, ...grey, fontSize: "1.25rem" }),
    ).toHaveLength(2);
  });

  it("checks a child that sets its own background against the root's text color", () => {
    const findings = only("a11y/contrast-text", {
      ...good,
      children: { badge: { backgroundColor: color.onPrimary } },
    });

    expect(findings.map((finding) => finding.path)).toEqual([
      "BHT__Demo.children.badge",
      "BHT__Demo.children.badge",
    ]);
  });

  it("checks each variant alone over the base, and says which", () => {
    const [finding] = only("a11y/contrast-text", {
      ...good,
      variants: { quiet: { color: color.secondary } },
    });

    expect(finding?.message).toContain("with the quiet variant on");
  });

  it("warns, and fails nothing, for a pair it cannot measure", () => {
    const unknown = (definition: object) =>
      only("a11y/contrast-unknown", { ...good, ...definition });

    expect(unknown({ backgroundColor: "transparent" })[0]?.level).toBe(
      "warning",
    );
    expect(unknown({ backgroundColor: undefined })[0]?.message).toContain(
      "no background color",
    );
    expect(unknown({ web: { color: "currentColor" } })[0]?.message).toContain(
      "color is set in web",
    );
    expect(
      only("a11y/contrast-text", { ...good, backgroundColor: "transparent" }),
    ).toEqual([]);
  });

  it("says nothing for a node with no text color anywhere", () => {
    const noColor = without(good, ["color"]);

    expect(only("a11y/contrast-unknown", noColor)).toEqual([]);
  });

  it("reads the colors a `native` hatch sets: a variant's native background under the root's text", () => {
    const findings = only("a11y/contrast-text", {
      ...good,
      variants: { tinted: { native: { backgroundColor: color.onPrimary } } },
    });

    expect(findings.length).toBeGreaterThan(0);
    expect(findings[0]?.message).toContain("with the tinted variant on");
    expect(findings[0]?.message).toContain("(on native)");
    // the web paints the universal background, which still reads
    expect(
      findings.every((finding) => finding.message.includes("native")),
    ).toBe(true);
  });

  it("reads a child's native text color over the native background of its root", () => {
    const failing = only("a11y/contrast-text", {
      ...good,
      variants: {
        filled: {
          native: { backgroundColor: color.error },
          children: { mark: { native: { color: color.error } } },
        },
      },
      children: { mark: {} },
    });
    const passing = only("a11y/contrast-text", {
      ...good,
      variants: {
        filled: {
          native: { backgroundColor: color.error },
          children: { mark: { native: { color: color.onError } } },
        },
      },
      children: { mark: {} },
    });

    expect(failing.map((finding) => finding.path)).toContain(
      "BHT__Demo.children.mark",
    );
    expect(passing).toEqual([]);
  });

  it("lets a variant's universal color beat a base layer's hatch color, and the hatch win inside one layer", () => {
    const base = { ...good, native: { backgroundColor: color.onPrimary } };

    // the base's native background swallows the text; the variant's own background is what shows with it on
    const withVariant = only("a11y/contrast-text", {
      ...base,
      variants: { calm: { backgroundColor: color.primary } },
    });

    expect(
      withVariant.filter((finding) => finding.message.includes("calm")),
    ).toEqual([]);
    expect(withVariant.length).toBeGreaterThan(0);
    // inside one layer the hatch still wins over the style
    expect(
      only("a11y/contrast-text", {
        ...good,
        variants: {
          calm: {
            backgroundColor: color.primary,
            native: { backgroundColor: color.onPrimary },
          },
        },
      }).filter((finding) => finding.message.includes("calm")).length,
    ).toBeGreaterThan(0);
  });

  it("reads a font size set in the native hatch to decide that text is large", () => {
    const grey = { color: "#949494", backgroundColor: "#ffffff" };

    expect(only("a11y/contrast-text", { ...good, ...grey })).toHaveLength(2);
    expect(
      only("a11y/contrast-text", {
        ...good,
        ...grey,
        native: { fontSize: 24 },
      }),
    ).toEqual([]);
  });

  it("lets a variant's universal font size beat a base layer's native font size", () => {
    const grey = { color: "#949494", backgroundColor: "#ffffff" };

    // the base's native 24 would make the text large; the variant sets a small universal size
    expect(
      only("a11y/contrast-text", {
        ...good,
        ...grey,
        native: { fontSize: 24 },
        variants: { small: { fontSize: "0.875rem" } },
      }).filter((finding) => finding.message.includes("small")).length,
    ).toBeGreaterThan(0);
  });

  it("warns for a native color it cannot measure, naming native", () => {
    const [finding] = only("a11y/contrast-unknown", {
      ...good,
      native: { color: "rgba(0, 0, 0, 0.5)" },
    });

    expect(finding?.message).toContain("color is set in native");
  });
});

describe("a11y/focus-visible and a11y/contrast-focus", () => {
  describe("the ring's background per platform", () => {
    const inside = {
      outlineWidth: 2,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: -2,
    };
    const ringErrors = (hatch: object) =>
      only("a11y/contrast-focus", {
        ...good,
        backgroundColor: color.surface,
        states: { focusVisible: inside },
        ...hatch,
      });

    it("fails on native only when the native background swallows the ring", () => {
      const errors = ringErrors({ native: { backgroundColor: color.primary } });

      expect(errors.length).toBeGreaterThan(0);
      expect(errors.every((one) => one.message.endsWith("(on native)"))).toBe(
        true,
      );
    });

    it("fails on the web only when the web background swallows the ring", () => {
      const errors = ringErrors({ web: { backgroundColor: color.primary } });

      expect(errors.length).toBeGreaterThan(0);
      expect(errors.every((one) => one.message.endsWith("(on the web)"))).toBe(
        true,
      );
    });

    it("fails on the web only when a native background overrides one that swallows the ring", () => {
      const errors = ringErrors({
        backgroundColor: color.primary,
        native: { backgroundColor: color.surface },
      });

      expect(errors.length).toBeGreaterThan(0);
      expect(errors.every((one) => one.message.endsWith("(on the web)"))).toBe(
        true,
      );
    });

    it("keeps one pass, as before, when no native background is set", () => {
      expect(ringErrors({})).toEqual([]);
      const errors = ringErrors({ backgroundColor: color.primary });

      expect(errors).toHaveLength(2);
      expect(
        errors.some(
          (one) =>
            one.message.endsWith("(on the web)") ||
            one.message.endsWith("(on native)"),
        ),
      ).toBe(false);
    });
  });

  it("fails an interactive root with no focusVisible state, on each platform", () => {
    const plain = without(good, ["states"]);
    const findings = only("a11y/focus-visible", plain);

    expect(findings.map((finding) => finding.level)).toEqual([
      "error",
      "error",
    ]);
    expect(findings[0]?.message).toContain("the web needs");
    expect(findings[1]?.message).toContain("native needs");
  });

  it("wants an outline of 2 px or more on the web", () => {
    const thin = { states: { focusVisible: { ...ring, outlineWidth: 1 } } };

    expect(
      only("a11y/focus-visible", { ...good, ...thin }).map(
        (finding) => finding.message,
      ),
    ).toEqual([expect.stringContaining("the web needs")]);
  });

  it("accepts a web selector that outlines :focus-visible, and a native-only change of the border", () => {
    const plain = without(good, ["states"]);

    expect(
      only("a11y/focus-visible", {
        ...plain,
        web: { "&:focus-visible": { outline: "2px solid" } },
        native: { states: { focusVisible: { borderColor: color.secondary } } },
      }),
    ).toEqual([]);
  });

  it("warns, per scheme, for an inside ring it cannot measure", () => {
    const written = (background: string) => ({
      ...good,
      backgroundColor: background,
      states: { focusVisible: { ...ring, outlineOffset: -2 } },
    });
    const rings = (background: string) =>
      only("a11y/contrast-unknown", written(background)).filter((finding) =>
        finding.message.includes("focus ring"),
      );

    expect(rings("transparent")).toHaveLength(2);
    expect(rings("transparent")[0]?.message).toContain("light scheme");
    expect(rings("transparent")[1]?.message).toContain("dark scheme");
  });

  it("does not take an outline with no style for a ring: CSS's default style is none", () => {
    const plain = without(good, ["states"]);
    const native = {
      native: { states: { focusVisible: { borderColor: color.secondary } } },
    };
    const web = (block: object, style?: object) =>
      only("a11y/focus-visible", {
        ...plain,
        ...native,
        ...style,
        web: { "&:focus-visible": block },
      });

    expect(web({ outline: "2px red" })).toHaveLength(1);
    expect(
      web({ outlineWidth: 2, outlineColor: color.secondary }),
    ).toHaveLength(1);
    expect(
      only("a11y/focus-visible", {
        ...good,
        states: {
          focusVisible: { outlineWidth: 2, outlineColor: color.secondary },
        },
      }),
    ).toHaveLength(1);
    expect(web({ outline: "2px solid red" })).toEqual([]);
    // the shorthand resets the style to none, so the node's own style does not rescue it
    expect(web({ outline: "2px red" }, { outlineStyle: "solid" })).toHaveLength(
      1,
    );
    // a style set on the node, with the width in the state, draws
    expect(
      only("a11y/focus-visible", {
        ...good,
        outlineStyle: "solid",
        states: {
          focusVisible: { outlineWidth: 2, outlineColor: color.secondary },
        },
      }),
    ).toEqual([]);
    expect(web({ outlineWidth: 2 }, { outlineStyle: "solid" })).toEqual([]);
  });

  it("does not take an outline that draws nothing for a ring: none, a width of 0, or under 2 px", () => {
    const plain = without(good, ["states"]);
    const native = {
      native: { states: { focusVisible: { borderColor: color.secondary } } },
    };
    const web = (block: object) =>
      only("a11y/focus-visible", {
        ...plain,
        ...native,
        web: { "&:focus-visible": block },
      });

    expect(web({ outline: "none" })).toHaveLength(1);
    expect(web({ outline: "0" })).toHaveLength(1);
    expect(web({ outlineWidth: 0 })).toHaveLength(1);
    expect(web({ outlineWidth: 3, outlineStyle: "none" })).toHaveLength(1);
    expect(web({ outline: "1px solid" })).toHaveLength(1);
    expect(web({ outline: "solid" })).toEqual([]);
    expect(web({ outlineWidth: "0.125rem", outlineStyle: "solid" })).toEqual(
      [],
    );
    expect(
      only("a11y/focus-visible", {
        ...good,
        states: { focusVisible: { ...ring, outlineStyle: "none" } },
      }),
    ).toHaveLength(1);
  });

  describe("a ring drawn by a pseudo-element of the focusVisible state (#1051)", () => {
    const covered = (pseudo: object, state: object = {}) => ({
      ...without(good, ["states"]),
      states: { focusVisible: { ...state, pseudo } },
    });
    const cover = {
      after: { ...ring, outlineOffset: 2, web: content },
    };

    it("accepts a ring on the ::after cover, on the web, and still wants a change on native", () => {
      const found = only("a11y/focus-visible", covered(cover));

      expect(found.map((finding) => finding.message)).toEqual([
        expect.stringContaining("native needs"),
      ]);
      expect(
        only("a11y/focus-visible", {
          ...covered(cover),
          native: {
            states: { focusVisible: { borderColor: color.secondary } },
          },
        }),
      ).toEqual([]);
    });

    it("reads the ring from the pseudo-element's web, and from any pseudo-element", () => {
      const native = {
        native: { states: { focusVisible: { borderColor: color.secondary } } },
      };

      expect(
        only("a11y/focus-visible", {
          ...native,
          ...covered({
            before: { web: { outline: "2px solid", ...content } },
          }),
        }),
      ).toEqual([]);
    });

    it("accepts it beside a state that hides the node's own outline", () => {
      expect(
        only("a11y/focus-visible", {
          ...covered(cover, { web: { outline: "none" } }),
          native: {
            states: { focusVisible: { borderColor: color.secondary } },
          },
        }),
      ).toEqual([]);
    });

    it("does not take a thin, style-less or missing ring on the pseudo-element for a ring", () => {
      const web = (pseudo: object) =>
        only("a11y/focus-visible", covered(pseudo)).filter((finding) =>
          finding.message.includes("the web needs"),
        );

      expect(
        web({ after: { ...ring, outlineWidth: 1, web: content } }),
      ).toHaveLength(1);
      expect(
        web({ after: { ...ring, outlineStyle: "none", web: content } }),
      ).toHaveLength(1);
      expect(web({ after: { outlineWidth: 3, web: content } })).toHaveLength(1);
      expect(web({ after: { opacity: 1 } })).toHaveLength(1);
      expect(web({})).toHaveLength(1);
    });

    it("does not borrow the node's own outline style: the cover is its own box", () => {
      const web = only("a11y/focus-visible", {
        ...covered({ after: { outlineWidth: 3 } }),
        outlineStyle: "solid",
      }).filter((finding) => finding.message.includes("the web needs"));

      expect(web).toHaveLength(1);
    });

    it("measures the ring against the page it sits on, with the pseudo-element's color and offset", () => {
      const lost = {
        after: {
          ...ring,
          outlineColor: color.surface,
          outlineOffset: 0,
          web: content,
        },
      };
      const [swallowed] = only("a11y/contrast-focus", covered(lost));

      expect(only("a11y/contrast-focus", covered(lost))).toHaveLength(2);
      expect(swallowed?.message).toContain("--md-sys-color-surface");
      expect(only("a11y/contrast-focus", covered(cover))).toEqual([]);
    });

    it("keeps measuring the node's own ring when it draws one beside the pseudo-element", () => {
      expect(
        only("a11y/contrast-focus", {
          ...good,
          states: {
            focusVisible: {
              ...ring,
              outlineColor: color.surface,
              outlineOffset: 0,
              pseudo: cover,
            },
          },
        }),
      ).toHaveLength(2);
    });
  });

  describe("a ring drawn by pseudo.before on a child's focusVisible state (#1051)", () => {
    const link = (pseudo: object) => ({
      children: {
        link: {
          a11y: { role: "link" },
          minHeight: "2.75rem",
          minWidth: "2.75rem",
          states: { focusVisible: { pseudo } },
          native: {
            states: { focusVisible: { borderColor: color.secondary } },
          },
        },
      },
    });

    it("accepts the ring a child draws on its ::before, and not a thin one", () => {
      expect(
        only("a11y/focus-visible", link({ before: { ...ring, web: content } })),
      ).toEqual([]);
      expect(
        only(
          "a11y/focus-visible",
          link({ before: { ...ring, outlineWidth: 1, web: content } }),
        ),
      ).toHaveLength(1);
    });

    it("accepts it when a variant restyles the child and leaves its state alone", () => {
      expect(
        only("a11y/focus-visible", {
          ...link({ before: { ...ring, web: content } }),
          variants: { dense: { children: { link: { minHeight: "2.5rem" } } } },
        }),
      ).toEqual([]);
    });
  });

  it("does not ask a role that is not interactive for a ring", () => {
    expect(only("a11y/focus-visible", { a11y: { role: "heading" } })).toEqual(
      [],
    );
  });

  it("fails a ring drawn inside the node that the background swallows, and measures a ring outside it against the page surface", () => {
    const inside = {
      states: {
        focusVisible: {
          ...ring,
          outlineColor: color.primary,
          outlineOffset: -2,
        },
      },
    };
    const outside = {
      states: {
        focusVisible: {
          ...ring,
          outlineColor: color.primary,
          outlineOffset: 2,
        },
      },
    };

    expect(only("a11y/contrast-focus", { ...good, ...inside })).toHaveLength(2);
    // the ring `primary` reads against the `surface` page; one the surface swallows does not, in both schemes
    expect(only("a11y/contrast-focus", { ...good, ...outside })).toEqual([]);
    const lost = {
      states: {
        focusVisible: {
          ...ring,
          outlineColor: color.surface,
          outlineOffset: 0,
        },
      },
    };
    const [swallowed] = only("a11y/contrast-focus", { ...good, ...lost });

    expect(only("a11y/contrast-focus", { ...good, ...lost })).toHaveLength(2);
    expect(swallowed?.message).toContain("--md-sys-color-surface");
    // an offset the check cannot read is reported, not taken for outside
    const [unread] = only("a11y/contrast-unknown", {
      ...good,
      states: { focusVisible: { ...ring, outlineOffset: "calc(-2px)" } },
    });

    expect(unread?.message).toContain("outlineOffset cannot be read");
    // an offset written as a length or a token counts too
    for (const outlineOffset of ["-2px", "-0.125rem"]) {
      const written = {
        states: {
          focusVisible: { ...ring, outlineColor: color.primary, outlineOffset },
        },
      };

      expect(only("a11y/contrast-focus", { ...good, ...written })).toHaveLength(
        2,
      );
    }
  });
});

describe("a11y/target-size", () => {
  it("fails an interactive root under 44 dp on native, counting twice the hitSlop", () => {
    const small = { ...good, minHeight: "2.25rem", minWidth: "2.25rem" };
    const [finding] = only("a11y/target-size-native", {
      ...small,
      native: { hitSlop: 3 },
    });

    expect(finding?.message).toBe(
      "the height of the target is 42dp, under the 44dp minimum",
    );
    expect(
      only("a11y/target-size-native", { ...small, native: { hitSlop: 4 } }),
    ).toEqual([]);
  });

  it("holds the web to 24 px and counts the ::before hit area", () => {
    const tiny = { ...good, minHeight: "1rem", minWidth: "1rem" };

    expect(only("a11y/target-size-web", tiny)).toHaveLength(2);
    expect(
      only("a11y/target-size-web", {
        ...tiny,
        web: {
          "&::before": { minHeight: "48px", minWidth: "48px", ...drawn },
        },
      }),
    ).toEqual([]);
  });

  it("counts a hit area drawn by pseudo.before, in its style or its web, and not another pseudo-element's (#1051)", () => {
    const tiny = { ...good, minHeight: "1rem", minWidth: "1rem" };

    expect(
      only("a11y/target-size-web", {
        ...tiny,
        pseudo: {
          before: { minHeight: "48px", minWidth: "48px", web: drawn },
        },
      }),
    ).toEqual([]);
    expect(
      only("a11y/target-size-web", {
        ...tiny,
        pseudo: {
          before: { web: { minHeight: "48px", minWidth: "48px", ...drawn } },
        },
      }),
    ).toEqual([]);
    expect(
      only("a11y/target-size-web", {
        ...tiny,
        pseudo: {
          after: { minHeight: "48px", minWidth: "48px", web: drawn },
        },
      }),
    ).toHaveLength(2);
    expect(
      only("a11y/target-size-web", {
        ...tiny,
        pseudo: { before: { minHeight: "48px", web: drawn } },
      }),
    ).toHaveLength(1);
  });

  it("counts the pseudo.before hit area of a child, and of a variant that restyles it", () => {
    const tiny = { minHeight: "1rem", minWidth: "1rem" };
    const box = { minHeight: "48px", minWidth: "48px", web: drawn };

    expect(
      only("a11y/target-size-web", {
        children: {
          link: { ...tiny, a11y: { role: "link" }, pseudo: { before: box } },
        },
      }),
    ).toEqual([]);
    expect(
      only("a11y/target-size-web", {
        children: { link: { ...tiny, a11y: { role: "link" } } },
        variants: {
          roomy: { children: { link: { pseudo: { before: box } } } },
        },
      }),
    ).toHaveLength(2);
  });

  it("keeps the base's web declarations of a pseudo.before hit area when a variant adds one to its web", () => {
    const tiny = { ...good, minHeight: "1rem", minWidth: "1rem" };
    const before = { web: { ...drawn, minHeight: "48px", minWidth: "48px" } };
    const tinted = { web: { backgroundColor: color.primary } };

    expect(
      only("a11y/target-size-web", {
        ...tiny,
        pseudo: { before },
        variants: { tone: { pseudo: { before: tinted } } },
      }),
    ).toEqual([]);
    expect(
      only("a11y/target-size-web", {
        ...tiny,
        pseudo: { before },
        variants: {
          flat: { pseudo: { before: { web: { display: "none" } } } },
        },
      }),
    ).toHaveLength(2);
  });

  it("checks a variant that makes the target smaller, and names it", () => {
    const [finding] = only("a11y/target-size-native", {
      ...good,
      variants: { dense: { minHeight: "1.5rem" } },
    });

    expect(finding?.message).toContain("with the dense variant on");
  });

  it("warns when a target has no size to read, also when a variant gives one (the default render has none)", () => {
    const unsized = without(good, ["minHeight", "minWidth"]);

    expect(only("a11y/target-size-unknown", unsized)).toHaveLength(2);
    expect(
      only("a11y/target-size-unknown", {
        ...unsized,
        variants: { md: { minHeight: "2.75rem", minWidth: "2.75rem" } },
      }),
    ).toHaveLength(2);
  });
});

describe("the other checks", () => {
  it("fails a hidden node that is interactive, or a pressed one", () => {
    expect(
      only("a11y/hidden-interactive", {
        ...good,
        a11y: { role: "button", hidden: true },
      }),
    ).toHaveLength(1);
    // a node that responds to presses is operable, with or without a role
    expect(
      only("a11y/hidden-interactive", {
        children: {
          x: { a11y: { hidden: true }, states: { pressed: { opacity: 0.5 } } },
        },
      }),
    ).toHaveLength(1);
    expect(
      only("a11y/hidden-interactive", {
        children: {
          x: {
            a11y: { hidden: true },
            native: { states: { pressed: { opacity: 0.5 } } },
          },
        },
      }),
    ).toHaveLength(1);
    // a pressed announcement alone does not make a node operable
    expect(
      only("a11y/hidden-interactive", {
        children: { x: { a11y: { hidden: true, pressed: true } } },
      }),
    ).toEqual([]);
    expect(
      only("a11y/hidden-interactive", {
        children: { x: { a11y: { hidden: true } } },
      }),
    ).toEqual([]);
  });

  it("fails a variant named for a state that does not set it, so the look cannot go unannounced", () => {
    const [finding] = only("a11y/variant-state", {
      ...good,
      variants: {
        disabled: { opacity: 0.4 },
        loading: { opacity: 0.8 },
        ok: { opacity: 1 },
      },
    });

    expect(finding?.level).toBe("error");
    expect(finding?.path).toBe("BHT__Demo.variants.disabled");
    expect(
      only("a11y/variant-state", { variants: { loading: { opacity: 1 } } })[0]
        ?.message,
    ).toContain("a11y.busy");
    expect(
      only("a11y/variant-state", {
        variants: { disabled: { a11y: { disabled: true } } },
      }),
    ).toEqual([]);
  });

  it("warns about a variant that sets a state under another name", () => {
    const [finding] = only("a11y/variant-state-name", {
      variants: { muted: { a11y: { disabled: true } } },
    });

    expect(finding?.level).toBe("warning");
    expect(
      only("a11y/variant-state-name", {
        variants: { loading: { a11y: { busy: true } } },
      }),
    ).toEqual([]);
  });

  it("warns about states with no role, and lists the keys native has no prop for", () => {
    expect(
      only("a11y/role-missing", { states: { hover: { opacity: 0.9 } } }),
    ).toHaveLength(1);
    expect(
      only("a11y/role-missing", {
        a11y: { role: "button" },
        states: { hover: { opacity: 0.9 } },
      }),
    ).toEqual([]);
    const info = only("a11y/native-unsupported", {
      a11y: { role: "textbox", invalid: true },
      children: { c: { a11y: { level: 2, role: "heading" } } },
    });

    expect(info.map((finding) => finding.level)).toEqual([
      "info",
      "info",
      "info",
    ]);
    expect(info.map((finding) => finding.path)).toEqual([
      "BHT__Demo.a11y.invalid",
      "BHT__Demo.a11y.role",
      "BHT__Demo.children.c.a11y.level",
    ]);
  });

  it("takes a role that needs a name like any other: a tab panel with a focus ring is not role-missing, on the root or on a child", () => {
    // a renderer names such an element where it renders (`a11y: { named: true }`), so the block declares the role
    const panel = { states: { focusVisible: ring } };

    expect(only("a11y/role-missing", panel)).toHaveLength(1);
    expect(
      only("a11y/role-missing", { ...panel, a11y: { role: "tabpanel" } }),
    ).toEqual([]);
    expect(
      only("a11y/role-missing", {
        children: { panel: { ...panel, a11y: { role: "tabpanel" } } },
      }),
    ).toEqual([]);
    // it is not a control: nothing asks it for a target size
    expect(
      run({ ...panel, a11y: { role: "tabpanel" } }).filter(({ id }) =>
        id.startsWith("a11y/target-size"),
      ),
    ).toEqual([]);
  });

  it("holds a combobox, a role that needs a name, to what every control is held to", () => {
    const control = { ...good, a11y: { role: "combobox" } };

    expect(run(control)).toEqual(run(good));
    expect(
      only("a11y/focus-visible", without(control, ["states"])).map(
        (finding) => finding.level,
      ),
    ).toContain("error");
    expect(
      only("a11y/target-size-native", {
        ...control,
        minHeight: "2rem",
      }),
    ).toHaveLength(1);
  });
});

describe("the build", () => {
  it("fails a block whose text color the background swallows, an interactive root with no ring and a target too small, naming each", async () => {
    const failure = await renderBlockOutputs(FAILING).catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(A11yError);
    const message = (failure as Error).message;

    expect(message).toContain("a11y/contrast-text");
    expect(message).toContain("--md-sys-color-secondary");
    expect(message).toContain("--md-sys-color-primary");
    expect(message).toContain("a11y/focus-visible");
    expect(message).toContain("a11y/target-size-native");
    expect(message).toContain("a11y/variant-state");
    expect(message).toContain(`${FAILING}: BHT__A11yFail`);
  });

  it("builds a block that passes everything, under --strict too, with nothing to report", async () => {
    expect(await a11yNotes(PASSING, true)).toEqual([]);
    expect((await renderBlockOutputs(PASSING))[cssPathFor(PASSING)]).toContain(
      "BHT__A11yPass",
    );
  });

  it("holds a web-only package to the web's rules only: a button with a 2rem target and a web focus outline passes build and check", async () => {
    expect(await a11yNotes(WEB_ONLY, true)).toEqual([]);
    expect(Object.keys(await renderBlockOutputs(WEB_ONLY))).toEqual([
      cssPathFor(WEB_ONLY),
      webPathFor(WEB_ONLY),
    ]);
    // the same block in a package that ships native fails the native rules
    const message = await a11yNotes(
      join(HERE, "__fixtures__/a11y-fail.block.ts"),
    ).catch((error: unknown) => (error as Error).message);

    expect(message).toContain("a11y/target-size-native");
  });

  it("lists warnings and info without failing, and fails the warnings under --strict", async () => {
    const states = join(HERE, "__fixtures__/states.block.ts");
    expect((await a11yNotes(states)).join("\n")).toContain("a11y/role-missing");
    await expect(a11yNotes(states, true)).rejects.toBeInstanceOf(A11yError);
  });
});

describe("the definition's a11y at build time", () => {
  it("refuses a label, a role in a variant and a key that is not accessibility, naming the key", () => {
    const where = { file: FILE, path: "BHT__Demo" };

    expect(() => partition("root", { a11y: { label: "Save" } }, where)).toThrow(
      BuildError,
    );
    expect(() => partition("root", { a11y: { label: "Save" } }, where)).toThrow(
      'BHT__Demo.a11y: "label" is a runtime value',
    );
    expect(() =>
      partition("variant", { a11y: { role: "button" } }, where),
    ).toThrow("in a variant");
    expect(() => partition("child", { a11y: { colour: true } }, where)).toThrow(
      '"colour" is not allowed',
    );
  });

  it("writes each node's accessibility in the native structure, and nothing else of it", () => {
    const { structure } = compileNative(
      "BHT__Demo",
      {
        a11y: { role: "button" },
        children: { icon: { a11y: { hidden: true } }, label: {} },
        variants: {
          disabled: {
            a11y: { disabled: true },
            children: { label: { opacity: 0.5 } },
          },
          big: { children: { icon: { a11y: { role: "img" } } } },
        },
      },
      FILE,
    );

    expect(structure).toEqual({
      a11y: { role: "button" },
      children: { icon: { a11y: { hidden: true } }, label: {} },
      variants: {
        disabled: { a11y: { disabled: true }, children: { label: {} } },
        big: { children: { icon: { a11y: { role: "img" } } } },
      },
    });
  });
});

describe("a pseudo-element counts only when the browser draws it (#1051)", () => {
  const plain = without(good, ["states"]);
  const web = (definition: object) =>
    only("a11y/focus-visible", {
      ...definition,
      native: { states: { focusVisible: { borderColor: color.secondary } } },
    });
  const covered = (cover: object, extra: object = {}) =>
    web({
      ...plain,
      ...extra,
      states: { focusVisible: { pseudo: { after: cover } } },
    });
  const tiny = { ...good, minHeight: "1rem", minWidth: "1rem" };
  const hit = (before: object, extra: object = {}) =>
    only("a11y/target-size-web", { ...tiny, ...extra, pseudo: { before } });
  const box = { minHeight: "48px", minWidth: "48px" };

  it("fails a ring on a pseudo-element with no content, or with none or normal", () => {
    expect(covered({ ...ring })).toHaveLength(1);
    expect(covered({ ...ring, web: { content: "none" } })).toHaveLength(1);
    expect(covered({ ...ring, web: { content: "normal" } })).toHaveLength(1);
    expect(covered({ ...ring, web: content })).toEqual([]);
    expect(
      covered({ ...ring, web: { ...content, display: "none" } }),
    ).toHaveLength(1);
  });

  it("takes the content from the state, the node's own pseudo entry, or its &::after block", () => {
    expect(
      covered({ ...ring }, { pseudo: { after: { web: content } } }),
    ).toEqual([]);
    expect(covered({ ...ring }, { web: { "&::after": content } })).toEqual([]);
    expect(
      covered(
        { ...ring },
        { pseudo: { after: { web: { ...content, display: "none" } } } },
      ),
    ).toHaveLength(1);
  });

  it("never counts pseudo-elements that draw no box around the control", () => {
    ["selection", "placeholder", "backdrop", "detailsMarker"].forEach(
      (name) => {
        expect(
          web({
            ...plain,
            states: {
              focusVisible: { pseudo: { [name]: { ...ring, web: content } } },
            },
          }),
        ).toHaveLength(1);
      },
    );
  });

  it("holds a web selector on :focus-visible::after to the same rule", () => {
    const selector = (block: object, extra: object = {}) =>
      web({ ...plain, ...extra, web: { "&:focus-visible::after": block } });

    expect(selector({ outline: "2px solid" })).toHaveLength(1);
    expect(selector({ outline: "2px solid", ...content })).toEqual([]);
    expect(
      selector(
        { outline: "2px solid" },
        { pseudo: { after: { web: content } } },
      ),
    ).toEqual([]);
    expect(
      web({
        ...plain,
        web: {
          "&:focus-visible::selection": { outline: "2px solid", ...content },
        },
      }),
    ).toHaveLength(1);
  });

  it("fails a hit area with no content, no position out of the flow, or display none", () => {
    expect(hit({ ...box })).toHaveLength(2);
    expect(
      hit({ ...box, web: { content: "none", position: "absolute" } }),
    ).toHaveLength(2);
    expect(hit({ ...box, web: content })).toHaveLength(2);
    expect(hit({ ...box, web: { ...drawn, display: "none" } })).toHaveLength(2);
    expect(
      hit({ ...box, web: { ...content, position: "relative" } }),
    ).toHaveLength(2);
    expect(hit({ ...box, web: drawn })).toEqual([]);
    expect(hit({ ...box, web: { ...content, position: "fixed" } })).toEqual([]);
  });

  it("takes the hit area's content from its &::before block of web or from either entry", () => {
    expect(hit({ ...box }, { web: { "&::before": drawn } })).toEqual([]);
    expect(hit({ web: drawn }, { web: { "&::before": box } })).toEqual([]);
    expect(
      only("a11y/target-size-web", {
        ...tiny,
        web: { "&::before": box },
      }),
    ).toHaveLength(2);
  });

  it("never counts a pseudo-element but ::before as a hit area", () => {
    ["after", "selection", "placeholder"].forEach((name) => {
      expect(
        only("a11y/target-size-web", {
          ...tiny,
          pseudo: { [name]: { ...box, web: drawn } },
        }),
      ).toHaveLength(2);
    });
  });
});

describe("the ring and the target under a condition (#1051)", () => {
  const guarded = {
    ...good,
    web: { "&::before": { ...drawn, minHeight: "48px", minWidth: "48px" } },
    minHeight: "1rem",
    minWidth: "1rem",
  };
  const run2 = (definition: object) =>
    run({
      ...definition,
      native: { states: { focusVisible: { borderColor: color.secondary } } },
    }).filter((finding) =>
      ["a11y/focus-visible", "a11y/target-size-web"].includes(finding.id),
    );

  it("passes a node that no condition touches", () => {
    expect(run2(guarded)).toEqual([]);
  });

  it("fails a media entry whose focusVisible state removes the ring", () => {
    const found = run2({
      ...guarded,
      media: {
        reducedMotion: { states: { focusVisible: { outlineStyle: "none" } } },
      },
    });

    expect(found.map((finding) => finding.id)).toEqual(["a11y/focus-visible"]);
    expect(found[0]?.message).toContain("media.reducedMotion");
  });

  it("fails an @media block of web, a width of 0, and a @container block, each by name", () => {
    const removed = { states: { focusVisible: { outlineWidth: 0 } } };

    expect(
      run2({
        ...guarded,
        web: { ...guarded.web, "@media (hover: hover)": removed },
      })[0]?.message,
    ).toContain("@media (hover: hover)");
    expect(
      run2({
        ...guarded,
        web: { ...guarded.web, "@container card (min-width: 20rem)": removed },
      })[0]?.message,
    ).toContain("@container card");
  });

  it("fails a condition that hides the pseudo-element of the ring or of the hit area", () => {
    const ringed = {
      ...without(guarded, ["states"]),
      states: {
        focusVisible: {
          pseudo: { after: { ...ring, web: content } },
        },
      },
    };

    expect(
      run2({
        ...ringed,
        media: { sm: { pseudo: { after: { web: { display: "none" } } } } },
      }).map((f) => f.id),
    ).toEqual(["a11y/focus-visible"]);
    expect(
      run2({
        ...guarded,
        media: { sm: { pseudo: { before: { web: { display: "none" } } } } },
      }).map((f) => f.id),
    ).toEqual(["a11y/target-size-web", "a11y/target-size-web"]);
  });

  it("fails a condition that shrinks the target, naming it", () => {
    const [finding] = run2({
      ...guarded,
      web: {
        ...guarded.web,
        "@media (max-width: 20rem)": {
          pseudo: { before: { web: { minHeight: "10px" } } },
        },
      },
    });

    expect(finding?.message).toContain("under @media (max-width: 20rem)");
  });

  it("checks a query that only contains print or forced-colors, since it applies on screen", () => {
    const removed = { states: { focusVisible: { outlineStyle: "none" } } };

    [
      "@media not print",
      "@media screen, print",
      "@media (forced-colors: none)",
    ].forEach((query) => {
      expect(
        run2({ ...guarded, web: { ...guarded.web, [query]: removed } }).map(
          (f) => f.id,
        ),
      ).toEqual(["a11y/focus-visible"]);
    });
  });

  it("does not count a pseudo-element with visibility hidden or a hit area with pointer-events none", () => {
    expect(
      run2({
        ...guarded,
        media: {
          sm: { pseudo: { before: { web: { pointerEvents: "none" } } } },
        },
      }).map((f) => f.id),
    ).toEqual(["a11y/target-size-web", "a11y/target-size-web"]);
    expect(
      run2({
        ...guarded,
        media: {
          sm: { pseudo: { before: { web: { visibility: "hidden" } } } },
        },
      }).map((f) => f.id),
    ).toEqual(["a11y/target-size-web", "a11y/target-size-web"]);
  });

  it("leaves print and forced colors free to restyle the ring", () => {
    const removed = { states: { focusVisible: { outlineStyle: "none" } } };

    expect(
      run2({
        ...guarded,
        media: { print: removed },
        web: {
          ...guarded.web,
          "@media print": removed,
          "@media (forced-colors: active)": removed,
          "@media  PRINT": removed,
        },
      }),
    ).toEqual([]);
  });

  it("lets a condition that keeps the ring, or that adds to it, pass", () => {
    expect(
      run2({
        ...guarded,
        media: { sm: { states: { focusVisible: { outlineWidth: 4 } } } },
      }),
    ).toEqual([]);
  });

  it("checks a child's own conditions, and a variant's", () => {
    const link = (extra: object) => ({
      children: {
        link: {
          ...guarded,
          a11y: { role: "link" },
          ...extra,
        },
      },
    });

    expect(
      run2(
        link({
          media: { sm: { states: { focusVisible: { outlineWidth: 0 } } } },
        }),
      ),
    ).toHaveLength(1);
    expect(
      run2({
        ...link({}),
        variants: {
          quiet: {
            children: {
              link: {
                media: {
                  sm: { states: { focusVisible: { outlineWidth: 0 } } },
                },
              },
            },
          },
        },
      }),
    ).toHaveLength(1);
  });
});
