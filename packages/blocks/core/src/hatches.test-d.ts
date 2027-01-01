import { describe, it } from "vitest";
import { css } from "./css.js";
import { defineBlock } from "./define-block.js";
import { fakeToken } from "./fake-tokens.js";
import { useBlock as useNativeBlock } from "./use-block.native.js";
import { useBlock } from "./use-block.js";

const duration = fakeToken<"duration">("md-sys-motion-duration-short2");

const list = defineBlock("BHT__List", {
  display: "flex",
  states: { hover: { opacity: 0.9 }, pressed: { opacity: 0.7 } },
  media: { md: { padding: 16 }, reducedMotion: { opacity: 1 } },
  web: {
    cursor: "pointer",
    WebkitLineClamp: 2,
    "-webkit-box-orient": "vertical",
    transition: css`opacity ${duration}`,
    "&::after": { content: '""' },
    "@keyframes spin": { to: { transform: "rotate(1turn)" } },
  },
  native: {
    elevation: 2,
    hitSlop: { top: 6, bottom: 6 },
    states: { pressed: { opacity: 0.5 } },
  },
  children: {
    row: { nth: { notFirst: { borderTopWidth: 1 } } },
    cap: { fontSize: 12 },
  },
  variants: {
    dense: {
      nth: { odd: { backgroundColor: "#eeeeee" } },
      children: { cap: { nth: { last: { marginBottom: 0 } } } },
    },
  },
});

describe("the keys states, nth, media, web and native", () => {
  it("accepts each at the root, a child and a variant", () => {
    defineBlock("BHT__Ok", {
      states: { hover: {}, focusVisible: {}, pressed: {} },
      nth: {
        first: {},
        last: {},
        odd: {},
        even: {},
        notFirst: {},
        notLast: {},
      },
      media: { sm: {}, md: {}, lg: {}, xl: {}, xxl: {}, reducedMotion: {} },
      children: { a: { states: { hover: { opacity: 1 } } } },
      variants: { v: { media: { sm: { opacity: 1 } } } },
    });
  });

  it("refuses a name the vocabulary does not have", () => {
    // @ts-expect-error `visited` is not a state
    defineBlock("BHT__Bad", { states: { visited: {} } });
    // @ts-expect-error `third` is not an nth key
    defineBlock("BHT__Bad", { nth: { third: {} } });
    // @ts-expect-error `xs` is not a breakpoint
    defineBlock("BHT__Bad", { media: { xs: {} } });
    // @ts-expect-error the same in a child
    defineBlock("BHT__Bad", { children: { a: { states: { visited: {} } } } });
  });

  it("accepts web declarations and selector blocks in every media entry, and no at-rule (#578, #580)", () => {
    defineBlock("BHT__Ok", {
      children: {
        a: { media: { reducedMotion: { web: { animation: "none" } } } },
      },
      variants: {
        v: {
          media: { reducedMotion: { opacity: 1, web: { transition: "none" } } },
        },
      },
    });
    defineBlock("BHT__Ok", {
      media: {
        md: { web: { gridTemplateAreas: '"a b"', "--gap": "1rem" } },
        maxSm: { web: { backgroundImage: "none" } },
        print: { web: { "& a::after": { content: '" (x)"' } } },
      },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error a media entry's web holds no at-rule
      media: { md: { web: { "@container x (min-width: 1rem)": {} } } },
    });
    // @ts-expect-error `xs` is not a media key
    defineBlock("BHT__Bad", { media: { xs: {} } });
  });

  it("accepts @container on every node and @page on the root only (#580)", () => {
    defineBlock("BHT__Ok", {
      web: {
        "@page sheet": { size: "letter", "@top-left": { content: '""' } },
        "@container bar (min-width: 64rem)": { gap: "1rem", "&:hover": {} },
      },
      children: {
        a: {
          web: { "@container bar (min-width: 64rem)": { display: "none" } },
        },
      },
      variants: {
        v: { web: { "@container bar (min-width: 64rem)": { opacity: 1 } } },
      },
    });
    defineBlock("BHT__Bad", {
      children: {
        // @ts-expect-error @page is valid in the root's web only
        a: { web: { "@page sheet": { size: "letter" } } },
      },
    });
  });

  it("accepts @media on every node, and not inside a media entry (#866)", () => {
    defineBlock("BHT__Ok", {
      web: {
        "@media (min-width: 37.5rem) and (min-height: 46rem)": {
          gap: "1rem",
          "&:hover": {},
        },
      },
      children: {
        a: { web: { "@media (hover: hover)": { display: "none" } } },
      },
      variants: { v: { web: { "@media (hover: hover)": { opacity: 1 } } } },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error a media entry's web holds no at-rule
      media: { md: { web: { "@media (hover: hover)": {} } } },
    });
  });

  it("refuses a web-only property in a state, and a style property that is not universal", () => {
    // @ts-expect-error `cursor` is web-only: it goes in `web`
    defineBlock("BHT__Bad", { states: { hover: { cursor: "pointer" } } });
    // a state holds a web of declarations (`block lint` and `defineBlock` refuse a selector block in it)
    defineBlock("BHT__Ok", {
      states: { hover: { web: { cursor: "pointer" } } },
    });
  });

  it("refuses a native-only property outside native", () => {
    // @ts-expect-error `elevation` is native-only
    defineBlock("BHT__Bad", { elevation: 1 });
    // @ts-expect-error a native hatch holds native-only and universal properties
    defineBlock("BHT__Bad", { native: { cursor: "pointer" } });
  });
});

