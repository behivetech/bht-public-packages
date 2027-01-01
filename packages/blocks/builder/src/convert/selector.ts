import { escape } from "./escape.js";
import {
  END,
  KEBAB,
  placementOf,
  type NoMatch,
  type Placement,
  type Target,
} from "./placement.js";
import { toKey } from "./to-key.js";

export type { NoMatch, Placement, Target, Unless } from "./placement.js";

export interface Match {
  readonly target: Target;
  readonly placement: Placement;
  /** The selector after the node's own, as written (`:hover`, `::after`): what a state or a pseudo-element was read from. */
  readonly rest: string;
  /** Whether the rule named the block's own child under the root or a modifier (`.Root .Root__x`), and is written on that child. */
  readonly moved?: boolean;
}

const named = (kebab: string | undefined, what: string): string | NoMatch => {
  const key = kebab ? toKey(kebab) : undefined;

  return key ?? { problem: `"${kebab}" has no single camelCase ${what} name` };
};

/**
 * The block's own child a descendant selector names (` .Root__x`, with whatever follows it) under the root or a
 * modifier: the rule is about that child's node, so it is written there, with one class less of specificity.
 * `undefined` for any other selector; a child name with no single key is the problem it is.
 */
const ownChild = (
  target: Target,
  rest: string,
  root: string,
): { target: Target; rest: string } | NoMatch | undefined => {
  const found = new RegExp(`^ \\.${escape(root)}__(${KEBAB})${END}(.*)$`).exec(
    rest,
  );
  const child = found ? named(found[1], "child") : undefined;
  let moved: { target: Target; rest: string } | NoMatch | undefined;

  if (typeof child === "object") {
    moved = child;
  } else if (child && (target.scope === "root" || target.scope === "variant")) {
    moved = {
      target:
        target.scope === "root"
          ? { scope: "child", child }
          : { scope: "variantChild", variant: target.variant, child },
      rest: found?.[2] ?? "",
    };
  }

  return moved;
};

/** What the selector after the node's own asks, as a match, or why it has no place. */
const readRest = (
  target: Target,
  rest: string,
  root: string,
): Match | NoMatch => {
  const own = ownChild(target, rest, root);
  const where = own ?? { target, rest };
  const placement = "problem" in where ? where : placementOf(where.rest, root);

  return "problem" in placement
    ? placement
    : { ...where, placement, ...(own ? { moved: true } : {}) };
};

/** Whether something comes before the block in the selector: an ancestor such as `.Dark .Root` or `:root[data-theme=dark] .Root__child`. */
const under = (selector: string, root: string): boolean => {
  const block = `\\.${escape(root)}(?:__|--|(?![\\w-]))`;

  return (
    !new RegExp(`^${block}`).test(selector) && new RegExp(block).test(selector)
  );
};

/**
 * Reads one selector of the compiled stylesheet: which node of the block it styles (the root, a child, a
 * modifier of the root, a child while a modifier is on) and what it asks of it (the node itself, a named state,
 * a pseudo-element, a position), or why the block has no form for it. A rule that names a child under the root
 * (`.Root .Root__x`) is written on that child (`moved`), one class less of specificity, which the caller checks.
 *
 * @param selector One selector, not a list.
 * @param root The block's root class name, `BHT__Button`.
 */
export const matchSelector = (
  selector: string,
  root: string,
): Match | NoMatch => {
  const r = escape(root);
  const forms: ReadonlyArray<
    readonly [RegExp, (m: RegExpExecArray) => Target | NoMatch]
  > = [
    [
      new RegExp(`^\\.${r}--(${KEBAB}) \\.${r}__(${KEBAB})${END}`),
      (m) => {
        const variant = named(m[1], "modifier");
        const child = named(m[2], "child");

        return typeof variant === "string" && typeof child === "string"
          ? { scope: "variantChild", variant, child }
          : {
              problem: [variant, child]
                .filter((x) => typeof x !== "string")
                .map((x) => (x as NoMatch).problem)
                .join("; "),
            };
      },
    ],
    [
      new RegExp(`^\\.${r}--(${KEBAB})\\.${r}${END}`),
      (m) => {
        const variant = named(m[1], "modifier");

        return typeof variant === "string"
          ? { scope: "variant", variant }
          : variant;
      },
    ],
    [
      // `.Root.Root--on` is `.Root--on.Root` the other way round: the same element, the same specificity
      new RegExp(`^\\.${r}\\.${r}--(${KEBAB})${END}`),
      (m) => {
        const variant = named(m[1], "modifier");

        return typeof variant === "string"
          ? { scope: "variant", variant }
          : variant;
      },
    ],
    [
      new RegExp(`^\\.${r}__(${KEBAB})${END}`),
      (m) => {
        const child = named(m[1], "child");

        return typeof child === "string" ? { scope: "child", child } : child;
      },
    ],
    [new RegExp(`^\\.${r}${END}`), () => ({ scope: "root" })],
  ];
  const compound = new RegExp(`^\\.${r}--${KEBAB}\\.${r}--${KEBAB}`).test(
    selector,
  );
  let result: Match | NoMatch;

  if (selector === `:root:has(.${root})`) {
    result = {
      problem: `it styles the document root while the block is on the page, which a block never does: the component that owns the printed content takes a prop that turns on a variant, and the variant's own \`print\` media entry sets \`page\``,
    };
  } else if (compound) {
    result = {
      problem:
        "it combines two modifiers, which a block does not do (contract D9: put the rule in one variant, as the contract's Button does for its sizes)",
    };
  } else {
    result = {
      problem: `it does not start with the root, a child, a modifier of the root (\`.${root}--x.${root}\`) or a child under a modifier${
        under(selector, root)
          ? "; a rule under an ancestor is converted by hand"
          : ""
      }`,
    };
  }

  for (const [pattern, read] of forms) {
    const found = pattern.exec(selector);

    if (found) {
      const target = read(found);

      result =
        "problem" in target
          ? target
          : readRest(target, selector.slice(found[0].length), root);
      if (
        "placement" in result &&
        result.placement.kind === "state" &&
        (result.placement.unless?.variants.length ?? 0) > 0 &&
        (result.target.scope === "child" ||
          result.target.scope === "variantChild")
      ) {
        result = {
          problem:
            "a child's state cannot be excluded by a modifier of the root (`unless.variants` is valid on the root and on a variant only): the modifier class is on the root element, so the web's `:not()` on the child would always match",
        };
      }
      break;
    }
  }

  return result;
};
