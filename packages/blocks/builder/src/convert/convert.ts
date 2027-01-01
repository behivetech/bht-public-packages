import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { isInSkippedFolder } from "../file-filter.js";
import prettier from "prettier";
import {
  declaredNames,
  findCalls,
  modifierKeys,
  type ClassNameCall,
} from "./component.js";
import { emitBlock } from "./emit.js";
import { stringLiteral } from "./literal.js";
import { exportNameOf } from "./export-name.js";
import { groupLeft, stateVariants, type Note } from "./build-model.js";
import { buildModel } from "./settle.js";
import { exclusiveGroups } from "./template-keys.js";
import { packageFolderOf, referencesTo, type Reference } from "./references.js";
import { newNode, type BlockModel } from "./model.js";
import { readStylesheet, type Stylesheet } from "./read-stylesheet.js";
import { rewriteComponent } from "./rewrite.js";

export type { Note } from "./build-model.js";

export interface Conversion {
  readonly blockPath: string;
  readonly blockText: string;
  readonly componentPath?: string;
  /** The component rewritten; absent when there is none or it was left alone (a note says why). */
  readonly componentText?: string;
  readonly notes: readonly Note[];
  /** How many rules (or selectors of a list) are left in the stylesheet. */
  readonly left: number;
}

export interface ConvertOptions {
  readonly stylesheet: string;
  /** The component file; default `<name>.tsx` beside the stylesheet. */
  readonly component?: string;
  /** The root class name; default the one the component's `getClassName` call names, else the stylesheet's first class. */
  readonly rootClass?: string;
  /** The repo root, a load path for `@use` of packages. */
  readonly repoRoot: string;
}

const STEM = /\.module\.scss$/;

/** What a stylesheet's name may hold: it is written into the import paths of the block and the component. */
const SAFE_BASE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const nameFor = (name: string, component: string | undefined): string =>
  component && declaredNames(component).has(name) ? `${name}Block` : name;

const format = async (text: string, filepath: string): Promise<string> =>
  prettier.format(text, {
    ...(await prettier.resolveConfig(filepath)),
    filepath,
  });

