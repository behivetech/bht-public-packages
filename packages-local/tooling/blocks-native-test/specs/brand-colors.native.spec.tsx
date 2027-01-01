import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { render, screen } from "@testing-library/react-native";
import { join } from "node:path";
import { StyleSheet } from "react-native";
import { Badge } from "../../../../packages/atoms/badge/badge.native";
import { Button } from "../../../../packages/atoms/button/button.native";
import { Card } from "../../../../packages/atoms/card/card.native";
import { TextField } from "../../../../packages/atoms/text-field/text-field.native";
import { generatedBrand } from "../../../../packages/blocks/core/src/__fixtures__/generated-brand";

type Scheme = "light" | "dark";

/** The brand the tokens generator writes for Eventronaut's options: a real table, not a palette made up here. */
const brand = generatedBrand(
  join(__dirname, "..", "..", "..", "..", "packages", "tokens"),
);

/** The brand's color of a role in a scheme. */
const role = (scheme: Scheme, name: string): string =>
  brand.colors[scheme][`md-sys-color-${name}`] as string;

/** The flattened style of a rendered node. */
const styleOf = (id: string): Record<string, unknown> =>
  StyleSheet.flatten(
    screen.getByTestId(id, { hidden: true }).props.style,
  ) as Record<string, unknown>;

const within = (scheme: Scheme, children: React.ReactNode) =>
  render(
    <BlockSchemeProvider scheme={scheme} brand={brand}>
      {children}
    </BlockSchemeProvider>,
  );

describe.each<Scheme>(["light", "dark"])(
  "a brand's colors on published components (%s)",
  (scheme) => {
    it("gives Button its role colors and TextField its placeholder", () => {
      within(
        scheme,
        <>
          <Button testID="button">Save</Button>
          <TextField testID="field" placeholder="Name" />
        </>,
      );

      expect(styleOf("button").backgroundColor).toBe(role(scheme, "primary"));
      expect(screen.getByTestId("field").props).toMatchObject({
        placeholderTextColor: role(scheme, "outline"),
      });
    });
  },
);

describe("roles that share a registry color keep their own brand color", () => {
  it("draws Card's border in the brand's outline-variant, not its surface-variant, in dark", () => {
    within("dark", <Card testID="card">Body</Card>);

    expect(role("dark", "outline-variant")).not.toBe(
      role("dark", "surface-variant"),
    );
    expect(styleOf("card").borderTopColor).toBe(
      role("dark", "outline-variant"),
    );
  });

  it("draws Badge in the brand's surface-container-highest, not its surface-variant, in light", () => {
    within("light", <Badge testID="badge">New</Badge>);

    expect(role("light", "surface-container-highest")).not.toBe(
      role("light", "surface-variant"),
    );
    expect(styleOf("badge").backgroundColor).toBe(
      role("light", "surface-container-highest"),
    );
  });
});
