import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  built,
  compiled,
  convertFiles,
  differences,
  removeFolder,
  scratchFolder,
} from "./test-support.js";

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const convertAndCompare = async (
  name: string,
  scss: string,
  component?: string,
) => {
  const result = await convertFiles(
    folder,
    {
      [`${name}.module.scss`]: scss,
      ...(component ? { [`${name}.tsx`]: component } : {}),
    },
    name,
  );

  writeFileSync(result.blockPath, result.blockText);
  const css = await built(result.blockPath);

  return {
    result,
    css,
    problems: differences(compiled(join(folder, `${name}.module.scss`)), css),
  };
};

describe("the block's fixed order", () => {
  it("leaves in the stylesheet a rule the block would write before one it beats today, and says both lines", async () => {
    const scss = `.X {
  display: flex;
}

.X--wait {
  &.X {
    cursor: wait;
  }
}

.X:hover {
  cursor: grab;
}
`;
    const { result, css } = await convertAndCompare("flip", scss);
    const left = result.notes.filter((note) => note.level === "left");

    expect(left).toHaveLength(1);
    const lineOf = (needle: string): number =>
      scss.split("\n").findIndex((line) => line.includes(needle)) + 1;

    expect(left[0]?.line).toBe(lineOf(".X:hover"));
    expect(left[0]?.message).toContain(`at line ${lineOf("&.X {")}`);
    expect(css).not.toContain("grab");
    expect(result.left).toBe(1);
  });

  it("leaves a pressed layer on ::after in the stylesheet: the block would write it before the variant's layer it beats today", async () => {
    // The shape the Select item had before its conversion: its block now holds the pressed layer by hand.
    const scss = `.Item {
  position: relative;

  &::after {
    content: "";
    opacity: 0;
  }

  &--highlighted {
    &.Item {
      &::after {
        opacity: 0.08;
      }
    }
  }

  &:active::after {
    opacity: 0.1;
  }
}
`;
    const { result, css } = await convertAndCompare("pressed", scss);
    const left = result.notes.filter((note) => note.level === "left");
    const lineOf = (needle: string): number =>
      scss.split("\n").findIndex((line) => line.includes(needle)) + 1;

    expect(left).toHaveLength(1);
    expect(left[0]?.line).toBe(lineOf("&:active::after"));
    expect(left[0]?.message).toContain(
      ".Item:active::after (it wins over .Item--highlighted.Item::after at line",
    );
    expect(left[0]?.message).toContain(
      `at line ${lineOf("&--highlighted") + 2}`,
    );
    expect(
      differences(compiled(join(folder, "pressed.module.scss")), css, [
        ".Item:active::after",
      ]),
    ).toEqual([]);
  });

  it("sees two rules of one element swap places, which per-selector sets cannot", () => {
    const today =
      ".X--a.X::after { opacity: 0.08; } .X:active::after { opacity: 0.1; }";
    const block =
      ".X:active::after { opacity: 0.1; } .X--a.X::after { opacity: 0.08; }";

    const found = differences(today, block);

    expect(found.length).toBeGreaterThan(0);
    expect(found[0]).toContain("wins with 0.1");
  });

  it("takes the element from the selector's last compound: a state that restyles a child is the child's", async () => {
    const scss = `.N {
  display: flex;

  &__label {
    color: green;
  }

  &--v {
    .N {
      &__label {
        &:hover {
          color: red;
        }
      }
    }
  }
}

.N:hover .N__label {
  color: blue;
}
`;
    const { result, css } = await convertAndCompare("nest", scss);
    const left = result.notes.filter((note) => note.level === "left");

    expect(left).toHaveLength(1);
    expect(left[0]?.line).toBe(
      scss.split("\n").findIndex((line) => line.startsWith(".N:hover")) + 1,
    );
    expect(css).not.toContain("blue");
  });

  it("takes a media rule to meet a base rule and another query", async () => {
    const scss = `.M {
  display: flex;

  &--a {
    &.M {
      padding: 1rem;
    }
  }

  &--b {
    &.M {
      padding: 2rem;
    }
  }
}

@media (min-width: 48rem) {
  .M--a.M {
    padding: 3rem;
  }
}
`;
    const { result, css } = await convertAndCompare("med", scss);
    const left = result.notes.filter((note) => note.level === "left");

    expect(left).toHaveLength(1);
    expect(left[0]?.message).toContain("@media");
    expect(css).not.toContain("3rem");
  });

  it("sees a media rule swap places with a base rule, which a per-query comparison cannot", () => {
    const today =
      ".M--a.M { padding: 1rem; } .M--b.M { padding: 2rem; } @media (min-width: 48rem) { .M--a.M { padding: 3rem; } }";
    const block =
      ".M--a.M { padding: 1rem; } @media (min-width: 48rem) { .M--a.M { padding: 3rem; } } .M--b.M { padding: 2rem; }";

    const found = differences(today, block);

    expect(found.length).toBeGreaterThan(0);
    expect(found.every((line) => /^(48|64|80|96)rem/.test(line))).toBe(true);
  });

  it("writes a state that restyles a child with web-only properties in the child's web, and emits no empty rule", async () => {
    const { result, css, problems } = await convertAndCompare(
      "emptychild",
      `.E {
  display: flex;

  &__c {
    display: block;
  }

  &:hover .E__c {
    cursor: pointer;
  }
}
`,
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain('web: { cursor: "pointer" }');
    expect(css).toContain(".E:hover .E__c");
    expect(css).not.toMatch(/\{\s*\}/);
    expect(problems).toEqual([]);
  });

  it("leaves a pair alone that sets the same value either way", async () => {
    const { result } = await convertAndCompare(
      "same",
      `.S--on.S {
  cursor: wait;
}

.S:hover {
  cursor: wait;
}

.S {
  display: flex;
}
`,
    );

    expect(result.left).toBe(0);
  });
});

describe("variants that come from one modifier key", () => {
  // The first variant rule is a child's, so `a` is first in the block and the block writes `a` before `b`: the later
  // `.E--a.E` would lose to `.E--b.E` (same specificity, same property) if both could be on, which one prop value never is.
  const sheet = (a: string, b: string) => `.E {
  display: flex;

  &__body {
    color: green;
  }

  &--${a} {
    .E {
      &__body {
        color: red;
      }
    }
  }

  &--${b} {
    &.E {
      cursor: wait;
    }
  }

  &--${a} {
    &.E {
      cursor: grab;
    }
  }
}
`;
  const component = (
    modifiers: string,
  ) => `import { getClassName } from "@behivetech/get-class-name";
import styles from "./NAME.module.scss";

type Tone = TONES;
type Other = OTHERS;

export const Exclusive = ({ tone, other, on }: { tone: Tone; other: Other; on?: boolean }) => {
  const [rootClass, getChildClass] = getClassName({ rootClass: "E", modifiers: ${modifiers}, styles });

  return <div className={rootClass}><span className={getChildClass("body")}>{on ? tone : other}</span></div>;
};
`;
  const leftOf = async (
    name: string,
    names: [string, string],
    modifiers?: string,
    types?: [string, string],
  ) => {
    const { result } = await convertAndCompare(
      name,
      sheet(...names),
      modifiers
        ? component(modifiers)
            .replace("NAME", name)
            .replace("TONES", types?.[0] ?? '"a" | "b"')
            .replace("OTHERS", types?.[1] ?? '"a" | "b"')
        : undefined,
    );

    return result.notes.filter((note) => note.level === "left");
  };

  it("leaves a reversed pair in the stylesheet when nothing says the variants are exclusive, or two props give them", async () => {
    expect(await leftOf("exclusive-none", ["a", "b"])).toHaveLength(1);
    expect(
      await leftOf(
        "exclusive-two",
        ["a", "b"],
        "{ [tone]: true, [other]: on }",
        ['"a" | "c"', '"b" | "d"'],
      ),
    ).toHaveLength(1);
  });

  it("keeps the pair when another key of the object can switch on one of the variants", async () => {
    // a second prop with the same values, a literal key beside the computed one, and a spread
    expect(
      await leftOf(
        "overlap-two",
        ["a", "b"],
        "{ [tone]: true, [other]: true }",
      ),
    ).toHaveLength(1);
    expect(
      await leftOf("overlap-literal", ["a", "b"], "{ [tone]: true, a: on }"),
    ).toHaveLength(1);
    expect(
      await leftOf(
        "overlap-spread",
        ["a", "b"],
        "{ [tone]: true, ...{ a: on } }",
      ),
    ).toHaveLength(1);
  });

  it("converts the pair of one { [variant]: true } prop, which is never on together", async () => {
    expect(
      await leftOf("exclusive", ["a", "b"], "{ [tone]: true }"),
    ).toHaveLength(0);
    // a literal key that is none of the group's variants does not open it
    expect(
      await leftOf(
        "exclusive-beside",
        ["a", "b"],
        "{ [tone]: true, disabled: on }",
      ),
    ).toHaveLength(0);
  });

  it("converts the pair of one template key too", async () => {
    expect(
      await leftOf(
        "exclusive-template",
        ["tone-a", "tone-b"],
        "{ [`tone-${tone}`]: true }",
      ),
    ).toHaveLength(0);
  });
});
