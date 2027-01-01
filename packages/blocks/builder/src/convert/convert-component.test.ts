import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { afterAll, describe, expect, it } from "vitest";
import {
  blockConventions,
  convertFiles,
  removeFolder,
  scratchFolder,
} from "./test-support.js";

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const SCSS = `.BHT__Card {
  display: flex;

  &__title {
    margin: 0;
  }

  &--big-card {
    &.BHT__Card {
      padding: 1rem;
    }
  }

  &--active {
    &.BHT__Card {
      opacity: 1;
    }
  }

  &--primary {
    &.BHT__Card {
      color: red;
    }
  }

  &--outlined {
    &.BHT__Card {
      border: 1px solid;
    }
  }
}
`;

const COMPONENT = `import type { HTMLAttributes } from "react";
import { getClassName } from "@behivetech/get-class-name";
import styles from "./card.module.scss";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  big?: boolean;
  active?: boolean;
  tone: "primary" | "outlined";
  className?: string;
  children?: string;
}

export const Card = ({
  big,
  active,
  tone,
  className,
  children,
  ...rest
}: CardProps) => {
  const [rootClass, getChildClass] = getClassName({
    className,
    rootClass: "BHT__Card",
    modifiers: { "big-card": big, active, [tone]: true },
    styles,
  });

  return (
    <div {...rest} className={rootClass} data-kept="yes">
      <h2 className={getChildClass("title")} aria-level={2}>
        {children}
      </h2>
    </div>
  );
};
`;

const convert = (name: string, component: string, scss = SCSS) =>
  convertFiles(
    folder,
    {
      [`${name}.module.scss`]: scss,
      [`${name}.tsx`]: component.replace(
        "./card.module.scss",
        `./${name}.module.scss`,
      ),
    },
    name,
  );

describe("a component split across files (#580)", () => {
  const SPLIT_SCSS = `.Split {
  display: grid;

  &__title {
    margin: 0;
  }
}
`;

  it("takes the one file that binds the root class when the file beside the stylesheet makes no call, and names the others", async () => {
    const body = `import { getClassName } from "@behivetech/get-class-name";
import styles from "./split.module.scss";

interface SplitBodyProps {
  className?: string;
}

export const SplitBody = ({ className }: SplitBodyProps) => {
  const [rootClass, getChildClass] = getClassName({ className, rootClass: "Split", styles });

  return <div className={rootClass}><p className={getChildClass("title")} /></div>;
};
`;
    const title = `import { getClassName } from "@behivetech/get-class-name";
import styles from "./split.module.scss";

export const SplitTitle = () => {
  const [, getChildClass] = getClassName({ rootClass: "Split", styles });

  return <span className={getChildClass("title")} />;
};
`;
    const result = await convertFiles(
      folder,
      {
        "split.module.scss": SPLIT_SCSS,
        "split-body.tsx": body,
        "split-title.tsx": title,
        "split.tsx": "export const Split = () => null;\n",
      },
      "split",
    );
    const messages = result.notes.map((note) => note.message);

    expect(result.componentPath).toBe(join(folder, "split-body.tsx"));
    expect(result.componentText).toContain("useBlock(");
    expect(messages).toContain(
      "split-body.tsx is the component file: it binds the root class, and split.tsx makes no getClassName call",
    );
    expect(messages.join("\n")).toContain("also named by split-title.tsx");
  });
});

describe("a fixture that imports the stylesheet of a split component", () => {
  it("is never the renderer, but is still named as a reference", async () => {
    const renderer = (
      name: string,
      component: string,
    ) => `import { getClassName } from "@behivetech/get-class-name";
import styles from "${name}";

export const ${component} = () => {
  const [rootClass] = getClassName({ rootClass: "Fx", styles });

  return <div className={rootClass} />;
};
`;

    mkdirSync(join(folder, "__fixtures__"), { recursive: true });
    writeFileSync(
      join(folder, "__fixtures__/fx-fixture.tsx"),
      renderer("../fx.module.scss", "FxFixture"),
    );
    const result = await convertFiles(
      folder,
      {
        "fx.module.scss": ".Fx {\n  display: flex;\n}\n",
        "fx-body.tsx": renderer("./fx.module.scss", "FxBody"),
        "fx.tsx": "export const Fx = () => null;\n",
      },
      "fx",
    );

    expect(result.componentPath).toBe(join(folder, "fx-body.tsx"));
    expect(result.notes.map((note) => note.message).join("\n")).toContain(
      "also named by fx-fixture.tsx",
    );
  });
});

