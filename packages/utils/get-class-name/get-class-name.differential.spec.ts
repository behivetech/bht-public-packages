/* eslint-disable @typescript-eslint/no-explicit-any -- the vendored legacy code below is kept as it was written */
import { describe, expect, it } from "vitest";
import { classNames } from "./class-names.js";
import { getClassName } from "./get-class-name.js";

/*
 * What this package did before it stopped using the `classnames` package, kept
 * here as the reference the new code must match byte for byte.
 *
 * `legacyClassNames` is `classnames@2.5.1`'s `index.js`, whose license follows.
 *   Copyright (c) 2018 Jed Watson. Licensed under the MIT License (MIT).
 *   http://jedwatson.github.io/classnames
 * `legacyGetClassName` is this package's `getClassName` as it was, calling it.
 */
const hasOwn = {}.hasOwnProperty;

function legacyClassNames(...args: any[]): string {
  let classes: any = "";

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg) {
      classes = appendClass(classes, parseValue(arg));
    }
  }

  return classes;
}

function parseValue(arg: any): any {
  if (typeof arg === "string" || typeof arg === "number") {
    return arg;
  }
  if (typeof arg !== "object") {
    return "";
  }
  if (Array.isArray(arg)) {
    return legacyClassNames(...arg);
  }
  if (
    arg.toString !== Object.prototype.toString &&
    !arg.toString.toString().includes("[native code]")
  ) {
    return arg.toString();
  }
  let classes = "";
  for (const key in arg) {
    if (hasOwn.call(arg, key) && arg[key]) {
      classes = appendClass(classes, key);
    }
  }
  return classes;
}

function appendClass(value: any, newClass: any): any {
  if (!newClass) {
    return value;
  }
  if (value) {
    return value + " " + newClass;
  }
  return value + newClass;
}

const legacyGetClassName = ({
  className,
  modifiers = {},
  rootClass,
  styles = {},
}: {
  className?: string;
  modifiers?: { [key: string]: boolean };
  rootClass: string;
  styles?: { [key: string]: string };
}): [string, (childClassName: string) => string] => {
  function getModifiers() {
    const updatedModifiers: { [key: string]: boolean } = {};
    const modifierKeys = Object.keys(modifiers);
    if (modifierKeys.length) {
      modifierKeys.forEach((modKey) => {
        const classKey = `${rootClass}--${modKey}`;
        const newClassName: string = styles[classKey] || classKey;

        updatedModifiers[newClassName] = modifiers[modKey] ?? false;
      });
    }

    return updatedModifiers;
  }

  function getChildClass(childClassName: string) {
    const classKey = `${rootClass}__${childClassName}`;
    return styles[classKey] || classKey;
  }

  function getRootStyles() {
    return legacyClassNames(
      className,
      {
        ...getModifiers(),
      },
      styles[rootClass] || rootClass,
    );
  }

  return [getRootStyles(), getChildClass];
};

/**
 * Generated cases per run. Seeded, so every run checks the same inputs. The
 * equivalence was established at 60 000 and 100 000 cases when the joiner was
 * written; CI keeps a sample sized to finish well inside the default test
 * timeout on a 2-core runner.
 */
const GET_CLASS_NAME_CASES = 6_000;
const CLASS_NAMES_CASES = 10_000;

/** A small seeded generator, so a failure names the case that caused it. */
const seeded = (seed: number) => {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

type Random = () => number;
const pick = <T>(random: Random, list: readonly T[]): T =>
  list[Math.floor(random() * list.length)] as T;
const between = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));

/** Block names as the registry and the apps write them, plus names that stress the lookups. */
const ROOTS = [
  "Button",
  "BHT__Button",
  "BHT__SiteHeader",
  "AdminOrders",
  "AboutSection",
  "a",
  "my-component",
  "Root Class",
  "",
  "0",
  "constructor",
  "toString",
  "hasOwnProperty",
  "valueOf",
];

/** Modifier names the call sites use, the dynamic ones (`[variant]`, `` [`padding-${padding}`] ``) as their values, and odd ones. */
const MODIFIERS = [
  "active",
  "busy",
  "checked",
  "closed",
  "conflict",
  "cover",
  "current",
  "currentChecked",
  "dark",
  "disabled",
  "draft",
  "dragging",
  "empty",
  "ended",
  "ending",
  "error",
  "fixed",
  "flagged",
  "fullscreen",
  "glow",
  "hasFooter",
  "highlighted",
  "iconOnly",
  "icon-only",
  "indeterminate",
  "interactive",
  "invalid",
  "isConflict",
  "isDetailsFirst",
  "isOpen",
  "last",
  "linked",
  "loading",
  "moved",
  "open",
  "outdated",
  "paired",
  "placeholder",
  "scrollable-body",
  "selected",
  "static",
  "success",
  "swiped",
  "swiping",
  "warning",
  "details-first",
  "no-image",
  "none",
  "primary",
  "secondary",
  "ghost",
  "danger",
  "sm",
  "md",
  "lg",
  "padding-sm",
  "padding-lg",
  "align-start",
  "placement-right",
  "size",
  "tone",
  "",
  "0",
  "1",
  " spaced ",
  "two words",
  "a--b",
  "constructor",
  "toString",
];

const CLASS_NAMES = [
  undefined,
  "",
  "custom",
  "custom other",
  " padded ",
  "a  b",
  "Button",
  "0",
  "BHT__Button",
  "from-parent",
];

const CSS_VALUES = ["", "css-1", "css_2__x", "x y", "same", "Button", "0"];