/** The block's root in the stylesheet's first class: `BHT__Tooltip` of `.BHT__Tooltip__arrow`, `Card` of `.Card--sm`, `field-error` of `.field-error`. */
const firstClass = (selectors: readonly string[]): string | undefined => {
  const selector = selectors[0] ?? "";
  const found =
    /^\.((?:[A-Z0-9]+__)?[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*)/.exec(
      selector,
    )?.[1];

  // `.field_error` is not `field`'s: a single underscore ends the match inside the name, so --root is asked for
  if (found && /^_(?!_)/.test(selector.slice(1 + found.length))) {
    return undefined;
  }

  // a lowercase class is a root only when the selector is that one compound: `.dark .Card` is not `dark`'s
  return found && /^[a-z]/.test(found) && /[\s>+~]/.test(selector)
    ? undefined
    : found;
};

/**
 * The files of the stylesheet's package that name it and have a `getClassName` call bound to the root class
 * (`const [rootClass, getChildClass] = ...`): in a component split across files, the one that renders the root.
 */
const importersWithRoot = (
  stylesheet: string,
  references: readonly Reference[],
): string[] => [
  ...new Set(
    references
      .map(({ file }) => file)
      .filter(
        (file) =>
          file.startsWith(`${packageFolderOf(stylesheet)}/`) &&
          file.endsWith(".tsx") &&
          // a file in a folder the build skips (a fixture, a mock, a test) still counts as a reference, but it
          // is never the component's renderer
          !isInSkippedFolder(packageFolderOf(stylesheet), file) &&
          findCalls(readFileSync(file, "utf8"), file).some(
            (call) => "statement" in call && call.rootName !== undefined,
          ),
      ),
  ),
];

/**
 * The component file: the one given, else `<name>.tsx` beside the stylesheet, and when that is missing or makes
 * no `getClassName` call (a component split across files, such as the gallery lightbox), the one file that
 * names the stylesheet and binds the root class, if there is exactly one (#580).
 */
const readComponent = (
  options: ConvertOptions,
  base: string,
  references: readonly Reference[],
): { path?: string; text?: string; picked?: boolean } => {
  const path =
    options.component ?? join(dirname(options.stylesheet), `${base}.tsx`);
  const text = existsSync(path) ? readFileSync(path, "utf8") : undefined;
  let found: { path?: string; text?: string; picked?: boolean } =
    text === undefined ? {} : { path, text };

  if (
    options.component === undefined &&
    !(text && findCalls(text, path).some((call) => "statement" in call))
  ) {
    const [only, ...more] = importersWithRoot(options.stylesheet, references);

    if (only && more.length === 0) {
      found = { path: only, text: readFileSync(only, "utf8"), picked: true };
    }
  }

  return found;
};

/** What the other files that name the stylesheet need, since only one component file is rewritten: each is changed by hand. */
const otherImporters = (
  stylesheet: string,
  component: string | undefined,
  picked: boolean,
  references: readonly Reference[],
): Note[] => {
  const others = [...new Set(references.map(({ file }) => file))].filter(
    (file) => file !== component,
  );

  return [
    ...(picked && component
      ? [
          {
            file: component,
            line: 1,
            level: "info" as const,
            message: `${basename(component)} is the component file: it binds the root class, and ${basename(stylesheet).replace(STEM, ".tsx")} makes no getClassName call`,
          },
        ]
      : []),
    ...(others.length
      ? [
          {
            file: stylesheet,
            line: 1,
            level: "info" as const,
            message: `also named by ${others.map((file) => basename(file)).join(", ")}: this converts one component file, so change each of these by hand to useBlock with the block (rootProps, childProps) before the stylesheet is deleted`,
          },
        ]
      : []),
  ];
};

/** A modifier the component passes with no rule of its own is still a variant, or its class would vanish. */
const declareModifiers = (
  model: BlockModel,
  call: ClassNameCall | undefined,
  stylesheet: string,
  notes: Note[],
): void =>
  (call ? modifierKeys(call) : [])
    .filter((key) => !model.variants.has(key))
    .forEach((key) => {
      model.variants.set(key, { node: newNode(), children: new Map() });
      notes.push({
        file: stylesheet,
        line: 1,
        level: "info",
        message: `the component passes the modifier "${key}", which has no rule: the block declares it empty so its class is kept`,
      });
    });

const ROLE_HINT =
  "the converter sets no role: add a11y.role (and a label a role needs) to the root, and to a child, when the element is interactive";

const stateNote = (model: BlockModel, stylesheet: string): Note[] => {
  const states = stateVariants(model);
  const named = states.length
    ? `${states.map(([variant, state]) => `"${variant}" sets a11y.${state}`).join(", ")}: a variant named for a state announces it (the build requires it). `
    : "";

  return [
    {
      file: stylesheet,
      line: 1,
      level: "info",
      message: `${named}${named ? ROLE_HINT.replace(/^the converter/, "The converter") : ROLE_HINT}`,
    },
  ];
};

interface Rewrite {
  readonly text?: string;
  readonly notes: Note[];
}

/** The component rewritten with the block, and the notes of what the rewrite saw. */
const rewriteWith = async (
  component: { path: string },
  call: ClassNameCall,
  facts: { base: string; exportName: string },
  at: (message: string) => Note,
): Promise<Rewrite> => {
  const rewritten = rewriteComponent(call, facts.base, facts.exportName);
  const notes = [
    ...rewritten.notes.map(at),
    ...rewritten.problems.map((message) =>
      at(`${message}; the component is not rewritten`),
    ),
  ];

  return {
    text: rewritten.text
      ? await format(rewritten.text, component.path)
      : undefined,
    notes,
  };
};

/** The rewritten component, or the notes that say why it is left alone. */
const rewriteFor = async (
  component: { path?: string; text?: string },
  calls: ReturnType<typeof findCalls>,
  call: ClassNameCall | undefined,
  facts: {
    rootClass: string;
    base: string;
    exportName: string;
    left: number;
    given: boolean;
  },
): Promise<Rewrite> => {
  const at = (message: string): Note => ({
    file: component.path ?? "",
    line: 1,
    level: "info",
    message,
  });
  const notes = calls
    .filter((found): found is { problem: string } => "problem" in found)
    .map((found) => at(`${found.problem}; the component is not rewritten`));
  let done: Rewrite = { notes };

  if (!component.path) {
    notes.push(
      ...(facts.given
        ? [at("the component file given does not exist; it is not rewritten")]
        : []),
    );
  } else if (!call) {
    notes.push(
      at(
        `no getClassName call with rootClass "${facts.rootClass}"; the component is not rewritten`,
      ),
    );
  } else if (facts.left > 0) {
    notes.push(
      at(
        `${facts.left} rule(s) stay in the stylesheet, so the component keeps using it and is not rewritten`,
      ),
    );
  } else {
    const rewrite = await rewriteWith(
      { path: component.path },
      call,
      facts,
      at,
    );

    done = { text: rewrite.text, notes: [...notes, ...rewrite.notes] };
  }

  return done;
};

/** The root class: the one given, else the component's `getClassName` call's, else the stylesheet's first class. */
const rootClassOf = (
  options: ConvertOptions,
  calls: readonly ClassNameCall[],
  sheet: Stylesheet,
): string => {
  const rootClass =
    options.rootClass ??
    (calls.length === 1 ? calls[0]?.rootClass : undefined) ??
    firstClass(sheet.rules.flatMap((rule) => rule.selectors));

  if (!rootClass) {
    throw new Error(
      `${options.stylesheet}: no root class found; pass --root <ClassName>`,
    );
  }

  return rootClass;
};

/**
 * Converts a component's stylesheet and component file to a block: the `.block.ts` text, the component
 * rewritten to `useBlock` and the spread props, and a note for every rule that is written in `web` (no native
 * form) or left in the stylesheet (no block form). Writes nothing: the caller does.
 */
export const convertStylesheet = async (
  options: ConvertOptions,
): Promise<Conversion> => {
  const base = basename(options.stylesheet).replace(STEM, "");

  if (!SAFE_BASE.test(base)) {
    throw new Error(
      `the stylesheet's name ${stringLiteral(basename(options.stylesheet))} is written into the block and the component as code, so it may hold only letters, digits, dots, hyphens and underscores; rename it`,
    );
  }
  // searched once: it reads git's file list and walks the workspace
  const references = referencesTo(options.stylesheet);
  const component = readComponent(options, base, references);
  const calls = component.text ? findCalls(component.text, component.path) : [];
  const readCalls = calls.filter(
    (call): call is ClassNameCall => "statement" in call,
  );
  const sheet = readStylesheet(options.stylesheet, options.repoRoot);
  const rootClass = rootClassOf(options, readCalls, sheet);
  const call = readCalls.find((candidate) => candidate.rootClass === rootClass);
  const { model, notes, left } = buildModel(
    options,
    sheet,
    rootClass,
    call ? exclusiveGroups(call) : [],
  );
  const exportName = nameFor(exportNameOf(rootClass), component.text);
  const blockPath = join(dirname(options.stylesheet), `${base}.block.ts`);

  declareModifiers(model, call, options.stylesheet, notes);
  notes.push(...stateNote(model, options.stylesheet));
  notes.push(
    ...otherImporters(
      options.stylesheet,
      component.path,
      component.picked === true,
      references,
    ),
  );
  const blockText = await format(
    emitBlock(model, exportName, rootClass, basename(options.stylesheet)),
    blockPath,
  );
  const rewrite = await rewriteFor(component, calls, call, {
    rootClass,
    base,
    exportName,
    left,
    given: options.component !== undefined,
  });
  const unique = [
    ...new Map(
      groupLeft([...notes, ...rewrite.notes]).map((note) => [
        `${note.file}:${note.line}:${note.level}:${note.message}`,
        note,
      ]),
    ).values(),
  ];

  return {
    blockPath,
    blockText,
    componentPath: component.path,
    componentText: rewrite.text,
    notes: unique,
    left,
  };
};
