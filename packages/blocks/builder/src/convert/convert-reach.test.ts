import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  blockConventions,
  built,
  convertFiles,
  removeFolder,
  runCommand,
  scratchFolder,
} from "./test-support.js";

/*
 * `block convert` never writes a selector key (contract 984, section 8; #985): a descendant that names the block's own
 * child is written on that child, and any other selector that reaches another node stays in the stylesheet, listed with
 * where its styles go by hand (exit 3).
 */

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const lineOf = (text: string, needle: string): number =>
  text.split("\n").findIndex((line) => line.includes(needle)) + 1;

const convert = async (name: string, scss: string) => {
  const result = await convertFiles(
    folder,
    { [`${name}.module.scss`]: scss },
    name,
  );

  writeFileSync(result.blockPath, result.blockText);

  return {
    result,
    css: await built(result.blockPath),
    left: result.notes.filter((note) => note.level === "left"),
  };
};

describe("a descendant that names the block's own child", () => {
  const OWN = `.Own {
  display: flex;

  &__x {
    color: red;
  }

  & &__x {
    gap: 1rem;
  }
}
`;

  it("is written on that child, with no selector key in web", async () => {
    const { result, css, left } = await convert("own", OWN);

    expect(left).toEqual([]);
    expect(result.left).toBe(0);
    expect(result.blockText).toMatch(/x: \{[^}]*gap: "1rem"/);
    expect(result.blockText).not.toContain('"&');
    expect(css).toContain(".Own__x");
    expect(css).not.toContain(".Own .Own__x");
  });

  it("is reported as a move that loses one class of specificity", async () => {
    const { result } = await convert("own-note", OWN);
    const notes = result.notes.filter((note) =>
      note.message.includes("specificity"),
    );

    expect(notes.map((note) => note.line)).toEqual([lineOf(OWN, "& &__x")]);
    expect(notes[0]?.message).toContain("loses one class of specificity");
  });

  it("is written on the child under a state, a pseudo-element and a breakpoint of it", async () => {
    const { result, left } = await convert(
      "own-forms",
      `.Forms {
  display: flex;

  & &__x:hover {
    opacity: 0.5;
  }

  & &__x::after {
    content: "";
  }

  @media (min-width: 48rem) {
    & &__x {
      gap: 2rem;
    }
  }
}
`,
    );

    expect(left).toEqual([]);
    expect(result.blockText).toContain("hover: { opacity: 0.5 }");
    expect(result.blockText).toContain("pseudo: { after:");
    expect(result.blockText).toContain("md: { gap:");
    expect(result.blockText).not.toContain('"&');
  });

  it("is written on the child under a modifier of the root", async () => {
    const { result, left } = await convert(
      "own-variant",
      `.Mod {
  display: flex;

  &--wide {
    &.Mod {
      width: 100%;
    }

    .Mod {
      &__x {
        gap: 3rem;
      }
    }
  }

  &--tall.Mod .Mod__y {
    margin: 0;
  }
}
`,
    );

    expect(left).toEqual([]);
    expect(result.blockText).toMatch(/tall: \{[^]*children: \{\s*y:/);
    expect(result.blockText).not.toContain('"&');
  });

  it("passes the block lint's selector-key rule with no exemption", async () => {
    const { result } = await convert("own-lint", OWN);

    expect(
      blockConventions({ "own-lint.block.ts": result.blockText }).filter(
        (problem) => problem.rule === "selector-key",
      ),
    ).toEqual([]);
  });

  it("is left in the stylesheet when the block's other rules for the child would then win", async () => {
    const beaten = `.Beat {
  display: flex;

  & &__x {
    gap: 1rem;
  }

  &__x {
    gap: 2rem;
  }
}
`;
    const { result, left, css } = await convert("beat", beaten);

    expect(left.map((note) => note.line)).toEqual([lineOf(beaten, "& &__x")]);
    expect(left[0]?.message).toContain("one class less of specificity");
    expect(left[0]?.message).toContain("it stays in the stylesheet");
    expect(result.left).toBe(1);
    expect(css).toContain("gap: 2rem");
    expect(css).not.toContain("gap: 1rem");
  });

  it("is left in the stylesheet when a modifier's rule for the child would then win", async () => {
    const beaten = `.Beat {
  display: flex;

  &--on {
    .Beat {
      &__x {
        gap: 2rem;
      }
    }
  }

  & &__x {
    gap: 1rem;
  }
}
`;
    const { left } = await convert("beat-variant", beaten);

    expect(left.map((note) => note.line)).toEqual([lineOf(beaten, "& &__x")]);
  });

  it("is left in the stylesheet when a rule that stays in the stylesheet would then win over it", async () => {
    const stays = `.Stay {
  display: flex;

  &__x[data-x] {
    color: red;
  }

  & &__x {
    color: blue;
  }
}
`;
    const { left } = await convert("stay", stays);

    expect(left.map((note) => note.line)).toEqual([
      lineOf(stays, "&__x[data-x]"),
      lineOf(stays, "& &__x"),
    ]);
    expect(left[1]?.message).toContain("which stays in the stylesheet");
  });

  it.each([
    [
      "a rule the converter refused (a fallback)",
      "refused",
      `.Refused {
  display: flex;

  & &__x {
    height: 50vh;
  }

  &__x {
    height: 100vh;
    height: 100dvh;
  }
}
`,
    ],
    [
      "a rule inside a block left whole (@supports)",
      "supports",
      `.Supports {
  display: flex;

  & &__x {
    gap: 1rem;
  }

  @supports (display: grid) {
    &__x {
      gap: 2rem;
    }
  }
}
`,
    ],
    [
      "a fallback under a media query (@media print)",
      "printed",
      `.Printed {
  display: flex;

  & &__x {
    color: red;
  }

  @media print {
    &__x {
      color: black;
      color: blue;
    }
  }
}
`,
    ],
  ])(
    "is left in the stylesheet, and reported, when %s would then win over it",
    async (_what, name, scss) => {
      const { result, left } = await convert(name, scss);
      const moved = left.find((note) =>
        note.message.includes("would win over it"),
      );

      expect(moved?.line).toBe(lineOf(scss, "& &__x"));
      expect(moved?.message).toContain("which stays in the stylesheet");
      expect(moved?.message).toContain("it stays in the stylesheet");
      expect(result.blockText).not.toContain("children: {");
      expect(result.blockText).not.toContain('"&');
    },
  );

  it("names a child that has no single camelCase key as the problem", async () => {
    const { left } = await convert(
      "badname",
      `.Bad {
  display: flex;

  & &__icon-u-r-l {
    gap: 1rem;
  }
}
`,
    );

    expect(left).toHaveLength(1);
    expect(left[0]?.message).toContain("camelCase");
  });

  it("is moved when another rule of the child sets a different property", async () => {
    const { left } = await convert(
      "beat-apart",
      `.Apart {
  display: flex;

  & &__x {
    gap: 1rem;
  }

  &__x {
    color: red;
  }
}
`,
    );

    expect(left).toEqual([]);
  });
});

describe("a selector that reaches another node", () => {
  const REACH = `.Reach {
  display: flex;

  &__x a {
    text-decoration: underline;
  }

  & > * + * {
    margin: 0;
  }

  & + & {
    margin-top: 1rem;
  }

  .ProseMirror {
    color: red;
  }
}
`;

  it("is not written, and is listed with where its styles go by hand", async () => {
    const { result, left, css } = await convert("reach", REACH);

    expect(result.blockText).not.toContain('"&');
    expect(css).not.toContain("underline");
    expect(left.map((note) => note.line)).toEqual([
      lineOf(REACH, "&__x a"),
      lineOf(REACH, "& > * + *"),
      lineOf(REACH, "& + &"),
      lineOf(REACH, ".ProseMirror"),
    ]);
    expect(left[0]?.message).toContain("an element the renderer writes");
    expect(left[1]?.message).toContain("`gap` on the parent");
    expect(left[2]?.message).toContain("`nth` on the repeated child");
    expect(left[3]?.message).toContain("another component renders");
    left.forEach((note) =>
      expect(note.message).toContain("it stays in the stylesheet"),
    );
  });

  it("keeps the stylesheet and exits with 3", async () => {
    writeFileSync(join(folder, "exit.module.scss"), REACH);
    const result = await runCommand(["convert", "exit.module.scss"], folder);

    expect(result.status).toBe(3);
    expect(result.stdout).toContain(
      `exit.module.scss:${lineOf(REACH, "&__x a")}: left in the stylesheet`,
    );
    expect(existsSync(join(folder, "exit.module.scss"))).toBe(true);
  });

  it("is not written under a breakpoint either, while a pseudo-element of the node itself is", async () => {
    const { result, left } = await convert(
      "reach-media",
      `.Media {
  display: flex;

  @media (min-width: 48rem) {
    &__x a {
      color: red;
    }

    &::after {
      content: "";
    }
  }
}
`,
    );

    expect(result.blockText).not.toContain('"&');
    expect(result.blockText).toMatch(/md: \{\s*pseudo: \{\s*after:/);
    // the element the renderer writes stays in the stylesheet, and is reported
    expect(left).toHaveLength(1);
    expect(left[0]?.message).toContain("&__x a".replace("&", ".Media"));
  });

  it("passes the block lint's selector-key rule with no exemption", async () => {
    const { result } = await convert("reach-lint", REACH);

    expect(
      blockConventions({ "reach-lint.block.ts": result.blockText }).filter(
        (problem) => problem.rule === "selector-key",
      ),
    ).toEqual([]);
  });
});

describe("a node's own selectors", () => {
  it("still convert to the named keys", async () => {
    const { result, left } = await convert(
      "mine",
      `.Mine {
  display: flex;

  &::after {
    content: "";
  }

  &:hover:not(:disabled) {
    opacity: 0.5;
  }

  &:nth-child(3n + 2) {
    margin: 0;
  }
}
`,
    );

    expect(left).toEqual([]);
    expect(result.blockText).toContain("pseudo: { after:");
    expect(result.blockText).toContain("unless:");
    expect(result.blockText).toContain('"3n+2"');
    expect(result.blockText).not.toContain('"&');
  });
});