describe("what only the root may carry", () => {
  it("accepts @keyframes in the root's web and hitSlop in its native", () => {
    defineBlock("BHT__Ok", {
      web: { "@keyframes spin": { to: { transform: "rotate(1turn)" } } },
      native: { hitSlop: 4 },
    });
  });

  it("refuses @keyframes in the web of a variant, a child and a variant's child", () => {
    defineBlock("BHT__Bad", {
      variants: {
        v: {
          // @ts-expect-error @keyframes is valid in the root's web only
          web: { "@keyframes spin": { to: { opacity: 1 } } },
        },
      },
    });
    defineBlock("BHT__Bad", {
      children: {
        a: {
          // @ts-expect-error @keyframes is valid in the root's web only
          web: { "@keyframes spin": { to: { opacity: 1 } } },
        },
      },
    });
    defineBlock("BHT__Bad", {
      children: { a: {} },
      variants: {
        v: {
          children: {
            a: {
              // @ts-expect-error @keyframes is valid in the root's web only
              web: { "@keyframes spin": { to: { opacity: 1 } } },
            },
          },
        },
      },
    });
  });

  it("refuses hitSlop in the native of a variant, a child and a variant's child", () => {
    defineBlock("BHT__Bad", {
      variants: {
        // @ts-expect-error hitSlop is valid on the root only
        v: { native: { hitSlop: 4 } },
      },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error hitSlop is valid on the root only
      children: { a: { native: { hitSlop: 4 } } },
    });
    defineBlock("BHT__Bad", {
      children: { a: {} },
      variants: {
        v: {
          // @ts-expect-error hitSlop is valid on the root only
          children: { a: { native: { hitSlop: 4 } } },
        },
      },
    });
  });
});

