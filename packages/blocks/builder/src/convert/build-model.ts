import {
  containerPrelude,
  CSS_IDENTIFIER,
  isMediaCondition,
  MEDIA_KEYS,
  VARIANT_STATE_KEYS,
} from "@behivetech/blocks.core/build";
import { asWeb, type Declaration } from "./declaration.js";
import { newModel, type BlockModel, type Outcome } from "./model.js";
import { place } from "./place.js";
import { keptInSkipped, keptOf, propsOf } from "./keep.js";
import type { Kept } from "./losses.js";
import type { Placed } from "./order.js";
import {
  expansions,
  type SourceKeyframes,
  type SourceRule,
  type Stylesheet,
} from "./read-stylesheet.js";
import { matchSelector, type Match, type NoMatch } from "./selector.js";
import { mediaKeyOf } from "./media.js";
import { readWeb } from "./value-parse.js";

/** What the converter says about a line of the stylesheet. */
export interface Note {
  readonly file: string;
  readonly line: number;
  /** `left`: not converted, still in the stylesheet. `web`: converted into the `web` hatch. `info`: worth knowing. */
  readonly level: "left" | "web" | "info";
  readonly message: string;
}

const keyframesInto = (
  model: BlockModel,
  frames: SourceKeyframes,
  onDrift: (note: string) => void,
): void => {
  model.keyframes.set(
    frames.name,
    frames.frames.map(
      ({ key, declarations }) =>
        [
          key,
          new Map(
            declarations.map((d: Declaration) => [
              d.prop,
              readWeb(d.value, onDrift),
            ]),
          ),
        ] as const,
    ),
  );
};

const nodeKey = (selector: string, root: string): string =>
  selector.replace(root, "R");

/** The variants whose name is an accessibility state (contract 7.3), with the key each sets. */
export const stateVariants = (
  model: BlockModel,
): Array<readonly [string, string]> =>
  [...model.variants.keys()].flatMap((variant) =>
    Object.hasOwn(VARIANT_STATE_KEYS, variant)
      ? [[variant, VARIANT_STATE_KEYS[variant] as string] as const]
      : [],
  );

/** The notes with those left in the stylesheet from one line made one: a loop writes a hundred alike. */
export const groupLeft = (notes: readonly Note[]): Note[] => {
  const seen = new Map<string, number>();

  return notes
    .flatMap((note) => {
      const key = `${note.file}:${note.line}`;
      const count = (seen.get(key) ?? 0) + 1;

      if (note.level === "left") {
        seen.set(key, count);
      }

      return note.level !== "left" || count === 1 ? [note] : [];
    })
    .map((note) => {
      const more = (seen.get(`${note.file}:${note.line}`) ?? 1) - 1;

      return note.level === "left" && more > 0
        ? {
            ...note,
            message: `${note.message} (and ${more} more selector(s) from this line)`,
          }
        : note;
    });
};

export interface Pass {
  readonly model: BlockModel;
  readonly notes: Note[];
  readonly placed: Placed[];
  /** The rules left in the stylesheet, which a rule moved onto its own child must still win over. */
  readonly kept: Kept[];
  left: number;
  step: number;
  readonly lastTouch: Map<string, { step: number; line: number }>;
}

export interface Inputs {
  readonly root: string;
  /** Rules (by key) to leave in the stylesheet, with why. */
  readonly skip: ReadonlyMap<string, string>;
}

const leave = (
  pass: Pass,
  file: string,
  line: number,
  message: string,
): void => {
  pass.left += 1;
  pass.notes.push({ file, line, level: "left", message });
};

const note = (
  pass: Pass,
  file: string,
  line: number,
  level: Note["level"],
  message: string,
): void => {
  pass.notes.push({ file, line, level, message });
};

/** The notes of a rule that was placed, and the check that merging it into an earlier one kept the order. */
const reportPlaced = (
  pass: Pass,
  rule: SourceRule,
  selector: string,
  match: Match,
  done: { outcomes: Outcome[] },
  root: string,
): void => {
  if (match.moved) {
    note(
      pass,
      rule.file,
      rule.line,
      "info",
      `${selector} is written on the block's own child, so the rule loses one class of specificity; the block's other rules for that child were checked, and none wins differently`,
    );
  }
  done.outcomes.forEach(({ declaration, reason }) =>
    note(
      pass,
      declaration.file,
      declaration.line,
      "web",
      `\`${declaration.prop}: ${declaration.value}\`: ${reason}`,
    ),
  );
  const key = `${nodeKey(selector, root)}|${rule.media ?? ""}|${rule.container ?? ""}`;
  const before = pass.lastTouch.get(key);

  if (before && before.step < pass.step - 1) {
    note(
      pass,
      rule.file,
      rule.line,
      "info",
      `${selector} was also written at line ${before.line}; both are merged into one place, so check the order against the rules between them`,
    );
  }
  pass.lastTouch.set(key, { step: pass.step, line: rule.line });
};

