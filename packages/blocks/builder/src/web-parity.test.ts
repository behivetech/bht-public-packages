import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { resolveBlock } from "../../core/src/resolve-block.js";
import type { AnyBlock } from "../../core/src/types.js";
import { findBlockFiles, webPathFor } from "./build-file.js";
import { loadBlocks } from "./load-blocks.js";

/*
 * Contract 940, section 8: the web module a renderer imports resolves exactly as the block `defineBlock` made. Every
 * committed block is loaded from its source and from its generated module, and `resolveBlock` is asked the same
 * questions of both: no variant, each variant alone, all of them, with a runtime `a11y` and custom properties. The
 * class names, the `role` and `aria-*` attributes and the `style` of the custom properties must be equal for the
 * root and for every child, so a rendered page keeps its class names and its CSS (`<name>.block.css` is untouched).
 */

const REPO = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "..",
);
const ROOTS = ["packages", "packages-local", "apps"].map((name) =>
  join(REPO, name),
);
const files = (await Promise.all(ROOTS.map(findBlockFiles))).flat();

interface Node {
  readonly a11y?: Readonly<Record<string, unknown>>;
  readonly children?: Readonly<Record<string, Node>>;
  readonly variants?: Readonly<Record<string, unknown>>;
  readonly vars?: Readonly<Record<string, string>>;
}

/** What `resolveBlock` returns for the root and every child under one choice of variants. */
const resolved = (block: AnyBlock, on: readonly string[]): unknown => {
  const definition = block.definition as Node;
  const variants = Object.fromEntries(on.map((name) => [name, true]));
  const valuesOf = (declared?: Readonly<Record<string, string>>) =>
    Object.fromEntries(Object.keys(declared ?? {}).map((name) => [name, "v"]));
  const { root, child } = resolveBlock(
    block,
    variants as never,
    {
      className: "extra",
      a11y: { label: "Name" },
      vars: valuesOf(definition.vars),
    } as never,
  );

  return {
    root,
    children: Object.fromEntries(
      Object.entries(definition.children ?? {}).map(([name, node]) => [
        name,
        (child as (name: string, input: object) => unknown)(name, {
          a11y: { label: "Name" },
          vars: valuesOf(node.vars),
        }),
      ]),
    ),
  };
};

const STRUCTURE_KEYS = ["a11y", "children", "variants", "vars"];

/** What a structure may hold: names, `a11y` and `vars` only, at the root, in a child and in a variant. */
const expectOnlyNames = (node: Node & Record<string, unknown>, at: string) => {
  expect(
    Object.keys(node).filter((key) => !STRUCTURE_KEYS.includes(key)),
    `${at}: keys beyond ${STRUCTURE_KEYS.join(", ")}`,
  ).toEqual([]);
  // a string sits under `a11y` or `vars`: a child or a variant is an object, never a bare value
  for (const key of ["a11y", "vars", "children", "variants"]) {
    expect(key in node ? typeof node[key] : "object", `${at}.${key}`).toBe(
      "object",
    );
  }
  for (const [name, child] of Object.entries(node.children ?? {})) {
    expectOnlyNames(child as Node & Record<string, unknown>, `${at}.${name}`);
  }
  for (const [name, variant] of Object.entries(node.variants ?? {})) {
    const copies = Object.entries((variant as Node).children ?? {}) as [
      string,
      Record<string, unknown>,
    ][];

    // nothing the runtime never reads: no empty `children`, no child copy without an `a11y`
    expect(
      "children" in (variant as object) ? copies.length : 1,
      `${at}[${name}]: an empty children`,
    ).toBeGreaterThan(0);
    for (const [copy, node] of copies) {
      expect(
        node.a11y,
        `${at}[${name}].${copy}: a copy without a11y`,
      ).toBeDefined();
    }
  }
  for (const [name, variant] of Object.entries(node.variants ?? {})) {
    expectOnlyNames(
      variant as Node & Record<string, unknown>,
      `${at}[${name}]`,
    );
  }
};

/** The block, child and variant names of a definition and of its structure: one per path. */
const shapeOf = (node: Node, path = ""): string[] => [
  path,
  ...Object.entries(node.children ?? {}).flatMap(([name, child]) =>
    shapeOf(child, `${path}/${name}`),
  ),
  // a variant, and each of its child copies that carries an `a11y` (the structure keeps no other)
  ...Object.entries(node.variants ?? {}).flatMap(([name, variant]) => [
    `${path}?${name}`,
    ...Object.entries((variant as Node).children ?? {})
      .filter(([, copy]) => Object.keys(copy.a11y ?? {}).length > 0)
      .map(([child]) => `${path}?${name}/${child}`),
  ]),
];

describe("the generated web module resolves as the definition does", () => {
  it("finds the committed blocks", () => {
    expect(files.length).toBeGreaterThan(200);
  });

  it.each(files.map((file) => [relative(REPO, file), file] as const))(
    "%s",
    async (_name, file) => {
      const loaded = await loadBlocks(file);
      const generated = (await import(
        pathToFileURL(webPathFor(file)).href
      )) as Record<string, AnyBlock>;

      expect(loaded.length).toBeGreaterThan(0);
      for (const block of loaded) {
        const exportName =
          block.exportNames.find((name) => name !== "default") ?? "default";
        const web = generated[exportName] as AnyBlock;
        const source = {
          name: block.name,
          definition: block.definition,
        } as AnyBlock;
        const variants = Object.keys((block.definition as Node).variants ?? {});

        expect(web.name).toBe(block.name);
        // nothing but names: no style value, token or hatch (every string sits under `a11y` or `vars`)
        expectOnlyNames(
          web.definition as Node & Record<string, unknown>,
          block.name,
        );
        // a child or a variant the structure dropped fails here, even one with no `a11y` or `vars`
        expect(shapeOf(web.definition as Node), block.name).toEqual(
          shapeOf(block.definition as Node),
        );
        for (const on of [[], ...variants.map((name) => [name]), variants]) {
          expect(
            resolved(web, on),
            `${block.name} with ${on.join(", ")}`,
          ).toEqual(resolved(source, on));
        }
      }
    },
    60_000,
  );
});