const randomStyles = (
  random: Random,
  root: string,
  modifierNames: string[],
  childNames: string[],
): Record<string, string> => {
  const styles: Record<string, string> = {};
  const keys = [
    root,
    ...modifierNames.map((name) => `${root}--${name}`),
    ...childNames.map((name) => `${root}__${name}`),
    "unrelated",
  ];

  keys.forEach((key) => {
    if (random() < 0.6) {
      styles[key] = pick(random, CSS_VALUES);
    }
  });

  return styles;
};

describe("getClassName against the classnames-based original", () => {
  it("gives the same root class and child classes for every generated call", () => {
    const random = seeded(20260101);
    const differences: unknown[] = [];

    for (let index = 0; index < GET_CLASS_NAME_CASES; index += 1) {
      const rootClass = pick(random, ROOTS);
      const modifierNames = Array.from({ length: between(random, 0, 5) }, () =>
        pick(random, MODIFIERS),
      );
      const modifiers: Record<string, any> = {};
      modifierNames.forEach((name) => {
        modifiers[name] = pick(random, [true, false, undefined, true]);
      });
      const childNames = Array.from({ length: between(random, 0, 3) }, () =>
        pick(random, ["bar", "icon", "label", "", "x y", "0", "end"]),
      );
      const shape = pick(random, [
        "styles",
        "mods",
        "both",
        "class",
        "all",
        "none",
      ]);
      const props: Record<string, any> = { rootClass };
      if (shape === "class" || shape === "all")
        props.className = pick(random, CLASS_NAMES);
      if (shape === "mods" || shape === "both" || shape === "all")
        props.modifiers = modifiers;
      if (shape === "styles" || shape === "both" || shape === "all") {
        props.styles = randomStyles(
          random,
          rootClass,
          modifierNames,
          childNames,
        );
      }

      const [oldRoot, oldChild] = legacyGetClassName(props as any);
      const [newRoot, newChild] = getClassName(props as any);
      const oldChildren = childNames.map(oldChild);
      const newChildren = childNames.map(newChild);

      if (
        !Object.is(oldRoot, newRoot) ||
        oldChildren.length !== newChildren.length ||
        oldChildren.some((value, at) => !Object.is(value, newChildren[at]))
      ) {
        differences.push({ props, oldRoot, newRoot, oldChildren, newChildren });
      }
    }

    expect(differences.slice(0, 3)).toEqual([]);
    expect(differences).toHaveLength(0);
  });

  it("matches on the call patterns of the registry and the apps", () => {
    const [size, variant, padding] = ["lg", "primary", "sm"];
    const isOpen = true;
    const content = { hasSummary: false };
    const calls: Parameters<typeof getClassName>[0][] = [
      { rootClass: "Button", styles: { Button: "b1" } },
      { rootClass: "Button", className: undefined, styles: {} },
      {
        rootClass: "BHT__Button",
        className: "from-parent",
        modifiers: {
          [variant]: true,
          [size]: true,
          disabled: false,
          loading: undefined,
        },
        styles: { BHT__Button: "x", "BHT__Button--primary": "y" },
      },
      {
        rootClass: "BHT__Card",
        modifiers: {
          [`padding-${padding}`]: true,
          [`align-${"start"}`]: false,
        },
        styles: { "BHT__Card--padding-sm": "pad" },
      },
      {
        rootClass: "BHT__Drawer",
        modifiers: {
          [`placement-${"right"}`]: true,
          backdrop: Boolean(isOpen),
        },
      },
      {
        rootClass: "Section",
        modifiers: { hasSummary: content.hasSummary, isOpen: !!isOpen },
        styles: { Section: "s", "Section--isOpen": "so" },
      },
      { rootClass: "AdminOrders", className: "", modifiers: {} },
    ];

    calls.forEach((props) => {
      const [oldRoot, oldChild] = legacyGetClassName(props as any);
      const [newRoot, newChild] = getClassName(props);

      expect(newRoot).toBe(oldRoot);
      expect(newChild("element")).toBe(oldChild("element"));
      expect(newChild("")).toBe(oldChild(""));
    });
  });
});

describe("classNames against classnames@2.5.1", () => {
  const WORDS = ["a", "b", "foo-bar", "", " x ", "0", "1", "a b"];

  const randomValue = (random: Random, depth: number): any => {
    const kind = between(random, 0, depth > 3 ? 5 : 9);

    if (kind <= 1) return pick(random, WORDS);
    if (kind === 2) return pick(random, [0, 1, 2, NaN, -0, 42]);
    if (kind === 3) return pick(random, [null, undefined, false, true]);
    if (kind === 4) return pick(random, [() => "f", 10n, Symbol.iterator]);
    if (kind === 5) {
      const object: Record<string, any> = {};
      Array.from({ length: between(random, 0, 4) }, () =>
        pick(random, WORDS),
      ).forEach((key) => {
        object[key] = pick(random, [
          true,
          false,
          0,
          1,
          "",
          "v",
          null,
          undefined,
          {},
          [],
        ]);
      });
      return object;
    }
    if (kind === 6) {
      const word = pick(random, WORDS);

      return { toString: () => word };
    }
    if (kind === 7)
      return Object.assign(Object.create({ inherited: true }), { own: true });
    return Array.from({ length: between(random, 0, 4) }, () =>
      randomValue(random, depth + 1),
    );
  };

  it("gives the same string for every generated argument list", () => {
    const random = seeded(77);
    const differences: unknown[] = [];

    for (let index = 0; index < CLASS_NAMES_CASES; index += 1) {
      const args = Array.from({ length: between(random, 0, 5) }, () =>
        randomValue(random, 0),
      );
      const expected = legacyClassNames(...args);
      const actual = classNames(...args);

      if (!Object.is(expected, actual)) {
        differences.push({ args, expected, actual });
      }
    }

    expect(differences.slice(0, 3)).toEqual([]);
    expect(differences).toHaveLength(0);
  });
});
