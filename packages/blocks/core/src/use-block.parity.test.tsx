import { renderToStaticMarkup } from "react-dom/server";
import { getClassName } from "@behivetech/get-class-name";
import { describe, expect, it } from "vitest";
import { button } from "./__fixtures__/button.block.js";
import { FixtureBlockCard } from "./__fixtures__/fixture-block-card.js";
import { useBlock } from "./use-block.js";
import { FixtureCard } from "./__fixtures__/fixture-card.js";
import type {
  FixtureCardPadding,
  FixtureCardProps,
} from "./__fixtures__/fixture-card-props.js";

const PADDINGS: FixtureCardPadding[] = ["none", "sm", "md", "lg"];
const CLASS_NAMES = [undefined, "consumer", "a b"];

/** Every combination of the fixture's three modifier groups and a few consumer class names. */
const everyProps = (): FixtureCardProps[] =>
  PADDINGS.flatMap((padding) =>
    [false, true].flatMap((interactive) =>
      [false, true].flatMap((scrollableBody) =>
        CLASS_NAMES.map((className) => ({
          padding,
          interactive,
          scrollableBody,
          className,
        })),
      ),
    ),
  );

const render = (props: FixtureCardProps, block: boolean): string =>
  renderToStaticMarkup(
    block ? (
      <FixtureBlockCard {...props} icon="i" title="Title" action="Go">
        Body
      </FixtureBlockCard>
    ) : (
      <FixtureCard {...props} icon="i" title="Title" action="Go">
        Body
      </FixtureCard>
    ),
  );

describe("a block component and its getClassName form", () => {
  it("renders identical markup and class names for every combination", () => {
    const cases = everyProps();

    expect(cases).toHaveLength(48);
    cases.forEach((props) => {
      expect(render(props, true)).toBe(render(props, false));
    });
  });

  it("renders the consumer's className on the root, before the block's classes", () => {
    const markup = render({ padding: "sm", className: "consumer" }, true);

    expect(markup).toMatch(
      /^<div class="consumer BHT__FixtureCard--padding-sm BHT__FixtureCard">/,
    );
  });
});

const BUTTON_VARIANTS = [
  "primary",
  "secondary",
  "ghost",
  "danger",
  "sm",
  "md",
  "lg",
  "loading",
  "disabled",
  "icon-only",
] as const;

const camel = (name: string): string =>
  name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

describe("useBlock and getClassName for the Button's names", () => {
  it("give the same class names for every subset of the variants", () => {
    const count = 2 ** BUTTON_VARIANTS.length;

    Array.from({ length: count }, (_, mask) => mask).forEach((mask) => {
      const on = BUTTON_VARIANTS.map((name, index) => ({
        name,
        value: Boolean(mask & (1 << index)),
      }));
      const [expectedRoot, getChildClass] = getClassName({
        className: "consumer",
        rootClass: "BHT__Button",
        modifiers: Object.fromEntries(on.map((v) => [v.name, v.value])),
      });
      const [rootProps, childProps] = useBlock(
        button,
        Object.fromEntries(on.map((v) => [camel(v.name), v.value])),
        { className: "consumer" },
      );

      expect(rootProps.className).toBe(expectedRoot);
      expect(childProps("label").className).toBe(getChildClass("label"));
      expect(childProps("spinner").className).toBe(getChildClass("spinner"));
    });
  });
});