/** Places one selector of a rule, or says why it stays in the stylesheet. */
const placeSelector = (
  pass: Pass,
  inputs: Inputs,
  rule: SourceRule,
  selector: string,
  key: string,
): void => {
  const media = rule.media ? mediaKeyOf(rule.media) : undefined;
  // a query that is no media key is written whole in `web` (#866), when it is a condition the block accepts
  const webMedia =
    rule.media && !media && isMediaCondition(rule.media)
      ? rule.media
      : undefined;
  const match: Match | NoMatch = matchSelector(selector, inputs.root);
  const skipped = inputs.skip.get(key);
  const onDrift = (message: string): void =>
    note(pass, rule.file, rule.line, "info", message);
  let problem = skipped;

  if (
    !problem &&
    rule.container &&
    containerPrelude(rule.container) === undefined
  ) {
    problem = `${selector} in @container ${rule.container}: a container query needs a name and a condition in parentheses (@container <name> (<condition>)); it stays in the stylesheet`;
  } else if (!problem && rule.media && !media && !webMedia) {
    problem = `${selector} in @media ${rule.media}: the query is neither one of the block's media keys (${MEDIA_KEYS.join(", ")}) nor a parenthesized condition (@media (<condition>)); it stays in the stylesheet`;
  } else if (!problem && "problem" in match) {
    problem = `${selector}: ${match.problem}; it stays in the stylesheet`;
  }
  if (problem || "problem" in match) {
    leave(pass, rule.file, rule.line, problem ?? "");
    pass.kept.push(
      keptOf(rule, selector, inputs.root, { key, index: pass.step }),
    );

    return;
  }
  const done = place(
    pass.model,
    match,
    rule.declarations,
    { media, webMedia, container: rule.container },
    onDrift,
  );

  if (done.refused) {
    leave(
      pass,
      rule.file,
      rule.line,
      `${selector}: ${done.refused}; it stays in the stylesheet`,
    );
    pass.kept.push(
      keptOf(rule, selector, inputs.root, { key, index: pass.step }),
    );
  } else {
    pass.placed.push({
      key,
      index: pass.step,
      selector,
      root: inputs.root,
      file: rule.file,
      line: rule.line,
      media: rule.media,
      container: rule.container,
      match,
      props: propsOf(rule.declarations),
    });
    reportPlaced(pass, rule, selector, match, done, inputs.root);
  }
};

/** What is not a rule of the block: keyframes, the blocks left whole, and the Sass that was expanded. */
const readTheRest = (
  pass: Pass,
  options: { readonly stylesheet: string },
  sheet: Stylesheet,
): void => {
  sheet.keyframes.forEach((frames) => {
    keyframesInto(pass.model, frames, () => undefined);
    note(
      pass,
      frames.file,
      frames.line,
      "web",
      `@keyframes ${frames.name} in the root's web (native has no keyframes)`,
    );
  });
  sheet.pages.forEach((page) => {
    if (!CSS_IDENTIFIER.test(page.name)) {
      leave(
        pass,
        page.file,
        page.line,
        `@page ${page.name}: an unnamed page or a pseudo-page (:first, :left) has no block form (@page <name>); it stays in the stylesheet`,
      );

      return;
    }
    const onDrift = (message: string): void =>
      note(pass, page.file, page.line, "info", message);
    const model = {
      decls: new Map(
        page.declarations.map((d) => {
          const web = asWeb(d, onDrift);

          return [web.key, web.value] as const;
        }),
      ),
      boxes: new Map(
        page.boxes.map(
          (box) =>
            [
              box.name,
              new Map(
                box.declarations.map((d) => {
                  const web = asWeb(d, onDrift);

                  return [web.key, web.value] as const;
                }),
              ),
            ] as const,
        ),
      ),
    };

    pass.model.pages.set(page.name, model);
    note(
      pass,
      page.file,
      page.line,
      "web",
      `@page ${page.name} in the root's web (native has no pages)`,
    );
  });
  sheet.skipped.forEach(({ file, line, what }) =>
    leave(
      pass,
      file,
      line,
      `${what}: no block form; it stays in the stylesheet`,
    ),
  );
  expansions(options.stylesheet).forEach(({ line, what }) =>
    note(
      pass,
      options.stylesheet,
      line,
      "info",
      `${what} is expanded by Sass: the block holds the compiled result, not the mixin or loop`,
    ),
  );
};

export const runPass = (
  options: { readonly stylesheet: string },
  sheet: Stylesheet,
  inputs: Inputs,
): Pass => {
  const pass: Pass = {
    model: newModel(),
    notes: [],
    placed: [],
    kept: [],
    left: 0,
    step: 0,
    lastTouch: new Map(),
  };

  sheet.rules.forEach((rule, at) =>
    rule.selectors.forEach((selector, inList) => {
      pass.step += 1;
      placeSelector(pass, inputs, rule, selector, `${at}.${inList}`);
    }),
  );
  pass.kept.push(...keptInSkipped(sheet, inputs.root));
  readTheRest(pass, options, sheet);

  return pass;
};
