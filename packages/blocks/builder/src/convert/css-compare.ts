import postcss from "postcss";
import { splitFlexFlow } from "./flex-flow.js";
import { specificity, subjectOf } from "./specificity.js";

/** `var(--x, fallback)` as `var(--x)`: a block's fallbacks are the token's own (contract D1). */
const withoutFallbacks = (value: string): string => {
  let out = "";
  let index = 0;

  while (index < value.length) {
    if (value.startsWith("var(", index)) {
      let depth = 1;
      let end = index + 4;

      while (depth > 0 && end < value.length) {
        depth += { "(": 1, ")": -1 }[value[end] ?? ""] ?? 0;
        end += 1;
      }
      out += `var(${value
        .slice(index + 4, end - 1)
        .split(",")[0]
        ?.trim()})`;
      index = end;
    } else {
      out += value[index];
      index += 1;
    }
  }

  return out;
};

/** Whitespace as one space, none inside parentheses: Prettier lays a value out its own way. */
const tidy = (text: string): string =>
  text
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .trim();

/** A selector tidied, with an unquoted attribute value quoted (`[data-type=task]` and `[data-type="task"]` are the same selector). */
const tidySelector = (selector: string): string =>
  tidy(selector)
    .replace(/\[([\w-]+)=([^\]"'\s]+)\]/g, '[$1="$2"]')
    // `:nth-child(3n+2)` and `:nth-child(3n + 2)` are one selector
    .replace(/:nth-child\((\d+n)\s*\+\s*(\d+)\)/g, ":nth-child($1 + $2)");

/** `flex-flow: row wrap` as its longhands, the one left out the initial value; a value that is not plain words stays as written. */
const flexFlowLonghands = (value: string): string[] => {
  const flow = splitFlexFlow(value.split(" "));

  return flow
    ? [`flex-direction: ${flow.direction}`, `flex-wrap: ${flow.wrap}`]
    : [`flex-flow: ${value}`];
};

/** The shorthands the block writes as longhands (contract 8.3, difference 2). */
const longhands = (prop: string, value: string): string[] => {
  const [width, style, color] = value.split(" ");
  const table: Record<string, string[]> = {
    background: [`background-color: ${value}`],
    "flex-flow": flexFlowLonghands(value),
    "text-decoration": [`text-decoration-line: ${value}`],
    outline: [
      `outline-width: ${width}`,
      `outline-style: ${style}`,
      `outline-color: ${color}`,
    ],
  };

  return table[prop] ?? [`${prop}: ${value}`];
};

/**
 * Selector (with its media query) to its declarations, property to value, the rules of one selector read in
 * order so the last value of a property is the one that is left (what the cascade keeps, the fallback of a
 * property written twice apart).
 */
export const declarationsBySelector = (
  css: string,
): Map<string, Map<string, string>> => {
  const found = new Map<string, Map<string, string>>();

  const root = postcss.parse(css);

  // an `@page` block has declarations of its own and margin boxes, no rules: each is kept under its own key
  root.walkAtRules("page", (page) => {
    const map = new Map<string, string>();

    page.each((child) => {
      if (child.type === "decl") {
        map.delete(child.prop);
        map.set(child.prop, tidy(child.value));
      } else if (child.type === "atrule") {
        const box = new Map<string, string>();

        child.each((inner) => {
          if (inner.type === "decl") {
            box.set(inner.prop, tidy(withoutFallbacks(tidy(inner.value))));
          }
        });
        found.set(`@page ${page.params} @${child.name}`, box);
      }
    });
    found.set(`@page ${page.params}`, map);
  });
  root.walkRules((rule) => {
    const parent = rule.parent as postcss.AtRule | undefined;
    const context =
      parent?.type === "atrule"
        ? `@${/keyframes/.test(parent.name) ? "keyframes" : parent.name} ${parent.params} `
        : "";

    rule.selectors.forEach((selector) => {
      const key = `${context}${tidySelector(selector)}`;
      const map = found.get(key) ?? new Map<string, string>();

      rule.walkDecls((declaration) => {
        const value = tidy(withoutFallbacks(tidy(declaration.value)));

        longhands(declaration.prop, value).forEach((line) => {
          const [prop = "", ...rest] = line.split(": ");

          // delete first: the map keeps the order the properties were last written in
          map.delete(prop);
          map.set(prop, rest.join(": "));
        });
      });
      found.set(key, map);
    });
  });

  return found;
};

/** The properties of a declaration list grouped by family (`border`, `margin`, ...), in the order written: a shorthand and its longhands must keep their order. */
const familyOrder = (
  map: ReadonlyMap<string, string> | undefined,
): string[] => {
  const groups = new Map<string, string[]>();

  [...(map?.keys() ?? [])].forEach((prop) => {
    // a radius is not reset by the `border` shorthand, so it is a family of its own
    const family = /^border(-[a-z]+)*-radius$/.test(prop)
      ? "radius"
      : (prop.split("-")[0] ?? prop);

    groups.set(family, [...(groups.get(family) ?? []), prop]);
  });

  return [...groups]
    .map(([family, props]) => `${family}:${props.join(">")}`)
    .sort();
};

interface Win {
  readonly value: string;
  readonly selector: string;
  readonly media: string;
  readonly spec: number;
}

interface Written {
  readonly selector: string;
  readonly media: string;
  readonly spec: number;
  readonly declarations: ReadonlyArray<readonly [string, string]>;
}

/** The widths (in rem) a page is evaluated at: below the first breakpoint, and at each one. */
const WIDTHS = [0, 40, 48, 64, 80, 96];

/**
 * Whether a media or container condition holds at a width and with or without reduced motion: `print` never (the
 * screen is what is compared), a container query by its `min-width` as if the container were the window; a
 * condition not known holds.
 */
const holds = (media: string, width: number, reduced: boolean): boolean =>
  media === "" ||
  media.split(/\s+and\s+/).every((part) => {
    const min = /\(min-width:\s*([\d.]+)rem\)/.exec(part.trim());
    const max = /^\(max-width:\s*([\d.]+)rem\)$/.exec(part.trim());
    let result = true;

    if (part.trim() === "print") {
      result = false;
    } else if (min) {
      result = width >= Number(min[1]);
    } else if (max) {
      result = width <= Number(max[1]);
    } else if (/prefers-reduced-motion:\s*reduce/.test(part)) {
      result = reduced;
    }

    return result;
  });

/** The block's root class: the first class of the first rule (`BHT__Demo` of `.BHT__Demo__label`). */
const rootOf = (rules: readonly Written[]): string =>
  /^\.((?:[A-Z0-9]+__)?[A-Z][A-Za-z0-9]*)/.exec(
    rules[0]?.selector ?? "",
  )?.[1] ?? "";

const writtenRules = (css: string): Written[] => {
  const found: Written[] = [];

  postcss.parse(css).walkRules((rule) => {
    const parent = rule.parent as postcss.AtRule | undefined;

    if (parent?.type === "atrule" && /keyframes/.test(parent.name)) {
      return;
    }
    const media = parent?.type === "atrule" ? parent.params : "";
    const declarations: Array<readonly [string, string]> = [];

    rule.walkDecls((declaration) => {
      const value = tidy(withoutFallbacks(tidy(declaration.value)));

      longhands(declaration.prop, value).forEach((line) => {
        const [prop = "", ...rest] = line.split(": ");

        declarations.push([prop, rest.join(": ")]);
      });
    });
    rule.selectors.forEach((selector) =>
      found.push({
        selector: tidySelector(selector),
        media,
        spec: specificity(selector),
        declarations,
      }),
    );
  });

  return found;
};

/**
 * The declaration that wins each property of each element (and pseudo-element), at each width and with and
 * without reduced motion: the most specific, the later of equal ones. A media rule applies together with the
 * base rules and the other queries that hold, so this is what the page shows, where per-selector sets cannot
 * see two rules swap places.
 */
export const winners = (css: string): Map<string, Win> => {
  const found = new Map<string, Win>();
  const rules = writtenRules(css);
  const root = rootOf(rules);

  WIDTHS.forEach((width) =>
    [false, true].forEach((reduced) =>
      rules
        .filter((rule) => holds(rule.media, width, reduced))
        .forEach((rule) =>
          rule.declarations.forEach(([prop, value]) => {
            const key = `${width}rem${reduced ? " reduced" : ""}|${subjectOf(rule.selector, root)}|${prop}`;
            const current = found.get(key);

            if (!current || rule.spec >= current.spec) {
              found.set(key, {
                value,
                selector: rule.selector,
                media: rule.media,
                spec: rule.spec,
              });
            }
          }),
        ),
    ),
  );

  return found;
};

/** Where the winner of a property differs between the stylesheet's CSS and the block's. */
const winnerDifferences = (
  today: string,
  block: string,
  ignored: readonly string[],
): string[] => {
  const after = winners(block);
  const before = winners(today);

  return [...before]
    .filter(
      ([, win]) =>
        !ignored.includes(win.selector) &&
        !ignored.includes(`@media ${win.media} ${win.selector}`),
    )
    .flatMap(([key, win]) => {
      const other = after.get(key);

      return other && other.value === win.value
        ? []
        : [
            `${key}: ${win.selector} wins with ${win.value}, in the block ${other ? `${other.selector} wins with ${other.value}` : "nothing is set"}`,
          ];
    });
};

/**
 * Where the CSS of the block differs from the stylesheet's: a selector one has and the other lacks, the same
 * selector with other declarations, or properties of one family (a shorthand and its longhands) in another order.
 * `ignored` are selectors of the stylesheet the converter left in it.
 */
export const differences = (
  today: string,
  block: string,
  ignored: readonly string[] = [],
): string[] => {
  const before = declarationsBySelector(today);
  const after = declarationsBySelector(block);
  const problems: string[] = [];

  ignored.forEach((selector) => before.delete(selector));
  [...new Set([...before.keys(), ...after.keys()])].forEach((selector) => {
    const a = [...(before.get(selector) ?? [])]
      .map(([p, v]) => `${p}: ${v}`)
      .sort();
    const b = [...(after.get(selector) ?? [])]
      .map(([p, v]) => `${p}: ${v}`)
      .sort();

    if (
      !before.has(selector) ||
      !after.has(selector) ||
      a.join(";") !== b.join(";")
    ) {
      problems.push(
        `${selector}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`,
      );
    } else if (
      familyOrder(before.get(selector)).join(";") !==
      familyOrder(after.get(selector)).join(";")
    ) {
      problems.push(
        `${selector}: the order of ${JSON.stringify(familyOrder(before.get(selector)))} != ${JSON.stringify(familyOrder(after.get(selector)))}`,
      );
    }
  });

  return [...problems, ...winnerDifferences(today, block, ignored)];
};
