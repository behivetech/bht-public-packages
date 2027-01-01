import { readFileSync, writeFileSync } from "node:fs";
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

describe("cascade order and placement", () => {
  it("keeps a node's base declaration when a media rule sets the same property", async () => {
    const { css, problems } = await convertAndCompare(
      "media",
      `.Media {
  display: inline-block;
  height: 2rem;

  @media (min-width: 40rem) {
    display: flex;
    height: 3rem;
  }
}
`,
    );

    expect(problems).toEqual([]);
    expect(css).toContain("display: inline-block");
    expect(css).toContain("height: 2rem");
  });

  it("declares the child a state restyles at the top of the block, so it builds", async () => {
    const { result, problems } = await convertAndCompare(
      "nested",
      `.Nest {
  display: flex;

  &:hover .Nest__label {
    opacity: 0.6;
  }
}
`,
    );

    expect(problems).toEqual([]);
    expect(result.blockText).toMatch(/children: \{\s*label: \{\}/);
  });

  it("moves a property set again after its longhands to after them", async () => {
    const { css, problems } = await convertAndCompare(
      "order",
      `.Order {
  margin: 0;
}

.Order {
  margin-top: 1rem;
}

.Order {
  margin: 2rem;
}
`,
    );

    expect(problems).toEqual([]);
    expect(css.indexOf("margin-top")).toBeLessThan(css.indexOf("margin: 2rem"));
  });

  it("notices a shorthand and its longhands in another order", () => {
    expect(
      differences(
        ".A { margin-top: 1rem; margin: 2rem; }",
        ".A { margin: 2rem; margin-top: 1rem; }",
      ),
    ).toHaveLength(1);
  });
});

describe("the component's modifiers and stylesheet import", () => {
  const SCSS = `.Mod {
  display: flex;
}
`;
  const COMPONENT = `import { getClassName } from "@behivetech/get-class-name";
import shared from "./shared.module.scss";
import s from "./mod.module.scss";

interface ModProps {
  fullWidth?: boolean;
}

export const Mod = ({ fullWidth }: ModProps) => {
  const [rootClass] = getClassName({
    rootClass: "Mod",
    modifiers: { "full-width": fullWidth },
    styles: s,
  });

  return <div className={rootClass} data-x={shared.x} />;
};
`;

  it("declares a variant for a modifier the component passes with no rule, so its class is kept", async () => {
    const { result, problems } = await convertAndCompare(
      "mod",
      SCSS,
      COMPONENT,
    );

    expect(problems).toEqual([]);
    expect(result.blockText).toContain("fullWidth: {}");
    expect(result.componentText).toContain(
      "useBlock(mod, { fullWidth }, { styles })",
    );
  });

  it("replaces the import of the converted stylesheet only, under whatever name it is bound to", async () => {
    const { componentText } = await convertFiles(
      folder,
      {
        "mod2.module.scss": SCSS,
        "mod2.tsx": COMPONENT.replace("mod.module", "mod2.module"),
      },
      "mod2",
    );

    expect(componentText).toContain(
      'import shared from "./shared.module.scss"',
    );
    expect(componentText).toContain('import "./mod2.block.css"');
    expect(componentText).not.toContain("import s from");
  });

  it("leaves the component alone when the converted stylesheet is not imported", async () => {
    const { componentText, notes } = await convertFiles(
      folder,
      {
        "mod3.module.scss": SCSS,
        "mod3.tsx": COMPONENT.replace(
          "./mod.module.scss",
          "./other.module.scss",
        ),
      },
      "mod3",
    );

    expect(componentText).toBeUndefined();
    expect(readFileSync(join(folder, "mod3.tsx"), "utf8")).toContain(
      "other.module",
    );
    expect(
      notes.some((note) =>
        note.message.includes("does not import ./mod3.module.scss"),
      ),
    ).toBe(true);
  });
});

describe("a modifier key built from a template", () => {
  const scss = `.Tone {
  display: block;

  &--tone-info.Tone { color: red; }
  &--tone-not-found.Tone { color: blue; }

  &__loading-text { margin: 0; }
}
`;
  const component = (
    key: string,
    type = '"info" | "not-found" | "none"',
  ): string => `import { getClassName } from "@behivetech/get-class-name";
import styles from "./tone.module.scss";

interface ToneProps {
  tone: ${type};
}

export const Tone = ({ tone }: ToneProps) => {
  const [rootClass, getChildClass] = getClassName({
    rootClass: "Tone",
    modifiers: { ${key}: true },
    styles,
  });

  return <div className={rootClass}><p className={getChildClass("loading-text")} /></div>;
};
`;

  it("becomes a lookup from every value of the type to the block's camelCase variant", async () => {
    const { componentText, blockText } = await convertFiles(
      folder,
      { "tone.module.scss": scss, "tone.tsx": component("[`tone-${tone}`]") },
      "tone",
    );

    expect(componentText).toContain("TONE_KEYS");
    expect(componentText).toContain('"not-found": "toneNotFound"');
    expect(componentText).toContain('none: "toneNone"');
    expect(componentText).toContain("[TONE_KEYS[tone]]: true");
    expect(componentText).not.toContain("`tone-");
    // a value with no rule is a variant of its own, empty, so the lookup holds every value
    expect(blockText).toContain("toneNone");
  });

  it("writes a kebab child name as the block's camelCase child", async () => {
    const { componentText } = await convertFiles(
      folder,
      { "tone.module.scss": scss, "tone.tsx": component("[`tone-${tone}`]") },
      "tone",
    );

    expect(componentText).toContain('childProps("loadingText")');
    expect(componentText).not.toContain("loading-text");
  });

  it("leaves the component alone when the prop is optional with no default", async () => {
    const { componentText, notes } = await convertFiles(
      folder,
      {
        "tone.module.scss": scss,
        "tone.tsx": component(
          "[`tone-${tone}`]",
          '"info" | "not-found"',
        ).replace("  tone: ", "  tone?: "),
      },
      "tone",
    );

    expect(componentText).toBeUndefined();
    expect(notes.map((note) => note.message).join("\n")).toContain(
      "can be undefined",
    );
  });

  it("leaves the component alone when the values the key takes are not all known", async () => {
    const { componentText, notes } = await convertFiles(
      folder,
      {
        "tone.module.scss": scss,
        "tone.tsx": component("[`tone-${tone}`]", "string"),
      },
      "tone",
    );

    expect(componentText).toBeUndefined();
    expect(notes.map((note) => note.message).join("\n")).toContain(
      "are not all known",
    );
  });
});