describe("a numbered modifier (#580)", () => {
  it("writes a modifier built from a prefix and a number as the variant key with an underscore, which the block writes back as the class", async () => {
    const result = await convertFiles(
      folder,
      {
        "tile.module.scss": `.Tile {
  display: block;

  @for $n from 1 through 3 {
    &--span-#{$n} {
      &.Tile {
        grid-row-end: span #{$n};
      }
    }
  }
}
`,
        "tile.tsx": `import { getClassName } from "@behivetech/get-class-name";
import styles from "./tile.module.scss";

interface TileProps {
  span: number;
  className?: string;
}

export const Tile = ({ span, className }: TileProps) => {
  const [rootClass] = getClassName({
    className,
    rootClass: "Tile",
    modifiers: { [\`span-\${span}\`]: true },
    styles,
  });

  return <div className={rootClass} />;
};
`,
      },
      "tile",
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain("span_3: {");
    expect(result.componentText).toContain("[`span_${span}`]: true");
  });
});

describe("a numbered modifier with digit segments in its prefix (#580)", () => {
  it("writes the key as the stylesheet's class is read, so the component passes a variant of the block", async () => {
    const result = await convertFiles(
      folder,
      {
        "grid.module.scss": `.Grid {
  display: grid;

  @for $n from 1 through 2 {
    &--grid-2-cols-#{$n} {
      &.Grid {
        gap: 0;
      }
    }
  }
}
`,
        "grid.tsx": `import { getClassName } from "@behivetech/get-class-name";
import styles from "./grid.module.scss";

interface GridProps {
  n: number;
  className?: string;
}

export const Grid = ({ n, className }: GridProps) => {
  const [rootClass] = getClassName({
    className,
    rootClass: "Grid",
    modifiers: { [\`grid-2-cols-\${n}\`]: true },
    styles,
  });

  return <div className={rootClass} />;
};
`,
      },
      "grid",
    );

    expect(result.blockText).toContain("grid_2Cols_1: {");
    expect(result.componentText).toContain("[`grid_2Cols_${n}`]: true");
  });
});

describe("the component of a converted stylesheet", () => {
  it("calls useBlock with the same variants and spreads the props, leaving every other attribute", async () => {
    const { componentText, blockText } = await convert("card", COMPONENT);

    expect(blockText).toContain('export const card = defineBlock("BHT__Card"');

    expect(componentText).toContain(
      'import { useBlock, type StylesFor } from "@behivetech/blocks.core";',
    );
    expect(componentText).toContain("styles?: StylesFor<typeof card>;");
    expect(componentText).toMatch(
      /\{\s*big,\s*active,\s*tone,\s*className,\s*children,\s*styles,\s*\.\.\.rest,?\s*\}: CardProps\)/,
    );
    expect(componentText).toContain('import "./card.block.css";');
    expect(componentText).toContain('import { card } from "./card.block.web";');
    expect(componentText).not.toContain("get-class-name");
    expect(componentText).not.toContain("module.scss");
    expect(componentText).toMatch(
      /const \[rootProps, childProps\] = useBlock\(\s*card,\s*\{ bigCard: big, active, \[tone\]: true \},\s*\{ className, styles \},?\s*\);/,
    );
    expect(componentText).toContain(
      '<div {...rest} {...rootProps} data-kept="yes">',
    );
    expect(componentText).toContain(
      '<h2 {...childProps("title")} aria-level={2}>',
    );
  });

  it("writes a block and a component that pass the block conventions, as pnpm check:blocks reads them", async () => {
    const { componentText, blockText } = await convert(
      "card-conventions",
      COMPONENT,
    );
    const { diagnostics } = ts.transpileModule(componentText ?? "", {
      fileName: "card-conventions.tsx",
      reportDiagnostics: true,
      compilerOptions: {
        jsx: ts.JsxEmit.Preserve,
        target: ts.ScriptTarget.ES2022,
      },
    });

    expect(componentText).toContain("useBlock(");
    expect(blockText).toContain('export const card = defineBlock("BHT__Card"');
    expect(
      (diagnostics ?? []).map((item) =>
        ts.flattenDiagnosticMessageText(item.messageText, "\n"),
      ),
    ).toEqual([]);
    expect(
      blockConventions({
        "card-conventions.block.ts": blockText,
        "card-conventions.tsx": componentText ?? "",
      }),
    ).toEqual([]);
  });

  it("writes a getClassName that binds only the children, and a className written out", async () => {
    const component = COMPONENT.replace(
      "[rootClass, getChildClass]",
      "[, getChildClass]",
    )
      .replace("className,\n    rootClass", "className: extra,\n    rootClass")
      .replace("<div {...rest} className={rootClass}", "<div");
    const { componentText } = await convert("card-child", component);

    expect(componentText).toMatch(/const \[, childProps\] = useBlock\(/);
    expect(componentText).toContain("{ className: extra, styles }");
  });

  it("names the block differently when the component already uses that name", async () => {
    const { componentText, blockText } = await convert(
      "card-named",
      COMPONENT.replace(
        "  return (",
        "  const card = children;\n\n  return (",
      ).replace("{children}", "{card}"),
    );

    expect(blockText).toContain("export const cardBlock = defineBlock");
    expect(componentText).toContain("useBlock(\n    cardBlock,");
  });

  it.each([
    [
      "a class used other than on an element",
      COMPONENT.replace(
        "<div {...rest} className={rootClass}",
        "<div id={rootClass}",
      ),
      "is used other than as className",
    ],
    [
      "a getClassName option with no block form",
      COMPONENT.replace("styles,", "styles,\n    extra: 1,"),
      "has no block form",
    ],
    [
      "a component with no stylesheet import",
      COMPONENT.replace('import styles from "./card.module.scss";\n', ""),
      "does not import ./card-bad.module.scss",
    ],
  ])(
    "leaves a component alone and says why: %s",
    async (_name, component, why) => {
      const { componentText, notes } = await convert("card-bad", component);

      expect(componentText).toBeUndefined();
      expect(notes.some((note) => note.message.includes(why))).toBe(true);
    },
  );

  it("leaves the component alone while a rule stays in the stylesheet", async () => {
    const { componentText, notes, left } = await convert(
      "card-left",
      COMPONENT,
      `${SCSS}\n@supports (display: grid) {\n  .BHT__Card {\n    display: grid;\n  }\n}\n`,
    );

    expect(left).toBe(1);
    expect(componentText).toBeUndefined();
    expect(
      notes.some((note) => note.message.includes("stay in the stylesheet")),
    ).toBe(true);
  });
});