describe("what a state may nest", () => {
  it("accepts the children the block declares, with style properties only", () => {
    defineBlock("BHT__Ok", {
      children: { label: {} },
      states: { hover: { opacity: 1, children: { label: { opacity: 0.5 } } } },
      variants: {
        v: { states: { pressed: { children: { label: { opacity: 0 } } } } },
      },
    });
  });

  it("refuses a child the block does not declare, in the root's state and in a variant's", () => {
    defineBlock("BHT__Bad", {
      children: { label: {} },
      // @ts-expect-error `nope` is not a child of the block
      states: { hover: { children: { nope: { opacity: 1 } } } },
    });
    defineBlock("BHT__Bad", {
      children: { label: {} },
      variants: {
        // @ts-expect-error `nope` is not a child of the block
        v: { states: { hover: { children: { nope: {} } } } },
      },
    });
  });

  it("accepts the declared children in a child's own state, in a child of a variant too, and refuses one the block does not declare", () => {
    defineBlock("BHT__Ok", {
      children: {
        more: {
          states: { open: { children: { label: { opacity: 0 } } } },
        },
        label: {},
      },
      variants: {
        v: {
          children: {
            more: { states: { open: { children: { label: { opacity: 1 } } } } },
          },
        },
      },
    });
    defineBlock("BHT__Bad", {
      children: {
        // @ts-expect-error `nope` is not a child of the block
        more: { states: { open: { children: { nope: { opacity: 1 } } } } },
      },
    });
  });

  it("accepts the declared children in an nth entry of the root, a variant and a child, and refuses one the block does not declare or more than a state's child holds (#1051)", () => {
    defineBlock("BHT__Ok", {
      children: {
        row: {
          nth: {
            last: {
              marginBottom: 0,
              children: {
                cell: { opacity: 0, pseudo: { after: { opacity: 1 } } },
              },
            },
            "3n+2": { children: { cell: { web: { display: "none" } } } },
          },
        },
        cell: {},
      },
      nth: { first: { children: { cell: { opacity: 0 } } } },
      variants: {
        v: {
          nth: { odd: { children: { cell: { opacity: 1 } } } },
          children: {
            row: { nth: { even: { children: { cell: { opacity: 1 } } } } },
          },
        },
      },
    });
    defineBlock("BHT__Bad", {
      children: {
        row: {
          // @ts-expect-error `nope` is not a child of the block
          nth: { last: { children: { nope: { opacity: 1 } } } },
        },
      },
    });
    defineBlock("BHT__Bad", {
      children: {
        row: {
          // @ts-expect-error a nested child holds no nth
          nth: { last: { children: { cell: { nth: {} } } } },
        },
        cell: {},
      },
    });
    defineBlock("BHT__Bad", {
      children: { cell: {} },
      // @ts-expect-error an nth entry of a media entry holds style properties only
      media: { md: { nth: { first: { children: { cell: {} } } } } },
    });
  });

  it("accepts web declarations in a nested child", () => {
    defineBlock("BHT__Ok", {
      children: { label: {} },
      states: {
        hover: { children: { label: { web: { display: "inline" } } } },
      },
    });
  });

  it("refuses more than style properties, pseudo and web in a nested child, and more than style properties in an entry", () => {
    defineBlock("BHT__Bad", {
      children: { label: {} },
      // @ts-expect-error a nested child holds no nth
      states: { hover: { children: { label: { nth: {} } } } },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error a state entry has no cursor: it is web-only
      states: { hover: { opacity: 1, cursor: "pointer" } },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error an nth entry has no cursor either
      nth: { first: { opacity: 1, cursor: "pointer" } },
    });
  });
});

describe("the position of a child with nth", () => {
  it("is required on both platforms for a child that has nth, in its own entry or under a variant", () => {
    const [, web] = useBlock(list, {});
    const [, native] = useNativeBlock(list, {});

    web("row", { position: { index: 0, count: 3 } });
    native("row", { position: { index: 0, count: 3 } });
    web("cap", { position: { index: 0, count: 3 } });
    // @ts-expect-error row has nth: its position is required
    web("row");
    // @ts-expect-error row has nth: its position is required
    native("row");
    // @ts-expect-error cap has nth under the dense variant: its position is required
    native("cap");
  });

  it("is optional for the root, and a child without nth needs none", () => {
    const plain = defineBlock("BHT__Plain", { children: { a: {} } });
    const [, child] = useNativeBlock(
      plain,
      {},
      { position: { index: 0, count: 2 } },
    );

    useNativeBlock(list, {}, { position: { index: 1, count: 4 } });
    useBlock(list, {}, { position: { index: 1, count: 4 } });
    useNativeBlock(list, {});
    child("a");
  });
});

