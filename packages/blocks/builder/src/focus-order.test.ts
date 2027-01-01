import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { renderBlockFile } from "./build-file.js";

const scratch = mkdtempSync(join(tmpdir(), "block-focus-"));

writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const cssOf = async (name: string, definition: string): Promise<string> => {
  const file = join(scratch, `${name}.block.ts`);

  writeFileSync(
    file,
    `export const demo = { name: "BHT__Focus", definition: ${definition} };\n`,
  );

  return renderBlockFile(file);
};

const at = (css: string, text: string): number => {
  const found = css.indexOf(text);

  expect(found).toBeGreaterThanOrEqual(0);

  return found;
};

describe("a plain :focus and a focusVisible state on one node", () => {
  it("writes :focus first, so :focus-visible wins, whatever order the keys are written in", async () => {
    const css = await cssOf(
      "root",
      `{
        states: { hover: { opacity: 0.9 }, focusVisible: { outlineWidth: 3 } },
        web: { "&::after": { content: '""' }, "&:focus": { outlineWidth: 1 } },
      }`,
    );

    expect(at(css, ".BHT__Focus:focus {")).toBeLessThan(
      at(css, ".BHT__Focus:focus-visible {"),
    );
    // the plain :focus is the only web block moved: the others still follow the states
    expect(at(css, ".BHT__Focus:focus-visible {")).toBeLessThan(
      at(css, ".BHT__Focus::after {"),
    );
  });

  it("writes :focus after hover and just before :focus-visible; pressed follows them in the contract's state order (#1033)", async () => {
    const css = await cssOf(
      "hover",
      `{
        states: { hover: { opacity: 0.9 }, pressed: { opacity: 0.8 }, focusVisible: { outlineWidth: 3 } },
        web: { "&:focus ": { outlineWidth: 1 } },
      }`,
    );

    expect(at(css, ".BHT__Focus:hover {")).toBeLessThan(
      at(css, ".BHT__Focus:focus {"),
    );
    expect(at(css, ".BHT__Focus:focus {")).toBeLessThan(
      at(css, ".BHT__Focus:focus-visible {"),
    );
    expect(at(css, ".BHT__Focus:focus-visible {")).toBeLessThan(
      at(css, ".BHT__Focus:active {"),
    );
  });

  it("leaves :focus where it was, after the states, when the node has no focusVisible; other focus selectors never move", async () => {
    const css = await cssOf(
      "plain",
      `{
        states: { hover: { opacity: 0.9 } },
        web: { "&::placeholder": { opacity: 1 }, "&:focus": { outlineWidth: 1 }, "&:focus-within": { opacity: 1 } },
      }`,
    );

    expect(at(css, ".BHT__Focus::placeholder {")).toBeLessThan(
      at(css, ".BHT__Focus:focus {"),
    );

    expect(at(css, ".BHT__Focus:hover {")).toBeLessThan(
      at(css, ".BHT__Focus:focus {"),
    );
    expect(at(css, ".BHT__Focus:focus {")).toBeLessThan(
      at(css, ".BHT__Focus:focus-within {"),
    );

    const moved = await cssOf(
      "within",
      `{
        states: { focusVisible: { outlineWidth: 3 } },
        web: { "&:focus-within": { opacity: 1 } },
      }`,
    );

    expect(at(moved, ".BHT__Focus:focus-visible {")).toBeLessThan(
      at(moved, ".BHT__Focus:focus-within {"),
    );
  });

  it("does the same on a child and on a variant", async () => {
    const css = await cssOf(
      "scopes",
      `{
        children: { item: {
          states: { focusVisible: { outlineWidth: 3 } },
          web: { "&:focus": { outlineWidth: 1 } },
        } },
        variants: { wide: {
          states: { focusVisible: { outlineWidth: 4 } },
          web: { "&:focus": { outlineWidth: 2 } },
        } },
      }`,
    );

    expect(at(css, ".BHT__Focus__item:focus {")).toBeLessThan(
      at(css, ".BHT__Focus__item:focus-visible {"),
    );
    expect(at(css, ".BHT__Focus--wide.BHT__Focus:focus {")).toBeLessThan(
      at(css, ".BHT__Focus--wide.BHT__Focus:focus-visible {"),
    );
  });
});