describe("the named keys of a node (contract 984)", () => {
  const sheet = defineBlock("BHT__Sheet", { variants: { print: {} } });

  it("accepts pseudo, every state, unless, a state's own state, an nth formula and inside", () => {
    defineBlock("BHT__Named", {
      pseudo: { before: {}, after: { opacity: 1, web: { content: '""' } } },
      states: {
        hover: { unless: { states: ["disabled"], variants: ["busy"] } },
        focus: {},
        focusWithin: {},
        focusVisibleWithin: {},
        disabled: {},
        empty: {},
        invalid: {},
        delayedOpen: {},
        pressed: { states: { hover: { opacity: 1 } } },
      },
      nth: { lastOfMany: {}, "3n": {}, "3n+2": {} },
      inside: [{ block: sheet, variant: "print", opacity: 1 }],
      variants: { busy: {} },
    });
  });

  it("refuses a pseudo-element and a variant of the other block that do not exist", () => {
    // @ts-expect-error `marker` is not a pseudo-element
    defineBlock("BHT__Bad", { pseudo: { marker: {} } });
    // @ts-expect-error `dark` is not a variant of the Sheet
    defineBlock("BHT__Bad2", { inside: [{ block: sheet, variant: "dark" }] });
  });
});

describe("the named keys of a media entry and of an at-rule block (contract 984, section 5)", () => {
  it("accepts pseudo, states and nth in a media entry", () => {
    defineBlock("BHT__Ok", {
      media: {
        print: { pseudo: { before: { web: { display: "none" } } } },
        reducedMotion: { pseudo: { after: { opacity: 0 } } },
        md: {
          nth: { first: { opacity: 1 } },
          states: {
            hover: {
              opacity: 1,
              pseudo: { after: { opacity: 1 } },
              unless: { states: ["disabled"] },
              states: { pressed: { opacity: 0.5 } },
            },
            open: { opacity: 1 },
          },
        },
      },
      children: { a: { media: { sm: { pseudo: { after: { opacity: 1 } } } } } },
    });
  });

  it("refuses what a media entry does not hold", () => {
    // @ts-expect-error a media entry has no children
    defineBlock("BHT__Bad", { media: { md: { children: {} } } });
    // @ts-expect-error a media entry has no inside
    defineBlock("BHT__Bad", { media: { md: { inside: [] } } });
    defineBlock("BHT__Bad", {
      // @ts-expect-error `nope` is not a pseudo-element
      media: { md: { pseudo: { nope: {} } } },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error a state of a media entry nests no children
      media: { md: { states: { hover: { children: {} } } } },
    });
  });

  it("accepts the named keys in an @media and an @container block of web, and no selector key a named one replaces", () => {
    defineBlock("BHT__Ok", {
      web: {
        "@media (min-width: 37.5rem) and (min-height: 46rem)": {
          display: "grid",
          pseudo: { after: { opacity: 0 } },
          states: { hover: { opacity: 1 } },
          nth: { odd: { opacity: 1 } },
        },
        "@container site-header (min-width: 64rem)": {
          pseudo: { before: { web: { content: '""' } } },
        },
      },
    });
  });

  it("has the open state, with its pseudo and its nested states", () => {
    defineBlock("BHT__Ok", {
      states: {
        open: {
          opacity: 1,
          pseudo: { after: { opacity: 0 } },
          states: { hover: { opacity: 0.5 } },
          unless: { states: ["disabled"] },
        },
        hover: { unless: { states: ["open"] } },
      },
    });
  });
});
